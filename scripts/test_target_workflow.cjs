const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const handlers={}, props=[]; let calls=0,clears=0;
const frappe={boot:{},session:{user:'self'},ui:{form:{on:(dt,h)=>handlers[dt]=h}},call:()=>{calls++;}};
vm.runInNewContext(fs.readFileSync('apps/rpm_worklog/rpm_worklog/public/js/targets.js','utf8'),{frappe});
const doc={name:'LOG',lines:[{name:'LINE',work_target:'HISTORIC',hours:8.4,quantity:3}]};
const before=JSON.stringify(doc);
const frm={doc,fields_dict:{target_navigation:{$wrapper:{empty:()=>{clears++;}}},lines:{grid:{
    update_docfield_property:(...v)=>props.push(v),reset_grid(){}}}},set_df_property:(...v)=>props.push(v)};
handlers['RPM Daily Work Log'].refresh(frm);
assert.equal(calls,0);assert.equal(clears,1);assert.equal(JSON.stringify(doc),before);
assert(props.some(p=>p[0]==='work_target'&&p[1]==='hidden'&&p[2]===1));
assert(props.some(p=>p[0]==='target_navigation'&&p[1]==='hidden'&&p[2]===1));
frappe.boot.rpm_worklog_targets_enabled=true;frm.fields_dict.target_navigation=null;
handlers['RPM Daily Work Log'].refresh(frm);
assert(props.some(p=>p[0]==='work_target'&&p[1]==='hidden'&&p[2]===0));
assert.equal(JSON.stringify(doc),before);
console.log('TARGET_WORKFLOW_UI_PASS: hidden without clearing references, no target request, reversible');
