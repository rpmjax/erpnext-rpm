"""Self-only projections and atomic continuation actions; no UI or implicit commit."""
from functools import wraps
import math

import frappe
from frappe.utils import get_datetime, getdate, nowdate
from rpm_worklog import continuation as c
from rpm_worklog.calendar import _date
from rpm_worklog.scope import log_scope


class ContinuationConflict(frappe.ValidationError):
    """Recognizable stale/contended action; the entire transaction was aborted."""


def conflict():
    frappe.throw('資料已變更，請重新載入／再試一次', ContinuationConflict)


def atomic(method):
    @wraps(method)
    def call(*args, **kwargs):
        try:
            return method(*args, **kwargs)
        except Exception as exc:
            # Also applies to trusted Python callers, not only HTTP dispatch.
            frappe.db.rollback()
            if isinstance(exc, (frappe.QueryDeadlockError, frappe.QueryTimeoutError,
                                frappe.UniqueValidationError, frappe.TimestampMismatchError)):
                conflict()
            raise
    return call


def arguments(extra):
    if set(extra) - {'cmd'}:
        frappe.throw('Unexpected continuation parameters')


def identity():
    _, params = log_scope('Self')
    return params


def own(parent, params, write=False):
    if (parent.employee != params['scope_me'] or parent.owner != params['scope_user']
            or parent.docstatus == 2):
        frappe.throw('Not permitted or record unavailable', frappe.PermissionError)
    parent.check_permission('write' if write else 'read')
    if write:
        c.require_own_write(parent)


def locked_parent(name):
    c.current_parent(name)
    # Pre-lock every child before native Document loading; avoid stale RR reads
    # and avoid introducing an additional blocking child lock in get_doc.
    frappe.db.sql('SELECT name FROM `tabRPM Work Log Line` WHERE parent=%s '
                  'AND parenttype=%s FOR UPDATE NOWAIT', (name, c.PARENT))
    return frappe.get_doc(c.PARENT, name, for_update=True)


def locked_source(line_id, write=False):
    params = identity()
    if not isinstance(line_id, str) or not line_id:
        frappe.throw('A source line is required')
    row = c.current_line(line_id)
    if not row or (row.parenttype, row.parentfield) != (c.PARENT, 'lines'):
        frappe.throw('Not permitted or record unavailable', frappe.PermissionError)
    parent = locked_parent(row.parent)
    own(parent, params, write=write)
    line = next((r for r in parent.lines if r.name == line_id), None)
    if not line:
        conflict()
    if c.successors(line_id):
        conflict()
    return parent, line


@frappe.whitelist(methods=['GET'])
def get_current_continuations(from_date=None, to_date=None, **extra):
    arguments(extra)
    where, params = log_scope('Self')
    # Unfiltered anti-existence: a successor outside display dates still hides
    # its predecessor. No successor JOIN and no aggregation of historical lines.
    where += ["l.continuation_state='Tracked'", "l.result IN ('In Progress','Blocked')",
              'NOT EXISTS (SELECT 1 FROM `tabRPM Work Log Line` s WHERE s.continued_from=l.name)']
    if from_date:
        _date(from_date)
        where.append('p.work_date >= %(from_date)s'); params['from_date'] = from_date
    if to_date:
        _date(to_date)
        where.append('p.work_date <= %(to_date)s'); params['to_date'] = to_date
    if from_date and to_date and from_date > to_date:
        frappe.throw('Invalid date range')
    rows = frappe.db.sql('''SELECT l.name AS line_id, p.name AS work_log, p.work_date,
        l.work_item, l.activity_type, l.item_code, l.item_name_snapshot,
        l.record_quantity, l.uom, l.result, p.review_state, l.continuation_state
        FROM `tabRPM Work Log Line` l JOIN `tabRPM Daily Work Log` p ON p.name=l.parent
        WHERE l.parenttype='RPM Daily Work Log' AND l.parentfield='lines' AND '''
        + ' AND '.join(where) + ' ORDER BY p.work_date DESC,p.name,l.idx,l.name LIMIT 1001',
        params, as_dict=True)
    if len(rows) > 1000:
        frappe.throw('待續工作過多，請縮小日期區間')
    readable = {}
    for row in rows:
        if row.work_log not in readable:
            readable[row.work_log] = frappe.get_doc(c.PARENT, row.work_log).has_permission('read')
    return dict(rows=[r for r in rows if readable[r.work_log]])


