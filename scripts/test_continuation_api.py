"""Phase 2 real RPC/Document tests; isolated site, all scenario DML rolled back.

bench Python from sites: script --package-root /tmp/continuation-phase2
"""
import argparse
import sys
from types import SimpleNamespace


def run():
    import frappe
    from frappe.handler import execute_cmd
    from frappe.utils import nowdate, add_days
    from rpm_worklog import continuation_api as api, continuation as c
    from test_continuation_invariants import identity_fixture, fingerprint, new_parent, legacy_parent, OWNER
    initial = fingerprint()

    def rpc(method, **args):
        frappe.local.request = SimpleNamespace(method='GET' if method.startswith('get_') else 'POST')
        frappe.form_dict = frappe._dict(args)
        return execute_cmd('rpm_worklog.continuation_api.' + method)

    def start(same_day=False):
        identity_fixture(); frappe.set_user(OWNER)
        return new_parent(nowdate() if same_day else add_days(nowdate(), -1))

    def expect_failure(action):
        try:
            action()
        except (frappe.ValidationError, frappe.PermissionError, frappe.DoesNotExistError):
            return
        raise AssertionError('Action unexpectedly succeeded')

    def scenario(label, action):
        try:
            action()
            print('PASS', label)
        finally:
            frappe.db.rollback()
            for user in (OWNER, 'analysis-release-1@example.invalid', 'analysis-release-2@example.invalid'):
                frappe.clear_cache(user=user)
            assert fingerprint() == initial, label + ': rollback changed business data'

    def transitions():
        doc = start(); line = doc.lines[0]
        original = frappe.db.get_value(c.LINE, line.name, '*', as_dict=True)
        for action, state in [('track_continuation', 'Tracked'), ('stop_continuation', 'Stopped'),
                              ('resume_continuation', 'Tracked')]:
            result = rpc(action, line_id=line.name)
            assert result['continuation_state'] == state
            current = frappe.db.get_value(c.LINE, line.name, '*', as_dict=True)
            for key in original:
                if key not in ('continuation_state', 'modified', 'modified_by'):
                    assert current[key] == original[key], key
        assert not frappe.db.exists('RPM Work Log Review Event', {'work_log': doc.name})

    def continuation(new=False, approved=False, same=False):
        source = start(same_day=same); rpc('track_continuation', line_id=source.lines[0].name)
        if approved:
            frappe.db.set_value(c.PARENT, source.name, 'review_state', 'Approved')
        snapshot = {dt: frappe.db.sql('SELECT * FROM `tab' + dt + '` WHERE ' +
            ('name' if dt == c.PARENT else 'parent') + '=%s', source.name, as_dict=True)
            for dt in (c.PARENT, c.LINE)}
        dest = source if same else (None if new else new_parent(nowdate()))
        args = dict(create_new=True) if new else dict(destination=dest.name, expected_modified=dest.modified)
        result = rpc('continue_today', line_id=source.lines[0].name,
            facts={'hours': 0.25, 'result': 'Blocked'}, **args)
        line = frappe.get_doc(c.LINE, result['line_id'])
        assert line.hours == 0.25 and line.result == 'Blocked' and line.quantity == 0
        assert not line.note and not line.work_target and not line.start_time and not line.end_time
        assert line.continued_from == source.lines[0].name
        saved = frappe.get_doc(c.PARENT, result['work_log'])
        assert saved.total_hours == (0.25 if new else 1.25)
        assert saved.review_state == 'Draft' and str(saved.work_date) == nowdate()
        if not same:
            for dt in snapshot:
                assert snapshot[dt] == frappe.db.sql('SELECT * FROM `tab' + dt + '` WHERE ' +
                    ('name' if dt == c.PARENT else 'parent') + '=%s', source.name, as_dict=True)
        assert not frappe.db.exists('RPM Work Log Review Event', {'work_log': source.name})
        from rpm_worklog.analysis import dataset
        rows = dataset('Self', {'from_date': str(source.work_date), 'to_date': nowdate()}, complete=True)['rows']
        ours = [r for r in rows if r['work_log'] in {source.name, saved.name}]
        assert len({r['line_id'] for r in ours}) == len(ours)
        assert sum(float(r['hours']) for r in ours) == (1.25 if new or same else 2.25)

    def projection():
        source = start()
        rpc('track_continuation', line_id=source.lines[0].name)
        result = rpc('continue_today', line_id=source.lines[0].name,
            facts={'hours': 0.5, 'result': 'In Progress'}, create_new=True)
        other = legacy_parent(nowdate()); rpc('track_continuation', line_id=other.lines[0].name)
        blocked = legacy_parent(nowdate()); blocked.lines[0].result = 'Blocked'; blocked.save()
        rpc('track_continuation', line_id=blocked.lines[0].name)
        untracked = legacy_parent(nowdate())
        stopped = legacy_parent(nowdate()); rpc('track_continuation', line_id=stopped.lines[0].name)
        rpc('stop_continuation', line_id=stopped.lines[0].name)
        completed = legacy_parent(nowdate()); completed.lines[0].result = 'Completed'; completed.save()
        rpc('track_continuation', line_id=completed.lines[0].name)
        cancelled = legacy_parent(nowdate()); rpc('track_continuation', line_id=cancelled.lines[0].name)
        frappe.db.set_value(c.PARENT, cancelled.name, 'docstatus', 2)
        foreign = legacy_parent(nowdate()); rpc('track_continuation', line_id=foreign.lines[0].name)
        frappe.db.set_value(c.PARENT, foreign.name, {'employee':'ARF-2', 'owner':'analysis-release-2@example.invalid'})
        rows = rpc('get_current_continuations')['rows']; ids = {r.line_id for r in rows}
        assert result['line_id'] in ids and other.lines[0].name in ids
        assert blocked.lines[0].name in ids
        assert not ids.intersection({source.lines[0].name, completed.lines[0].name,
            cancelled.lines[0].name, foreign.lines[0].name, stopped.lines[0].name, untracked.lines[0].name})
        yesterday = rpc('get_current_continuations', to_date=add_days(nowdate(), -1))['rows']
        assert source.lines[0].name not in {r.line_id for r in yesterday}
        result = rpc('get_today_destination_options')
        assert not result['can_create']
        options = result['destinations']
        assert other.name in {r.name for r in options}
        assert foreign.name not in {r.name for r in options}
        assert len(ids) == len(rows)
        expect_failure(lambda: rpc('get_current_continuations', employee='ARF-2'))
        expect_failure(lambda: rpc('get_current_continuations', line_id=foreign.lines[0].name))
        expect_failure(lambda: rpc('get_today_destination_options', employee='ARF-2'))

    def editable_states():
        source = start(); rpc('track_continuation', line_id=source.lines[0].name)
        for state in ('Pending Review', 'Returned'):
            dest = legacy_parent(nowdate())
            frappe.db.set_value(c.PARENT, dest.name, 'review_state', state); dest.reload()
            result = rpc('continue_today', line_id=source.lines[0].name,
                facts={'hours':0.25, 'result':'Blocked'}, destination=dest.name, expected_modified=dest.modified)
            assert frappe.db.get_value(c.PARENT, dest.name, 'review_state') == state
            source = frappe.get_doc(c.PARENT, result['work_log'])
            # Continue the newly added current tip, not the unrelated first row.
            source.lines = [r for r in source.lines if r.name == result['line_id']]

    def rejection(kind):
        source = start(); line = source.lines[0].name
        if kind not in ('track_approved', 'foreign_track'):
            rpc('track_continuation', line_id=line)
        args = dict(line_id=line)
        method = 'continue_today'
        if kind in ('track_approved', 'stop_approved', 'resume_approved'):
            if kind == 'resume_approved': rpc('stop_continuation', line_id=line)
            frappe.db.set_value(c.PARENT, source.name, 'review_state', 'Approved')
            method = kind.split('_')[0] + '_continuation'
        elif kind == 'stale_track': method = 'track_continuation'
        elif kind in ('foreign', 'foreign_track', 'foreign_resume', 'admin', 'management', 'manager', 'system_manager'):
            if kind == 'foreign_resume': rpc('stop_continuation', line_id=line)
            if kind in ('foreign', 'foreign_track', 'foreign_resume'):
                frappe.db.set_value(c.PARENT, source.name, {'employee':'ARF-2', 'owner':'analysis-release-2@example.invalid'})
            elif kind == 'admin': frappe.set_user('Administrator')
            else:
                actor = 'analysis-release-1@example.invalid' if kind == 'manager' else 'analysis-release-2@example.invalid'
                frappe.set_user('Administrator')
                user = frappe.get_doc('User', actor)
                role = {'management':'RPM Worklog Management', 'manager':'RPM Work Log Manager Pilot',
                        'system_manager':'System Manager'}[kind]
                user.set('roles', [dict(role=role)])
                user.save(); frappe.clear_cache(user=actor); frappe.set_user(actor)
            method = {'foreign_resume':'resume_continuation', 'foreign_track':'track_continuation'}.get(kind, 'stop_continuation')
        elif kind in ('successor_stop', 'successor_resume'):
            rpc('continue_today', line_id=line, facts={'hours': 0.5, 'result':'Blocked'}, create_new=True)
            method = 'stop_continuation' if kind == 'successor_stop' else 'resume_continuation'
        else:
            args.update(facts={'hours': 0.5, 'result':'Blocked'}, create_new=True)
            if kind == 'missing_hours': args['facts'].pop('hours')
            if kind == 'missing_result': args['facts'].pop('result')
            if kind == 'invalid_hours': args['facts']['hours'] = 0
            if kind == 'blank_content': args['facts']['work_item'] = ''
            if kind == 'metadata': args['facts']['continued_from'] = 'forged'
            if kind in ('approved_dest', 'stale_dest', 'wrong_day'):
                dest = new_parent(nowdate())
                args.update(create_new=False, destination=dest.name, expected_modified=dest.modified)
                if kind == 'approved_dest': frappe.db.set_value(c.PARENT, dest.name, 'review_state', 'Approved')
                if kind == 'wrong_day': frappe.db.set_value(c.PARENT, dest.name, 'work_date', add_days(nowdate(), -1))
                if kind == 'stale_dest': args['expected_modified'] = '2000-01-01'
        expect_failure(lambda: rpc(method, **args))
        # Public action owns full rollback, including earlier scenario DML.
        assert fingerprint() == initial

    def material(invalid=False):
        source = start()
        frappe.set_user('Administrator')
        # Minimal disposable masters: this site deliberately has no ERP stock
        # setup. Do not provision inventory configuration just for this test.
        item = frappe.get_doc(dict(doctype='Item', name='CONT-P2-ROLLBACK',
            item_code='CONT-P2-ROLLBACK', item_name='Current name', stock_uom='test-unit',
            disabled=0, has_variants=0))
        item.db_insert()
        activity = frappe.get_doc(dict(doctype='Activity Type', name='CONT-P2-ACTIVITY',
            activity_type='CONT-P2-ACTIVITY'))
        activity.db_insert()
        frappe.set_user(OWNER)
        source.lines[0].update(dict(item_code=item.name, work_item=item.name + ' | Current name', activity_type=activity.name))
        source.save(); rpc('track_continuation', line_id=source.lines[0].name)
        frappe.db.set_value('Item', item.name, {'item_name':'New current name', 'disabled':int(invalid)})
        if invalid:
            frappe.db.set_value(c.LINE, source.lines[0].name, 'activity_type', 'missing-activity-fixture')
        result = rpc('continue_today', line_id=source.lines[0].name,
            facts={'hours':0.75, 'result':'Completed'}, create_new=True)
        line = frappe.get_doc(c.LINE, result['line_id'])
        if invalid:
            assert not line.activity_type
            assert not line.item_code and not line.item_name_snapshot
            assert line.work_item == source.lines[0].work_item
        else:
            assert line.activity_type == activity.name
            assert line.item_code == item.name and line.item_name_snapshot == 'New current name'
        assert line.hours == 0.75 and line.result == 'Completed'

    scenario('track/stop/resume facts unchanged', transitions)
    for label, options in [('existing', {}), ('new', {'new':True}),
                           ('Approved readonly source', {'new':True, 'approved':True}), ('same parent', {'same':True})]:
        scenario(label, lambda options=options: continuation(**options))
    scenario('Self projection / anti-existence before display dates / multiple chains', projection)
    scenario('Pending/Returned destinations preserve review state', editable_states)
    for kind in ('track_approved','stop_approved','resume_approved','stale_track','foreign','foreign_track',
                 'foreign_resume','admin','manager','management','system_manager','successor_stop','successor_resume',
                 'missing_hours','missing_result','invalid_hours','blank_content','metadata',
                 'approved_dest','stale_dest','wrong_day'):
        scenario(kind, lambda kind=kind: rejection(kind))
    scenario('valid material current snapshot', material)
    scenario('invalid material preserves description only', lambda: material(True))
    print('CONTINUATION_API_PASS', initial)


def connect(root):
    sys.path.insert(0, root)
    import frappe
    frappe.init(site='analysis-fresh.internal'); frappe.connect()
    from rpm_worklog import hooks
    events = frappe.get_doc_hooks()
    for dt, spec in hooks.doc_events.items():
        events[dt] = {k: [v] if isinstance(v, str) else v for k, v in spec.items()}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(); parser.add_argument('--package-root', required=True)
    connect(parser.parse_args().package_root)
    import frappe
    try:
        run()
    finally:
        frappe.db.rollback(); frappe.destroy()
