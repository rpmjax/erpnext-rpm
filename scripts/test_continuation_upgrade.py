"""Schema upgrade check, disposable site only; DDL is intentionally committed.

Run before business tests. Compare every pre-existing business column across
install/rerun; new additive columns are checked separately, not hidden in hashes.
"""
import hashlib
import json
import frappe
from rpm_worklog.continuation_setup import install


def fresh():
    """Full app installer on a new disposable Frappe + ERPNext site."""
    assert frappe.local.site == 'continuation-phase1-fresh.internal'
    assert not frappe.db.exists('DocType', 'RPM Work Log Line')
    frappe.conf.rpm_worklog_managed = True
    frappe.set_user('Administrator')
    from frappe.installer import install_app
    install_app('rpm_worklog', verbose=False)
    from rpm_worklog.setup import install as full_install
    full_install(); frappe.db.commit()
    assert frappe.get_meta('RPM Work Log Line', cached=False).has_field('continued_from')
    assert frappe.get_meta('RPM Work Log Line', cached=False).has_field('continuation_state')
    assert frappe.db.count('RPM Daily Work Log') == 0
    assert frappe.db.count('RPM Work Log Line') == 0
    print('CONTINUATION_FRESH_APP_INSTALL_AND_RERUN_PASS')


def run():
    assert frappe.local.site == 'analysis-fresh.internal'
    tables = ['RPM Daily Work Log', 'RPM Work Log Line', 'RPM Work Log Review Event']
    columns = {dt: frappe.db.get_table_columns(dt) for dt in tables}

    def fingerprint():
        data = {dt: frappe.db.sql('SELECT ' + ','.join('`' + col + '`' for col in columns[dt])
            + ' FROM `tab' + dt + '` ORDER BY name', as_dict=True) for dt in tables}
        return hashlib.sha256(json.dumps(data, sort_keys=True, default=str).encode()).hexdigest()

    before = fingerprint()
    frappe.set_user('Administrator')
    install(); frappe.db.commit()
    assert fingerprint() == before, 'Migration changed pre-existing business columns'
    install(); frappe.db.commit()
    assert fingerprint() == before, 'Rerun changed pre-existing business columns'
    meta = frappe.get_meta('RPM Work Log Line', cached=False)
    state, ref = meta.get_field('continuation_state'), meta.get_field('continued_from')
    assert state.fieldtype == 'Select' and state.default == 'Not Tracked' and state.no_copy
    assert state.options == 'Not Tracked\nTracked\nStopped'
    assert ref.fieldtype == 'Data' and ref.no_copy and not ref.reqd
    column = frappe.db.sql("SHOW COLUMNS FROM `tabRPM Work Log Line` LIKE 'continued_from'", as_dict=True)[0]
    assert column['Null'] == 'YES' and column['Default'] is None
    indexes = frappe.db.sql('SHOW INDEX FROM `tabRPM Work Log Line`', as_dict=True)
    assert any(r.Column_name == 'continued_from' and r.Non_unique == 0 for r in indexes)
    assert not frappe.db.sql("SELECT name FROM `tabRPM Work Log Line` WHERE continued_from=''")
    from test_continuation_invariants import (legacy_parent, tracked, append_successor,
        OWNER, identity_fixture, restore_identity)
    names = []
    identity = identity_fixture()
    frappe.db.commit()
    try:
        frappe.set_user(OWNER)
        a, b = legacy_parent(), legacy_parent()
        names.extend([a.name, b.name])
        tracked(a); append_successor(b, a.lines[0].name)
        frappe.db.commit()
        populated = fingerprint()
        metadata = frappe.db.sql('SELECT name, continuation_state, continued_from FROM '
            '`tabRPM Work Log Line` WHERE parent IN (%s,%s) ORDER BY name', (a.name, b.name))
        frappe.set_user('Administrator')
        install(); frappe.db.commit()
        assert fingerprint() == populated
        assert frappe.db.sql('SELECT name, continuation_state, continued_from FROM '
            '`tabRPM Work Log Line` WHERE parent IN (%s,%s) ORDER BY name', (a.name, b.name)) == metadata
        print('CONTINUATION_EXISTING_LINEAGE_RERUN_PRESERVATION_PASS')
    finally:
        frappe.db.rollback()
        for name in names:
            frappe.db.delete('RPM Work Log Line', {'parent': name, 'parenttype': 'RPM Daily Work Log'})
            frappe.db.delete('RPM Daily Work Log', {'name': name})
        restore_identity(identity)
        frappe.db.commit()
    assert fingerprint() == before
    from rpm_worklog.setup import install as full_install
    full_install(); frappe.db.commit()
    assert fingerprint() == before, 'Full setup.install changed business columns'
    print('CONTINUATION_UPGRADE_RERUN_PASS', before)


if __name__ == '__main__':
    run()
