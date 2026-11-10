# Continuation Phase 4B acceptance — 2026-11-09

## Disposition: BLOCKED

Acceptance-only round. Git baseline passed, but the existing isolated role fixtures are insufficient for the requested positive Manager/Management Self workflow. Stopped before browser operations or business writes, per the instruction to report missing suitable test roles without changing existing fixtures. This is an acceptance prerequisite gap, not a newly demonstrated product defect or permission bypass.

The original Phase 4 FAILs, repair history and subsequent evidence remain unchanged in `continuation-phase4-acceptance.md`. Earlier PASS evidence is not relabelled as a new Phase 4B run. No Phase 1–3 tests were rerun.

## Baseline and environment

- Branch: `codex/worklog-continuation`.
- HEAD: `07b12578c48e7d5f0a7f086e50ca9b805e51b689`.
- Committed tree: `46d6dcb77076f6d57c918ef7d4f613d7688b643a`.
- Initial `git status --porcelain=v1`: empty; clean working tree and index.
- Read the relevant Phase 3 entry/eligibility contracts, Phase 4 retest/limitations, and PROJECT_STATUS Continuation sections. PROJECT_STATUS retains historical candidate wording; actual baseline was verified from Git. No unrelated documentation was edited.
- Isolated WSL Docker project: `rpm-scope-settings-fresh-20261002`; frontend container exposes only `127.0.0.1:8093 -> 8080`.
- Read-only Frappe connection confirmed site `analysis-fresh.internal` in `rpm-scope-settings-fresh-20261002-backend-1`.
- No browser/device was used in this round. No application install, restart, migration, schema change or business-data write occurred. 8086 was not accessed or modified.
- The first unquoted PowerShell tree-expression command failed argument parsing; quoting `HEAD^{tree}` returned the exact expected tree. This was a command quoting error, not a repository mismatch; no Git state was altered.

## Role evidence and blocker

Read-only `frappe.get_roles()` on the existing synthetic accounts returned:

| Synthetic account | Business roles (common Desk/Employee roles omitted) | Suitability |
| --- | --- | --- |
| continuation-p4-employee@example.invalid | RPM Work Log Pilot | Ordinary Self tests suitable |
| continuation-p4-foreign@example.invalid | RPM Work Log Pilot | Foreign Employee isolation suitable |
| continuation-p4-manager@example.invalid | RPM Work Log Manager Pilot | Negative bypass test suitable; positive Self Continuation prerequisite absent |
| continuation-p4-management@example.invalid | RPM Worklog Management | Negative bypass test suitable; positive Self Continuation prerequisite absent |
| continuation-p4-system@example.invalid | System Manager | Not a replacement for ordinary Self acceptance |

A focused read-only search of enabled `@example.invalid` Users with Manager or Management roles found only the two accounts above; neither also has RPM Work Log Pilot. No real-account substitute was considered.

The committed UI explicitly requires `frappe.user_roles.includes('RPM Work Log Pilot')` in `continuation.js:ui.roles_ok`. Phase 3 documents Self/native permission eligibility and no privileged-role bypass. Therefore, absent Self UI on these two identities would not by itself be a new defect, and giving them additional roles to force a positive result would violate this round's existing-fixture restriction.

To unblock positive role acceptance, a separately authorized, clearly isolated combined-role test identity (Self Pilot plus Manager or Management, with its own Employee mapping) or an existing suitable test identity is needed. No account or permission change was performed or assumed authorized here.

## Acceptance ledger

All rows refer to `8093 / analysis-fresh.internal`. Browser/viewport is **not used** unless stated otherwise. Evidence IDs refer to the read-only observations above, not browser PASS claims.

