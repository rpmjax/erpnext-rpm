# 工作紀錄與翻譯需求清單

> 文件定位（2026-09-22）：下列為歷史需求／交付／驗證紀錄，當時狀態及命令不代表目前狀態。唯一現況見 [PROJECT_STATUS](PROJECT_STATUS.md)；更新 VM 只依 [操作程序](ssh-vm-deploy.md)。

更新：2026-09-09。此清單與 ADR-001、下一輪驗收取代直接往 Timesheet 加欄位的單一路線；歷史實測結論仍保留。狀態不是完成宣告。

## 現行需求索引

- 2026-10-20 決策：暫停 Work Target 一般工作紀錄流程。隱藏側欄、工作列／手機卡片欄位及導航，保留 schema、歷史資料、原關聯、匯入匯出與分析欄位；不 migration。直接網址及 API 維持原授權，Target Form 提示已暫停日常使用。
- 重新啟用：設定 site config `rpm_worklog_targets_enabled` 為 `1`，clear-cache 並重新載入 Desk；無需資料遷移。未設定或 `0` 為停用。
- 2026-10-22 Commit A 人工驗收三項通過，待精確 staging／commit。Export/Import 保留 Target 欄位與舊值：Work Log 原生 CSV 更新及省略 work_target 更新保留關聯；分析 XLSX 含既有參照。Target 本體原生匯出仍有既有權限限制（使用者實測 403），完整 round-trip 未通過，不放寬權限；詳見 PROJECT_STATUS。新增匯出名稱欄不屬 Commit A。
- Analysis impact：用途為 UI exposure 調整；Dataset／grain／授權／JOIN／加總規則均不變；CSV、XLSX、Report、Dashboard 保留原 contract。驗證六表資料／schema 指紋不變、UI 不清除參照及 lifecycle regression；不是移除 Target 分析資料。既有 native export 問題不屬本次修正。

