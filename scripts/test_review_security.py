"""Real Document/RPC security checks; disposable fixture only, all writes rollback.

Run with bench Python from sites on analysis-fresh.internal. Candidate hooks must
already be loaded by the isolated runner; this test does not install app code.
"""
import hashlib
import json
from types import SimpleNamespace

import frappe
from frappe.handler import execute_cmd
from rpm_worklog import review

frappe.init(site='analysis-fresh.internal')
frappe.connect()
assert frappe.conf.get('rpm_worklog_managed')
DT = 'RPM Daily Work Log'
LINE = 'RPM Work Log Line'
OWNER = 'analysis-release-0@example.invalid'
MANAGER = 'analysis-release-1@example.invalid'
OTHER = 'analysis-release-2@example.invalid'


def facts():
    return {dt: frappe.db.sql('SELECT * FROM `tab' + dt + '` ORDER BY name', as_dict=True)
            for dt in (DT, LINE, 'RPM Work Log Review Event', 'RPM Work Target')}


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, default=str).encode()).hexdigest()


def rpc(cmd, **args):
    frappe.form_dict = frappe._dict(args)
    return execute_cmd(cmd)


def rejected(label, action, locked=False):
    before = digest(facts())
    frappe.db.savepoint('security_attempt')
    try:
        try:
            action()
        except (frappe.PermissionError, frappe.ValidationError, frappe.TimestampMismatchError) as exc:
            if locked:
                assert isinstance(exc, frappe.ValidationError) and 'This work log is locked' in str(exc), (label, exc)
            assert digest(facts()) == before, label + ': rejected write changed DB'
            print('REJECTED', label, type(exc).__name__)
        else:
            raise AssertionError(label + ': write unexpectedly succeeded')
    finally:
        frappe.db.rollback(save_point='security_attempt')


def fixture():
    return frappe.get_doc(dict(doctype=DT, title='Review security fixture', employee='ARF-0',
        work_date='2090-01-01', lines=[dict(work_item='original', hours=1, quantity=2,
        result='In Progress', note='original'), dict(work_item='second', hours=1, result='Blocked')])).insert()


def changed_line(name, **changes):
    line = frappe.get_doc(LINE, name)
    line.update(dict(note='attempt', **changes))
    return line


