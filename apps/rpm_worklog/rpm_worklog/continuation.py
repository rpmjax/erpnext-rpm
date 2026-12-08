"""Continuation invariants only. No whitelisted action or UI.

Callers own the transaction: any failure must roll back the whole operation.
Never catch a conflict and commit the remaining work. Native Frappe may already
hold child locks; additional locks fail fast rather than imposing a new order.
"""
from contextlib import contextmanager
from contextvars import ContextVar

import frappe
from frappe.utils import getdate

PARENT = 'RPM Daily Work Log'
LINE = 'RPM Work Log Line'
STATES = ('Not Tracked', 'Tracked', 'Stopped')
_WRITE = ContextVar('rpm_continuation_internal_write', default=False)


@contextmanager
def _internal_write():
    """Server-only capability; never derived from Document.flags or request data.

    Does not bypass permissions, graph validation, lineage immutability or Review.
    Phase 1 uses this only for controlled integration fixtures.
    """
    token = _WRITE.set(True)
    try:
        yield
    finally:
        _WRITE.reset(token)


def enabled():
    return frappe.get_meta(LINE).has_field('continued_from')


def current_parent(name):
    row = frappe.db.get_value(PARENT, name,
        ['name', 'employee', 'owner', 'work_date', 'review_state', 'modified', 'docstatus'],
        as_dict=True, for_update=True, wait=False, cache=False)
    if not row:
        frappe.throw('Continuation parent no longer exists')
    return row


def current_line(name):
    if not name:
        return None
    fields = ['name', 'parent', 'parenttype', 'parentfield', 'result', 'modified']
    if enabled():
        fields += ['continuation_state', 'continued_from']
    return frappe.db.get_value(LINE, name, fields, as_dict=True,
        for_update=True, wait=False, cache=False)


def successors(name):
    # The caller holds the predecessor row. Every app graph writer must do so.
    return frappe.db.sql('SELECT name FROM `tabRPM Work Log Line` '
        'WHERE continued_from=%s FOR UPDATE NOWAIT', (name,), as_dict=True)


def state(row):
    return row.get('continuation_state') or 'Not Tracked'


def predecessor(row):
    value = row.get('continued_from')
    if value is None or value == '':
        return None
    if not isinstance(value, str):
        frappe.throw('Invalid continuation predecessor')
    return value if value.strip() else None


def protected(row):
    return state(row) != 'Not Tracked' or predecessor(row) or successors(row.name)


def require_deletable(row):
    if protected(row):
        frappe.throw('Tracked or referenced work lines cannot be deleted')


def require_own_write(parent):
    # Scope/read roles never confer write authority; do not trust incoming owner.
    from rpm_worklog.review import employee_for
    user = frappe.session.user
    if user == 'Guest' or not frappe.db.get_value('User', user, 'enabled'):
        frappe.throw('Not permitted', frappe.PermissionError)
    if employee_for(user) != parent.employee:
        frappe.throw('Only the reporting employee may change continuation', frappe.PermissionError)
    if callable(getattr(parent, 'is_new', None)) and parent.is_new():
        parent.check_permission('create')
    else:
        doc = frappe.get_doc(PARENT, parent.name)
        doc.update({field: parent.get(field) for field in ('employee', 'owner', 'review_state', 'work_date')})
        doc.check_permission('write')
    if parent.review_state == 'Approved':
        frappe.throw('This work log is locked')


def edge(left, right):
    if left.employee != right.employee:
        frappe.throw('Continuation must belong to the same Employee')
    if getdate(left.work_date) > getdate(right.work_date):
        frappe.throw('Continuation dates cannot go backwards')


