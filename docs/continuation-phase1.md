# Continuation Phase 1 candidate — 2026-11-03

Base: `6c34176e97bf60e97041a32268b95873d0d64229`, branch `codex/worklog-continuation`.
Schema/backend foundation only; no public action API, query UI, Today flow, or chain editor.
This candidate has not been committed or installed on 8086/production.

## Contract and implementation

- `RPM Work Log Line.continuation_state`: Select `Not Tracked / Tracked / Stopped`, default `Not Tracked`, `no_copy=1`.
- `continued_from`: optional nullable Data, `no_copy=1`, unique metadata and database UNIQUE index. Empty ordinary writes become SQL NULL. Multiple NULLs are legal; duplicate non-NULL predecessors are rejected by MariaDB.
- Both fields are hidden/read-only in this phase. There is no third field, root ID, extra DocType, or inferred legacy chain.
- `continuation_setup.install` is called from the existing installer. Preflight runs before the existing setup backfills. Pending legacy Material/Review backfills, incompatible/partial schema, duplicate predecessors, invalid states/edges or cycles stop installation rather than repair historical facts.
- Existing nonempty metadata is preserved on rerun. Only an empty predecessor sentinel is normalized to NULL. DDL is additive but MariaDB DDL is not transactionally rollbackable: use a backup and a quiescent migration window.
- `continuation.py` protects parent omission/deletion, direct child save/insert/delete, identity/reparent, same Employee, edge dates and immutable persisted lineage. Existing Review validation and normal fact validation remain in place.
- `_internal_write()` is an unwhitelisted Python ContextVar capability for controlled server callers/fixtures. Document flags, request fields and Administrator status cannot enable it. It does not waive ownership/create/write permission, Review freeze, graph validation or persisted lineage immutability.
- Normal existing-row metadata mutation is rejected. On new parent/Line insertion, copied metadata is stripped server-side (not merely via `no_copy`); native import carrying graph metadata is rejected. Native import updates that omit and would clear existing tracking metadata are rejected. Data Import remains per-record transactional, not whole-file atomic.
- Approved tips can be read as sources; no source parent/Line modified timestamp or Review Event changes. Approved Stop remains forbidden. Stopped→Tracked requires a writable own tip with no successor.
- Analysis still uses its original line grain and joins; no Analysis, Material, Calendar or Work Target implementation was changed.

## Lock and transaction boundary

Native Frappe may already hold parent/child locks. Additional reads use `for_update=True, wait=False, cache=False`, or fixed parameterized `FOR UPDATE NOWAIT` SQL. There is no global parent-before-child claim, timeout change, SKIP LOCKED, or whole-chain locking.

Decisive row/parent/successor state is read under lock. The predecessor row serializes edge creation; nullable UNIQUE is the final branch guard. Existing immutable ancestry can be inspected without locking every ancestor. The installer rejects corrupt existing graphs.

Helpers never swallow conflicts, commit, or auto-retry. The caller must abort and roll back the entire operation on any error; HTTP rollback does not cover non-HTTP callers. The test workers implement this boundary explicitly. Future Phase 2 actions must retain it.

## Reproducible tests

Run with the bench Python from `bench/sites`, with this repository's scripts together and the candidate package directory available:

```text
python /path/scripts/run_continuation_checks.py --package-root /path/apps/rpm_worklog --check upgrade
python /path/scripts/run_continuation_checks.py --package-root /path/apps/rpm_worklog --check invariants
python /path/scripts/run_continuation_checks.py --package-root /path/apps/rpm_worklog --check concurrency
```

The runner only uses `analysis-fresh.internal`; it registers candidate hooks in the test process without replacing installed app files. Upgrade performs additive DDL. Invariants roll back all business DML. Concurrency commits its own synthetic fixtures for visibility between independent connections and removes only those fixtures afterwards. Native ancillary Version/activity artifacts may remain on this disposable site; these are not production business records.

The named isolated Employee fixture is explicitly given a temporary Pilot role/System User type for the test and restored afterwards. Tests clear its role cache rather than relying on roles cached by earlier suites. A fixture-cache dependency found during integration was corrected; it is not treated as production authorization evidence.

`--check fresh` requires a new Frappe+ERPNext site named `continuation-phase1-fresh.internal` with no RPM DocTypes; it executes the full app installation and setup rerun. Do not run these tests on 8086 or production.

## Evidence

- Fresh Frappe 16.33.0 + ERPNext site: full RPM app installation and rerun PASS.
- Existing site upgrade, setup integration, rerun, preserved existing lineage, nullable UNIQUE and original business-column fingerprints: PASS.
- Parent omission/delete, child spoof/reparent, direct metadata mutation, same-day edge, backwards dates, Employee boundary, self-reference/cycle installer STOP, import omission rejection and copy stripping: PASS.
- Draft/Pending/Returned ordinary editing retains state; Approved parent/direct child protections: PASS. Existing `test_review_security.py` also passes its RPC, role isolation, stale editor, return/resubmit/approve and Administrator freeze checks.
- Independent connections with pipe barriers (not thread mocks/random sleeps): A same-source contenders, B source Stop vs graph write, C destination approval-lock/current-state rejection, D parent edit lock and stale save after successor insertion, E state transition stale writer, F delete/reference, G date/reference: PASS.
- C uses controlled fixture approval with the same `review.lock` parent lock, not concurrent manager browser automation. Existing Review lifecycle/security regression separately exercises the real action endpoint.
- Actual parent, child, tracking metadata and Review Event DML followed by a NOWAIT conflict: complete rollback PASS.
- Analysis dataset with a real chain: distinct Line IDs, exact line count and Hours sum PASS.
- Material target, item picker actions, Review UI, Calendar UI/layout Node regressions: PASS. Calendar backend/RPC override regression: PASS.
- Business fingerprints cover all columns of Daily Work Log, Work Log Line, Review Event and Work Target before/after fixture tests. Restored SHA-256: `7890545ba16593cb218becbe27fa3641ba947450fd8522128f8b40e596d0f9a0`.
- First upgrade compared every pre-existing column separately from the two additive columns; original three-table projection SHA-256 remained `ab7346dba2c8ad55031fe144392c326f18e3139ef29ba400207be9406290e24c`.
- Isolated-site backup before schema testing: `sites/analysis-fresh.internal/private/backups/20261102_142923-analysis-fresh_internal-database.sql.gz`. No 8086 business writes or migration were performed.

## Limits / next boundary

No Phase 2 API or browser workflow was tested or implemented. No production/8086 migration, high-volume stress, other database engine matrix or forced deadlock stress is claimed. Native Frappe locks acquired before hooks may still wait; this change only makes additional app locks fail fast. Non-Approved direct child writes retain their existing total-hours recalculation boundary. These limits do not create a new write bypass or authorize Phase 2 work.
