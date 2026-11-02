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
    rows = frappe.db.sql('''SELECT p.name, p.work_date
        FROM `tabRPM Daily Work Log` p WHERE ''' + ' AND '.join(where) +
        ' ORDER BY p.work_date,p.name LIMIT %(limit)s', params, as_dict=True)
    if len(rows) > MAX_EVENTS:
        frappe.throw('此期間紀錄過多，請縮小日期區間', frappe.ValidationError)
    return dict(contract_version=1, start=start, end=end, events=[dict(
        id=row.name, title=f'工作紀錄｜{row.name}', start=str(row.work_date),
        end=str(date.fromisoformat(str(row.work_date)) + timedelta(days=1)), allDay=True,
    ) for row in rows])


@frappe.whitelist()
def update_event(args: str, field_map: str):
    """RPC override only; direct import delegates without re-entering dispatch."""
    parsed = json.loads(args)
    if isinstance(parsed, dict) and parsed.get('doctype') == DOCTYPE:
        frappe.throw('工作紀錄不允許透過月曆更新，請使用原工作紀錄表單', frappe.PermissionError)
    from frappe.desk.calendar import update_event as original_update_event
    return original_update_event(args=args, field_map=field_map)