| Test ID | Role | Operation / expected result | Actual result | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| P4B-P01 | N/A | Verify branch, HEAD, tree, clean state | All match requested baseline | PASS | Git values in Baseline |
| P4B-P02 | N/A | Identify isolated service/site without touching 8086 | WSL frontend port 8093 and connected site match | PASS | Docker service listing and `frappe.local.site` |
| P4B-A01 | Manager / Management | Suitable synthetic identities can exercise own Self actions without new authority | Existing identities lack Self Pilot; no suitable combined-role synthetic account found | BLOCKED | Role table and focused synthetic-user search |
| P4B-A02 | Employee | Own Form, Track/Stop/Resume/Continue and normal save/submit | Prior Phase 4 evidence retained; not rerun after prerequisite stop | NOT TESTED | Existing Phase 4 report, not a new result |
| P4B-A03 | Manager / Management | Own Form and own Continuation positive workflow | Cannot validly establish positive workflow with current fixtures | BLOCKED | P4B-A01 |
| P4B-A04 | Foreign / Manager / Management | Other employee UI and direct RPC actions denied | Not executed this round; prior API evidence retained | NOT TESTED | Prerequisite stop; no new authorization claim |
| P4B-A05 | All applicable roles | Approved source facts remain frozen; only permitted actions | Not executed this round | NOT TESTED | Prerequisite stop |
| P4B-B01 | Employee, two views | First Continue succeeds; stale second request denied with understandable UI, no retry/input loss | Not started | NOT TESTED | Stopped pending role prerequisite resolution |
| P4B-B02 | Employee | Modified/Approved destination rejects stale request, persisted state unchanged | Not started | NOT TESTED | Same stop; existing regression is not relabelled |
| P4B-C01 | Employee, simulated 393px | Entry/refresh/list/dialog/new/existing/cancel/error/layout | Not started; earlier limited 393px evidence remains in Phase 4 report | NOT TESTED | No new simulation |
| P4B-C02 | Employee, simulated 360px | Same mobile workflow | Not started | NOT TESTED | No simulation |
| P4B-C03 | Employee, simulated 320px | Same mobile workflow | Not started | NOT TESTED | No simulation |
| P4B-C04 | Employee, physical mobile | Real touch workflow | No physical mobile session available or used | NOT TESTED | Physical mobile device |

## Data integrity and delivery

- This round executed only Git/file reads, Docker inventory, and read-only site/user-role lookups before writing this report. No business fixtures, Work Logs, Lines, Review Events, roles or permissions were changed.
- No new continuation operation occurred, so there is no new successor/rollback persisted-state PASS claim. Earlier Phase 4 DB evidence remains intact. No full-site before/after fingerprint was taken in this blocked round.
- No new actual FAIL, permission bypass or integrity issue was observed. Remaining B/C and privileged-role positive acceptance cannot be called complete.
- Only this Phase 4B report is added to the repository. No staging, commit, push, merge, application/test-code modification or 8086 action.
- Overall **BLOCKED**, not PASS WITH LIMITATIONS: the requested positive role matrix lacks suitable authorized test identities. Stop and await the next instruction.

## Synthetic-identity unblock — separately authorized 2026-11-09

Original BLOCKED record above is retained. New authorization permits new isolated synthetic identities without changing existing accounts or permission rules. Baseline branch/HEAD/tree rechecked and unchanged; only this report was untracked.

Pre-check: roles RPM Work Log Pilot, RPM Work Log Manager Pilot and RPM Worklog Management exist. No P4B User names existed. Self requires exactly one Active Employee per user. New Employees use existing synthetic company Analysis Release Fixture; create_user_permission=0. Roles were assigned through new User Has Role entries, not changes to Role/DocPerm/Custom DocPerm/User Permission rules.

| New synthetic User suffix (`@example.invalid`) | Employee | Roles |
| --- | --- | --- |
| continuation-p4b-employee | HR-EMP-00006 | RPM Work Log Pilot |
| continuation-p4b-manager | HR-EMP-00007 | RPM Work Log Pilot; RPM Work Log Manager Pilot |
| continuation-p4b-management | HR-EMP-00008 | RPM Work Log Pilot; RPM Worklog Management |

Only new P4B Employee relationships were set: employee and management report to P4B manager; P4B manager reports to existing synthetic HR-EMP-00003. No pre-existing Employee was changed. Normal owner Document creation and Review/Continuation APIs prepared P4B plain/approved/race/destination documents: employee 00095–00098, manager 00099–00102, management 00103–00106. Full IDs use prefix RWL-2026-. Synthetic Approved fixtures were submitted by owner and approved by their actual synthetic manager; no SQL review-state shortcut. Setup manifest `/tmp/phase4b-manifest.json`; pre-setup business/permission baseline `/tmp/phase4b-before.json`. No secrets are included in this report.

### Resumed evidence (8093 / analysis-fresh.internal)

