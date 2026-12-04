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

## User-reported recovery and follow-up read-only check — 2026-11-10

Original evidence and BLOCKED records are preserved. The following recovery history was supplied by the user, not independently performed by this agent: both independent Windows PowerShell and Codex had encountered Ubuntu-24.04 `Wsl/Service/E_UNEXPECTED`, while docker-desktop and Windows Docker Engine 29.9.3 remained available. The 8093 environment uses its own Docker engine inside Ubuntu, separate from the Windows Docker Desktop container inventory. Symptoms included HTTP 502 and Empty reply from server. The user manually terminated Ubuntu-24.04, obtained `WSL_RECOVERED` after restarting execution, and observed 8093 containers restart. HTTP initially returned 500, then 200 with the Frappe login page; backend and MariaDB were reported healthy with RestartCount 0 at that observation. The original cause remains unknown.

This round independently confirmed:

- Git branch `codex/worklog-continuation`, HEAD `65cf69673d3a4873a772d09bf635c90a52ed68db`; initial working tree clean.
- A read-only Docker query through Ubuntu succeeded: frontend ID `a76de320c561`, name `rpm-scope-settings-fresh-20261002-frontend-1`, binding `127.0.0.1:8093->8080/tcp`, status `Up 2 seconds`. Short uptime alone does not identify a restart trigger or prove repeated restarts.
- The next read-only container-inspection command failed with `Wsl/Service/E_UNEXPECTED` (exit 1), before returning backend/DB health, restart counts or timestamps. No retry or repair was attempted.
- One unauthenticated GET to `http://127.0.0.1:8093/login` returned HTTP 200. This confirms point-in-time login-route availability only, not authenticated business functionality, sustained stability or DB integrity.

Current environment disposition: **BLOCKED / partially reachable**. User-reported recovery is retained, but the recurring execution-interface error prevents declaring stable recovery. Existing acceptance data was not queried in this round; its post-recovery integrity is **NOT TESTED**. Prior 00107 reconciliation remains evidence for its earlier observation only. No new evidence attributes the fault to Continuation application code.

No completed functional tests were rerun. Stale destination, Approved destination and the remaining responsive/physical-mobile acceptance are still incomplete. Data-changing operations must be described and confirmed before proceeding under the latest user instruction. No business-data/session-login mutation, fixture creation, role change, container recreation, volume removal, migration, service restart, 8086 operation, staging or commit occurred. Only this report was appended.

## Post-Windows-reboot read-only reconciliation — 2026-11-11

The user reports a Windows reboot followed by restored Ubuntu execution, nine isolated containers, healthy backend/DB and HTTP 200. This is recovery context, not proof of sustained stability. Previous evidence and the existing uncommitted November 10 supplement are preserved.

Baseline: branch `codex/worklog-continuation`, HEAD `65cf69673d3a4873a772d09bf635c90a52ed68db`; only this report was modified before this round. No completed mutation/browser test was rerun.

| Test ID | Interface / scope | Actual evidence | Result |
| --- | --- | --- | --- |
| P4B-E30 | Codex PowerShell / Ubuntu | Echo returned WSL_OK; subsequent Docker and DB commands succeeded without E_UNEXPECTED | PASS, point-in-time only |
| P4B-E31 | Ubuntu isolated Docker project | Nine containers running; frontend binds 127.0.0.1:8093; backend and DB healthy. Reported uptime was seven seconds, which does not prove stability or explain lifecycle | PASS current availability only |
| P4B-E32 | Unauthenticated HTTP | One GET /login returned 200 | PASS reachability, not authenticated browser acceptance |
| P4B-D30 | analysis-fresh.internal / read-only DB | SELECT 1 succeeded; all 13 P4B-owned logs remain, 15 child lines, six Review Events; no empty parent among those 13 | PASS scoped inventory, not whole-site integrity |
| P4B-D31 | Manager prior browser write A10 | 00099 line kgp7vj9b37 has exactly one successor l7qbml044s in 00102; 0.25h / Blocked, source description retained; destination's original 0.5h line retained, total 0.75h | PASS persisted-state corroboration |
| P4B-D32 | Management prior browser write A15 | 00103 line kgqbttef82 has exactly one successor mkha7tl2um in 00106; 0.25h / Blocked; original destination 0.5h line retained, total 0.75h | PASS persisted-state corroboration |
| P4B-D33 | Interrupted two-tab operation | 00105 line kgqr3ubhud has exactly one successor o2kd5f93kk in 00107, 0.4h / In Progress / Tracked, total 0.4h; same owner/Employee HR-EMP-00008; source date November 9, destination November 10 | PASS current persisted relationship and facts |
| P4B-D34 | Source facts / history | 00105 remains 0.5h / In Progress / Tracked, root, original description; parent modified 2026-11-09 14:56:28.290238 and line modified 14:56:28.299484; zero source Review Events | PASS selected facts/timestamps; full-column historical fingerprint NOT TESTED |
| P4B-P30 | Three synthetic identities | Enabled, exactly one Active Employee each: 00006/00007/00008. Pilot role retained; manager additionally Manager Pilot, management additionally Worklog Management. Existing reports_to mappings retained | PASS read-only prerequisites |
| P4B-P31 | Read-only eligibility under each synthetic user | Own read permission true; Approved 00096/00100/00104 expose only can_continue. Already continued source 00099/00103/00105 exposes no actions. Uncontinued active tips allow Stop/Continue; Not Tracked rows allow Track | PASS current query hints, not new mutation authorization acceptance |
| P4B-P32 | Today destination query under each user | Site date 2026-11-11; all three return destinations=[] and can_create=true | PASS query; destination fixtures prerequisite BLOCKED pending authorization |

D31/D32 source and destination owners/Employees match, dates are both November 9. D33 matches the previously recorded outcome. Approved logs 00096/00100/00104 each retain Approved state, 0.5 total hours and two Review Events. Current counts do not establish unchanged historical full-column Review Event content. Native has_permission(write) returned true on own Approved records; that metadata permission is not an override of server Review freeze. Read-only eligibility returned false for Track/Stop/Resume on those Approved sources. No ordinary Approved save was attempted.

A current scoped snapshot digest was computed over full-column, name-ordered P4B-owned parents, their children, and Review Events (JSON sort_keys=True, ensure_ascii=True, default=str): SHA256 `2ca68e3795e515b79a04f4a95218a3e3c6361783870bcbc813a7550ddd4b7b99`. This is a **current observation only**, not a pre/post comparison or proof that source full-column fingerprints were unchanged. No historical baseline was invented.

### Remaining acceptance and proposed next operations (not executed)

- Stale destination: BLOCKED pending approval to create a clearly marked November 11 Draft destination with valid facts under an existing P4B owner, capture its version, then perform one normal owner save to change that version. Submit the already-open Today Dialog using the old token; verify UI/RPC rejection and compare before/after persisted state. This adds a synthetic parent/line and changes its modified timestamp; no historical work_date changes.
- Approved destination: BLOCKED pending approval to use a clearly marked new current-day synthetic destination, capture the editable dialog choice, then submit/approve via the normal owner/actual synthetic-manager review workflow. Attempt continuation using the stale selection and confirm rejection/no successor. This deliberately creates Review Events and an Approved test record; no direct SQL state change. If implemented after the date changes, use the actual site date rather than backdating.
- Existing Approved source 00104 is currently eligible for Continue and can be used without changing its facts; take a full-column pre-operation source/Review Event snapshot before any authorized test. Neither proposed rejection test is intended to create a successor. Stop and report any unexpected write; do not silently clean it up.
- Remaining simulated 393/360/320px complete workflows, physical-mobile testing, Management foreign Form UI and full ordinary Employee Phase 4B workflow remain NOT TESTED. Prior foreign RPC evidence and completed tests are retained rather than rerun.
- No confirmed new functional FAIL. Overall Phase 4B remains **BLOCKED for incomplete acceptance / data-changing prerequisite approval**; current environment access passed, sustained stability UNKNOWN. Original cause of the environment incident remains UNKNOWN.

Only this report was appended. All DB commands were reads and ended with rollback; read-only eligibility calls used each synthetic session identity. No mutation action, business-data creation/update/deletion, service restart, migration, permission change, 8086/192.168.0.70 operation, staging or commit occurred.

## Authorized synthetic destination rejection tests — 2026-11-11

Scope: isolated `analysis-fresh.internal` only. Baseline HEAD remains `65cf69673d3a4873a772d09bf635c90a52ed68db`; existing report edits retained. WSL echo and the test execution succeeded without E_UNEXPECTED. No service, schema or permission changes. Tests used real Frappe `execute_cmd` dispatch with POST context under the existing synthetic owner/manager identities; **not browser HTTP transport or browser UI evidence**.

Owner: `continuation-p4b-management@example.invalid` / HR-EMP-00008. Reviewer: existing direct manager `continuation-p4b-manager@example.invalid` / HR-EMP-00007. Before writing, verified their mapping/reports_to, absence of the unique test title prefix and absence of any successor of source `kgqqh2j23r` (Approved source 00104). Captured full-column name-ordered snapshots of Daily Work Log, Work Log Line and Review Event. Only reads touched other existing records.

Created through normal owner Document.insert():
- `RWL-2026-00108`: title prefix `P4B-20261111-destination-acceptance`, stale case, today November 11; one 0.2h / In Progress line `ia6ctek2mm`.
- `RWL-2026-00109`: same explicit prefix, approved case, today November 11; one 0.2h / In Progress line `ia7kk7ptf4`.

No existing acceptance baseline was edited. No SQL was used to modify business fields, version or review state. Normal application APIs may perform their own internal DB writes as designed.

