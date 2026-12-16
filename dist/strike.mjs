import {createView} from './strike-view.mjs';
import {STEP,clamp,createMission,updateMission,detonate} from './strike-sim.mjs';
import {pulse} from './music.mjs';
import {hitFeedback} from './strike-haptics.mjs';
import {MISSIONS,DIFFICULTIES} from './strike-campaign.mjs';
import {campaignStorage,syncCampaign,readCampaign,writeCampaign,getRecord,recordRun,clears} from './strike-progress.mjs';

const $=id=>document.getElementById(id),root=$('game'),stage=$('stage');
const text=(id,v)=>{const e=$(id);if(e&&e.textContent!==String(v))e.textContent=v;};
const hidden=(id,v)=>{const e=$(id);if(e&&e.hidden!==!!v)e.hidden=!!v;};
const pct=(id,v)=>{const el=$(id);if(el)el.style.width=Math.round(clamp(v,0,1)*100)+'%';};
const fmt=n=>String(Math.max(0,Math.round(n))).padStart(6,'0');
const storage=campaignStorage(globalThis,()=>hidden('sessionOnly',false));
const profile=readCampaign(storage,MISSIONS,DIFFICULTIES);
addEventListener('storage',event=>syncCampaign(profile,event));
const pad=n=>String(n).padStart(2,'0');
const upper=v=>String(v||'').toUpperCase();
const missionSelect=$('missionSelect'),difficultySelect=$('difficultySelect');
const selection=()=>MISSIONS.find(m=>String(m.id)===profile.mission)??MISSIONS[0];
const difficulty=()=>DIFFICULTIES[profile.difficulty]??DIFFICULTIES.normal;
let current=selection(), currentDifficulty=difficulty();
function newFlight(m,d){return createMission(m.seed,{missionId:m.id,difficulty:d.id});}
function setupOptions(){
 if(!document.createElement)return;
 const options=(el,items)=>{if(!el)return;el.replaceChildren(...items.map(([value,name])=>{const op=document.createElement('option');op.value=value;op.textContent=name;return op}));};
 options(missionSelect,MISSIONS.map(m=>[String(m.id),pad(m.id)+' · '+m.title]));
 options(difficultySelect,Object.values(DIFFICULTIES).map(d=>[d.id,d.label]));
}
function plan(){
 const m=selection(),d=difficulty(),rec=getRecord(profile,m.id,d.id);
 if(missionSelect)missionSelect.value=String(m.id);
 if(difficultySelect)difficultySelect.value=d.id;
 text('clearCount',clears(profile,MISSIONS,d.id)+' / '+MISSIONS.length+' CLEARED');
 const thumb=$('missionPreview');
 const detail=['archipelago','arctic','desert','night-city','volcanic','monsoon','atoll','glacier','shipyard','aurora','eclipse'].includes(m.themeId);
 const map='./strike-'+(detail?'detail-'+m.themeId:m.themeId==='archipelago'?'archipelago':'zone-'+m.themeId)+'.webp';
 if(thumb&&thumb.getAttribute?.('src')!==map)thumb.setAttribute('src',map);
 text('missionDetail',m.description);
 text('difficultyDetail',d.description);
 text('record',(rec.clear?'CLEARED · ':'')+'BEST / '+fmt(rec.score));
}
setupOptions();
let view;
try{view=createView(stage);}
catch(e){console.error('Flight display startup failed.',e);hidden('error',false);text('error','The flight display could not start. Try an updated browser with Canvas enabled.');if($('start'))$('start').disabled=true;throw e;}

