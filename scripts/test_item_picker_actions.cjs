const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const handlers = {};
const facts = {hours:2, quantity:3, result:'In Progress', note:'keep', start_time:'09:00:00', end_time:'11:00:00', uom:'Box', record_quantity:3, work_target:'historical-target'};
const row = {doctype:'RPM Work Log Line', name:'line1', ...facts};
const other = {...row, name:'line2', work_item:'other', item_code:'OTHER'};
const originalOther = JSON.stringify(other);
const frm = {doc:{lines:[row,other],review_state:'Draft'}};
const context = {
    frappe:{ui:{form:{on:(dt,events)=>handlers[dt]=events}},
        model:{set_value:async(dt,name,key,value)=>{
            const target = frm.doc.lines.find(r=>r.name===name);
            for (const [field, val] of Object.entries(typeof key==='string'?{[key]:value}:key)) {
                if (target[field] === val) continue;
                target[field] = val;
                // Model field-change callbacks, including metadata reset before selection.
                if (handlers[dt]?.[field]) await handlers[dt][field](frm,dt,name);
            }
        }},
        confirm:()=>{throw Error('Unexpected confirmation');},
        show_alert:()=>{throw Error('Unexpected success alert');}},
};
vm.createContext(context);
vm.runInContext(fs.readFileSync('apps/rpm_worklog/rpm_worklog/public/js/item_picker.js','utf8'),context);
// Toolbar rendering is separate from the value-change contract tested here.
context.rpm_material_toolbar = () => {};
const line = handlers['RPM Work Log Line'];
function seed() {
    Object.assign(row, {work_item:'OLD | Old',item_code:'OLD',item_name_snapshot:'Old',item_stock_uom:'Each',item_conversion_factor:12});
}
function preserved() {
    for (const [key,value] of Object.entries(facts)) assert.equal(row[key],value,key);
    assert.equal(JSON.stringify(other),originalOther);
}
function unlinked() {
    assert.equal(row.item_code,''); assert.equal(row.item_name_snapshot,'');
    assert.equal(row.item_stock_uom,''); assert.equal(row.item_conversion_factor,0);
}
(async()=>{
    for (const state of ['Draft','Pending Review','Returned']) {
        frm.doc.review_state=state;
        seed();
        await context.rpm_choose_item(frm,row,{name:'NEW',item_name:'新物料'});
        assert.equal(row.work_item,'NEW | 新物料');
        assert.equal(row.item_code,'NEW'); assert.equal(row.item_name_snapshot,'新物料');
        assert.equal(row.item_stock_uom,''); assert.equal(row.item_conversion_factor,0);
        preserved();
        await context.frappe.model.set_value(row.doctype,row.name,'work_item','我的新文字');
        assert.equal(row.work_item,'我的新文字'); unlinked(); preserved();
        seed();
        await line.clear_item(frm,row.doctype,row.name);
        assert.equal(row.work_item,''); unlinked(); preserved();
        assert.equal(frm.doc.review_state,state);
    }
    frm.doc.review_state='Approved'; seed();
    const approved=JSON.stringify(row);
    await line.clear_item(frm,row.doctype,row.name);
    await context.rpm_choose_item(frm,row,{name:'DENIED',item_name:'denied'});
    line.search_item(frm,row.doctype,row.name); // Must return before Dialog/locals access.
    assert.equal(JSON.stringify(row),approved); preserved();
    console.log('ITEM_ACTIONS_PASS: Draft/Pending Review/Returned select-edit-clear, metadata, preserved facts, state preservation; Approved select/search/clear blocked');
})().catch(e=>{console.error(e);process.exitCode=1;});