baseline = digest(facts())
try:
    frappe.set_user('Administrator')
    # Exact roles distinguish an ordinary other employee from Management.
    for user, roles in [(OWNER, ['Employee', 'RPM Work Log Pilot']),
                        (MANAGER, ['Employee', 'RPM Work Log Manager Pilot']),
                        (OTHER, ['Employee', 'RPM Work Log Pilot'])]:
        u = frappe.get_doc('User', user)
        u.set('roles', [dict(role=role) for role in roles]); u.save()
    frappe.db.set_value('Employee', 'ARF-0', 'reports_to', 'ARF-1')
    frappe.local.request = SimpleNamespace(method='POST')
    frappe.set_user(OWNER)
    doc = fixture()
    destination = fixture()

    for state in ('Draft', 'Pending Review', 'Returned'):
        doc.reload(); assert doc.review_state == state
        doc.title = 'Edited ' + state
        doc.lines[0].hours = 2
        doc.append('lines', dict(work_item='temporary', hours=0.5, result='In Progress'))
        rpc('frappe.client.save', doc=doc.as_json())
        doc.reload(); assert doc.review_state == state and doc.total_hours == 3.5
        doc.remove(doc.lines[-1]); rpc('frappe.client.save', doc=doc.as_json())
        doc.reload(); assert doc.review_state == state and doc.total_hours == 3
        # Existing direct save semantics remain allowed; deliberately no total recalculation fix.
        frappe.db.savepoint('nonapproved_direct')
        direct = changed_line(doc.lines[0].name, hours=2.25)
        rpc('frappe.client.save', doc=direct.as_json())
        assert frappe.db.get_value(LINE, direct.name, 'hours') == 2.25
        assert frappe.db.get_value(DT, doc.name, 'total_hours') == 3
        frappe.db.rollback(save_point='nonapproved_direct')
        print('ALLOWED', state, 'parent edit/add/remove; direct save scope boundary retained')
        if state == 'Draft':
            review.transition(doc.name, 'submit', doc.modified)
        elif state == 'Pending Review':
            for actor in (OTHER, MANAGER):
                frappe.set_user(actor)
                rejected(actor + ' parent', lambda: rpc('frappe.client.save', doc=doc.as_json()))
                rejected(actor + ' child', lambda: rpc('frappe.client.save', doc=changed_line(doc.lines[0].name).as_json()))
            frappe.set_user('Administrator')
            u = frappe.get_doc('User', OTHER)
            u.set('roles', [dict(role='Employee'), dict(role='RPM Worklog Management')]); u.save()
            frappe.set_user(OTHER)
            assert 'RPM Work Log Pilot' not in frappe.get_roles()
            rejected('Management parent', lambda: rpc('frappe.client.save', doc=doc.as_json()))
            rejected('Management child', lambda: rpc('frappe.client.save', doc=changed_line(doc.lines[0].name).as_json()))
            rejected('Management review', lambda: review.transition(doc.name, 'approve', doc.modified))
            frappe.set_user(MANAGER)
            assert review.is_manager(doc)
            review.transition(doc.name, 'return', doc.modified, 'Correct this')
            frappe.set_user(OWNER)
    doc.reload(); assert doc.review_state == 'Returned'
    review.transition(doc.name, 'submit', doc.modified)
    doc.reload(); assert doc.review_state == 'Pending Review'
    stale_parent = doc.as_json()
    stale_child = changed_line(doc.lines[0].name).as_json()
    frappe.set_user(MANAGER)
    review.transition(doc.name, 'approve', doc.modified)
    frappe.set_user(OWNER)
    rejected('stale parent after approval', lambda: rpc('frappe.client.save', doc=stale_parent))
    rejected('stale child after approval', lambda: rpc('frappe.client.save', doc=stale_child), locked=True)
    doc.reload(); assert doc.review_state == 'Approved'
    for actor in (OWNER, 'Administrator'):
        frappe.set_user(actor)
        def parent_change(child=False):
            p = frappe.get_doc(DT, doc.name)
            if child: p.lines[0].hours = 7
            else: p.title = 'attempt'
            return rpc('frappe.client.save', doc=p.as_json())
        rejected(actor + ' parent', parent_change, locked=True)
        rejected(actor + ' child via parent', lambda: parent_change(True), locked=True)
        rejected(actor + ' direct child RPC', lambda: rpc('frappe.client.save', doc=changed_line(doc.lines[0].name, hours=7).as_json()), locked=True)
        rejected(actor + ' direct child Document', lambda: changed_line(doc.lines[0].name, hours=7).save(), locked=True)
        rejected(actor + ' child set_value', lambda: rpc('frappe.client.set_value', doctype=LINE, name=doc.lines[0].name, fieldname='hours', value=7), locked=True)
        for field, value in [('parent', destination.name), ('parenttype', 'Employee'), ('parentfield', 'not_lines')]:
            rejected(actor + ' forged ' + field, lambda f=field, v=value: rpc('frappe.client.save', doc=changed_line(doc.lines[0].name, **{f:v}).as_json()))
        # Invoke Document too: framework permission validation may reject malformed
        # parenttype/parentfield before the hook, but owner/Admin cannot escape it.
        rejected(actor + ' forged all relations', lambda: changed_line(doc.lines[0].name, parent=destination.name, parenttype=DT, parentfield='lines').save(), locked=True)
        def transplant(new_parent=False):
            target = frappe.get_doc(DT, destination.name)
            if new_parent:
                target = frappe.get_doc(dict(doctype=DT, title='Forged child identity',
                    employee='ARF-0', work_date='2090-01-01'))
            target.append('lines', frappe.get_doc(LINE, doc.lines[0].name).as_dict())
            return rpc('frappe.client.save', doc=target.as_json())
        rejected(actor + ' transplant into existing parent', transplant, locked=True)
        # New-parent insertion regenerates child IDs: this is a copy, not a
        # write to the Approved line. Preserve that existing legal behavior.
        frappe.db.savepoint('copy_parent')
        original_line = frappe.db.get_value(LINE, doc.lines[0].name, ['parent', 'hours', 'note'], as_dict=True)
        copied = transplant(True)
        assert copied['lines'][0]['name'] != doc.lines[0].name
        assert frappe.db.get_value(LINE, doc.lines[0].name, ['parent', 'hours', 'note'], as_dict=True) == original_line
        frappe.db.rollback(save_point='copy_parent')
        print('ALLOWED', actor, 'new parent copy gets new child identity; Approved original unchanged')
        def new_line():
            return frappe.get_doc(dict(doctype=LINE, parent=doc.name, parenttype=DT,
                parentfield='lines', work_item='attempt', hours=1, result='In Progress'))
        rejected(actor + ' direct insert', lambda: new_line().insert(), locked=True)
        rejected(actor + ' new child save RPC', lambda: rpc('frappe.client.save', doc=new_line().as_json()), locked=True)
        rejected(actor + ' insert RPC', lambda: rpc('frappe.client.insert', doc=new_line().as_json()), locked=True)
        rejected(actor + ' direct delete', lambda: frappe.get_doc(LINE, doc.lines[0].name).delete(), locked=True)
        rejected(actor + ' delete RPC', lambda: rpc('frappe.client.delete', doctype=LINE, name=doc.lines[0].name), locked=True)
    print('REVIEW_SECURITY_PASS: DB unchanged after each rejection; all required roles/routes and stale sequence')
finally:
    frappe.db.rollback()
    assert digest(facts()) == baseline, 'Rollback did not restore business data'
    print('ROLLBACK_PASS', baseline)
    frappe.destroy()
