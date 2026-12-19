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
function flight(seed=0x51e9c,agent=pilot,options={}){
 const m=createMission(seed,options),milestones=new Set(),phases=new Set(),kinds=new Set(),formations=new Set();let peak=0,level=1;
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

const {MISSIONS,DIFFICULTIES}=await import('../dist/strike-campaign.mjs');
const encountered=new Set(),moves=new Set();
for(const m of MISSIONS.slice(1)){
 const r=flight(m.seed,pilot,{missionId:m.id,difficulty:'normal'});
 console.log(m.title,r.m.state,r.m.time.toFixed(1),r.m.hull);
 assert.equal(r.m.state,'win',m.title+' can be cleared with normal hull and damage');
 assert(r.m.time<160);for(const k of r.kinds)encountered.add(k);for(const k of r.formations)moves.add(k);
}
for(const k of ['sniper','minelayer','dart','bulwark','gate','skimmer','relay'])assert(encountered.has(k));
for(const k of ['sightline','minefield','divepack','bastion','slidingGate','relayConvoy','switchback','carousel'])assert(moves.has(k));
const isolated=d=>{const w=createMission(123,{difficulty:d});w.scheduled=w.mission.formations.length;return w};
const collect=(w,k)=>{w.pickups.push({x:w.ship.x,y:w.ship.y,kind:k,vx:0,age:0});updateMission(w);};
for(const d of Object.keys(DIFFICULTIES)){const w=isolated(d);assert.equal(w.maxHull,DIFFICULTIES[d].hull);assert.equal(w.difficulty,d)}
const q=isolated('normal');collect(q,'shield');q.shots.push({x:q.ship.x,y:q.ship.y,vx:0,vy:0,age:0,kind:'enemy'});updateMission(q);assert.equal(q.hull,4);assert.equal(q.ship.shield,0);
q.hull=2;collect(q,'repair');assert.equal(q.hull,3);collect(q,'magnet');assert(q.ship.magnet>17);q.pickups.push({x:.8,y:.76,kind:'charge',vx:0,age:0});updateMission(q);assert(q.pickups[0].x<.8);collect(q,'missile');q.fireIn=0;updateMission(q);assert(q.shots.some(b=>b.style==='missile'));collect(q,'overdrive');q.fireIn=0;updateMission(q);assert(q.fireIn<.12);
q.shots=[{x:.5,y:.4,vx:0,vy:0,kind:'heavy',style:'mine',age:1.9}];updateMission(q);assert.equal(q.shots.filter(b=>b.style==='shard').length,6);
console.log('Extended campaign, new enemies, shield absorption, repairs, magnet attraction, missile fire, overdrive and mine bursts verified.');
// Compare isolated, identical first encounters rather than inferring tuning from labels.
function opening(difficulty){
 const w=createMission(123,{difficulty});updateMission(w);
 const foe=w.enemies[2];w.scheduled=w.mission.formations.length;w.enemies=[foe];w.ship.x=-.92;
 w.ship.inv=10;w.fireIn=10;
 while(!w.shots.some(b=>b.kind!=='player'))updateMission(w);
 const bullet=w.shots.find(b=>b.kind!=='player');
 return [foe.maxHp,Math.hypot(bullet.vx*.435,bullet.vy),foe.gun];
}
const openings=['easy','normal','hard','expert'].map(opening);
for(let i=1;i<openings.length;i++){const [hp,speed,cooldown]=openings[i],prev=openings[i-1];assert(hp>prev[0]&&speed>prev[1]&&cooldown<prev[2]);}
console.log('Difficulty changes verified in live encounters: armour, projectile velocity, volley interval.');
