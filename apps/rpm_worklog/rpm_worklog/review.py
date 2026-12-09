import json
from contextvars import ContextVar
import frappe
from frappe import _
from frappe.utils import get_datetime, getdate
from rpm_worklog.rules import validate_data

_EVENT_WRITE = ContextVar('rpm_review_event_write', default=False)
DT = 'RPM Daily Work Log'

def describe_save_conflict(request, response):
    """Clarify only the native Desk Save error, after Frappe has rejected the write."""
    if (request.method != 'POST' or request.path != '/api/method/frappe.desk.form.save.savedocs'
            or response is None or response.status_code < 400 or frappe.form_dict.get('action') != 'Save'):
        return
    payload = response.get_json(silent=True)
    if not isinstance(payload, dict) or payload.get('exc_type') != 'TimestampMismatchError':
        return
    try:
        doc = json.loads(frappe.form_dict.get('doc', ''))
        messages = json.loads(payload.get('_server_messages', '[]'))
        if not isinstance(doc, dict) or doc.get('doctype') != DT or not isinstance(messages, list):
            return
        last = json.loads(messages[-1]) if messages else None
    except (TypeError, ValueError):
        return
    if not isinstance(last, dict) or not last.get('raise_exception'):
        return
    last.update(
        title='工作紀錄已有更新',
        message=(
            '<p class="mb-3"><strong>本次修改尚未儲存。</strong>你輸入的內容仍在畫面上。</p>'
            '<ol class="mb-0 ps-4">'
            '<li class="mb-2">關閉提示，<strong>先複製要保留的內容</strong>。</li>'
            '<li class="mb-2">點工作單右上角 <strong>⋯ → Reload</strong>，載入最新版本。</li>'
            '<li>核對最新紀錄，補回你的修改後再儲存。</li>'
            '</ol>'
        ),
    )
    messages[-1] = json.dumps(last, ensure_ascii=False)
    payload['_server_messages'] = json.dumps(messages, ensure_ascii=False)
    response.set_data(json.dumps(payload, ensure_ascii=False))

def lock(name):
    rows = frappe.db.sql('SELECT name, modified, review_state, return_reason, employee, work_date '
                         'FROM `tabRPM Daily Work Log` WHERE name=%s FOR UPDATE', (name,), as_dict=True)
    if not rows:
        frappe.throw(_('Work log not found'))
    return rows[0]

def require_available_work_date(doc, old):
    day = getdate(doc.work_date)
    if old and old.employee == doc.employee and getdate(old.work_date) == day:
        return  # Historical duplicates remain editable at their original date.
    # Serialize new entries for this employee even when no Work Log exists yet.
    # A locking read of Work Logs then sees the latest committed rows.
    frappe.db.get_value('Employee', doc.employee, 'name', for_update=True)
    if frappe.db.sql('SELECT name FROM `tabRPM Daily Work Log` WHERE employee=%s AND work_date=%s '
                     'AND COALESCE(docstatus,0) != 2 AND name != %s LIMIT 1 FOR UPDATE',
                     (doc.employee, day, doc.name or '')):
        frappe.throw(_('這位員工在該日已有工作紀錄，請開啟既有原單。'))

def require_unapproved(parent):
    """Caller must hold the parent row lock until the write transaction ends."""
    if (parent.review_state or 'Draft') == 'Approved':
        frappe.throw(_('This work log is locked'))

