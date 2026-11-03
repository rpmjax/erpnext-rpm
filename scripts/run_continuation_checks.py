"""Isolated Phase 1 runner. Uses candidate hooks without replacing installed code.

Example from bench/sites with bench Python:
  python /path/scripts/run_continuation_checks.py --package-root /path/apps/rpm_worklog --check invariants

upgrade/fresh perform additive DDL; concurrency commits and tears down only its
own fixture records. The invariant check rolls back all business DML. Never
point this runner at a business/acceptance site. No automatic retry on failure.
"""
import argparse
from pathlib import Path
import sys


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--package-root', required=True)
    parser.add_argument('--check', required=True, choices=['upgrade', 'invariants', 'concurrency', 'fresh'])
    args = parser.parse_args()
    root = Path(args.package_root).resolve()
    assert (root / 'rpm_worklog' / 'continuation.py').is_file()
    sys.path.insert(0, str(root))
    import frappe
    site = 'continuation-phase1-fresh.internal' if args.check == 'fresh' else 'analysis-fresh.internal'
    frappe.init(site=site); frappe.connect()
    try:
        from rpm_worklog import hooks
        events = frappe.get_doc_hooks()
        for dt, spec in hooks.doc_events.items():
            events[dt] = {key: [value] if isinstance(value, str) else value for key, value in spec.items()}
        if args.check == 'fresh':
            from test_continuation_upgrade import fresh
            fresh()
        else:
            import importlib
            importlib.import_module('test_continuation_' + args.check).run()
    finally:
        frappe.db.rollback(); frappe.destroy()


if __name__ == '__main__':
    main()