const WAVE=['BREAKWATER / INTERCEPT','CROSSWIND / FLEET','STORMWALL / ASSAULT','HELIOPHAGE / CARRIER'];
const SECTORS=['FIRST CONTACT','ASSAULT WINGS','HEAVY SCREEN','BOSS CONTACT'];
let mission=newFlight(current,currentDifficulty),mode='home',clock=0,worldClock=0,acc=0,old=performance.now(),hudTimer=0;
let noticeUntil=0,bestAchieved=false,handFocus=false,focusId=null,drag=null,autoFire=true;
let audio=null,muted=true,beat=-1,beatClock=0,lastShotSound=-9,lastSpark=-9,hitStop=0,endDelay=0;
let inputs=new Set();const touch=matchMedia('(pointer:coarse)').matches;
const haptics=hitFeedback({mobile:touch,nav:globalThis.navigator,storage});
const hapticsButton=$('haptics');
if(hapticsButton){
 const renderHaptics=()=>{hapticsButton.hidden=!haptics.supported;hapticsButton.textContent=haptics.enabled?'Haptics on':'Haptics off';hapticsButton.setAttribute('aria-pressed',String(haptics.enabled))};
 renderHaptics();hapticsButton.onclick=()=>{haptics.toggle();renderHaptics()};
}
function audioStart(){
 if(muted)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audio??=new AC();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}
}
function tone(freq,end,vol,len,type='sine',delay=0){
 if(muted||!audio||audio.state!=='running')return;
 const t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.007);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+len+.008);
}
function sound(type,params={}){
 if(muted)return;
 switch(type){
 case 'fire':if(clock-lastShotSound>.17){tone(params.focus?690:460,params.focus?230:185,.021,.063,'triangle');lastShotSound=clock;}break;
 case 'kill':tone(params.kind==='heavy'?125:165,38,params.kind==='heavy'?.092:.049,params.kind==='heavy'?.37:.17,'triangle');tone(850,105,.019,.08,'sawtooth');break;
 case 'graze':if(clock-lastSpark>.26){tone(860,1410,.018,.09,'sine');lastSpark=clock;}break;
 case 'pulse':tone(78,310,.093,.65,'triangle');tone(780,85,.037,.58,'sawtooth');tone(57,31,.085,.57);break;
 case 'hurt':tone(180,36,.13,.30,'sawtooth');break;
 case 'shieldBreak':tone(580,175,.065,.23,'triangle');break;
 case 'pickup':case 'ready':[440,660,880].forEach((n,i)=>tone(n,n*1.04,.044,.22,'triangle',i*.047));break;
 case 'boss':case 'phase':tone(56,46,.10,.8);tone(111,93,.05,.75,'triangle',.08);break;
 case 'win':[330,440,554,659,880].forEach((n,i)=>tone(n,n*1.005,.065,.55,'triangle',i*.11));break;
 case 'loss':tone(196,74,.075,.78,'triangle');break;
 }
}
function announce(s,seconds=1.4){text('say',s);noticeUntil=clock+seconds;}
function clearKeys(){inputs.clear();drag=null;handFocus=false;focusId=null;root.classList.remove('dragging');$('focus')?.setAttribute('aria-pressed','false');}
function hud(){
 const m=mission,s=m.ship,count=Math.max(0,m.hull),total=Number(m.maxHull??m.hullMax??currentDifficulty.hull??4);
 const rank=['','TWIN','SPREAD','TRIDENT'][Math.min(3,s.power)]||'TWIN';
 text('score',fmt(m.score));text('hull','◆'.repeat(count)+'◇'.repeat(Math.max(0,total-count)));
 text('combo','×'+(1+Math.min(5,Math.floor(m.chain/4))));text('weapon',s.missiles?rank+' + MISSILES':rank);
 const missionWave=current.waves?.[m.wave]??(current.id===1?WAVE:SECTORS)[Math.min(3,m.wave)]??current.title;
 text('wave',mode==='home'?'APPROACH':m.bossSpawned?upper(current.bossTitle)+' · PHASE '+(m.bossPhase||1):upper(missionWave));
 text('bossName',upper(current.bossTitle)+' CORE');
 text('flightId','MISSION '+pad(current.id)+' / '+MISSIONS.length+' · '+upper(currentDifficulty.label));
 text('flightSector',upper(current.title));hidden('flightSector',mode==='home');
 hidden('flightId',mode==='home');
 pct('fill',m.progress);pct('specialFill',m.charge/100);hidden('bossHud',!m.bossSpawned||!['play','paused'].includes(mode));pct('bossFill',m.bossHP);
 const ready=m.charge>=99.999;const b=$('special');if(b){b.disabled=!ready||mode!=='play';b.dataset.ready=String(ready);b.setAttribute('aria-label',ready?'Discharge pulse: clear incoming fire':'Pulse charging '+Math.floor(m.charge)+' percent');}
 text('specialLabel',ready?'READY':Math.floor(m.charge)+'%');
 const active=[s.shield>0?'SHIELD':null,s.missiles>0?'MISSILES '+s.missiles:null,s.magnet>0?'MAGNET '+Math.ceil(s.magnet)+'s':null,s.overdrive>0?'OVERDRIVE '+Math.ceil(s.overdrive)+'s':null].filter(Boolean);
 text('upgradeStrip',active.join(' · '));hidden('upgradeStrip',mode!=='play'||!active.length);
 if(mode==='home')plan();else text('record','BEST / '+fmt(getRecord(profile,current.id,currentDifficulty.id).score));
 if($('auto'))text('auto','AUTO FIRE');
}
const screens={
 home:['CAMPAIGN / 11 MISSIONS','PRISM<br><em>STRIKE</em>','Eleven missions. Four difficulty settings. Pick your route.','Launch mission'],
 paused:['HOLDING PATTERN','FLIGHT<br><em>PAUSED</em>','Your ship is holding position. Resume when you’re ready.','Resume flight'],
 loss:['CONTACT LOST','WING<br><em>DOWN</em>','Your pulse clears incoming fire. Fly close to hostile shots without touching them to recharge it.','Fly again'],
 win:['MISSION COMPLETE','SKY<br><em>CLEAR</em>','The carrier is down. Choose your next sortie or fly this one again for a higher chain.','Replay mission']
};
function show(next){
 mode=next;document.documentElement.dataset.gameState=next;document.documentElement.dataset.state=next;const play=next==='play';
 hidden('overlay',play);hidden('controls',!play);hidden('pause',!play);hidden('guide',next!=='home');hidden('say',!play);hidden('focus',!play||!touch);
 hidden('flightPlan',next!=='home');hidden('nextMission',next!=='win'||!MISSIONS.some(m=>m.id===current.id+1));hidden('missionMenu',next==='home'||play);
 if(play){root.focus({preventScroll:true});hud();return}
 clearKeys();
 const [label,title,desc,action]=screens[next];text('eyebrow',label);$('title').innerHTML=title;text('blurb',desc);text('start',action);
 const ended=next==='loss'||next==='win';hidden('result',!ended);
 if(ended)text('result',(bestAchieved?'NEW BEST · ':'SCORE · ')+fmt(mission.score)+'   /   '+mission.kills+' KILLS   /   '+mission.grazes+' GRAZES');
 hud();if(next!=='home')$('start').focus({preventScroll:true});
}
function launch(){clearKeys();view.beginVisit?.();current=selection();currentDifficulty=difficulty();mission=newFlight(current,currentDifficulty);beat=-1;beatClock=0;bestAchieved=false;hitStop=0;endDelay=0;acc=0;old=performance.now();lastShotSound=-9;lastSpark=-9;audioStart();show('play');announce(pad(current.id)+' · '+upper(current.title)+' / '+upper(currentDifficulty.label),1.65);}
function pauseGame(){
 if(mode==='play'&&mission.state==='play'){show('paused');acc=0;}
 else if(mode==='paused'){old=performance.now();show('play');audioStart();}
}
function end(){bestAchieved=recordRun(profile,current.id,currentDifficulty.id,mission.score,mission.state==='win');writeCampaign(storage,profile);
 show(mission.state);endDelay=0;}
