# Continuation Phase 4 — isolated browser acceptance

Report: 2026-11-06 (Asia/Taipei). Browser operations and persisted timestamps below: 2026-11-04.

**Overall: BLOCKED. No implementation fixes, staging or commit performed.**

## Environment

- Branch `codex/worklog-continuation`; checkpoint `dab042ef360adf042b31440031c3441bb6fab006`. Initial working tree/index clean.
- Isolated WSL Ubuntu-24.04 Docker project `rpm-scope-settings-fresh-20261002`, frontend `127.0.0.1:8093`, site `analysis-fresh.internal`; dedicated sites/logs volumes and database container. Frappe 16.33.0.
- Existing trial environment is a **different Windows Docker engine**, project `rpm-work-target-phase1`, frontend `127.0.0.1:8086`. No installation, migration, fixture, business write or browser action was performed against 8086. Whole-site before/after fingerprint of 8086 was not taken; no claim of independently detecting unrelated users' changes.
- Isolated database backup: `sites/analysis-fresh.internal/private/backups/20261104_133613-analysis-fresh_internal-database.sql.gz`.
- Checkpoint app archive installed only into isolated backend/frontend; `bench --site analysis-fresh.internal migrate` completed; backend restarted. Installed hook includes continuation asset; backend/frontend/source continuation.js SHA256 all `468074e754ecdd79e01dec63eb2afb1804211c4282fee4206ae71f241c9a8c7e`.
- This API-test site lacked initial Desk setup-complete flags. Saved prior values in `/tmp/phase4-setup-flags-before.json`, then set isolated Frappe/ERPNext Installed Application and System Settings completion flags to permit Desk access. This is test-environment preparation, not evidence of a production installation/setup wizard acceptance. Missing Gender master was added for synthetic Employee fixtures after the initial fixture attempt failed link validation.
- Browser: Codex in-app Chromium, observed Windows Chrome/156 user agent, approximately 947×631 desktop viewport. No mobile emulation or physical touch testing completed.
- Isolated websocket logged `Invalid origin`; realtime notification/account concurrency is not verified. A later read-only DB verification initially encountered database startup connectivity failure; retry after healthy state succeeded.

## Synthetic identities and data

Created only on isolated site: `continuation-p4-{employee,foreign,manager,management,system}@example.invalid`.

| Identity | Employee | Intended role | Browser exercised |
| --- | --- | --- | --- |
| employee | HR-EMP-00001 | RPM Work Log Pilot | Yes |
| foreign | HR-EMP-00002 | RPM Work Log Pilot | NOT TESTED |
| manager | HR-EMP-00003 | RPM Work Log Manager Pilot, direct manager of employee | NOT TESTED |
| management | HR-EMP-00004 | RPM Worklog Management | NOT TESTED |
| system | HR-EMP-00005 | System Manager | NOT TESTED |

Ordinary Employee persisted roles confirmed: Pilot, Employee, All, Guest, Desk User; no System Manager. Administrator browser NOT TESTED. Fixture preparation used Administrator for synthetic identities and normal owner/action APIs for work logs, tracking and review transitions; these setup actions are not browser PASS evidence.

Synthetic documents: `RWL-2026-00087` plain, `00088` Tracked active, `00089` Tracked Completed, `00090` Approved Tracked active, `00091` and `00092` editable destinations. All dated 2026-11-04, owned by test employee. No real employee records were used for mutable acceptance.

## Acceptance matrix

