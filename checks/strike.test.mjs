import assert from 'node:assert/strict';
import {STEP,BOSS_TIME,createMission,updateMission,detonate} from '../dist/strike-sim.mjs';
const run=(m,n,c={})=>{for(let i=0;i<n;i++)updateMission(m,c);return m};
const base=run(createMission(),240),same=run(createMission(),240);
assert.deepEqual(base,same,'fixed input reproduces the run');
assert(base.shots.some(b=>b.kind==='player'));assert(base.enemies.length);
assert.equal(base.ship.power,1);
run(base,900,{x:1,y:-1});assert(base.ship.x<=.935&&base.ship.y>=.095);
let s=createMission();s.scheduled=14;s.charge=99;assert.equal(detonate(s),false);
s.charge=100;s.shots.push({x:0,y:.4,kind:'heavy',vx:0,vy:.23});assert(detonate(s));assert(!s.shots.some(b=>b.kind==='heavy'));assert(s.ship.inv>0);assert(s.events.some(e=>e.type==='pulse'&&e.cleared===1));
s=createMission();s.scheduled=14;s.charge=0;s.shots.push({x:.085,y:.8,kind:'enemy',vx:0,vy:0,age:0,grazed:false});run(s,12);assert.equal(s.grazes,1);assert.equal(s.hull,4);assert.equal(s.charge,6);
s.shots.push({x:0,y:.8,kind:'heavy',vx:0,vy:0,age:0});run(s,2);assert.equal(s.hull,3);assert(s.ship.inv>0);
s=createMission();s.scheduled=14;for(let i=0;i<3;i++)s.pickups.push({x:0,y:.8,kind:'power',vx:0,age:0});run(s,2);assert.equal(s.ship.power,3);const focus=s.shots.length;run(s,26,{focus:true});assert(s.shots.some(b=>b.style==='lance'));
function pilot(m){
 const ship=m.ship,boss=m.enemies.find(e=>e.kind==='boss');
 const killables=m.enemies.filter(e=>!e.dead&&!e.flee&&e.age>=0&&e.y>-.02&&e.y<ship.y-.1);
 const target=boss||killables.sort((a,b)=>b.y-a.y)[0];
 let aim=target?.x??0,py=.78;
 const loot=m.pickups.filter(p=>p.kind==='power'&&ship.power<3&&p.y>.24).sort((a,b)=>b.y-a.y)[0];
 if(loot&&!boss){aim=loot.x;py=Math.max(.44,loot.y);}
 const bad=m.shots.filter(b=>b.kind!=='player'&&!b.dead&&b.y<ship.y+.12&&b.y>ship.y-.52);
 let pick=.0,cost=Infinity;
 for(let j=-12;j<=12;j++){
  const x=j*.071;
  let a=Math.abs(aim-x)*.78+Math.abs(ship.x-x)*.26;
  for(const b of bad){for(const t of [.12,.28,.46,.63]){
   const dy=Math.abs(b.y+b.vy*t-py);if(dy>.1)continue;
   const dx=Math.abs(b.x+b.vx*t-x);if(dx<.16)a+=(1-dx/.16)*(1-dy/.10)*3;
  }}
  if(a<cost){cost=a;pick=x;}
 }
 if(m.charge===100&&(boss&&boss.y>.02||bad.length>=6))detonate(m);
 return {target:{x:pick,y:py},focus:!!boss};
}
function flight(seed=0x51e9c,agent=pilot){
 const m=createMission(seed),milestones=new Set(),phases=new Set(),kinds=new Set(),formations=new Set();let peak=0,level=1;
 for(let i=0;i<120*170&&m.state==='play';i++){
  const cmd=agent(m);updateMission(m,cmd);milestones.add(m.wave);phases.add(m.bossPhase);level=Math.max(level,m.ship.power);
  if(i%18===0)for(const e of m.enemies){kinds.add(e.kind);formations.add(e.form);}
  peak=Math.max(peak,m.shots.length);m.events.length=0;
 }
 return {m,milestones,phases,kinds,formations,peak,level};
}
const f=flight();
console.log('Benchmark pilot:',{result:f.m.state,seconds:+f.m.time.toFixed(1),kills:f.m.kills,hull:f.m.hull,level:f.level,grazes:f.m.grazes,bombs:f.m.launched,peak:f.peak});
assert.equal(f.m.state,'win');assert.deepEqual([...f.milestones],[0,1,2,3]);assert.deepEqual([...f.phases],[0,1,2,3]);
assert.deepEqual([...f.kinds].sort(),['boss','heavy','scout','wing']);assert(f.formations.has('spear')&&f.formations.has('anchor')&&f.formations.has('braid')&&f.formations.has('hook'));
assert(f.m.time>BOSS_TIME&&f.m.time<98);assert(f.m.progress===1&&f.m.bossHP===0);assert(f.m.kills>10&&f.peak<291);
s=createMission();s.scheduled=14;
for(let hit=0;hit<4;hit++){s.ship.inv=0;s.shots.push({x:s.ship.x,y:s.ship.y,vx:0,vy:0,kind:'enemy',age:0});updateMission(s,{});}
assert.equal(s.state,'loss');assert.equal(s.hull,0);
console.log('Determinism, movement/collision, pulse blast, graze, upgrade, boss phases, full mission and loss verified.');