def protect_line(doc, method=None, *, check_incoming=True):
    """Guard direct Document writes; parent saves already validate their parent.

    Read persisted ownership even when a payload claims to be new or reparents
    an existing line. Frappe may already hold child locks; additional locks use
    NOWAIT so conflicting lock orders abort rather than wait on each other.
    This deliberately does not recalculate non-Approved parent totals.
    """
    fields = ['parent', 'parenttype', 'parentfield']
    from rpm_worklog import continuation
    old = continuation.current_line(doc.name)
    parents = set()
    for relation in (old, doc if check_incoming else None):
        if relation and relation.parenttype == DT and relation.parent:
            parents.add(relation.parent)
    for name in sorted(parents):
        require_unapproved(continuation.current_parent(name))
    if old:
        current = frappe.db.sql('SELECT parent, parenttype, parentfield FROM `tabRPM Work Log Line` WHERE name=%s FOR UPDATE NOWAIT', (doc.name,), as_dict=True)
        if not current or any(current[0].get(field) != old.get(field) for field in fields):
            frappe.throw(_('Record changed; reload before continuing'), frappe.TimestampMismatchError)
    if method != 'on_trash' and (doc.parenttype != DT or doc.parentfield != 'lines' or not doc.parent):
        frappe.throw(_('Invalid work log line parent'))
    if check_incoming:
        continuation.validate_direct(doc, method)

def validate(doc, method=None):
    old = None
    if doc.is_new():
        if doc.review_state not in (None, '', 'Draft') or doc.return_reason:
            frappe.throw(_('Use the review actions to change status'))
        doc.review_state = 'Draft'
    else:
        old = lock(doc.name)
        if get_datetime(old.modified) != get_datetime(doc._original_modified):
            frappe.throw(_('Record changed; reload before continuing'), frappe.TimestampMismatchError)
        require_unapproved(old)
        if (doc.review_state or 'Draft') != (old.review_state or 'Draft') or (doc.return_reason or '') != (old.return_reason or ''):
            frappe.throw(_('Use the review actions to change status'))
    # Parent save writes children directly without their Document hooks. A
    # forged child ID must not move an Approved line into an editable parent.
    # The incoming parent is already checked above (or is not inserted yet).
    for line in doc.lines or []:
        protect_line(line, check_incoming=False)
    from rpm_worklog.continuation import validate_parent
    validate_parent(doc)
    validate_data(doc)
    require_available_work_date(doc, old)

def prevent_delete(doc, method=None):
    if not doc.is_new():
        state = lock(doc.name).review_state
        if state not in (None, '', 'Draft') or frappe.db.exists('RPM Work Log Review Event', {'work_log':doc.name}):
            frappe.throw(_('Reviewed work logs cannot be deleted'))
        from rpm_worklog.continuation import prevent_parent_delete
        prevent_parent_delete(doc)

def protect_event(doc, method=None):
    if not _EVENT_WRITE.get() or not doc.is_new():
        frappe.throw(_('Review history is immutable'))

def employee_for(user):
    rows = frappe.get_all('Employee', filters={'user_id':user,'status':'Active'}, fields=['name'], limit_page_length=2)
    if len(rows) != 1:
        frappe.throw(_('A unique active Employee is required'), frappe.PermissionError)
    return rows[0].name

def is_manager(doc):
    if 'RPM Work Log Manager Pilot' not in frappe.get_roles():
        return False
    manager = employee_for(frappe.session.user)
    employee = frappe.db.get_value('Employee', doc.employee, ['reports_to','status'], as_dict=True)
    return bool(employee and employee.status == 'Active' and employee.reports_to == manager and doc.employee != manager)

