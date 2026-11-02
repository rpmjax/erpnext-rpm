// Optional personal calendar. No Page/DocType records or write callbacks.
(() => {
    const DT = 'RPM Daily Work Log';
    const api = frappe.rpm_work_log_calendar = {};
    api.form_url = id => '/desk/rpm-daily-work-log/' + encodeURIComponent(id)
        + '?sidebar=' + encodeURIComponent('我的工作紀錄');
    api.options = (fetchEvents, openEvent) => ({
        plugins: frappe.FullCalendar.Plugins, locale: 'zh-tw', initialView: 'dayGridMonth',
        headerToolbar: {left: 'prev,next today', center: 'title', right: ''},
        buttonText: {today: '今天'}, firstDay: 1, weekends: true,
        editable: false, eventStartEditable: false, eventDurationEditable: false,
        droppable: false, selectable: false, navLinks: false, displayEventTime: false,
        dayMaxEvents: false, height: 'auto', events: fetchEvents,
        eventClick: info => { info.jsEvent?.preventDefault(); openEvent(info.event.id); },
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
    api.open = () => {
        if (api.dialog) { api.dialog.show(); return; }
        const dialog = new frappe.ui.Dialog({title:'我的工作紀錄月曆', size:'extra-large',
            fields:[{fieldname:'calendar',fieldtype:'HTML'}]});
        api.dialog = dialog;
        const root = dialog.fields_dict.calendar.$wrapper;
        $('<p class="text-muted">').text('點選已保存的工作紀錄可開啟原單；日期與空白格不提供新增或編輯。').appendTo(root);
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
                calendar = new frappe.FullCalendar(mount[0], api.options(loader.fetch, id => {
                    dialog.hide(); window.location.assign(api.form_url(id));
                }));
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
    frappe.router.on('change', () => { api.dialog?.hide(); schedule(); });
    $(document).on('page-change.rpm-work-log-calendar', schedule);
})();