| Test ID | Steps / expected result | Actual result | Status |
| --- | --- | --- | --- |
| P4B-B30 | Capture 00108 modified token; normal owner save changes title; Continue using old token must reject | Token 10:34:08.613495 replaced by 10:34:08.717269; old token rejected with ContinuationConflict: 資料已變更，請重新載入／再試一次 | PASS server dispatch |
| P4B-B31 | Capture 00109 Draft token; owner submit then actual manager approve via review.transition; Continue with old token must reject | Normal Draft → Pending Review → Approved, two Review Events; ValidationError: This work log is locked | PASS server dispatch |
| P4B-B32 | Use current Approved token to distinguish freeze from stale-token protection | Same ValidationError: This work log is locked | PASS server dispatch |
| P4B-D40 | Each rejected operation must not create successor/placeholder or modify facts/history | All-column snapshots of all three tables equal immediately before/after each rejection; source successor query empty each time | PASS, this run's before/after scope |
| P4B-D41 | Existing records must survive fixture preparation and rejection tests unchanged | All pre-existing rows/all columns in the three tables identical to initial snapshot; including Approved source and its existing Review Events | PASS, this run only |
| P4B-B33 | Browser-rendered conflict feedback and input preservation for these destination scenarios | Not executed; server error strings above are not browser-display evidence | NOT TESTED |

Persisted additions after the full run: exactly two parents (00108/00109), two lines (ia6ctek2mm/ia7kk7ptf4) and two Review Events (ia7ec0lu18/ia7j033s3u). Both test lines retain their valid 0.2h facts; neither is a placeholder or successor. 00108 remains Draft after the normal title update; 00109 remains Approved. No fixture was cleaned up or deleted. Normal review notification side effects were not independently audited; no new notification behavior was implemented.

Evidence retained in isolated backend `/tmp/phase4b-destination-20261111.json`: initial/final full-column snapshots, created IDs and rejection outcomes. No passwords/session tokens are included. Snapshot encoding: json.dumps(default=str, sort_keys=True), SHA256; tables and rows ordered as recorded in the evidence file.
- Initial snapshot: `033d9b4f75fd71f582529d3a3d5ca792d762b2446f887330830462d2cf66b2b7`.
- Stale rejection before = after: `e7b176191cea7e484064be49bfa9175dfdf2243777335bb7994dccca55a3c96e`.
- Approved rejection before = after (both token variants): `3266f3f0f18e53b40ac55db636f972949107f75fa19dafedc771bb61d92c7b7a`.

These new comparisons prove preservation during **this** authorized run only. They do not retroactively establish the unavailable full-column pre/post fingerprint for the historical 00105 → 00107 operation; that historical item remains NOT TESTED.

No new FAIL or integrity issue was observed. Stale and Approved destination server rejection and DB integrity now PASS; corresponding browser feedback remains NOT TESTED. Full 393/360/320px responsive flows and physical mobile remain NOT TESTED, as do other previously listed incomplete browser coverage. Overall Phase 4B remains BLOCKED for incomplete acceptance, not a confirmed functional defect. No long-term environment stability claim.

Only this repository report changed; no source/test changes, staging, commit, push, 8086/Docker Desktop/192.168.0.70 operation, container/WSL restart or baseline-data changes.

## Browser-feedback / historical-fingerprint follow-up — 2026-11-11; blocked

Requested scope: browser error handling for stale/Approved destinations and read-only full-column comparison of historical 00105 → 00107. Existing report changes and prior server-side PASS evidence are preserved. HEAD remains `65cf69673d3a4873a772d09bf635c90a52ed68db`; only this report was already modified.

The first minimal WSL command (`wsl -d Ubuntu-24.04 -u root --exec /bin/echo WSL_OK`) returned `Wsl/Service/E_UNEXPECTED`, exit 1. Remaining localized error text was garbled in the tool output; the error code was readable. No retry, repair, restart or dependent DB/browser acceptance operation followed. No data-changing request was sent.

| Item | Evidence obtained this round | Result |
| --- | --- | --- |
| WSL availability | First simple command failed as above | BLOCKED |
| Stale destination browser feedback / no false success | No live browser flow executed | BLOCKED; prior server-dispatch PASS unchanged |
| Approved destination browser feedback / no false success | No live browser flow executed | BLOCKED; prior server-dispatch PASS unchanged |
| Historical 00105 → 00107 full-column comparison | DB/evidence-file access not attempted after WSL failure | BLOCKED this round; original operation pre/post fingerprint remains NOT TESTED |
| Responsive 393/360/320 and physical mobile | Not executed | NOT TESTED |

Static source reading only: `continuation.js` maps ContinuationConflict to 資料已變更或正在被操作，請重新載入清單／今日紀錄後再試一次。 ValidationError maps to 未完成儲存：請確認必填資料；紀錄可能已核准或不再符合操作條件，請重新載入後再試。 The save catch refreshes choices read-only and displays the mapped error; the success message is in the resolved mutation branch. This is not proof of installed browser behavior or actual rendering; it is not a browser PASS. No confirmed new functional FAIL.

Future read-only fingerprint work can compare current records with the genuine November 11 snapshots in `/tmp/phase4b-destination-20261111.json` if still present. Such a comparison can establish stability since that snapshot, including full source/successor/Review Event fields, but cannot recreate the missing pre-November-10-Continue snapshot. These scopes must remain distinct.

A normal browser stale-destination flow requires reading a version and then changing that destination via an authorized normal save. A normal Approved-destination race requires selecting an editable destination before its review transition. The previous server tests already changed 00108/00109; newly loading the browser will receive current eligibility, not the historic stale dialog. No new write setup is authorized or performed in this round; describe and obtain confirmation before any necessary data-changing preparation.

Overall Phase 4B remains BLOCKED. Only this report was appended; no code/test changes, business writes, 8086/other Docker project/192.168.0.70 operations, staging, commit or push.

## Hyper-V handover / Acceptance Gap Audit — 2026-11-26

Historical evidence and all pre-existing uncommitted text above are retained. This section does not convert old-site results into new-site PASS. Scope: acceptance only; no application changes, deployment, permissions changes, staging or commit.

### Baseline and actual access evidence

- PASS: local branch codex/worklog-continuation, HEAD 65cf69673d3a4873a772d09bf635c90a52ed68db; only this report was modified before the round. Recent history confirms Phase 1/2/3, targeted bugfix 07b1257 and partial-acceptance documentation 65cf696.
- User-provided handover: Hyper-V rpm-phase4b-acceptance, hostname rpm-phase4b, IP 172.18.71.68, project rpm-phase4b-acceptance, site phase4b-acceptance.internal, image rpm-worklog-vm:65cf69673d3a, Frappe 16.33.0 / ERPNext 16.34.1 / rpm_worklog 0.1.0. These runtime facts are NOT independently verified in this round.
- User-provided identities: test001@example.com / HR-EMP-00001; test002@example.com / HR-EMP-00002; test003@example.com / HR-EMP-00003 (employee and manager); phase4b-admin@example.com. Actual roles, reports_to, ownership, account availability and absence of business records still require read-only verification. No Management-role equivalence is inferred from Administrator.
- BLOCKED: existing in-app 8094 tab was a connection-error page (ERR_CONNECTION_REFUSED); browser binding additionally encountered its internal data-URL policy. Independent Windows curl.exe --noproxy '*' --max-time 8 -I http://127.0.0.1:8094/ failed with exit 7 / could not connect. This is not HTTP 502 or proof that the guest application is down.
- BLOCKED: one bounded SSH command, BatchMode=yes / StrictHostKeyChecking=yes / ConnectTimeout=8, to paskadmin@172.18.71.68 returned Permission denied (publickey,password). No remote hostname or Docker/site evidence was obtained. No password guessed and no authentication settings changed.
- No login, synthetic fixture creation, business mutation or DB query was executed. New-environment persisted-state verification is BLOCKED, not PASS. No new application FAIL identified.

### Gap matrix

Sources below are repository-relative unless an external path is stated. All current environment rows refer to the reported Hyper-V candidate 65cf696; runtime identity remains unverified. “Blocker” means blocks a production-readiness claim, not that code is known defective.

| ID / original requirement | Source / historical evidence and environment | Need on Hyper-V | Current result | Completion method | Production blocker |
|---|---|---|---|---|---|
| H01 installed candidate, site, identity and scope | Phase 3/4 reports; old 8093 analysis-fresh.internal, bugfix 07b1257 lineage | Yes; image tag alone insufficient | BLOCKED access | Verify project/site/app and asset hashes, DB Client Scripts, users/Employees/reports_to, read/write scope | Yes |
| H02 normal Track/Stop/Resume/list/new and existing destination, mandatory facts/cancel | Phase4 report November 6/9 browser + DB PASS, fix candidate preceding 07b1257, old 8093 | Yes, new installation integration | BLOCKED | Ordinary Employee real browser, capture full-column baseline before actions, verify persisted facts, source/history preservation and no placeholder | Yes |
| H03 stale source/destination and Approved destination browser feedback | Phase4B B12 old8093 UI conflict PASS; B30–32 at65cf696 server dispatch PASS, B33 NOT TESTED | Yes | BLOCKED | Two views; normal save/review changes synthetic destination; submit stale dialog; record actual error, no false success/retry/input loss and before/after DB equality | Yes |
| H04 Self-only/foreign/manager/Management/Approved scope | Phase4B A10–16 role UI/RPC partial PASS at07b1257 old8093; D31/32 DB corroboration at65cf696 | Yes with current identities | BLOCKED | Owner and foreign account UI + RPC, Approved source Continue only, no privileged write bypass; verify manager mapping first; missing Management identity remains explicit gap | Yes for permission boundaries |
| H05 historical 00105→00107 fingerprint | Phase4B B20/21,D33/34 selected facts PASS; no original pre-Continue full-column baseline; November11 current snapshot only | Cannot transfer old records/results to clean VM | NOT TESTED historical comparison | Preserve limitation; old evidence only if available without prohibited environment access. New synthetic continuation must have genuine before/after full-column baseline | New integrity proof yes; missing historical baseline cannot be recreated |
| H06 responsive 393/360/320 full workflows | Phase4 393x852 toolbar-only simulated PASS; Phase4B C01–04/C10–11 incomplete, old8093 | Yes, each width | NOT TESTED | Full list/dialog/required fields/new/existing/cancel/error and refresh without duplicate entry, distinguish simulation from physical touch | Yes for usable supported narrow UI |
| H07 physical mobile | Phase4/4B NOT TESTED | Separate physical device | NOT TESTED | User-assisted real touch flow; no public exposure or network changes implicitly authorized | Explicit residual-risk decision required; not simulation PASS |
| H08 Work Target lifecycle and dormant compatibility | target-lifecycle-release-validation-2026-10-06.md: 2c6b022 fresh8095/upgrade8092 PASS; later Commit A dormant changes contract | Yes, current contract | NOT TESTED | Review test_target_lifecycle.py/migration and test_target_workflow.py/cjs against dormant contract; check schema/relations/import-export preservation, no revived ordinary entry, no forbidden writes | Yes for data compatibility; never reactivate old UX to satisfy old test |
| H09 Employee→Manager→Employee logout/login | PROJECT_STATUS.md and ssh-vm-deploy.md require same-browser role/data refresh; no current-environment PASS found | Yes, TEST001→TEST003→TEST001 | NOT TESTED | Normal logout/login without hard-reload requirement; menus/scope and cached data must match current account | Yes |
| H10 ordinary Work Log / Review / Material / time / Calendar / Analysis / export regression | Phase4 report create/save/submit partial browser PASS; Review/Material/Calendar/Analysis automated PASS old8093; baseline docs retain gaps | Yes, targeted integrated regression, not full Phase1–3 rerun | NOT TESTED | Ordinary fill/save/reload/submit/manager return/resubmit/approve, parent/child freeze, material/time, personal Calendar click/no-write, Analysis grain/totals/export and identity | Yes; Continuation success cannot substitute |
| H11 backup and actual restore | disaster-recovery-validation.md, baseline-restore-2026-09-17.md: partial older restore proof, empty attachments limitation, no complete current DR | Yes before production upgrade | NOT TESTED; coverage UNKNOWN | Verify same-batch DB/public/private files, encryption key/settings/image, hashes/off-host copy; separately authorize isolated restore and validate login/data/nonempty attachments | Yes; fresh init is not restore |
| H12 production security/upgrade readiness | ubuntu-hyperv-go-live-runbook.md, ssh-vm-deploy.md, PROJECT_STATUS.md | Separate authorized release gate | NOT TESTED | Target identity, actual version/legacy schema/data compatibility, permission scope, backup/rollback and external integration isolation; no production operations this round | Yes |