@frappe.whitelist(methods=['POST'])
def transition(name, action, expected_modified, reason=None):
    old = lock(name)
    doc = frappe.get_doc(DT, name)
    if get_datetime(old.modified) != get_datetime(expected_modified):
        frappe.throw(_('Record changed; reload before continuing'), frappe.TimestampMismatchError)
    state = old.review_state or 'Draft'
    manager_user = None
    if action == 'submit':
        doc.check_permission('write')
        if doc.employee != employee_for(frappe.session.user) or state not in ('Draft','Returned'):
            frappe.throw(_('Not allowed to submit this work log'), frappe.PermissionError)
        manager = frappe.db.get_value('Employee', doc.employee, 'reports_to')
        manager_user = frappe.db.get_value('Employee', manager, 'user_id') if manager else None
        if not manager_user or manager == doc.employee or frappe.db.get_value('Employee', manager, 'status') != 'Active' or not frappe.db.get_value('User', manager_user, 'enabled') or 'RPM Work Log Manager Pilot' not in frappe.get_roles(manager_user):
            frappe.throw(_('No enabled reviewer is configured'))
        validate_data(doc)
        target = 'Pending Review'
    elif action in ('approve','return'):
        if not is_manager(doc) or state != 'Pending Review':
            frappe.throw(_('Not allowed to review this work log'), frappe.PermissionError)
        if action == 'return' and not (reason or '').strip():
            frappe.throw(_('A return reason is required'))
        target = 'Approved' if action == 'approve' else 'Returned'
    else:
        frappe.throw(_('Unknown review action'))
    reason = (reason or '').strip() if action == 'return' else ''
    if len(reason) > 2000:
        frappe.throw(_('Return reason is too long'))
    # Only state fields change here; content is never accepted by this endpoint.
    frappe.db.set_value(DT, name, {'review_state':target,'return_reason':reason})
    token = _EVENT_WRITE.set(True)
    try:
        event = frappe.get_doc(dict(doctype='RPM Work Log Review Event', work_log=name,
            from_state=state,to_state=target,action=action,actor=frappe.session.user,
            event_time=frappe.utils.now_datetime(),reason=reason)).insert(ignore_permissions=True)
    finally:
        _EVENT_WRITE.reset(token)
    from rpm_worklog.notifications import notify_review
    notify_review(doc, event, manager_user)
    return {'name':name,'review_state':target}

@frappe.whitelist()
def history(name):
    doc = frappe.get_doc(DT,name)
    if not doc.has_permission('read') and not is_manager(doc):
        frappe.throw(_('Not permitted'), frappe.PermissionError)
    return frappe.get_all('RPM Work Log Review Event',filters={'work_log':name},fields=['from_state','to_state','actor','event_time','reason'],order_by='creation asc',limit_page_length=0)

@frappe.whitelist(methods=['POST'])
def bulk_submit(records):
    records = frappe.parse_json(records)
    if not isinstance(records, list) or not 1 <= len(records) <= 50:
        frappe.throw(_('Select between 1 and 50 work logs'))
    for row in records:
        if not isinstance(row, dict) or not isinstance(row.get('name'), str) or not row.get('modified'):
            frappe.throw(_('Invalid selection; refresh the list'))
    results = []
    seen = set()
    for index, row in enumerate(sorted(records, key=lambda r: r['name'])):
        name = row['name']
        if name in seen:
            results.append(dict(name=name,status='skipped',message=_('Duplicate selection')))
            continue
        seen.add(name)
        point = 'rpm_bulk_' + str(index)
        frappe.db.savepoint(point)
        try:
            if not frappe.db.exists(DT, name):
                frappe.throw(_('Not permitted or record unavailable'), frappe.PermissionError)
            old = lock(name)
            doc = frappe.get_doc(DT, name)
            if not doc.has_permission('write') or doc.employee != employee_for(frappe.session.user):
                frappe.throw(_('Not permitted or record unavailable'), frappe.PermissionError)
            if (old.review_state or 'Draft') not in ('Draft','Returned'):
                results.append(dict(name=name,status='skipped',message=_('Already pending or approved')))
                continue
            transition(name,'submit',row['modified'])
            results.append(dict(name=name,status='success',message=_('Sent for review')))
        except (frappe.PermissionError, frappe.ValidationError, frappe.TimestampMismatchError) as exc:
            frappe.db.rollback(save_point=point)
            message = _('Not permitted or record unavailable') if isinstance(exc,frappe.PermissionError) else str(exc)
            results.append(dict(name=name,status='failed',message=message))
    # Successful items commit with the request; each expected failure rolls back to its savepoint.
    return {'results':results, 'counts':{status:sum(r['status']==status for r in results) for status in ('success','skipped','failed')}}
