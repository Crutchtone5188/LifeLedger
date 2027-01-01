const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'../app/src/main/assets'),server=http.createServer((req,res)=>{const file=path.join(base,req.url==='/'?'index.html':req.url.split('?')[0]);if(!fs.existsSync(file))return res.writeHead(404).end();res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file))});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});try{
 const p=await browser.newPage({viewport:{width:390,height:844}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
 await p.addInitScript(()=>{if(!localStorage.getItem('lifeledger-command-v1'))localStorage.setItem('lifeledger-command-v1',JSON.stringify({version:1,onboard:true,home:['today','money','inbox','progress'],inbox:[{id:'old',text:'Keep this note',source:'Idea',date:'2026-12-20'}]}))});
 await p.goto('http://127.0.0.1:'+server.address().port);await p.waitForFunction(()=>!!window.LL4);
 let click=s=>p.locator(s).first().click(),snap=()=>p.evaluate(()=>window.LL4.snapshot());
 assert.equal((await snap()).layout61,'compact');assert.equal((await snap()).inbox[0].text,'Keep this note');
 assert.ok(await p.locator('.ll61-overview').isVisible());assert.equal(await p.locator('.ll6-grid').count(),0);assert.equal(await p.locator('#nav button').count(),5);
 await click('[data-4=dashboard-settings]');await p.selectOption('#command-dialog [name=layout61]','detailed');await click('#command-dialog [type=submit]');assert.equal((await snap()).layout61,'detailed');assert.ok(await p.locator('.ll4-hero').isVisible());
 await click('[data-4=dashboard-settings]');await p.selectOption('#command-dialog [name=layout61]','compact');await click('#command-dialog [type=submit]');assert.equal((await snap()).layout61,'compact');assert.ok(await p.locator('.ll61-overview').isVisible());
 await p.reload();await p.waitForFunction(()=>!!window.LL4);assert.equal((await snap()).layout61,'compact');assert.equal((await snap()).inbox.length,1);
 await click('#nav [data-4-route=more]');assert.equal(await p.locator('.ll61-group[open]').count(),0);
 await p.fill('#tool-search61','diagnostics');assert.ok(await p.locator('[data-4-route=recovery5]').isVisible());assert.ok(!(await p.locator('[data-4-route=assets6]').isVisible()));
 await p.fill('#tool-search61','');assert.equal(await p.locator('.ll61-group[open]').count(),0);await p.locator('.ll61-group summary').first().click();assert.ok(await p.locator('[data-4-route=planner5]').isVisible());
 await p.fill('#tool-search61','zzzznotatool');assert.ok(await p.locator('#tool-empty61').isVisible());await p.fill('#tool-search61','');assert.ok(await p.locator('[data-4-route=planner5]').isVisible());
 await click('#nav [data-4=quick]');assert.equal(await p.locator('.ll4-quickgrid button').count(),9);await click('#command-dialog [data-close]');
 await click('#nav [data-4-route=records]');await click('[data-4=new-task]');await p.fill('#name','A new task');await click('#item-form [type=submit]');
 await click('#nav [data-4-route=home]');assert.ok((await p.locator('.ll61-tasklist').innerText()).includes('A new task'));await click('.ll61-task [data-check]');assert.equal(await p.locator('.ll61-task').count(),0);
 for(let width of [320,390,768]){await p.setViewportSize({width,height:844});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Home overflow '+width);await click('#nav [data-4-route=more]');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'More overflow '+width);await click('#nav [data-4-route=home]')}
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(8000);await p.screenshot({path:'lifeledger-61-home.png',fullPage:true});await click('#nav [data-4-route=more]');await p.screenshot({path:'lifeledger-61-more.png',fullPage:true});
 assert.deepEqual(errors,[]);console.log('PASS 6.1 migration, compact/detailed layout, tool search, navigation, quick add, completion and mobile widths');
 }finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
