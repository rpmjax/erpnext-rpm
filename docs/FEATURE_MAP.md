# RPM Worklog — Feature Map

基線：`18b7186d1f34302ca14ca24da1a8eb437c940ae2`（2026-10-30）。
本頁是閱讀入口，不是 API reference；驗收、NOT TESTED 與環境證據見
[PROJECT_STATUS](PROJECT_STATUS.md)，分析規則見 [Analysis Contract](WORKLOG_ANALYSIS_CONTRACT.md)。
Active 表示已提交並有使用入口，不表示每個 VM 已部署目前 HEAD。

## 系統目的與功能

員工自主申報工作內容與工時，主管檢視、退回或核准，並依授權查詢與匯出保存資料。
不是考勤、薪資或 KPI 系統；核准不等於主管保證申報內容或工時絕對真實。

| 狀態 | 功能／入口 | 主要實作（app 目錄下） |
|---|---|---|
| Active | 我的工作紀錄 List／Form；同日允許多張 | `bootstrap.py`、`rules.py`、`queries.py`、`public/js/defaults.js` |
| Active | Work Log Line：作業類型、文字、結果、數量、工時、備註 | 母單 `lines` Table；`rules.py`、`public/js/mobile_entries.js` |
| Active | 姓名／工號顯示；普通使用者不顯示 Activity Type 前往按鈕 | `identity.py`、`public/js/identity.js`；前往限制僅 UI，不是後端權限 |
| Active | 送審、退回、再次送出、核准、歷程、列表批次送審 | `review.py`、`public/js/employee_review.js`、`public/js/bulk_submit.js` |
| Active | 直屬員工唯讀 viewer 與 review action | `queries.team_summary`、`public/js/team_review.js` |
| Active | 選填物料搜尋／選取、直接改字解除關聯、單列清空 | `items.py`、`public/js/item_picker.js`；不影響其他列或事實欄位 |
| Active | 選填開始／結束時間換算工時 | `entry_time.py` 與同名 JS；同日、非計時器、缺一端保留手填工時 |
| Active | 三種既有報表、單員工工作時間分布 | `reports.py`、`activity_distribution.py`、`public/js/analytics.js` |
| Active | 工作明細分析／CSV、XLSX 匯出 | `analysis.py`、`analysis_export.py`、`public/js/analysis.js` |
| Active | Review 站內通知、側欄導航、管理員開通／公司設定 | `notifications.py`、`access.py`、`settings.py` 及對應 JS；通知面板仍有已知 UI 問題 |
| Dormant | Work Target 普通日常入口預設關閉 | `target_workflow.py`、`targets.py`、`targets.js`、`target_summary.js` |
| Dormant | 單位操作與數量追蹤 checkbox | 欄位與歷史值保留；數量本身仍可填寫 |
| PoC | Calendar：本人 List → Dialog → FullCalendar | 本基線外的 **uncommitted** `calendar.py`／`work_log_calendar.js` 與 hooks diff；不是 HEAD 功能 |
| Planned | Work Log Continuation | 尚無 chain／continued_from implementation；不可把 legacy In Progress／Blocked 自動當成待續 |

Work Target 是 **Dormant，不是 dead code**：DocType、`Line.work_target`、歷史關聯、
原有權限、驗證、匯出／分析 contract 仍存在。`rpm_worklog_targets_enabled=1` 可重新開啟 UI。
Dormant 不表示 Target 全面唯讀，也不代表刪除資料。

Calendar 與 Continuation 目前暫停開發。Calendar dirty PoC 不屬任何已提交基線；
Continuation 尚須以獨立設計確認資料模型與 tracking 邊界。

## Runtime model

```text
app/public/js source
    → setup.install / 各功能 installer
    → 資料庫 Client Script
    → Frappe metadata／browser 載入
```

Git source 更新 **不代表 DB Client Script 或 browser 已同步**。
大部分 Form／List JS 由 installer 寫入 DB，不靠 `doctype_js`。
Analytics Client Script 合併 `analytics.js` 與 `analysis.js`。
HEAD 的 `app_include_js` 只有 `sidebar.js`；Calendar asset／override 仍是未提交差異。
Custom DocType 由 `bootstrap.py`、`setup.py` 與各 installer 建立／調整，並非標準 doctype JSON 目錄。
`after_install`／`after_migrate` 會呼叫 setup；setup 有 metadata 與資料補值副作用，不是純 UI refresh。

## 三個 backend invariant

