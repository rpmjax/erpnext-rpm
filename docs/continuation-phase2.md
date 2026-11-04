# Continuation Phase 2 candidate — 2026-11-03

Base: `f04abb14e9a8f819716f1bbb0b49fd2ab6620f10`, branch `codex/worklog-continuation`.
Query and controlled actions only. No UI, installer/schema changes, 8086 installation or production deployment.

## API contract

All methods live in `rpm_worklog.continuation_api`. Guest access is not enabled.

| Method | HTTP | Arguments / result |
| --- | --- | --- |
| `get_current_continuations` | GET | Optional `from_date`, `to_date` (YYYY-MM-DD, inclusive). Returns `rows`: line_id, work_log, work_date, work_item, activity_type, result, review_state, continuation_state. |
| `get_today_destination_options` | GET | No business arguments. Returns site-local `date`, writable `destinations` (name/title/modified/review_state), `can_create`. Never selects a destination. |
| `track_continuation` | POST | `line_id`; Not Tracked → Tracked. |
| `stop_continuation` | POST | `line_id`; Tracked → Stopped. |
| `resume_continuation` | POST | `line_id`; Stopped → Tracked. |
| `continue_today` | POST | `line_id`, `facts` dict/JSON; exactly one of `destination` or `create_new=true`. Existing destination requires `expected_modified` from options. Returns work_log, new line_id, continued_from, continuation_state, modified. |

Unexpected arguments are rejected (except Frappe transport `cmd`). No caller-selected employee/scope, metadata mutation, work_target, or document payload is accepted. Query over 1000 results fails explicitly rather than silently truncating. Dates only restrict displayed parent dates; the successor anti-existence subquery never receives a date filter.

## Authorization and grain

- Reuse `log_scope('Self')`: enabled session, unique active Employee, Self role, matching parent employee AND owner, non-cancelled parent. Read projections additionally check native document read permission; destination options check write permission.
- Mutations resolve the same identity, lock/current-read source and parent, enforce ownership/native permission. State actions also require Phase 1 own write/non-Approved guard. Manager, Management, Administrator and System Manager have no role bypass.
- Current query: Tracked, In Progress/Blocked, `NOT EXISTS` any successor. One Line per row; no successor JOIN, aggregation or changes to the historical Analysis dataset.
- Track/resume can mark an otherwise valid Completed row as tracked, but it is not an active result and therefore is excluded from current-continuation queries/continue_today. No new Result policy is imposed on those state transitions.

## Writes and carry policy

State actions use Phase 1 internal capability and ordinary child save after parent permission/lock checks. Only continuation_state and native Line modification metadata change; parent facts/totals/work_date/Review Events do not. Repeating an action against the wrong state is a conflict, not idempotent success.

Today continuation revalidates the current tracked active-result tip; the source may be Approved. Existing destination must be today, Self, writable/non-Approved, and match `expected_modified`. New destination uses `frappe.new_doc`, normal create permission and real facts. No placeholder or first-destination assumption. Same-day/same non-Approved parent is allowed; normal parent save then updates its native modification metadata, while the predecessor facts/lineage remain unchanged. Approved source can never also be a writable destination; its complete parent/Line rows and Review Events remain untouched.

`facts` accepts only work_item, hours, result, quantity, note, start_time, end_time. Hours and Result must be explicitly supplied and valid; quantity defaults to zero. A nonblank work_item is required after descriptive carry. Existing parent validation still checks totals, time conversion, Result and quantity; hours are never synthesized from the source. Source note, quantity, time range, Hours, Result, work_target and review/history are not copied.

Source work_item and an existing Activity Type may carry. Enabled specific Item relations carry with the current item_name_snapshot. Disabled/missing/template Items and missing Activity Types are not linked; descriptive work_item remains. The canonical code/name description is refreshed for a valid Item. Explicitly changing the description clears the inherited Item relation, consistent with existing Material semantics. No Material implementation was changed.

All actions have an explicit whole-transaction rollback boundary, including Python callers. No commit, auto-retry or swallowed conflicts. Additional Phase 1 locks use NOWAIT; destination parent/children are prelocked before native current Document loading. Lock/unique/timestamp failures raise recognizable `ContinuationConflict` with a reload/retry message. Native locks acquired elsewhere can still wait, as documented in Phase 1.

## Reproducible verification

Use a disposable `analysis-fresh.internal` site already containing the Phase 1 schema, with the candidate package and repository scripts available. From bench/sites:

```text
python /path/scripts/test_continuation_api.py --package-root /path/apps/rpm_worklog
python /path/scripts/test_continuation_api_concurrency.py --package-root /path/apps/rpm_worklog
```

The tests register candidate hooks in-process without replacing installed app files. The isolated runtime's Phase 1 module/hook SHA-256 values were checked against the committed workspace files. API tests use real Frappe RPC dispatch, normal Documents and rollback-only fixtures. Temporary master/role fixtures are limited to the disposable test DB. Concurrency uses two actual DB connections with explicit pipe barriers, commits only named synthetic fixtures for visibility, then removes those fixtures and restores the test identity. Ancillary Version/activity artifacts may remain in this disposable site; no whole-database-clean claim is made.

### PASS

- Self projection, Tracked/active Result/tip filtering, multiple chains, foreign/cancelled exclusion, no false current predecessor when successor is outside display dates, parameter tampering rejection.
- Track/Stop/Resume, unchanged facts, stale state/foreign/Approved/successor rejection; Manager/Management/System Manager/Administrator no bypass.
- Existing/new/same-parent today destinations; Pending/Returned preserve review state; Approved source full-row preservation; Approved/wrong-day/stale destination rejection.
- Required facts/blank content/metadata injection rejection; explicit new Hours/Result, no forbidden fact carry, valid current Material snapshot and invalid relation fallback.
- Two-connection same-source contention leaves exactly one successor; destination approval lock/current state and stale version reject.
- Actual new parent/Line DML followed by a real held-lock conflict rolls back completely. This case uses a test-only wrapper after normal Document insert to trigger the later lock; no production failure injection exists.
- Phase 1 invariants, Review security, Calendar backend minimum, Material target/actions and Review UI regressions.
- Actual Analysis dataset retains distinct line IDs and exact Hours totals across chains.
- Four business tables (Daily Work Log, Line, Review Event, Work Target), all columns: before/after SHA-256 `7890545ba16593cb218becbe27fa3641ba947450fd8522128f8b40e596d0f9a0`.

### NOT TESTED / residual risk

- No browser/UI acceptance or 8086/production installation; Phase 3 is not implemented.
- Approval concurrency uses the real Review parent lock with controlled fixture state, not two concurrent manager browser sessions; existing Review security regression separately exercises real actions.
- No high-volume stress, full HTTP-server/network matrix or other database engines. RPC dispatcher and real DB operations are tested, not HTTP transport/CSRF itself.
- No fresh-install/migration rerun in Phase 2: schema, installer and Phase 1 foundation are unchanged.
- Query is intentionally bounded; narrowing dates does not change graph membership. No pagination/reporting framework or Team UI.

Candidate is ready for exact Phase 2 staging review; commit remains subject to user authorization.