| Item | Result | Actual evidence / limitation |
| --- | --- | --- |
| Existing own Form readable, identity and Draft visible | PASS | 00087 opened with ordinary Employee; correct identity and existing material controls |
| General create/edit/save/submit/manager review/Approved freeze browser cycle | NOT TESTED | Fixture creation/review is not browser coverage |
| Form continuation entry | FAIL | Missing on initial load and native Form Refresh, including overflow menu; Review History and attachment entry present |
| Track / Stop / Resume through Form | BLOCKED | Required Form entry missing |
| Personal current-tip list | PASS | List overflow menu opens list showing active 00088 and Approved active 00090; Completed 00089 excluded |
| Today explicit destination, blank Hours/Result | PASS | No destination default; existing and new options; both fact fields initially blank |
| Missing Hours / Result | PASS | Confirm with only destination selected displays both missing fields |
| Cancel without writes | PASS | Four business tables identical to before-browser snapshot immediately after cancel |
| Continue into existing today document | PASS | 00088 → 00091, new line d471g5l6de; persisted details below |
| Continue into new today document | FAIL | From Approved active 00090, new option + 0.25h + In Progress returns Invalid destination choice |
| Approved source visible as Continue-capable | PASS | Listed and Today Dialog opened; not proof of successful approved-source continuation |
| Approved source unchanged after failure | PASS | Parent and source line all-column comparison unchanged; Review Events unchanged |
| Completed tip Stop | BLOCKED | Form entry missing |
| Completed tip cannot Continue | PASS (list only) | Excluded from current list; Form operation matrix blocked |
| Approved Track/Stop/Resume hidden on Form | BLOCKED | All Form continuation controls missing; absence alone is not a valid state-specific PASS |
| Existing successor not shown as current tip | PASS | After success, list replaces 00088 source with 00091 successor |
| Duplicate action / concurrent successor race | NOT TESTED | No browser race attempted |
| Approved destination excluded | PASS (options only) | 00090 absent from destination options; stale approval race NOT TESTED |
| Stale destination / permission-denied / lock-conflict browser feedback | NOT TESTED | No fault injection completed |
| Failed new action error feedback / rollback | PASS | Visible error, destination reset, entered hours retained; no new parent/placeholder |
| Material interaction / Calendar / Analysis regression | NOT TESTED | Visible Material controls do not establish operation regression |
| Work Target dormant | PASS (navigation observation only) | No Target sidebar entry or Target field in opened ordinary Form; backend dormant regression not rerun |
| Other role browser isolation | NOT TESTED | Identities prepared but not used in browser |
| Narrow responsive / physical mobile touch | NOT TESTED | No device-simulation or physical-mobile PASS claimed |

## Persisted evidence

Isolated container evidence files: `/tmp/phase4-manifest.json`, `/tmp/phase4-before-fixtures.json`, `/tmp/phase4-before-browser.json`, `/tmp/phase4-browser-diff.json`. Test credentials are intentionally not included here.

- Cancel snapshot SHA256: `04702f064e067cf0bf17994a2c297241264a0ac45e322a93bcc25e525deabadf`; identical before/after cancel across Daily Work Log, Line, Review Event, Work Target.
- Only browser-created row: `d471g5l6de`, parent `RWL-2026-00091`, `continued_from=blbr0i4h57` (00088 source), Tracked, Hours 0.75, Result Blocked, description P4 active, owner test employee. Parent date remains 2026-11-04 and employee HR-EMP-00001. Total changes 0.5 → 1.25.
- Existing destination line only receives normal parent-save modified timestamp update. Source parent and source line unchanged. Approved source parent/line unchanged. No new/removed Work Log; no removed Line; Review Event and Work Target tables unchanged since browser baseline. No duplicate successor or placeholder present in this observed diff.
- Tests/fixtures intentionally retained for investigation; no cleanup or synchronization to 8086.

## Defects and proposed repair scope (not implemented)

### P4-01 — Form continuation entry absent (high / acceptance blocker)

Reproduce: sign in as synthetic ordinary Employee, open saved Draft 00087, inspect header and overflow menu, use native Refresh and inspect again. Expected: 待續工作 entry. Actual: absent in both observations; existing Review History/attachment entries present. List entry is functional. Loaded page script URL contains the Phase 3 asset; installed bytes match checkpoint; ordinary role and ownership confirmed.

Root cause not proven. Investigate Form-refresh lifecycle/toolbar attachment ordering and add a real Frappe Form integration regression. Repair should remain limited to Phase 3 entry registration, without granting roles or changing backend contracts. Do not infer successful state visibility from the Node mock.

### P4-02 — New-destination transport rejected (high / acceptance blocker)

