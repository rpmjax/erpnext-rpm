"""Pure boot-policy test; no site writes or migration."""
import importlib.util
import sys
import types
from pathlib import Path

class Dict(dict):
    __getattr__=dict.get
    __setattr__=dict.__setitem__
frappe=types.SimpleNamespace(conf={})
sys.modules['frappe']=frappe
spec=importlib.util.spec_from_file_location('policy',Path(__file__).resolve().parents[1]/'apps/rpm_worklog/rpm_worklog/target_workflow.py')
policy=importlib.util.module_from_spec(spec);spec.loader.exec_module(policy)
items=[{'link_type':'DocType','link_to':'RPM Work Target'}, {'link_type':'DocType','link_to':'RPM Daily Work Log'}]
for value in (None,0,'0',1,'1'):
    frappe.conf={'rpm_worklog_targets_enabled':value}
    boot=Dict(workspace_sidebar_item={'personal':{'items':items}})
    policy.extend_bootinfo(boot)
    assert len(boot.workspace_sidebar_item['personal']['items'])==(2 if str(value)=='1' else 1)
    assert boot.rpm_worklog_targets_enabled==(str(value)=='1')
    assert len(items)==2
print('TARGET_WORKFLOW_BOOT_PASS: default off, reversible, cache original preserved')
