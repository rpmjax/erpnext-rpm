# Daily Work Log review 編輯規則（2026-10-20）

## Audit

- `review.validate` 是 Daily Work Log `before_validate` hook。原本依資料庫舊狀態拒絕 Pending Review、Approved 的普通 save，包含 child Line；Draft、Returned 可保存且不可私改 review_state/return_reason。修改時間與 row lock 防止 stale save/review 覆寫。
- `employee_review.js` 原本鎖 title/work_date/lines 並 disable_save；item_picker、entry_time、mobile_entries 另有相同狀態限制。這些限制與後端原規則一致，未發現此路徑僅前端鎖定的缺口。
- 本地實際 metadata：is_submittable=0、track_changes=1。System Manager read/write；RPM Work Log Pilot read/write/create + if_owner。舊 RPM Work Log Validation Server Script 已 disabled，由 app hook 接手。
- `rules.validate_data` 驗 Employee.user_id 為目前使用者（Administrator 原有例外），並執行 hours、total、quantity、物料及既有 Target validation。原 owner DocPerm 未改。
- `transition` submit 要 write permission、本人有效 Employee、Draft/Returned、有效主管；approve/return 要主管角色、有效直屬關係、Pending Review、expected_modified。API 只寫狀態，不接受內容。既有 return reason 必填、通知及不可修改 review history 保留。
- Administrator 原本也受 review.validate 的狀態凍結限制；沒有新增 bypass。System Manager 原權限未變，非 Administrator 仍須通過本人 Employee 檢查。
- 上述原結論只適用 parent save/API；2026-10-22 實證 direct child save/insert/delete 可繞過 parent validation，詳見下方修正。維護端直接 SQL/db_set 並不是普通 Document save，不新增或擴充此能力。

## 最小變更

- review.py：只有 Approved 拒絕普通 save。
- employee_review.js：只有 Approved 鎖定，新增簡短唯讀提示；不替沒有 write permission 的使用者 enable_save。
- item_picker.js、entry_time.js、mobile_entries.js：只保留 Approved 狀態鎖。
- Draft/Pending Review/Returned 普通保存均保持原狀態；Returned 仍由既有 submit 再次送出。
- 不改 docstatus、schema、migration、review action、read scope、Work Target 或 Calendar。
- 原生 track_changes 歷程維持；不新增 revision 系統或重新送出紀錄。
- 核准只表示主管已檢視並同意此版本為完成的工作紀錄，不代表考勤、薪資、績效或工時精確性認證。

## 證據

- 隔離 Frappe 16.33.0 / MariaDB fixture：`test_review_editability.py` PASS。透過 frappe.client.save 驗證 parent/child 編輯、狀態及總工時、四段 transition、管理角色/主管普通 save 拒絕、偽造狀態、工時超限、stale review、Approved 本人與 Administrator 保存拒絕、review events 只有四次 transition；最後 rollback。
- `test_review_ui.cjs` PASS：四種狀態 Form/grid readonly、save、再次送出及 Approved 提示。
- 先前 `test_item_picker_actions.cjs` PASS 屬混合 refinement 證據，不作為 B-only 通過依據，也不納入 Commit B；舊 test_review_poc.py 預期改為 pending 可編輯，當時未另跑該舊腳本。
- `git diff --check` PASS。未重新跑完整 read-scope matrix；read-scope/分析查詢無修改。
- 僅本地 8086 更新 review.py 與四個既有 Client Script；備份 backend `sites/frontend/private/backups/review-editability-20261020/`。Work Log、Line、Review Event、DocType、DocField、DocPerm 前後指紋一致。未 migrate、未更新 VM、未 commit/push。

## Browser manual acceptance checklist

- 本人 Draft 改文字/工時並保存，再送出。
- 本人 Pending Review 改主檔、工作列、物料及起訖時間並保存，仍為 Pending Review。
- 主管退回後本人編輯保存，仍 Returned；再次送出回 Pending Review。
- 主管核准後本人重新載入：提示唯讀、欄位不可編輯、無普通保存能力。
- 另一員工、主管及 Management 不可普通編輯此人的內容；主管既有核准/退回功能正常。
- 手機卡片在 Pending/Returned 可編輯、Approved 僅查看。
- 若主管核准時員工仍開舊頁，保存必須被拒絕並要求重新載入。
- 分析/匯出讀取最新已保存 hours；不要把未保存輸入當分析結果。

## Analysis impact / remaining

用途：僅變更編輯時機。Dataset、grain、欄位、JOIN、aggregation、使用端及 read scope 不變；review_state 仍為分析維度。不新增 JOIN，因此沒有新的重複列或工時倍增路徑。本輪未跑完整匯出 reconciliation。

