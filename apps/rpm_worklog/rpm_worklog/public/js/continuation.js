// Optional personal continuation dialogs. Server actions own all metadata writes.
(() => {
    const DT = 'RPM Daily Work Log', BASE = 'rpm_worklog.continuation_api.';
    const ui = frappe.rpm_continuation = {};
    const dialogs = new Set();
    const progress = {'In Progress':'進行中', Blocked:'擱置', Completed:'已完成'};
    const esc = value => frappe.utils.escape_html(String(value ?? ''));
    ui.form_url = name => '/desk/rpm-daily-work-log/' + encodeURIComponent(name);
    ui.roles_ok = () => frappe.session.user !== 'Guest' && frappe.user_roles?.includes('RPM Work Log Pilot');
    ui.error_text = error => {
        const type = error?.exc_type || error?.responseJSON?.exc_type;
        if (type === 'PermissionError' || [401,403].includes(error?.status))
            return '無法操作這筆紀錄，請確認本人權限或重新登入。';
        if (['ContinuationConflict','TimestampMismatchError','QueryTimeoutError','QueryDeadlockError','UniqueValidationError'].includes(type))
            return '資料已變更或正在被操作，請重新載入清單／今日紀錄後再試一次。';
        if (type === 'ValidationError')
            return '未完成儲存：請確認必填資料；紀錄可能已核准或不再符合操作條件，請重新載入後再試。';
        return '操作失敗，請重新載入後再試；請勿重複連按儲存。';
    };
    ui.request = async (method, args = {}) => {
        const response = await frappe.call({method:BASE + method, args,
            type:method.startsWith('get_') ? 'GET' : 'POST'});
        if (response.exc || !response.message) throw response;
        return response.message;
    };
    ui.clean = frm => {
        if (frm && (frm.is_new() || frm.is_dirty())) {
            frappe.msgprint('請先保存或自行取消原表單的修改，再操作待續工作。');
            return false;
        }
        return true;
    };
    ui.mutate = async (method, args, frm, user) => {
        if (!ui.clean(frm)) return null;
        if (frappe.session.user !== user) throw {exc_type:'PermissionError'};
        const name = frm?.doc.name;
        frappe.dom.freeze('正在儲存待續工作…');
        try {
            const result = await ui.request(method, args);
            if (frappe.session.user !== user) throw {exc_type:'PermissionError'};
            if (method === 'track_selected' && result.rows?.length === 0) return result;
            // Freeze prevents user typing while saving/reloading. Never discard
            // a dirty form, including changes from another async client script.
            if (frm && frm.doc.name === name && !frm.is_dirty()) {
                try { await frm.reload_doc(); }
                catch (_) { frappe.msgprint('伺服器已完成操作，但原表單重新載入失敗；請手動重新載入，不要重複操作。'); }
            }
            else if (frm?.is_dirty()) frappe.msgprint('伺服器已完成操作；原表單有未保存修改，未自動重載。請先保留內容，再手動重新載入。');
            return result;
        } finally { frappe.dom.unfreeze(); }
    };

    ui.track_summary = result => [
        result.rows.length ? `已加入 ${result.rows.length} 筆` : '沒有新增待續工作',
        result.already_tracked.length ? `${result.already_tracked.length} 筆已在待續追蹤` : '',
        result.already_continued.length ? `${result.already_continued.length} 筆已續接，已略過` : '',
    ].filter(Boolean).join('；') + '。';
    function style() {
        if (document.getElementById('rpm-continuation-style')) return;
        $('<style id="rpm-continuation-style">').text(`
            .rpm-continuation-card {border:1px solid var(--border-color,#ddd);border-radius:8px;padding:12px;margin:10px 0;min-width:0;overflow-wrap:anywhere}
            .rpm-continuation-actions {display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
            .rpm-continuation-actions .btn {white-space:normal;min-height:44px}
            .rpm-continuation-status {white-space:pre-wrap;overflow-wrap:anywhere}
            @media(max-width:600px) {.rpm-continuation-actions > * {flex:1 1 130px;max-width:100%}}
        `).appendTo(document.head);
    }
    function button(area, label, action) {
        return $('<button type="button" class="btn btn-default">').text(label).appendTo(area).on('click', action);
    }
    function link(area, name, label = '開啟原始紀錄') {
        return $('<a class="btn btn-default" target="_blank" rel="noopener">')
            .attr('href', ui.form_url(name)).text(label).appendTo(area);
    }
    ui.actions = flags => [
        ['can_track','加入待續工作','track_continuation'],
        ['can_stop','移出待續工作','stop_continuation'],
        ['can_resume','加入待續工作','resume_continuation'],
    ].filter(([flag]) => flags[flag] === true);

    ui.open = async frm => {
        if (!ui.roles_ok() || !ui.clean(frm)) return;
        style();
        const user = frappe.session.user;
        const name = frm?.doc.name;
        const dialog = new frappe.ui.Dialog({title:frm ? '本單待續工作' : '我的待續工作',
            fields:[{fieldname:'content', fieldtype:'HTML'}]});
        const root = dialog.fields_dict.content.$wrapper;
        $('<p>').text('待續工作為選用功能；一般工作紀錄可照常填報。').appendTo(root);
        const status = $('<p class="rpm-continuation-status" role="status" aria-live="polite">').appendTo(root);
        const toolbar = $('<div class="rpm-continuation-actions">').appendTo(root);
        const cards = $('<div>').appendTo(root);
        let closed = false, generation = 0, busy = false;
        dialogs.add(dialog);
        dialog.onhide = () => {closed = true; generation++; dialogs.delete(dialog);};
        async function load() {
            const ticket = ++generation;
            cards.empty(); status.text('正在載入…');
            try {
                if (frappe.session.user !== user) throw {exc_type:'PermissionError'};
                if (frm && (!ui.clean(frm) || frm.doc.name !== name)) {
                    status.text('原表單已變更，請保存或取消修改後重新開啟。'); return;
                }
                const data = await ui.request(frm ? 'get_continuation_actions' : 'get_current_continuations',
                    frm ? {work_log_id:name} : {});
                if (closed || ticket !== generation) return;
                if (frappe.session.user !== user) throw {exc_type:'PermissionError'};
                if (!Array.isArray(data.rows)) throw new Error('Invalid response');
                if (frm && (data.work_log !== name || String(data.modified) !== String(frm.doc.modified)
                    || data.rows.length !== frm.doc.lines.length
                    || data.rows.some(r=>!frm.doc.lines.some(line=>line.name===r.line_id)))) {
                    status.text('原紀錄已變更，請先使用表單「重新載入」取得最新資料。'); return;
                }
                const rows = frm ? data.rows.map(flags => ({...frm.doc.lines.find(r=>r.name===flags.line_id),
                    ...flags, work_log:name, work_date:frm.doc.work_date})) : data.rows;
                if (!frm) {
                    const eligibility = new Map();
                    for (const workLog of new Set(rows.map(r=>r.work_log))) {
                        const d = await ui.request('get_continuation_actions',{work_log_id:workLog});
                        for (const flags of d.rows) eligibility.set(flags.line_id, flags);
                    }
                    if (closed || ticket !== generation) return;
                    if (frappe.session.user !== user) throw {exc_type:'PermissionError'};
                    for (const row of rows) row.can_continue = eligibility.get(row.line_id)?.can_continue === true;
                }
                status.text(rows.length ? '' : '目前沒有待續工作。');
                for (const row of rows) {
                    const card = $('<section class="rpm-continuation-card">').appendTo(cards);
                    $('<strong>').text(row.work_item || '（未填工作內容）').appendTo(card);
                    $('<p>').text(`原紀錄日期：${row.work_date}｜目前進度：${progress[row.result] || row.result || '—'}`).appendTo(card);
                    const actions = $('<div class="rpm-continuation-actions">').appendTo(card);
                    link(actions, row.work_log);
                    for (const [,label,method] of ui.actions(row)) button(actions, label, async () => {
                        if (busy) return;
                        busy = true; actions.find('button').prop('disabled',true);
                        try {
                            const result = await ui.mutate(method, {line_id:row.line_id}, frm, user);
                            if (result) await load();
                        } catch (error) {await load(); status.text(ui.error_text(error));}
                        finally {busy = false; actions.find('button').prop('disabled',false);}
                    });
                    if (row.can_continue === true) button(actions, '今天繼續', () => ui.today(row, frm, load));
                }
            } catch (error) {
                if (!closed && ticket === generation) {cards.empty(); status.text(ui.error_text(error));}
            }
        }
        button(toolbar, '重新載入清單', load);
        if (frm) button(toolbar, '我的待續工作', () => {dialog.hide(); ui.open();});
        dialog.show(); await load();
        return dialog;
    };

    ui.add_to_log = (frm, source) => {
        if (frm.doc.review_state === 'Approved' || frm.doc.name === source.work_log
            || !frm.doc.work_date || String(source.work_date) > frm.doc.work_date
            || (frm.doc.lines || []).some(row => row.rpm_continuation_source === source.line_id))
            return false;
        const values = {
            rpm_continuation_source:source.line_id,
            work_item:source.work_item, activity_type:source.activity_type,
            item_code:source.item_code, item_name_snapshot:source.item_name_snapshot,
            record_quantity:source.record_quantity, uom:source.uom,
            hours:0, quantity:0, note:'', start_time:null, end_time:null, result:'In Progress',
        };
        const first = frm.doc.lines?.[0];
        const empty_first = frm.is_new() && first?.__islocal
            && ['work_item','activity_type','note','start_time','end_time','item_code',
                'item_name_snapshot','item_stock_uom','uom','work_target','continued_from',
                'rpm_continuation_source'].every(field => first[field] == null || first[field] === '')
            && ['hours','quantity','record_quantity','item_conversion_factor']
                .every(field => Number(first[field] ?? 0) === 0)
            && (!first.result || first.result === 'In Progress')
            && (!first.continuation_state || first.continuation_state === 'Not Tracked');
        if (empty_first) Object.assign(first, values);
        else frm.add_child('lines', values);
        frm.dirty();
        frm.refresh_field('lines');
        return true;
    };

    ui.pick_for_log = async frm => {
        const user = frappe.session.user, doc = frm.doc, date = doc.work_date;
        if (!date) { frappe.msgprint('請先選擇工作日期。'); return; }
        style();
        const dialog = new frappe.ui.Dialog({title:'帶入待續工作',
            fields:[{fieldname:'content',fieldtype:'HTML'}]});
        dialogs.add(dialog);
        let closed = false;
        dialog.onhide = () => {closed = true; dialogs.delete(dialog);};
        const root = dialog.fields_dict.content.$wrapper;
        const status = $('<p class="rpm-continuation-status" role="status">')
            .text('正在載入…').appendTo(root);
        dialog.show();
        try {
            const {rows} = await ui.request('get_current_continuations', {to_date:date});
            if (closed || frappe.session.user !== user) return;
            const options = rows.filter(row => row.work_log !== doc.name
                && !(doc.lines || []).some(line => line.rpm_continuation_source === row.line_id));
            status.text(options.length ? '帶入後請在工作列填寫本日工時、數量、處理內容與結果，再使用原本的儲存。'
                : '這個日期沒有可帶入的待續工作。');
            for (const row of options) {
                const card = $('<section class="rpm-continuation-card">').appendTo(root);
                $('<strong>').text(row.work_item).appendTo(card);
                $('<p>').text(`${row.work_date}｜${progress[row.result] || row.result}`).appendTo(card);
                button(card, '帶入目前工作紀錄', () => {
                    if (frm.doc !== doc || frm.doc.work_date !== date || frappe.session.user !== user) {
                        status.text('目前表單或日期已變更，請重新開啟待續清單。');
                        return;
                    }
                    if (!ui.add_to_log(frm, row)) {
                        status.text('這筆待續工作已帶入或目前無法編輯。');
                        return;
                    }
                    dialog.hide();
                    frappe.show_alert({message:'已帶入工作列，填妥後請儲存。', indicator:'blue'});
                });
            }
        } catch (error) { if (!closed) status.text(ui.error_text(error)); }
    };

    ui.protected_row = row => Boolean(row && !row.__islocal &&
        (row.continued_from || ['Tracked', 'Stopped'].includes(row.continuation_state)));
    const delete_message = '所選工作列含待續歷史，無法刪除。工作列及其他未儲存的修改已保留。若只是停止追蹤，請使用「移出待續工作」。';

    ui.guard_grid_delete = (frm, grid) => {
        if (grid.rpm_continuation_delete_guard) return;
        grid.rpm_continuation_delete_guard = true;
        const protect = (method, rows) => {
            const original = grid[method];
            grid[method] = function (...args) {
                if (rows().some(ui.protected_row)) {
                    frappe.msgprint(delete_message);
                    return;
                }
                return original.apply(this, args);
            };
        };
        // Frappe's Delete All skips the per-row removal event.
        protect('delete_rows', () => grid.get_selected_children());
        protect('delete_all_rows', () => frm.doc.lines || []);
    };

    frappe.ui?.form?.on?.('RPM Work Log Line', {
        before_lines_remove(frm, _cdt, cdn) {
            if (ui.protected_row((frm.doc.lines || []).find(row => row.name === cdn))) {
                frappe.throw(delete_message);
            }
        },
    });

    let mobileObserver;
    ui.attach_grid = frm => {
        mobileObserver?.disconnect();
        const grid = frm.fields_dict?.lines?.grid;
        if (!grid?.wrapper) return;
        ui.guard_grid_delete(frm, grid);
        const area = frm.rpm_continuation_grid || (frm.rpm_continuation_grid =
            $('<div class="rpm-continuation-actions">').insertBefore(grid.wrapper));
        area.empty();
        const current = frm.is_new();
        if (!ui.roles_ok() || frm.doc.review_state === 'Approved'
            || (current ? !frm.perm?.[0]?.create : !frm.perm?.[0]?.write || frm.doc.owner !== frappe.session.user)) return;
        style();
        button(area, '帶入待續工作', () => ui.pick_for_log(frm));
        if (!current && frm.rpm_mobile_cards?.[0]) {
            const mobile = frm.rpm_mobile_cards;
            const addChecks = () => mobile.children('.rpm-mobile-work-card').each((index, node) => {
                const row = frm.doc.lines?.[index];
                const card = $(node);
                if (!row || row.__islocal || card.find('.rpm-continuation-select').length) return;
                const label = $('<label class="me-2">').appendTo(card);
                $('<input type="checkbox" class="rpm-continuation-select">').val(row.name).appendTo(label);
                label.append(' 選擇此列');
            });
            mobileObserver = new MutationObserver(addChecks);
            mobileObserver.observe(mobile[0], {childList:true});
            addChecks();
        }
        if (!current) button(area, '將勾選列加入待續', async event => {
            if (!ui.clean(frm)) return;
            const names = [...new Set([
                ...grid.get_selected(),
                ...(frm.rpm_mobile_cards?.find('input.rpm-continuation-select:checked').map((_, el) => el.value).get() || []),
            ])];
            if (!names.length) { frappe.msgprint('請先勾選要加入待續的工作列。'); return; }
            const control = $(event.currentTarget).prop('disabled', true);
            try {
                const result = await ui.mutate('track_selected', {work_log_id:frm.doc.name, line_ids:names,
                    expected_modified:frm.doc.modified}, frm, frappe.session.user);
                if (result) frappe.show_alert({message:ui.track_summary(result),
                    indicator:result.rows.length ? 'green' : 'blue'});
            } catch (error) { frappe.msgprint(ui.error_text(error)); }
            finally { control.prop('disabled', false); }
        });
    };

    ui.today = async (source, frm, after = async()=>{}) => {
        if (!ui.clean(frm)) return;
        style();
        const user = frappe.session.user;
        let choices = [], closed = false, busy = false, generation = 0;
        const dialog = new frappe.ui.Dialog({title:'今天繼續', fields:[
            {fieldname:'notice',fieldtype:'HTML'},
            {fieldname:'destination',label:'今日工作紀錄',fieldtype:'Select',options:[''],reqd:1},
            {fieldname:'work_item',label:'今日工作內容',fieldtype:'Data',default:source.work_item || '',reqd:1},
            {fieldname:'hours',label:'今日工時',fieldtype:'Float',reqd:1},
            {fieldname:'result',label:'今日結果',fieldtype:'Select',options:['','進行中','擱置','已完成'],reqd:1},
        ],primary_action_label:'確認儲存',primary_action:save});
        const notice = dialog.fields_dict.notice.$wrapper;
        const status = $('<p class="rpm-continuation-status" role="status">').appendTo(notice);
        const reload = button(notice, '重新載入今日紀錄', load);
        dialogs.add(dialog);
        dialog.onhide = () => {closed = true; generation++; dialogs.delete(dialog);};
        async function load() {
            if (busy) return;
            const ticket = ++generation;
            choices = []; dialog.get_primary_btn().prop('disabled',true);
            dialog.set_value('destination',''); status.text('正在載入今日可用紀錄…');
            try {
                const data = await ui.request('get_today_destination_options');
                if (closed || ticket !== generation) return;
                if (frappe.session.user !== user) throw {exc_type:'PermissionError'};
                if (!Array.isArray(data.destinations)) throw new Error('Invalid response');
                choices = data.destinations;
                const options = ['', ...(data.can_create ? ['建立新的今日紀錄'] : []), ...choices.map(r=>r.name)];
                dialog.set_df_property('destination','options',options);
                dialog.set_value('destination','');
                status.text(`今天：${data.date}。請明確選擇紀錄並填寫今天的工時與結果；取消不會儲存。`);
                dialog.get_primary_btn().prop('disabled',false);
            } catch (error) { if (!closed && ticket === generation) status.text(ui.error_text(error)); }
        }
        async function save() {
            if (busy || closed) return;
            const values = dialog.get_values();
            if (!values) return;
            const results = {'進行中':'In Progress','擱置':'Blocked','已完成':'Completed'};
            if (!values.destination || !String(values.work_item || '').trim()
                || !Number.isFinite(Number(values.hours)) || Number(values.hours) <= 0 || Number(values.hours) > 24 || !results[values.result]) {
                status.text('請選擇今日紀錄並填寫工作內容、有效工時（大於 0 至 24）與今日結果。'); return;
            }
            const chosen = choices.find(r=>r.name===values.destination);
            const create = values.destination === '建立新的今日紀錄';
            if (!create && !chosen) {status.text('請重新載入並選擇今日紀錄。');return;}
            const args = {line_id:source.line_id, facts:{work_item:values.work_item,
                hours:Number(values.hours), result:results[values.result]},
                // Frappe form-encodes scalars: use the API's explicit '1' wire value.
                ...(create ? {create_new:1} : {destination:chosen.name,expected_modified:chosen.modified})};
            busy = true; reload.prop('disabled',true); dialog.get_primary_btn().prop('disabled',true);
            try {
                const result = await ui.mutate('continue_today', args, frm, user);
                if (!result) return;
                dialog.hide(); await after();
                frappe.msgprint({title:'已儲存今日工作',message:`<a target="_blank" rel="noopener" href="${esc(ui.form_url(result.work_log))}">開啟今日工作紀錄</a>`});
            } catch (error) {
                busy = false;
                await load(); // Read-only refresh; never retry the mutation.
                status.text(ui.error_text(error));
            }
            finally {busy = false; reload.prop('disabled',false); dialog.get_primary_btn().prop('disabled',false);}
        }
        dialog.show(); await load();
        return dialog;
    };
    ui.attach_form = frm => {
        if (frm?.doctype !== DT && frm?.doc?.doctype !== DT) return;
        if (!ui.roles_ok() || frm.is_new() || frm.doc.owner !== frappe.session.user) return;
        if (!$(frm.page.wrapper).find('[data-rpm-continuation-form]').length
            || !frm.page.is_in_group_button_dropdown(frm.page.menu,'li > a.grey-link > span','待續工作'))
            frm.add_custom_button('待續工作', () => ui.open(frm)).attr('data-rpm-continuation-form','1');
    };
    let formObserver;
    ui.watch_form = frm => {
        formObserver?.disconnect();
        if (frm?.doc?.doctype !== DT || !frm.page?.menu?.[0]) return;
        ui.attach_grid(frm);
        // Save-state refresh can rebuild only the overflow menu after form-refresh.
        // Keep its native duplicate-safe entry in sync with the desktop button.
        formObserver = new MutationObserver(()=>ui.attach_form(frm));
        formObserver.observe(frm.page.menu[0],{childList:true,subtree:true});
        ui.attach_form(frm);
    };
    const attach = () => {
        const list = window.cur_list;
        if (list?.doctype !== DT || list.view_name !== 'List' || !list.page?.wrapper || !ui.roles_ok()) return false;
        if (!list.page.wrapper.find('[data-rpm-continuation-list]').length)
            list.page.add_inner_button('我的待續工作', () => ui.open()).attr('data-rpm-continuation-list','1');
        return true;
    };
    let observer;
    function schedule() {
        observer?.disconnect();
        const route = frappe.get_route();
        if (route[0] !== 'List' || route[1] !== DT || (route[2] && route[2] !== 'List') || !ui.roles_ok()) return;
        observer = new MutationObserver(()=>{if (attach()) observer.disconnect();});
        observer.observe(document.body,{childList:true,subtree:true});
        frappe.after_ajax(()=>{const r=frappe.get_route(); if(r[0]==='List'&&r[1]===DT&&attach()) observer.disconnect();});
    }
    frappe.router.on('change',()=>{formObserver?.disconnect(); mobileObserver?.disconnect();
        for (const dialog of [...dialogs]) dialog.hide(); schedule();});
    $(document).on('page-change.rpm-continuation',schedule)
        .on('form-refresh.rpm-continuation',(_,frm)=>frappe.after_ajax(()=>ui.watch_form(frm)));
})();
