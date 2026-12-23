# PROJECT STATUS — 五分鐘接手

**目前為 Phase 4C 使用者驗收。** 請先讀[整體路線圖與施工決策](worklog-roadmap.md)和[需求清單 #001–#008](../BACKLOG.md)。以下為歷次交接，若施工順序不同，以路線圖為準。

## 2026-11-04：Continuation Phase 3 candidate（待提交授權）

- 基線 `8b40426b9d6b8b547a2433fbd70966ba0e78e33b`。新增選用的個人待續清單／本單操作 Dialog／今天繼續 Dialog，及已核准的 Self-only 唯讀資格 API；既有 mutation、Phase 1 invariant、schema 不變。
- 資格 API 整合、前端 harness、Phase 1／2、Review／Material／Calendar regression PASS；responsive CSS 契約已測，真實 desktop／mobile browser 驗收仍為 NOT TESTED，保留 Phase 4。
- 詳細入口、安裝模式、證據與 residual risks 見 [Continuation Phase 3](continuation-phase3.md)。未套用 8086、未部署、未 commit。

## 2026-11-03：Continuation Phase 2 candidate（待提交授權）

- 基線 `f04abb14e9a8f819716f1bbb0b49fd2ab6620f10`。新增 Self-only current-tip query、今日 destination options、Track／Stop／Resume／Today 原子 action；無 UI、schema 或 migration 變更。
- API contract、隔離 RPC／兩連線競爭與 rollback 證據、regression、NOT TESTED／residual risk 見 [Continuation Phase 2](continuation-phase2.md)。Phase 1 foundation 與既有 Review／Analysis／Material／Calendar／Work Target implementation 不變。
- 未套用 8086 或 production；candidate 待使用者核准 commit，不代表 Phase 3 已開始。

## 2026-11-03：Continuation Phase 1 candidate（待提交授權）

- 基線 `6c34176e97bf60e97041a32268b95873d0d64229`，branch `codex/worklog-continuation`。僅兩欄 schema、additive installer、backend invariant／NOWAIT current-read 保護與測試；無 public action API／UI。
- 詳細 contract、重跑方式、隔離測試證據與限制見 [Continuation Phase 1](continuation-phase1.md)。保留 Review freeze、Analysis line grain、Material／Calendar／Work Target 語意。
- 隔離 fresh install／upgrade／rerun、invariants、兩 connection 競爭及 DML rollback 已驗證；業務表指紋恢復一致。未套用 8086、未部署 production；本工作包待精確 staged snapshot 與 commit 授權。

## 2026-10-30：Repository Stabilization（待本工作包提交）

- 基線 HEAD：`18b7186d1f34302ca14ca24da1a8eb437c940ae2`；功能入口見 [FEATURE_MAP](FEATURE_MAP.md)。僅測試／文件對齊，不改 production implementation。
- 更新 items／entry_time 測試：Pending／Returned 普通保存維持狀態，明確 resubmit／approve，Approved 拒絕修改且 reload 後原資料一致。inline item metadata 對齊現行 setup：work_item 可見可編輯、item_code 唯讀且不在 grid 顯示。
- 本次實跑：三份修改測試於 8086 frontend 的 rollback transaction PASS；review/items/rules/entry_time runtime source 與 HEAD 一致。Work Log／Line／Review Event／Target／Notification Log／Version／Item 七表每次 rollback 後 SHA-256 指紋一致；未安裝、migrate 或部署。
- Node regression：item_picker_actions、material_target、review_ui、review_components 四份 PASS。未重做 browser acceptance；原有 NOT TESTED／residual risk 不變。
- 額外嘗試 test_review_poc.py：未通過；腳本選第一個 Manager Pilot，而非所選員工的實際 reports_to reviewer，return 被權限拒絕（fixture mismatch）。不記為 PASS，未修改該測試或角色。修改後的 items／entry_time 已以實際 reviewer 完成 return／resubmit／approve 路徑。
- test_team_viewer_poc.py／test_worklog_rules_poc.py 本輪 NOT RUN、不重寫；依賴 legacy DB Server Script，不能當作現行 queries.py API 完整證據。Calendar dirty PoC 原內容保留，不納入本工作包。

## 2026-10-20：作業類型前往連結限制（本地；2026-10-29 驗收收斂）

- identity.js 僅限制 Daily Work Log 中 activity_type Link 控制項的「前往」`.btn-open`；這是 UI affordance restriction，不是 backend permission/security control。無 backend／API／schema／migration／permission 變更；不禁止直接輸入 Activity Type URL。
- 普通使用者實機 PASS：Activity Type grid／展開列編輯的 btn-open 隱藏；改選 → 保存 → reload → 恢復原值通過；Employee identity 姓名／工號正常。使用 monica@pask.com.tw（Employee／Manager Pilot，無 System Manager）操作本人 Draft RWL-2026-00035，第 1 列 Research → PoC Assembly → Research；業務資料指紋恢復一致，正常保存產生的 Version 歷程保留。
- Selector scope：實際 DOM 中 Employee btn-open 不匹配 Activity Type selector，computed display 仍為 inline-flex；Employee 欄位依既有 identity 行為隱藏，可見非 Activity Type Link 入口互動未驗證。未發現已驗證範圍內 regression。
- Administrator 實機 NOT TESTED；獨立 System Manager 實機 NOT TESTED。未使用帳號／角色變更補驗；privileged-role 程式分支明確不加入限制 class。上述 privileged-role 與可見非 Activity Type Link 互動缺口列為低風險 UI residual risk，依目前 acceptance 標準不阻擋 C。
- 歷史記錄曾列「角色分支測試 PASS」，不代表此次 Administrator／System Manager browser acceptance PASS。本次驗收以以上實機證據、靜態分支與 DOM selector 證據為準。
- 本地已同步 RPM Identity Display；原備份 sites/frontend/private/backups/activity-link-20261020/identity.js。2026-10-29 C acceptance 足夠；已提交 Commit C `ee22718f4b8bbb7d786646c9918d25f34329d53e`，未部署 VM。

## 2026-10-28：Commit B 本地人工驗收完成（已提交）

- 已完成 [review 編輯規則 audit、測試及驗收清單](review-editability-20261020.md)。Pending Review 改為可編輯，Returned 保持原可編輯行為；普通 save 保留狀態，Approved 前後端仍凍結。
- 2026-10-22 已套用 B-only 至 8086：實際安裝的 Line before_validate/on_trash、parent validation 通過 runtime smoke；完整 transition、三種可編輯狀態及 Approved parent/child save/insert/delete 防護通過，測試 rollback 後七組資料/schema/權限指紋一致。備份與證據在 `.local/commit-b-8086-20261022/`（ignored，本機保留）。
- 2026-10-27～28 使用者完成操作驗收：跨瀏覽器同時保持員工/主管登入，主管核准後員工舊頁保存被拒絕；RWL-2026-00038 資料庫仍 Approved、5 列、4.66 小時，嘗試新增的第 6 列未保存。表單刷新後 desktop 唯讀；10-28 明確確認 mobile 唯讀與主管 viewer 無普通編輯/保存能力通過。
- 通知 badge 有數字但面板空白、未保存列需表單刷新才移除，另列 UI 觀察，不混入 B。non-Approved direct child total_hours 重算、真正多連線競爭測試及完整 Analysis 匯出 reconciliation 未涵蓋，不宣稱完成。
- 歷史精確範圍見 [Commit B staging plan](commit-b-staging-plan-20261028.md)。已提交 Commit B `502ebe2bc4b1c07ea317e99c1d65e431557be4c8`；該提交排除 Calendar、Material refinement 等功能。
- 驗收僅本地 8086，無 migration／VM deploy；歷史、業務資料及 schema 指紋不變。Git 提交不代表 VM 已更新。

## 2026-10-20：物料操作簡化與列編輯排列（2026-10-30 acceptance 收斂）

- Candidate item_picker.js：選取候選直接替換，不彈確認；「清空內容與物料關聯」清除 work_item、item_code、item_name_snapshot、item_stock_uom、item_conversion_factor。直接修改內容只解除衍生關聯，保留輸入文字；不清除 Hours／Quantity／Result／Note／Start-End／既有 UOM 等事實欄位，不影響其他列。
- 列編輯沿用既有控制項：搜尋／清空按鈕 flex 排列可換行，開始／結束時間依容器寬度雙欄或單欄。未修改 backend、schema 或 migration，未改單列／複選行為；checkbox 複選與單列 dropdown 的已知混淆仍為 out-of-scope，未解決。
- 2026-10-29 node scripts/test_item_picker_actions.cjs PASS：模擬 field-change callbacks，驗證 Draft／Pending Review／Returned 選取、直接編輯、清空、metadata 清理、其他列與事實欄位保留及 review_state 不變；Approved 選取／搜尋／清空被拒絕。此為前端 harness，不代替真實 Frappe browser/save integration；Approved 後端凍結沿用 Commit B。
- node scripts/test_material_target.cjs PASS：舊 cancel-confirmation 預期與取消確認的產品決策衝突，已更新為直接單列替換、不允許彈確認，保留已刪除目標列及 Approved 防護。node scripts/test_review_ui.cjs PASS：四狀態、resubmit、唯讀提示與無 write 權限保護。未為通過測試恢復舊 UX。

- 2026-10-29 獲准只套用 Material 至本地 8086：僅更新 RPM Item Picker Client Script，內容與 working-tree item_picker.js 完全一致，clear-cache；未更新 hooks／Calendar／identity，無 migrate。容器備份 frontend/private/backups/material-20261029-081658/ 包含 client-script-before.json、candidate.js、business-before.json。套用前後 Work Log／Line／Review Event 全表資料一致。
- 真實 browser：monica 本人 Draft RWL-2026-00035 第 1 列搜尋／選取 RPM-POC-SHOCK，無舊確認視窗，保存／重載後內容及 item_code／item_name_snapshot 正確；正常鍵盤直接編輯解除關聯並保留文字；清空按鈕即清空內容，無確認。已恢復原內容並正常保存／重載，三張業務表逐欄比較除 modified／modified_by 外完全一致；其他列與事實欄位未變。正常保存產生 Version 歷程保留。
- Desktop 實際 DOM：操作按鈕同列、時間欄位雙欄無重疊；393×852 窄畫面實際列編輯：按鈕容納於容器內，起訖時間堆疊且可捲動，搜尋按鈕可開啟候選視窗。窄畫面完整選取／清空保存循環尚未獨立執行，不能視為全流程 PASS。
- 2026-10-30 acceptance 判定足夠：Draft browser PASS、desktop／393×852 responsive usability PASS、三項 Node regression PASS；Pending Review／Returned 可操作與 Approved 禁止操作為 harness PASS。Material 未修改 Review backend、permission 或 lifecycle，Commit B 的 lifecycle／Approved freeze integration 與人工驗收證據仍適用。
- Pending Review browser NOT TESTED：正常 transition 僅 submit／approve／return，無 Pending → Draft 動作；不為此將既有 Draft 送審或產生無法恢復原狀的 Review Event。Returned browser NOT TESTED：不刻意建立 Returned 或其歷史。Approved browser NOT TESTED：現有測試帳號 monica 對 RWL-2026-00038 的 Form read permission 為 false，未放寬權限或修改 Approved 資料。
- Narrow/mobile 完整 save cycle NOT TESTED；393×852 本輪證據限 responsive usability，資料操作與 save／reload／restore 已有 desktop browser PASS。上述 NOT TESTED 如實列為本輪核准接受的 residual risk，不視為 Material blocker，未宣稱各狀態 browser PASS。
- 未發現已驗證範圍的實際 FAIL／regression；已提交 Material `18b7186d1f34302ca14ca24da1a8eb437c940ae2`。單列／複選混淆仍為 out-of-scope；不納入 Calendar、Continuation 或其他功能。

## 2026-10-20：Work Target 日常流程暫停（本地 8086）

- 預設隱藏側欄 Target 入口、Daily Work Log 工作列 Target 欄位、手機卡片 Target 與關聯目標導航。直接開啟 Target Form 顯示停用提示，原有權限及 API 規則保留；不是撤銷資料存取權限。
- 可逆設定 `rpm_worklog_targets_enabled=1` 重新啟用；clear-cache 並重新載入 Desk。未刪除 schema、Workspace 設定或歷史資料，無 migration。
- 本地僅同步三個既有 Client Script、boot hook/module，clear-cache/restart backend。當次套用未執行 init/setup/migrate，未更新 Hyper-V/GCP；後續已建立下述 Commit A。
- 備份：本地 backend 的 `sites/frontend/private/backups/target-suspend-20261020/`。Work Target、Daily Work Log、Work Log Line、DocType、DocField、DocPerm 六表前後指紋相同。
- 驗證：`test_target_workflow.py`（預設關閉、重新啟用、快取不污染）、`test_target_workflow.cjs`（隱藏不清除值、不查 Target、可逆）、隔離站 `test_target_lifecycle.py` 全部 PASS。瀏覽器確認側欄及工作列不再呈現 Target。
- 2026-10-22 結案準備：三項人工驗收已通過（日常入口消失、新增／編輯／保存無 Target 干擾、直接開啟歷史 Target 顯示可關閉的 dormant 說明）。使用者另確認歷史鎖定狀態與關聯仍存在；既有 Target 名稱仍可依原權限編輯，dormant 不代表全面唯讀。
- Export/Import 保留 Target 欄位與舊值：2026-10-21 隔離站原生 Work Log CSV 匯出及逐筆匯入更新保留 work_target；匯入省略該欄也未清空原關聯，baseline 與 dormant 一致。測試使用原生 Importer 解析與 process_doc 保存，transaction rollback；未涵蓋背景匯入工作排程與狀態紀錄。
- 既有限制：Target 本體匯出，Administrator 僅有表頭、擁有人被拒絕；baseline／dormant 相同，Target 本體完整 round-trip 未通過。2026-10-22 使用者於 Target 列表實測匯出 403，未為驗收放寬權限。T181001 的工作紀錄分析 XLSX 已人工確認含 work_target 與各 Entry 值；這是不同匯出路徑，不等同 Target 本體 round-trip。
- 隔離自動測試：dormant boot/UI、導航、Target 權限、lifecycle、彙整及分頁通過；測試使用 HEAD review.py 排除 Review editability，rollback 後三張業務表指紋一致、欄位名稱／型別／options 不變。本機證據：`.local/commit-a-validation-20261021/REPORT.md`、CSV、測試腳本與輸出（ignored，本機保留，非 repo 發布附件）。
- Commit A 已提交 `778ebe49cbeaa5364abc79070bba2c037629f692`；只納入 dormant 與對應測試／文件，不混入 Calendar、Review editability 或其他 UI，未因此部署 VM。分析匯出增加工作目標名稱屬另案，尚未實作，既有 Analysis contract 不變。

## 2026-11-02：Calendar v1 Final Acceptance（本地 8086；待提交）

- 基線 HEAD 為 Repository Stabilization `afe3e7e2d49198d47466d8198f1e1014d2603bda`；本次只驗收既有 Calendar candidate，沒有 implementation 修改、migration、VM 更新或新增業務測試紀錄。
- Runtime PASS：8086 已安裝 calendar.py、Calendar JS 與 candidate 一致，HTTP asset 200 且內容相同；app_include_js 與 effective override 正確。本輪不需再套用 runtime 或同步 DB Client Script。
- 已安裝 runtime dispatch PASS：普通使用者經 frappe.handler 的 effective override 更新 RPM Daily Work Log 被 PermissionError 拒絕；其他 DocType 原函式委派一次（8086 此項用 process-only mock，沒有業務寫入）。其他 DocType 的真實 Event 更新／原權限拒絕另由隔離 integration test 證明。
- Browser PASS（2026-10-30、11-02）：monica 本人 Employee／Pilot（亦有 Manager Pilot，無 System Manager）使用 Self 月曆；2026-10-16 自然存在的 RWL-2026-00032～00035 四張皆顯示於正確日期，各自點擊開正確且可讀的原 Form，保留個人側欄；後端逐筆 read permission 為 true。沒有為同日測試建立資料。
- Browser PASS：十月 → 十一月空期間 → 十月，重新載入仍為四個事件；拖曳嘗試不移動日期，無 resize 操作入口，空白日期不新增。驗收時段 frontend access log 無 Calendar create/update 或 Work Log save request（Desk 自身讀取 POST／route history 不等同 Work Log 寫入）。
- 資料完整性 PASS：Daily Work Log／Work Log Line／Work Log Review Event 全表、全欄位含 modified 的 SHA-256，在驗收前、10-30 後、11-02 接續及結束均一致。證據在本機 ignored `.local/calendar-final-20261030/`（before/resume/final JSON、HTTP logs），不作為可攜發布附件。
- Automated PASS（11-02 browser 後重跑）：test_work_log_calendar.py 在隔離 analysis-fresh.internal / Frappe 16.33.0，含 Self/owner、竄改、同日、日期邊界、RPC 拒絕／委派、原權限、正常 Draft 日期保存及 Approved freeze，transaction rollback；test_work_log_calendar_ui.cjs 含 readonly、empty/error、stale response、dialog layout lifecycle；test_review_ui.cjs 四狀態與無 write 權限保護通過。
- NOT TESTED／accepted residual risk：本輪 393px 有事件畫面、跨年 UI、error/retry browser、完整 account-switch、鍵盤／touch matrix、完整 image、全部 DocType／5000-event／跨裝置矩陣未執行；相關 harness 不冒充 browser PASS。10-16 的 768px 空月畫面證據僅限其原範圍。事件長 ID 在日格內截斷，完整文字存在 DOM，四個獨立事件均可點開；本輪不作完整視覺／可及性合格宣稱。
- 接續觀察：一次由 Form 返回 List 後按鈕未開啟 Dialog，reload 後恢復；後續重走 event → Form → List → Calendar 成功，未穩定重現，不宣稱根因已解決。列為 UI residual observation，未改程式或擴張測試；沒有確認的持續性功能 FAIL。
- 依核准的最小 v1 標準，核心瀏覽／正確導航／無 Calendar 寫入／授權／資料完整性及自動測試證據足夠，準備 pure Calendar staging；尚未 commit/push。以下 10-15、10-16 是歷史 checkpoint，當時未驗收項目以本節更新為準。

## 2026-10-16：Calendar 已套用本地 8086，待使用者驗收

- 同日驗收修正：使用者回報初次開啟月曆欄位擠疊，切月後才恢復。改為 Dialog shown 後 render，ResizeObserver 僅在寬度變化時 updateSize，關閉時 disconnect；加入日期/空白格不提供操作的提示。asset URL 增加版本以避免讀到舊檔。已套用本地；首次開啟及縮至 768px 顯示七欄正常，Node layout lifecycle 與原 UI 測試 PASS。未修改後端授權或資料。

- 僅更新 Windows Docker `rpm-work-target-phase1`、site `frontend`；backend hooks.py/calendar.py/JS 與 frontend JS，clear-cache + restart backend，未 migrate，未更新 Hyper-V/GCP。
- 原 hooks 及 Work Log/Line/Target 資料指紋保存在容器 `sites/frontend/private/backups/calendar-20261016/`；套用後三表指紋相同，有效 Calendar override 與 Self endpoint/拒絕 Calendar 寫入檢查 PASS。
- Browser 已以當前登入員工開啟 Dialog，真實 HTTP 查詢成功，該期間本人無紀錄，正確顯示空期間；窄畫面按鈕位於右上「⋯」選單。未為測試新增資料或切換帳號。事件點擊/同日多張/跨帳號等完整 checklist 尚待驗收。
- 本地截圖 `.local/calendar-local-20261016.png`（不納入 Git）。未 commit/push；下方未套用記錄為歷史 checkpoint。

## 2026-10-15：My Work Log Calendar PoC 已實作，待瀏覽器驗收（未部署）

- 分支 `codex/my-work-log-calendar-poc`，本批未 commit/push、未套用 8086/Hyper-V/GCP。沒有 schema change、migration、新 Page 或資料重算。
- 本人 List 按鈕 → Dialog → 現有 FullCalendar → 固定 Self endpoint。事件僅日期與「工作紀錄｜編號」，同日不合併；錯誤不當成空結果。
- app-side override 精準拒絕原生 Calendar update_event 修改 Daily Work Log；其他 DocType 直接委派原函式，正常 Form 日期編輯規則不變。
- 隔離 Frappe 16.33.0 / MariaDB rollback 測試 PASS（包含真實 RPC dispatch、Event 委派更新、原權限拒絕、草稿可改日期/Approved 鎖定）；Node UI harness PASS。candidate 只在測試 process 載入，未安裝成服務。
- 完整契約、Analysis impact、證據界線與 browser checklist 見 [CAL-01](requirements-backlog.md#cal-01我的工作紀錄月曆--poc2026-10-05確認)。下一步為獲准套用本地 sandbox 後 browser 驗收；目前不宣稱 browser 或完整 image 驗證通過。

## 2026-10-15：工時分布 VM 更新與操作驗收確認（使用者回報）

- 本節已由 docs-only Commit D `68b412494d988f10658ee9d2b23977e881e04ee7` 保存；提交未新增部署或驗收證據。

- 使用者針對本批 VM 交接程序回報：「vm運行端已更新，實際紀錄與查詢操作驗收確認」。記為 VM 更新完成及使用者已操作範圍驗收通過，不再列為等待執行更新。
- 本批固定應用候選仍為 `645d81250796a995fc54019d76bf4986f0b9cb5e`；本次未提供 VM Git SHA、運行 image tag／ID 或服務檢查輸出，因此「使用者回報已部署」與「獨立核實運行版本」分開記錄。
- 跨帳號圖示 stale 仍為已知問題，未因本次操作驗收而視為修復；Desk 提示、Calendar、核心升級未包含。
- 後續收尾可補存 VM 實際版本證據；不需要僅為補紀錄重新執行更新。本次只記錄驗收，不變更程式或 VM。下方 2026-10-13 待更新狀態為歷史 checkpoint。

## 2026-10-13：工時分布候選已發布，待 VM 盤點與當次備份

- 分支 `codex/employee-work-time-distribution`；固定應用候選 `645d81250796a995fc54019d76bf4986f0b9cb5e`，image `rpm-worklog-vm:645d81250796`。包含工時分布、已驗收互動及 Target 名稱顯示；文件提交不改候選。
- 全新站安裝及 `55f0043` 既有隔離站 backup/update/migrate 通過；兩站九服務穩定、HTTP 200、資料／附件／認證指紋、分析／設定／工時分布／lifecycle／Client Script／名稱 metadata 檢查通過。更新站舊報表回歸通過。
- [完整證據及限制](activity-distribution-release-validation-2026-10-13.md)。本輪未改 8086、Hyper-V 或 GCP；不等於正式站已更新。
- 已 push `origin/codex/employee-work-time-distribution`，git ls-remote 確認交接提交 `3459b210df63c166380101fa5074c5074db9ac06` 可取得；後續文件提交不改固定應用候選。
- 下一步：依 [唯一 VM 程序](ssh-vm-deploy.md#員工工作時間分布候選交接2026-10-13) 重新盤點、當次備份及離機保存，再安排更新。尚未 merge 或更新 VM。本地主管驗收沿用下方使用者紀錄，未推定全部角色與 browser matrix 完成。
- 以下為歷史 checkpoint，提交及驗證狀態以上節為準。

## 2026-10-13：主管帳號本地工時分布驗收通過（使用者回報）

- 使用者已於本地 sandbox 使用主管帳號操作驗收，回報尚未發現特殊狀況。涵蓋此次工時分布與互動修正的已操作範圍；不推定 Employee／Organization 全矩陣或 VM 驗收通過。
- 下一步：整理本批 diff 與候選 checkpoint，再進行隔離完整 image／既有站更新驗證，之後才準備發布與 VM 交接。尚未 commit/push、未更新 VM。
- Target 名稱顯示的本地驗收另見下方紀錄；帳號切換 stale 仍是已知問題。

## 2026-10-13：工時分布互動修正已套用本地

- 單欄員工 autocomplete 與圓餅點擊／鍵盤展開明細已完成，本地備份後同步；Node 測試與本地瀏覽器部分工號／鍵盤選取／扇形展開檢查通過。詳見功能規劃文件的互動修正紀錄。
- 尚待使用者操作驗收；不更動統計或權限，未更新 VM、未 commit/push。

## 2026-10-13：Target 名稱本地驗收；工時分布已限定套用 8086

- 使用者確認本地 sandbox 操作驗收；依上一輪套用範圍記為 Target 名稱顯示已驗收，不擴大為工時分布驗收。
- 接續工時分布：備份 backend 的三份既有檔案與 Analytics Client Script，位置 sites/frontend/private/backups/distribution-20261013（新 activity_distribution.py 原不存在）。同步四份候選檔案及 Analytics Client Script，清快取並重啟本地 backend；未執行完整 installer/migration。
- Target／Log／Line 全表指紋前後一致；JS preset/render tests、登入頁 HTTP 200、有效 Self 帳號唯讀 options/query 與筆數核對 PASS。未修改角色或既有報表設定。
- 新報表可在本地 8086 依 [browser checklist](employee-work-time-distribution-plan.md#browser-acceptance-checklist尚待執行) 驗收；本輪未執行互動 browser acceptance。未 commit/push、未更新 Hyper-V/GCP。

## 2026-10-13：工作列 Target 顯示名稱（已限定套用本地，待驗收）

- 使用者要求選定的跨日目標顯示名稱而非 RWT 編號。targets.install 對新舊 DocType 統一設定 title_field=target_name、show_title_field_in_link=1，沿用 Frappe 原生 Link title 顯示。
- 只改呈現 metadata；work_target 仍存原 Target name，不更動關聯、Hours、Quantity、lifecycle 或授權。Analysis impact：既有 Dataset 識別值及匯出不變，不增加分析欄位。
- 與進行中的工時分布功能分開記錄；尚未套用 8086 或 VM、未做 browser acceptance。後續需驗證選取後、保存／重載後、同名不同 ID 及既有完成／封存目標的顯示與連結。
- 後續使用者授權本地套用：已確認 frontend 綁定 127.0.0.1:8086、backend site=frontend 且 model_poc 開啟，僅使用 DocType.save 更新上述兩項 metadata 並清快取，未跑完整 installer。Target／Log／Line 全表指紋前後一致；備份位於 backend 的 sites/frontend/private/backups/target-title-20261013T011910.json。
- 本地可進行上述 browser acceptance；未更新 Hyper-V／GCP，未同步進行中的工時分布功能。

## 2026-10-12：員工工作時間分布已實作，未部署

- 分支 `codex/employee-work-time-distribution`，基底 `f1dda96`。週一至週日、未分類保留工時、Self 本人／Team與Organization單人必選已正式採用。
- 新單人工時分布、Top 5、日期 preset、長條／圓餅及明細已實作；新服務與既有 analysis/reports 隔離回歸通過。詳見 [實作、測試、風險與 browser acceptance](employee-work-time-distribution-plan.md#正式決策與實作結果)。
- 尚未同步 8086、未部署 VM、未跑實際 browser acceptance／完整 image 驗證，不能將目前瀏覽器頁面當成新版本。未 commit／push 本批。
- 下一步：review diff，依 checklist 安排瀏覽器驗收；Desk 提示、Calendar、核心升級未插入本批。

## 2026-10-12：員工工作時間分布規劃已保存

- [Audit、資料契約、最小方案與驗收條件](employee-work-time-distribution-plan.md) 是本功能規劃入口。單一員工 × 期間 × Activity Type，保留既有三報表；尚未實作或部署。
- 使用者要求保存供調閱；週起始、未分類計數及單人必選等預設建議的確認狀態見該文件。
- 帳號切換問題依使用者後續方向暫緩深入修正，改規劃 Desk 簡短 F5 提示；提示尚未實作，不將 workaround 記為 bug 修復。

## 2026-10-12：部署後帳號切換觀察（使用者回報）

- 使用者回報本次更新部署後，同一部主機切換帳號，應用程式 icon 仍可能殘留或未出現；F5 更新 1～2 次內可排除。每次等待時間未記錄，未確認不刷新是否自行恢復。
- 記為 Hyper-V 跨帳號入口問題仍可發生，有手動刷新 workaround；不是無需刷新即可正確切換的 regression PASS，也不能據此判定 cache／boot／roles／Desktop 的根因。
- 使用者已回報更新部署，但本輪未取得部署後 SHA／image inspect，故不把固定候選 `55f0043` 當作已核實的 VM 運行版本。下方 2026-10-08 的「待更新」為歷史 checkpoint。
- 下一次重現先保留刷新前的新登入 user、roles、圖示與相關 Network 回應，再記登入完成、每次 F5、圖示恢復的時間及帳號順序；NAV-01 個人 Target 導覽驗收與此問題分開。
- 本次僅補觀察紀錄，不修改程式、部署或權限。

## 2026-10-08：NAV-01 已發布，待 VM 盤點與當次備份

- 固定應用候選 `55f0043acf4daf0e6b0b50f38981a1c95103e759`，分支 `codex/nav-target-context`；image `rpm-worklog-vm:55f0043acf4d`。後續文件提交不改應用候選。
- 隔離新站 init、既有合成站 `2c6b022` → backup → update/migrate 通過；兩站九服務穩定、分析／設定／lifecycle／NAV-01 測試、Client Script 同步、HTTP asset 比對皆 PASS。更新站工作事實／附件／認證指紋一致。
- [完整證據、環境與限制](nav01-release-validation-2026-10-08.md)。本輪未重做互動登入；本地使用者操作驗收沿用下節記錄。
- 已 push `origin/codex/nav-target-context`；`git ls-remote` 確認交接提交 `b3810ad5a0d8e72d6347ca9ec4a544171d3bad99` 可取得。本節後續發布紀錄不改固定應用候選。
- 下一步：依 [唯一 VM 程序的 NAV-01 交接](ssh-vm-deploy.md#nav-01-候選交接2026-10-08) 重新盤點 `.70`、當次備份與離機保存，再安排更新。尚未 merge，未修改 8086、Hyper-V 或 GCP；`.70` 仍是操作者回報的 `2c6b0223347b`，未部署 NAV-01。
- Hyper-V 跨帳號圖示 stale 仍未解決；Calendar／核心升級不在本批。
- 以下為歷史 checkpoint，候選與驗證現況以上節為準。

## 2026-10-08：NAV-01 本地操作驗收大體符合需求

- 分支 `codex/nav-target-context`，本批建立本地候選 checkpoint，尚未發布。個人 Work Log → Target 新分頁連結明確帶個人 sidebar；Target 自動選側欄須同時有角色及有效主入口，新頁優先個人、既有有效主管脈絡保留。
- 7 個側欄選擇斷言 PASS（scripts/test_nav_target_context.cjs）、targets.js syntax PASS、8086 HTTP asset 確認新程式已提供。
- 已備份至 ignored `.local/nav01-before`，僅本地同步兩份 JS 與 RPM Optional Work Target Client Script；未跑 migration、未修改業務資料／角色／權限。
- 使用者於 2026-10-08 回報「驗收完畢大體上合乎需求」，記錄為本地 NAV-01 已測操作驗收符合需求；不推定所有角色／瀏覽器矩陣或 VM 驗收已完成。
- 下一步：固定本批應用提交後做隔離完整 image 驗證，再準備發布；尚未 push／merge，不直接更新 `.70`。
- `.70` 未更新 NAV-01；跨帳號 stale 問題不宣稱已修復。Calendar／核心升級未進入。
- 發布前重跑：`node scripts/test_nav_target_context.cjs apps/rpm_worklog/rpm_worklog/public/js/sidebar.js`（7 assertions PASS），兩份 JS `node --check` 與 `git diff --check` PASS。
- 更新注意：`hooks.after_migrate → setup.install → targets.install` 會將 image 內 targets.js 寫入既有 `RPM Optional Work Target` Client Script；只更新前端靜態檔不足。沿用 [唯一 VM 程序](ssh-vm-deploy.md) 的 backup/build/update/migrate/verify，不新增另一套 VM 指令。
- 驗證界線：本批尚無完整 image 新站／既有站更新證據；先在隔離站確認 Client Script 同步、HTTP sidebar asset、NAV-01 與 lifecycle regression，再發布。VM 上跨帳號回歸仍須獨立執行。

## 2026-10-08：歷史 checkpoint（NAV-01 狀態已由上節取代）

- 使用者要求優先修正「前往關聯目標」新分頁誤選主管側欄、失去「我的工作紀錄」捷徑，細節見 [NAV-01 backlog](requirements-backlog.md)。尚未實作，不更動驗收中環境。
- `.70` 操作者已回報運行 `rpm-worklog-vm:2c6b0223347b`，backend image ID `sha256:bcd2c667bde420199deb662bdf2987c542ed6b4400717d8863f5debba2de7125`；九服務 SERVICES_STABLE 通過，離機備份已確認。此為操作者回報，不是本輪直接 SSH 觀測。
- `.70` 帳號切換 regression 未通過：PS00012 → PS00010 → PS00018 有主管圖示殘留，F5 未消失、hard reload 才移除；殘留入口曾改指向 Analytics。根因未定，與 NAV-01 分開追蹤。WebSocket Invalid origin 另記為待釐清現象，不認定為根因。
- 使用者於 2026-10-08 回報第一項「Work Target lifecycle 操作驗收」的幾項操作目前符合要求，記為使用者回報該操作範圍驗收通過。回覆未另註執行環境，當時瀏覽器為 Local 8086；因此不額外宣稱已取得 `.70` 每一案例的獨立操作證據。
- NAV-01 及 `.70` 跨帳號圖示殘留仍未完成，不因 lifecycle 通過而標記整批導覽問題已解決。Calendar、核心升級及其他功能維持不進入。

## 2026-10-07：候選分支已發布，等待 `.70` 盤點與備份

- 已 push `origin/codex/work-target-lifecycle`，首次交接提交 `ee71955`；應用候選仍固定 `2c6b0223347b98378fc00f562d19351f207edea1`。未 merge。
- [唯一 VM 操作程序](ssh-vm-deploy.md#target-lifecycle-候選交接2026-10-07) 已補本批驗收順序與 rollback 限制。
- VM 的 deploy.sh build 會產生 `rpm-worklog-vm:2c6b0223347b`；隔離已測相同應用提交的短 tag 為 `rpm-worklog-vm:2c6b022`。
- `.70` 免互動 SSH 認證未通過；未取得新盤點／備份證據，未執行 VM 更新。需操作者在 VM 跑唯讀盤點及備份、確認離機保存後再接續。
- 更新後先 lifecycle，再 Employee → Manager → Employee；只有 stale 仍出現才深入調查。Calendar／核心升級／其他功能不在本輪。

## 2026-10-07 接續工作順序（使用者於 2026-10-06 確認）

1. 先只完成固定應用候選 `2c6b022` 的發布交接與 Hyper-V `192.168.0.70` 安全更新準備。依 [唯一 VM 操作程序](ssh-vm-deploy.md) 重新盤點實際版本、確認備份與回復方案；本段不是已發布或已更新的證據。
2. `.70` 更新並通過服務檢查後，先執行 Work Target lifecycle regression：本人完成／關閉／封存／重開、僅追蹤中且未封存可新增關聯、既有關聯仍能依原審核規則保存、主管唯讀。正式業務站不得直接執行只供 disposable site 的合成 seed／migration 測試。
3. 再於同一瀏覽器執行 Employee → Manager → Employee 登出／登入 regression（已提供帳號 PS00010、T870602；實際角色先核對），確認主管入口應出現時出現、應消失時消失，且無前一帳號資料殘留。不以 hard reload 作必要操作，也不以 Local 8086 正常當作 `.70` 通過。
4. 只有主管入口 stale 問題在更新後仍可重現，才深入調查 boot／roles／Desktop／Network；目前先暫緩該深入調查。
5. 本輪不進 Calendar、Frappe／ERPNext 核心升級或其他功能。Calendar 仍為 backlog。

## 2026-10-06：Target lifecycle 完整 image 驗證通過，待發布

- 固定應用候選 `2c6b022`，image `rpm-worklog-vm:2c6b022`；文件提交不改此候選。
- 新站安裝與既有隔離站 21ae5b5ec051 → backup → update/migrate → verify 均 PASS。
- 九服務、HTTP 200、Apps、嚴格資料／附件／認證指紋、分析／設定及兩站 lifecycle 測試通過；legacy migration 重跑兩次通過。
- [驗證證據與限制](target-lifecycle-release-validation-2026-10-06.md)。使用者已確認本地操作驗收；本輪未重做互動登入或 DR。
- 下一步：發布候選分支並準備 VM 更新交接。尚未 push／merge，未更新 8086、Hyper-V／GCP。Calendar 不插隊。
- 以下各段為先前 checkpoint；「待完整 image 驗證」已由本節取代。

## 2026-10-06：Target lifecycle 候選已固定，image build 通過

- 應用候選 `2c6b022`，分支 `codex/work-target-lifecycle`；本地提交，尚未 push／merge。
- 從該提交的 `git archive` 建置，WSL Docker image `rpm-worklog-vm:2c6b022` build PASS。
- 本地操作驗收及指定檔案隔離回歸已通過；完整 image 的新站安裝／既有站 backup → update → verify 尚待執行，不以 build 成功代替部署驗證。
- 尚未更新 Hyper-V／GCP；Calendar 維持 backlog。


## 2026-10-06：Target lifecycle 本地操作已驗收，整理候選

- 分支 `codex/work-target-lifecycle`，從已發布 `cfc3ae1` 開出；本批 checkpoint 未發布，候選 SHA 由本批 Git 提交取得。
- 三種業務狀態＋獨立 is_archived；legacy Archived 保留未分類，不猜測結果。
- 2026-10-06：依使用者要求將「製令單號（選填）」改為「關聯單號（選填）」。新站與既有站 installer 均更新 label；本地 8086 已限定更新欄位 metadata，核對 4 筆 Target 的既有單號完全不變。保留 `manufacturing_order_no` 識別值，不改資料模型／權限。尚待使用者刷新畫面確認。
- 本次嘗試補跑 lifecycle 測試，因腳本指定的隔離站 `analysis-fresh.internal` 不存在於 8086 container，未完成重跑；未將失敗嘗試算作 PASS。下列回歸結果仍指前次隔離驗證。
- Migration／新生命週期／既有 Target 權限與摘要回歸通過；JS syntax 通過。
- 已備份並套用到本地 8086，原工作事實指紋一致。新表單確認三選項＋封存。
- 使用者於 2026-10-06 回報「已驗收，請繼續」；記錄為本地操作驗收，不推定 VM 或完整 image 已驗證。
- 2026-10-06 已找回 WSL Docker 的隔離 `analysis-fresh.internal` 並重跑：migration 兩次及工作事實指紋、lifecycle、既有 Target 權限、摘要回歸全部 PASS；兩份 JS syntax PASS。先前 8086 缺測試站的重跑阻礙已排除。輔助 shell 最後一行 CRLF 導致呼叫失敗，已以直接命令補跑對應檢查通過。
- 下一步：固定本批候選，進行完整 image 新站／既有站更新驗證；目前隔離回歸為指定檔案覆蓋，不代表完整 image 驗證。
- [設計、migration、測試與 Analysis impact](work-target-phase1.md#2026-10-05業務狀態與獨立封存本地候選)。
- 未改公司 Target 權限、Daily Work Log archive/delete、審核流程或工時規則。
- 未更新 Hyper-V／GCP；下方 21ae5b5 是上一批已發布候選，不含本次未提交修改。
- 後續 backlog：[CAL-01 我的工作紀錄月曆 — PoC](requirements-backlog.md#cal-01我的工作紀錄月曆--poc2026-10-05確認)。使用者已確認排在 Work Target lifecycle 完成後；目前僅記錄，未實作，不變更本批下一步。


## 2026-10-05：目前候選已固定並完成隔離驗證

- 分支 `codex/analysis-scope-settings`；應用 SHA `21ae5b5ec051da95d963fd03ef357bf190a04e6e`。
  image `rpm-worklog-vm:21ae5b5ec051`。後续文件提交不改應用候選。
- Analytics 摘要公司範圍一致化＋RPM Worklog Settings；使用者已確認本地設定面板操作。
- 四組回歸、JS syntax、完整 image build、新站安裝、既有站 update/migrate、九服務穩定性、
  嚴格資料／附件／認證指紋比對與 HTTP 登入均 PASS。
- 首次 User 指紋差異已確認為驗證登入造成的 last_active／last_login；重新排列測試順序
  後完整重跑通過，未放寬比對。詳細限制見 [候選驗證](scope-settings-release-validation-2026-10-02.md)。
- 隔離測試 project 已停止、保留 volumes 與備份；8086 未在此輪改版。
- 2026-10-05 已發布至 `origin/codex/analysis-scope-settings`；`git ls-remote` 確認
  交接提交 `f98deb8549f232c4ae42614bd971351cf4f57581` 可取得，後續本段僅補發布紀錄。
  未 merge 或更新 Hyper-V／GCP。Hyper-V 最近觀測仍為 `19fe20ac17d5`，
  不是本批 candidate。不要從 Git HEAD 推定 VM 正在運行的版本。
- 下一步：依唯一 [VM 操作程序](ssh-vm-deploy.md) 先盤點與備份，再安排更新。
  固定 `TARGET_REF=21ae5b5ec051da95d963fd03ef357bf190a04e6e`；不要以後續文件提交重建另一個 app tag。
  新版公司設定可由 Administrator／System Manager 面板操作，既有正確設定不必重設。
- 以下為歷史 checkpoint，以本節為目前狀態入口。


## 2026-10-02：目前開發 — 分析入口一致化與公司設定面板

- 分支 `codex/analysis-scope-settings`，基底 `1cbd5c7`；本批候選由本節所在提交固定，尚未發布；完整 SHA 由 `git log` 取得。
- Analytics 摘要／圖表改用與明細相同的 Self／Team／Organization 授權範圍。
  管理角色可查公司全員（含離職）；摘要仍單選員工，明細維持員工／部門多選。
- 新增 `RPM Worklog Settings` 管理面板，只供 Administrator／System Manager 使用；
  不要求管理員有 Employee。沿用 `site_config.json` 的 `rpm_worklog_company`，無第二份 DB 設定。
  公司必須存在；有競態檢查、檔案鎖、原子寫入及設定快取清除。
  不自動授予角色、不變更 Employee，公司分析仍受既有公司／Employee 授權約束。
- 本地 8086 已備份後套用這批指定檔案及限定 installer；不是完整 image 部署。
  備份位於此 worktree 的 ignored `.local/scope-settings-before/`。
  未把另一分支的工時修改帶入此 Git 分支。
- 測試：analysis、reports、worklog settings、target summary 四組 PASS；兩份 JS syntax PASS。
  覆蓋公司隔離、離職／空部門、管理角色不含員工角色、Log／Entry 對帳、越權、
  設定管理權限、無 Employee 管理員、無效公司、過期修改、寫入失敗及其他設定保留。
  本地新面板安裝及重複安裝成功；diff whitespace check 通過。
- 瀏覽器：以現有管理角色查公司每日工時，2026-09-01～10-02 得 16 張、37.229h。
  使用者已於 2026-10-02 確認 RPM Worklog Settings 操作驗收通過。設定寫入自動測試使用隔離暫存檔。
- 下一步：固定本批候選，執行完整 image 安裝／更新驗證；通過後再準備 VM 交接。
  不可直接用未提交工作目錄更新 VM。唯一 VM 更新程序仍是 [操作程序](ssh-vm-deploy.md)。
- 部署觀測補記：先前 SSH 盤點 Hyper-V 為 `19fe20ac17d5` image／應用提交，
  使用者隨後回報公司設定完成、重新登入可查公司全員。這是當時觀測，非本候選已部署證據。
  本批未改 Hyper-V／GCP；候選可本地提交，未 push、merge。
- 以下為歷史 checkpoint；當時的「VM 未更新」或「摘要未接公司範圍」不代表現在開發狀態。

## 2026-10-02：公司分析已驗收、分支已推送，待 VM 更新

- 固定應用候選：`19fe20ac17d5a0d0480268e1d7eda3486f1f23ed`；分支
  `codex/worklog-management-analysis`。後續驗證腳本／文件提交不改應用 image。
- 完整 image 新站安裝、`54b9d95` 舊站 backup → update/migrate → verify 均通過。
  含九服務穩定性、資料／附件指紋、28 欄 CSV/XLSX、權限與 HTTP 登入驗證。
  [完整證據、限制及驗收步驟](analysis-release-validation-2026-10-01.md)。
- 8086 仍是局部覆蓋驗收環境；分析六檔 hash、Client Script 與 PS00010 公司 scope
  已核對一致。隔離測試 project 已停止。Hyper-V／GCP 未更新，未 merge。
- 2026-10-02 已 push 至 origin，`git ls-remote` 確認首次交接提交
  `9e75ffb7ded319fed3df9a3d9846e41c044738d7` 可取得；本段後續僅補發布觀測紀錄。
- 使用者於 2026-10-02 回報「驗收操作確認」；記為本批本地操作驗收通過，
  不推定已另行完成所有安全測試或正式環境驗證。
- 發布方式：保留獨立 `codex/worklog-management-analysis` 分支，不合併其他工作分支；
  VM 固定使用上述應用 SHA（`TARGET_REF=19fe20ac17d5a0d0480268e1d7eda3486f1f23ed`），
  build 產生 `rpm-worklog-vm:19fe20ac17d5`。後續文件提交不改已測應用程式碼。
  遠端是否已可取得須用 `git fetch origin --tags` 與 `git rev-parse --verify` 確認。
- 下一步：核對目的 VM 的實際 image、公司設定、
  管理 Employee／角色及備份，依唯一 [操作程序](ssh-vm-deploy.md) 更新。
  不能直接把此候選當成 Hyper-V／GCP 已部署版本。
- 下方各日期段落是當時 checkpoint；「未提交／待驗證」不再代表本批目前狀態。

## 2026-10-01：目前開發 checkpoint（未提交／未發布）

- 目前分支：`codex/worklog-management-analysis`，基底 `54b9d95`；候選仍是工作目錄變更，
  尚無可供 VM 更新的固定 candidate commit/tag。
- 使用者已回報本地公司分析與員工／部門多選操作確認；這是該操作範圍的驗收，
  不等於正式 VM 部署、完整權限稽核或災難復原驗證。
- 本輪重新執行 analysis、reports、target summary 三組測試，全部通過。
  執行命令見下方 2026-09-30 紀錄；測試資料 rollback，未部署。
- Analysis Contract 已升為長期完成條件；README 與 PR 範本指向同一規則。
- 下一步：保留此候選供提交前審查；發布前須產生固定提交，並在隔離環境以完整 image
  驗證安裝／更新流程。本地 8086 目前是局部程式覆蓋，不能作為完整 image 驗證證據。
- 既有報表共用 Dataset 是後續獨立範圍；原生 0-row export 另支處理。
  本批不合併工時分支、不修原生 exporter、不更新 Hyper-V/GCP。

### 本批 Analysis impact

用途：授權範圍內逐工作列分析與完整匯出。
Dataset：Worklog analysis v1，契約見 [Analysis Contract](WORKLOG_ANALYSIS_CONTRACT.md)。
粒度：一筆工作子列；鍵為 work_log + line_id。
權限：Self／Team 保留既有規則；Organization 使用管理角色、Employee 與設定公司。
分析授權可與原生 DocType 不同，但不新增原始單據編輯／審核／原生匯出權限。
JOIN / 加總規則：子列連母單及目前 Employee；Hours 按子列加總，單數 distinct；
不重複累加母單總時數，Quantity 不跨不同單位／業務意義任意合計。
使用端：明細 dialog、CSV、XLSX；既有摘要 Report 保留原查詢，未新增 Dashboard。
驗證：`scripts/test_analysis_poc.py` 覆蓋授權／越權、JOIN 範圍、分頁與完整匯出；
310 列案例對帳 335.6h，CSV/XLSX 均 28 欄；既有 reports、target summary 回歸通過。
本地多選實測 16 張／26 列／37.229h；完整 image 更新驗證尚未完成。
不納入理由（如適用）：審核事件未 JOIN，以免同一工作列因事件數重複。

## 2026-10-01：分析多選（本地 8086 已套用）

- 員工可依工號／姓名搜尋並複選；部門依授權紀錄的保存值搜尋複選。
  同欄位 OR、跨欄位 AND；CSV/XLSX 使用同一 filters。每欄最多 100 項。
- scope 改變會清空選取；條件改變使舊查詢／下载失效。候選不受日期限制，介面有提示。
- 新增後端多選、去重、越權排除、候選隔離、工號／姓名、歷史部門與下載集合測試；
  analysis 和既有 reports 回歸通過，JS syntax 與 diff check 通過。
- PS00010 瀏覽器實測選 J250301 + T181001 與兩部門，2026-09-01～10-01 得到
  16 張／26 列／37.229h。僅本地更新，Hyper-V/GCP、Frappe exporter 未改。
- 修正分析入口 DocPerm 的 Frappe 預設 write/create：明確關閉管理角色入口寫入，
  原始 Work Log 寫入權限從未新增。未 commit/merge/push。

## 2026-09-30：公司分析候選（僅本地 8086 已套用，未發布）

- 分支 `codex/worklog-management-analysis`，基底 `54b9d95`；獨立 worktree，沒有帶入
  `codex/reported-hours-reference` 未提交的工時修改。下方既有環境觀測仍是舊觀測。
- 已完成測試／[資料契約](WORKLOG_ANALYSIS_CONTRACT.md)、Organization scope、逐工作列
  analysis service、管理角色初始化、Analytics 明細 dialog、CSV/XLSX 完整下載。
- 後端 `analysis.query` 提供 28 欄明細與完整篩選總計；Self／Team 保留舊語意。
  既有摘要報表仍使用原查詢；不宣稱所有消費端已完成一致化。
- 測試：`python scripts/run_analysis_checks.py rpm-work-target-phase1-backend-1
  scripts/test_analysis_poc.py scripts/test_reports_poc.py scripts/test_target_summary_poc.py`
  全數通過。以獨立 Python 程序載入候選 scope/analysis，資料庫 fixture 最後 rollback；
  測試模擬 session roles，未指派實際使用者角色。沒有替換容器程式或部署。
- 2026-09-30 使用者授權本地驗收後，僅複製 scope/analysis/analysis_export/analysis_ui
  與 analytics.js/analysis.js 到 8086 backend；執行限定的 analysis_ui.install 並重啟 backend。
  不是整個分支 image 重建；原容器既有其他候選修改保留。Hyper-V/GCP 未修改。
- 本地 Company 已核對並設定「均輝企業股份有限公司」；使用者指定 PS00010
  (ps00019@outlook.com) 加入管理角色。實際公司查詢 2026-09-01～30：16 張、26 列、37.229h。
  rpmjaxadmin 沒有 Employee 對應，未豁免限制或替它建立對應。
- 瀏覽器以現有普通員工 session 驗證：本人 5 張／8 列／18h，CSV 和 XLSX 實際下載
  均 8 列、28 欄、18h。公司角色後端已驗證，PS00010 瀏覽器驗收待使用者進行。
- 本地更新前備份：`C:/Users/PS00010/Documents/ChatGPT/erpnext-rpm-backups/local-analysis-20260930/`
  包含 app-before 與 20260930_123004 frontend 資料庫／檔案備份。未 commit/merge/push。
- 下一步：使用者本地驗收，再安排既有報表共用查詢。原生 0-row export defect 另支處理。

## 以下為 2026-09-22 歷史交接基線（非目前開發下一步）

更新日期：2026-09-22。唯一「目前狀態」入口；實際主機狀態須依 [操作程序](ssh-vm-deploy.md) 重新讀取。未取得部署證據，不能標記部署完成。

## 版本位置

| 身分 | 固定版本 | 意義 |
|---|---|---|
| 最近發布標籤 | release/worklog-2026-09-21 → e530d84985e268d23437901f53a81d74d533438e | 通知／目標刪除版本；具隔離升級、九服務及 HTTP 檢查紀錄，不等於每台 VM 正在使用 |
| 下一候選程式版本 | 13d5689ffa1d9f02a57e2c3f9af8377b8495728c | 含後續側欄、物料、手機卡片、右欄及翻譯；尚未建立新 release tag |
| 開發位置 | codex/work-target-phase1 | 會移動，不作部署版本承諾；文件提交可能比候選程式 SHA 新 |
| master | 本次盤點為 625514b | 舊版本，不用 master 名稱推定最新或正式 |

## 環境：最後觀測，不是即時狀態

| 環境 | 最後已知狀態 | 證據／限制 |
|---|---|---|
| 本地 8086 | 候選 13d5689 的翻譯已部署、翻譯字典檢查通過 | 開發操作紀錄 2026-09-22；dev image tag 可變，未作完整發布重驗 |
| Hyper-V | Git HEAD 13d5689；運行 rpm-worklog-vm:faa506b1373e | 操作者於本次交接前貼回 status，九服務在運行、DB/backend healthy；回報未附主機採集時間。後續 build/update 指令已提供，但未收到完成證據，現在版本未知 |
| GCP | 625514b3b806 新站部署與 HTTPS login 成功 | [操作者實測紀錄](gcp-cyberpanel-deployment-2026-09-21.md)，非本次重新驗證；目前不在操作範圍 |

## 最近完成與驗證層次

- 發布版本：通知導向唯讀紀錄、原審核操作、未關聯目標刪除；[發布檢查與界線](release-candidate-2026-09-21.md)。
- 候選 UI：物料確認替換／鍵盤候選、手機卡片、雙欄版面、個人右欄切換。操作者回報操作尚可；[批次紀錄](ui-update-2026-09-22.md)記錄測試範圍。双欄最終版未有獨立完整驗收矩陣。
- 側欄：修正新舊 Workspace 共存及桌面導向；有程式測試，最終刷新回歸仍需明確人工確認。
- 翻譯：In Progress→進行中、Completed→已完成、Blocked→擱置；13d5689 已納入 Git，本地翻譯字典確認，Hyper-V 畫面未確認。

## 正在做／未完成

正在做：將維運狀態與操作程序集中到 repository，先完成交接基線，不新增業務功能。

尚缺：Hyper-V 更新後證據；候選整批九服務／HTTP及操作重驗；完整離機資料災難復原；正式負載；GCP WebSocket/憑證續期等獨立驗證。新站重建、既有局部 restore 不等於完整 DR。

延期：自動刷新查詢頁低優先級；數量進度、完成率、自動結案暫不開發；Work Target 狀態翻譯待處理。決策與需求背景見 [backlog](requirements-backlog.md)。

## 唯一建議下一步

**先依操作程序的「唯讀盤點」取得 Hyper-V Git／設定／實際映像三者。** 不假設上次更新完成：

- 若仍運行 faa506b：依既有站更新程序，在備份與維護窗口準備妥當後套用候選 13d5689。
- 若已運行 13d5689：不重跑 init/update，先 verify 與畫面驗收，回填證據。
- 若服務異常或有混用映像：先保存 logs，不盲目重建或回滾。

## Checkpoint 與狀態更新規約

每批收尾更新本頁，證據留在既有交付紀錄，不另開平行狀態文件。最少記錄：候選 SHA、完成範圍、自動測試、使用者驗收、未完成、下一步。commit 後 push，確認遠端 SHA；不在本頁寫入包含本頁自身提交的自我引用 SHA。

環境回報格式（置於上表或相關既有交付紀錄）：環境別名、採集時間/時區、操作者、Git SHA、設定目標 image、實際各服務 image ID、備份批次/離機確認、migration 結果、verify 結果、人工驗收與未完成。缺任何證據如實寫未確認；不提交 secrets 或原始私人輸出。

`planned`、`implemented`、`tested`、`accepted`、`observed running` 分開表達；「給過命令」不代表已執行。「stable」只限註明的驗證條件。
