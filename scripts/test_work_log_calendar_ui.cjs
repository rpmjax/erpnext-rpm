const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const code=fs.readFileSync(process.argv[2], 'utf8');
let routeCallback, pageCallback;
const documentListeners = new Map();
const ctx={frappe:{router:{on:(name,fn)=>routeCallback=fn},FullCalendar:{Plugins:[]},
    get_route:()=>['List','RPM Daily Work Log','List']},
    MutationObserver:class {observe(){} disconnect(){}},
    document:{getElementById:()=>null,head:{},createElement:tag=>({tag}),
        addEventListener:(name,fn)=>documentListeners.set(name,fn),
        removeEventListener:(name,fn)=>{
            if(documentListeners.get(name)===fn) documentListeners.delete(name);
        }},
    $:()=>({on:(name,fn)=>pageCallback=fn}), window:{}};
vm.createContext(ctx); vm.runInContext(code,ctx);
const api=ctx.frappe.rpm_work_log_calendar;
const opts=api.options();
assert.equal(opts.initialView,'dayGridMonth');
for (const [width, view] of [[393,'dayGridWeek'],[767,'dayGridWeek'],[768,'dayGridMonth']]) {
    ctx.window.matchMedia=query=>{
        assert.equal(query,'(max-width:767px)');
        return {matches:width<=767};
    };
    assert.equal(api.options().initialView,view);
}
delete ctx.window.matchMedia;
const withDates=api.options(date=>{ctx.pickedDate=date;});
withDates.dateClick({allDay:false,dateStr:'2090-12-31T12:30:00'});
assert.equal(ctx.pickedDate,undefined);
withDates.dateClick({allDay:true,dateStr:'2090-12-31'});
assert.equal(ctx.pickedDate,'2090-12-31');
withDates.dateClick({allDay:true,dateStr:'2090-12-30',jsEvent:{target:{closest:()=>true}}});
assert.equal(ctx.pickedDate,'2090-12-31');
const longLabel='一筆很長的工作內容 <b>純文字</b>';
const workItems=[longLabel,'第二筆工作內容'];
const monthLogs=[
    {id:'RWL-1',review_state:'Approved',total_hours:0.25,entries:[{work_item:longLabel}]},
    {id:'RWL-2',review_state:'Draft',total_hours:0.75,entries:[{work_item:workItems[1]},{work_item:'第三筆'}]},
];
const summary=api.month_summary(monthLogs);
assert.deepEqual(Array.from(summary.items,item=>[item.id,item.text]),[['RWL-1',longLabel],['RWL-2',workItems[1]]]);
assert.equal(summary.more,true);
assert.equal(summary.state,'已核准／草稿');
assert.equal(api.month_summary([]).state,'');
assert.equal(api.month_summary(monthLogs.slice(0,1)).more,false);
const week=api.week_days('2090-12-25',new Map([['2090-12-31',monthLogs]]));
assert.equal(week.length,7);
assert.equal(week[6].date,'2090-12-31');
assert.equal(week[6].total_hours,1);
assert.equal(week[6].logs[1].entries.length,2);
assert.match(code,/\.fc-day-today > \.fc-daygrid-day-frame/);
assert.match(code,/text-overflow:ellipsis/);
let nextFocused=0, intercepted=0;
const tab={
    key:'Tab', target:{matches:selector=>selector.includes('hours'),
        closest:()=>({querySelector:selector=>selector.includes('result') ? {focus:()=>nextFocused++} : null})},
    preventDefault:()=>intercepted++, stopPropagation:()=>intercepted++,
};
api.advance_from_hours(tab);
assert.equal(nextFocused,1);
assert.equal(intercepted,2);
api.advance_from_hours({...tab,shiftKey:true});
api.advance_from_hours({...tab,key:'Enter'});
api.advance_from_hours({...tab,target:{matches:()=>false}});
api.advance_from_hours({...tab,target:{matches:()=>true,closest:()=>null}});
assert.equal(nextFocused,1);
assert.equal(intercepted,2);
for(const key of ['editable','eventStartEditable','eventDurationEditable','droppable','selectable','navLinks'])
    assert.equal(opts[key],false);
