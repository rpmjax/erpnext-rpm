"""Self-only, parent-grain calendar projection; no calendar writes to Work Logs."""
import json
import re
from datetime import date, timedelta

import frappe
from rpm_worklog.scope import log_scope

DOCTYPE = 'RPM Daily Work Log'
MAX_EVENTS = 5000


def _date(value):
    if not isinstance(value, str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}', value):
        frappe.throw('請提供 YYYY-MM-DD 日期', frappe.ValidationError)
    try:
        return date.fromisoformat(value)
    except ValueError:
        frappe.throw('日期無效', frappe.ValidationError)


@frappe.whitelist(methods=['GET'])
def events(start=None, end=None, **extra):
    where, params = log_scope('Self')
    # Frappe's RPC transport adds cmd; no caller-controlled business filters.
    if set(extra) - {'cmd'}:
        frappe.throw('月曆僅接受日期區間', frappe.ValidationError)
    first, last = _date(start), _date(end)
    if not 0 < (last - first).days <= 62:
        frappe.throw('月曆日期區間須為 1 至 62 天', frappe.ValidationError)
    params.update(start=start, end=end, limit=MAX_EVENTS + 1)
    where.extend(['p.work_date >= %(start)s', 'p.work_date < %(end)s'])
    rows = frappe.db.sql('''SELECT p.name, p.work_date, p.review_state, p.total_hours,
        l.name AS line_id, l.work_item, l.activity_type, l.item_code, l.item_name_snapshot,
        l.quantity, l.result, l.hours
        FROM (
            SELECT p.name, p.work_date, p.review_state, p.total_hours FROM `tabRPM Daily Work Log` p WHERE ''' +
        ' AND '.join(where) + '''
            ORDER BY p.work_date, p.name LIMIT %(limit)s
        ) p
        LEFT JOIN `tabRPM Work Log Line` l ON l.parent = p.name
            AND l.parenttype = 'RPM Daily Work Log' AND l.parentfield = 'lines'
        ORDER BY p.work_date, p.name, l.idx, l.name''', params, as_dict=True)
    by_log = {}
    for row in rows:
        if row.name not in by_log:
            day = date.fromisoformat(str(row.work_date))
            by_log[row.name] = dict(
                id=row.name, start=day.isoformat(), end=(day + timedelta(days=1)).isoformat(),
                allDay=True, work_items=[], entries=[],
                review_state=row.review_state or 'Draft', total_hours=float(row.total_hours or 0),
            )
        if label := (row.work_item or '').strip():
            by_log[row.name]['work_items'].append(label)
        if row.line_id:
            by_log[row.name]['entries'].append(dict(
                work_item=label, activity_type=row.activity_type, item_code=row.item_code,
                item_name=row.item_name_snapshot, quantity=float(row.quantity or 0),
                result=row.result, hours=float(row.hours or 0),
            ))
    if len(by_log) > MAX_EVENTS:
        frappe.throw('此期間紀錄過多，請縮小日期區間', frappe.ValidationError)
    for event in by_log.values():
        event['title'] = next(iter(event['work_items']), '（未填工作內容）')
    return dict(contract_version=1, start=start, end=end, events=list(by_log.values()))


@frappe.whitelist()
def update_event(args: str, field_map: str):
    """RPC override only; direct import delegates without re-entering dispatch."""
    parsed = json.loads(args)
    if isinstance(parsed, dict) and parsed.get('doctype') == DOCTYPE:
        frappe.throw('工作紀錄不允許透過月曆更新，請使用原工作紀錄表單', frappe.PermissionError)
    from frappe.desk.calendar import update_event as original_update_event
    return original_update_event(args=args, field_map=field_map)
