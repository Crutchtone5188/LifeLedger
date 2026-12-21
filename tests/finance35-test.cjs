const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'../app/src/main/assets'),server=http.createServer((req,res)=>{const file=path.join(base,req.url==='/'?'index.html':req.url);if(!fs.existsSync(file))return res.writeHead(404).end();res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file))});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}}),errors=[],answers=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',async d=>{if(d.type()==='prompt'){assert.ok(answers.length,'unexpected prompt '+d.message());await d.accept(String(answers.shift()))}else await d.accept()});
  await p.addInitScript(()=>{
   window.queue=[{id:'alert1',pkg:'com.wf.wellsfargomobile',time:Date.now(),amount:3050,type:'Expense'},{id:'alert2',pkg:'com.wf.wellsfargomobile',time:Date.now(),amount:10000,type:'Income'}];
   window.sources=[{name:'Wells Fargo',pkg:'com.wf.wellsfargomobile',installed:true,enabled:false}];
   window.LifeLedgerNative={moneyAlertState(){return JSON.stringify({granted:true,sources,queue:sources[0].enabled?queue:[]})},setMoneyAlertSource(pkg,v){sources[0].enabled=v},dismissMoneyAlert(id){window.queue=queue.filter(x=>x.id!==id)},clearMoneyAlerts(){window.queue=[];sources[0].enabled=false},syncReminders(){},syncWidget(){},exportFile(name,mime,content){window.exported={name,mime,content}},importFinanceFile(csv){window.csv=csv}};
   // Simulate real 3.4 data and verify migration.
   if(!localStorage.getItem('lifeledger-finance-v1'))localStorage.setItem('lifeledger-finance-v1',JSON.stringify({accounts:[{id:'a',name:'Checking',type:'checking',opening:500},{id:'b',name:'Savings',type:'savings',opening:50}],transactions:[],bills:[]}));
  });
  await p.goto('http://127.0.0.1:'+server.address().port);
  const click=s=>p.locator(s).first().click(),data=()=>p.evaluate(()=>window.LifeLedgerFinances.exportData());
  await click('[data-open-finance]');assert.equal((await data()).accounts.length,2);
  await click('[data-f=source]');assert.equal(await p.locator('[data-f=review]').count(),2);
  await click('[data-f=review][data-id=alert1]');
  await p.selectOption('#finance-review [name=account]','a');
  await p.fill('#finance-review [name=description]','Electric bill');
  await click('#finance-review [type=submit]');
  let v=await data();assert.equal(v.transactions[0].amount,-30.5);assert.deepEqual(v.reviewed,['alert1']);assert.equal(await p.locator('[data-f=review]').count(),1);
  await click('[data-f=review][data-id=alert2]');await p.selectOption('#finance-review [name=account]','a');await click('#finance-review [type=submit]');
  v=await data();assert.equal(v.transactions[1].amount,100);assert.equal(await p.locator('[data-f=review]').count(),0);
  answers.push('1','Move savings','20','1',new Date().toISOString().slice(0,10));await click('[data-f=transfer]');
  v=await data();assert.equal(v.transactions.length,4);assert.equal(v.transactions[2].amount,-20);assert.equal(v.transactions[3].amount,20);assert.equal(v.transactions[2].pair,v.transactions[3].pair);
  answers.push('Electric','30.50','12');await click('[data-f=add-bill]');v=await data();assert.equal(v.bills.length,1);
  answers.push('1');await click('[data-f=match][data-id="'+v.transactions[0].id+'"]');assert.equal((await data()).transactions[0].billId,v.bills[0].id);
  assert.ok(await p.locator('#finance-dialog').getByText('Recorded this month',{exact:false}).count());
  await click('[data-f=export-json]');assert.equal(await p.evaluate(()=>exported.mime),'application/json');assert.equal(JSON.parse(await p.evaluate(()=>exported.content)).accounts.length,2);
  await p.reload();await click('[data-open-finance]');assert.equal((await data()).transactions.length,4);
  for(const width of [320,390,768]){await p.setViewportSize({width,height:844});assert.ok(await p.locator('#finance-dialog').evaluate(e=>e.scrollWidth<=e.clientWidth+2),'dialog overflow '+width)}
  await click('[data-f=clear]');assert.equal((await data()).accounts.length,0);assert.deepEqual(errors,[]);assert.equal(answers.length,0);
  console.log('PASS 3.4 migration, opt-in review, signed expenses/income, transfer, monthly match, native export, persistence, responsive layout, deletion');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