for(const key of ['eventDrop','eventResize','select','dateClick']) assert.equal(opts[key],undefined);
assert(!code.includes('update_event')); assert(!code.includes('new_doc'));
assert.equal(opts.headerToolbar.right,'rpmMonth,rpmWeek');
assert.equal(opts.firstDay,1);
assert(api.form_url('RWL/1').includes('RWL%2F1?sidebar='));
assert(api.form_url('RWL-1').includes(encodeURIComponent('我的工作紀錄')));
const info={startStr:'2090-12-01T00:00:00+08:00',endStr:'2091-01-01T00:00:00+08:00'};
const result=events=>({message:{contract_version:1,start:'2090-12-01',end:'2091-01-01',events}});
const event={id:'RWL-1',title:'工作紀錄｜RWL-1',start:'2090-12-31',end:'2091-01-01',allDay:true};
(async()=>{
    const routeEvents=[];
    const forDate=rows=>async args=>{
        assert.equal(args.start,'2090-12-31'); assert.equal(args.end,'2091-01-01');
        return {message:{contract_version:1,...args,events:rows}};
    };
    const open=id=>routeEvents.push(['open',id]);
    const add=date=>routeEvents.push(['create',date]);
    const choose=(date,rows)=>routeEvents.push(['choose',date,rows.length]);
    await api.open_date('2090-12-31',forDate([]),open,add,choose);
    await api.open_date('2090-12-31',forDate([event]),open,add,choose);
    await api.open_date('2090-12-31',forDate([event,{...event,id:'RWL-2'}]),open,add,choose);
    await assert.rejects(api.open_date('2090-12-31',async()=>({message:null}),open,add,choose));
    assert.deepEqual(routeEvents,[['create','2090-12-31'],['open','RWL-1'],['choose','2090-12-31',2]]);
    let state, text, items, cleared=0, failures=0, who='self';
    const status=(s,t)=>{state=s;text=t;};
    const success=e=>{items=e;}; const failure=()=>failures++;
    let response=result([]), requestArgs;
    const loader=api.loader(async args=>{requestArgs=args;return response;},status,()=>{items=null;cleared++;},()=>who);
    await loader.fetch(info,success,failure);
    assert.equal(state,'empty'); assert.equal(failures,0); assert.equal(items.length,0);
    assert.equal(requestArgs.start,'2090-12-01'); assert.equal(requestArgs.end,'2091-01-01');
    response=result([{...event,work_items:workItems,...monthLogs[1],
        entries:[{work_item:'資料',quantity:3,hours:0.75,activity_type:null}],url:'https://evil.invalid',editable:true}]);
    await loader.fetch(info,success,failure);
    assert.equal(state,'ready'); assert.equal(items[0].editable,false); assert.equal(items[0].url,undefined);
    assert.deepEqual(Array.from(items[0].work_items),workItems);
    assert.equal(items[0].entries[0].quantity,3);
    assert.equal(items[0].entries[0].activity_type,null);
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
    // A cached library must not render before Bootstrap's shown event.
    let renders=0, sizes=0, destroyed=0, disconnected=0, resized, calendarOptions;
    const calendarMessages=[], uiNodes=[];
    class Element {
        constructor(tag){this[0]={getBoundingClientRect:()=>({width:720})};this.tag=tag;this.children=[];this.attrs={};this.handlers={};uiNodes.push(this);}
        appendTo(parent){parent.children?.push(this);return this;} text(value){calendarMessages.push(value);this.value=value;return this;} hide(){return this;}
        toggle(){return this;} on(event,fn){this.handlers[event]=fn;return this;} addClass(){return this;}
        empty(){return this;} attr(key,value){this.attrs[key]=value;return this;} toggleClass(){return this;} find(){return new Element();}
        prependTo(parent){parent.children.unshift(this);return this;}
        insertBefore(){return this;}
    }
    ctx.$=tag=>new Element(tag);
    const listBody={length:1,children:[],first(){return this;}};
    ctx.window.cur_list={doctype:'RPM Daily Work Log',view_name:'List',page:{wrapper:{find:selector=>{
        if(selector==='[data-rpm-calendar]') return {length:added};
        if(selector==='[data-rpm-calendar-mobile]') return {length:listBody.children.length};
        assert.equal(selector,'.layout-main-section.layout-main-list');
        return listBody;
    }},add_inner_button:()=>{added++;return {attr(){}};}}};
    routeCallback(); pageCallback(); assert.equal(added,1);
    assert.equal(listBody.children.length,1);
    assert.equal(listBody.children[0].children[0].value,'我的工作紀錄月曆');
    assert.equal(listBody.children[0].children[0].handlers.click,api.open);
    ctx.window.cur_list.view_name='Report'; routeCallback(); assert.equal(added,1);
    ctx.frappe.ui={Dialog:class {
        constructor(){this.fields_dict={calendar:{$wrapper:new Element()}};}
        show(){} hide(){this.onhide();}
    }};
    ctx.ResizeObserver=class {
        constructor(fn){resized=fn;} observe(){} disconnect(){disconnected++;}
    };
    ctx.frappe.require=async()=>{};
    ctx.frappe.session={user:'self'};
    const switches=[];
    ctx.frappe.FullCalendar=class {
        constructor(mount, options){calendarOptions=options;}
        getDate(){return new Date('2090-12-31T00:00:00Z');}
        changeView(mode,date){switches.push([mode,date.toISOString().slice(0,10)]);}
        render(){renders++;} updateSize(){sizes++;} destroy(){destroyed++;}
    };
    api.open(); const dialog=api.dialog;
    await Promise.resolve(); assert.equal(renders,0);
    dialog.on_page_show(); await new Promise(setImmediate); assert.equal(renders,1);
    resized([{contentRect:{width:720}}]); assert.equal(sizes,0);
    resized([{contentRect:{width:420}}]); assert.equal(sizes,1);
    const callsBeforeNavigation=[];
    let weeklyLogs=monthLogs;
    ctx.frappe.call=async ({args})=>{
        callsBeforeNavigation.push(args);
        const events=args.start==='2090-12-25' ? weeklyLogs.map(log=>({...event,...log,
            entries:log.entries.map(entry=>({...entry,quantity:0,hours:0.25})),
        })) : [];
        return {message:{contract_version:1,...args,events}};
    };
    calendarOptions.datesSet({startStr:'2090-12-01',endStr:'2091-01-01',view:{type:'dayGridMonth'}});
    await new Promise(setImmediate);
    calendarOptions.customButtons.rpmWeek.click();
    assert.deepEqual(switches,[['dayGridWeek','2090-12-31']]);
    calendarOptions.datesSet({startStr:'2090-12-25',endStr:'2091-01-01',view:{type:'dayGridWeek'}});
    await new Promise(setImmediate);
    assert.deepEqual(callsBeforeNavigation.map(args=>args.start),['2090-12-01','2090-12-25']);
    assert(calendarMessages.includes('無工作紀錄｜新增'));
    assert(calendarMessages.includes('2 張・選擇原單'));
    const workLinks=uiNodes.filter(node=>node.tag?.includes('rpm-calendar-week-entry-link'));
    assert.deepEqual(workLinks.map(node=>node.attrs.href),
        ['RWL-1','RWL-2','RWL-2'].map(api.form_url));
    const stackedRow=uiNodes.find(node=>node.tag==='<tr class="rpm-calendar-week-entry">');
    assert.equal(stackedRow.children.length,5);
    assert.deepEqual(stackedRow.children.slice(2).map(cell=>cell.children[0].value),['完成數量','結果','工時']);
    const weekCell = fragment => uiNodes.find(node=>typeof node.tag==='string' && node.tag.includes(fragment));
    const dayButton = weekCell('scope="rowgroup"').children[0];
    const emptyButton = weekCell('rpm-calendar-week-empty').children[0];
    assert(dayButton.tag.includes('rpm-calendar-week-action'));
    assert(emptyButton.tag.includes('rpm-calendar-week-action'));
    const originalOpenDate=api.open_date, clickedDates=[];
    api.open_date=async date=>{clickedDates.push(date);};
    dayButton.handlers.click();
    await new Promise(setImmediate);
    emptyButton.handlers.click();
    await new Promise(setImmediate);
    assert.deepEqual(clickedDates,['2090-12-25','2090-12-25']);
    api.open_date=originalOpenDate;
    const visibilityChanged=documentListeners.get('visibilitychange');
    ctx.document.visibilityState='hidden';
    visibilityChanged();
    assert.equal(callsBeforeNavigation.length,2);
    weeklyLogs=[{...monthLogs[0],entries:[{work_item:'切回分頁後的新內容'}]}];
    ctx.document.visibilityState='visible';
    visibilityChanged();
    await new Promise(setImmediate);
    assert.deepEqual(callsBeforeNavigation.map(args=>args.start),['2090-12-01','2090-12-25','2090-12-25']);
    assert(calendarMessages.includes('切回分頁後的新內容'));
    calendarOptions.customButtons.rpmMonth.click();
    assert.deepEqual(switches.at(-1),['dayGridMonth','2090-12-31']);
    let resolveDate;
    ctx.frappe.call=({type,args})=>new Promise(resolve=>{
        assert.equal(type,'GET');
        assert.equal(args.start,'2090-12-26');
        assert.equal(args.end,'2090-12-27');
        resolveDate=resolve;
    });
    const navigations=[];
    ctx.window.location={assign(url){
        assert.equal(destroyed,0);
        assert.equal(api.dialog,dialog);
        assert.equal(calendarMessages.at(-1),'正在開啟工作紀錄 RWL-1…');
        navigations.push(url);
    }};
    calendarOptions.dateClick({allDay:true,dateStr:'2090-12-26'});
    assert.equal(calendarMessages.at(-1),'正在查詢 2090-12-26 的工作紀錄…');
    resolveDate({message:{contract_version:1,start:'2090-12-26',end:'2090-12-27',
        events:[{...event,start:'2090-12-26',end:'2090-12-27'}]}});
    await new Promise(setImmediate);
    assert.deepEqual(navigations,[api.form_url('RWL-1')]);
    calendarOptions.dateClick({allDay:true,dateStr:'2090-12-26'});
    assert.equal(navigations.length,1);
    dialog.hide(); assert.equal(disconnected,1); assert.equal(destroyed,1);
    assert.equal(documentListeners.has('visibilitychange'),false);
    resized([{contentRect:{width:500}}]); assert.equal(sizes,1);
    api.open(); const closed=api.dialog; closed.on_page_show(); closed.hide();
    await Promise.resolve(); assert.equal(renders,1);
    const requests=[];
    let refetches=0, gridRefreshes=0;
    ctx.frappe.call=async request=>{
        requests.push(request);
        return {message:request.type==='GET'?{name:'EMP-01'}:{name:'RWL-2'}};
    };
    ctx.frappe.show_alert=()=>{};
    ctx.frappe.msgprint=message=>calendarMessages.push(message);
    ctx.frappe.model={can_create:doctype=>doctype==='RPM Daily Work Log'};
    vm.runInContext(fs.readFileSync('apps/rpm_worklog/rpm_worklog/public/js/continuation.js','utf8'),ctx);
    let pick;
    ctx.frappe.rpm_continuation.pick_rows=options=>{pick=options;};
    ctx.frappe.ui.Dialog=class {
        constructor(options){
            this.options=options;
            const wrapper=new Element();
            wrapper[0].addEventListener=(event, listener, capture)=>{
                assert.equal(event,'keydown');
                assert.equal(listener,api.advance_from_hours);
                assert.equal(capture,true);
            };
            const data=options.fields.find(field=>field.fieldname==='lines').data;
            this.fields_dict={lines:{$wrapper:wrapper,grid:{
                get_data:()=>data,
                refresh:()=>gridRefreshes++,
            }}};
        }
        show(){}
        hide(){this.onhide();}
        get_primary_btn(){return {prop(){}};}
    };
    const cancel=api.create('2090-12-31',()=>refetches++);
    assert.equal(cancel.options.fields[0].default,'2090-12-31');
    const blank=cancel.fields_dict.lines.grid.get_data();
    assert.equal(blank.length,1);
    assert.equal(blank[0].work_item,undefined);
    await cancel.options.primary_action({title:'空白',lines:blank});
    assert.equal(requests.length,0);
    cancel.hide(); assert.equal(requests.length,0);
    const create=api.create('2090-12-31',()=>refetches++);
    await create.options.primary_action({title:'日誌',work_date:'forged',lines:[{work_item:'工作',hours:1,result:'Completed'}]});
    assert.equal(requests[1].method,'frappe.client.insert');
    assert.equal(requests[1].args.doc.work_date,'2090-12-31');
    assert.equal(requests[1].args.doc.employee,'EMP-01');
    assert.equal(requests[1].args.doc.lines[0].hours,1);
    assert.equal(refetches,1);
    const importing=api.create('2090-12-31',()=>refetches++);
    const draft=importing.fields_dict.lines.grid.get_data();
    const first=draft[0];
    uiNodes.findLast(node=>node.value==='帶入待續工作').handlers.click();
    assert.equal(pick.doc.work_date,'2090-12-31');
    assert(pick.can_apply());
    const latest={line_id:'LINE-1',work_log:'RWL-1',work_date:'2090-12-30',
        work_item:'接續工作',activity_type:'Planning',item_code:'ITEM-1',uom:'Nos'};
    assert(pick.stage([latest,{...latest,line_id:'LINE-2'}]));
    assert.equal(draft.length,2);
    assert.equal(draft[0],first);
    assert.equal(draft[0].result,'In Progress');
    assert.equal(draft[1].idx,2);
    assert.equal(gridRefreshes,1);
    assert(!pick.stage([latest]));
    assert(!pick.stage([{...latest,line_id:'FUTURE',work_date:'2091-01-01'}]));
    assert.equal(requests.length,2);
    draft[0].hours=0.25;draft[1].hours=0.5;
    await importing.options.primary_action({title:'續接',lines:draft});
    const sent=requests.at(-1).args.doc.lines;
    assert.deepEqual(Array.from(sent,row=>row.rpm_continuation_source),['LINE-1','LINE-2']);
    assert.equal(sent[0].item_code,'ITEM-1');
    assert.equal(sent[0].continued_from,undefined);
    assert.equal(sent[0].continuation_state,undefined);
    assert.equal(refetches,2);
    assert(!pick.can_apply());
    console.log('CALENDAR_LAYOUT_PASS: wait for shown, resize width only, disconnect/close-before-load');
    console.log('CALENDAR_UI_PASS: read-only options, navigation, empty/error/403, stale/closed/user requests, minimal fields, entry idempotence');
})().catch(e=>{console.error(e);process.exitCode=1;});
