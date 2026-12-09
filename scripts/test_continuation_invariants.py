"""Real Document invariants on the disposable analysis-fresh.internal fixture.

Runner must load candidate modules/hooks first. All business writes roll back.
Never run against acceptance or production data.
"""
import hashlib
import json
from unittest.mock import patch

import frappe
from rpm_worklog import continuation as c, review

OWNER = 'analysis-release-0@example.invalid'
DT, LINE = c.PARENT, c.LINE


def identity_fixture():
    """Explicit disposable identity, independent of caches left by other tests."""
    assert frappe.local.site == 'analysis-fresh.internal'
    old_type = frappe.db.get_value('User', OWNER, 'user_type')
    assert old_type is not None and frappe.db.get_value('User', OWNER, 'enabled')
    added = None
    if not frappe.db.exists('Has Role', {'parent': OWNER, 'role': 'RPM Work Log Pilot'}):
        role = frappe.get_doc(dict(doctype='Has Role', parent=OWNER, parenttype='User',
            parentfield='roles', role='RPM Work Log Pilot', idx=1))
        role.db_insert()
        added = role.name
    frappe.db.set_value('User', OWNER, 'user_type', 'System User', update_modified=False)
    frappe.clear_cache(user=OWNER)
    return old_type, added


def restore_identity(saved):
    old_type, added = saved
    if added:
        frappe.db.delete('Has Role', {'name': added, 'parent': OWNER})
    frappe.db.set_value('User', OWNER, 'user_type', old_type, update_modified=False)
    frappe.clear_cache(user=OWNER)


def fingerprint():
    return hashlib.sha256(json.dumps({dt: frappe.db.sql(
        'SELECT * FROM `tab' + dt + '` ORDER BY name', as_dict=True)
        for dt in (DT, LINE, 'RPM Work Log Review Event', 'RPM Work Target')},
        sort_keys=True, default=str).encode()).hexdigest()


def rejected(label, action):
    frappe.db.savepoint('continuation_rejection')
    before = fingerprint()
    try:
        try:
            action()
        except (frappe.ValidationError, frappe.PermissionError, frappe.TimestampMismatchError):
            pass
        else:
            raise AssertionError(label + ': unexpectedly accepted')
    finally:
        frappe.db.rollback(save_point='continuation_rejection')
    assert fingerprint() == before, label
    print('PASS rejection:', label)


def new_parent(day='2090-01-01'):
    return frappe.get_doc(dict(doctype=DT, title='Continuation isolated fixture',
        employee='ARF-0', work_date=day, lines=[dict(work_item='fixture',
        hours=1, quantity=2, result='In Progress')])).insert()

def legacy_parent(day='2090-01-01'):
    # Model records accepted before the daily limit, only during fixture setup.
    with patch.object(review, 'require_available_work_date'):
        return new_parent(day)


def tracked(doc):
    with c._internal_write():
        doc.lines[0].continuation_state = 'Tracked'
        doc.save()
    return doc


def append_successor(doc, source):
    with c._internal_write():
        doc.append('lines', dict(work_item='successor', hours=0.5, result='Blocked',
            continuation_state='Tracked', continued_from=source))
        doc.save()


