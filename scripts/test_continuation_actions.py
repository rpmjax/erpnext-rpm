"""Read-only eligibility versus real action contracts; isolated rollback fixtures."""
import argparse
from types import SimpleNamespace
from test_continuation_api import connect


def run():
    import frappe
    from frappe.utils import nowdate, add_days
    from rpm_worklog import continuation_api as api, continuation as c
    from test_continuation_invariants import identity_fixture, fingerprint, new_parent, OWNER
    initial = fingerprint()
    users = [OWNER, 'analysis-release-1@example.invalid', 'analysis-release-2@example.invalid']

    def fixture():
        identity_fixture(); frappe.set_user(OWNER)
        return new_parent(add_days(nowdate(), -1))

    def flags(doc):
        from frappe.handler import execute_cmd
        before = fingerprint()
        frappe.local.request = SimpleNamespace(method='GET')
        frappe.form_dict = frappe._dict(work_log_id=doc.name)
        result = execute_cmd('rpm_worklog.continuation_api.get_continuation_actions')
        assert fingerprint() == before, 'Eligibility must be read-only'
        return result['rows'][0]

    def assert_flags(doc, **expected):
        actual = flags(doc)
        assert actual['line_id'] == doc.lines[0].name
        for key in ('can_track', 'can_stop', 'can_resume', 'can_continue'):
            assert actual[key] is expected.get(key, False), (key, actual)

    def denied(action):
        try: action()
        except (frappe.PermissionError, frappe.ValidationError): return
        raise AssertionError('Unexpectedly allowed')

    def scenario(label, fn):
        try:
            fn(); print('PASS', label)
        finally:
            frappe.db.rollback()
            frappe.clear_cache(doctype=c.PARENT)
            for user in users: frappe.clear_cache(user=user)
            assert fingerprint() == initial

    def states():
        doc = fixture(); line = doc.lines[0].name
        assert_flags(doc, can_track=True)
        api.track_continuation(line)
        for result in ('In Progress', 'Blocked', 'Completed'):
            doc.reload(); doc.lines[0].result = result; doc.save()
            assert_flags(doc, can_stop=True, can_continue=result != 'Completed')
        api.stop_continuation(line); assert_flags(doc, can_resume=True)
        api.resume_continuation(line); assert_flags(doc, can_stop=True)
        api.stop_continuation(line)

    def predecessor():
        doc = fixture(); api.track_continuation(doc.lines[0].name)
        api.continue_today(doc.lines[0].name, {'hours':0.25,'result':'Blocked'}, create_new=True)
        assert_flags(doc)
        doc.reload(); doc.lines[0].result = 'Completed'; doc.save()
        assert_flags(doc)

    def approved(completed=False):
        doc = fixture(); api.track_continuation(doc.lines[0].name)
        if completed:
            doc.reload(); doc.lines[0].result = 'Completed'; doc.save()
        frappe.db.set_value(c.PARENT, doc.name, 'review_state', 'Approved')
        assert_flags(doc, can_continue=not completed)
        if not completed:
            api.continue_today(doc.lines[0].name, {'hours':0.25,'result':'Blocked'}, create_new=True)
        else:
            denied(lambda: api.continue_today(doc.lines[0].name,
                {'hours':0.25,'result':'Blocked'}, create_new=True))

    def foreign(role=None):
        doc = fixture()
        if role == 'Administrator': frappe.set_user('Administrator')
        else:
            actor = users[1]
            frappe.set_user('Administrator')
            user = frappe.get_doc('User', actor)
            user.set('roles', [dict(role='RPM Work Log Pilot')] + ([dict(role=role)] if role else []))
            user.save(); frappe.clear_cache(user=actor); frappe.set_user(actor)
        denied(lambda: api.get_continuation_actions(doc.name))

    def readonly():
        doc = fixture(); api.track_continuation(doc.lines[0].name)
        frappe.db.sql('UPDATE `tabDocPerm` SET `write`=0 WHERE parent=%s AND role=%s',
                      (c.PARENT, 'RPM Work Log Pilot'))
        frappe.clear_cache(doctype=c.PARENT); frappe.clear_cache(user=OWNER)
        assert not frappe.get_doc(c.PARENT, doc.name).has_permission('write')
        assert_flags(doc, can_continue=True)
        denied(lambda: api.stop_continuation(doc.lines[0].name))

    def stale():
        doc = fixture(); api.track_continuation(doc.lines[0].name)
        assert_flags(doc, can_stop=True, can_continue=True)
        api.stop_continuation(doc.lines[0].name)
        denied(lambda: api.continue_today(doc.lines[0].name,
            {'hours':0.25,'result':'Blocked'}, create_new=True))
        assert fingerprint() == initial, 'Action must revalidate and fully rollback'

    def future():
        doc = fixture(); doc.work_date = add_days(nowdate(),1); doc.save()
        api.track_continuation(doc.lines[0].name)
        assert_flags(doc, can_stop=True)

    scenario('Not Tracked / active / Completed / Stopped independent actions', states)
    scenario('All predecessor actions hidden including Completed predecessor', predecessor)
    scenario('Approved active source readonly Continue', approved)
    scenario('Approved Completed no actions', lambda: approved(True))
    for role in (None,'RPM Work Log Manager Pilot','RPM Worklog Management','System Manager','Administrator'):
        scenario('Foreign / privileged isolation ' + str(role), lambda role=role: foreign(role))
    scenario('Real native write permission removed: tracking denied', readonly)
    scenario('Stale eligibility cannot authorize mutation', stale)
    scenario('Future source not eligible today', future)
    print('CONTINUATION_ACTIONS_PASS', initial)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(); parser.add_argument('--package-root', required=True)
    connect(parser.parse_args().package_root)
    import frappe
    try: run()
    finally: frappe.db.rollback(); frappe.destroy()
