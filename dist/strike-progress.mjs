// Browser-local scorecards. Records for different difficulties deliberately do not mix.
const KEY='prism-strike-campaign-v1';
const OLD_SCORE='prism-strike-flight-record-1';
const cleanScore=v=>Number.isFinite(+v)?Math.max(0,Math.trunc(+v)):0;
export function readCampaign(storage, campaign, difficulties) {
 const missions=campaign.map(m=>String(m.id)), modes=Object.keys(difficulties);
 const fallback=modes.includes('normal')?'normal':modes[0];
 const p={mission:missions[0],difficulty:fallback,runs:{}};
 let previous={};try{previous=JSON.parse(storage.getItem(KEY)||'{}')||{}}catch{}
 if(missions.includes(previous.mission))p.mission=previous.mission;
 if(modes.includes(previous.difficulty))p.difficulty=previous.difficulty;
 for(const id of missions)for(const mode of modes){
  const k=runKey(id,mode), v=previous.runs?.[k];if(v&&typeof v==='object')p.runs[k]={score:cleanScore(v.score),clear:v.clear===true};
 }
 try{const old=cleanScore(storage.getItem(OLD_SCORE));const k=runKey(missions[0],fallback);
  if(old>(p.runs[k]?.score||0))p.runs[k]={score:old,clear:p.runs[k]?.clear===true};
 }catch{}
 return p;
}
export function writeCampaign(storage,profile){try{storage.setItem(KEY,JSON.stringify(profile));}catch{}}
const runKey=(id,difficulty)=>id+':'+difficulty;
export function getRecord(profile,id,difficulty){return profile.runs[runKey(id,difficulty)]??{score:0,clear:false}}
export function recordRun(profile,id,difficulty,score,clear){
 const old=getRecord(profile,id,difficulty), n=cleanScore(score);
 profile.runs[runKey(id,difficulty)]={score:Math.max(n,old.score),clear:old.clear||clear===true};return n>old.score;
}
export function clears(profile,campaign,difficulty){return campaign.filter(m=>getRecord(profile,m.id,difficulty).clear).length}
