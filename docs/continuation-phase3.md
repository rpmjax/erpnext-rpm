# Continuation Phase 3 candidate — 2026-11-04

Base: `8b40426b9d6b8b547a2433fbd70966ba0e78e33b`, branch `codex/worklog-continuation`.
Minimal optional UI plus the explicitly authorized read-only eligibility supplement. No schema, migration, mutation contract changes, 8086 installation or Phase 4 browser acceptance.

## Read-only API supplement

`rpm_worklog.continuation_api.get_continuation_actions(work_log_id)` (GET) returns `work_log`, `modified` and rows containing `line_id`, `can_track`, `can_stop`, `can_resume`, `can_continue`.

It applies the existing Self identity, parent owner AND employee boundary, non-cancelled condition and native read permission. Tracking actions additionally require native write permission and non-Approved status. Successor existence is checked across all dates; each action flag is independent:

| Persisted row | Track | Stop | Resume | Continue |
| --- | --- | --- | --- | --- |
| Not Tracked, writable tip | Yes | No | No | No |
| Tracked In Progress/Blocked, writable tip | No | Yes | No | Yes, if source date is not in the future |
| Tracked Completed, writable tip | No | Yes | No | No |
| Stopped, writable tip | No | No | Yes | No |
| Any row with successor | No | No | No | No |
| Approved Tracked In Progress/Blocked tip | No | No | No | Yes, if source date is not in the future |
| Approved Completed tip | No | No | No | No |

An own readable source without native write permission may still Continue into an independently authorized destination, exactly as Phase 2 permits. The flags are display hints, never write authority; the existing mutation endpoints are unchanged and still lock/current-read/revalidate. No `can_*` input is accepted by them. The current-continuation query definition is unchanged.

## UI entry points and runtime

- Personal Daily Work Log List: **我的待續工作** opens the current-tip list with work description, original date, Traditional Chinese progress, original Form link and eligible **今天繼續** action.
- Saved own Daily Work Log Form: **待續工作** opens **本單待續工作**, showing each saved row and only the actions allowed by the server projection. Stopped recovery uses **加入待續工作**, not another primary action name. Completed tips can be removed here.
- **今天繼續** opens a Dialog with an explicitly selected existing/new today destination, descriptive work content, empty Hours and empty Result. The existing destination's modified token is sent to Phase 2. There is no automatic first choice, placeholder, source Hours/Result copy or metadata form field.
- Form actions call only Track/Stop/Resume/Continue APIs. After mutation they read fresh eligibility/list data. Errors trigger a read-only refresh and a visible error; Today errors preserve facts and clear destination selection. No automatic mutation retry.
- Dirty/new forms are blocked before mutation. During a request, the native freeze overlay prevents user edits; a clean unchanged Form reloads after success. If another client script made the Form dirty, it is preserved with an explicit reload instruction. A failed post-success reload is reported as reload failure, not as a failed mutation to retry.
- Success offers a new-tab link to the saved Work Log. Cancel before confirmation performs no mutation. Buttons prevent duplicate submissions. Session changes/route changes invalidate dialogs and late read responses.
- Cards/actions wrap on narrow screens, with long-text wrapping and 44px minimum button height. No replacement of existing grid, mobile cards, Review controls, Material UI or Calendar behavior.

The JS is a new app asset registered through one `app_include_js` addition. It attaches to the native `form-refresh` event and the List toolbar; it does not replace List settings or depend on Custom DocType `doctype_js`. No DB Client Script installer is changed. Git changes alone do not synchronize installed hooks/assets or browser caches. Runtime installation and real desktop/mobile acceptance are deferred to separately authorized Phase 4.

## Tests and evidence

Commands:

```text
node scripts/test_continuation_ui.cjs
# Isolated bench Python, from bench/sites; candidate package and scripts available:
python /path/scripts/test_continuation_actions.py --package-root /path/apps/rpm_worklog
```

The backend test uses only disposable `analysis-fresh.internal`, real GET RPC dispatch, real Documents/action calls, and rollback fixtures. Native write permission is actually removed temporarily in that transaction to verify read-only source behavior; roles/permissions/master data are not changed on 8086.

PASS:

- Independent eligibility matrix, Completed Stop, Approved Continue/Completed exclusion, predecessors, future dates, foreign/Manager/Management/System Manager/Administrator boundaries.
- Native write-permission denial and stale eligibility followed by action revalidation; read calls leave business fingerprints unchanged.
- UI/controller harness: server flags control buttons, Self role/owner exposure, all state actions, existing/new destination, required Hours/Result/content, cancel without mutation, double-click guard, Approved source display, validation/permission/conflict feedback, read-only refresh without mutation retry, original dirty Form preservation, failed-reload success distinction, route/account guards.
- Responsive CSS contract (wrap, narrow breakpoint, long text, minimum target height); this is not browser geometry verification.
- Phase 2 API regression; Phase 1 invariants; Review security; Calendar backend; Review UI, Material target/actions and Calendar UI/layout harnesses.
- Four all-column business-table fingerprints restored: Daily Work Log, Line, Review Event, Work Target SHA-256 `7890545ba16593cb218becbe27fa3641ba947450fd8522128f8b40e596d0f9a0`.

The first isolated test attempt found the WSL database still starting, before any fixture DML. After the isolated database became healthy, all listed backend tests passed. No business data repair was performed.

NOT TESTED / residual risk:

- Real browser/8086 installation, desktop/narrow geometry, touch and accessibility acceptance remain Phase 4. No browser PASS is claimed from the Node harness.
- No new concurrency stress run: this supplement is read-only and existing Phase 2 mutations/Phase 1 locks are unchanged. Phase 2 checkpoint retains its actual two-connection race/rollback evidence.
- Current list requests eligibility once per distinct parent, sequentially. Large lists can load slowly; no pagination/reporting redesign was added.
- The eligibility response can become stale immediately; authoritative actions still reject conflicts. The UI does not promise that a visible action will succeed after another user changes the record.
- Whole-database/ancillary Version history cleanup is not claimed; business table fingerprints are the verification boundary of the isolated fixtures.

Candidate is prepared for exact staging review, not committed or deployed. No Phase 4 work has started.