def validate_row(row, parent, old=None):
    row.continued_from = predecessor(row)
    row.continuation_state = state(row)
    if row.continuation_state not in STATES:
        frappe.throw('Invalid continuation state')
    if old:
        if (old.parent, old.parenttype, old.parentfield) != (parent.name, PARENT, 'lines'):
            frappe.throw('Work line identity cannot be moved to another parent')
        if predecessor(old) != predecessor(row):
            frappe.throw('Saved continuation lineage is immutable')
        if state(old) != state(row):
            if not _WRITE.get():
                frappe.throw('Continuation metadata is server-owned')
            require_own_write(current_parent(parent.name))
            if successors(old.name):
                frappe.throw('Only a current tip can change tracking state')
            if (state(old), state(row)) not in (
                    ('Not Tracked', 'Tracked'), ('Tracked', 'Stopped'), ('Stopped', 'Tracked')):
                frappe.throw('Invalid continuation transition')
    elif state(row) != 'Not Tracked' or predecessor(row):
        if not _WRITE.get():
            frappe.throw('Continuation metadata is server-owned; copy without lineage')
        require_own_write(parent)
    if predecessor(row) and state(row) == 'Not Tracked':
        frappe.throw('A continuation cannot be Not Tracked')
    if predecessor(row):
        if predecessor(row) == row.name:
            frappe.throw('A work line cannot continue itself')
        source = current_line(predecessor(row))
        if not source or (source.parenttype, source.parentfield) != (PARENT, 'lines'):
            frappe.throw('Continuation predecessor does not exist')
        source_parent = current_parent(source.parent)
        if source.parent == parent.name:
            source_parent = parent
        edge(source_parent, parent)
        if not old:
            readable = frappe.get_doc(PARENT, source.parent)
            readable.update({field: source_parent.get(field) for field in ('employee', 'owner', 'review_state', 'work_date')})
            readable.check_permission('read')
            if source_parent.owner != frappe.session.user:
                frappe.throw('只能續接本人的工作列', frappe.PermissionError)
            if state(source) != 'Tracked' or source.result not in ('In Progress', 'Blocked'):
                frappe.throw('Predecessor is not an active tracked tip')
            if successors(source.name):
                frappe.throw('Predecessor already has a successor')
            # Persisted lineage never rewires. A new node can only reference a
            # persisted node; therefore it cannot close a cycle. Check existing
            # ancestry for corruption without locking an entire chain.
            seen = {row.name}
            cursor = source
            while cursor:
                if cursor.name in seen:
                    frappe.throw('Continuation cycle detected')
                seen.add(cursor.name)
                ref = predecessor(cursor)
                cursor = frappe.db.get_value(LINE, ref, ['name', 'continued_from'], as_dict=True) if ref else None
                if ref and not cursor:
                    frappe.throw('Continuation ancestry is incomplete')
    if old:
        for successor in successors(old.name):
            child = current_line(successor.name)
            edge(parent, parent if child.parent == parent.name else current_parent(child.parent))


def validate_parent(doc):
    if not enabled():
        return
    old_rows = [] if doc.is_new() else frappe.db.sql(
        'SELECT name FROM `tabRPM Work Log Line` WHERE parent=%s '
        'AND parenttype=%s AND parentfield=%s FOR UPDATE NOWAIT',
        (doc.name, PARENT, 'lines'), as_dict=True)
    incoming = [row.name for row in doc.lines or [] if row.name]
    if len(incoming) != len(set(incoming)):
        frappe.throw('Duplicate work line identity')
    for old in old_rows:
        if old.name not in incoming:
            require_deletable(current_line(old.name))
    pending = set()
    for row in doc.lines or []:
        old = current_line(row.name)
        source = row.__dict__.pop('rpm_continuation_source', None)
        if source is None:
            validate_row(row, doc, old)
            continue
        if (old or not isinstance(source, str) or not source.strip()
                or state(row) != 'Not Tracked' or predecessor(row)
                or frappe.flags.in_import):
            frappe.throw('只能將待續工作帶入新的工作列')
        owner = doc.owner if doc.is_new() else current_parent(doc.name).owner
        if owner != frappe.session.user:
            frappe.throw('只能續接到本人的工作紀錄', frappe.PermissionError)
        if source in pending:
            frappe.throw('同一筆待續工作只能帶入一次')
        pending.add(source)
        original = current_line(source)
        if not original or original.parent == doc.name:
            frappe.throw('請從另一份工作紀錄選擇可續接的工作列')
        row.continued_from = source
        row.continuation_state = 'Tracked'
        with _internal_write():
            validate_row(row, doc)


def validate_direct(doc, method=None):
    if not enabled():
        return
    old = current_line(doc.name)
    if method == 'on_trash':
        if old:
            require_deletable(old)
        return
    parent = current_parent(old.parent if old else doc.parent)
    if (doc.parent, doc.parenttype, doc.parentfield) != (parent.name, PARENT, 'lines'):
        frappe.throw('Invalid work line parent identity')
    validate_row(doc, parent, old)


def prevent_parent_delete(doc):
    if enabled():
        for row in frappe.db.sql('SELECT name FROM `tabRPM Work Log Line` '
                'WHERE parent=%s AND parenttype=%s FOR UPDATE NOWAIT',
                (doc.name, PARENT), as_dict=True):
            require_deletable(current_line(row.name))


def prepare_copy(doc, method=None):
    """New parent/Line records cannot inherit lineage from copy_doc's default.

    Native import is deliberately rejected rather than silently discarding graph
    metadata. Existing parents/lines are never normalized by this copy guard.
    """
    if not enabled():
        return
    for row in ([doc] if doc.doctype == LINE else doc.lines or []):
        if state(row) != 'Not Tracked' or predecessor(row):
            if _WRITE.get():
                continue
            if frappe.flags.in_import:
                frappe.throw('Import cannot create continuation lineage')
            row.continuation_state = 'Not Tracked'
            row.continued_from = None
