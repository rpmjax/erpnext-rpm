"""Two real Frappe connections, explicit pipe barriers, no timing-based sleeps.

Disposable analysis-fresh.internal only. Creates named test fixtures, commits
them for inter-connection visibility, then removes only those fixture records.
Unexpected changes to pre-existing business data are a hard failure.
"""
import multiprocessing
import os
import sys
import traceback

import frappe
from rpm_worklog import continuation as c
from test_continuation_invariants import (legacy_parent, tracked, append_successor,
    fingerprint, OWNER, identity_fixture, restore_identity)

ROOT = os.path.dirname(c.__file__)
SITE = 'analysis-fresh.internal'


def worker(pipe):
    sys.path.insert(0, os.path.dirname(ROOT))
    import frappe
    from rpm_worklog import continuation as c, hooks
    from test_continuation_invariants import append_successor, OWNER
    frappe.init(site=SITE); frappe.connect(); frappe.set_user(OWNER)
    events = frappe.get_doc_hooks()
    for dt, spec in hooks.doc_events.items():
        events[dt] = {k: [v] if isinstance(v, str) else v for k, v in spec.items()}
    pipe.send(('ready', frappe.db.sql('SELECT CONNECTION_ID()')[0][0]))
    loaded = None
    try:
        while True:
            command, args = pipe.recv()
            if command == 'exit':
                break
            try:
                if command == 'append':
                    append_successor(frappe.get_doc(c.PARENT, args[0]), args[1])
                elif command == 'state':
                    doc = frappe.get_doc(c.PARENT, args[0])
                    with c._internal_write():
                        doc.lines[0].continuation_state = args[1]
                        doc.save()
                elif command == 'edit':
                    doc = frappe.get_doc(c.PARENT, args[0])
                    doc.title = 'Concurrent ordinary edit'
                    doc.save()
                elif command == 'load':
                    loaded = frappe.get_doc(c.PARENT, args[0])
                elif command == 'save_loaded':
                    loaded.title = 'Stale ordinary editor'
                    loaded.save()
                elif command == 'state_loaded':
                    with c._internal_write():
                        loaded.lines[0].continuation_state = args[0]
                        loaded.save()
                elif command == 'date':
                    doc = frappe.get_doc(c.PARENT, args[0]); doc.work_date = args[1]; doc.save()
                elif command == 'delete':
                    frappe.get_doc(c.LINE, args[0]).delete(ignore_permissions=True)
                elif command == 'approve_fixture':
                    # Same parent lock used by review.transition; the synthetic
                    # fixture avoids generating real employee review history.
                    from rpm_worklog.review import lock
                    lock(args[0])
                    frappe.db.set_value(c.PARENT, args[0], 'review_state', 'Approved')
                elif command == 'lock':
                    c.current_parent(args[0])
                elif command == 'dml_then_conflict':
                    from rpm_worklog import review
                    doc = frappe.get_doc(c.PARENT, args[0]); doc.title = 'Rollback sentinel'
                    with c._internal_write():
                        doc.lines[0].continuation_state = 'Tracked'
                        doc.lines[0].note = 'Rollback child DML'
                        doc.save()
                    token = review._EVENT_WRITE.set(True)
                    try:
                        frappe.get_doc(dict(doctype='RPM Work Log Review Event',
                            work_log=doc.name, action='fixture', actor=OWNER,
                            from_state='Draft', to_state='Draft')).insert(ignore_permissions=True)
                    finally:
                        review._EVENT_WRITE.reset(token)
                    c.current_parent(args[1])
                elif command == 'commit':
                    frappe.db.commit()
                elif command == 'rollback':
                    frappe.db.rollback()
                else:
                    raise AssertionError(command)
                pipe.send(('ok', None))
            except Exception as exc:
                # Explicit non-HTTP operation boundary. No subsequent business
                # write runs in the failed transaction.
                frappe.db.rollback()
                pipe.send(('error', type(exc).__name__, traceback.format_exc()))
    finally:
        frappe.db.rollback(); frappe.destroy(); pipe.close()


