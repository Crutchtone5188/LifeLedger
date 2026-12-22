/* LifeFlow: deterministic, local rules; evaluation has no side effects. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LifeLedgerEngine6=api})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const kinds=['daily','weekly','payday','completed','deadline','goal','manual'];
const types=['task','inbox'];
const isText=(s,n,required=false)=>typeof s==='string'&&s.length<=n&&(!required||!!s.trim());
const date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const shift=(s,n)=>{let d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const week=s=>shift(s,-((new Date(s+'T00:00:00Z').getUTCDay()+6)%7));
const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
const amount=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=999999999;
const id=s=>isText(s,100,true)&&/^[A-Za-z0-9_-]+$/.test(s);
const blank=()=>({rules:[],runs:[],assets:[],documents:[],projects:[],tracks:[],challenges:[],prestige:0,home:true,tour:false});
const obj=o=>o&&typeof o==='object'&&!Array.isArray(o);
const optionalDate=s=>s===''||date(s);
const named=o=>obj(o)&&id(o.id)&&isText(o.name,100,true);
const rule=r=>named(r)&&kinds.includes(r.trigger)&&isText(r.target,100)&&typeof r.enabled==='boolean'&&date(r.created)&&isText(r.last,150)&&int(r.lead,0,30)&&Array.isArray(r.actions)&&r.actions.length>=1&&r.actions.length<=3&&r.actions.every(a=>obj(a)&&types.includes(a.type)&&isText(a.title,100,true)&&int(a.days,0,365))&&( !['completed','deadline','goal'].includes(r.trigger)||!!r.target);
const asset=a=>named(a)&&['Vehicle','Home','Appliance','Electronics','Equipment','Other'].includes(a.type)&&optionalDate(a.due)&&optionalDate(a.purchased)&&optionalDate(a.warranty)&&isText(a.note,1000)&&amount(a.value)&&int(a.interval,0,3650);
const doc=a=>named(a)&&['Warranty','Receipt','Insurance','Identity','Contract','Other'].includes(a.type)&&optionalDate(a.due)&&isText(a.note,1000)&&isText(a.link,100);
const project=p=>named(p)&&optionalDate(p.due)&&amount(p.budget)&&amount(p.spent)&&isText(p.note,1000)&&Array.isArray(p.phases)&&p.phases.length>=1&&p.phases.length<=30&&p.phases.every(a=>obj(a)&&isText(a.name,100,true)&&typeof a.done==='boolean'&&optionalDate(a.due)&&isText(a.task,100))&&p.phases.every((a,i)=>!a.done||p.phases.slice(0,i).every(b=>b.done));
const track=t=>named(t)&&isText(t.skill,60,true)&&Array.isArray(t.levels)&&t.levels.length>=1&&t.levels.length<=5&&t.levels.every((n,i)=>int(n,1,1000000)&&(!i||n>t.levels[i-1]));
const challenge=c=>named(c)&&date(c.start)&&date(c.end)&&c.end>=c.start&&int(c.target,1,10000)&&['credits','focus','habits'].includes(c.metric);
function clean(v){if(v==null)return blank();if(!obj(v))throw Error('Invalid LifeLedger 6 data');let d=blank();for(let [key,max,test] of [['rules',30,rule],['runs',200,r=>obj(r)&&id(r.rule)&&isText(r.key,150,true)&&date(r.date)&&isText(r.name,100,true)&&int(r.count,1,3)],['assets',150,asset],['documents',150,doc],['projects',100,project],['tracks',20,track],['challenges',30,challenge]]){let a=v[key]??[];if(!Array.isArray(a)||a.length>max||!a.every(test)||(key!=='runs'&&new Set(a.map(x=>x.id)).size!==a.length))throw Error('Invalid '+key);d[key]=JSON.parse(JSON.stringify(a))}d.prestige=int(v.prestige,0,1000)?v.prestige:0;d.home=v.home!==false;d.tour=v.tour===true;return d}
function event(r,ctx,manual=false){
 if(!r.enabled||!date(ctx.today)||ctx.today<r.created)return null;
 let day=ctx.today,key=null;
 if(manual){if(r.trigger!=='manual')return null;key=day}
 else switch(r.trigger){
 case'daily':key=day;break;
 case'weekly':key=week(day);break;
 case'payday':if(ctx.payday&&date(ctx.payday)&&ctx.payday<=day&&ctx.payday>=r.created)key=ctx.payday;break;
 case'completed':{let x=ctx.history.find(h=>h.id===r.target&&h.date>=r.created&&h.date<=day);if(x)key=x.date;break}
 case'deadline':{let x=ctx.records.find(t=>t.id===r.target);if(x&&!x.done&&date(x.date)&&x.date<=shift(day,r.lead))key=x.date;break}
 case'goal':{let x=ctx.goals.find(t=>t.id===r.target);if(x&&x.saved>=x.target)key=x.cycle||r.created;break}
 }
 if(!key||r.last&&key<=r.last)return null;
 return {key,actions:r.actions.map((a,i)=>({...a,id:'ll6-'+r.id.slice(0,48)+'-'+key+'-'+i,due:shift(day,a.days)}))};
}
function measure(c,history,focus,habits,asOf){let inRange=d=>d>=c.start&&d<=c.end&&d<=asOf;return c.metric==='focus'?focus.filter(x=>inRange(x.date)).reduce((n,x)=>n+x.minutes,0):c.metric==='habits'?habits.reduce((n,h)=>n+(h.done||[]).filter(inRange).length,0):history.filter(h=>inRange(h.date)).length}
function progress(records,goals,habits,day){const due=records.filter(r=>r.date<=day),scheduled=habits.filter(h=>h.start<=day&&h.days.includes(new Date(day+'T00:00:00Z').getUTCDay()));return [{name:'Due objectives',done:due.filter(r=>r.done).length,total:due.length},{name:'Measurable goals',done:goals.filter(g=>g.saved>=g.target).length,total:goals.length},{name:'Today’s habits',done:scheduled.filter(h=>h.done.includes(day)).length,total:scheduled.length}]}
return{blank,clean,event,measure,progress,shift,week,kinds,types};
});
