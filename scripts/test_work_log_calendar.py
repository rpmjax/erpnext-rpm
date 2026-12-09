"""Disposable-site rollback checks; load candidate /tmp code without installing it.

Run only on analysis-fresh.internal in the isolated release container, after copying
calendar.py to /tmp/rpm_calendar_candidate.py and hooks.py to /tmp/rpm_calendar_hooks.py.
No migrate, site config changes, app replacement or business-site fixtures.
"""
import importlib.util
import json
import sys
from unittest.mock import patch

import frappe
from werkzeug.test import EnvironBuilder
from werkzeug.wrappers import Request

frappe.init(site='analysis-fresh.internal')
frappe.connect()
assert frappe.local.site == 'analysis-fresh.internal'
assert frappe.__version__ == '16.33.0'

def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module

service = load('rpm_worklog.calendar', '/tmp/rpm_calendar_candidate.py')
import rpm_worklog
rpm_worklog.calendar = service
hooks = load('calendar_candidate_hooks', '/tmp/rpm_calendar_hooks.py')
original_hooks = frappe.get_hooks
def candidate_hooks(hook=None, *args, **kwargs):
    if hook == 'override_whitelisted_methods':
        return {k:[v] for k,v in hooks.override_whitelisted_methods.items()}
    return original_hooks(hook, *args, **kwargs)

def denied(fn, classes=(frappe.PermissionError, frappe.ValidationError)):
    try:
        fn()
    except classes:
        frappe.clear_messages()
        return
    raise AssertionError('Expected rejection')

checks = []
baseline = {dt:frappe.db.count(dt) for dt in ('RPM Daily Work Log','RPM Work Log Line','Event')}
user = 'analysis-release-0@example.invalid'
other = 'analysis-release-1@example.invalid'
def query(start='2090-12-01', end='2091-01-01', **kw):
    return service.events(start, end, **kw)