def run():
    assert frappe.local.site == SITE
    initial = fingerprint()
    identity = identity_fixture()
    frappe.db.commit()
    names = []
    workers = []
    context = multiprocessing.get_context('spawn')

    def call(number, command, *args, fail=False):
        pipe, process = workers[number]
        pipe.send((command, args))
        if not pipe.poll(15):
            raise AssertionError('Worker blocked: ' + command)
        result = pipe.recv()
        assert result[0] == ('error' if fail else 'ok'), (command, result)
        if fail:
            assert result[1] in ('QueryTimeoutError', 'QueryDeadlockError',
                'ValidationError', 'TimestampMismatchError', 'UniqueValidationError'), result
        return result

    def fixture(tracking=True):
        frappe.set_user(OWNER)
        p = legacy_parent()
        names.append(p.name)
        if tracking:
            tracked(p)
        frappe.db.commit()
        return p

    try:
        for _ in range(2):
            parent, child = context.Pipe()
            process = context.Process(target=worker, args=(child,)); process.start()
            assert parent.poll(15)
            ready = parent.recv(); assert ready[0] == 'ready'
            print('CONNECTION', ready[1])
            workers.append((parent, process))
        # A: source lock/UNIQUE foundation. No second successor can be saved.
        source, left, right = fixture(), fixture(False), fixture(False)
        call(0, 'append', left.name, source.lines[0].name)
        call(1, 'append', right.name, source.lines[0].name, fail=True)
        call(0, 'commit')
        call(1, 'append', right.name, source.lines[0].name, fail=True)
        print('PASS A same source / two successors')

        # B/E: a state writer and graph writer contend on the same source row.
        source, dest = fixture(), fixture(False)
        call(0, 'state', source.name, 'Stopped')
        call(1, 'append', dest.name, source.lines[0].name, fail=True)
        call(0, 'commit')
        call(1, 'append', dest.name, source.lines[0].name, fail=True)
        call(1, 'state', source.name, 'Tracked'); call(1, 'commit')
        call(0, 'load', source.name)
        call(1, 'state', source.name, 'Stopped'); call(1, 'commit')
        call(0, 'state_loaded', 'Stopped', fail=True)
        call(1, 'state', source.name, 'Tracked'); call(1, 'commit')
        print('PASS B/E Stop conflict and controlled rejoin')

        # C: relevant parent approval lock rejects graph mutation. Use the
        # explicit NOWAIT helper rather than waiting inside native save first.
        call(0, 'approve_fixture', dest.name)
        call(1, 'lock', dest.name, fail=True)
        call(0, 'commit')
        call(1, 'append', dest.name, source.lines[0].name, fail=True)
        print('PASS C destination approval')

        # D: native save takes a blocking lock before hooks. Check the shared
        # fail-fast guard while it owns that lock, then verify fresh save works.
        dest = fixture(False)
        call(0, 'edit', dest.name)
        call(1, 'lock', dest.name, fail=True)
        call(0, 'commit')
        call(1, 'append', dest.name, source.lines[0].name); call(1, 'commit')
        source, dest = fixture(), fixture(False)
        call(0, 'load', dest.name)
        call(1, 'append', dest.name, source.lines[0].name); call(1, 'commit')
        call(0, 'save_loaded', fail=True)
        print('PASS D parent ordinary save lock integration')

        # F: tracked deletion is forbidden even before a successor exists.
        source, dest = fixture(), fixture(False)
        call(0, 'append', dest.name, source.lines[0].name)
        call(1, 'delete', source.lines[0].name, fail=True)
        call(0, 'commit')
        call(1, 'delete', source.lines[0].name, fail=True)
        print('PASS F delete/reference')

        # G: committed source date must be re-read, not an old RR snapshot.
        source, dest = fixture(), fixture(False)
        call(0, 'date', source.name, '2090-01-02')
        call(1, 'append', dest.name, source.lines[0].name, fail=True)
        call(0, 'commit')
        call(1, 'append', dest.name, source.lines[0].name, fail=True)
        print('PASS G date/reference')

        # Real parent + child DML before a separate lock conflict. Explicit
        # operation rollback must restore all three business tables.
        a, b = fixture(False), fixture(False)
        frappe.db.rollback(); before = fingerprint()
        call(0, 'lock', b.name)
        result = call(1, 'dml_then_conflict', a.name, b.name, fail=True)
        assert result[1] == 'QueryTimeoutError' and 'current_parent(args[1])' in result[2]
        call(0, 'rollback')
        frappe.db.rollback(); assert fingerprint() == before
        print('PASS actual DML then conflict full rollback', before)
    finally:
        for pipe, process in workers:
            if process.is_alive():
                pipe.send(('exit', ())); process.join(5)
            if process.is_alive():
                process.terminate(); process.join()
            pipe.close()
        frappe.db.rollback()
        # Explicit teardown of only this disposable test's named fixture rows.
        for name in names:
            frappe.db.delete('RPM Work Log Review Event', {'work_log': name})
            frappe.db.delete(c.LINE, {'parent': name, 'parenttype': c.PARENT})
            frappe.db.delete(c.PARENT, {'name': name})
        restore_identity(identity)
        frappe.db.commit()
        assert fingerprint() == initial, 'Pre-existing business data changed'
        print('CONCURRENCY_FIXTURE_FINGERPRINT_PASS', initial)


if __name__ == '__main__':
    run()
