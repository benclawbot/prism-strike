import assert from 'node:assert/strict';
import {MISSIONS} from '../dist/strike-campaign.mjs';
import {createMission,updateMission} from '../dist/strike-sim.mjs';
const all=MISSIONS.flatMap(m=>m.formations),patterns=['slidingGate','switchback','carousel','relayConvoy'];
assert.equal(all.length,145);for(const m of MISSIONS.slice(1))assert(m.formations.some(f=>patterns.includes(f[1])));
assert(MISSIONS[0].formations.every(f=>!patterns.includes(f[1])));
function flight(form){const m=createMission(456);m.mission={...m.mission,formations:[[0,form,1]],bossTime:99};m.ship.inv=100;m.fireIn=100;updateMission(m);return m}
function advance(m,t){for(let i=0;i<Math.round(t*120);i++){m.events.length=0;updateMission(m)}}
const g=flight('slidingGate'),gap=()=>g.enemies[2].x-g.enemies[1].x;const a=gap(),x=g.enemies[1].x;
advance(g,1);assert(Math.abs(gap()-a)<1e-7);assert(Math.abs(g.enemies[1].x-x)>.09);
const cross=flight('switchback');assert.equal(cross.enemies.filter(e=>e.age>=0).length,1);advance(cross,2.4);assert(cross.enemies[0].x<0);assert(cross.shots.some(s=>s.vx<0)&&cross.shots.some(s=>s.vx>0));
const ring=flight('carousel');advance(ring,1.5);assert.equal(new Set(ring.enemies.map(e=>e.x.toFixed(2)+','+e.y.toFixed(2))).size,4);
const cv=flight('relayConvoy');advance(cv,1);const lead=cv.enemies.find(e=>e.kind==='relay');const wings=cv.enemies.filter(e=>e.form==='relayWing');
assert(wings.every(w=>w.leadId===lead.id&&w.linked));lead.dead=true;advance(cv,.05);assert(wings.every(w=>!w.linked));const sep=()=>wings[1].x-wings[0].x,old=sep();advance(cv,.5);assert(sep()>old+.16);
console.log('Encounter checks:',Object.fromEntries(patterns.map(p=>[p,all.filter(f=>f[1]===p).length])), '; 11 curated schedules verified.');
