// Run against a B-only snapshot: intentionally retains HEAD material semantics.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const base='apps/rpm_worklog/rpm_worklog/public/js/';
function element(texts){return {length:1,empty(){return this},text(t){texts.push(t);return this},
    appendTo(){return this},append(){return this},val(){return this},on(){return this},html(){return this},
    attr(){return this},addClass(){return this}};}
(async()=>{
 for(const state of ['Draft','Pending Review','Returned','Approved']){
  for(const write of [0,1]){
   const texts=[],ctx={frappe:{boot:{rpm_worklog_targets_enabled:false},utils:{escape_html:String},ui:{form:{on(){}}}},
    $:()=>element(texts),__:x=>x};
   vm.createContext(ctx);vm.runInContext(fs.readFileSync(base+'mobile_entries.js','utf8'),ctx);
   ctx.rpm_render_mobile_cards({doc:{review_state:state,lines:[{name:'line',idx:1}]},perm:[{write}],
    rpm_mobile_cards:element(texts),fields_dict:{lines:{grid:{}}}});
   const locked=state==='Approved'||!write;
   assert(texts.includes(locked?'查看明細':'編輯工作'));
   assert.equal(texts.includes('新增工作'),!locked);
  }
  const handlers={},texts=[],row={doctype:'RPM Work Log Line',name:'line',idx:1,work_item:'',hours:1},writes=[];
  const frm={doc:{review_state:state,lines:[row]},set_query(){},fields_dict:{work_entry_help:{$wrapper:element(texts)}}};
  let dialogs=0;
  const ctx={frappe:{ui:{form:{on:(dt,h)=>handlers[dt]=h},Dialog:function(){dialogs++;this.fields_dict={matches:{$wrapper:element(texts)},keyword:{$input:element(texts)}};this.get_value=()=>'';this.show=()=>{};}},
   utils:{escape_html:String,debounce:fn=>fn},call:async()=>({message:[]}),confirm:(_,yes)=>yes(),show_alert(){},
   model:{set_value:async(...args)=>writes.push(args)}},locals:{[row.doctype]:{line:row}},$ :()=>element(texts),__:x=>x};
  vm.createContext(ctx);vm.runInContext(fs.readFileSync(base+'item_picker.js','utf8'),ctx);
  ctx.rpm_material_toolbar(frm);
  assert.equal(texts.includes('目前紀錄已鎖定，不能變更物料關聯。'),state==='Approved');
  handlers[row.doctype].search_item(frm,row.doctype,row.name);
  assert.equal(dialogs,state==='Approved'?0:1);
  await handlers[row.doctype].clear_item(frm,row.doctype,row.name);
  assert.equal(writes.length>0,state!=='Approved');writes.length=0;
  await ctx.rpm_choose_item(frm,row,{name:'ITEM',item_name:'Item'});
  assert.equal(writes.length>0,state!=='Approved');
  // Exercise the delegated input handler: Approved must not schedule a search.
  let inputHandler,scheduled=0;
  const wrapper={off(){return this},on(event,selector,fn){if(event==='input.rpmFreeItem')inputHandler=fn;return this}};
  frm.wrapper=wrapper;
  ctx.$=obj=>obj===wrapper?wrapper:{closest:()=>({attr:()=>row.name})};
  ctx.clearTimeout=()=>{};ctx.setTimeout=()=>{scheduled++;return 1};
  handlers['RPM Daily Work Log'].setup(frm);
  inputHandler.call({value:'sho'});
  assert.equal(scheduled,state==='Approved'?0:1);
  const timed={...row,start_time:'09:00',end_time:'11:00',hours:1},timeWrites=[];
  const tc={frappe:{ui:{form:{on(){}}},model:{set_value:(...a)=>timeWrites.push(a)}},
   locals:{[row.doctype]:{line:timed}},flt:Number,precision:()=>3};
  vm.createContext(tc);vm.runInContext(fs.readFileSync(base+'entry_time.js','utf8'),tc);
  tc.rpm_preview_entry_time(frm,row.doctype,row.name);
  assert.equal(timeWrites.length,state==='Approved'?0:1);
 }
 console.log('REVIEW_COMPONENTS_PASS: mobile/write permission; five material state gates; entry-time preview');
})().catch(e=>{console.error(e);process.exitCode=1});
