const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'../app/src/main/assets');const server=http.createServer((req,res)=>{let name=req.url.split('?')[0];let file=path.join(base,name==='/'?'index.html':name);if(!file.startsWith(base+'/')||!fs.existsSync(file))return res.writeHead(404).end();res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file))});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});try{
let p=await b.newPage({viewport:{width:390,height:844}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
await p.addInitScript(()=>{window.widgetSnapshots=[];window.LifeLedgerNative={syncReminders(){},syncWidget(s){window.widgetSnapshots.push(JSON.parse(s))},pinWidget(){window.pinned=true}}});
await p.goto('http://127.0.0.1:'+server.address().port);
async function add(name,repeat='none'){await p.getByRole('button',{name:'Add bill',exact:true}).click();await p.locator('#name').fill(name);await p.locator('#amount').fill('50');await p.locator('#repeat').selectOption(repeat);await p.getByRole('button',{name:'Save item'}).click();}
async function complete(name){await p.getByRole('button',{name:'Complete '+name,exact:true}).first().click();}
async function state(){return p.evaluate(()=>JSON.parse(localStorage.getItem('lifeledger-v2')))}
await add('Internet','monthly');await add('Insurance');await add('Utilities');
await complete('Internet');await p.locator('#celebration').waitFor({state:'visible'});assert.match(await p.locator('#celebration').innerText(),/OBJECTIVE COMPLETE.*\n[\s\S]*50 XP/);await p.getByRole('button',{name:'Continue'}).click();
await complete('Insurance');await p.locator('#celebration.level-up').waitFor({state:'visible'});assert.match(await p.locator('#celebration').innerText(),/Level 2/);await p.getByRole('button',{name:'Continue'}).click();
await complete('Utilities');await p.locator('#celebration').waitFor({state:'visible'});assert.match(await p.locator('#celebration').innerText(),/DAILY GOAL COMPLETE/);await p.getByRole('button',{name:'Continue'}).click();
let v=await state();assert.equal(v.history.length,3);assert.equal(v.history.reduce((s,e)=>s+e.xp,0),150);assert.equal(v.records.length,4);assert.equal((await p.evaluate(()=>window.widgetSnapshots.at(-1))).xp,150);
await p.locator("[data-nav31=progress]").click();assert.match(await p.locator('main').innerText(),/Daily goal achieved/);assert.match(await p.locator('main').innerText(),/LEVEL 2/);
await p.locator("[data-nav31=tasks]").click();await p.locator(".group-nav [data-page=calendar]").click();await p.getByRole('button',{name:'Reopen Insurance',exact:true}).click();await complete('Insurance');assert.equal((await state()).history.length,3);await p.getByRole('button',{name:'Continue'}).click();
await p.reload();assert.equal((await state()).history.length,3);await p.getByRole('button',{name:'Settings',exact:true}).click();await p.getByRole('button',{name:'Add LifeLedger widget'}).click();assert.equal(await p.evaluate(()=>window.pinned),true);await p.getByRole('button',{name:'Close',exact:true}).click();
await p.locator("[data-nav31=progress]").click();for(const w of [320,390,768]){await p.setViewportSize({width:w,height:844});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow '+w)}
assert.deepEqual(errors,[]);console.log('PASS objective, level-up, daily goal, recurring objective, XP deduplication, persistence, widget bridge, missions and responsive layout');
await p.evaluate(()=>window.restoreLifeLedgerBackup(JSON.stringify({schema:1,records:[{id:'old1',name:'Legacy record',kind:'Bill',date:'2026-12-31',repeat:'none',amount:5,notes:'',done:false}]})));
assert.equal((await state()).records[0].name,'Legacy record');assert.equal((await state()).history.length,0);console.log('PASS v1 backup migration');
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