def run():
    assert frappe.local.site == 'analysis-fresh.internal'
    before = fingerprint()
    try:
        identity_fixture()
        frappe.set_user(OWNER)
        a, b = legacy_parent(), legacy_parent()
        assert a.lines[0].continued_from is None
        assert b.lines[0].continued_from is None
        assert a.lines[0].continuation_state == 'Not Tracked'
        a.lines[0].continuation_state = 'Tracked'
        rejected('ordinary root tracking', a.save)
        a.reload()
        tracked(a)
        source = a.lines[0].name
        append_successor(b, source)
        child = b.lines[-1].name
        assert b.total_hours == 1.5
        assert frappe.db.get_value(LINE, child, 'continued_from') == source
        from rpm_worklog.analysis import dataset
        data = dataset('Self', {'from_date': '2090-01-01', 'to_date': '2090-01-01'}, complete=True)
        rows = data['rows']
        ours = [r for r in rows if r['work_log'] in (a.name, b.name)]
        assert len(ours) == 3 and len({r['line_id'] for r in ours}) == 3
        assert sum(float(r['hours']) for r in ours) == 2.5
        print('PASS same-day edge, one-line grain and totals')

        def mutate_parent(name, operation):
            doc = frappe.get_doc(DT, name)
            operation(doc)
            doc.save()

        rejected('parent child omission', lambda: mutate_parent(a.name, lambda d: d.set('lines', [])))
        rejected('parent delete', lambda: a.delete(ignore_permissions=True))
        rejected('direct protected delete', lambda: frappe.get_doc(LINE, child).delete(ignore_permissions=True))
        rejected('ordinary state mutation', lambda: mutate_parent(b.name,
            lambda d: setattr(d.lines[-1], 'continuation_state', 'Stopped')))
        rejected('lineage clear', lambda: mutate_parent(b.name,
            lambda d: setattr(d.lines[-1], 'continued_from', None)))
        rejected('lineage rewrite/self reference', lambda: mutate_parent(b.name,
            lambda d: setattr(d.lines[-1], 'continued_from', child)))
        rejected('source date backwards', lambda: mutate_parent(a.name,
            lambda d: setattr(d, 'work_date', '2090-01-02')))
        rejected('destination date backwards', lambda: mutate_parent(b.name,
            lambda d: setattr(d, 'work_date', '2089-12-31')))
        rejected('Employee boundary', lambda: mutate_parent(b.name,
            lambda d: setattr(d, 'employee', 'ARF-2')))
        rejected('forged child ID', lambda: mutate_parent(b.name,
            lambda d: d.append('lines', frappe.get_doc(LINE, source).as_dict())))
        direct = frappe.get_doc(LINE, child)
        direct.parent = a.name
        rejected('direct reparent', direct.save)
        direct = frappe.get_doc(LINE, child)
        direct.continuation_state = 'Stopped'
        rejected('direct forged metadata', direct.save)
        inserted = frappe.get_doc(dict(doctype=LINE,
            parent=b.name, parenttype=DT, parentfield='lines', hours=1,
            result='In Progress', continuation_state='Tracked')).insert()
        assert inserted.continuation_state == 'Not Tracked' and inserted.continued_from is None
        copied_line = frappe.copy_doc(frappe.get_doc(LINE, child)).insert()
        assert copied_line.continuation_state == 'Not Tracked' and copied_line.continued_from is None
        # Remove these ordinary untracked direct inserts so parent totals below
        # remain those from the normal parent save (existing direct-save scope).
        inserted.delete(ignore_permissions=True); copied_line.delete(ignore_permissions=True)
        print('PASS direct insert/copy cannot create tracking metadata')
        rejected('branch', lambda: append_successor(legacy_parent(), source))
        rejected('missing predecessor', lambda: append_successor(legacy_parent(), 'missing-continuation-fixture'))
        def self_reference():
            with c._internal_write():
                return frappe.get_doc(dict(doctype=LINE, parent=b.name, parenttype=DT,
                    parentfield='lines', hours=1, result='In Progress', continuation_state='Tracked',
                    continued_from='continuation-self-fixture')).insert(set_name='continuation-self-fixture')
        rejected('new self-reference', self_reference)
        def invalid_state():
            with c._internal_write():
                line = frappe.get_doc(LINE, source)
                line.continuation_state = 'Invalid'
                line.save()
        rejected('invalid state even with internal capability', invalid_state)
        frappe.db.savepoint('unique_probe')
        try:
            # Deliberately bypass app validation to exercise the final DB guard.
            try:
                frappe.db.sql('UPDATE `tabRPM Work Log Line` SET continued_from=%s WHERE name=%s',
                    (source, b.lines[0].name))
            except Exception as exc:
                assert getattr(exc, 'args', (None,))[0] == 1062, repr(exc)
            else:
                raise AssertionError('Duplicate predecessor accepted by DB')
        finally:
            frappe.db.rollback(save_point='unique_probe')
        print('PASS nullable UNIQUE: multiple NULL / duplicate non-NULL rejection')
        stopped = tracked(legacy_parent())
        with c._internal_write():
            stopped.lines[0].continuation_state = 'Stopped'; stopped.save()
            stopped.lines[0].continuation_state = 'Tracked'; stopped.save()
        print('PASS controlled Stop/rejoin only on writable tip')
        approved_source = tracked(legacy_parent())
        frappe.db.set_value(DT, approved_source.name, 'review_state', 'Approved')
        approved_source.reload()
        source_snapshot = frappe.db.sql('SELECT * FROM `tabRPM Daily Work Log` WHERE name=%s',
            (approved_source.name,), as_dict=True)
        source_line_snapshot = frappe.db.sql('SELECT * FROM `tabRPM Work Log Line` WHERE name=%s',
            (approved_source.lines[0].name,), as_dict=True)
        successor_parent = legacy_parent()
        append_successor(successor_parent, approved_source.lines[0].name)
        assert frappe.db.sql('SELECT * FROM `tabRPM Daily Work Log` WHERE name=%s',
            (approved_source.name,), as_dict=True) == source_snapshot
        assert not frappe.db.exists('RPM Work Log Review Event', {'work_log': approved_source.name})
        assert frappe.db.sql('SELECT * FROM `tabRPM Work Log Line` WHERE name=%s',
            (approved_source.lines[0].name,), as_dict=True) == source_line_snapshot
        print('PASS Approved source remains unchanged')
        new_source = tracked(legacy_parent())
        with c._internal_write():
            created = frappe.get_doc(dict(doctype=DT, title='Atomic new destination fixture',
                employee='ARF-0', work_date='2090-01-04', lines=[dict(
                    work_item='New facts', hours=0.25, result='Blocked',
                    continuation_state='Tracked', continued_from=new_source.lines[0].name)])).insert()
        assert created.total_hours == 0.25 and created.lines[0].continued_from == new_source.lines[0].name
        print('PASS new parent and successor saved with real facts in one transaction')

        from rpm_worklog.continuation_setup import preflight
        for label, cycle in [('self-reference', False), ('cycle', True)]:
            frappe.db.savepoint('invalid_graph_fixture')
            try:
                x, y = tracked(legacy_parent()), tracked(legacy_parent())
                frappe.db.set_value(LINE, x.lines[0].name, 'continued_from', y.lines[0].name if cycle else x.lines[0].name)
                if cycle:
                    frappe.db.set_value(LINE, y.lines[0].name, 'continued_from', x.lines[0].name)
                rejected('installer STOP on ' + label, preflight)
            finally:
                frappe.db.rollback(save_point='invalid_graph_fixture')

        for state in ('Draft', 'Pending Review', 'Returned'):
            # Controlled fixture state, not an alternative product transition API.
            frappe.db.set_value(DT, b.name, 'review_state', state)
            b.reload(); b.lines[-1].note = state; b.save(); b.reload()
            assert b.review_state == state and b.total_hours == 1.5
        frappe.db.set_value(DT, b.name, 'review_state', 'Approved')
        b.reload()
        rejected('Approved parent', b.save)
        rejected('Approved direct child', lambda: frappe.get_doc(LINE, child).save())
        rejected('Approved delete', lambda: frappe.get_doc(LINE, child).delete(ignore_permissions=True))

        copied = frappe.copy_doc(a)
        copied.insert()
        assert all(r.continuation_state == 'Not Tracked' and r.continued_from is None for r in copied.lines)
        print('PASS native copy_doc default strips lineage on insertion')
        frappe.flags.in_import = True
        try:
            rejected('import graph create', lambda: frappe.copy_doc(a).insert())
            rejected('import graph clear', lambda: mutate_parent(a.name,
                lambda d: setattr(d.lines[0], 'continuation_state', 'Not Tracked')))
            from frappe.core.doctype.data_import.importer import Importer
            importer = object.__new__(Importer)
            importer.doctype = DT
            importer.data_import = frappe._dict(doctype='Data Import', name='isolated fixture')
            rejected('native import omitted tracking fields', lambda: importer.update_record(frappe._dict(
                name=a.name, lines=[dict(name=source, work_item='import edited', hours=1, result='In Progress')])) )
            rejected('native import omitted predecessor', lambda: importer.update_record(frappe._dict(
                name=created.name, lines=[dict(name=created.lines[0].name, work_item='import edited',
                    hours=0.25, result='Blocked')])) )
            rejected('native import rewrite predecessor', lambda: importer.update_record(frappe._dict(
                name=created.name, lines=[dict(name=created.lines[0].name, work_item='import edited',
                    hours=0.25, result='Blocked', continuation_state='Tracked', continued_from=source)])) )
        finally:
            frappe.flags.in_import = False
        print('CONTINUATION_INVARIANTS_PASS')
    finally:
        frappe.db.rollback()
        frappe.clear_cache(user=OWNER)
        assert fingerprint() == before, 'Business fingerprint changed after rollback'
        print('CONTINUATION_FINGERPRINT_PASS', before)


if __name__ == '__main__':
    run()
