const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const code=fs.readFileSync(process.argv[2], 'utf8');
let routeCallback, pageCallback;
const ctx={frappe:{router:{on:(name,fn)=>routeCallback=fn},FullCalendar:{Plugins:[]},
    get_route:()=>['List','RPM Daily Work Log','List']},
    MutationObserver:class {observe(){} disconnect(){}},
    document:{}, $:()=>({on:(name,fn)=>pageCallback=fn}), window:{}};
vm.createContext(ctx); vm.runInContext(code,ctx);
const api=ctx.frappe.rpm_work_log_calendar;
const opts=api.options(()=>{}, id=>{ctx.clicked=id;});
const withDates=api.options(()=>{},()=>{},date=>{ctx.pickedDate=date;});
withDates.dateClick({allDay:false,dateStr:'2090-12-31T12:30:00'});
assert.equal(ctx.pickedDate,undefined);
withDates.dateClick({allDay:true,dateStr:'2090-12-31'});
assert.equal(ctx.pickedDate,'2090-12-31');
for(const key of ['editable','eventStartEditable','eventDurationEditable','droppable','selectable','navLinks'])
    assert.equal(opts[key],false);
for(const key of ['eventDrop','eventResize','select','dateClick']) assert.equal(opts[key],undefined);
assert(!code.includes('update_event')); assert(!code.includes('new_doc'));
opts.eventClick({event:{id:'RWL-1'},jsEvent:{preventDefault(){}}});
assert.equal(ctx.clicked,'RWL-1');
assert(api.form_url('RWL/1').includes('RWL%2F1?sidebar='));
assert(api.form_url('RWL-1').includes(encodeURIComponent('我的工作紀錄')));
const info={startStr:'2090-12-01T00:00:00+08:00',endStr:'2091-01-01T00:00:00+08:00'};
const result=events=>({message:{contract_version:1,start:'2090-12-01',end:'2091-01-01',events}});
const event={id:'RWL-1',title:'工作紀錄｜RWL-1',start:'2090-12-31',end:'2091-01-01',allDay:true};
(async()=>{
    let state, text, items, cleared=0, failures=0, who='self';
    const status=(s,t)=>{state=s;text=t;};
    const success=e=>{items=e;}; const failure=()=>failures++;
    let response=result([]), requestArgs;
    const loader=api.loader(async args=>{requestArgs=args;return response;},status,()=>{items=null;cleared++;},()=>who);
    await loader.fetch(info,success,failure);
    assert.equal(state,'empty'); assert.equal(failures,0); assert.equal(items.length,0);
    assert.equal(requestArgs.start,'2090-12-01'); assert.equal(requestArgs.end,'2091-01-01');
    response=result([{...event,url:'https://evil.invalid',editable:true}]);
    await loader.fetch(info,success,failure);
    assert.equal(state,'ready'); assert.equal(items[0].editable,false); assert.equal(items[0].url,undefined);
    response={message:null}; await loader.fetch(info,success,failure);
    assert.equal(state,'error'); assert.equal(items,null); assert.equal(failures,1);
    for(const err of [{status:403}, {status:401}, {status:500}, new Error('offline')]) {
        const bad=api.loader(async()=>{throw err;},status,()=>{items=null;},()=>who);
        await bad.fetch(info,success,failure);
        assert.equal(state,'error'); assert.equal(items,null);
        assert(text.includes([401,403].includes(err.status)?'權限':'失敗'));
    }
    const pending=[];
    const concurrent=api.loader(()=>new Promise(resolve=>pending.push(resolve)),status,()=>{},()=>who);
    const a=concurrent.fetch(info,success,failure), b=concurrent.fetch(info,success,failure);
    pending[1](result([event])); await b; pending[0](result([])); await a;
    assert.equal(state,'ready'); assert.equal(items.length,1);
    const c=concurrent.fetch(info,success,failure); concurrent.close();
    pending[2](result([])); await c; assert.equal(state,'loading');
    const changed=api.loader(async()=>{who='another';return result([event]);},status,()=>{items=null;},()=>who);
    await changed.fetch(info,success,failure); assert.equal(state,'error'); assert.equal(items,null);
    assert(text.includes('權限'));
    let added=0;
    ctx.frappe.user_roles=['RPM Work Log Pilot']; ctx.frappe.after_ajax=fn=>fn();
    ctx.window.cur_list={doctype:'RPM Daily Work Log',view_name:'List',page:{wrapper:{find:()=>({length:added})},
        add_inner_button:()=>{added++;return {attr(){}};}}};
    routeCallback(); pageCallback(); assert.equal(added,1);
    ctx.window.cur_list.view_name='Report'; routeCallback(); assert.equal(added,1);
    // A cached library must not render before Bootstrap's shown event.
    let renders=0, sizes=0, destroyed=0, disconnected=0, resized;
    class Element {
        constructor(){this[0]={getBoundingClientRect:()=>({width:720})};}
        appendTo(){return this;} text(){return this;} hide(){return this;}
        toggle(){return this;} on(){return this;}
    }
    ctx.$=()=>new Element();
    ctx.frappe.ui={Dialog:class {
        constructor(){this.fields_dict={calendar:{$wrapper:new Element()}};}
        show(){} hide(){this.onhide();}
    }};
    ctx.ResizeObserver=class {
        constructor(fn){resized=fn;} observe(){} disconnect(){disconnected++;}
    };
    ctx.frappe.require=async()=>{};
    ctx.frappe.session={user:'self'};
    ctx.frappe.FullCalendar=class {
        render(){renders++;} updateSize(){sizes++;} destroy(){destroyed++;}
    };
    api.open(); const dialog=api.dialog;
    await Promise.resolve(); assert.equal(renders,0);
    dialog.on_page_show(); await new Promise(setImmediate); assert.equal(renders,1);
    resized([{contentRect:{width:720}}]); assert.equal(sizes,0);
    resized([{contentRect:{width:420}}]); assert.equal(sizes,1);
    dialog.hide(); assert.equal(disconnected,1); assert.equal(destroyed,1);
    resized([{contentRect:{width:500}}]); assert.equal(sizes,1);
    api.open(); const closed=api.dialog; closed.on_page_show(); closed.hide();
    await Promise.resolve(); assert.equal(renders,1);
    const requests=[];
    let refetches=0;
    ctx.frappe.call=async request=>{
        requests.push(request);
        return {message:request.type==='GET'?{name:'EMP-01'}:{name:'RWL-2'}};
    };
    ctx.frappe.show_alert=()=>{};
    ctx.frappe.ui.Dialog=class {
        constructor(options){this.options=options;}
        show(){}
        hide(){this.onhide();}
        get_primary_btn(){return {prop(){}};}
    };
    const cancel=api.create('2090-12-31',()=>refetches++);
    assert.equal(cancel.options.fields[0].default,'2090-12-31');
    cancel.hide(); assert.equal(requests.length,0);
    const create=api.create('2090-12-31',()=>refetches++);
    await create.options.primary_action({title:'日誌',work_date:'forged',lines:[{work_item:'工作',hours:1,result:'Completed'}]});
    assert.equal(requests[1].method,'frappe.client.insert');
    assert.equal(requests[1].args.doc.work_date,'2090-12-31');
    assert.equal(requests[1].args.doc.employee,'EMP-01');
    assert.equal(requests[1].args.doc.lines[0].hours,1);
    assert.equal(refetches,1);
    console.log('CALENDAR_LAYOUT_PASS: wait for shown, resize width only, disconnect/close-before-load');
    console.log('CALENDAR_UI_PASS: read-only options, navigation, empty/error/403, stale/closed/user requests, minimal fields, entry idempotence');
})().catch(e=>{console.error(e);process.exitCode=1;});