Reproduce: personal list → P4 approved → 今天繼續 → 建立新的今日紀錄 → Hours 0.25, Result 進行中 → 確認儲存. Expected: one new today Work Log with successor, unchanged approved source. Actual: visible failure and browser server traceback `continuation_api.py:228`, `ValidationError: Invalid destination choice`.

Source evidence: UI sends `create_new:true`; backend whitelist accepts only boolean/0/1/'0'/'1'. A form-encoded boolean becoming a string is a likely transport mismatch, not yet a captured request-body proof. Proposed minimal repair: align UI payload with existing accepted wire value (e.g. numeric 1), plus real HTTP serialization regression. Do not broaden mutation authorization/semantics. Existing-destination path succeeded. DB diff proves failure left no new parent or placeholder.

## Disposition

Phase 4 is **not accepted**. Independent observations above are retained; unexecuted tests remain NOT TESTED, dependent Form tests BLOCKED. Await explicit code-fix authorization before changing implementation, then retest affected paths and complete remaining role/device/regression matrix. Previous harness/API evidence does not replace this browser round.

No production implementation changed. Git remains at checkpoint; this report is the only new repository file, unstaged. No commit/push/deployment to 8086.

---

## Authorized defect-fix retest — 2026-11-09

This section supersedes the **disposition**, not the original observations above. The original two FAILs and investigation history remain intact. Current result: **P4-01 / P4-02 retest PASS; fix checkpoint candidate ready for review. Full Phase 4 acceptance is not claimed.** The remaining browser matrix is explicitly NOT TESTED below.

### Scope and proven causes

- Same branch and HEAD `dab042ef360adf042b31440031c3441bb6fab006`; no backend action, authorization, schema or API parsing changes.
- **P4-01:** Form lifecycle did fire. Native toolbar refresh could rebuild the overflow menu while retaining the desktop button; the old desktop-marker-only guard then skipped restoring the narrow entry. The fix checks both native entries and observes the Form menu subtree. It reuses Frappe's duplicate-safe `add_custom_button`, disconnecting the prior observer on another Form refresh or route change. No additional role or mutation authority is granted.
- **P4-02:** Browser form transport stringifies boolean `true` to `"true"`, which the existing strict API rejects. The UI now sends numeric `create_new:1`, transported as `"1"`. The API parser remains unchanged. JSON boolean behavior is separately tested; string `"true"` / `"false"`, null and other ambiguous values remain rejected.
- `hooks.py` changes only the continuation asset cache version to `20261106-phase4-fix1`. Isolated frontend/backend JS SHA256 matches source: `40c0fe83ff9ccdb5caf7aa9c55348a1e5e71654adef07225ea3e5869e0a78f74`; installed backend hooks SHA256 matches source: `07ad5f1ab6ebb35637ffb423a50e25f0e7c53753d05c09805daf6198b86bb0b2`.
- Candidate runtime/cache refresh was confined to 8093. Backend asset copy was synchronized on November 9; no new migration was needed for these fixes. 8086 was not installed, migrated, browsed for writes, or otherwise modified by this work. The earlier limitation about unrelated-user changes still applies.

### Browser retest evidence

All mutable records below are the named synthetic Employee fixtures on `8093 / analysis-fresh.internal`; no real employee data was edited. November 6 evidence remains dated November 6, not represented as a November 9 rerun.