Phase 4A naming: inspected records use continuation-phase4-acceptance.md for original Phase 4 plus repair/retest; no separately identified Phase 4A acceptance report was found in the targeted file inventory. Do not invent a Phase 4A PASS. H10 retains its applicable ordinary-workflow requirements.

Test inventory reviewed: continuation API/actions/transport/concurrency/invariants/UI; review security/UI/components; material target/item picker actions; Calendar backend/UI; target lifecycle/migration/workflow; analysis release. Existence of a test file is not execution evidence. No previously passed Node or Phase1–3 suite was needlessly rerun; no new harness PASS is claimed. Python/fixture runners must be inspected for hardcoded old sites and side effects before any use against this VM.

### Gate A / B / C reconciliation

External evidence inspected: C:\WSL-Diagnostics\recovery-plan-2026-11-16\GATE-A-EXECUTION-20261116-143412.md and its plan/checklist. Gate A explicitly BLOCKED on disk Event ID7 before WSL startup; B/C were not started in that execution. No later B/C completion artifact was found in that bounded directory inventory. This is an old WSL recovery gate, not a requirement to restart WSL now and not a failure of the new VM. Its still-relevant backup/data-baseline and safe-write conditions remain H05/H11. The user's new synthetic-data authorization resolves the authorization prerequisite, but does not supply runtime identity, login or baseline evidence.

### Disposition and next required assistance

Overall BLOCKED: audit completed at available-evidence level, new-site dynamic acceptance cannot start because the local tunnel endpoint refuses connection and unattended SSH authentication is unavailable. No function defect demonstrated. Production readiness: NOT established; do not deploy on the strength of historical PASS or user-reported service health.

Minimum assistance: reopen the existing SSH tunnel from Windows using the verified VM address (handover address 172.18.71.68), without restarting services or changing authentication, then log in with synthetic TEST001. SSH/sudo-assisted read-only runtime and DB checks are also needed before mutations if Codex still lacks authenticated access. Do not send passwords in the report. No test records have been created, so no cleanup is necessary.

Original WSL, Docker Desktop8086 and production192.168.0.70 were not accessed. Only this document was appended; no application/test edits, schema/permission changes, stage/commit/push or deployment.
### Hyper-V access recovery follow-up — 2026-11-26

User reports tunnel restored, username login enabled, password policy disabled, usernames test001/test002/test003 configured and all three manually tested. These are user-reported test-environment changes, not agent-performed configuration or production security acceptance. Do not propagate the relaxed password policy to production by assumption.

- PASS (browser reachability only): a fresh in-app browser tab at http://127.0.0.1:8094/login renders the Frappe Sign In page with username and password fields. The original 8094 connection-refused blocker is resolved at this observation. No sustained-availability or authenticated workflow PASS is implied.
- BLOCKED (authentication prerequisite): the agent browser has no signed-in session. User does not know of a local saved credential location. No password guessed, unrelated credential search, password reset or secret written to this report/code/Git. Manual synthetic-user login is required.
- BLOCKED (SSH/DB evidence access): one bounded BatchMode/StrictHostKeyChecking SSH attempt to paskadmin@172.18.71.68 still returns Permission denied (publickey,password). Local SSH effective configuration lists default identity paths; ssh-add -l reports no reachable agent. A local id_ed25519 file exists, but its presence does not prove acceptance by the VM; no private-key content read or copied. No sudo command reached the VM, so sudo availability is UNKNOWN, not a demonstrated sudo denial.
- Git remains at 65cf69673d3a4873a772d09bf635c90a52ed68db, with only this report modified. No business records created or changed. H02-H12 dynamic tests are still pending, not newly PASS. The access recovery does not eliminate the H01 installed-runtime/identity verification prerequisite or the need for before/after DB evidence.

Minimum next assistance: user signs in as test001 directly in the retained agent browser tab. For unattended DB verification, reuse an existing authenticated SSH mechanism if available; otherwise an explicitly authorized VM-only SSH key enrollment or a single reviewed read-only diagnostic bundle executed in the user's existing SSH terminal is required. No authorized_keys, sudoers or service/authentication setting was altered in this round.
### Hyper-V ordinary Employee read-only browser checks — 2026-11-26

Browser: in-app browser, default desktop viewport (dimensions not recorded), endpoint 127.0.0.1:8094. Existing authenticated session reused; no password accessed. New tab loaded Desk because the previous temporary tab had been released; the remaining older error tab is stale history, not a fresh outage.

| ID | Operation / actual visible evidence | Result / limit |
|---|---|---|
| H-B01 | Work Log sidebar User Menu displays 測試員工 A test001@example.com | PASS authenticated displayed account identity; full role/Employee DB mapping pending |
| H-B02 | Work Log List opens; reports no created Work Logs; buttons 我的工作紀錄月曆, 我的待續工作, Work Log Analytics, Add RPM Daily Work Log present | PASS entry/list empty-state only; not creation permission or whole-DB emptiness proof |
| H-B03 | Open 我的待續工作; loading completes and shows optional-feature explanation plus 目前沒有待續工作 | PASS empty current-list browser flow; no Track/Stop/Resume/Continue exercised |
| H-B04 | Open 我的工作紀錄月曆; November 2026 month grid renders with 此期間沒有已保存的工作紀錄 and no-create/edit explanation | PASS calendar empty-state browser flow; no event click/drag/no-write DB proof claimed |
| H-B05 | Open 工作紀錄報表; Scope selector contains only 本人. Run default work-time distribution report for November 1–26, All states | PASS query/UI empty-state: 測試員工 A / TEST001, Self, 0.000 hours, zero Lines/types/unclassified, 無符合紀錄. Not populated totals/analysis grain acceptance |
| H-B06 | Work Log sidebar exposes only own log/report in observed view; no Target or manager entry observed | PASS limited UI observation, not backend permission enforcement |

No Add/New/Save/Submit/mutation action was invoked. Read-only page loads can have ordinary session/access telemetry; absence of business-table changes still needs DB baseline, not inferred from the UI. Employee document ID and reports_to remain unverified. Preparing a single root-SSH read-only bundle to verify project/site, runtime file hashes, versions, synthetic account roles/mappings and ordered full-column business-table baseline hashes. Bundle is NOT RUN by Codex; no DB PASS until returned output is reviewed. All remaining dynamic/regression gaps retained.
### User-executed root read-only baseline reviewed — 2026-11-26

Evidence source: user-supplied terminal transcript C:\Users\PS00010\.codex\attachments\9e2dc376-a6c1-45b4-8650-507abbbb0e06\貼上的文字.txt. Capture UTC 2026-11-26T04:37:36.631582+00:00 (12:37:36 Asia/Taipei). This is review of user-executed output, not a claim of direct agent SSH access.

- PASS scoped deployment evidence: repository HEAD 65cf69673d3a4873a772d09bf635c90a52ed68db; printed git status empty. Nine rpm-phase4b-acceptance containers Up 3 hours, backend/DB healthy, frontend 127.0.0.1:8094. Backend image sha256:e4813222f1644a7a2aeb06fe5f4c8648bbe75a715f8f996e971fc8d64828dc70, RestartCount=0, OOMKilled=false. Point-in-time evidence only.
- PASS: site phase4b-acceptance.internal; Frappe16.33.0, ERPNext16.34.1, rpm_worklog0.1.0; managed=1, mute_emails=true. Six runtime file hashes match candidate Git source hashes (hooks, continuation, continuation_api, setup, review, continuation.js). This does not assert every runtime file or frontend asset was compared.
- PASS: DB Client Script hashes for Employee Review, Item Picker, Identity Display, Mobile Entries and Optional Entry Time independently match local clean candidate source files. Other reported script hashes retained in transcript, not all independently compared this round.
- PASS initial DB baseline: Daily Work Log, Line, Review Event and Work Target each count0, empty row_hashes, SHA256 4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945. Read-only capture completed. This is before future tests, not proof of future rollback/source preservation.
- PASS scoped metadata: continuation_state Select Not Tracked/Tracked/Stopped defaults Not Tracked; both fields hidden/read_only/no_copy. continued_from nullable with unique index evidence. Two unique indexes reference this column (continued_from and unique_continued_from); recorded as observation, no cleanup or integrity defect inferred.
- PASS synthetic mapping: test001/test002/test003 enabled System Users, each one Active Employee HR-EMP-00001/00002/00003 respectively, company RPM Phase4B Acceptance. A/B have Employee + RPM Work Log Pilot; TEST003 additionally RPM Work Log Manager Pilot. This is stored-role evidence, not full authorization behavior PASS.
- BLOCKED manager review prerequisite: reports_to is NULL for all three Employees. Manager role alone does not establish direct-management relation. Do not claim TEST003 can approve TEST001/TEST002. No Employee or role modification performed. Needed isolated-fixture adjustment: HR-EMP-00001 and HR-EMP-00002 reports_to=HR-EMP-00003 through normal Employee save, if separately confirmed; no Role/permission-rule change.