現有 UI「待審」對應內部 Pending Review（本需求的「待確認」）；本輪未全站改翻譯。原生修改歷程、既有必填退回原因與通知沿用，未新增。最新人工驗收結果見下方 2026-10-28 結案紀錄；前述 checklist 不代表每項均已人工逐一重測。

## 2026-10-22：Approved direct child security fix（未部署、未 staging）

### 修正前實證

隔離 `analysis-fresh.internal`，Frappe 16.33.0，正常 owner submit → manager approve。Owner 與 Administrator 都能用 `frappe.client.save` 的實際 POST RPC dispatch 或 child Document.save，把已核准 Line hours 從 1 改為 3；重新查 DB／載入 parent 均確認 child=3、parent 仍 Approved 且 total_hours=1。這不是僅 API response 推論；交易內確實寫入，測試刻意不 commit。

兩種角色 direct Document.insert 及 client.save(new child) 均可加入第三列，Document.delete 可從兩列刪至一列。client.insert／client.delete／child set_value 因回到 parent.save，原本即被 ValidationError 拒絕。每次測試 savepoint rollback，最終 fixture rollback，未動本地 8086。

### 最小防護

- `require_unapproved` 共用資料庫 Approved 判斷；呼叫前取得 parent FOR UPDATE 鎖，沒有角色 bypass。
- `protect_line` 以 child.name 讀取 DB persisted parent/parenttype/parentfield；檢查原 parent，也檢查 incoming 合法 parent。payload 偽造關聯不會跳過原 Approved parent。取得 parent 鎖後重新以 locking read 核對 persisted relation，若關聯已改變則拒絕。
- Line hooks：`before_validate` 防 direct save／insert；`on_trash` 防實證可達的 direct Document.delete。原生 client insert/delete/set_value 的 parent 路徑繼續使用 parent validation。
- Parent save 不會逐筆執行 child Document hooks，因此 parent.validate 也對各 Line 的 persisted identity 執行相同防護，禁止把 Approved Line ID 搬到另一張可編輯紀錄。新 parent insert 會由 Frappe 重新產生 child ID，實測原 Approved Line 不變；這種合法複製保留。
- 保留原 write permission 與 Employee 檢查。合法 Draft/Pending/Returned parent-based 新增／修改／移除 Line 不被誤鎖。沒有 schema、migration、Analysis、Target 或 Calendar 修改。
- 不處理 non-Approved direct child save 不重算 parent.total_hours 的既有一致性問題；測試刻意確認這個範圍界線，不能宣稱 direct write 全部語意已修正。
- 一般 Document 路徑的鎖由交易持有；框架 direct delete 可能先鎖 child，再進 on_trash。未聲稱排除所有多連線 deadlock；DB 鎖衝突應失敗／rollback，不能以略過檢查重試。可信維護 SQL/db_set、明確跳過 hooks 的維護旗標不屬一般 API 保證。

### 本輪 regression matrix 與證據界線

- `scripts/test_review_security.py`：Approved parent API、child via parent、owner/Admin direct child RPC/Document save、set_value、direct insert/new-child save/client.insert、direct delete/client.delete 全部拒絕；每次拒絕立即比較四張業務表資料，不只檢查 exception。
- parent/parenttype/parentfield 偽造均拒絕；owner 錯誤 type/field 可先被 PermissionError 拒絕，Administrator 則由 ValidationError 防護拒絕；搬移至另一既有 parent 同樣拒絕。
- Draft/Pending/Returned parent 合法 edit/add/remove 通過且保持狀態；Returned 必須 explicit submit。另一普通 Pilot、Manager、Management 分別以精確測試角色確認 parent/child 保存拒絕，Management review 也拒絕。
- stale sequence：owner 保有舊 parent/child payload，manager approve 後，parent 被 TimestampMismatchError 拒絕、child 被 Approved ValidationError 拒絕，DB 未改。這是實際順序情境，不是兩個資料庫連線同時執行的壓力測試。
- `test_review_editability.py` 重新通過：狀態、hours/total、review events、偽造狀態、超限、review action 與 stale review；不將這個舊測試單獨稱為 direct child protection 證據。
- `test_review_ui.cjs` 擴充四狀態 × write 0/1；title/work_date/lines、save、resubmit、intro 都有斷言；無 write 不會呼叫 enable_save。這不代表自訂 script 本身負責全部 Frappe 欄位授權。
- `test_review_components.cjs` 在 B-only snapshot 通過：mobile locked/add 按鈕、五處 item picker Review-state gates、entry-time preview。快照 item_picker 由 HEAD 僅改五個狀態判斷，未帶 refinement；既有 `test_material_target.cjs` 也通過，保留原確認／取消語意。
- 候選 review.py 與實際 hooks 的 B-only 選段只載入隔離 process，未替換已安裝 app；RPC 經 whitelist/method dispatch，未測 HTTP transport/session。最終 rollback 四表指紋相同：`b8b4025e4bd3687f273ba8705b47f67c5a4255488138d9b41b8c31f71a00e0fa`。
- 本機 ignored 證據：`.local/commit-b-security-20261022/`（runner、B-only UI snapshot、security/editability 輸出）。隔離環境曾出現 DB 啟動連線失敗，DB 可用後重跑通過；連線失敗不列為安全測試通過。
- 尚未驗證：正式安裝 hook 的 HTTP/browser 整合、多連線競爭；既有 test_review_poc.py 本輪未重跑。人工驗收仍待後續核准套用 sandbox，不以先前混合環境的驗收代替。

