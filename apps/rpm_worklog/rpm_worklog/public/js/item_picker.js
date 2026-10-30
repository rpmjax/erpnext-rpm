frappe.ui.form.on('RPM Daily Work Log', {
    setup(frm) {
        frm.set_query('item_code', 'lines', () => ({query:'rpm_worklog.items.link_query'}));
        let sequence = 0, timer, menu, options = [], active = -1, choose;
        const close = () => { ++sequence; clearTimeout(timer); if (menu) menu.remove(); menu = null; options = []; active = -1; };
        $(frm.wrapper).on('focusin.rpmMaterialTarget click.rpmMaterialTarget', '[data-fieldname="lines"] .grid-row', function() {
            const name = $(this).attr('data-name');
            if ((frm.doc.lines || []).some(r => r.name === name) && frm.rpm_material_row !== name) {
                frm.rpm_material_row = name;
                rpm_material_toolbar(frm);
            }
        });
        $(frm.wrapper).on('input.rpmFreeItem', 'input[data-fieldname="work_item"]', function() {
            close();
            const input = this, text = input.value;
            const name = $(input).closest('.grid-row').attr('data-name');
            const row = (frm.doc.lines || []).find(r => r.name === name);
            if (!row || !text || (frm.doc.review_state === 'Approved')) return;
            const request = sequence;
            timer = setTimeout(async () => {
                try {
                    const {message:items} = await frappe.call('rpm_worklog.items.search_items', {text});
                    if (request !== sequence || document.activeElement !== input) return;
                    const rect = input.getBoundingClientRect();
                    menu = $('<div role="listbox" class="dropdown-menu" style="display:block;position:fixed;z-index:2000;max-height:240px;overflow:auto">').css({top:rect.bottom,left:rect.left,width:Math.min(420,window.innerWidth-rect.left-12)}).appendTo(document.body);
                    $('<div class="text-muted" style="padding:8px">').text('可直接保留輸入文字；點選以下物料才建立關聯。').appendTo(menu);
                    choose = async item => {
                        const typed = input.value;
                        close();
                        // Commit the editor before applying the selected material.
                        input.blur();
                        await frappe.model.set_value(row.doctype,row.name,'work_item',typed);
                        await rpm_choose_item(frm,row,item);
                        frm.refresh_field('lines');
                    };
                    items.forEach(item => $('<button type="button" class="dropdown-item" style="white-space:normal">').text(`${item.name} | ${item.item_name}`).appendTo(menu)
                        .on('mousedown', e => e.preventDefault()).on('click', () => choose(item)));
                    options = items;
                } catch (e) { close(); }
            },250);
        }).on('keydown.rpmFreeItem', 'input[data-fieldname="work_item"]', function(e) {
            if (!menu || !options.length || e.isComposing) return;
            if (['ArrowDown','ArrowUp','Enter','Escape'].includes(e.key)) {
                if (e.key === 'Enter' && active < 0) return;
                e.preventDefault(); e.stopImmediatePropagation();
                if (e.key === 'Escape') { close(); return; }
                if (e.key === 'Enter') { choose(options[active]); return; }
                active = (active + (e.key === 'ArrowDown' ? 1 : (active < 0 ? 0 : -1)) + options.length) % options.length;
                menu.find('button').each(function(i) {
                    $(this).attr('role','option').attr('aria-selected',i === active ? 'true' : 'false')
                        .css({background:i === active ? '#dcecff' : '',color:i === active ? '#123c69' : '',outline:i === active ? '2px solid #1677d2' : ''});
                    if (i === active) this.scrollIntoView({block:'nearest'});
                });
            }
        }).on('focusout.rpmFreeItem', 'input[data-fieldname="work_item"]', close);
    },
    refresh(frm) { rpm_material_toolbar(frm); }
});
function rpm_material_toolbar(frm) {
    const area = frm.fields_dict.work_entry_help.$wrapper;
    area.empty();
    $('<p>').text('「工作內容／物料」可自由填寫，例如跨部門協助；輸入 sho 可搜尋物料，點選候選才建立關聯。修改文字會解除原物料關聯。').appendTo(area);
    const rows = frm.doc.lines || [];
    if (!rows.length) { $('<p>').text('請先按「添加行」建立工作列。').appendTo(area); return; }
    const locked = (frm.doc.review_state === 'Approved');
    if (locked) { $('<p>').text('目前紀錄已鎖定，不能變更物料關聯。').appendTo(area); return; }
    const label = $('<label>').text('操作工作列：').appendTo(area);
    const select = $('<select class="form-control" style="display:inline-block;width:auto;max-width:100%;margin:0 8px">').appendTo(label);
    $('<option>').val('').text('請選擇目標工作列').appendTo(select);
    rows.forEach(row => $('<option>').val(row.name).text(`第 ${row.idx} 列${row.item_code ? '｜' + row.item_code : '｜未關聯物料'}`).appendTo(select));
    if (rows.some(row => row.name === frm.rpm_material_row)) select.val(frm.rpm_material_row);
    select.on('change', () => { frm.rpm_material_row = select.val(); });
    const action = event => {
        const row = (frm.doc.lines || []).find(row => row.name === select.val());
        if (!row) { frappe.msgprint('請先選擇要操作的工作列。'); return; }
        if (row) { frm.rpm_material_row = row.name; frm.script_manager.trigger(event,row.doctype,row.name); }
    };
    $('<button type="button" class="btn btn-primary" style="margin:4px">').text(__('Search Item')).appendTo(area).on('click', () => action('search_item'));
    $('<button type="button" class="btn btn-default" style="margin:4px">').text('清空內容與物料關聯').appendTo(area).on('click', () => action('clear_item'));
}
frappe.ui.form.on('RPM Work Log Line', {
    form_render(frm,cdt,cdn) {
        const form = frm.fields_dict.lines.grid.grid_rows_by_docname[cdn]?.grid_form;
        if (!form) return;
        const fields = form.fields_dict;
        fields.clear_item?.$input.text('清空內容與物料關聯');
        // Group existing controls without replacing their inputs or event handlers.
        for (const [names, cls] of [
            [['search_item','clear_item'],'rpm-material-actions'],
            [['start_time','end_time'],'rpm-entry-times']
        ]) {
            const first = fields[names[0]]?.$wrapper, second = fields[names[1]]?.$wrapper;
            if (!first?.length || !second?.length || first.parent().hasClass(cls)) continue;
            const group = $('<div>').addClass(cls).insertBefore(first);
            group.append(first,second);
        }
        if (!document.getElementById('rpm-entry-layout')) {
            $('<style id="rpm-entry-layout">').text(`
                .rpm-material-actions {display:flex;flex-wrap:wrap;gap:8px}
                .rpm-material-actions > .frappe-control {width:auto;min-width:0}
                .rpm-entry-times {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:0 16px}
                .rpm-entry-times > .frappe-control {width:100%;max-width:none;min-width:0}
            `).appendTo(document.head);
        }
    },
    work_item(frm,cdt,cdn) {
        return frappe.model.set_value(cdt,cdn,{item_code:'',item_name_snapshot:'',item_stock_uom:'',item_conversion_factor:0});
    },
    lines_add(frm,cdt,cdn) { frm.rpm_material_row = cdn; rpm_material_toolbar(frm); },
    lines_remove(frm) { rpm_material_toolbar(frm); },
    item_code(frm, cdt, cdn) { frappe.model.set_value(cdt, cdn, 'item_name_snapshot', ''); rpm_material_toolbar(frm); },
    search_item(frm, cdt, cdn) {
        if ((frm.doc.review_state === 'Approved')) return;
        const row = locals[cdt][cdn];
        const dialog = new frappe.ui.Dialog({title:`搜尋物料 — 第 ${row.idx} 列`,fields:[
            {fieldname:'keyword',label:__('Item code or name'),fieldtype:'Data'},
            {fieldname:'matches',fieldtype:'HTML'}
        ]});
        let sequence = 0;
        const search = () => {
            const request = ++sequence;
            const area = dialog.fields_dict.matches.$wrapper;
            area.text(__('Searching...'));
            frappe.call('rpm_worklog.items.search_items',{text:dialog.get_value('keyword') || ''}).then(r => {
                if (request !== sequence) return;
                area.empty();
                $('<p>').text(__('Up to 20 results. Refine your search if needed.')).appendTo(area);
                if (!r.message.length) $('<p>').text(__('No matching items. You can still enter work content freely.')).appendTo(area);
                for (const item of r.message) {
                    $('<button type="button" class="btn btn-default" style="display:block;margin:6px 0;text-align:left;white-space:normal">')
                    .text(`${item.name} | ${item.item_name}`).appendTo(area).on('click', async () => {
                        await rpm_choose_item(frm,row,item);
                        dialog.hide(); frm.refresh_field('lines');
                    });
                }
            }).catch(() => { if (request === sequence) area.text(__('Search failed. Please try again.')); });
        };
        dialog.fields_dict.keyword.$input.on('input',frappe.utils.debounce(search,300));
        dialog.show(); search();
    },
    clear_item(frm,cdt,cdn) {
        if ((frm.doc.review_state === 'Approved')) return;
        return frappe.model.set_value(cdt,cdn,{work_item:'',item_code:'',item_name_snapshot:'',item_stock_uom:'',item_conversion_factor:0});
    }
});
async function rpm_choose_item(frm,row,item) {
    const valid = () => (frm.doc.lines || []).includes(row) && !(frm.doc.review_state === 'Approved');
    if (!valid()) return;
    const text = `${item.name} | ${item.item_name}`.slice(0,140);
    await frappe.model.set_value(row.doctype,row.name,'work_item',text);
    await frappe.model.set_value(row.doctype,row.name,'item_code',item.name);
    await frappe.model.set_value(row.doctype,row.name,'item_name_snapshot',item.item_name);
}