Ordinary employee non-review tests now have an initial empty-business-table baseline; manager approval/Approved-destination tests remain blocked on the specific fixture relation. Management-role browser coverage remains separate and is not supplied by TEST003's Manager role. No new application FAIL established. Report is append-only; no stage/commit/push.
### Hyper-V first synthetic source / browser actions — 2026-11-26

User reports Employee A/B reports_to corrected to HR-EMP-00003, supervisor remains NULL. This correction is user-reported pending independent DB output; no role/permission change by the agent.

In-app browser authenticated as test001@example.com (visible sidebar), site endpoint8094, candidate baseline65cf696 and earlier four empty-table hashes retained. Through ordinary New Form/Save, created RWL-2026-00001 titled P4B-HV-20261126-A01, date2026-11-26, one line description P4B-HV-20261126 A01 一般填報與待續驗收, Hours0.5, Result In Progress; no Material association selected. Form displayed Saved; full page reload retained title/description/result/0.500 total and employee TEST001. PASS browser ordinary create/save/reload; independent DB corroboration pending.

Native Form Menu contains one 待續工作 entry after reload. 本單待續工作 initially offered 加入待續工作. Track changed actions to 移出待續工作/今天繼續; Stop changed back to 加入待續工作; Resume restored Stop/Continue. PASS observed browser state/action round-trip, not full-column DB proof. UI action reloads retained 0.500 total and Draft.

Today Dialog showed description carried, destination/Hours/Result blank, both new and existing RWL-2026-00001 options. Confirm with missing required facts showed Missing Values Required listing 今日工作紀錄/今日工時/今日結果. PASS browser required-field feedback/no automatic fact carry. Closed validation message, Today Dialog and parent operation dialog without a successful Continue. Cancel UI path exercised; no-write fingerprint remains pending. No successor intentionally created yet.

Before successful Continue, obtain full-column source/Review Event baseline and consolidated reports_to check in user's root session. Earlier empty-table hash cannot prove preservation of this newly created source, so do not substitute it. No new defect observed. Ordinary work creation and Continuation entry regression have browser evidence; Review approval, Material, time conversion, populated Calendar/Analysis, responsive and other roles remain pending. No code/permissions/deployment/staging/commit changes.
### Confirmed pre-Continue baseline and new destination browser run — 2026-11-26

User-returned P4B_CHECK completed: Employee00001/00002 reports_to00003, 00003 NULL; all Active and test user mappings correct. PASS relationship evidence. Before Continue: parent RWL-2026-00001 row SHA256 c6afe48688479cd5bf7da755eb8a1cecbb924fa70a906e22442a0842a6ab1e74, Line i9e9s9iv41 SHA256 93d2e9ea626d203712ead8b64e9b3f4c21b8cb457d64423ab104aeb292f2a75d. Parent Draft/0.5h/HR-EMP-00001/test001/date2026-11-26; line Tracked/In Progress/0.5h/NULL predecessor; no successor. Review Event and Target empty, both SHA256 4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945. Parent table digest33c0c598b38b75e3ef56cf1e91e0cff2a904276671d318c7942f1eafd80df67b; Line table digest41a28ad816f9a6b9cf22597b7ed7a4d02bc260916cdc6c4c75ed5625e11dd15a.

Browser as test001: Form menu → 待續工作 → 今天繼續, explicitly selected 建立新的今日紀錄, entered P4B-HV-20261126 A02 新建續接 / 0.25h / 擱置. One Confirm produced 已儲存今日工作 link RWL-2026-00002. Opened destination via fresh navigation: date2026-11-26, TEST001, Draft, description exact, Blocked, total0.250; daily summary2 logs/0.750h. Source operation dialog after success no longer offered action buttons. PASS browser new-destination path and fresh-read facts; lineage/source all-column/unique-successor checks pending post-operation DB capture. No further business saves performed.

Analysis browser regression: Self November1–26 All returned0.750h,2 Lines, unclassified2; chart content explicitly0.500h source +0.250h successor descriptions. PASS observed two-row totals/no double counting in this report, not complete Analysis/export suite. No new FAIL. Existing-destination, stale/Approved browser rejection, other roles, full responsive and remaining regression still pending. No assertion of source-fingerprint equality before returned post-operation evidence.
### New-destination persisted-state verification — 2026-11-26 13:13:34 Asia/Taipei

User-executed P4B_CHECK capture UTC2026-11-26T05:13:34.778300+00:00 on phase4b-acceptance.internal returned READ_ONLY_CHECK_COMPLETE. PASS: source parent00001 hash c6afe48688479cd5bf7da755eb8a1cecbb924fa70a906e22442a0842a6ab1e74 and source Line i9e9s9iv41 hash93d2e9ea626d203712ead8b64e9b3f4c21b8cb457d64423ab104aeb292f2a75d exactly equal pre-Continue hashes. Both explicit matches_before flags true. Source timestamps/facts unchanged.

Exactly two parents/two Lines. Sole successor lr0vgpm9sv in RWL-2026-00002 points to i9e9s9iv41; Tracked/0.25h/Blocked, same test001 owner/HR-EMP-00001/date2026-11-26. Parent00002 Draft total0.25. DUPLICATE_PREDECESSORS and EMPTY_TEST_PARENTS both empty. Review Event/Work Target remain count0 with original empty-table hashes. Thus new-destination browser + independent DB outcome PASS in this scope, not overall Phase4B PASS.

Next-source baseline: parent00002 row hash3756b7b56db2fa3059583aefaea4bf099ea49eeb64213f703f01ac8f7b7ff3b5; Line lr0vgpm9sv hash28805d8ee1821503f8c91d24b239bfe3e8258b281ea4e833304eec9e07c125ef. Current parent table hash66f6df6075d594b81de74676a268345091405810cc26f42970cfd9a209d2334f; Line table hash5aed88aa91f3ed28281a8242bc2dc01a194ddbeef2fb4dc60fe9f4aeb2211f35. These establish the before state for the next existing-destination test. User output also independently confirms A/B report to00003, supervisor NULL, all Active.

Next planned operation: source00002/lr0vgpm9sv into existing today00001. This legitimately changes destination00001 and may update its existing child's native modification metadata on parent save; source00002 and its source Line must stay unchanged. Do not compare destination00001 against its old hash as if it were still the unchanged source in this later operation.
### Cross-day resumption — 2026-11-27

Branch codex/worklog-continuation / HEAD65cf69673d3a4873a772d09bf635c90a52ed68db unchanged; only this report was already modified. User reports isolated VM restarted and DHCP IP now172.20.132.136; old172.18.71.68 must not be used. No agent service or infrastructure operation.

PASS browser identity/reachability: existing8094 session displays 測試員工 A / test001@example.com. List shows exactly2 of2 visible own records:00001 date2026-11-26 Draft0.500h and00002 date2026-11-26 Draft0.250h. Source00002 opens saved, description A02 新建續接, Blocked; one 待續工作 menu entry, Stop/Continue available. No pending unsaved dialog was present on resumption. This is visible evidence, not full DB preservation proof.

PASS cross-day UI eligibility: Today Dialog explicitly says2026-11-27 and offers only blank/new-today destination; neither yesterday's00001 nor00002 is offered. Hours/Result blank. Closed dialogs without Confirm/Save. No business mutation invoked this round. Yesterday's planned00002→existing00001 is superseded because00001 is not today; do not change its historical date to satisfy the test.

Yesterday's new-destination PASS remains valid and is not rerun. No existing-destination action was executed after yesterday's final DB capture in the agent action history. Current DB all-column/row-count comparison after VM restart is pending user-run read-only capture (agent SSH authentication was previously unavailable). Until then, no claim that interruption/restart left all DB data unchanged. After equality is confirmed, create a clearly marked normal2026-11-27 synthetic destination with valid facts, then test00002→that existing-today destination under the existing synthetic-data authorization. No new feature FAIL observed; remaining acceptance gaps retained.

### Cross-day existing destination — 2026-11-27

User-run read-only capture 08:37:24 Asia/Taipei on phase4b-acceptance.internal: site today 2026-11-27, all four table fingerprints equal the 11/26 capture (2 parents, 2 lines, 0 Review Events, 0 Targets). Sole existing relation lr0vgpm9sv → i9e9s9iv41. PASS restart/interruption comparison for the audited tables.

Browser PASS as TEST001: created ordinary Draft RWL-2026-00003 dated 11/27 with A03 marker and one In Progress 0.500h line. The Today dialog of 00002 offered 00003 as the only existing destination. Selected it and saved A04 跨日續接 / 0.250h / Completed. Success dialog linked to the same 00003. Fresh direct navigation showed the original A03 line (0.500h), the A04 line (Completed, 0.250h), and 0.750h total, one visible saved parent for 11/27. Initial automated field filling did not register Hours and required-field validation blocked saving. Native typing registered Hours and normal save completed. Success link target was verified; link-driven navigation was not independently verified in the controlled tab.

DB post-check pending: expect 3 parents, 4 lines, zero Review Events/Targets, full-column hashes unchanged for both historical parents and their two lines, plus exactly one new relation with predecessor lr0vgpm9sv under 00003. Existing-destination DB result remains pending; no overall Phase 4B PASS claimed.

### Existing-destination DB verification pending

The latest supplied capture (2026-11-27T00:37:24.804696+00:00) predates the creation of 00003 and its continuation. It is the before-state, with two parents, two lines and one relation. A read-only SSH connection attempt to the current VM IP 172.20.132.136 failed authentication in BatchMode. No remote query or business write followed. Existing-destination browser PASS is retained; DB verification is BLOCKED until a post-operation capture is available. The same capture can serve as the before-state for the next cancel and required-field no-write checks.

