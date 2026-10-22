"""Reversible UI exposure policy. Never changes Target/Line data or permissions."""
from copy import deepcopy

import frappe


def extend_bootinfo(bootinfo):
    enabled = str(frappe.conf.get('rpm_worklog_targets_enabled', 0)) == '1'
    bootinfo.rpm_worklog_targets_enabled = enabled
    if enabled:
        return
    # Boot data may originate from cache. Do not modify cached/shared originals.
    sidebars = deepcopy(bootinfo.get('workspace_sidebar_item') or {})
    for sidebar in sidebars.values():
        if isinstance(sidebar, dict):
            sidebar['items'] = [item for item in sidebar.get('items', [])
                if not (item.get('link_type') == 'DocType' and item.get('link_to') == 'RPM Work Target')]
    bootinfo.workspace_sidebar_item = sidebars