| Test ID | Role / interface | Operation / expectation | Actual result | Status / evidence |
| --- | --- | --- | --- | --- |
| P4B-U01 | New synthetic identities / server | Resolve blocker without changing old accounts/rules | Three new Users/Employees created using existing roles | PASS; manifest above |
| P4B-A10 | Manager / desktop browser | Own Form Track → Stop → Resume → Continue | 00099 displayed correct state buttons; explicit destination 00102, 0.25h / Blocked succeeded | PASS UI; DB corroboration pending final ledger |
| P4B-A11 | Manager / desktop browser | Own Approved tip must remain readonly, only Continue | 00100 Form readonly, dialog has only 今天繼續 | PASS UI |
| P4B-A12 | Manager / desktop browser | Other employee must not gain Continuation actions | Direct Form 00095 read denied | PASS UI |
| P4B-A13 | Employee / Manager / Management / real Frappe RPC | Own state actions and Approved continuation allowed, all foreign actions denied | Own Stop/Resume and Approved Continue succeeded in rollback transactions; foreign Track/Stop/Resume/Continue/eligibility each PermissionError | PASS; `/tmp/phase4b-role-rpc.json` |
| P4B-A14 | Same roles / DB | Approved source parent/Line/Review Events unchanged; rollback restores business state | All-column assertions passed | PASS; four-table baseline SHA256 `02b0824c1761c437a717b85ec4735d0d19ca12264023cd2dc98078116514939d` |

Browser: in-app Chromium desktop, no physical-mobile claim. Server RPC checks use real execute_cmd under each synthetic session, not Administrator; setup privileges were not used to bypass action authorization. No application/test source changes, migration or 8086 action.

### Continuation of acceptance — 2026-11-10; environment stop

The synthetic identity prerequisite is resolved. Overall disposition remains **BLOCKED**, now because the isolated WSL execution interface failed before the remaining persisted-state verification could be completed. This is not evidence of a new application defect or data corruption.

Additional November 9 browser evidence, retained without repeating completed operations:

| Test ID | Role / interface | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| P4B-A15 | Management + Self Pilot / desktop | Own Form supports Track, Stop, Resume, Continue | 00103 opened; three state actions changed the displayed buttons; explicit existing destination 00106, 0.25h / Blocked returned success link | PASS UI; final persisted-state corroboration pending |

On November 10, the prior browser bindings/tabs no longer existed. Opened fresh tabs on the same isolated site, retaining the synthetic Management login. The Today Dialog correctly reported 2026-11-10; old fixture dates were not modified.

| Test ID | Role / environment / viewport | Operation and expected result | Actual result | Status / evidence |
| --- | --- | --- | --- | --- |
| P4B-B10 | P4B Management + Self Pilot / 8093 / desktop, two tabs | Both tabs read active source 00105 before either writes | Both independently opened Today Dialog with no selected destination or Hours/Result | PASS UI; two page-local snapshots, same authenticated user (not two independent login sessions) |
| P4B-B11 | Same | First tab creates today's successor | Explicit new document, 0.4h / In Progress returned link RWL-2026-00107 | PASS UI only; DB verification BLOCKED |
| P4B-B12 | Same, second tab | Stale source Continue must reject, preserve typed facts and explain conflict | New destination + description `P4B unsaved second window`, 0.6h / Blocked returned conflict. UI displayed 資料已變更或正在被操作，請重新載入清單／今日紀錄後再試一次。 Description, 0.600 and 擱置 remained; destination selection cleared | PASS visible rejection/input preservation; no full no-retry network-count or DB single-successor PASS claimed |
| P4B-A16 | P4B Management + Self Pilot / 8093 / desktop | Own Approved source only offers Continue | 00104 readonly Form; 本單待續工作 dialog only 今天繼續 | PASS UI |
| P4B-B13 | Same | Modify selected destination via another normal owner save, then reject old destination token | Today options loaded 00107, but WSL execution failed before the intended independent save returned any application result | BLOCKED; no stale-destination browser request submitted |
| P4B-B14 | Same | Confirm one successor, no placeholder/branch, source unchanged after B11/B12 | Read-only DB command also failed at WSL execution layer | BLOCKED; UI success/rejection is not a substitute for DB verification |
| P4B-B15 | Applicable synthetic roles | Approved destination rejection / browser feedback | Not reached in this resumed round | NOT TESTED |
| P4B-C10 | Employee / simulated 393, 360, 320px | Complete responsive flows specified for Phase 4B | Not started after environment stop | NOT TESTED |
| P4B-C11 | Employee / physical mobile | Touch acceptance | No physical mobile session available | NOT TESTED — physical mobile device |