### Existing-destination DB result — 2026-11-27 10:09:04 Asia/Taipei

PASS: user-run P4B_CHECK on phase4b-acceptance.internal confirmed identical full-column SHA256 for 00001, 00002, i9e9s9iv41 and lr0vgpm9sv versus the pre-run snapshot. Exactly 3 parents and 4 lines; Review Event and Work Target remain empty with matching fingerprints. Existing relation unchanged. Exactly one new successor b7j8ci3e5k → lr0vgpm9sv, in 00003, Tracked / Completed / 0.25h. Other new line at5ge0qa23 is the ordinary destination fixture; browser fresh read showed its 0.500h and the 0.750h combined total. No unexpected writes identified in the four audited tables. Existing-destination browser and DB acceptance PASS.

Post-run table fingerprints: Work Log 5f8e121266403797fd72a61c5c13913338d2e0dddd715e1e1406083c11b6c3eb; Line 9dcacba823174f04fdd8fa88c168342e77fdd74b0839faf5ea7d8e1a522caa3e. Detailed snapshot retained in the user transcript.

TEST001 selected Track for only the 00003 A03 In Progress fixture (at5ge0qa23) through the normal Form dialog. A03 then showed Stop and Continue. A04 Completed offered Stop only. Browser eligibility observed; committed DB state after Track and a separate baseline for cancel / required-fields checks are pending. No cancel or missing-field attempt was performed after this setup write.

### Dedicated SSH snapshots and negative inputs — 2026-11-27

PASS: replacement Ed25519 key authenticated with BatchMode and strict host-key verification. An unrelated command with arguments was overridden by the fixed command; TCP forwarding was administratively prohibited. Initial SQL 1064 came from literal backslashes before identifier backticks. Root operator applied the approved eight-byte removal, retained backup and confirmed local snapshot completion. Remote P4B_CHECK then exited 0 at 02:46:58 UTC, returning four table fingerprints and matching the manually reported Track outcome. Historical parent hashes, the other three line hashes, and the two lineage relations matched prior evidence. Only A03 at5ge0qa23 changed to Tracked / In Progress / 0.500h on Draft 00003, with no successor. Track persistence PASS.

Baseline: 3/4/0/0 rows; Work Log 5f8e121266403797fd72a61c5c13913338d2e0dddd715e1e1406083c11b6c3eb; Line b7e2e33866613a4e721bc525d619561bfcd20d5edb375478564f39d6d775e4a6; Review Event and Target 4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945.

Browser PASS: TEST001 opened Today and closed it without confirming; reopened and confirmed with destination, Hours, and Result blank. Browser displayed Missing Values Required listing all three fields, without success. Closed the validation and Today dialogs. Remote post-batch snapshot 02:47:23 UTC exited 0 and matched all four full-table and per-row fingerprints, TEST_SOURCE and RELATIONS exactly. PASS DB no-write for the combined cancel/required-fields batch. No server-side invalid-payload case was executed in this batch.

PASS Stop/Resume persistence: TEST001 stopped only A03. At 02:47:49 UTC the fixed snapshot read Stopped; browser offered Join. After Join, browser offered Continue and snapshot at 02:47:59 UTC read Tracked. Each transition changed only row at5ge0qa23 across the four audited tables. Employee, parent, lineage, date, hours, result and review state remained as before.

### Hyper-V stale-source browser check — 2026-11-27

PASS. TEST001 opened A03 continuation in two browser tabs before saving. The first request created 00004 with single Tracked successor nugmireuud of at5ge0qa23, 0.250h / In Progress. A fixed SSH snapshot taken after that expected write was used as the rejection baseline. Submitting the second, stale dialog showed the server-derived message 資料已變更，請重新載入／再試一次 and the inline conflict notice. No success dialog. Description, Hours and Result remained in the dialog; destination selection reset. No manual retry. Snapshot after rejection matched all four table and row fingerprints, source and relations exactly. Thus one successor and no additional persisted write in the audited tables. Raw HTTP status was not captured.

### Hyper-V stale-destination browser check — 2026-11-27

PASS. TEST001 held the Today dialog from active 00004 (nugmireuud), selecting existing Draft 00003. In a second tab, normally saved a synthetic title update on destination 00003. Took the rejection baseline after that expected edit at 02:53:31 UTC. Submitting the held dialog displayed 資料已變更，請重新載入／再試一次 and an inline conflict notice. Description, 0.250h and Blocked stayed in the dialog; destination selection reset. No success alert. Post-rejection snapshot matched all four table and row fingerprints, TEST_SOURCE and RELATIONS; no successor or placeholder from the rejected request. Raw HTTP status was not captured.

### Hyper-V supervisor approval and Approved-destination baseline — 2026-11-27

TEST003 authenticated in the in-app browser. Direct form access to TEST001's 00003 returned Not permitted (read), while the Direct Reports viewer returned two active direct reports and showed TEST001's pending 00003 and draft 00004. Expanded the 00003 card and used Approve → Yes. Viewer displayed 已核准 for 00003. The fixed SSH pre/post captures (03:27:21 and 03:27:38 UTC) show Pending Review → Approved, only parent 00003 changed, Review Events 1 → 2 (added djhi854hld), and all 5 Work Log Lines and the empty Target table unchanged. PASS supervisor approval for this synthetic direct report, not full cross-user authorization coverage.

The 03:27:38 UTC snapshot is the pre-rejection baseline (4/5/2/0). Table SHA256: Work Log 8a59f8ffc5438539f00cb7bdc14e874604df28b8d1d01bf6f6401622f87b6ccd; Line 0bcf5cff7225694c39a7a6e570c5b849397e61ec565eb1cd821dc6c02b5568d2; Review Event 7dde9e116f51fa9882ad7c834e00370025ee74f6dcccca2cf5e294eea994788a; Target 4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945. The user reports that TEST001's stale dialog is held in external Chrome; the browser inventory exposed only the in-app browser and MCP Apps. No stale submit was performed. Approved Destination rejection pending the original TEST001 dialog submit and DB comparison. Approved Source, direct negative requests and TEST002 isolation pending. Management BLOCKED.

### Approved destination stale dialog lost — 2026-11-27

User observed the approved 00003 read-only form in external Chrome with 0.750h and both original lines intact; user explicitly did not submit the old continuation dialog. Fixed SSH capture 06:52:15 UTC matched the 03:27:38 UTC approved baseline exactly across all four table/row hashes, source details and lineage. PASS preservation between those checkpoints; Approved Destination rejection NOT TESTED in Hyper-V. In-app former TEST001 form displayed User Changed after TEST003 login, so it is not an active employee session. Existing approval retained. Approved Source and owner regressions need an authenticated TEST001 browser session.

### Hyper-V Approved Source — 2026-11-27

PASS. User performed TEST001 send-for-review and TEST003 approval for synthetic 00004, then as TEST001 submitted Today from the Approved source. User browser screenshot shows Approved 00004 and the 已儲存今日工作 success dialog. Fixed SSH captures at 07:05:14 and 07:06:24 UTC show only new parent 00005 and child dbdg3vtrc8, Tracked / Completed / 0.250h, continued_from nugmireuud in 00004. All four pre-existing parents, five pre-existing lines and four Review Event rows retain identical full-column SHA256; Target remains empty. No additional write in the audited tables. This is Approved Source success evidence; Approved Destination rejection remains NOT TESTED on Hyper-V.

### Hyper-V Phase 4B follow-up baseline — 2026-11-27

Fixed SSH capture 07:45:39 UTC completed. Counts 5/6/4/0; all four full-table SHA256s match the post-Approved-Source capture (4342c24719f8f524f6bc44960e5ba9d5b2d43d7d93f15a0610cc5d26f195412b, a568213624ee183efbc68c58df6835aeb27808f54100e72a163cf8f01302f810, 55931ea63403495845f5013c325a3495a5233f2bc9fb3de881842f8874a3c310, 4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945). Local Continuation UI harness exited 0; this is local regression evidence only. Server source review confirmed checks for destination approval and required/numeric Hours and allowed Result; no authenticated HTTP negative case executed. Approved Destination and direct invalid requests remain NOT TESTED on Hyper-V. Current in-app browser displayed TEST001; TEST002 targeted browser isolation needs account switch. Existing scoped TEST003 supervisor evidence retained; complete account-switch coverage pending. Management BLOCKED.

### TEST002 cross-employee browser read isolation — 2026-11-27

PASS for the form read path. After user login handoff, the in-app browser displayed 測試員工 B and test002@example.com. Directly opening TEST001 synthetic 00005 returned Not permitted, explicitly requiring read permission. The fixed SSH snapshot matched the 07:45:39 UTC baseline in all four table and per-row fingerprints, source state and relations. This proves no audited write in the read check. Cross-employee mutation/API rejection and full role-switch coverage remain NOT TESTED; Management remains BLOCKED.

### TEST002 self-scope UI and snapshot comparison — 2026-11-27

PASS scoped browser checks with test002@example.com retained: Work Log List reported no records, 我的待續工作 reported 目前沒有待續工作, and Analysis Self for 2026-11-01 to 2026-11-27 / All identified TEST002 and returned zero hours and zero lines. No TEST001 content appeared in the three observed views. Prior direct form read denial was not rerun. Fixed SSH before/after snapshots matched in all four table and per-row hashes, TEST_SOURCE and RELATIONS. Authenticated direct API read and Track/Stop/Resume/Continue denial BLOCKED: available browser controls expose UI, the authorized SSH command exposes only snapshots, and no separate authenticated API test session is available. No request sent and no runtime permission result inferred from static code. Keep TEST002 signed in. TEST001 Approved Destination and invalid-input API tests remain pending.

### Hyper-V server-dispatch method assessment

The 11/09 A13–A14 and 11/11 B30–B32/D40 evidence used Frappe execute_cmd with synthetic-user request context on the earlier isolated site. Candidate 65cf696 retains the dispatch test pattern. Reusable in principle via a separately authorized one-time operator-run bench Python process on phase4b-acceptance.internal. Current p4b-audit forced command is snapshot-only and cannot run it. No live test executed in this assessment.