1. **Review／Approved freeze**：Draft、Pending Review、Returned 依原 write permission 可修改；
   普通 save 保留 review_state。Returned 須明確 resubmit；Approved 拒絕普通 parent／child
   save、insert、delete，並防止偽造 child ID 搬移。`review.py` 的鎖／版本檢查、
   Document hooks 才是保護，UI readonly 不是唯一防線。review_state 不等於 docstatus。
2. **Authorization scope**：`scope.py` 由目前 session 解析。
   Self 要求唯一 Active Employee、Pilot、employee AND owner；Team 是目前 Active 直屬；
   Organization 要求 Management 角色及設定公司。分析讀取不授予普通 edit 或 review 權限。
   前端 filter、URL 與原生 get_list 權限不能代替 business scope。
3. **Analysis grain**：一筆 Work Log Line 一列；日期篩選及權限先限制 source。
   不因 JOIN 重複 Hours，不能展開子列後重複加總 parent total_hours。
   匯出共用 dataset，不重新推算歷史工時；Work Target ID 等保存欄位不因 dormant 消失。

## 建議優先閱讀的 10 個檔案

以下 app 路徑均相對 `apps/rpm_worklog/rpm_worklog/`。

1. [PROJECT_STATUS.md](PROJECT_STATUS.md)：實際 checkpoint 與驗收界線。
2. [WORKLOG_ANALYSIS_CONTRACT.md](WORKLOG_ANALYSIS_CONTRACT.md)：授權、grain、匯出與 reconciliation。
3. [hooks.py](../apps/rpm_worklog/rpm_worklog/hooks.py)：註冊入口；工作樹可能另含 Calendar diff。
4. [bootstrap.py](../apps/rpm_worklog/rpm_worklog/bootstrap.py)：模型、原生權限與 managed site。
5. [setup.py](../apps/rpm_worklog/rpm_worklog/setup.py)：metadata／Client Script 安裝順序。
6. [review.py](../apps/rpm_worklog/rpm_worklog/review.py)：狀態與 parent／child freeze。
7. [rules.py](../apps/rpm_worklog/rpm_worklog/rules.py)：工時、數量、本人與保存驗證。
8. [scope.py](../apps/rpm_worklog/rpm_worklog/scope.py)：Self／Team／Organization。
9. [analysis.py](../apps/rpm_worklog/rpm_worklog/analysis.py)：dataset 與 JOIN。
10. [item_picker.js](../apps/rpm_worklog/rpm_worklog/public/js/item_picker.js)：非同步候選與單列操作。

## 測試與歷史邊界

- `scripts/test_items_poc.py`、`test_entry_time_poc.py` 已對齊 Pending／Returned 可修改、Approved 凍結；
  `test_inline_item_poc.py` 對齊目前 work_item 可見可編輯／item_code 唯讀 metadata。
  它們是有既有帳號、主管、Item／UOM fixture 前提的 frontend PoC rollback 測試，不是任意站通用套件。
- `test_review_security.py`／`test_review_editability.py` 使用獨立 release fixture；
  Node `test_review_ui.cjs`／`test_review_components.cjs` 是 harness，不等於 browser acceptance。
- Material harness：`test_item_picker_actions.cjs`、`test_material_target.cjs`。
  後者 target 指操作工作列，不是 Work Target。
- `test_team_viewer_poc.py`、`test_worklog_rules_poc.py` 依賴 legacy DB Server Script；
  目前不能當作現行 `queries.py` API 完整證據。本次不重寫。
- `test_review_poc.py` 選第一個 Manager Pilot，未確認其為所選員工的直屬主管；
  本地 fixture 不符會被正確拒絕，不應放寬 production permission 讓測試通過。
- 舊 `configure_*_poc.py` 可建立 DB Server Script；setup 明確停用舊 validation script，
  但其他舊站 script 是否仍啟用須查 runtime。沒有靜態 call site 不代表 dead code。
- `rules.py` 的 Server Script 註解屬歷史描述；現行主要路徑是 review app hook 呼叫。
- 保留既有 NOT TESTED／residual risk：特權角色 Activity Type 實機、部分 Material 狀態 browser、
  narrow 完整 save、真正多連線競爭、Target 本體原生 round-trip。
  non-Approved direct child save 的 parent total_hours 重算亦未解決。
- 單列／複選操作混淆、通知 badge／空面板、舊編輯頁未保存列需 Form Refresh，均非本次 stabilization 修正。
