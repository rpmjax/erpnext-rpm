"""Real Frappe request parsing + RPC/actions, disposable rollback fixtures only.

Uses Werkzeug requests (form and JSON), not a mocked form_dict. Browser coverage
is recorded separately. No production parser or mutation contract changes.
"""
import argparse
import json
from urllib.parse import urlencode
from werkzeug.test import EnvironBuilder
from werkzeug.wrappers import Request
from test_continuation_api import connect


def run():
    import frappe
    from frappe.app import make_form_dict
    from frappe.handler import execute_cmd
    from frappe.utils import add_days, nowdate
    from rpm_worklog import continuation_api as api
    from test_continuation_invariants import identity_fixture, fingerprint, new_parent, OWNER
    initial = fingerprint()
    missing = object()
    # JSON preserves booleans/null; Frappe's browser form transport stringifies.
    values = [True, False, 'true', 'false', 1, 0, '1', '0', missing, None, '', 'yes', '01', [], {}]
    for transport in ('form', 'json'):
        for value in values:
            try:
                identity_fixture(); frappe.set_user(OWNER)
                valid = value is missing or (type(value) in (bool,int) and value in (False,True,0,1)) or value in ('0','1')
                if transport == 'form' and type(value) is bool: valid = False
                create = valid and value in (True,1,'1')
                source = new_parent(add_days(nowdate(), -1))
                destination = None if create else new_parent(nowdate())
                api.track_continuation(source.lines[0].name)
                args = dict(line_id=source.lines[0].name,
                    facts=dict(work_item='Transport fixture', hours=0.25, result='Blocked'))
                if value is not missing: args['create_new'] = value
                # JS form serialization yields true/false, empty null, JSON object scalars.
                if transport == 'form':
                    def wire(v):
                        if v is None: return ''
                        if isinstance(v, (bool, dict, list)): return json.dumps(v, separators=(',', ':'))
                        return str(v)
                    args = {k:wire(v) for k,v in args.items()}
                if not create:
                    args.update(destination=destination.name, expected_modified=str(destination.modified))
                payload = json.dumps(args) if transport == 'json' else urlencode(args)
                request = Request(EnvironBuilder(method='POST', path='/api/method/rpm_worklog.continuation_api.continue_today',
                    data=payload, content_type='application/json' if transport=='json' else 'application/x-www-form-urlencoded').get_environ())
                frappe.local.request = request
                make_form_dict(request)
                parsed = frappe.form_dict.get('create_new', missing)
                print('WIRE', transport, 'omitted' if value is missing else repr(value),
                    '=>', 'omitted' if parsed is missing else repr(parsed), type(parsed).__name__)
                before = fingerprint()
                try:
                    result = execute_cmd('rpm_worklog.continuation_api.continue_today')
                except frappe.ValidationError:
                    assert not valid, (transport, value)
                    assert fingerprint() == initial, 'Atomic rejection did not roll back all fixture DML'
                else:
                    assert valid, (transport,value)
                    child=frappe.get_doc('RPM Work Log Line',result['line_id'])
                    assert child.continued_from == source.lines[0].name
                    assert child.hours == 0.25 and child.result == 'Blocked'
                    assert child.parent != source.name if create else child.parent == destination.name
                    # Exact replay must reject a second successor without changes.
                    saved = fingerprint()
                    try: execute_cmd('rpm_worklog.continuation_api.continue_today')
                    except frappe.ValidationError: pass
                    else: raise AssertionError('Duplicate successor accepted')
                    assert fingerprint() == initial
            finally:
                frappe.db.rollback(); frappe.clear_cache(user=OWNER)
                assert fingerprint() == initial
    print('CONTINUATION_TRANSPORT_PASS', initial)


if __name__ == '__main__':
    p=argparse.ArgumentParser(); p.add_argument('--package-root',required=True)
    connect(p.parse_args().package_root)
    import frappe
    try: run()
    finally: frappe.db.rollback(); frappe.destroy()
