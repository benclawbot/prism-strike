import assert from 'node:assert/strict';
import {readCampaign,writeCampaign,getRecord,recordRun,clears} from '../dist/strike-progress.mjs';
const storage=new Map([['prism-strike-flight-record-1','1600']]);
storage.getItem=storage.get.bind(storage);storage.setItem=storage.set.bind(storage);
const missionList=[{id:1},{id:2},{id:3}], modes={easy:{},normal:{},hard:{},expert:{}};
let p=readCampaign(storage,missionList,modes);
assert.deepEqual(getRecord(p,1,'normal'),{score:1600,clear:false});
assert.equal(recordRun(p,1,'normal',700,true),false);
assert.deepEqual(getRecord(p,1,'normal'),{score:1600,clear:true});
assert.equal(recordRun(p,1,'hard',2000,true),true);
assert.equal(recordRun(p,2,'normal',1500,false),true);
assert.equal(clears(p,missionList,'normal'),1);
assert.equal(clears(p,missionList,'easy'),0);
p.mission='3';p.difficulty='expert';writeCampaign(storage,p);
p=readCampaign(storage,missionList,modes);
assert.equal(p.mission,'3');assert.equal(p.difficulty,'expert');
assert.equal(getRecord(p,1,'hard').score,2000);
storage.setItem('prism-strike-campaign-v1','{bad json ');
assert.deepEqual(getRecord(readCampaign(storage,missionList,modes),1,'normal'),{score:1600,clear:false});
console.log('Mission controls, old-score migration, scoped bests, clears, and bad-save recovery passed.');

import {campaignStorage,syncCampaign} from '../dist/strike-progress.mjs';
import {hitFeedback} from '../dist/strike-haptics.mjs';
const key='prism-strike-campaign-v1';
const stale=readCampaign(storage,missionList,modes);
const recent=readCampaign(storage,missionList,modes);
recordRun(recent,2,'hard',6500,false);
recordRun(recent,3,'easy',4200,true);
writeCampaign(storage,recent);
recordRun(stale,2,'hard',1200,true);
recordRun(stale,3,'easy',7000,false);
stale.difficulty='expert';stale.mission='2';
writeCampaign(storage,stale);
assert.deepEqual(getRecord(stale,2,'hard'),{score:6500,clear:true});
assert.deepEqual(getRecord(readCampaign(storage,missionList,modes),3,'easy'),{score:7000,clear:true});
syncCampaign(recent,{key,newValue:storage.getItem(key)});
assert.equal(recent.difficulty,'normal');
assert.deepEqual(getRecord(recent,2,'hard'),{score:6500,clear:true});
writeCampaign(storage,recent);
assert.deepEqual(getRecord(readCampaign(storage,missionList,modes),3,'easy'),{score:7000,clear:true});
for(const host of [
 {get localStorage(){throw Error('denied');}},
 {localStorage:{getItem(){throw Error('read denied');}}},
 {localStorage:{getItem:()=>null,setItem(){throw Error('quota exceeded');}}}
]){
 let warnings=0;
 const temp=campaignStorage(host,()=>warnings++);
 const h=hitFeedback({mobile:true,nav:{vibrate(){}},storage:temp});
 const run=readCampaign(temp,missionList,modes);
 recordRun(run,2,'normal',321,true);writeCampaign(temp,run);h.toggle();
 assert.equal(warnings,1);
 assert.equal(hitFeedback({mobile:true,nav:{vibrate(){}},storage:temp}).enabled,false);
 assert.deepEqual(getRecord(readCampaign(temp,missionList,modes),2,'normal'),{score:321,clear:true});
}
console.log('Stale tabs, merged clears, blocked getter, rejected reads and quota failures passed.');