Environment evidence: the attempted normal synthetic-owner save to 00107 returned `Wsl/Service/E_UNEXPECTED` without Python/Frappe output. A read-only `wsl --list --running` still listed Ubuntu-24.04 and docker-desktop, but one bounded read-only Docker/DB verification attempt returned the same error. No further retries, WSL restart, service repair or environment reconfiguration were attempted. The intended save's persisted outcome was not independently confirmed; do not assume it completed. Before resuming, inspect 00107 title/modified/state and count successors of `kgqr3ubhud` (00105 source).

The two acceptance tabs were closed without submitting their remaining dialogs. Existing fixtures and acceptance evidence were not deleted. No physical viewport override was introduced in this resumed portion.

### Current delivery state

- Identity unblock PASS: three clearly marked new Users/Employees; existing accounts and authorization implementation were not edited.
- Role RPC matrix and its rollback fingerprint PASS as recorded in A13/A14. Those checks precede later browser writes and do not prove their outcomes.
- Manager and Management own browser actions have positive UI evidence; final DB corroboration for their committed browser successors remains pending. Manager foreign Form rejection and all-role foreign RPC denials have evidence; Management foreign Form browser check and the full ordinary Employee Phase 4B browser workflow remain NOT TESTED.
- Two-tab stale-source visible conflict and input preservation observed. Single-successor/no-placeholder/source preservation for the new 00107 operation remain BLOCKED until isolated DB access is restored.
- Remaining destination-race and responsive acceptance are NOT TESTED/BLOCKED as detailed above. No complete Phase 4B PASS or PASS WITH LIMITATIONS claim.
- 8086 was not accessed or modified. No application source, tests, schema, API contract, permission rules or existing fixtures were edited by this round. Only this repository report changed; no staging, commit, push or merge.
- Stop here for review. Resume requires a usable isolated execution interface and read-only reconciliation of the latest browser writes before further mutations.

## Read-only reconciliation and destination-test attempt — 2026-11-10

This supplement preserves all original BLOCKED records above. Earlier environment failures are historical observations, not a claim that Ubuntu-24.04 is globally broken.

### Recovered execution and persisted-state evidence (preceding read-only round)

- The user independently obtained `WSL_OK` from Windows PowerShell. Codex subsequently ran the identical `wsl -d Ubuntu-24.04 -u root --exec /bin/echo WSL_OK` once and also received `WSL_OK`, exit 0.
- The isolated backend connected to `analysis-fresh.internal`; read-only `SELECT 1` returned 1. This establishes backend/DB availability at that time, not continuous frontend availability.
- `RWL-2026-00107`: owner `continuation-p4b-management@example.invalid`, Employee `HR-EMP-00008`, date `2026-11-10`, title `工作紀錄 2026-11-10`, total_hours `0.4`.
- Its single child `o2kd5f93kk` has continued_from `kgqr3ubhud`, state `Tracked`, hours `0.4`, result `In Progress`, work_item `P4B management race`. The predecessor has exactly one successor, this child.
- Source `kgqr3ubhud` belongs to `RWL-2026-00105`, has no predecessor, remains Tracked / 0.5h / In Progress with the original fixture description. Its modified timestamp remains `2026-11-09 14:56:28.299484`.
- Source parent has the same owner and Employee, date `2026-11-09`; creation and modified both remain `2026-11-09 14:56:28.290238`. Source Review Event count is zero. Dates are non-decreasing and destination total matches its one child.
- The read-only query for this synthetic Employee's records dated on/after `2026-11-10` returned only 00107. No extra parent placeholder was observed within that scope. The earlier intended title `P4B stale destination normal save` is absent.
- No full-column pre-Continue source snapshot is available. **Source full-column fingerprint verification is NOT TESTED**, and is not inferred from timestamps or selected fixture facts.

| Test ID | Role / environment / interface | Expected | Actual | Result / evidence |
| --- | --- | --- | --- | --- |
| P4B-E20 | N/A / Codex PowerShell → WSL | Minimal execution succeeds | Exact echo returned WSL_OK once | PASS; preceding read-only command output |
| P4B-B20 | P4B Management data / 8093 backend DB, no browser writes | Reconcile B11/B12 successor and placeholder outcome | One complete successor in 00107, correct predecessor/owner/date/facts/total; no additional parent in scoped date query | PASS within stated query scope; persisted values above |
| P4B-B21 | Same / read-only DB | Check source preservation | Known fixture facts, timestamps, root relation and zero Review Events retained | PASS for these checks only; full-column before/after fingerprint NOT TESTED |

### Current authorized destination-test attempt

Git baseline rechecked: branch `codex/worklog-continuation`, HEAD `07b12578c48e7d5f0a7f086e50ca9b805e51b689`; only this report is untracked. No application or test file changes.