- NAV-01 關聯目標新分頁保留個人側欄：2026-10-08 本地已實作，使用者回報驗收大體符合需求；尚未發布／更新 VM。
- CAL-01：[我的工作紀錄月曆 — PoC](#cal-01我的工作紀錄月曆--poc2026-10-05確認)，2026-11-02 本地核心 browser 與自動測試驗收足夠，待提交；未部署 VM。
- 已實作：UI-01 物料操作前移、UI-02 頁首送審、WF-02 批次送審、CH-01 可設定報表/圖表；下方未勾選為提出需求時的歷史狀態。驗收/部署界線以 PROJECT_STATUS 及其證據連結為準。
- 延期：跨頁自動刷新（低優先級）；數量進度、完成率、自動結案暫不開發。
- 待處理：跨日目標 Open/Closed/Archived 顯示翻譯。
- 工作列結果翻譯已納入 13d5689：進行中／已完成／擱置；環境部署與畫面確認不在本頁重複维护。

## NAV-01：關聯目標新分頁保留個人側欄（2026-10-08）

狀態：獨立導覽修正批次，本地 8086 已實作；使用者於 2026-10-08 回報「驗收完畢大體上合乎需求」。未宣稱完整角色／瀏覽器矩陣通過，尚未發布／更新 VM。

- 本地案例：Daily Work Log 的「前往關聯目標」開新分頁後選到主管側欄，缺少「我的工作紀錄」捷徑。
- 程式證據：targets.js 連結沒有 sidebar 參數；sidebar.js 對 Work Target 未指定優先側欄，可能依候選順序選到主管側欄。
- 最小範圍：個人 Work Log 連結保留個人側欄脈絡；直接開啟 Target 時依目前角色及有效入口選擇，不依任意排列順序；保留新分頁，避免影響未保存輸入。
- 不新增角色、不放寬資料權限；URL/sidebar 參數不是授權來源。
- 驗收：普通員工、主管兼員工、直接 URL、新分頁及 reload；確認可返回「我的工作紀錄」、原分頁未保存內容保留，無權限入口不被誤選。
- 與 Hyper-V 跨帳號主管圖示殘留分開追蹤，不宣稱兩者根因相同或修好其中一項即代表另一項通過。
- Analysis impact：純導覽，不新增業務資料或 Dataset、不改 grain／JOIN／Hours／Quantity／匯出；驗證重點為導航與權限不變。

## CAL-01：我的工作紀錄月曆 — PoC（2026-10-05 確認）

狀態（2026-11-02）：分支 `codex/my-work-log-calendar-poc` 候選已於本地 8086 完成核准範圍的核心驗收及隔離自動測試；待提交，未部署 VM。成功標準是本人紀錄可找到、Calendar 不修改日期、不擴大授權，不是視覺 Dashboard。

### 實作契約與 source audit

- 採方案 C：我的工作紀錄 List 按鈕 → Dialog → Frappe 既有 `calendar.bundle.js` / `frappe.FullCalendar` → `rpm_worklog.calendar.events`。沒有獨立 Page URL 或 DB Page/Calendar View 記錄。
- Frappe 16.33.0 `FormMeta.add_code` 對 Custom DocType 提前返回，無法僅靠 `doctype_calendar_js`；native Calendar 包裝層預設有 editable/select/create/update，故不使用該包裝層，也不註冊 native Calendar/Gantt view。
- Endpoint GET 只接受 start/end（RPC cmd 為傳輸欄位），額外業務參數拒絕。重用 `log_scope('Self')`：啟用 User、Pilot、唯一 Active Employee、parent employee AND owner。並非以原生 DocType get_list 權限推測 Self scope；無 ignore_permissions。
- 日期字串 YYYY-MM-DD，start inclusive/end exclusive，1–62 天；最多 5000 events，超限明確報錯，不截斷。全部 review_state 保留，docstatus=2 排除，與既有 Self predicate 一致。
- Contract v1：start/end/events；event 只有 id/title/start/end/allDay。title 固定「工作紀錄｜文件編號」，不讀取業務 title、Hours、Quantity 或工作內容。event end 為下一天，date-only，不經 UTC 轉換。
- 關閉即銷毀 UI；切月回應有 generation guard，切帳號與關閉後舊回應不能套用。empty、authorization failure、query/network failure 分開顯示，失敗清除舊事件且提供重試。
- Native `frappe.desk.calendar.update_event` 以 app-side override 精準拒絕 RPM Daily Work Log。其他 DocType 直接 import 原 Python function，傳入原 args/field_map；不再次走 RPC dispatch，沒有遞迴。正常 Form save 不受此 override 影響。
- Frappe `handler.execute_cmd` 先解析 override，再 whitelist/HTTP method 檢查；`override_whitelisted_method` 取最後一個 hook。未來其他 app 若覆寫同一路徑，須檢查 effective hook；此防護不攔截可信 server code 的直接 Python 呼叫。
- app asset 掛載列表入口，不覆寫既有 bulk-submit settings；不需同步 Client Script、改 schema 或執行 migration。

### 2026-10-15 自動測試與證據界線

- `scripts/test_work_log_calendar.py`：WSL 隔離 `analysis-fresh.internal`，實際 Frappe 16.33.0 + MariaDB；candidate 僅置於 /tmp 並在測試 process 載入，hook map 僅在 process 內注入。不替換已安裝 app、不啟用 HTTP 上的 candidate。
- PASS：Self AND owner、竄改參數、同日多張、review/docstatus、月/年/閏日與 exclusive end、空期間/DB error、欄位 allowlist、Guest/disabled/no Employee/duplicate Employee/no Pilot、上限明確報錯。
- PASS：實際 handler dispatch 拒絕 Work Log update_event、其他 DocType 委派一次、真實 Event 更新成功、其他 DocType 原權限仍拒絕；草稿正常 Form save 可改日期、Approved 仍鎖定。所有測試資料 transaction rollback。
- `scripts/test_work_log_calendar_ui.cjs` PASS：禁止寫入 options/handlers、Form URL、empty/error/401/403、過期/關閉/換使用者回應、event 欄位 allowlist、入口不重複。
- 上述為 10-15 checkpoint；11-02 重跑 backend/UI 及最小 Review regression PASS。後續 browser 與未測範圍見下節，不將 harness 視為 browser 證據。

### 2026-11-02 最小 Final Acceptance

- Browser PASS：本人十月四張自然同日紀錄 RWL-2026-00032～00035，日期／ID 正確，各自開啟正確可讀 Form；相鄰月往返及空期間正常；拖曳不改日期、無 resize 入口、空白格不新增，access log 無 Calendar／Work Log 寫入請求。
- Runtime PASS：已安裝檔案及 HTTP asset 與 candidate 相符，effective override 拒絕 Work Log，其他 DocType native delegation 保留。三張業務表全欄位指紋前後一致，無新歷史資料、無 migrate／額外 runtime 套用。
- Automated PASS：Calendar backend rollback integration、Calendar UI/layout harness、Review UI。真實其他 DocType Event 更新在隔離站驗證；8086 delegation 僅 process mock，避免修改既有資料。
- NOT TESTED／accepted residual risk：393px 有資料畫面、跨年 UI、browser error/retry、完整 account switch、keyboard/touch、complete image、全 DocType／壓力／多裝置矩陣。日格長 ID 截斷及一次未穩定重現的返回 List 按鈕觀察如實保留，詳見 PROJECT_STATUS；不宣稱完整視覺／可及性驗收。
- 最小 v1 核心驗收足夠，待 pure Calendar staging／commit 授權；不擴張 Team、排程、分析、inline editing 或 Continuation。

### Browser acceptance checklist（歷史完整清單；非全部為 v1 blocker）

1. Pilot 從本人 List 開月曆；其他頁面沒有月曆按鈕；重進列表不重複按鈕，原批次送審正常。
2. 同日多張各自可辨識，點事件開正確 Form 並保留個人側欄；無工時或工作內容出現在 event。
3. 上/下月、跨年、月底補齊格日期正確；同日大量事件、手機寬度可逐一開啟。
4. drag/resize/空格點選不新增或修改，Network 無寫入；直接通用 Calendar update_event 修改 Work Log 被拒絕。正常草稿 Form 日期修改仍依原規則，核准單仍鎖定。
5. 正常空月份與 403/500/斷網不同；失敗清除舊事件、可重試；快切月份/關閉/重新開啟不顯示舊回應。
6. Employee → Manager → Employee 只顯示各自 Self；沒有 Pilot 的管理者不能查，其他員工/name/doctype 參數不能越權。
7. 移除新增 asset/hook/endpoint 後原 Work Log/Line 資料及列表/Form 不變。移除 guard 會恢復原生 Calendar API 行為，須明確記錄，不宣稱仍受 guard 保護。

- 使用 Frappe 原生 Calendar 作為 Daily Work Log 的日期瀏覽介面，不引入第三方 calendar library。
- 一張 Daily Work Log 對應一個 event，同日允許多張；僅顯示本人已保存紀錄，點擊 event 開啟既有 Form。
- Calendar 僅作瀏覽／導航，不作排程；禁止 drag、resize 等方式修改 `work_date`。
- 不推導出勤、缺勤、加班或每日應填工時；不改 Hours、工作列、審核狀態或 Target 狀態。
- Calendar 資料查詢重用既有 Self authorization；前端 filter 不作為權限控制，URL／請求參數不能擴大授權範圍。
- 第一版不做主管／公司全員 Calendar、不做 Work Target Calendar、不做空白日期快速新增。
- 無 schema change、無 migration；PoC 應可完整移除而不影響既有資料。
- 驗收：本人／越權查詢、同日多張、日期與時區、點擊既有 Form、drag／resize 不寫入、查詢失敗提示及手機可用性。

Analysis impact：

- 用途：本人工作紀錄的日期瀏覽／導航，不新增管理分析功能。
- Dataset：既有 Daily Work Log 的授權投影，不取代既有 Analysis Dataset。
- 粒度：一張已保存 Daily Work Log 一列／一個 event。
- 權限：重用 Self authorization，保留既有文件讀取限制；不得擴大資料範圍。
- JOIN / 加總規則：只讀 parent，不 JOIN 工作子列；同日不合併。沒有 Hours/Quantity，無可 SUM 的業務數值。
- 使用端：Calendar；本 PoC 不新增 CSV、XLSX、Report 或 Dashboard。
- 驗證：上述隔離測試已覆蓋授權／越權與事件/parent 數量對帳；無 JOIN，無工時或數量需 reconciliation，無匯出故匯出欄位驗證不適用；核心 browser 驗收見上節，其他範圍不得推定通過。
- 不納入理由：此功能是既有資料的導航介面，不產生新業務事實，因此不另建管理分析 Dataset。

## 來源與證據

使用者提供《deep-research-工作紀錄.md》與《deep-research-翻譯問題.md》作為需求及問題研究依據。報告內 PASS、範例程式、時程、Custom App 建議屬研究判斷，不是站台驗收結果或部署授權。報告引用標記並非本 repo 可解析來源；落地前須重新核對關鍵能力與實際版本。原始報告不直接複製進公開 repo，避免夾帶環境或個人資訊。

證據分類：實測＝本輪操作／讀取已確認；回報＝使用者提供、未獨立覆核；研究＝報告提出的推論；待決策＝尚未確認規則。

| ID | 優先 | 需求／問題 | 證據與現況 | 下一步／完成條件 |
|---|---|---|---|---|
| W01 | P0 | 工作分類、內容、數量、單位、結果、投入工時、備註 | 實測：Timesheet 無獨立數量／單位 | 用同一案例比較兩種模型，資料可分欄重讀 |
| W02 | P0 | 僅知道投入工時時，不應捏造起訖時間 | 研究＋待決策：是否完全不要求 From/To | 模型決策前確認；若必要，Timesheet 不得以假時間通過 |
| W03 | P0 | 正常退回保持同單，核准後鎖定 | 實測：Cancel/Amend 並非退回；回報：出現三筆 | 先核對 Amended From，再設計送審／退回／核准 |
| W04 | P0 | 員工本人、主管授權直屬範圍 | 實測：Employee 無 Submit/Cancel/Amend；隔離未驗收 | 角色、資料查詢、單據與報表存取皆驗證 |
| W05 | P0 | 執行範圍與目標站台 | 既有禁止 Custom App、Core／服务變更的限制仍有效 | 決策文件先行；新 DocType／App 不視為已授權 |
| W06 | P1 | 每人每天一張有效紀錄、多列工作 | 既有 MVP 提案，唯一性未測 | 確認補填、跨日、修訂與併發定義，伺服器保證 |
| W07 | P1 | 計量可彙總、不重複 | 待決策：支／組、合格量、多人合作、返工 | 明定本次量與單位；按同工作項目與單位彙總 |
| W08 | P1 | 員工與主管入口簡單 | 實測：登入後一列保存 12 個操作，未含送審 | 同口徑重測一／五／十列與實際手機 |
| W09 | P1 | 工作結果與審核狀態分開 | 研究：Completed 有 Task 相關語意；實測僅證明勾選保存 | 若保留 Timesheet，核對 controller，不直接當完整 Result |
| T01 | P0 | Translation 本地覆寫可用 | 回報：已驗證；官方 zh-TW 品質不佳 | 匯出現有 override，逐畫面確認基線 |
| T02 | P0 | 批量匯入 | 實測：System Manager／Translator 的 Import 原先未勾；後續成功與否未知 | 讀取實際匯入結果及失敗列，不以網址推定成功 |
| T03 | P1 | 可版本管理與重建的翻譯表 | 研究：Git manifest；尚未建立 | 保存 language/source/context/target，ID 另作站台更新對照 |
| T04 | P1 | 翻譯品質与回復 | 研究：重複、變數、HTML、詞彙與 UI 驗證 | 小批次验证，留前後差異與回復步驟 |
| T05 | P2 | 自動同步／升級複查 | 研究建議專用 App，未採用／未授權 | 先驗證人工受控匯入，再決定是否需要程式封裝 |

P0 為進入實作前須解決的阻礙，P1 為試辦前必要，P2 為擴大使用與維護改善。不以報告估算人日作承諾。

## 決策責任與界線

業務負責人確認欄位、計量、審核與歷史資料可見性；技術負責人提供模型差異、權限證據及回復方案；管理員確認站台與授權變更；試辦員工／主管驗證日常使用。

財務、庫存、出勤、薪資與既有 ERP 整合不納入本輪。管理層全公司可見、另建分類主檔、獨立 App 等研究延伸項目，不自動列為已同意需求。

## 2026-09-14 新增介面待辦

- [ ] **UI-01：工作列明細內的物料按鈕前移**
  - 來源：使用者兩則截圖註記，明確要求只列待辦，本次不實作。
  - 將「搜尋物料」（search_item）與「解除物料關聯」（clear_item）從備註下方移到明細上方，與關聯物料／品名等資訊欄位放在同區域。
  - 範圍：截圖中的「編輯行」明細視窗；保留主表單已有的物料操作入口與 AJAX 候選功能，不搬動資料、不改權限。
  - 驗收：展開工作列後，物料資訊與兩個按鈕集中排列，不需越過大型備註欄才找到；搜尋與解除仍只影響當前列，待審／核准鎖定照舊。由使用者手動確認。

- [ ] **WF-02：列表批次送審**
  - 來源：使用者列表截圖要求「也規劃批次操作：+送審」；本次僅記錄規劃，未實作。
  - 入口：RPM Daily Work Log 列表勾選多筆後，右上「操作」加入「送審」。僅處理明確勾選的紀錄，不自動延伸到篩選結果或其他分頁。
  - 確認：送出前顯示選取筆數及確認提示。
  - 伺服器逐筆沿用既有送審授權、資料規則、有效主管、狀態與版本檢查；限本人草稿或退回修改。待審／已核准不得重送，不能利用批次擴權。
  - 預定策略：每筆獨立處理；合法者送審，失敗者維持原狀。明確回報成功／略過／失敗數與各筆編號、原因；未授權紀錄不透露內容。技術實作須確保單筆失敗不殘留狀態或事件。
  - 防重：重複點擊、過期版本與重試不產生重複送審事件；完成後更新列表。
  - 驗收：混合合法草稿、退回單、待審／核准單、資料不合法及無權紀錄；逐筆核對狀態、歷程、結果訊息。人工操作由使用者執行。
  - 範圍：只做員工批次送審，不包含主管批次核准或退回；批次數量上限於實作時依負載設定並明示。

- [ ] **UI-02：單筆送審按鈕移至頁首可見動作區**
  - 使用者要求評估與列待辦，尚未實作。現有頁面 API 提供 set_secondary_action，可評估將送審設為保存旁的次要動作，保留保存為主要動作，不需修改 Core。
  - 本人已保存的 Draft／Returned 才可送審；新單或有未保存修改時提示先保存，不默默合併保存與送審。Pending Review／Approved 不顯示可送審動作。
  - 沿用現有確認、權限與版本檢查；驗收包含 840px 窄視窗、保存後刷新及狀態切換，避免按鈕被工具列重繪覆蓋或再次折入選單。

- [ ] **CH-01：主管圖表視圖（初步提案）**
  - 使用者詢問規劃與原生可行性，本次記錄提案，未授權直接部署圖表。
  - 現況只有主管明細查阅，尚無已完成的圖表。當前 Dashboard Chart 原生具備 Count／Sum／Average／Group By／Custom／Report 與 Line／Bar／Pie／Donut 等類型。
  - 建議第一版：每日總工時趨勢、各直屬員工工時、審核狀態筆數。狀態須明示，避免把待審與核准資料混成已確認工時；預設範圍與是否只計核准待決策。
  - 採原生圖表呈現配 App 授權彙總（Custom Chart Source 或 Script Report），每次依登入者與當下 Reports To 篩選；不擴大原始工作單 read/report 權限。共享快取必須考慮 User 與組織關聯變更。
  - 不直接以目前最多 300 張的明細結果做完整統計，另做服務端完整聚合與數據範圍標示。子表分類工時需明細聚合，避免 join 導致主表總工時重複加總。
  - 單位與計量定義尚停用，第一版不跨物料彙總完成數量，不製作產能／效率排行榜。空白日期不視為缺勤；缺填判定需另有應填日與人員規則。
  - 驗收：圖表與明細同範圍數據一致，未授權使用者不能取得資料，不同主管／調整直屬後無快取洩漏，超过 300 張仍正確。

## 2026-09-14 執行更新

使用者要求彙整後沿原路線繼續開發。最新規劃與人工验收見 [路線圖與本批操作改善](roadmap-2026-09-14.md)。UI-01、UI-02、WF-02 已實作並完成自動驗證，人工驗收待回報；上方「尚未實作」是提出需求當時的歷史狀態。

CH-01 更新為「可設定的 Work Log 報表與圖表視圖」，可調整欄位、分組、統計及呈現；三張圖僅為初始範例。權限、主／子表計算粒度與欄位變更相容性為固定限制。圖表尚未實作，維持在本批操作驗收之後。

## 翻譯待修正：跨日工作目標狀態（2026-09-21）

狀態：待處理；使用者要求列入未來翻譯修正，本次不修改介面或資料。

| 英文識別值 | 目前顯示 | 預定繁體中文 |
|---|---|---|
| Open | 待处理 | 開放中 |
| Closed | 已关闭 | 已結案 |
| Archived | 已存档 | 已封存 |

適用 RPM Work Target 的表單選項、列表與相關狀態顯示。保留英文儲存值與既有功能。
實作時優先採此 DocType 的翻譯上下文，避免影響其他模組同名狀態的語意。