Proposed reviewed batch: verify site, runtime candidate and actual TEST001/TEST002 identities/roles; capture external committed baseline; establish ephemeral synthetic fixtures only through TEST001 normal application actions; verify positive controls and distinct operation prerequisites; switch effective identity to TEST002 for foreign eligibility and mutations and require PermissionError rather than validation/stale/argument errors. For Approved destination use a fresh eligible TEST001 source plus an actual same-day Approved TEST001 destination and its current modified token; require explicit freeze rejection. For missing Hours and missing Result use separate otherwise valid TEST001 cases. Compare full-column name-ordered four-table SHA256 and row hashes, plus lineage, inside the transaction immediately before/after every rejection. Stop on unexpected success or change; roll back fixtures even on error, then use independent SSH capture to verify committed state equals initial baseline. Treat nontransactional hooks/side effects as a pre-execution review gate. Server dispatch covers application authorization and mutation rules, not authenticated HTTP, browser session/CSRF, wire transport or HTTP status. Hyper-V direct dispatch/HTTP remain untested; Management remains BLOCKED.

### Hyper-V server-dispatch batch result — 2026-11-27

Operator returned CASE_PASS "missing_result" and P4B_DISPATCH_BATCH_COMPLETE from the reviewed fail-fast batch. The completion marker follows all eight required cases and their owner controls, rejection checks and per-case rollback comparisons. PASS server-dispatch: TEST002 foreign eligibility, Track, Stop, Resume and Continue; TEST001 Approved destination with current modified token; missing Hours and missing Result. Individual RESPONSE lines and detailed fingerprints were not pasted into chat; case results follow from the reviewed script control flow and reported completion marker.

Independent fixed SSH snapshot at 08:11:19 UTC exited 0 and matched the retained pre-batch committed baseline (5/6/4/0) in all four table and row SHA256 fingerprints, TEST_SOURCE and RELATIONS. PASS committed-state restoration in the audited scope. Authenticated HTTP transport and Hyper-V Approved Destination browser rejection remain NOT TESTED. Existing TEST002 browser scope evidence preserved; Management BLOCKED.

### Hyper-V H10 Review return-cycle setup — 2026-11-27

TEST002 created synthetic B01 (00006) with 0.500h In Progress and submitted through normal Form. Browser showed Pending Review. Fixed SSH capture 08:14:56 UTC confirmed 6/7/5/0 and all prior rows unchanged, with one new parent, one new line and one Review Event luf0r25rob. PASS submit/setup; return/edit/resubmit/approve/lock pending authenticated TEST003 and TEST002 turns. This TEST002 setup does not count as the requested TEST001→TEST003→TEST001 switch sequence. Readiness gaps from H08–H10 and responsive remain open.

### Hyper-V H10 supervisor return — 2026-11-27

TEST002 → TEST003 login observed in the same browser tab; former TEST002 profile route displayed Not permitted under TEST003. Supervisor Direct Reports viewer showed both reports and pending 00006. Opened its Return for Correction dialog. Initial automated fill did not register the reason, and browser required-field validation intervened. Sequential keyboard input of the synthetic reason then allowed submit. Viewer displayed 退回 for 00006. Fixed SSH comparison against post-submit baseline confirmed counts 6/7/6/0, only parent 00006 changed and one Review Event was added; all work lines and other audited rows unchanged. PASS supervisor return. TEST002 edit/resubmit still needs account handoff. This was not the separate TEST001→TEST003→TEST001 sequence.

### Hyper-V H10 returned edit and resubmission — 2026-11-27

TEST002 account verified. 00006 showed Returned and the supervisor reason. Changed only the synthetic row description to P4B-HV B01 corrected entry. Normal Save plus full reload preserved Returned, corrected text and 0.500h. Independent SSH comparison changed only parent 00006 and line lsl7efi1r7; prior Review Events and Targets unchanged. PASS edit/save/reload without implicit resubmission. Explicit Send for Review → Yes displayed Pending Review and retained corrected text. SSH comparison changed parent 00006, added one Review Event and left all lines unchanged. PASS resubmit. Repolling an exact text locator timed out on two visible matches; a DOM snapshot verified content afterward. Final approval/lock of this fixture pending TEST003 and owner verification.

### Hyper-V H10 resubmitted work log approval — 2026-11-27

PASS. Confirmed TEST003 authenticated in the same in-app tab. Direct Reports listed TEST002's pending 00006. Approved via the card and verified 已核准 and 0.500h afterward. Fixed SSH comparison with resubmit baseline shows only parent 00006 changed and exactly one new Review Event; all seven Line rows and the Target table unchanged. Counts 6/7/8/0. TEST002 owner read-only check on this fixture is still pending. The requested TEST001→TEST003→TEST001 sequence is still pending.

### Hyper-V H10 owner lock and populated Calendar — 2026-11-27

PASS TEST002 owner read-only after approval of 00006: freshly opened form displayed Approved and explicit read-only notice, no Save/Add row, corrected description and 0.500 h. This closes the 00006 browser Review cycle. PASS populated Calendar for TEST002: November 27 displayed only own 00006, blank November 28 click produced no edit/new form, event click opened the correct Approved 00006 form. Calendar drag/resize not exercised in this segment. Independent SSH comparison after owner and Calendar checks matched the approved06 baseline in all four table/row hashes, TEST_SOURCE and RELATIONS; no audited write. Remaining H08/H09 and other H10/responsive checks pending.

### Hyper-V H10 Analysis and CSV parity — 2026-11-27

TEST002 Self work-time distribution 11/01–11/27 All and Approved each returned 0.500h / one line; Draft returned zero. Selecting 11/26 in the active date picker with Approved returned zero. Direct automated date text fill had not changed the report criterion, so only the confirmed date-picker change counts. Detail preview 11/01–11/27 All showed one parent/one line/0.500h, row 00006/1. Downloaded and parsed CSV: one row, 28 fields, TEST002, 00006, line lsl7efi1r7, 11/27, Approved, corrected entry and 0.5h, matching preview and summary. PASS for this Self case and CSV; XLSX parity and historical nonblank Target export not covered by this fixture. Fixed SSH snapshot matched approved06 baseline for all four tables, row hashes, TEST_SOURCE and RELATIONS. TEST002 retained for further batch A work.

### Hyper-V batch A XLSX, Calendar gestures, optional time and dormant evidence — 2026-11-27

- PASS XLSX/CSV parity for TEST002 Self, 11/01–11/27 All. Downloaded and parsed worksheet XML: one data row, 28 fields. Compared with previously parsed CSV and recorded preview: same 00006 / lsl7efi1r7, TEST002, date, corrected description, Approved, and 0.5h; decimal zero formatting differs only in representation. No historical nonblank Target fixture covered.
- PASS Calendar gesture scope: physically simulated pointer drag of 00006 from 11/27 toward 11/28; it stayed on 11/27. Event presented no resize handle, so a resize gesture was unavailable. Independent fixed SSH snapshot before starting B02 matched all four prior table/row hashes, source and lineage.
- PASS optional time and ordinary save/reload: TEST002 created B02 / 00007 using independent time picker values 09:15:00 and 10:00:00; Hours auto-computed to 0.750 and all three persisted after reload. SSH comparison added only parent 00007 and line c9vbmn42ud (counts 7/8/8/0), with all earlier hashes unchanged.
- Material partial: unsaved B02 row picker opened and the suggested sho search returned no candidate. Later existing-form control attempts did not expose an input for a second query. Positive selection/link/snapshot/unlink/clear and persistence BLOCKED on a confirmed visible fixture and usable picker path; no conclusion that the Item table is empty.
- H08 dormant partial: hydrated TEST002 ordinary B02 form showed Material controls and no Work Target action or field; initial new-form snapshot did expose the generic 跨日目標 label before the hydrated UI replaced it. CSV and XLSX both retained work_target column with empty value, and tracked Target table stayed empty. These are limited UI/export-shape/no-side-effect checks; do not infer nonblank history compatibility, physical schema metadata or server-side write rejection. Commit A historical evidence retained in PROJECT_STATUS (native Work Log import/export and dormant permissions; Target DocType round-trip existing limitation). Hyper-V historical fixture compatibility and direct dormant write rejection remain NOT TESTED.

### Hyper-V reboot resumption — 2026-11-30

8094 login HTTP 200; prior DHCP address timed out. Current tunnel peer 172.17.145.224 matched the previously trusted VM host key under strict verification. Fixed SSH snapshot completed at 00:23:52 UTC on phase4b-acceptance.internal, site date 2026-11-30. Counts match last known 7/8/8/0. New baseline follows; the prior B02 post-save report lacks all table digests for a full pre/post-reboot comparison.
- RPM Daily Work Log: 7, SHA256 `08d225f642ef866d100741ef0bdffea73cd220b4c7d82538b321bc443409a326`
- RPM Work Log Line: 8, SHA256 `6f6497fe45bb9d4afb1ad050766f465a3d6a8ad54307176996d7a6d31805617c`
- RPM Work Log Review Event: 8, SHA256 `190d05c995e8215302289cfa76488e1dc0c948ac7507711c4c42a6f4f7e9e226`
- RPM Work Target: 0, SHA256 `4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945`

Local HEAD remains 65cf69673d3a4873a772d09bf635c90a52ed68db; only report dirty at resumption. Browser still TEST002. Start batch B with manual TEST001 sign-in; no switch-sequence PASS yet.

### Hyper-V H09 switch sequence, first TEST001 — 2026-11-30

Verified test001@example.com in the same in-app tab after manual sign-in. Personal list showed exactly five own logs 00001–00005, excluding TEST002 00006/00007. List menu exposed personal Calendar, continuation and Analysis. Own Draft 00005 identified TEST001; its Completed A08 line offered Stop only in the continuation dialog, no Continue. No mutation invoked. This is the initial TEST001 browser baseline for the requested TEST001 → TEST003 → TEST001 sequence; remaining stages pending manual login.

### Hyper-V H09 switch sequence, TEST003 — 2026-11-30

Same in-app tab verified test003@example.com after user switch. Personal Work Log List was empty. Direct reopen of previous TEST001 draft 00005 returned Not permitted (read); the owner's prior continuation action was not available there. Direct Reports menu/viewer was available, and 2026-11-27 query showed exactly two direct reports and five records (TEST001 00003–00005; TEST002 00006–00007). This completes the middle stage only. No business mutation. Return to TEST001 and final SSH comparison pending.