In-app browser, desktop/default viewport (dimensions not recorded), first navigation to `http://127.0.0.1:8093/desk/rpm-daily-work-log/RWL-2026-00104` returned **502 Bad Gateway**, with `nginx/1.22.1`. No authenticated application screen loaded; therefore no role/session success is claimed for this attempt. This is a frontend/gateway availability observation; root cause was not diagnosed.

| Test ID | Intended role / environment | Operation / expected result | Actual result | Status |
| --- | --- | --- | --- | --- |
| P4B-E21 | Existing P4B Management / 8093 / in-app desktop browser | Open existing synthetic Approved source for destination tests | Initial navigation returned HTTP gateway error page | BLOCKED; visible 502 Bad Gateway / nginx/1.22.1 |
| P4B-B22 | Existing P4B Management / 8093 | Load destination token, perform normal competing save, verify stale RPC rejection and UI feedback plus DB rollback | Not started after E21; no mutation RPC sent | BLOCKED |
| P4B-B23 | Existing P4B Management / 8093 | Verify Approved destination RPC rejection, UI feedback and no successor/placeholder/unexpected mutation | Not started after E21; no mutation RPC sent | BLOCKED |

Per the authorized stop condition, stopped immediately after the first gateway error: no retry, service restart, repair, new fixtures, competing save, approval, or Continue request. There is no new rejection/rollback PASS claim for stale or Approved destination. No operation-before/after DB snapshot for these unstarted scenarios was taken. The preceding read-only evidence above remains valid for its observed point in time.

### Remaining status and safety

- Overall Phase 4B remains **BLOCKED** by current frontend availability; stale destination and Approved destination UI/RPC/DB acceptance remain incomplete.
- Full responsive workflows at simulated 393px, 360px and 320px remain NOT TESTED. Physical mobile device remains NOT TESTED. No mobile testing was attempted in this round.
- No new application FAIL or integrity anomaly was established. The gateway failure is not evidence of an authorization or continuation defect.
- No business-data or permission writes, code/schema changes, 8086 access/modification, staging, commit, push or merge occurred. Only this report was appended; original evidence was preserved.

## Subsequent read-only 502 diagnostic — 2026-11-10

This section records evidence already obtained in the separately authorized diagnostic round. No new environment operation or test was performed for this documentation checkpoint. All original BLOCKED, PASS and NOT TESTED records above remain historical evidence.

- WSL Ubuntu-24.04 successfully executed the simple command and returned `WSL_OK`.
- The single HTTP check of 8093 at **08:59:01 Taiwan time (00:59:01 UTC)** returned **301**, redirecting the unauthenticated request to login. HTTP 502 was not reproduced by that one request; no redirect-following or repeated HTTP probe was performed.
- Nginx master and worker processes existed. Gunicorn master and two workers existed, and the backend container was healthy.
- The `backend` hostname resolved and port 8000 was listening. MariaDB was healthy and a read-only `SELECT 1` succeeded.
- Logs from approximately **08:54–08:58 Taiwan time** showed upstream name-resolution errors for `backend:8000` and `websocket:9000`, including `host not found in upstream`.
- During the same period Gunicorn repeatedly received `term`, exited and subsequently started again. At **08:58:38** the backend logged that it was listening on port 8000 again.
- The evidence is consistent with temporary upstream resolution/availability failures during isolated-service stop/start activity. This is a hypothesis, not a confirmed root cause: the initiator of the stop/start activity and the direct cause of the earlier browser 502 remain unknown.
- A single successful 301 response and point-in-time process/listener/DB checks **do not establish sustained 8093 stability**. No long-duration availability PASS is claimed.
- No evidence from this diagnostic establishes a Continuation application defect. No restart, repair, service configuration change, business-data write or 8086 operation was performed by the diagnostic.

### Documentation checkpoint disposition

Overall Phase 4B remains **BLOCKED**. The latest diagnostic did not complete or replace acceptance: stale destination and Approved destination UI/RPC/persisted-state checks remain incomplete; simulated 393px, 360px and 320px full responsive workflows and physical-mobile acceptance remain NOT TESTED. The source full-column pre/post fingerprint remains NOT TESTED. Previously recorded limited DB reconciliation for 00107 and prior UI/RPC evidence retain their stated scope and limitations.

This checkpoint adds only this report, preserving the synthetic-identity configuration, original WSL/502 blockers, subsequent reconciliation and diagnostic history. It does not authorize environment recovery, new tests or product changes.