### Commit B staging 邊界

Whole-file candidates：review.py、employee_review.js、entry_time.js、mobile_entries.js、test_review_poc.py、test_review_editability.py、test_review_security.py、test_review_ui.cjs、test_review_components.cjs、本文件。

Hunk-only：hooks.py 只取 Line before_validate/on_trash；item_picker.js 只取五個 Review-state predicate；PROJECT_STATUS 只取 Review editability 段落。requirements-backlog 剩餘 diff 是 Calendar，排除。其餘 Calendar、物料清空／確認／layout、identity 連結限制、Continuation、匯出名稱需求均排除。本輪未 stage／commit／部署。

## 2026-10-28 結案準備：本地 integration 與人工驗收完成

本節更新上述歷史 checkpoint，不代表已 stage 或 commit。

- 2026-10-22 本地 8086 套用 review.py、四份 B-only Client Script、Line before_validate/on_trash；未 migrate。item_picker 使用 Commit A 基線加五個 Review predicates，不含 clear/confirm/layout refinement。既有其他已安裝功能未藉本輪更新，8086 並非只含 A/B 的全新環境。
- 重新啟動後從正式安裝環境取得並實際執行 hooks，沒有 process injection。rollback smoke 通過 Draft/Pending/Returned parent add/edit/remove 與狀態保留、submit/return/resubmit/approve、Approved parent save/direct child save/insert/delete 拒絕及原資料不變。
- 物料關聯保存/解除、起訖時間換算與一般新增通過；四份 DB Client Script 與候選相同，其他 Client Script 未變。UI 四狀態與 write permission 測試、B-only mobile/material/time 元件測試通過。
- SQL gzip、public/private 檔案 tar、site config、原 backend 與 Client Script 已備份並複製至本機 `.local/commit-b-8086-20261022/backup/`。測試回滾後 Daily Work Log、Line、Review Event、Target、DocType、DocField、DocPerm 七組指紋不變；此證據指套用測試時點，不是宣稱後續人工編輯未改資料。
- 使用者依 checklist 完成 Pending/Returned 編輯與 review 流程；10-27 明確確認以不同瀏覽器同時保持員工/主管登入，主管核准後員工舊頁增加第 6 列並保存被 TimestampMismatchError 拒絕。唯讀查 DB：RWL-2026-00038 = Approved、5 列、total_hours 4.66，無「核准後是否鎖定」新增列。表單選單刷新後 desktop 無編輯/增減列能力。
- 2026-10-28 使用者明確回報「mobile 唯讀通過」「主管 viewer 通過」。本輪最小人工驗收完成；不將此視為完整安全攻擊矩陣或全裝置測試。
- 既有 test_review_poc.py 雖已修正 Pending 預期，未單獨重跑；不記為 PASS。完整多連線競爭、全量分析/匯出 reconciliation 仍未測；non-Approved direct child 不重算 total_hours 仍排除。

### 獨立 UI 待辦（不含修正）

1. 通知 badge=1 但面板空白：10-27 以 T181001 查 DB/原後端函式可取得該筆退回通知；瀏覽器取得/呈現原因未確定，不能宣稱通知驗收通過。不修改通知 producer、查詢或快取。
2. stale save 被拒絕後，未保存第 6 列仍留在畫面，使用者稱清除快取/reload 未移除，表單選單刷新後移除並唯讀。DB 未寫入已確認；前端狀態保留的精確原因未定，不新增自動丟棄輸入。

結論：B-only 功能驗收完成、待 staging snapshot 審核；無已知功能結案 blocker，保留上述測試界線。精確分組見 [staging plan](commit-b-staging-plan-20261028.md)。
