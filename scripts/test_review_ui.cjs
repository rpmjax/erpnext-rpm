const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
let events;
vm.runInNewContext(fs.readFileSync('apps/rpm_worklog/rpm_worklog/public/js/employee_review.js','utf8'),{
    frappe:{ui:{form:{on:(dt,e)=>events=e}}},__:x=>x
});
for(const state of ['Draft','Pending Review','Returned','Approved']) for(const write of [0,1]){
    const properties={},buttons=[];
    let disabled=!write,intro='',enabledCalls=0;
    const frm={doc:{review_state:state},perm:[{write}],set_df_property:(f,k,v)=>properties[f]=v,
        disable_save:()=>disabled=true,enable_save:()=>{disabled=false;enabledCalls++;},set_intro:t=>intro=t,
        page:{clear_secondary_action(){},set_secondary_action:t=>buttons.push(t)},
        is_new:()=>false,add_custom_button(){}};
    events.refresh(frm);
    assert.equal(disabled,state==='Approved'||!write);
    assert.equal(enabledCalls,write&&state!=='Approved'?1:0);
    for(const field of ['title','work_date','lines']) assert.equal(properties[field],state==='Approved'?1:0);
    assert.equal(buttons.length,['Draft','Returned'].includes(state)?1:0);
    assert.equal(!!intro,state==='Approved');
}
console.log('REVIEW_UI_PASS: four states, all three fields, resubmit, notice, no enable_save without write permission');
