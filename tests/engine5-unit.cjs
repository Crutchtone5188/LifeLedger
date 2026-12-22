const assert=require('node:assert/strict'),e=require('../app/src/main/assets/engine5.js');
let g={start:10,direction:'down',target:9,saved:0,repeat:'weekly',cycle:'2026-12-21',started:'2026-12-21',step:2,milestones:[{name:'First',at:2}],samples:[]};
assert.equal(e.current(g),10);let n=e.record(g,2,'2026-12-22');assert.equal(e.current(n.goal),8);assert.equal(n.milestones.length,1);assert.equal(e.forecast(n.goal,'2026-12-22'),'2026-12-26');
assert.equal(e.record(n.goal,9,'2026-12-23').complete,true);let reset=e.roll(n.goal,'2026-12-28');assert.equal(reset.saved,0);assert.equal(reset.cycles[0].saved,2);assert.equal(reset.cycle,'2026-12-28');assert.ok(e.validGoalExtras(reset));assert.equal(e.roll(g,'2026-12-22'),g);
assert.ok(e.validateDeps('a',['b'],{},['a','b']));assert.equal(e.validateDeps('a',['b'],{b:{deps:['a']}},['a','b']),false);assert.equal(e.validateDeps('a',['a'],{},['a']),false);
let rs=[{id:'a',name:'First',date:'2026-12-21',done:false},{id:'b',name:'Second',date:'2026-12-21',done:false}];assert.equal(e.blockers(rs[1],{deps:['a']},rs).length,1);assert.equal(e.schedule(rs,{b:{deps:['a']}},'2026-12-21',9,30).items.length,1);assert.equal(e.templates.length,8);
console.log('PASS engine 5: bidirectional progress, milestone, forecast, recurring rollover, dependency cycle, blocker, schedule and templates');