### Hyper-V H09 same-tab role switch — PASS, 2026-11-30

Completed TEST001 → TEST003 → TEST001 in the same in-app tab. Back as TEST001, old Direct Reports page showed Not permitted without prior team results. Personal list restored only 00001–00005 and personal menu. Own 00005 Completed action dialog again showed Stop only, no Continue. No stale supervisor data or action observed at checked entry points. Independent p4b-audit post-switch snapshot matched the 00:23:52 UTC baseline across all four table and per-row SHA256s, TEST_SOURCE and RELATIONS, 7/8/8/0. H09 PASS for this sequence, no business write.

### Hyper-V batch C responsive simulation — 2026-11-30

TEST001 created and tracked synthetic 00008 / a3pi0efqos (In Progress, 0.250h) through ordinary UI. At 393/360/320 × 852 CSS px, populated My Continuations displayed C01 with measured clientWidth = scrollWidth = viewport width. Today dialog opened at each width, Confirm was horizontally inside viewport, blank confirmation listed destination/Hours/Result as required, and closing returned to the actionable source. Fixed SSH snapshot after all three negative/cancel checks matched the post-Track baseline across all four table/row hashes, source and lineage.

At 320 px, opened Today from My Continuations, selected new destination, entered C02 / 0.250h / Completed, and received success link to 00009. SSH confirmed only one new parent and child anoc2leqh3 pointing to a3pi0efqos; all existing row hashes unchanged from post-Track, totals 9/10/8/0. Restored default viewport. PASS scoped simulated list/dialog/required error/cancel at all three sizes and new-destination save at 320. Existing-destination save at narrow widths, successful save at 393/360, fresh toolbar refresh at every width, conflict alert at narrow widths and physical touch were not exercised here. Physical device remains NOT TESTED.

### Phase 4B final follow-up — 2026-11-30

TEST001 opened Item Picker for selected row 1 of draft 00005. Empty keyword returned No matching items. Candidate items.search_items matches literal substring of Item name/code or item_name, filters disabled=0 and has_variants=0, ordered with 20-row limit; empty keyword has no substring restriction. No eligible picker result confirmed. Material positive association BLOCKED pending one approved non-stock enabled synthetic Item without variants, using existing Item Group/UOM on the acceptance site. No Item created.

Fresh reload at 393/360/320 × 852 CSS px each showed exactly one continuation overflow entry on 00005 and opened a dialog with the one eligible Stop action, no mutation. Default viewport restored. H06 reload/overflow gap PASS for this fixture. Narrow existing-destination save, successful save at 393/360 and narrow stale conflict remain pending.

H08: candidate boot hook is a reversible exposure policy and explicitly does not change data or permissions. Historical Commit A evidence covers selected Work Log import/export preservation and known Target-native export limitations; current Hyper-V evidence is limited to ordinary UI, empty export field and empty Target table. Physical/runtime metadata and nonblank historical fixture checks blocked by the fixed snapshot command scope and lack of history. Direct denial has not been tested on Hyper-V; a universal Target write prohibition is not the dormant contract (existing authorized historical name editing was observed). Keep the 00105→00107 original pre-snapshot limitation permanently open as historical NOT TESTED. Approved Destination browser race still needs active synthetic source, eligible same-day destination and concurrent independent TEST001/TEST003 browser sessions. Representative authenticated HTTP evidence pending an approved supported request/observation path; server-dispatch evidence retained without rerun. H11/H12 untouched.

### Authorized Material fixture creation prerequisite — 2026-11-30

Fixed SSH pre-create snapshot on phase4b-acceptance.internal captured with counts 9/10/8/0. TEST001 opened Item master list via normal Desk route; Frappe returned Not permitted (role has no DocType access). No Item or Work Log write invoked. Fixture creation BLOCKED pending an existing Item-create-authorized session on the isolated site; retain TEST001 for the picker. Approved fixture scope: P4B-HV-MATERIAL-01, existing Item Group and UOM, enabled, non-stock, no variants; no inventory transactions. Capture before/after Work Log and picker assertions once created.

### Hyper-V H10 Material positive path — 2026-11-30

Operator created approved synthetic Item P4B-HV-MATERIAL-01 (Products / Nos, non-stock, non-fixed-asset, no variants as reported), retained. Fixed SSH before/after Item creation matched all four audited table/row hashes and relations; fixed snapshot does not include Item master or stock ledger. TEST001 exact-code Item Picker returned P4B-HV-MATERIAL-01 | Phase 4B Test Material, corroborating enabled/non-variant-parent eligibility. Selected row 1 of Draft 00005, saved and reloaded. Selector and display retained Item, form Activity recorded linked code and name snapshot, total 0.250h unchanged. Then used Clear content and material link, restored original A08 text, saved and reloaded. Selector returned to unlinked, Activity recorded code removal and name snapshot null; Completed and 0.250h preserved. Each independent SSH comparison showed only 00005 and dbdg3vtrc8 changed, counts 9/10/8/0, no Review Event or Target change. PASS scoped Material association / persistence / unlink. New hashes reflect two expected saves; previous Approved Source evidence remains valid at its original checkpoints.

### H08 dormant and authenticated HTTP follow-up — 2026-11-30

TEST001 direct RPM Work Target list rendered empty and still exposed Add. Clicking Add opened an unsaved form showing dormant notice and a visible Save button. No save or Target creation attempted. This confirms direct list/new-form exposure, not write permission or rejection. Ordinary Work Log entry remains hidden per prior browser evidence. Candidate targets.py defines target_name Data and optional Line work_target Link; Hyper-V physical schema/options remain unverified by the fixed audit command. Prior Commit A nonblank Work Log import/export evidence retained; current Hyper-V has zero Targets and no nonblank fixture, so runtime historical compatibility and role-specific persistence remain open. No fixture created or dormant flag/permissions changed.

Representative authenticated HTTP GET PASS (read scope only): TEST001 browser navigated directly to installed continuation get_today_destination_options endpoint on 8094; Frappe JSON showed site date 2026-11-30, expected own Draft 00008/00009 with modified tokens and can_create=true. No raw status code captured; mutation POST/CSRF and Approved Destination browser rejection remain pending. Fixed SSH snapshot after both checks matched materialUnlinked 9/10/8/0 full table/row fingerprints, source and lineage. Returned browser to TEST001 Work Log.

### Approved Destination browser race setup — 2026-11-30

TEST001 created and tracked synthetic 00010 (0.250h, In Progress), submitted same-day synthetic 00008 to Pending Review, and held Today dialog from 00010 with 00008 selected, 0.250h and Blocked. No continuation submitted. Await independent TEST003 browser session to approve exactly 00008; preserve TEST001 tab and do not reload. Snapshot taken before supervisor handoff.

### Approved Destination browser rejection — 2026-11-30

PASS on 8094, phase4b-acceptance.internal, candidate 65cf696. TEST003 approved 00008 in an independent browser session. Fixed SSH comparison against the pre-approval snapshot showed only the expected parent 00008 change and new Review Event fsaon6emr5, with work lines and Targets unchanged. TEST001 submitted the retained Today dialog once from 00010, using the pre-approval selection for 00008, 0.250h and Blocked. Frappe returned "This work log is locked". The UI displayed a failed-save notice recommending reload, removed 00008 from eligible destinations, retained the entered hours and result, and showed no success message. Browser console included a server traceback for continue_today. This is representative authenticated application POST rejection through the normal browser flow. Raw HTTP status and explicit missing or invalid CSRF rejection were not verified.

Independent SSH snapshots immediately before and after the rejected POST matched all four audited table and row fingerprints (10 parents, 11 lines, 10 Review Events, 0 Targets), source and lineage output. No successor, placeholder, hours change or additional Review Event was persisted.

### Final narrow browser checks and release review — 2026-11-30

- 393 × 852 simulated, TEST001: continued tracked source 2pu7485or3 from 00010 to existing 00009 with 0.250h / In Progress. Browser success linked to 00009. Independent SSH showed one new successor 1derpeceto; counts 10/12/10/0.
- 360 × 852 simulated, TEST001: opened two Today dialogs on 1derpeceto. Saved the second to existing 00010 with 0.125h / Completed. Browser success linked to 00010. SSH showed one new successor 21lv4k2840 and counts 10/13/10/0. Initial browser automation fill did not persist the hours field; the form showed its required-field alert. Keyboard entry committed the value and permitted the successful submission.
- 360 × 852 simulated, first retained dialog: submitted once with valid facts after the second dialog had succeeded. UI and server message said data changed and advised reload/retry. No success, destination cleared, entered hours and result retained. Independent SSH snapshots matched all table and row hashes, source and lineage immediately before and after the rejected attempt. Default viewport restored.
- Successful-save integrity scope: each save changed only its destination parent and existing destination child (anoc2leqh3 at 393; 2pu7485or3 at 360), and added one child. Source parents and source lines were unchanged across their respective operations. The existing destination children retained the same observed lineage, hours and result; their full-column hashes changed. The fixed audit output does not identify which other columns changed. Parent save can update existing child metadata, but the exact field-level delta remains unverified. No additional parent, Review Event or Target was written. Keep this evidence limit open; do not infer full destination-child equality.

### Final H01–H12 matrix

| ID | Status | Evidence and remaining limit |
|---|---|---|
| H01 | PASS | Isolated site, versions, six candidate runtime file hashes, synthetic identities and reporting relationships verified. No claim of complete runtime/asset parity. |
| H02 | PASS | Owner Track/Stop/Resume, new and existing destination, required fields and cancel; browser and persisted-state evidence. |
| H03 | PASS | Stale source and destination plus Approved destination rejection; browser feedback and no-write snapshots. |
| H04 | PASS / BLOCKED | Employee isolation, supervisor flow and Approved scope supported by UI and applicable server dispatch. Management BLOCKED: no suitable synthetic identity; Administrator is not equivalent. |
| H05 | PASS / NOT TESTED | New isolated source history verified with full-column hashes. Original pre-operation fingerprint for 00105→00107 permanently unavailable. |
| H06 | PASS | Simulated list, dialog, required fields, cancel and toolbar reload at 393/360/320; existing-destination saves at 393/360, new-destination save at 320, conflict at 360. Destination-child hash limit above; no full Cartesian coverage. |
| H07 | NOT TESTED | Physical mobile and touch. |
| H08 | PASS / BLOCKED / NOT TESTED | Ordinary dormant UI and export shape observed. Runtime metadata and configured role permissions require existing admin session. Current Hyper-V nonblank history and role-specific persistence NOT TESTED; historical Commit A evidence remains separate. |
| H09 | PASS | Same-tab TEST001→TEST003→TEST001, with stable DB snapshots. |
| H10 | PASS | Scoped Work Log save/reload, full Review cycle/freeze, Material, optional time, Calendar and Analysis/CSV/XLSX regression. Calendar had no resize handle. |
| H11 | NOT TESTED | Production-equivalent backup/restore and nonblank legacy data compatibility are release gates. |
| H12 | NOT TESTED | Target identification, compatibility, upgrade/rollback rehearsal and authorized production update remain release gates. |

