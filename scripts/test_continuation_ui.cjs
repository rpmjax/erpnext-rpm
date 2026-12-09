// Executable UI/controller harness; no browser geometry or HTTP claims.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('apps/rpm_worklog/rpm_worklog/public/js/continuation.js','utf8');
const nodes=[],dialogs=[],messages=[],calls=[],observers=[];
let routeHandler,formHandler,reply,freezes=0,unfreezes=0;
let lineEvents;
class Element {
    constructor(tag='div'){this.tag=tag;this.children=[];this.handlers={};this.attrs={};this.props={};this.value='';nodes.push(this);}
    text(v){if(v===undefined)return this.value;this.value=String(v);return this;}
    appendTo(parent){parent.children.push(this);return this;}
    on(name,fn){this.handlers[name]=fn;if(name.startsWith('form-refresh'))formHandler=fn;return this;}
    one(name,fn){this.handlers[name]=()=>{delete this.handlers[name];return fn();};return this;}
    insertBefore(anchor){this[0]={parentNode:anchor[0].parentNode};return this;}
    attr(k,v){this.attrs[k]=v;return this;}
    prop(k,v){this.props[k]=v;return this;}
    addClass(){return this;}
    val(){return this.inputValue;}
    empty(){this.children=[];return this;}
    find(selector){const found=descendants(this).filter(n=>selector==='button'?n.tag.includes('<button'):n.attrs[selector.slice(1,-1)]);
        return {length:found.length,prop:(k,v)=>found.forEach(n=>n.props[k]=v)};}
}
function descendants(node){return node.children.flatMap(n=>[n,...descendants(n)]);}
const document={head:new Element(),body:new Element(),getElementById:id=>nodes.find(n=>n.tag.includes(`id="${id}"`))};
const docEvents=new Element();
const $=value=>value===document?docEvents:value instanceof Element?value:new Element(value);
class Dialog {
    constructor(options){this.options=options;this.fields_dict={};this.values={};this.primary=new Element('button');
        this.$wrapper=new Element();
        for(const f of options.fields){this.fields_dict[f.fieldname]={df:{...f},$wrapper:new Element()};this.values[f.fieldname]=f.default ?? '';}
        dialogs.push(this);}
    show(){this.visible=true;} hide(){this.visible=false;this.onhide?.();this.$wrapper.handlers['hidden.bs.modal']?.();}
    get_primary_btn(){return this.primary;}
    set_value(k,v){this.values[k]=v;}
    set_df_property(k,p,v){this.fields_dict[k].df[p]=v;}
    get_values(){return Object.values(this.fields_dict).some(f=>f.df.reqd&&!this.values[f.df.fieldname])?null:{...this.values};}
}
const frappe={session:{user:'employee'},user_roles:['RPM Work Log Pilot'],
    utils:{escape_html:x=>String(x).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')},
    dom:{freeze:()=>freezes++,unfreeze:()=>unfreezes++},msgprint:m=>messages.push(m),
    call:async request=>{calls.push(request);return reply(request);},
    throw:message=>{throw Error(message);},ui:{Dialog,form:{on:(_doctype,events)=>lineEvents=events}},
    router:{on:(_,fn)=>routeHandler=fn},get_route:()=>['List','RPM Daily Work Log','List'],after_ajax:fn=>fn()};
const context={frappe,document,$,window:{},MutationObserver:class{constructor(fn){this.fn=fn;observers.push(this);}observe(){}disconnect(){this.disconnected=true;}}};
vm.createContext(context);vm.runInContext(source,context);
const ui=frappe.rpm_continuation;
const response=message=>({message});
const mutationCalls=()=>calls.filter(c=>c.type==='POST');
const button=(dialog,label)=>Object.values(dialog.fields_dict).flatMap(f=>descendants(f.$wrapper))
    .find(n=>n.tag.includes('<button')&&n.value===label);
const notice=dialog=>descendants(dialog.fields_dict.notice?.$wrapper||dialog.fields_dict.content.$wrapper)
    .find(n=>n.tag.includes('rpm-continuation-status'))?.value;
function form(state='Draft'){
    let dirty=false;
    return {doc:{doctype:'RPM Daily Work Log',name:'RWL-1',owner:'employee',modified:'version1',review_state:state,
        work_date:'2026-11-04',lines:[{name:'L1',work_item:'工作',result:'In Progress'}]},page:{wrapper:new Element(),menu:{0:{}},hasEntry:false,is_in_group_button_dropdown(){return this.hasEntry;}},
        is_new:()=>false,is_dirty:()=>dirty,dirty:()=>dirty=true,reloads:0,perm:[{write:1,create:1}],
        reload_doc:async function(){this.reloads++;},add_custom_button(label,fn){this.page.hasEntry=true;const existing=this.page.wrapper.children.find(n=>n.value===label);if(existing)return existing;return new Element('<button>').text(label).on('click',fn).appendTo(this.page.wrapper);}};
}
const line={line_id:'L1',work_log:'RWL-1',work_date:'2026-11-04',work_item:'工作',result:'In Progress'};
const options={date:'2026-11-04',destinations:[{name:'RWL-2',title:'今日',modified:'version2'}],can_create:true};
const data=flags=>response({work_log:'RWL-1',modified:'version1',rows:[{line_id:'L1',...flags}]});
(async()=>{
    // Form visibility relies on server capability flags, not editable metadata.
    for(const [flag,label,method] of [['can_track','加入待續工作','track_continuation'],
        ['can_stop','移出待續工作','stop_continuation'],['can_resume','加入待續工作','resume_continuation']]){
        const frm=form();let queried=0;
        reply=async r=>r.type==='GET'?(queried++,data({[flag]:true})):response({line_id:'L1'});
        const d=await ui.open(frm);assert(button(d,label));
        await button(d,label).handlers.click();
        assert.equal(calls.at(-2).method,'rpm_worklog.continuation_api.'+method);
        assert(queried>=2);assert.equal(frm.reloads,1);d.hide();
    }
    for(const state of ['Draft','Pending Review','Returned','Approved']){
        reply=async()=>data({can_continue:true});const d=await ui.open(form(state));
        assert(button(d,'今天繼續'));assert(!button(d,'移出待續工作'));assert(!button(d,'加入待續工作'));d.hide();
    }
    reply=async()=>data({can_stop:true});let d=await ui.open(form());
    assert(button(d,'移出待續工作'));assert(!button(d,'今天繼續'));d.hide(); // Completed tip
    reply=async()=>data({});d=await ui.open(form());assert(!button(d,'今天繼續'));d.hide(); // predecessor
    const foreign=form();foreign.doc.owner='another';ui.attach_form(foreign);assert.equal(foreign.page.wrapper.children.length,0);
    const unchanged=form();
    const skipped={rows:[],already_tracked:['L1'],already_continued:['L2']};
    reply=async()=>response(skipped);
    assert.equal(await ui.mutate('track_selected',{},unchanged,'employee'),skipped);
    assert.equal(unchanged.reloads,0);
    assert.match(ui.track_summary(skipped),/沒有新增待續工作.*1 筆已在待續追蹤.*1 筆已續接/);
    const mixed={rows:['L3'],already_tracked:['L1'],already_continued:['L2']};
    reply=async()=>response(mixed);
    assert.equal(await ui.mutate('track_selected',{},unchanged,'employee'),mixed);
    assert.equal(unchanged.reloads,1);
    assert.match(ui.track_summary(mixed),/已加入 1 筆/);
    const own=form();formHandler(null,own);
    const draft=form();
    draft.doc.work_date='2026-11-06';
    draft.add_child=(table,values)=>{assert.equal(table,'lines');draft.doc.lines.push(values);};
    draft.refresh_field=field=>assert.equal(field,'lines');
    const draftSource={...line,work_log:'OLD-1',item_code:'ITEM',hours:2,quantity:3,result:'Blocked'};
    const beforeDraft=calls.length;
    assert(ui.add_to_log(draft,draftSource));
    const added=draft.doc.lines.at(-1);
    assert.equal(added.rpm_continuation_source,'L1');
    assert.equal(added.item_code,'ITEM');
    assert.equal(added.hours,0);assert.equal(added.quantity,0);assert.equal(added.result,'In Progress');
    assert.equal(added.continued_from,undefined);assert.equal(added.continuation_state,undefined);
    assert(!ui.add_to_log(draft,draftSource));
    assert(!ui.add_to_log(draft,{...draftSource,line_id:'L2',work_date:'2026-11-07'}));
    assert(!ui.add_to_log(draft,{...draftSource,line_id:'L2',work_log:draft.doc.name}));
    assert.equal(calls.length,beforeDraft);assert(draft.is_dirty());
    const pickerForm=form();
    const otherDate={...draftSource,line_id:'L3',work_date:'2026-11-01',work_item:'庫存整理',activity_type:'盤點'};
    const laterDate={...draftSource,line_id:'L4',work_date:'2026-11-07'};
    const pickerRefreshes=[];
    pickerForm.add_child=(_table,values)=>pickerForm.doc.lines.push(values);
    pickerForm.refresh_field=field=>pickerRefreshes.push(field);
    assert(!ui.add_to_log(pickerForm,draftSource,laterDate));
    assert.equal(pickerForm.doc.lines.length,1);
    frappe.show_alert=()=>{};
    reply=async()=>response({rows:[draftSource,otherDate,laterDate,line]});
    const picker=await ui.pick_for_log(pickerForm);
    const getPickerNodes=()=>descendants(picker.fields_dict.content.$wrapper);
    assert.equal(calls.at(-1).type,'GET');
    assert.equal(Object.keys(calls.at(-1).args).length,0);
    const all=getPickerNodes().find(n=>n.attrs['aria-label']==='全選目前搜尋結果');
    const search=getPickerNodes().find(n=>n.attrs['aria-label']==='搜尋待續工作');
    const table=getPickerNodes().find(n=>n.attrs['aria-label']==='待續工作候選清單');
    assert(table.tag.startsWith('<table'));
    assert.deepEqual(table.children[0].children[0].children.map(n=>n.value),
        ['', '來源日期', '作業類型', '工作內容／物料']);
    const tableRows=table.children[1];
    assert.equal(tableRows.children.length,3);
    assert(tableRows.children.every(row=>row.tag==='<tr>' && row.children.length===4));
    assert.equal(tableRows.children[0].children[2].value,'');
    assert.equal(getPickerNodes().filter(n=>n.tag.includes('<input type="checkbox"')&&n.props.disabled).length,1);
    assert.equal(button(picker,'帶入勾選工作').props.disabled,true);
    search.inputValue='盤點';
    search.handlers.input({currentTarget:{value:'盤點'}});
    assert.equal(tableRows.children.length,1);
    assert.equal(tableRows.children[0].children[2].value,'盤點');
    assert.equal(tableRows.children[0].children[3].value,'庫存整理／ITEM');
    all.handlers.change({currentTarget:{checked:true}});
    assert(getPickerNodes().some(n=>n.value==='已選取 1 筆'));
    search.inputValue='';
    search.handlers.input({currentTarget:{value:''}});
    assert.equal(all.props.indeterminate,true);
    all.handlers.change({currentTarget:{checked:true}});
    const postsBeforePicker=mutationCalls().length;
    assert(getPickerNodes().some(n=>n.value==='已選取 2 筆'));
    button(picker,'帶入勾選工作').handlers.click();
    assert.deepEqual(pickerForm.doc.lines.slice(1).map(row=>row.rpm_continuation_source),['L1','L3']);
    assert.deepEqual(pickerRefreshes,['lines']);assert.equal(mutationCalls().length,postsBeforePicker);
    assert.equal(picker.visible,false);
    const managed=form();
    reply=async r=>r.method.endsWith('get_current_continuations')
        ? response({rows:[draftSource]}) : data({});
    ui.attach_form(managed);
    const dialogCount=dialogs.length;
    const currentPicker=await managed.page.wrapper.children.find(node=>node.value==='待續工作').handlers.click();
    assert.equal(dialogs.length,dialogCount+1);
    assert.equal(currentPicker.options.title,'帶入待續工作');
    assert(button(currentPicker,'管理本單待續狀態'));
    button(currentPicker,'管理本單待續狀態').handlers.click();
    assert.equal(currentPicker.visible,false);
    await new Promise(setImmediate);
    const manage=dialogs.at(-1);
    assert.equal(manage.options.title,'本單工作列的待續狀態');
    const importButton=button(manage,'帶入待續工作');
    assert(importButton.tag.includes('btn-primary'));
    importButton.handlers.click();
    assert.equal(manage.visible,false);
    assert.equal(dialogs.at(-1).options.title,'帶入待續工作');
    assert.equal(dialogs.at(-1).visible,true);
    await new Promise(setImmediate);
    dialogs.at(-1).hide();
    const approved=form('Approved');
    ui.attach_form(approved);
    const locked=await approved.page.wrapper.children.find(node=>node.value==='待續工作').handlers.click();
    assert.equal(locked.options.title,'本單工作列的待續狀態');
    assert(!button(locked,'帶入待續工作'));
    locked.hide();
    const linesWrapper=new Element();
    linesWrapper[0]={isConnected:true,parentNode:{}};
    const detachedGrid=new Element();
    detachedGrid[0]={isConnected:false,parentNode:{}};
    managed.fields_dict={lines:{$wrapper:linesWrapper,grid:{wrapper:detachedGrid}}};
    ui.attach_grid(managed);
    const gridActions=managed.rpm_continuation_grid;
    assert.equal(gridActions[0].parentNode,linesWrapper[0].parentNode);
    assert(gridActions.children.some(node=>node.value==='帶入待續工作'));
    managed.dirty();
    const conflictHelp=gridActions.children.find(node=>node.value==='儲存衝突說明');
    const previousCalls=calls.length;
    conflictHelp.handlers.click();
    assert.equal(messages.at(-1).title,'工作紀錄已有更新時');
    assert.match(messages.at(-1).message,/先複製.*再從選單重新載入/);
    assert.equal(managed.is_dirty(),true);
    assert.equal(managed.reloads,0);
    assert.equal(calls.length,previousCalls);
    linesWrapper[0].parentNode={};
    ui.attach_grid(managed);
    assert.equal(gridActions[0].parentNode,linesWrapper[0].parentNode);
    assert.equal(gridActions.children.filter(node=>node.value==='儲存衝突說明').length,1);
    managed.doc.review_state='Approved';
    ui.attach_grid(managed);
    assert(!gridActions.children.some(node=>node.value==='儲存衝突說明'));
    const blank={name:'local-1',__islocal:1,work_item:'',result:'In Progress',hours:0,quantity:0};
    const fresh=form();
    fresh.is_new=()=>true;
    fresh.doc.lines=[blank];
    fresh.refresh_field=field=>assert.equal(field,'lines');
    fresh.add_child=(_table,values)=>fresh.doc.lines.push(values);
    assert(ui.add_to_log(fresh,draftSource));
    assert.equal(fresh.doc.lines.length,1);
    assert.equal(fresh.doc.lines[0],blank);
    assert.equal(blank.rpm_continuation_source,'L1');
    assert.equal(blank.result,'In Progress');
    assert(ui.add_to_log(fresh,{...draftSource,line_id:'L2'}));
    assert.equal(fresh.doc.lines.length,2);
    for (const [field,value] of [['note','填過的內容'],['hours',0.5],['quantity',1],
        ['result','Blocked'],['record_quantity',1],['start_time','08:00:00'],['item_code','ITEM']]) {
        const entered={name:'local-2',__islocal:1,[field]:value};
        fresh.doc.lines=[entered];
        assert(ui.add_to_log(fresh,draftSource));
        assert.equal(fresh.doc.lines.length,2);
        assert.equal(entered[field],value);
    }
    const edited=form();
    edited.doc.title='未儲存的標題';
    const ordinary=edited.doc.lines[0];
    const protectedLine={name:'L2',continuation_state:'Tracked'};
    edited.doc.lines.push(protectedLine);
    edited.dirty();
    let selected=[ordinary,protectedLine], removed=0;
    const grid={
        get_selected_children:()=>selected,
        delete_rows(){removed++;},
        delete_all_rows(){removed++;},
    };
    ui.guard_grid_delete(edited,grid);
    ui.guard_grid_delete(edited,grid);
    grid.delete_rows();
    grid.delete_all_rows();
    assert.equal(removed,0);
    assert.equal(edited.doc.title,'未儲存的標題');assert.equal(edited.doc.lines.length,2);
    assert.throws(()=>lineEvents.before_lines_remove(edited,'RPM Work Log Line','L2'),/未儲存/);
    assert.doesNotThrow(()=>lineEvents.before_lines_remove(edited,'RPM Work Log Line','L1'));
    assert(ui.protected_row({continued_from:'L0'}));
    assert(ui.protected_row({continuation_state:'Stopped'}));
    assert(!ui.protected_row({__islocal:1,rpm_continuation_source:'L0'}));
    selected=[ordinary];
    grid.delete_rows();
    assert.equal(removed,1);
    assert.equal(own.page.wrapper.children.length,1);
    own.page.hasEntry=false; // Native rebuild removes menu entry but keeps desktop button.
    observers.at(-1).fn();assert.equal(own.page.hasEntry,true);
    assert.equal(own.page.wrapper.children.length,1);
    ui.attach_form(own);assert.equal(own.page.wrapper.children.length,1);
    const watched=observers.at(-1);
    watched.fn();watched.fn();assert.equal(own.page.wrapper.children.length,1);
    formHandler(null,own);assert.equal(watched.disconnected,true);
    assert.equal(own.page.wrapper.children.length,1);
    const refreshed=observers.at(-1);routeHandler();assert.equal(refreshed.disconnected,true);
    frappe.user_roles=['RPM Work Log Manager Pilot'];const before=calls.length;assert.equal(await ui.open(),undefined);
    assert.equal(calls.length,before);frappe.user_roles=['RPM Work Log Pilot'];
    reply=async r=>r.method.endsWith('get_current_continuations')?response({rows:[line]}):data({can_continue:true});
    d=await ui.open();assert(button(d,'今天繼續'));assert(calls.at(-1).args.work_log_id==='RWL-1');d.hide();
    const latest={...line,line_id:'L2',work_log:'RWL-2',work_date:'2026-11-05'};
    reply=async r=>r.method.endsWith('get_current_continuations')
        ? response({rows:[latest]}) : response({rows:[{line_id:'L2',can_continue:true}]});
    d=await ui.open();
    const recentLink=descendants(d.fields_dict.content.$wrapper).find(node=>node.value==='開啟最近紀錄');
    assert.equal(recentLink.attrs.href,'/desk/rpm-daily-work-log/RWL-2');
    assert.match(recentLink.tag,/target="_self"/);
    d.hide();
    reply=async()=>response({rows:[]});d=await ui.open();assert(notice(d).includes('沒有待續'));d.hide();
    reply=async()=>{throw {status:403};};d=await ui.open();assert(notice(d).includes('權限'));d.hide();

    // Cancel and incomplete facts never call a mutation. Destination has no default.
    reply=async()=>response(options);const start=mutationCalls().length;
    d=await ui.today(line);assert.equal(d.values.destination,'');assert.equal(d.values.hours,'');assert.equal(d.values.result,'');
    await d.options.primary_action();assert.equal(mutationCalls().length,start);d.hide();
    assert.equal(mutationCalls().length,start);
    for(const missing of ['destination','hours','result','work_item']){
        d=await ui.today(line);d.values={...d.values,destination:'RWL-2',hours:1,result:'進行中',work_item:'今日工作',[missing]:''};
        await d.options.primary_action();assert.equal(mutationCalls().length,start);d.hide();
    }
    for(const hours of [-1,25,'not-a-number']){
        d=await ui.today(line);d.values={...d.values,destination:'RWL-2',hours,result:'進行中'};
        await d.options.primary_action();assert.equal(mutationCalls().length,start);d.hide();
    }
    for(const create of [true,false]){
        let sent;const frm=form();reply=async r=>r.type==='GET'?response(options):(sent=r.args,response({work_log:'NEW-1'}));
        d=await ui.today(line,frm);d.values={...d.values,destination:create?'建立新的今日紀錄':'RWL-2',hours:0.5,result:'擱置'};
        await d.options.primary_action();assert.equal(sent.facts.hours,0.5);assert.equal(sent.facts.result,'Blocked');
        assert.equal(sent.line_id,'L1');assert.equal(sent.facts.continued_from,undefined);
        assert.equal(sent.facts.continuation_state,undefined);assert.equal(frm.reloads,1);
        if(create){assert.equal(sent.create_new,1);assert.equal(new URLSearchParams({create_new:sent.create_new}).get('create_new'),'1');assert.equal(sent.destination,undefined);}
        else{assert.equal(sent.destination,'RWL-2');assert.equal(sent.expected_modified,'version2');}
        assert(!d.visible);assert(messages.at(-1).message.includes('/desk/rpm-daily-work-log/NEW-1'));
    }
    for(const type of ['ContinuationConflict','ValidationError','PermissionError']){
        reply=async r=>{if(r.type==='GET')return response(options);throw {exc_type:type};};
        d=await ui.today(line);d.values={...d.values,destination:'RWL-2',hours:1,result:'進行中'};
        const n=mutationCalls().length;await d.options.primary_action();
        assert.equal(mutationCalls().length,n+1);assert(d.visible);assert(notice(d).includes(type==='PermissionError'?'權限':'重新載入'));
        assert.equal(d.values.hours,1);assert.equal(d.values.destination,'');d.hide();
    }
    // Dirty data stays untouched both before a request and during an in-flight response.
    const dirty=form();dirty.dirty();const n=mutationCalls().length;
    assert.equal(await ui.mutate('track_continuation',{line_id:'L1'},dirty,'employee'),null);
    assert.equal(mutationCalls().length,n);
    const concurrent=form();reply=async()=>{concurrent.dirty();return response({line_id:'L1'});};
    await ui.mutate('track_continuation',{line_id:'L1'},concurrent,'employee');assert.equal(concurrent.reloads,0);
    const failedReload=form();failedReload.reload_doc=async()=>{throw Error('reload failed');};
    reply=async()=>response({line_id:'L1'});assert(await ui.mutate('stop_continuation',{},failedReload,'employee'));
    assert(messages.at(-1).includes('伺服器已完成操作'));
    // Double-click submits once, and route/account changes cannot reuse a dialog.
    let resolve;reply=async r=>r.type==='GET'?response(options):new Promise(r=>resolve=r);
    d=await ui.today(line);d.values={...d.values,destination:'RWL-2',hours:1,result:'進行中'};
    const count=mutationCalls().length;const saving=d.options.primary_action();await d.options.primary_action();
    assert.equal(mutationCalls().length,count+1);resolve(response({work_log:'RWL-2'}));await saving;
    reply=async()=>response(options);d=await ui.today(line);routeHandler();assert(!d.visible);
    frappe.session.user='other';await assert.rejects(()=>ui.mutate('stop_continuation',{},null,'employee'));
    assert.equal(freezes,unfreezes);
    const css=nodes.find(n=>n.tag.includes('rpm-continuation-style')).value;
    for(const marker of ['flex-wrap:wrap','min-height:44px','max-width:600px','overflow-wrap:anywhere'])assert(css.includes(marker));
    assert(!source.includes('frappe.model.set_value'));assert(!source.includes('frm.set_value'));
    console.log('CONTINUATION_UI_PASS: eligibility, Self exposure, all actions, dialogs, explicit destination/facts, cancel, errors, no retries, dirty guard, responsive CSS contract');
})().catch(e=>{console.error(e);process.exitCode=1;});