function pulseFire(){if(mode!=='play')return;audioStart();if(detonate(mission)){hud();consume();}}
$('start').onclick=()=>mode==='paused'?pauseGame():launch();$('pause').onclick=pauseGame;$('special').onclick=pulseFire;
$('sound').onclick=()=>{muted=!muted;text('sound',muted?'Sound off':'Sound on');$('sound').setAttribute('aria-pressed',String(!muted));$('sound').setAttribute('aria-label',muted?'Enable sound':'Mute sound');if(!muted){audioStart();tone(620,820,.035,.09);}};
function chooseMission(id){if(MISSIONS.some(m=>String(m.id)===String(id)))profile.mission=String(id);}
function pickFromMenu(){current=selection();currentDifficulty=difficulty();mission=newFlight(current,currentDifficulty);plan();writeCampaign(storage,profile);}
if(missionSelect)missionSelect.onchange=()=>{chooseMission(missionSelect.value);pickFromMenu()};
if(difficultySelect)difficultySelect.onchange=()=>{if(DIFFICULTIES[difficultySelect.value])profile.difficulty=difficultySelect.value;pickFromMenu()};
if($('nextMission'))$('nextMission').onclick=()=>{chooseMission(current.id+1);writeCampaign(storage,profile);launch();};
if($('missionMenu'))$('missionMenu').onclick=()=>{pickFromMenu();show('home');missionSelect?.focus();};
const focusEl=$('focus');if(focusEl){
 focusEl.addEventListener('pointerdown',e=>{if(mode!=='play')return;e.preventDefault();handFocus=true;focusId=e.pointerId;focusEl.setPointerCapture?.(e.pointerId);focusEl.setAttribute('aria-pressed','true');});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])focusEl.addEventListener(event,e=>{if(focusId!==e.pointerId)return;handFocus=false;focusId=null;focusEl.setAttribute('aria-pressed','false');});
}
const moveKeys=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','Space']);
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat&&(mode==='play'||mode==='paused')){e.preventDefault();pauseGame()}return}
 if(mode!=='play'){
  if(!e.repeat&&e.code==='Space'&&!['BUTTON','SELECT','INPUT','TEXTAREA'].includes(e.target?.tagName)){e.preventDefault();if(mode==='paused')pauseGame();else launch();}
  return;
 }
 if((e.code==='KeyX'||e.code==='ShiftLeft'||e.code==='ShiftRight')&&!e.repeat){e.preventDefault();pulseFire();return;}
 if(moveKeys.has(e.code)){e.preventDefault();inputs.add(e.code);}
});
addEventListener('keyup',e=>{inputs.delete(e.code)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play'&&mission.state==='play')pauseGame();});
addEventListener('blur',()=>{if(mode==='play'&&mission.state==='play')pauseGame();else clearKeys()});
root.addEventListener('pointerdown',e=>{
 if(mode!=='play'||mission.state!=='play'||e.target.closest?.('button')||drag!==null)return;
 if(e.pointerType==='mouse'&&e.button!==0)return;
 e.preventDefault();let box=view.fieldRect?.()||stage.getBoundingClientRect();if(!box.width||!box.height)return;
 drag={id:e.pointerId,px:e.clientX,py:e.clientY,tx:mission.ship.x,ty:mission.ship.y,w:box.width,h:box.height};
 root.setPointerCapture?.(e.pointerId);root.classList.add('dragging');root.focus({preventScroll:true});audioStart();
});
root.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const dx=e.clientX-drag.px,dy=e.clientY-drag.py;
 drag.tx=clamp(drag.tx+dx*2.5/drag.w,-.935,.935);drag.ty=clamp(drag.ty+dy*1.23/drag.h,.095,.915);
 drag.px=e.clientX;drag.py=e.clientY;
});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(ev,e=>{if(drag?.id===e.pointerId){drag=null;root.classList.remove('dragging')}});
const down=(...keys)=>keys.some(k=>inputs.has(k))?1:0;
function command(){return {x:down('ArrowRight','KeyD')-down('ArrowLeft','KeyA'),y:down('ArrowDown','KeyS')-down('ArrowUp','KeyW'),focus:handFocus||!!down('Space'),target:drag?{x:drag.tx,y:drag.ty}:null};}
function consume(){
 for(const e of mission.events){sound(e.type,{...e,focus:mission.ship.focus});
  if(e.type==='hurt'){if(!document.hidden)haptics.hit();hitStop=.075;announce(mission.hull===1?'LAST AIRFRAME · FLY LOW':'SHIELD REBOOT',1);}
  if(e.type==='pickup'){
   const pickups={charge:'CAPACITOR CHARGED',shield:'SHIELD ONLINE',repair:'HULL REPAIRED',magnet:'SALVAGE MAGNET ONLINE',missile:'HOMING MISSILES ONLINE',overdrive:'OVERDRIVE ENGAGED'};
   if(e.kind==='power'&&e.upgrade)announce(e.rank===3?'TRIDENT ARRAY ONLINE':'SPREAD GUNS ONLINE',1.5);
   else if(pickups[e.kind])announce(pickups[e.kind],1.15);
  }
  if(e.type==='shieldBreak'){if(!document.hidden)haptics.hit(true);announce('SHIELD ABSORBED HIT',.8);}
  if(e.type==='ready')announce('PULSE REARMED',1.1);
  if(e.type==='boss')announce('WARNING · '+upper(current.bossTitle),2);
  if(e.type==='phase'&&e.value>1)announce(upper(current.bossTitle)+' · PHASE '+e.value,1.6);
  if(e.type==='wave')announce(upper(current.waves?.[e.value]??(e.value===1?'ASSAULT WINGS':'CRUISER SCREEN')),1.3);
  if(e.type==='pulse')announce(e.cleared?'PULSE · '+e.cleared+' SHOTS DISPERSED':'SHOCKWAVE DEPLOYED',.94);
  if(e.type==='win'){endDelay=1.15;announce(upper(current.bossTitle)+' DESTROYED',1.5);}
  if(e.type==='loss'){endDelay=.7;announce('AIRFRAME LOST',.85);}
 }mission.events.length=0;
}
function tick(now){
 requestAnimationFrame(tick);const delta=Math.min(.09,Math.max(0,(now-old)/1000));old=now;clock+=delta;
 if(mode==='paused')return;
 worldClock+=delta;
 if(mode==='play'&&mission.state==='play'){
  if(hitStop>0){hitStop=Math.max(0,hitStop-delta);}else{
   acc+=delta;
   const input=command();while(acc>=STEP&&mission.state==='play'){updateMission(mission,input);acc-=STEP;}
   consume();
   if(!muted&&audio?.state==='running'){
    beatClock+=delta*([1.9,2.14,2.35,2.6][Math.min(3,mission.wave)]??2.6);const b=Math.floor(beatClock);
    if(b!==beat){beat=b;pulse(audio,b,Math.min(3,mission.wave));}
   }
  }
  if(clock>noticeUntil&&$('say').textContent)text('say','');
  hudTimer-=delta;if(hudTimer<=0){hudTimer=.075;hud();}
 }else if(mode==='play'&&endDelay>0){
  mission.fx.forEach(f=>f.life=Math.max(0,f.life-delta));endDelay-=delta;if(endDelay<=0)end();
 }
 // Present a live attract scene without advancing the actual combat simulation.
 const send={...mission,theme:current.theme,missionTitle:current.title,bossTitle:current.bossTitle,state:mode==='play'&&mission.state!=='play'?mission.state:mode,time:worldClock};
 view.render(send);
}
show('home');requestAnimationFrame(tick);
