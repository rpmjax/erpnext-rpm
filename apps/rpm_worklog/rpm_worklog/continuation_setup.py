"""Additive continuation schema. Run during a quiescent install/migrate window.

MariaDB DDL commits implicitly: preflight precedes DDL; this is not advertised
as an atomic migration. Never infer or repair an existing lineage graph.
"""
import frappe

LINE = 'RPM Work Log Line'


def preflight():
    if not frappe.db.table_exists(LINE):
        return
    columns = set(frappe.db.get_table_columns(LINE))
    if ('continued_from' in columns) != ('continuation_state' in columns):
        frappe.throw('STOP: incomplete existing continuation schema')
    if 'continued_from' in columns:
        duplicates = frappe.db.sql('SELECT continued_from FROM `tabRPM Work Log Line` '
            "WHERE continued_from IS NOT NULL AND continued_from != '' "
            'GROUP BY continued_from HAVING COUNT(*) > 1 LIMIT 1')
        if duplicates:
            frappe.throw('STOP: duplicate continuation predecessor; no automatic repair')
        if 'continuation_state' not in columns:
            frappe.throw('STOP: incomplete existing continuation schema')
        rows = frappe.db.sql('SELECT name, parent, parenttype, parentfield, '
            'continuation_state, continued_from FROM `tabRPM Work Log Line`', as_dict=True)
        by_name = {r.name: r for r in rows}
        parents = {r.name: r for r in frappe.db.sql(
            'SELECT name, employee, work_date FROM `tabRPM Daily Work Log`', as_dict=True)}
        for row in rows:
            if row.continuation_state not in ('Not Tracked', 'Tracked', 'Stopped'):
                frappe.throw('STOP: invalid existing tracking state; no automatic repair')
            if row.continued_from:
                source = by_name.get(row.continued_from)
                left = parents.get(source.parent) if source else None
                right = parents.get(row.parent)
                if (not source or not left or not right or
                        row.continuation_state == 'Not Tracked' or source.continuation_state != 'Tracked' or
                        row.parenttype != 'RPM Daily Work Log' or row.parentfield != 'lines' or
                        source.parenttype != 'RPM Daily Work Log' or source.parentfield != 'lines' or
                        left.employee != right.employee or left.work_date > right.work_date):
                    frappe.throw('STOP: invalid existing continuation edge; no automatic repair')
            seen, cursor = set(), row
            while cursor:
                if cursor.name in seen:
                    frappe.throw('STOP: existing continuation cycle; no automatic repair')
                seen.add(cursor.name)
                cursor = by_name.get(cursor.continued_from)
    # setup.install has historical backfills. Fail before it can alter legacy
    # business facts; remediation is explicitly outside this feature migration.
    if {'work_item', 'item_code'}.issubset(columns) and frappe.db.sql(
            "SELECT name FROM `tabRPM Work Log Line` WHERE COALESCE(work_item,'')='' "
            "AND COALESCE(item_code,'')!='' LIMIT 1"):
        frappe.throw('STOP: existing Material backfill pending; review separately')
    if frappe.db.table_exists('RPM Daily Work Log') and frappe.db.has_column('RPM Daily Work Log', 'review_state'):
        if frappe.db.sql("SELECT name FROM `tabRPM Daily Work Log` WHERE review_state IS NULL OR review_state='' LIMIT 1"):
            frappe.throw('STOP: existing Review backfill pending; review separately')


def install():
    preflight()
    dt = frappe.get_doc('DocType', LINE)
    fields = [
        dict(fieldname='continuation_state', label='Continuation State', fieldtype='Select',
             options='Not Tracked\nTracked\nStopped', default='Not Tracked', no_copy=1,
             read_only=1, hidden=1),
        dict(fieldname='continued_from', label='Continued From', fieldtype='Data',
             no_copy=1, read_only=1, hidden=1, unique=1),
    ]
    for definition in fields:
        existing = dt.get('fields', {'fieldname': definition['fieldname']})
        if existing:
            field = existing[0]
            for key in ('fieldtype', 'options', 'default', 'no_copy', 'read_only', 'hidden', 'unique'):
                if key in definition and field.get(key) != definition[key]:
                    frappe.throw('STOP: incompatible existing continuation field: ' + field.fieldname)
        else:
            dt.append('fields', definition)
    # Normalize only the empty sentinel; never change a nonempty predecessor or
    # an existing tracking state. UNIQUE metadata also normalizes empty writes.
    if frappe.db.has_column(LINE, 'continued_from'):
        frappe.db.sql("UPDATE `tabRPM Work Log Line` SET continued_from=NULL WHERE continued_from=''")
    dt.save()
    frappe.clear_cache(doctype=LINE)
    # The new column's default initializes legacy rows. Reruns never rewrite
    # existing state; malformed existing values are rejected in preflight.
    frappe.db.sql("UPDATE `tabRPM Work Log Line` SET continued_from=NULL WHERE continued_from=''")
    frappe.db.add_unique(LINE, ['continued_from'])