Authenticated HTTP GET and representative normal POST rejection PASS. Raw HTTP status and explicit missing or invalid CSRF token rejection NOT TESTED. Read-only candidate diff from 6c34176 to 65cf696 shows no CSRF policy, validation implementation or request/auth hook change for Continuation; the form uses standard Frappe calls. This gap alone is not evidence of a candidate-specific release blocker. During authorized H12 rehearsal verify the production-equivalent proxy and Frappe CSRF configuration preserve the standard protection; a configuration change or a negative-test failure requires review before rollout.

Recommendation: candidate is suitable for release rehearsal; formal Update remains BLOCKED. First rollout should be limited to the verified ordinary Employee and direct-supervisor workflows on desktop and simulated narrow UI. Management and physical-device coverage require a named release-owner decision or added evidence; do not waive gates implicitly. Keep Work Target dormant. Resolve its runtime metadata and role permission check using the existing acceptance admin account in read-only mode. Verify legacy nonblank links and exports in the authorized production-equivalent restore, including the existing destination-child persistence limits where relevant.

H11 then H12: identify target site/image/version and data inventory; create same-batch database, site files/config and encryption key backups with hashes and a protected off-host copy; actually restore to isolation and verify login, Work Logs/lines, Review Events, real attachments and nonblank historical Target links; rehearse candidate upgrade on the restore with managed deployment steps and verify runtime hashes, schema/unique constraint, role scope, read-only Approved behavior, continuation and rollback. After release-owner decisions and separate production authorization, obtain a fresh verified backup in the change window, apply the rehearsed sequence, smoke-test and observe. Stop on unexpected permissions, data drift or migration failure and use the rehearsed recovery path.

### Final closeout checks — 2026-11-30

- Destination child field delta remains BLOCKED. The 393 px case changed the hash of anoc2leqh3 under 00009; the 360 px case changed the hash of 2pu7485or3 under 00010. The historical audit emits full-row hashes and selected lineage/result/hour fields, not the full before images. A fresh SSH read completed on phase4b-acceptance.internal. A current full-row read would still lack the historical before values, and candidate continue_today calling append followed by doc.save does not establish which columns changed. No historical metadata-only conclusion is established.
- Minimal proposed reproduction on this isolated candidate: use one new synthetic tracked source and one new same-day Draft destination with one saved existing child. Have the acceptance operator collect a read-only, complete column/value snapshot of that exact child, source and both parents immediately before one normal Continue to the existing destination and again immediately afterward. Diff columns without dropping system fields; also verify the unique new child, expected totals and unchanged source/Review Event/Target state. One viewport suffices for this field-delta check because the two completed flows enter the same server save path. If the diff is limited to verified Frappe-maintained metadata, record the exact fields and mechanism. Any unexpected business-field change blocks release. This prospective check does not replace the historical before images. No reproduction performed in this round.
- Work Target runtime field and permission review remains BLOCKED pending existing acceptance administrator sign-in. The prior source-defined target_name and work_target link are comparison points for actual DocType metadata and configured Role Permission Manager rows, not runtime evidence. No Target insert, link edit, permission change or feature enablement performed.
- Closeout recommendation: maintain 65cf696 as the release candidate, withhold formal Update pending these checks and H11–H12. Limit initial rollout to verified ordinary Employee and Direct Manager workflows; keep Work Target dormant. Release owner must explicitly decide the limitations for Management and physical mobile. Historical preimage absence remains documented. A documentation-only checkpoint after review should include only this report, with suggested subject docs(worklog): record phase4b acceptance and release gates, leaving the release candidate pinned to 65cf696.

### H08 acceptance administrator read-only verification — 2026-11-30

PASS for configured metadata and role rules on 8094. Phase4B Administrator opened the live RPM Work Target DocType. Fields observed: target_name (required Data), employee (Link to Employee), status (required Select: Open, Completed, Closed, Archived), is_archived (Check), manufacturing_order_no (Data), start_date and due_date (Date), description (Small Text), work_summary_section (Section Break) and work_summary (HTML). RPM Work Log Line Fields showed work_target as an optional Link to RPM Work Target.

Role Permissions Manager filtered on RPM Work Target showed two level-0 rules. RPM Work Log Pilot had Select, Read, Write, Create, Delete, Print, Email and Report. RPM Work Log Manager Pilot had Select, Read, Print, Email and Report. Neither rule marked Only if Creator or Import/Export/Share/Mask. These are configured role rules, not an effective per-user or per-record authorization test; app guards, overlapping roles and record scope still apply. No save, permissions edit, Target insert or Work Log link change was performed. Hyper-V nonblank historical data and actual role-specific persistence remain NOT TESTED; H11 retains the legacy-link restore gate. This closes the H08 administrator login prerequisite only. The destination-child field-delta investigation remains open.

### Final destination child field-delta check — 2026-11-30

PASS for the D02 single-repeat case on phase4b-acceptance.internal, candidate 65cf696. TEST001 continued es93jj02sv (00010) once into existing Draft 00009. Full SQL snapshots at 07:04:21.488614 and 07:37:04.193636 UTC showed:

| Record | Changed field | Before | After |
|---|---|---|---|
| Existing child anoc2leqh3 | modified | 2026-11-30 13:45:02.251510 | 2026-11-30 15:04:44.881785 |
| Existing child 1derpeceto | modified | 2026-11-30 13:45:02.251510 | 2026-11-30 15:04:44.881785 |
| Destination 00009 | modified | 2026-11-30 13:45:02.251510 | 2026-11-30 15:04:44.881785 |
| Destination 00009 | total_hours | 0.500 | 0.750 |

All other columns on those three existing rows matched, including modified_by. All source line columns matched. Independent four-table SSH snapshots showed counts 10/14/10/0 to 10/15/10/0, with only the listed existing rows changed and one new child, g40ukjhvms (0.250h, Completed, continued_from es93jj02sv). Source parent, Review Events and Targets were unchanged. Candidate continuation_api.py appends the child and calls doc.save() for an existing destination. Frappe v16.33.0 Document.set_user_and_timestamp propagates modified and modified_by to child rows on save, consistent with the identical destination timestamps and unchanged actor. The controlled replay resolves the field-delta release concern within this save path. It does not reconstruct historical before images for the earlier viewport runs.

Phase 4B closeout recommendation: PASS WITH LIMITATIONS for the isolated candidate, not production authorization. H08 metadata/role configuration is verified; effective per-user writes and nonblank Hyper-V legacy links remain NOT TESTED. Keep initial release to ordinary Employee and Direct Manager workflows, Work Target dormant. Release owner must explicitly review Management BLOCKED, physical mobile and negative CSRF NOT TESTED, and historical preimage limits. H11 and H12 remain pending release gates. Independently commit this report after approval with subject docs(worklog): record phase4b acceptance and release gates. Keep application candidate pinned to 65cf696.

### B／8095 synthetic upgrade and recovery rehearsal — 2026-12-03

PASS for synthetic data only. A cold copy of the source volumes from 645d81250796 was migrated to 65cf696 in the isolated rpm-h11-synth-upgrade project. The work log RWL-2026-00001, line brj5fooqa9, and private attachment SHA-256 matched the source baseline. Frappe server dispatch as the synthetic employee created RWL-2026-00002 and successor hcgn9hnln6 (0.375 h, Blocked), linked to brj5fooqa9. The original B／8095 containers resumed on 645d81250796 and their original volumes. The source probe matched before and after, including the attachment hash and absence of the Continuation column. The candidate copy was stopped and retained.

B retains the source volumes, candidate copy, backup batch 20261203_135719 in /home/paskadmin/h11-synthetic-645d81250796-oroPFaA8, and rehearsal evidence in /home/paskadmin/h11-upgrade-rehearsal-CNrpKaO0. B／8094 and C were outside this rehearsal.

Formal H11／H12 acceptance remains pending. This rehearsal used a cold volume copy and server dispatch. The next gates are the decision on protection of production data at rest on B, authorization and collection of a consistent production backup, and an independent restore with production data and history verification before the formal upgrade rehearsal.

### B／8095 encrypted storage and cold-boot checkpoint — 2026-12-04

PASS for the isolated source-version environment with synthetic data. B／8095 uses a dedicated LUKS2 volume mounted at /srv/h11-secure from /dev/mapper/h11-data (ext4). The Dec 3 unmounted test rejected MariaDB startup. On Dec 4 the operator reported that B／8094 automatically started its nine containers, B／8095 stayed stopped before manual unlock, and no swap was active before unlock. The original /swap.img systemd unit had been masked.

After manual unlock and mount, the only active swap was /srv/h11-secure/swapfile (4 GiB, 0 B used at verification). All six B／8095 containers ran, with MariaDB and backend healthy and workers and scheduler stopped. A received {"message":"pong"} through the 8095 SSH tunnel.

Read-only checks returned RWL-2026-00001 / brj5fooqa9 at 0.250 hours and In Progress. The private attachment h11-synthetic-rehearsal07a51b.txt matched SHA-256 50348dd17501f8f32f58236ad5be22ebec2652752350db3bee3883313882d2d6. B／8095 remains on source 645d81250796; candidate 65cf696 and existing rehearsal evidence are retained.

Formal H11／H12 remain pending. No production data was imported and C was outside this verification. A consistent production backup and an independent isolated restore remain separate authorized steps.
