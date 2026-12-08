// Optional personal calendar. Only explicit creation in the date dialog writes.
(() => {
    const DT = 'RPM Daily Work Log';
    const api = frappe.rpm_work_log_calendar = {};
    api.form_url = id => '/desk/rpm-daily-work-log/' + encodeURIComponent(id)
        + '?sidebar=' + encodeURIComponent('我的工作紀錄');
    api.options = (fetchEvents, openEvent, openDate) => ({
        plugins: frappe.FullCalendar.Plugins, locale: 'zh-tw', initialView: 'dayGridMonth',
        headerToolbar: {left: 'prev,next today', center: 'title', right: ''},
        buttonText: {today: '今天'}, firstDay: 1, weekends: true,
        editable: false, eventStartEditable: false, eventDurationEditable: false,
        droppable: false, selectable: false, navLinks: false, displayEventTime: false,
        dayMaxEvents: false, height: 'auto', events: fetchEvents,
        eventClick: info => { info.jsEvent?.preventDefault(); openEvent(info.event.id); },
        ...(openDate ? {dateClick: info => { if (info.allDay) openDate(info.dateStr); }} : {}),
    });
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
                            || !/^\d{4}-\d{2}-\d{2}$/.test(e.start)
                            || !/^\d{4}-\d{2}-\d{2}$/.test(e.end) || e.allDay !== true))
                        throw new Error('Invalid calendar response');
                    // Allowlist event data; never accept URL, HTML or editable overrides.
                    success(d.events.map(e => ({id:e.id, title:e.title, start:e.start,
                        end:e.end, allDay:true, editable:false,
                        startEditable:false, durationEditable:false})));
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
        const user = frappe.session.user;
        let saving = false, closed = false;
        const dialog = new frappe.ui.Dialog({title:'新增工作紀錄', size:'large', fields:[
            {fieldname:'work_date', label:'工作日期', fieldtype:'Date', default:date, read_only:1},
            {fieldname:'title', label:'標題', fieldtype:'Data', default:'工作紀錄 ' + date, reqd:1},
            {fieldname:'lines', label:'工作列', fieldtype:'Table', in_place_edit:true, reqd:1,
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
            if (!values.lines?.length) { frappe.msgprint('至少填寫一列工作。'); return; }
            saving = true;
            dialog.get_primary_btn().prop('disabled', true);
            try {
                const {message:employee} = await frappe.call({method:'rpm_worklog.queries.defaults',type:'GET'});
                if (closed || frappe.session.user !== user) return;
                const lines = values.lines.map(({activity_type, work_item, hours, result, quantity, start_time, end_time, note}) =>
                    ({activity_type, work_item, hours, result, quantity, start_time, end_time, note}));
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
        dialog.onhide = () => {closed = true; if (api.create_dialog === dialog) api.create_dialog = null;};
        api.create_dialog = dialog;
        dialog.show();
        return dialog;
    };
    api.open = () => {
        if (api.dialog) { api.dialog.show(); return; }
        const dialog = new frappe.ui.Dialog({title:'我的工作紀錄月曆', size:'extra-large',
            fields:[{fieldname:'calendar',fieldtype:'HTML'}]});
        api.dialog = dialog;
        const root = dialog.fields_dict.calendar.$wrapper;
        $('<p class="text-muted">').text('點選已保存的工作紀錄開啟原單，點選日期新增。').appendTo(root);
        const notice = $('<p role="status" aria-live="polite">').appendTo(root);
        const retry = $('<button type="button" class="btn btn-default">重試</button>').appendTo(root).hide();
        const mount = $('<div>').appendTo(root);
        let calendar, loader, resizeObserver, closed = false;
        const status = (state, text) => {notice.text(text); retry.toggle(state === 'error');};
        dialog.onhide = () => {
            closed = true; resizeObserver?.disconnect(); loader?.close(); calendar?.destroy(); api.dialog = null;
        };
        const init = async () => {
            status('loading','正在載入月曆…');
            try {
                await frappe.require('calendar.bundle.js');
                if (closed) return;
                loader = api.loader(args => frappe.call({method:'rpm_worklog.calendar.events', type:'GET', args}),
                    status, () => calendar?.removeAllEvents(), () => frappe.session.user);
                const create = date => {
                    if (api.create_dialog || !frappe.model.can_create(DT)) return;
                    api.create(date, () => calendar?.refetchEvents());
                };
                calendar = new frappe.FullCalendar(mount[0], api.options(loader.fetch, id => {
                    dialog.hide(); window.location.assign(api.form_url(id));
                }, create));
                calendar.render();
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
        retry.on('click', () => calendar ? calendar.refetchEvents() : init());
        // Frappe calls this after shown.bs.modal, once the dialog is measurable.
        // Rendering immediately after show() can measure the transition's hidden layout.
        dialog.on_page_show = () => { if (!calendar && !closed) init(); };
        dialog.show();
    };
    const attach = () => {
        const list = window.cur_list;
        if (list?.doctype !== DT || list.view_name !== 'List' || !list.page
            || !frappe.user_roles?.includes('RPM Work Log Pilot')) return;
        if (list.page.wrapper.find('[data-rpm-calendar]').length) return true;
        list.page.add_inner_button('我的工作紀錄月曆', api.open).attr('data-rpm-calendar','1');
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
