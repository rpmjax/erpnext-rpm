"""Real two-connection API races on disposable analysis-fresh.internal only."""
import argparse
import multiprocessing
import sys


def worker(pipe, root):
    from test_continuation_api import connect
    connect(root)
    import frappe
    from rpm_worklog import continuation_api as api, continuation as c
    from test_continuation_invariants import OWNER
    frappe.set_user(OWNER)
    pipe.send(('ready', frappe.db.sql('SELECT CONNECTION_ID()')[0][0]))
    try:
        while True:
            command, args = pipe.recv()
            if command == 'exit': break
            try:
                result = None
                if command == 'continue': result = api.continue_today(**args)
                elif command == 'lock': c.current_parent(args['name'])
                elif command == 'approve':
                    from rpm_worklog.review import lock
                    lock(args['name'])
                    frappe.db.set_value(c.PARENT, args['name'], 'review_state', 'Approved')
                elif command == 'edit':
                    doc = api.locked_parent(args['name']); doc.title = 'Concurrent edit'; doc.save()
                elif command == 'late_conflict':
                    from frappe.model.document import Document
                    original = Document.save
                    def saved(doc, *a, **kw):
                        result = original(doc, *a, **kw)
                        if doc.doctype == c.PARENT and doc.name == args['destination']:
                            # The existing destination and its new child have been written.
                            c.current_parent(args['blocked'])
                        return result
                    Document.save = saved
                    try:
                        api.continue_today(args['line_id'], {'hours':0.5, 'result':'Blocked'},
                            destination=args['destination'], expected_modified=args['expected_modified'])
                    finally:
                        Document.save = original
                elif command == 'commit': frappe.db.commit()
                elif command == 'rollback': frappe.db.rollback()
                else: raise AssertionError(command)
                pipe.send(('ok', result))
            except Exception as exc:
                # API already rolls back; this is the generic worker safety net.
                frappe.db.rollback()
                pipe.send(('error', type(exc).__name__, str(exc)))
    finally:
        frappe.db.rollback(); frappe.destroy()


def run(root):
    from test_continuation_api import connect
    connect(root)
    import frappe
    from frappe.utils import add_days, nowdate
    from rpm_worklog import continuation_api as api, continuation as c
    from test_continuation_invariants import (identity_fixture, restore_identity,
        fingerprint, legacy_parent, OWNER)
    initial = fingerprint()
    identity = identity_fixture(); frappe.db.commit()
    names, workers = [], []

    def fixture(tracked=False, day=None):
        frappe.set_user(OWNER)
        doc = legacy_parent(day or nowdate()); names.append(doc.name)
        if tracked: api.track_continuation(doc.lines[0].name)
        frappe.db.commit()
        return doc

    def call(n, command, fail=False, **args):
        pipe, process = workers[n]; pipe.send((command, args))
        assert pipe.poll(20), 'Worker stalled: ' + command
        response = pipe.recv()
        assert response[0] == ('error' if fail else 'ok'), response
        if fail:
            assert response[1] in ('ContinuationConflict', 'ValidationError'), response
        return response

    try:
        context = multiprocessing.get_context('spawn')
        for _ in range(2):
            parent, child = context.Pipe()
            process = context.Process(target=worker, args=(child, root)); process.start()
            workers.append((parent, process)); assert parent.poll(20)
            ready = parent.recv(); assert ready[0] == 'ready'; print('CONNECTION', ready[1])
        source = fixture(True, add_days(nowdate(), -1))
        args = dict(line_id=source.lines[0].name, facts={'hours':0.5, 'result':'Blocked'}, create_new=True)
        winner = call(0, 'continue', **args)[1]; names.append(winner['work_log'])
        loser = call(1, 'continue', fail=True, **args)
        assert loser[1] == 'ContinuationConflict'
        call(0, 'commit')
        call(1, 'continue', fail=True, **args)
        frappe.db.rollback()
        assert frappe.db.count(c.LINE, {'continued_from': source.lines[0].name}) == 1
        print('PASS API same-source race: exactly one successor')

        source, destination = fixture(True), fixture()
        args = dict(line_id=source.lines[0].name, facts={'hours':0.5, 'result':'Blocked'},
                    destination=destination.name, expected_modified=str(destination.modified))
        call(0, 'approve', name=destination.name)
        call(1, 'continue', fail=True, **args)
        call(0, 'commit')
        call(1, 'continue', fail=True, **args)
        print('PASS API destination approval lock and current-state rejection')

        destination = fixture()
        args.update(destination=destination.name, expected_modified=str(destination.modified))
        call(0, 'edit', name=destination.name); call(0, 'commit')
        stale = call(1, 'continue', fail=True, **args)
        assert stale[1] == 'ContinuationConflict'
        print('PASS API stale destination rejection')

        blocked = fixture()
        frappe.db.rollback(); before = fingerprint()
        call(0, 'lock', name=blocked.name)
        destination.reload()
        failure = call(1, 'late_conflict', fail=True, line_id=source.lines[0].name, blocked=blocked.name,
                       destination=destination.name, expected_modified=str(destination.modified))
        assert failure[1] == 'ContinuationConflict'
        call(0, 'rollback'); frappe.db.rollback()
        assert fingerprint() == before
        assert not frappe.db.exists(c.LINE, {'continued_from': source.lines[0].name})
        print('PASS API actual destination DML then NOWAIT conflict: complete rollback', before)
    finally:
        for pipe, process in workers:
            if process.is_alive(): pipe.send(('exit', {})); process.join(5)
            if process.is_alive(): process.terminate(); process.join()
            pipe.close()
        frappe.db.rollback()
        for name in names:
            frappe.db.delete('RPM Work Log Review Event', {'work_log': name})
            frappe.db.delete(c.LINE, {'parent': name, 'parenttype': c.PARENT})
            frappe.db.delete(c.PARENT, {'name': name})
        restore_identity(identity); frappe.db.commit()
        assert fingerprint() == initial
        print('CONTINUATION_API_CONCURRENCY_PASS', initial)
        frappe.destroy()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(); parser.add_argument('--package-root', required=True)
    run(parser.parse_args().package_root)