@frappe.whitelist(methods=['POST'])
@atomic
def track_selected(work_log_id, line_ids, expected_modified, **extra):
    arguments(extra)
    names = frappe.parse_json(line_ids) if isinstance(line_ids, str) else line_ids
    if (not isinstance(names, list) or not names or any(not isinstance(n, str) or not n for n in names)
            or len(set(names)) != len(names)):
        frappe.throw('請勾選有效的工作列')
    doc = locked_parent(work_log_id)
    own(doc, identity(), write=True)
    if not expected_modified or get_datetime(doc.modified) != get_datetime(expected_modified):
        conflict()
    rows = {row.name: row for row in doc.lines}
    changed, already_tracked, already_continued = [], [], []
    for name in sorted(names):
        row = rows.get(name)
        if not row or c.state(row) not in c.STATES:
            conflict()
        if c.successors(name):
            already_continued.append(name)
            continue
        if c.state(row) == 'Tracked':
            already_tracked.append(name)
            continue
        with c._internal_write():
            row.continuation_state = 'Tracked'
            row.save()
        changed.append(name)
    return dict(rows=changed, already_tracked=already_tracked, already_continued=already_continued)


@frappe.whitelist(methods=['GET'])
def get_today_destination_options(**extra):
    arguments(extra)
    where, params = log_scope('Self')
    params['today'] = nowdate()
    where += ['p.work_date=%(today)s', "COALESCE(p.review_state,'Draft') != 'Approved'"]
    rows = frappe.db.sql('SELECT p.name,p.title,p.modified,p.review_state '
        'FROM `tabRPM Daily Work Log` p WHERE ' + ' AND '.join(where)
        + ' ORDER BY p.name LIMIT 1001', params, as_dict=True)
    if len(rows) > 1000:
        frappe.throw('今日紀錄過多')
    occupied = frappe.db.sql('SELECT name FROM `tabRPM Daily Work Log` WHERE employee=%(scope_me)s '
                             'AND work_date=%(today)s AND COALESCE(docstatus,0) != 2 LIMIT 1', params)
    return dict(date=params['today'], destinations=[r for r in rows
        if frappe.get_doc(c.PARENT, r.name).has_permission('write')],
        can_create=not occupied and bool(frappe.has_permission(c.PARENT, 'create')))


@frappe.whitelist(methods=['GET'])
def get_continuation_actions(work_log_id, **extra):
    """Display hints only. Actions must still lock and revalidate every request."""
    arguments(extra)
    params = identity()
    doc = frappe.get_doc(c.PARENT, work_log_id)
    own(doc, params)
    writable = doc.review_state != 'Approved' and doc.has_permission('write')
    successors = {r[0] for r in frappe.db.sql(
        'SELECT DISTINCT s.continued_from FROM `tabRPM Work Log Line` s '
        'JOIN `tabRPM Work Log Line` l ON l.name=s.continued_from '
        'WHERE l.parent=%s AND l.parenttype=%s AND l.parentfield=%s',
        (doc.name, c.PARENT, 'lines'))}
    rows = []
    for line in doc.lines:
        tip = line.name not in successors
        state = c.state(line)
        rows.append(dict(line_id=line.name,
            can_track=bool(writable and tip and state == 'Not Tracked'),
            can_stop=bool(writable and tip and state == 'Tracked'),
            can_resume=bool(writable and tip and state == 'Stopped'),
            can_continue=bool(tip and state == 'Tracked'
                and line.result in ('In Progress', 'Blocked')
                and getdate(doc.work_date) <= getdate(nowdate()))))
    return dict(work_log=doc.name, modified=doc.modified, rows=rows)


def change_state(line_id, before, after):
    parent, line = locked_source(line_id, write=True)
    if c.state(line) != before:
        conflict()
    # Direct Line save changes only tracking metadata + native modified fields;
    # parent facts/totals/Review history are deliberately untouched.
    with c._internal_write():
        line.continuation_state = after
        line.save()
    return dict(line_id=line.name, work_log=parent.name, continuation_state=after)


