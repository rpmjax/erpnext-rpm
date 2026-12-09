"""Rollback-only test on the disposable analysis release fixture."""
import frappe
from frappe.client import save as api_save
from rpm_worklog.review import transition, history

frappe.init(site='analysis-fresh.internal')
frappe.connect()
assert frappe.conf.get('rpm_worklog_managed')

def denied(fn):
    try:
        fn()
    except (frappe.ValidationError, frappe.PermissionError, frappe.TimestampMismatchError):
        return
    raise AssertionError('Expected denial')

try:
    frappe.set_user('Administrator')
    owner = 'analysis-release-0@example.invalid'
    manager = 'analysis-release-1@example.invalid'
    other = 'analysis-release-2@example.invalid'
    for user, role in [(owner,'RPM Work Log Pilot'),(manager,'RPM Work Log Manager Pilot'),
                       (other,'RPM Worklog Management')]:
        frappe.get_doc('User',user).add_roles(role)
    frappe.db.set_value('Employee','ARF-0','reports_to','ARF-1')
    frappe.set_user(owner)
    doc = frappe.get_doc(dict(doctype='RPM Daily Work Log',title='Review edit regression',
        employee='ARF-0',work_date='2090-01-01',
        lines=[dict(work_item='Fixture',hours=1,quantity=2,result='In Progress')])).insert()

    def edit(state, hours):
        doc.reload()
        assert doc.review_state == state
        doc.title = 'Edited ' + state
        doc.lines[0].hours = hours
        doc.lines[0].note = state
        api_save(doc.as_json())
        doc.reload()
        assert doc.review_state == state and doc.total_hours == hours
        assert doc.lines[0].note == state and doc.lines[0].quantity == 2

    edit('Draft',1.5)
    doc.lines[0].start_time = '00:00:00'
    doc.lines[0].end_time = '14:00:00'
    doc.append('lines', dict(work_item='Overlapping activity', start_time='12:00:00',
        end_time='23:00:00', hours=1, result='In Progress'))
    api_save(doc.as_json())
    doc.reload()
    assert [row.hours for row in doc.lines] == [14, 11] and doc.total_hours == 25
    doc.lines[0].start_time = doc.lines[0].end_time = None
    doc.lines[0].hours = 1.5
    doc.remove(doc.lines[1])
    api_save(doc.as_json())
    doc.reload()
    assert doc.total_hours == 1.5
    transition(doc.name,'submit',doc.modified)
    edit('Pending Review',2)
    assert len(history(doc.name)) == 1
    # Status/reason forgery and validation remain enforced.
    doc.review_state='Draft'; denied(lambda:api_save(doc.as_json()))
    doc.reload();doc.lines[0].hours=25;denied(lambda:api_save(doc.as_json()))
    doc.reload()
    for user in (manager,other):
        frappe.set_user(user)
        denied(lambda:api_save(doc.as_json()))
    frappe.set_user(other)
    denied(lambda:transition(doc.name,'approve',doc.modified))
    frappe.set_user(manager)
    stale=doc.modified
    denied(lambda:transition(doc.name,'return',doc.modified,''))
    transition(doc.name,'return',doc.modified,'Please clarify')
    frappe.set_user(owner)
    edit('Returned',2.5)
    assert len(history(doc.name)) == 2
    transition(doc.name,'submit',doc.modified)
    doc.reload()
    frappe.set_user(manager)
    denied(lambda:transition(doc.name,'approve',stale))
    transition(doc.name,'approve',doc.modified)
    frappe.set_user(owner)
    doc.reload();doc.lines[0].hours=3
    denied(lambda:api_save(doc.as_json()))
    doc.reload();assert doc.total_hours==2.5 and doc.review_state=='Approved'
    assert [e.to_state for e in history(doc.name)] == [
        'Pending Review','Returned','Pending Review','Approved']
    frappe.set_user('Administrator')
    denied(doc.save)
    print('REVIEW_EDIT_PASS: API parent/child saves, preserved states/totals/history, transitions, isolation, stale review, Approved incl Administrator locked')
finally:
    frappe.db.rollback()
    frappe.destroy()
