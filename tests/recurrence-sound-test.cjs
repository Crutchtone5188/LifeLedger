const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'../app/src/main/assets'),server=http.createServer((req,res)=>{let p=path.join(base,req.url==='/'?'index.html':req.url.split('?')[0]);if(!fs.existsSync(p)||!p.startsWith(base+'/'))return res.writeHead(404).end();res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html'})[path.extname(p)]||'application/octet-stream');res.end(fs.readFileSync(p))});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});try{
let p=await b.newPage({viewport:{width:390,height:844}});let errors=[],accept=false;p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>accept?d.accept():d.dismiss());
await p.addInitScript(()=>{window.played=[];window.AudioContext=class{constructor(){this.state='running';this.currentTime=1;this.destination={}}createOscillator(){return{frequency:{value:0},connect(){},start(t){window.played.push(this.frequency.value)},stop(){}}}createGain(){return{gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}}}});
await p.clock.setFixedTime(new Date('2026-12-21T12:00:00'));
await p.goto('http://127.0.0.1:'+server.address().port);
async function add(name,repeat){await p.getByRole('button',{name:'Add bill',exact:true}).click();await p.locator('#name').fill(name);await p.locator('#repeat').selectOption(repeat);await p.getByRole('button',{name:'Save item'}).click()}
async function state(){return p.evaluate(()=>JSON.parse(localStorage.getItem('lifeledger-v2')))}
async function openDate(id,date,repeat){await p.locator('[data-edit="'+id+'"]').click();await p.locator('#date').fill(date);if(repeat)await p.locator('#repeat').selectOption(repeat);await p.getByRole('button',{name:'Save item'}).click()}
async function complete(id){await p.locator('[data-check="'+id+'"]').click()}
async function dismiss(){await p.getByRole('button',{name:'Continue'}).click()}
for(const [name,repeat] of [['Monthly','monthly'],['Yearly','yearly'],['Weekly','weekly']]){
 await add(name,repeat);await p.locator("[data-nav31=tasks]").click();await p.locator(".group-nav [data-page=bills]").click();let orig=(await state()).records.find(x=>x.name===name);await complete(orig.id);await dismiss();
 let s=await state(),fresh=s.records.find(x=>x.name===name&&!x.done);assert.ok(fresh.unlockOn>'2026-12-21');
 let oldCount=s.history.length;await complete(fresh.id);s=await state();assert.equal(s.history.length,oldCount);assert.equal(s.records.find(x=>x.id===fresh.id).done,false);
 await openDate(fresh.id,'2026-12-21','none');assert.equal((await state()).records.find(x=>x.id===fresh.id).unlockOn,fresh.unlockOn);await complete(fresh.id);assert.equal((await state()).history.length,oldCount);
 await complete(orig.id);await complete(orig.id);await dismiss();assert.equal((await state()).records.filter(x=>x.name===name).length,2);
 await p.getByRole('button',{name:'Home',exact:true}).click();
}
assert.equal((await state()).history.length,3);assert.ok((await p.evaluate(()=>window.played.length))>=8);
let current=(await state()).records.find(x=>x.name==='Monthly'&&!x.done);await p.locator("[data-nav31=tasks]").click();await p.locator(".group-nav [data-page=bills]").click();accept=true;await complete(current.id);await dismiss();assert.equal((await state()).history.length,3);assert.equal((await state()).records.find(x=>x.id===current.id).xpClosed,true);
let yearly=(await state()).records.find(x=>x.name==='Yearly'&&!x.done);await p.clock.setFixedTime(new Date(yearly.unlockOn+'T12:00:00'));await p.reload();await complete(yearly.id);await dismiss();assert.equal((await state()).history.length,4);
await p.getByRole('button',{name:'Settings',exact:true}).click();let before=await p.evaluate(()=>window.played.length);await p.locator('#sound-toggle').uncheck();await p.getByRole('button',{name:'Preview sound'}).click();assert.equal(await p.evaluate(()=>window.played.length),before);await p.locator('#sound-toggle').check();assert.equal(await p.evaluate(()=>window.played.length),before+2);await p.reload();assert.equal(await p.evaluate(()=>localStorage.getItem('lifeledger-sound')),'on');
assert.deepEqual(errors,[]);console.log('PASS monthly/yearly/weekly future-cycle locks, edit bypass, re-open duplicate, zero-XP early completion, unlock-date reward, sound notes, mute and persistence');
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