@frappe.whitelist(methods=['POST'])
@atomic
def track_continuation(line_id, **extra):
    arguments(extra)
    return change_state(line_id, 'Not Tracked', 'Tracked')


@frappe.whitelist(methods=['POST'])
@atomic
def stop_continuation(line_id, **extra):
    arguments(extra)
    return change_state(line_id, 'Tracked', 'Stopped')


@frappe.whitelist(methods=['POST'])
@atomic
def resume_continuation(line_id, **extra):
    arguments(extra)
    return change_state(line_id, 'Stopped', 'Tracked')


def new_facts(source, facts):
    facts = frappe.parse_json(facts) if isinstance(facts, str) else facts
    allowed = {'work_item', 'hours', 'result', 'quantity', 'note', 'start_time', 'end_time'}
    if not isinstance(facts, dict) or set(facts) - allowed:
        frappe.throw('Invalid current-day facts')
    if 'hours' not in facts or 'result' not in facts:
        frappe.throw('請填寫今天的工時與結果')
    for key in ('hours', 'quantity'):
        value = facts.get(key, 0)
        try:
            number = float(value)
        except (TypeError, ValueError):
            frappe.throw('Invalid ' + key)
        if isinstance(value, bool) or not math.isfinite(number) or (key == 'hours' and not 0 < number <= 24) or number < 0:
            frappe.throw('Invalid ' + key)
    if facts['result'] not in ('In Progress', 'Blocked', 'Completed'):
        frappe.throw('Invalid result')
    row = dict(work_item=source.work_item, quantity=0)
    if source.activity_type and frappe.db.exists('Activity Type', source.activity_type):
        row['activity_type'] = source.activity_type
    item = frappe.db.get_value('Item', source.item_code,
        ['name', 'item_name', 'disabled', 'has_variants'], as_dict=True) if source.item_code else None
    if item and not item.disabled and not item.has_variants:
        row.update(item_code=item.name, item_name_snapshot=item.item_name)
        if source.work_item == f'{source.item_code} | {source.item_name_snapshot or ""}'[:140]:
            row['work_item'] = f'{item.name} | {item.item_name}'[:140]
    row.update(facts)
    # A user's new free description must not retain an unrelated material link.
    if 'work_item' in facts and facts['work_item'] != source.work_item:
        row.pop('item_code', None); row.pop('item_name_snapshot', None)
    if not isinstance(row['work_item'], str) or not row['work_item'].strip() or len(row['work_item']) > 140:
        frappe.throw('請填寫有效工作內容（最多 140 字）')
    return row


@frappe.whitelist(methods=['POST'])
@atomic
def continue_today(line_id, facts, destination=None, create_new=False,
                   expected_modified=None, **extra):
    arguments(extra)
    if create_new not in (False, True, 0, 1, '0', '1'):
        frappe.throw('Invalid destination choice')
    create_new = create_new in (True, 1, '1')
    if bool(destination) == create_new:
        frappe.throw('請明確選擇今日紀錄或建立新紀錄')
    source_parent, source = locked_source(line_id)
    if c.state(source) != 'Tracked' or source.result not in ('In Progress', 'Blocked'):
        conflict()
    today = nowdate()
    if getdate(source_parent.work_date) > getdate(today):
        frappe.throw('Continuation dates cannot go backwards')
    row = new_facts(source, facts)
    if create_new:
        doc = frappe.new_doc(c.PARENT)
        doc.update(dict(title='工作紀錄 ' + today,
            employee=source_parent.employee, work_date=today, lines=[]))
        c.require_own_write(doc)
    else:
        doc = locked_parent(destination)
        own(doc, identity(), write=True)
        if getdate(doc.work_date) != getdate(today):
            frappe.throw('Destination must be today')
        if not expected_modified or get_datetime(doc.modified) != get_datetime(expected_modified):
            conflict()
    with c._internal_write():
        added = doc.append('lines', dict(row, continuation_state='Tracked', continued_from=source.name))
        doc.insert() if create_new else doc.save()
    return dict(work_log=doc.name, line_id=added.name, continued_from=source.name,
                continuation_state=added.continuation_state, modified=doc.modified)
