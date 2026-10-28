# Commit B exact staging plan — 2026-10-28

狀態：僅文件與計畫；未授權/執行 staging、commit、push。

## 前提與目的

- Worktree：`erpnext-rpm-management-analysis`；branch：`codex/my-work-log-calendar-poc`。
- HEAD：`778ebe49cbeaa5364abc79070bba2c037629f692`（Commit A）；2026-10-28 index 空白。
- 目的：原本有權修改本人的員工在 Draft/Pending Review/Returned 可編輯，普通保存保持狀態；Approved 普通 parent/child 寫入凍結。既有 review action 與授權不放寬。
- 開始 staging 前重查 HEAD/index/diff；若與此範圍不符停止回報。不得整批 git add，不用歷史 patch 直接套入。

## Whole-file candidates

以下路徑均相對 repository root；已檢查 HEAD 至 working tree 的功能邊界。

| 檔案 | 納入的完整邏輯變更 |
| --- | --- |
| apps/rpm_worklog/rpm_worklog/review.py | Approved-only parent 鎖、require_unapproved/protect_line、persisted parent 檢查與鎖定、parent save 的 Approved child identity 防護 |
| apps/rpm_worklog/rpm_worklog/public/js/employee_review.js | Approved-only readonly 與提示；無 write 不 enable_save |
| apps/rpm_worklog/rpm_worklog/public/js/entry_time.js | rpm_preview_entry_time 只排除 Approved；無排列改動 |
| apps/rpm_worklog/rpm_worklog/public/js/mobile_entries.js | rpm_render_mobile_cards 的 locked 只以 Approved 或無 write 判斷；A 的 Target conditional pair 已在 HEAD |
| scripts/test_review_poc.py | Pending 保存改為成功且維持 Pending；輸出文字相應更新（本次未獨立重跑） |
| scripts/test_review_editability.py | 狀態、parent API 編輯、total/history、transition、原授權與 stale regression |
| scripts/test_review_security.py | direct child/parent bypass 防護與資料不變矩陣、原角色權限 |
| scripts/test_review_ui.cjs | 四狀態 × write 0/1、readonly/save/resubmit/提示 |
| scripts/test_review_components.cjs | B-only mobile、五處物料狀態 gate、起訖時間 preview |
| docs/review-editability-20261020.md | audit、修正、測試界線、本地 integration、10-27/28 驗收及獨立 UI 待辦 |
| docs/commit-b-staging-plan-20261028.md | 本精確分組與執行前提 |

## Hunk-level candidates

### hooks.py

只選 doc_events 新增 `RPM Work Log Line` 區塊，共 before_validate/on_trash 指向 `rpm_worklog.review.protect_line`。排除 app_include_js 的 Calendar asset 與 override_whitelisted_methods。

### item_picker.js

只選以下五個 predicate，將 Pending Review/Approved 集合改為 Approved 單一狀態：

1. refresh 中 work_item 輸入候選的 guard。
2. rpm_material_toolbar 的 locked。
3. search_item 入口 guard。
4. clear_item 入口 guard。
5. rpm_choose_item 的 valid。

第 3、4、5 處與非 B 修改共用 diff hunk，不能整個 hunk staging；需 split 或編輯 index patch，只保留 predicate。尤其 clear_item 必須保留 HEAD 的「解除關聯但保留內容」與 alert；rpm_choose_item 必須保留 HEAD 的確認/取消與原內容比對；form_render、按鈕文案、work_item 清除 metadata、水平排列及刪除確認流程全部排除。這可用 index patch 安全分離，不需改寫 working-tree 原檔。

### docs/PROJECT_STATUS.md

只選 `2026-10-28：Commit B 本地人工驗收完成，待精確 staging` 章節，至下一個「物料操作簡化與列編輯排列」標題前為止。上方 identity、下方 material、Calendar、舊 VM 驗收等未提交段落一律排除；文件頂部多功能段落若落在同一 hunk，需手動選段，不整塊 staging。Commit A 原章節保持 HEAD。

## Explicit exclusions

- identity.js；calendar.py、work_log_calendar.js 及兩份 Calendar tests。
- test_item_picker_actions.cjs（混合 refinement），item_picker 除五個 gate 的全部修改。
- requirements-backlog.md 全部剩餘 diff；PROJECT_STATUS 的其他功能段落。
- Calendar、Material clear/confirm/layout、time layout、Activity Type link restriction、單列/複選、Continuation、Target 名稱匯出、schema/migration、KPI/Analysis contract 修改。
- 通知與 stale 未保存畫面的 UI 待辦只記錄觀察，不實作修正。
- `.local/` 備份/證據保留本機，不 stage（包含 site config 與資料備份）。

## 驗證證據及 staging 後檢查

已完成：隔離 B-only test_review_security.py/test_review_editability.py、test_review_ui.cjs/test_review_components.cjs、原 test_material_target.cjs；正式 8086 hooks 與 rollback smoke；人工 stale 跨瀏覽器、Approved desktop/mobile、主管唯讀 viewer。細節與限制見 review-editability 文件。

獲准 staging 後：

1. 檢查 cached diff --check 與完整 cached diff，確認只含上列變更。
2. 由 staged snapshot 建立隔離測試來源，不直接拿混合 working tree 宣稱 B-only；執行 UI/components/material tests。test_review_poc.py 未重跑的限制繼續明列，除非在適合 fixture 真正執行成功。
3. hooks 只有 Line 兩個 registration，item_picker 只有五個 predicate；無 Calendar override、無新增 schema。
4. 比對 staging 前後 working-tree 檔案 hash，確認其他功能完整保留；只改 index。
5. 回報 staged snapshot 與測試，再等待 commit 授權。

## 結案與後續 base

目前沒有已知 B 功能驗收 blocker；staging 後精確 diff 與測試仍是必要關卡。完整多連線壓測、non-Approved direct child total 重算、全量 Analysis 匯出 reconciliation 未完成/不在本次範圍。

A + 精確完成的 B 可作為 Continuation 已確認的 dormant/review 前置規則基線；不表示混合 working tree 已乾淨，也不授權建立 branch 或實作 Continuation。Calendar、Material refinement 等可留作其他提交，不是此 base 的必要條件。