| Item | Result | Evidence |
| --- | --- | --- |
| Ordinary Employee Form entry | PASS | November 6: 00087 Form entry opens operation dialog; Track → Stop → Resume succeeds and server-refreshed buttons change accordingly. |
| Toolbar refresh / narrow entry | PASS (simulated) | November 9: 393×852 viewport, native menu → Refresh → menu still contains one 待續工作 entry; it opens one dialog with current state. Desktop width restored afterward. |
| Duplicate entry / handler protection | PASS in observed browser path + harness | One visible overflow entry after refresh; harness additionally repeats observer callbacks/Form refresh, checks one desktop button and observer disconnection on route changes; existing double-submit test remains PASS. Not an exhaustive browser event-listener audit. |
| Completed tip | PASS | November 9: 00089 shows 移出待續工作 and no 今天繼續; Stop succeeds, reload shows 加入待續工作. Persisted state is Stopped. |
| Approved active source | PASS | November 6: 00090 readonly Form shows only 今天繼續, no Track/Stop/Resume; new-document continuation succeeds. Afterward the predecessor has no action. |
| New today document through browser HTTP | PASS | November 6: explicit new option, 0.25h / In Progress creates 00093 and successor kdvnbedf4k. Candidate sends numeric 1; persisted result verified below. |
| Existing today document with fixed candidate | PASS | November 9: 00087 → explicitly selected 00094, 0.75h / Blocked, successor k3tnaue4b6. Destination remains Pending Review. |
| No Hours / Result carry or automatic destination | PASS | November 9 Today Dialog fields initially blank except descriptive content; destination explicitly chosen. Earlier missing-fields validation/cancel evidence remains valid. |
| Required facts / cancel no writes | PASS (retained browser evidence + rerun tests) | November 4 missing Hours/Result displayed; cancelled dialog produced identical four-table fingerprint. Changed code does not alter this path; UI and backend tests rerun. No new cancel fingerprint is claimed for November 9. |
| Non-owner Employee | PASS | November 9: foreign synthetic account opens 00087 URL and receives read-permission denial; no Work Log or Continuation operation exposed. API regression separately rejects forged foreign actions. |
| Ordinary filling without Continuation | PASS for create/save/submit | November 9: ordinary Form creates 00094, one untracked 0.5h / In Progress line, saves and submits through confirmation. Only afterward was it used as an existing continuation destination. |
| Duplicate / stale / Approved destination rejection | PASS automated; browser NOT TESTED | Real RPC/parser regression rejects replay, API tests reject stale and Approved destinations with rollback. UI harness checks conflict/permission/validation feedback and no unlimited retry. Browser conflict injection is not claimed. |
| Manager review / Management / privileged roles | NOT TESTED in browser | Existing synthetic accounts retained. Eligibility/API and Review security tests cover role boundaries; they do not replace browser verification. |
| Full responsive / physical touch matrix | NOT TESTED | 393×852 is viewport simulation, limited to Form menu/dialog; not a physical mobile or complete narrow Today save cycle. |
| Material / Calendar / Analysis browser workflows | NOT TESTED in this retest | Automated regressions below passed; no claim that their full browser workflows were rerun. |
| Work Target dormant | PASS for retained navigation observation only | No Target UI was enabled or changed. |

### Persisted state and rollback

Read-only verification compares all columns of the four business tables against `/tmp/phase4-before-browser.json`; current detailed diff is `/tmp/phase4-browser-diff.json`. Final asserted snapshot is `/tmp/phase4-retest-20261109.json`, checked by `/tmp/phase4-retest-db.py` in the isolated backend. The assertions passed:

| Source Line | Destination / successor | Persisted facts |
| --- | --- | --- |
| blbr0i4h57 (00088) | 00091 / d471g5l6de | 2026-11-04; 0.75h; Blocked |
| blc4c1dpf2 (Approved 00090) | 00093 / kdvnbedf4k | 2026-11-06; 0.25h; In Progress |
| blbg8a6r4o (00087) | 00094 / k3tnaue4b6 | 2026-11-09; 0.75h; Blocked |

- Each successor is Tracked, points to its stated predecessor, belongs to HR-EMP-00001 and the synthetic owner. No duplicate non-null predecessor reference exists.
- Sources 00088 and Approved 00090 retain complete original Line rows; Approved parent also retains all columns including modified. 00087 retains its November 6 post-Track/Stop/Resume state and modified timestamp; November 9 Continue did not modify it. Its only changes relative to the original November 4 baseline are the intended earlier tracking state and timestamp.
- Only new parent documents since original browser baseline: 00093 and 00094. Only new Lines: the three successors above and ordinary untracked `jnifmjcsml` in 00094. No removed parent/Line or unexpected placeholder.
- 00094 ordinary Line remains Not Tracked with SQL NULL predecessor, 0.5h / In Progress. Parent total is 1.25 and state remains Pending Review after continuation.
- Existing Review Events are unchanged. The only added Review Event is `jppu4g9649`, ordinary 00094 Draft → Pending Review submit by the synthetic employee. No Approved-source Review Event was added or changed. Work Target table unchanged.
- Completed 00089 Line `blbsvsika2` changed only through the authorized Stop action (Tracked → Stopped and native modification metadata).
- Final four-table SHA256: `26b7eff21397cae59a8a95315ddf63ee277105faa829163c9ea919ff86d2c284`. Failed/replayed transport tests roll back to that exact fingerprint. The tests' whole-transaction rollback also removes their own uncommitted fixtures; this is not a commit of test business data.