try:
    frappe.set_user('Administrator')
    assert frappe.db.exists('Employee','ARF-0')
    frappe.get_doc('User',user).add_roles('RPM Work Log Pilot')
    frappe.get_doc('User',other).add_roles('RPM Work Log Manager Pilot','RPM Worklog Management')
    seeds = [
        ('A','2090-12-01',user,'ARF-0',0,'Draft'),
        ('B','2090-12-01',user,'ARF-0',0,'Pending Review'),
        ('C','2090-12-31',user,'ARF-0',0,'Approved'),
        ('D','2090-12-31',user,'ARF-0',1,'Returned'),
        ('NEXT','2091-01-01',user,'ARF-0',0,'Draft'),
        ('CANCEL','2090-12-15',user,'ARF-0',2,'Draft'),
        ('FOREIGN','2090-12-15',other,'ARF-1',0,'Draft'),
        ('OWNER','2090-12-15',other,'ARF-0',0,'Draft'),
        ('EMPLOYEE','2090-12-15',user,'ARF-1',0,'Draft'),
        ('LEAP','2092-02-29',user,'ARF-0',0,'Draft'),
    ]
    for suffix, day, owner, employee, status, review in seeds:
        frappe.db.sql('''INSERT INTO `tabRPM Daily Work Log`
            (name,owner,employee,work_date,docstatus,review_state,title)
            VALUES (%s,%s,%s,%s,%s,%s,'secret content not for calendar')''',
            ('CAL-TEST-'+suffix,owner,employee,day,status,review))
    descriptions = [
        ('A-BLANK', 'A', 1, '   ', 'lines'),
        ('A-WRONG-FIELD', 'A', 1, 'Ignore this unrelated child field', 'other'),
        ('A-FIRST', 'A', 2, '  第一筆有效工作  ', 'lines'),
        ('A-LATER', 'A', 3, '後續工作列', 'lines'),
        ('FOREIGN-FIRST', 'FOREIGN', 1, 'Other employee private work', 'lines'),
    ]
    for name, parent, idx, item, parentfield in descriptions:
        frappe.db.sql('''INSERT INTO `tabRPM Work Log Line`
            (name,parent,parenttype,parentfield,idx,work_item)
            VALUES (%s,%s,'RPM Daily Work Log',%s,%s,%s)''',
            ('CAL-TEST-LINE-'+name, 'CAL-TEST-'+parent, parentfield, idx, item))
    frappe.set_user(user)
    result = query()
    assert [e['id'] for e in result['events']] == ['CAL-TEST-A','CAL-TEST-B','CAL-TEST-C','CAL-TEST-D']
    assert all(set(e)=={'id','title','start','end','allDay','work_items','review_state','total_hours','entries'}
        for e in result['events'])
    assert [e['title'] for e in result['events']] == ['第一筆有效工作'] + ['（未填工作內容）'] * 3
    assert [e['work_items'] for e in result['events']] == [['第一筆有效工作','後續工作列'], [], [], []]
    assert [e['review_state'] for e in result['events']] == ['Draft','Pending Review','Approved','Returned']
    assert [e['work_item'] for e in result['events'][0]['entries']] == ['', '第一筆有效工作', '後續工作列']
    assert result['events'][0]['entries'][0]['quantity'] == result['events'][0]['entries'][0]['hours'] == 0
    assert result['events'][-1]['end']=='2091-01-01'
    snapshot=frappe.db.sql('SELECT name,work_date,docstatus,review_state FROM `tabRPM Daily Work Log` ORDER BY name')
    assert len(query('2091-01-01','2091-02-01')['events'])==1
    assert query('2092-02-01','2092-03-01')['events'][0]['end']=='2092-03-01'
    assert query('2093-01-01','2093-02-01')['events']==[]
    for key in ('employee','name','doctype','fields','scope','filters'):
        denied(lambda: query(**{key:'ARF-1'}))
    for first,last in [('2090-12-31','2090-12-01'),('2090-12-01','2090-12-01'),
                       ('2090-01-01','2090-12-31'),('2090-02-30','2090-03-01'),
                       ('2090-01-01T00:00:00Z','2090-02-01')]:
        denied(lambda: query(first,last))
    with patch.object(service,'MAX_EVENTS',1): denied(query)
    with patch.object(frappe.db,'sql',side_effect=RuntimeError('database unavailable')):
        denied(query, (RuntimeError,))
    assert snapshot==frappe.db.sql('SELECT name,work_date,docstatus,review_state FROM `tabRPM Daily Work Log` ORDER BY name')
    checks.append('Self AND owner, all nonblank descriptions in row order, one event per log, tampering, bounds, field contract')

    frappe.set_user(other)
    # Manager/Management alone cannot use Self.
    frappe.get_doc('User',other).remove_roles('RPM Work Log Pilot')
    frappe.clear_cache(user=other)
    denied(query)
    frappe.set_user('Guest'); denied(query)
    frappe.set_user(user)
    with patch.object(frappe.db,'get_value',return_value=0): denied(query)
    from rpm_worklog import review
    with patch.object(frappe,'get_all',return_value=[]): denied(query)
    with patch.object(frappe,'get_all',return_value=[frappe._dict(name='x'),frappe._dict(name='y')]): denied(query)
    checks.append('Guest, disabled, no/duplicate Employee, no Self role denied')

    # Real RPC handler and override resolution, using candidate hooks in this process only.
    import frappe.handler
    from frappe.desk import calendar as native
    frappe.local.request = Request(EnvironBuilder(method='POST').get_environ())
    original_cmd = 'frappe.desk.calendar.update_event'
    args = json.dumps(dict(doctype=service.DOCTYPE,name='CAL-TEST-A',work_date='2090-12-20'))
    mapping = json.dumps(dict(start='work_date',end='work_date'))
    frappe.local.form_dict = frappe._dict(cmd=original_cmd,args=args,field_map=mapping)
    with patch.object(frappe,'get_hooks',candidate_hooks):
        assert frappe.override_whitelisted_method(original_cmd)=='rpm_worklog.calendar.update_event'
        denied(lambda: frappe.handler.execute_cmd(original_cmd))
        assert str(frappe.db.get_value(service.DOCTYPE,'CAL-TEST-A','work_date'))=='2090-12-01'
        with patch.object(native,'update_event',return_value='delegated') as delegate:
            other_args=json.dumps(dict(doctype='Event',name='EXISTING-EVENT'))
            frappe.local.form_dict.args=other_args
            assert frappe.handler.execute_cmd(original_cmd)=='delegated'
            delegate.assert_called_once_with(args=other_args,field_map=mapping)
        event=frappe.get_doc(dict(doctype='Event',subject='Calendar delegation regression',
            starts_on='2090-12-01 09:00:00',ends_on='2090-12-01 10:00:00',event_type='Private')).insert()
        frappe.local.form_dict.args=json.dumps(dict(doctype='Event',name=event.name,
            starts_on='2090-12-02 09:00:00',ends_on='2090-12-02 10:00:00'))
        frappe.local.form_dict.field_map=json.dumps(dict(start='starts_on',end='ends_on'))
        frappe.handler.execute_cmd(original_cmd)
        assert str(frappe.db.get_value('Event',event.name,'starts_on'))=='2090-12-02 09:00:00'
        # Preserve native denied-write behavior for another existing DocType.
        frappe.local.form_dict.args=json.dumps(dict(doctype='Company',name=frappe.db.get_value('Employee','ARF-0','company'),company_name='Changed'))
        frappe.local.form_dict.field_map=json.dumps(dict(start='company_name',end='company_name'))
        denied(lambda: frappe.handler.execute_cmd(original_cmd))
        frappe.local.request = Request(EnvironBuilder(method='GET').get_environ())
        frappe.local.form_dict=frappe._dict(cmd='rpm_worklog.calendar.events',start='2090-12-01',end='2091-01-01',employee='ARF-1')
        denied(lambda: frappe.handler.execute_cmd('rpm_worklog.calendar.events'))
        del frappe.local.form_dict['employee']
        assert len(frappe.handler.execute_cmd('rpm_worklog.calendar.events')['events'])==4
        frappe.local.request = Request(EnvironBuilder(method='POST').get_environ())
        denied(lambda: frappe.handler.execute_cmd('rpm_worklog.calendar.events'))
    checks.append('actual Frappe RPC dispatch, target denied, other delegated once, native permission preserved')

    # Normal document save remains allowed by the original Worklog hooks.
    frappe.local.form_dict=frappe._dict()
    doc=frappe.get_doc(dict(doctype=service.DOCTYPE,title='Calendar form regression',
        employee='ARF-0',work_date='2090-12-02',lines=[dict(result='In Progress',hours=1,quantity=0)]))
    doc.insert()
    doc.work_date='2090-12-03'; doc.save()
    assert str(frappe.db.get_value(service.DOCTYPE,doc.name,'work_date'))=='2090-12-03'
    frappe.db.set_value(service.DOCTYPE,doc.name,'review_state','Approved')
    doc.reload(); doc.work_date='2090-12-04'; denied(doc.save)
    checks.append('normal draft Form save date allowed; Approved still locked')
    print('CALENDAR_BACKEND_PASS: '+'; '.join(checks))
finally:
    frappe.db.rollback()
    assert baseline == {dt:frappe.db.count(dt) for dt in baseline}, 'Rollback must preserve original row counts'
    frappe.destroy()
