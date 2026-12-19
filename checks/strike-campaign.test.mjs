import assert from 'node:assert/strict';
import {MISSIONS,DIFFICULTIES} from '../dist/strike-campaign.mjs';
assert.equal(MISSIONS.length,11);
for(const f of ['id','themeId','title','seed','bossTitle'])assert.equal(new Set(MISSIONS.map(m=>m[f])).size,11);
assert.equal(MISSIONS[0].bossTime,53.2);
assert.equal(MISSIONS[0].seed,0x51e9c);
assert.equal(MISSIONS[0].formations.length,14);
const forms=new Set(['spear','hook','anchor','braid','siege','divepack','sightline','minefield','bastion','slidingGate','relayConvoy','switchback','carousel']);
const styles=new Set(['standard','fan','spiral','pincer','sniper','mines','storm']);
for(const m of MISSIONS){
 assert.ok(styles.has(m.bossStyle));assert.equal(m.formations[0][0],0);
 for(const k of ['sky','sea','accent','land'])assert.match(m.theme[k],/^#[a-f0-9]{6}$/);
 let prev=-1;for(const [t,key,side] of m.formations){assert.ok(t>prev && t<m.bossTime-3);assert.ok(forms.has(key));assert.ok(Math.abs(side)<=1);prev=t;}
}
assert.equal(new Set(MISSIONS.map(m=>m.bossStyle)).size,7);
assert.deepEqual(Object.keys(DIFFICULTIES),['easy','normal','hard','expert']);
assert.equal(DIFFICULTIES.normal.hull,4);
for(const k of ['enemyHp','shotSpeed','attackRate','scoreScale']){assert.equal(DIFFICULTIES.normal[k],1);assert.ok(Object.values(DIFFICULTIES).every((d,i,a)=>i===0 || d[k]>a[i-1][k]));}
console.log('Campaign data OK: 11 sectors, 7 boss patterns, 4 difficulty profiles.');