### Automated regression evidence

Executed on the isolated site / current workspace, not 8086:

| Check | Result | Scope / limitation |
| --- | --- | --- |
| `run_continuation_checks.py --check invariants` | PASS | Real Documents, graph/child/delete/Approved protections, SQL NULL/unique, Analysis one-Line grain and Hours totals; fingerprint restored. |
| `test_continuation_api.py` | PASS | Query/actions, new/existing/same-parent destination, facts, Self/native permission, Approved source, stale/Approved destination rejection, Material carry, Analysis grain/totals, rollback. |
| `test_continuation_actions.py` | PASS | Independent Not Tracked/Tracked/Completed/Stopped/Approved flags, predecessor exclusion, foreign/privileged isolation, missing write permission, stale eligibility cannot authorize mutation. |
| `test_continuation_transport.py` (new) | PASS | 30 form/JSON request-parsing cases using real Werkzeug Request, Frappe `make_form_dict` and RPC dispatch. Explicit 1/0, booleans, strings, omitted/null and invalid values; successor/replay/rollback. This is parser/RPC integration, not a socket/browser test. |
| `test_continuation_ui.cjs` | PASS | Restored overflow with retained desktop button, repeated callback idempotence, observer disconnection, numeric new-destination wire value; existing state/dialog/required-fact/cancel/conflict/dirty-form/double-submit checks. |
| `test_review_security.py` | PASS | Real RPC/direct child/parent security, Draft/Pending/Returned edits, Approved freeze, stale approval, role isolation; rollback fingerprint restored. |
| `test_review_ui.cjs` | PASS | Review state controls and permission-sensitive save behavior. |
| `test_item_picker_actions.cjs`, `test_material_target.cjs` | PASS | Material select/edit/clear, preserved facts, state/Approved regression. |
| `test_work_log_calendar.py`, `test_work_log_calendar_ui.cjs` | PASS | Self read projection, override/native delegation, date/read-only contracts, layout lifecycle, errors, Approved save guard. |
| Two-connection contention suite | NOT RUN in this fix retest | Phase 2 committed evidence remains in continuation-phase2.md; backend locking/actions are unchanged. No new browser concurrency PASS claim. |

Reproduction: run Node scripts from repository root; for Python use bench Python from `bench/sites` with repository scripts on the test path, installed isolated app, and existing disposable fixtures. Continuation API/eligibility/transport runners require `--package-root /home/frappe/frappe-bench/apps/rpm_worklog`. Calendar backend runner uses its documented temporary candidate paths. Do not run these fixture tests against 8086 or a production site.

### Remaining risks and checkpoint disposition

- No new actual FAIL or data-integrity blocker observed. Both authorized defects have targeted browser and persisted-state evidence; fix candidate may be staged for checkpoint review.
- Full Phase 4 is **not declared universally PASS**: manager/Management/System Manager/Administrator browser flows, manager review browser cycle, browser stale/approval/lock races, full mobile Today flow, physical touch and broader browser regressions remain NOT TESTED.
- Native toolbar internals remain a UI integration dependency; repeated refresh and 393px overflow now have direct evidence, with lifecycle/idempotence harness protection. Future Frappe UI upgrades still require revalidation.
- Earlier websocket/setup limitations remain. No notification/realtime repair, schema change, API expansion, Analysis/Calendar/Work Target change or 8086 installation is included.
- Candidate scope: continuation.js, its hook asset version, UI harness, new transport regression, and this preserved/extended acceptance report only. No commit, push or merge in this round; wait for candidate review.
