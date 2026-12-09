// Optional personal calendar. Only explicit creation in the date dialog writes.
(() => {
    const DT = 'RPM Daily Work Log';
    const NARROW_VIEWPORT = '(max-width:767px)';
    const api = frappe.rpm_work_log_calendar = {};
    function ensure_styles() {
        if (document.getElementById('rpm-calendar-style')) return;
        $('<style id="rpm-calendar-style">').text(`
            .rpm-work-log-calendar, .rpm-calendar-entry {
                --rpm-calendar-ink:#243247; --rpm-calendar-muted:#475569;
                --rpm-calendar-header:#eef2f7; --rpm-calendar-line:#8192a7;
                --rpm-calendar-event-bg:#e9f3fc; --rpm-calendar-event-ink:#173a5a;
                --rpm-calendar-focus:#1c5c9e;
                --rpm-calendar-today-bg:#e8f2fc;
            }
            [data-theme="dark"] .rpm-work-log-calendar, [data-theme="dark"] .rpm-calendar-entry {
                --rpm-calendar-ink:#e8eef7; --rpm-calendar-muted:#c1cede;
                --rpm-calendar-header:#253449; --rpm-calendar-line:#8ba6c2;
                --rpm-calendar-event-bg:#203d58; --rpm-calendar-event-ink:#eef7ff;
                --rpm-calendar-focus:#a5d8ff;
                --rpm-calendar-today-bg:#213752;
            }
            .rpm-work-log-calendar {margin-bottom:0}
            .rpm-work-log-calendar .rpm-calendar-instructions {margin:0 0 4px}
            .rpm-work-log-calendar .rpm-calendar-status {margin:0 0 10px}
            .rpm-work-log-calendar .rpm-calendar-status:empty {display:none}
            .rpm-calendar-mobile-shortcut {display:none}
            .rpm-calendar-entry-actions {margin:0 0 8px}
            .rpm-work-log-calendar .fc {padding:0}
            .rpm-work-log-calendar .fc .fc-header-toolbar {
                display:grid;grid-template-columns:minmax(max-content,1fr) auto minmax(max-content,1fr);
                align-items:center;gap:8px;padding:0;margin:0 0 10px;
            }
            .rpm-work-log-calendar .fc-header-toolbar .fc-toolbar-chunk,
            .rpm-work-log-calendar .fc-header-toolbar .fc-button-group {
                display:flex;align-items:center;gap:6px;
            }
            .rpm-work-log-calendar .fc-header-toolbar .fc-toolbar-chunk:last-child {justify-self:end}
            .rpm-work-log-calendar .fc .fc-header-toolbar .fc-toolbar-title {margin:0;line-height:1.25}
            .rpm-work-log-calendar .fc .fc-header-toolbar .fc-toolbar-chunk .fc-button {
                display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;
                min-width:36px;height:36px;padding:0 10px;margin:0;border-radius:6px;line-height:1;
            }
            .rpm-work-log-calendar .fc .fc-header-toolbar .fc-toolbar-chunk .fc-prev-button,
            .rpm-work-log-calendar .fc .fc-header-toolbar .fc-toolbar-chunk .fc-next-button {width:36px;padding:0}
            .rpm-work-log-calendar .fc .fc-header-toolbar .fc-icon {line-height:1}
            .rpm-work-log-calendar .fc-header-toolbar .fc-button[aria-pressed="true"] {
                outline:2px solid var(--rpm-calendar-focus);outline-offset:1px;font-weight:700;
            }
            @media(max-width:600px) {
                .rpm-work-log-calendar .fc .fc-header-toolbar {grid-template-columns:auto auto;justify-content:space-between}
                .rpm-work-log-calendar .fc-header-toolbar .fc-toolbar-chunk:nth-child(2) {
                    grid-column:1 / -1;grid-row:1;justify-self:center;
                }
                .rpm-work-log-calendar .fc-header-toolbar .fc-toolbar-chunk:first-child {grid-column:1;grid-row:2}
                .rpm-work-log-calendar .fc-header-toolbar .fc-toolbar-chunk:last-child {grid-column:2;grid-row:2}
            }
            .rpm-work-log-calendar .fc-col-header-cell, .rpm-calendar-entry .grid-heading-row {
                background:var(--rpm-calendar-header);
                color:var(--rpm-calendar-ink);
            }
            .rpm-work-log-calendar .fc-col-header-cell-cushion,
            .rpm-work-log-calendar .fc-daygrid-day-number {color:var(--rpm-calendar-ink)}
            .rpm-work-log-calendar .fc-day-other .fc-daygrid-day-top {opacity:1}
            .rpm-work-log-calendar .fc-day-other .fc-daygrid-day-number {color:var(--rpm-calendar-muted)}
            .rpm-work-log-calendar .fc-day-today > .fc-daygrid-day-frame {
                background:var(--rpm-calendar-today-bg);
                box-shadow:inset 0 0 0 2px var(--rpm-calendar-focus);
            }
            .rpm-work-log-calendar .fc-day-today .fc-daygrid-day-number {
                background:var(--rpm-calendar-event-bg);color:var(--rpm-calendar-event-ink);font-weight:700;
            }
            .rpm-work-log-calendar .fc .fc-daygrid-day-top {
                height:34px;box-sizing:border-box;align-items:center;padding:2px 4px;
            }
            .rpm-work-log-calendar .fc .fc-daygrid-day-top .fc-daygrid-day-number {
                display:inline-flex;align-items:center;justify-content:center;
                width:auto;min-width:max-content;height:24px;max-height:24px;
                padding:0 4px;margin:0;border-radius:6px;line-height:1;white-space:nowrap;
            }
            .rpm-work-log-calendar .fc-daygrid-day-frame {
                position:relative;cursor:pointer;height:124px;min-height:124px;
            }
            .rpm-work-log-calendar .rpm-calendar-day-summary {
                position:absolute;inset:36px 4px 5px;display:grid;
                grid-template-rows:repeat(3,19px) minmax(17px,1fr);gap:2px;
                pointer-events:none;min-width:0;
            }
            .rpm-work-log-calendar .rpm-calendar-day-item,
            .rpm-work-log-calendar .rpm-calendar-day-status {
                width:100%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
                font-size:12px;line-height:17px;text-align:left;
            }
            .rpm-work-log-calendar .rpm-calendar-day-item {
                display:block;box-sizing:border-box;height:19px;min-height:0;max-height:19px;line-height:19px;
                border:0;border-radius:3px;padding:0 4px;pointer-events:auto;
                color:var(--rpm-calendar-event-ink);background:var(--rpm-calendar-event-bg);
            }
            .rpm-work-log-calendar .rpm-calendar-day-item:hover {text-decoration:underline}
            .rpm-work-log-calendar .rpm-calendar-day-more {grid-row:3;background:transparent}
            .rpm-work-log-calendar .rpm-calendar-day-status {
                grid-row:4;align-self:end;padding:0 3px;color:var(--rpm-calendar-muted);
            }
            .rpm-work-log-calendar .rpm-calendar-week-mode .fc-view-harness {display:none}
            .rpm-work-log-calendar .rpm-calendar-week {overflow-x:auto}
            .rpm-work-log-calendar .rpm-calendar-week table {min-width:510px;color:var(--rpm-calendar-ink)}
            .rpm-work-log-calendar .rpm-calendar-week th,
            .rpm-work-log-calendar .rpm-calendar-week td {vertical-align:middle}
            .rpm-work-log-calendar .rpm-calendar-week thead,
            .rpm-work-log-calendar .rpm-calendar-week-day {background:var(--rpm-calendar-header)}
            .rpm-work-log-calendar .rpm-calendar-week .rpm-calendar-week-day,
            .rpm-work-log-calendar .rpm-calendar-week .rpm-calendar-week-log,
            .rpm-work-log-calendar .rpm-calendar-week .rpm-calendar-week-empty {padding:0}
            .rpm-work-log-calendar .rpm-calendar-week-action {
                display:block;width:100%;border:0;border-radius:0;padding:8px;text-align:start;
                background:transparent;color:inherit;font:inherit;cursor:pointer;
            }
            .rpm-work-log-calendar .rpm-calendar-week-action:hover {background:var(--rpm-calendar-today-bg)}
            .rpm-work-log-calendar .rpm-calendar-week-action:focus-visible {
                outline:2px solid var(--rpm-calendar-focus);outline-offset:-2px;
            }
            .rpm-work-log-calendar .rpm-calendar-week-meta {margin-inline-start:8px;color:var(--rpm-calendar-muted)}
            .rpm-work-log-calendar .rpm-calendar-week-entry-link {color:var(--rpm-calendar-event-ink);text-decoration:underline}
            .rpm-work-log-calendar .rpm-calendar-week-field {display:none}
            @media${NARROW_VIEWPORT} {
                .rpm-calendar-mobile-shortcut {display:flex;padding:4px 0 8px}
                .rpm-calendar-mobile-shortcut .btn {min-height:40px}
                .rpm-work-log-calendar .rpm-calendar-week table {display:block;width:100%;min-width:0}
                .rpm-work-log-calendar .rpm-calendar-week thead {display:none}
                .rpm-work-log-calendar .rpm-calendar-week tbody,
                .rpm-work-log-calendar .rpm-calendar-week tbody tr,
                .rpm-work-log-calendar .rpm-calendar-week tbody th,
                .rpm-work-log-calendar .rpm-calendar-week tbody td {display:block;min-width:0}
                .rpm-work-log-calendar .rpm-calendar-week tbody .rpm-calendar-week-entry {
                    display:grid;grid-template-columns:repeat(3,minmax(0,1fr));
                    padding:8px;gap:4px 8px;border-bottom:1px solid var(--rpm-calendar-line);
                }
                .rpm-work-log-calendar .rpm-calendar-week-entry td {padding:0;border:0;overflow-wrap:anywhere}
                .rpm-work-log-calendar .rpm-calendar-week-entry .rpm-calendar-week-work {
                    grid-column:1 / -1;grid-row:1;font-weight:600;
                }
                .rpm-work-log-calendar .rpm-calendar-week-entry .rpm-calendar-week-activity {grid-column:1 / -1}
                .rpm-work-log-calendar .rpm-calendar-week-entry .rpm-calendar-week-activity:empty {display:none}
                .rpm-work-log-calendar .rpm-calendar-week-field {
                    display:block;color:var(--rpm-calendar-muted);font-size:11px;
                }
                .rpm-work-log-calendar .rpm-calendar-week-activity .rpm-calendar-week-field {
                    display:inline;margin-inline-end:4px;
                }
                .rpm-work-log-calendar .rpm-calendar-week-action {white-space:normal;overflow-wrap:anywhere}
            }
            .rpm-work-log-calendar .fc-daygrid-day-frame:hover {
                outline:1px solid var(--rpm-calendar-focus);
                outline-offset:-1px;
            }
            .rpm-work-log-calendar .rpm-calendar-day-item:focus-visible,
            .rpm-calendar-entry .form-control:focus-visible {
                outline:2px solid var(--rpm-calendar-focus);
                outline-offset:1px;
            }
        `).appendTo(document.head);
    }
    api.advance_from_hours = event => {
        if (event.key !== 'Tab' || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey
            || !event.target.matches?.('input[data-fieldname="hours"]')) return;
        const result = event.target.closest('.grid-row')?.querySelector('select[data-fieldname="result"]:not(:disabled)');
        if (!result) return;
        // Handle this before Frappe's child grid treats the last text input as the end of the row.
        event.preventDefault();
        event.stopPropagation();
        result.focus();
    };
    api.form_url = id => '/desk/rpm-daily-work-log/' + encodeURIComponent(id)
        + '?sidebar=' + encodeURIComponent('我的工作紀錄');
    const MONTH = 'dayGridMonth', WEEK = 'dayGridWeek';
    const review_label = state => ({
        Draft:'草稿', 'Pending Review':'待審核', Returned:'已退回', Approved:'已核准',
    })[state] || state || '';
    const result_label = result => ({
        'In Progress':'進行中', Blocked:'擱置', Completed:'已完成',
    })[result] || result || '—';
    const number = new Intl.NumberFormat('zh-TW',{maximumFractionDigits:4});
    const day_label = new Intl.DateTimeFormat('zh-TW',{timeZone:'UTC',month:'numeric',day:'numeric',weekday:'short'});
    const work_text = row => [...new Set([row.work_item,row.item_name,row.item_code].filter(Boolean))].join('／')
        || '（未填工作內容）';
    const date_iso = date => date.toISOString().slice(0,10);
    const offset_day = (date, count) => {
        const next = new Date(date + 'T00:00:00Z');
        next.setUTCDate(next.getUTCDate() + count);
        return date_iso(next);
    };
    api.options = (openDate, layout = {}) => ({
        plugins: frappe.FullCalendar.Plugins, locale: 'zh-tw',
        initialView: window.matchMedia?.(NARROW_VIEWPORT).matches ? WEEK : MONTH,
        timeZone:'UTC', now:frappe.datetime?.get_today?.(),
        headerToolbar: {left: 'prev,next today', center: 'title', right: 'rpmMonth,rpmWeek'},
        buttonText: {today: '今天'}, firstDay: 1, weekends: true, ...layout,
        editable: false, eventStartEditable: false, eventDurationEditable: false,
        droppable: false, selectable: false, navLinks: false, displayEventTime: false,
        height: 'auto',
        ...(openDate ? {dateClick: info => {
            if (info.allDay && !info.jsEvent?.target?.closest?.('.rpm-calendar-day-item')) openDate(info.dateStr);
        }} : {}),
    });
    api.month_summary = logs => {
        const items = [];
        let count = 0;
        for (const log of logs) {
            count += log.entries.length;
            for (const entry of log.entries.slice(0, 2 - items.length)) {
                items.push({id:log.id,text:entry.work_item || '（未填工作內容）'});
            }
        }
        const states = [...new Set(logs.map(log => review_label(log.review_state)).filter(Boolean))];
        return {items, more:count > 2, state:states.join('／')};
    };
    function paint_month_day(root, date, logs, open, open_date) {
        root.empty();
        const {items, more, state} = api.month_summary(logs);
        for (const item of items) {
            $('<button type="button" class="rpm-calendar-day-item">').text(item.text)
                .attr('title',item.text).appendTo(root).on('click', event => {
                    event.stopPropagation();
                    open(item.id);
                });
        }
        if (more) $('<button type="button" class="rpm-calendar-day-item rpm-calendar-day-more" aria-label="查看當日全部工作">')
            .text('…').appendTo(root).on('click', event => {
                event.stopPropagation();
                open_date(date);
            });
        if (state) $('<span class="rpm-calendar-day-status">').text(state).attr('title',state).appendTo(root);
    }
    api.week_days = (start, by_date) => Array.from({length:7}, (_, index) => {
        const date = offset_day(start,index), logs = by_date.get(date) || [];
        return {date, logs, total_hours:logs.reduce((total, log) => total + log.total_hours, 0)};
    });
    function paint_week(root, start, by_date, open, open_date) {
        root.empty();
        const table = $('<table class="table table-sm table-bordered mb-0" aria-label="每週工作紀錄">').appendTo(root);
        const header = $('<tr>').appendTo($('<thead>').appendTo(table));
        for (const title of ['作業類型','工作內容／物料','完成數量','結果','工時']) {
            $('<th scope="col">').text(title).appendTo(header);
        }
        for (const {date, logs, total_hours} of api.week_days(start,by_date)) {
            const day = $('<tbody>').appendTo(table);
            const heading = $('<th colspan="5" scope="rowgroup" class="rpm-calendar-week-day">')
                .appendTo($('<tr>').appendTo(day));
            const label = day_label.format(new Date(date + 'T00:00:00Z'));
            const day_action = $('<button type="button" class="rpm-calendar-week-action">').appendTo(heading)
                .on('click', () => open_date(date));
            $('<span>').text(label).appendTo(day_action);
            if (logs.length) $('<span class="rpm-calendar-week-meta">')
                .text(`當日合計 ${number.format(total_hours)} 小時`).appendTo(day_action);
            if (logs.length > 1) $('<span class="rpm-calendar-week-meta">')
                .text(`${logs.length} 張・選擇原單`).appendTo(day_action);
            if (!logs.length) {
                const empty = $('<td colspan="5" class="rpm-calendar-week-empty text-muted">')
                    .appendTo($('<tr>').appendTo(day));
                $('<button type="button" class="rpm-calendar-week-action">').text('無工作紀錄｜新增')
                    .attr('aria-label', `${label} 無工作紀錄，新增工作紀錄`)
                    .appendTo(empty).on('click', () => open_date(date));
            }
            for (const log of logs) {
                const group = $('<th colspan="5" class="rpm-calendar-week-log">').appendTo($('<tr>').appendTo(day));
                const log_action = $('<button type="button" class="rpm-calendar-week-action">').appendTo(group)
                    .on('click', () => open(log.id));
                $('<span>').text(log.id).appendTo(log_action);
                const state = review_label(log.review_state);
                if (state) $('<span class="rpm-calendar-week-meta">').text(state).appendTo(log_action);
                for (const entry of log.entries) {
                    const row = $('<tr class="rpm-calendar-week-entry">').appendTo(day);
                    const activity = $('<td class="rpm-calendar-week-activity">').appendTo(row);
                    if (entry.activity_type) {
                        $('<span class="rpm-calendar-week-field">').text('作業類型').appendTo(activity);
                        $('<span>').text(entry.activity_type).appendTo(activity);
                    }
                    $('<a class="rpm-calendar-week-entry-link">').attr('href',api.form_url(log.id))
                        .text(work_text(entry)).appendTo($('<td class="rpm-calendar-week-work">').appendTo(row));
                    for (const [label, value] of [['完成數量',number.format(entry.quantity)],
                        ['結果',result_label(entry.result)], ['工時',number.format(entry.hours)]]) {
                        const cell = $('<td>').appendTo(row);
                        $('<span class="rpm-calendar-week-field">').text(label).appendTo(cell);
                        $('<span>').text(value).appendTo(cell);
                    }
                }
            }
        }
    }
    api.loader = (request, status, clear, user) => {
        let generation = 0, closed = false;
        const owner = user();
        return {
            close() { closed = true; generation++; },
            async fetch(info, success, failure) {
                const ticket = ++generation;
                clear(); status('loading', '正在載入工作紀錄…');
                const valid = () => !closed && ticket === generation;
                try {
                    if (user() !== owner) throw {status: 403};
                    const start = info.startStr.slice(0, 10), end = info.endStr.slice(0, 10);
                    const r = await request({start, end});
                    if (!valid()) return;
                    if (user() !== owner) throw {status: 403};
                    const d = r.message;
                    if (r.exc || !d || d.contract_version !== 1 || d.start !== start || d.end !== end
                        || !Array.isArray(d.events) || d.events.some(e =>
                            typeof e.id !== 'string' || !e.id || typeof e.title !== 'string'
                            || (e.work_items !== undefined && (!Array.isArray(e.work_items)
                                || e.work_items.some(item => typeof item !== 'string' || !item.trim())))
                            || (e.entries !== undefined && (!Array.isArray(e.entries)
                                || e.entries.some(row => !row || typeof row.work_item !== 'string'
                                    || !Number.isFinite(row.quantity) || !Number.isFinite(row.hours))))
                            || (e.total_hours !== undefined && !Number.isFinite(e.total_hours))
                            || (e.review_state !== undefined && typeof e.review_state !== 'string')
                            || !/^\d{4}-\d{2}-\d{2}$/.test(e.start)
                            || !/^\d{4}-\d{2}-\d{2}$/.test(e.end) || e.allDay !== true))
                        throw new Error('Invalid calendar response');
                    // Allowlist event data; never accept URL, HTML or editable overrides.
                    success(d.events.map(e => ({id:e.id, title:e.title, start:e.start,
                        end:e.end, work_items:e.work_items ?? [], allDay:true, editable:false,
                        review_state:e.review_state, total_hours:e.total_hours ?? 0,
                        entries:e.entries ?? (e.work_items ?? []).map(work_item => ({work_item,quantity:0,hours:0})),
                    })));
                    status(d.events.length ? 'ready' : 'empty', d.events.length
                        ? `共 ${d.events.length} 張工作紀錄` : '此期間沒有已保存的工作紀錄');
                } catch (error) {
                    if (!valid()) return;
                    clear();
                    const denied = [401,403].includes(error.status)
                        || error.exc_type === 'PermissionError'
                        || error.responseJSON?.exc_type === 'PermissionError';
                    status('error', denied ? '無法讀取本人工作紀錄，請確認權限或重新登入。'
                        : '工作紀錄載入失敗，請重試。');
                    failure(error);
                }
            },
        };
    };
    api.create = (date, after) => {
        ensure_styles();
        const user = frappe.session.user;
        let saving = false, closed = false;
        const dialog = new frappe.ui.Dialog({title:'新增工作紀錄', size:'large', fields:[
            {fieldname:'work_date', label:'工作日期', fieldtype:'Date', default:date, read_only:1},
            {fieldname:'title', label:'標題', fieldtype:'Data', default:'工作紀錄 ' + date, reqd:1},
            {fieldname:'lines', label:'工作列', fieldtype:'Table', in_place_edit:true, reqd:1,
                data:[{idx:1,__islocal:true}],
                fields:[
                    {fieldname:'activity_type',label:'作業類型',fieldtype:'Link',options:'Activity Type'},
                    {fieldname:'work_item',label:'工作內容',fieldtype:'Data',reqd:1,in_list_view:1},
                    {fieldname:'hours',label:'工時',fieldtype:'Float',in_list_view:1},
                    {fieldname:'result',label:'結果',fieldtype:'Select',options:'\nIn Progress\nBlocked\nCompleted',
                        reqd:1,in_list_view:1},
                    {fieldname:'quantity',label:'完成數量',fieldtype:'Float'},
                    {fieldname:'start_time',label:'開始時間',fieldtype:'Time'},
                    {fieldname:'end_time',label:'結束時間',fieldtype:'Time'},
                    {fieldname:'note',label:'備註',fieldtype:'Small Text'},
                ]},
        ], primary_action_label:'儲存', async primary_action(values) {
            if (saving || closed || frappe.session.user !== user) return;
            if (!values.lines?.length || values.lines.some(row => !row.work_item?.trim() || !row.result)) {
                frappe.msgprint('至少填寫一列工作，並完成每列的工作內容及結果。');
                return;
            }
            saving = true;
            dialog.get_primary_btn().prop('disabled', true);
            try {
                const {message:employee} = await frappe.call({method:'rpm_worklog.queries.defaults',type:'GET'});
                if (closed || frappe.session.user !== user) return;
                const lines = values.lines.map(({
                    activity_type, work_item, hours, result, quantity, start_time, end_time, note,
                    rpm_continuation_source, item_code, item_name_snapshot, record_quantity, uom,
                }) => ({
                    activity_type, work_item, hours, result, quantity, start_time, end_time, note,
                    rpm_continuation_source, item_code, item_name_snapshot, record_quantity, uom,
                }));
                const {message:doc} = await frappe.call({method:'frappe.client.insert',type:'POST',
                    args:{doc:{doctype:DT, title:values.title, work_date:date, employee:employee.name, lines}}});
                if (!doc?.name) throw new Error('Work Log creation did not return a document');
                dialog.hide();
                frappe.show_alert({message:'工作紀錄已儲存',indicator:'green'});
                after();
            } catch (_) {
                if (!closed) frappe.msgprint('未完成儲存，請確認工作列與表單提示。');
            } finally {
                saving = false;
                if (!closed) dialog.get_primary_btn().prop('disabled', false);
            }
        }});
        const field = dialog.fields_dict.lines;
        const grid_wrapper = field.$wrapper.addClass('rpm-calendar-entry')[0];
        grid_wrapper.addEventListener('keydown', api.advance_from_hours, true);
        const continuation = frappe.rpm_continuation;
        const can_apply = () => !saving && !closed && frappe.session.user === user
            && frappe.model?.can_create(DT) && continuation?.roles_ok();
        if (can_apply() && continuation.pick_rows && field.grid) {
            const grid = field.grid;
            const draft = {work_date:date, get lines() {return grid.get_data();}};
            const actions = $('<div class="rpm-calendar-entry-actions">').insertBefore(field.$wrapper);
            $('<button type="button" class="btn btn-default">').text('帶入待續工作').appendTo(actions)
                .on('click', () => continuation.pick_rows({doc:draft, can_apply, stage(rows) {
                    const lines = grid.get_data();
                    if (!continuation.stage_rows(draft, rows, true, row =>
                        lines.push({...row,idx:lines.length + 1,__islocal:true}))) return false;
                    grid.refresh();
                    return true;
                }}));
        }
        dialog.onhide = () => {closed = true; if (api.create_dialog === dialog) api.create_dialog = null;};
        api.create_dialog = dialog;
        dialog.show();
        return dialog;
    };
    api.open_date = async (date, request, open, create, choose) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Invalid calendar date');
        const next = new Date(date + 'T00:00:00Z');
        next.setUTCDate(next.getUTCDate() + 1);
        const end = next.toISOString().slice(0,10);
        const response = await request({start:date, end});
        const data = response.message;
        if (response.exc || data?.contract_version !== 1 || data.start !== date || data.end !== end
            || !Array.isArray(data.events) || data.events.some(event =>
                !event.id || typeof event.id !== 'string' || typeof event.title !== 'string' || event.start !== date))
            throw new Error('Invalid calendar date response');
        if (data.events.length === 0) create(date);
        else if (data.events.length === 1) open(data.events[0].id);
        else choose(date, data.events);
    };
    function choose_work_log(date, events, open) {
        const dialog = new frappe.ui.Dialog({title:date + '｜選擇工作紀錄',
            fields:[{fieldname:'options', fieldtype:'HTML'}]});
        api.create_dialog = dialog;
        dialog.onhide = () => {if (api.create_dialog === dialog) api.create_dialog = null;};
        const root = dialog.fields_dict.options.$wrapper;
        $('<p>').text('這一天有多張既有工作紀錄，請選擇要開啟的原單。').appendTo(root);
        const list = $('<div class="list-group">').appendTo(root);
        for (const event of events) {
            $('<button type="button" class="list-group-item list-group-item-action">')
                .text(event.title + '｜' + event.id).appendTo(list).on('click', function () {
                    $(this).text('正在開啟 ' + event.id + '…');
                    if (open(event.id) === false) $(this).text(event.title + '｜' + event.id);
                });
        }
        dialog.show();
    }
    api.open = () => {
        if (api.dialog) { api.dialog.show(); return; }
        const dialog = new frappe.ui.Dialog({title:'我的工作紀錄月曆', size:'extra-large',
            fields:[{fieldname:'calendar',fieldtype:'HTML'}]});
        api.dialog = dialog;
        ensure_styles();
        const root = dialog.fields_dict.calendar.$wrapper.addClass('rpm-work-log-calendar');
        $('<p class="text-muted rpm-calendar-instructions">').text('點選日期查看當日工作紀錄，沒有紀錄時可新增。亦可直接點選工作紀錄開啟原單。').appendTo(root);
        const notice = $('<p role="status" aria-live="polite" class="rpm-calendar-status">').appendTo(root);
        const retry = $('<button type="button" class="btn btn-default">重試</button>').appendTo(root).hide();
        const date_notice = $('<p role="status" aria-live="polite" class="rpm-calendar-status">').appendTo(root);
        const mount = $('<div>').appendTo(root);
        const week = $('<div class="rpm-calendar-week">').appendTo(root);
        const month_days = new Map(), by_date = new Map();
        let calendar, loader, resizeObserver, visible_range, closed = false;
        const status = (state, text) => {notice.text(text); retry.toggle(state === 'error');};
        const refresh_visible_range = () => {
            if (document.visibilityState === 'visible' && visible_range) reload();
        };
        dialog.onhide = () => {
            document.removeEventListener('visibilitychange', refresh_visible_range);
            closed = true; resizeObserver?.disconnect(); loader?.close(); calendar?.destroy(); api.dialog = null;
        };
        const init = async () => {
            status('loading','正在載入月曆…');
            try {
                await frappe.require('calendar.bundle.js');
                if (closed) return;
                const request = args => frappe.call({method:'rpm_worklog.calendar.events', type:'GET', args});
                let checking_date = false;
                let opening = false;
                const open = id => {
                    if (opening) return;
                    opening = true;
                    date_notice.text('正在開啟工作紀錄 ' + id + '…');
                    try {
                        window.location.assign(api.form_url(id));
                    } catch (_) {
                        opening = false;
                        date_notice.text('無法開啟工作紀錄，請重試。');
                        return false;
                    }
                };
                const open_date = async date => {
                    if (checking_date || opening || api.create_dialog) return;
                    const user = frappe.session.user;
                    checking_date = true;
                    date_notice.text('正在查詢 ' + date + ' 的工作紀錄…');
                    try {
                        await api.open_date(date, async args => {
                            const response = await request(args);
                            if (closed || frappe.session.user !== user) throw new Error('Calendar closed or user changed');
                            return response;
                        }, open, selected => {
                            if (frappe.model.can_create(DT)) api.create(selected, () => reload());
                            else frappe.msgprint('目前沒有新增工作紀錄的權限。');
                        }, (selected, events) => choose_work_log(selected, events, open));
                    } catch (_) {
                        if (!closed) frappe.msgprint('無法確認當日工作紀錄，請重試。');
                    } finally {
                        checking_date = false;
                        if (!closed && !opening) date_notice.text('');
                    }
                };
                const open_entry = id => { if (!checking_date && !api.create_dialog) open(id); };
                const paint_day = ({date, area}) =>
                    paint_month_day(area,date,by_date.get(date) || [],open_entry,open_date);
                loader = api.loader(request, status, () => {
                    by_date.clear();
                    for (const cell of month_days.values()) cell.area.empty();
                    week.empty();
                }, () => frappe.session.user);
                reload = () => loader.fetch(visible_range, logs => {
                    for (const log of logs) {
                        if (!by_date.has(log.start)) by_date.set(log.start, []);
                        by_date.get(log.start).push(log);
                    }
                    if (visible_range.view.type === WEEK) {
                        paint_week(week,visible_range.startStr.slice(0,10),by_date,open_entry,open_date);
                    } else {
                        for (const cell of month_days.values()) paint_day(cell);
                    }
                }, () => {});
                const switch_to = mode => {
                    if (visible_range.view.type === mode) return;
                    // DayGrid measures the month as it renders. Reveal its viewport first.
                    if (mode === MONTH) mount.toggleClass('rpm-calendar-week-mode',false);
                    calendar.changeView(mode, calendar.getDate());
                };
                calendar = new frappe.FullCalendar(mount[0], api.options(open_date,{
                    customButtons:{
                        rpmMonth:{text:'月',hint:'月檢視',click:() => switch_to(MONTH)},
                        rpmWeek:{text:'週',hint:'週檢視',click:() => switch_to(WEEK)},
                    },
                    dayCellDidMount(info) {
                        if (info.view.type !== MONTH) return;
                        const frame = info.el.querySelector('.fc-daygrid-day-frame');
                        if (!frame) return;
                        const cell = {date:date_iso(info.date),
                            area:$('<div class="rpm-calendar-day-summary">').appendTo(frame)};
                        month_days.set(info.el, cell);
                        paint_day(cell);
                    },
                    dayCellWillUnmount: info => month_days.delete(info.el),
                    datesSet(info) {
                        visible_range = info;
                        const weekly = info.view.type === WEEK;
                        mount.toggleClass('rpm-calendar-week-mode',weekly);
                        mount.find('.fc-rpmMonth-button').attr('aria-pressed',String(!weekly));
                        mount.find('.fc-rpmWeek-button').attr('aria-pressed',String(weekly));
                        reload();
                    },
                }));
                calendar.render();
                document.addEventListener('visibilitychange', refresh_visible_range);
                let width = mount[0].getBoundingClientRect().width;
                resizeObserver = new ResizeObserver(entries => {
                    const next = entries[0].contentRect.width;
                    if (!closed && next > 0 && Math.abs(next - width) > 1) {
                        width = next;
                        calendar.updateSize();
                    }
                });
                resizeObserver.observe(mount[0]);
            } catch (_) { if (!closed) status('error','月曆載入失敗，請重試。'); }
        };
        let reload;
        retry.on('click', () => calendar ? reload() : init());
        // Frappe calls this after shown.bs.modal, once the dialog is measurable.
        // Rendering immediately after show() can measure the transition's hidden layout.
        dialog.on_page_show = () => { if (!calendar && !closed) init(); };
        dialog.show();
    };
    const attach = () => {
        const list = window.cur_list;
        if (list?.doctype !== DT || list.view_name !== 'List' || !list.page
            || !frappe.user_roles?.includes('RPM Work Log Pilot')) return;
        const wrapper = list.page.wrapper;
        if (!wrapper.find('[data-rpm-calendar]').length) {
            list.page.add_inner_button('我的工作紀錄月曆', api.open).attr('data-rpm-calendar','1');
        }
        if (wrapper.find('[data-rpm-calendar-mobile]').length) return true;
        const list_body = wrapper.find('.layout-main-section.layout-main-list').first();
        if (!list_body.length) return false;
        ensure_styles();
        const shortcut = $('<div class="rpm-calendar-mobile-shortcut" data-rpm-calendar-mobile="1">').prependTo(list_body);
        $('<button type="button" class="btn btn-default">').text('我的工作紀錄月曆')
            .appendTo(shortcut).on('click', api.open);
        return true;
    };
    let observer;
    const schedule = () => {
        observer?.disconnect();
        const route = frappe.get_route();
        if (route[0] !== 'List' || route[1] !== DT || (route[2] && route[2] !== 'List')
            || !frappe.user_roles?.includes('RPM Work Log Pilot')) return;
        // Async metadata/init may not have built the toolbar at route notification.
        // Observe only until this List is ready, without replacing its settings.
        observer = new MutationObserver(() => { if (attach()) observer.disconnect(); });
        observer.observe(document.body, {childList:true, subtree:true});
        frappe.after_ajax(() => {
            const current = frappe.get_route();
            if (current[0] === 'List' && current[1] === DT && attach()) observer.disconnect();
        });
    };
    frappe.router.on('change', () => { api.create_dialog?.hide(); api.dialog?.hide(); schedule(); });
    $(document).on('page-change.rpm-work-log-calendar', schedule);
})();
