// The first user gesture owns audio unlock. Music streams; short FX decode once.
export const SOUND_KEY='prism-strike-sound-v1';
const FX={
 fire:['laserSmall_000',.13,.16],enemyFire:['laserRetro_001',.09,.36],kill:['explosionCrunch_002',.24,.10],
 hurt:['impactMetal_000',.42,.18],shieldBreak:['impactMetal_000',.32,.18],pulse:['forceField_001',.4,.15],
 boss:['lowFrequency_explosion_001',.40,1],phase:['forceField_001',.20,.35],
 pickup:['forceField_001',.19,.16],ready:['forceField_001',.16,.45],win:['forceField_001',.22,.4],
 loss:['lowFrequency_explosion_001',.30,.5],graze:['laserSmall_000',.043,.38]};
const track=(boss,id)=>boss?'boss':id%2===0?'alternate':'flight';
export function flightAudio({storage,host=globalThis,clock=()=>performance.now()/1000}){
 let enabled=storage.getItem(SOUND_KEY)!=='off',playing=false,phase=false,mission=1,ctx,deck,current='';
 const cache=new Map(),last=new Map(),voices=new Set();
 const media=(file)=>new URL('./audio/'+file,import.meta.url).href;
 function silence(){deck?.pause();for(const s of voices){try{s.stop()}catch{}}voices.clear();}
 function sync(restart=false){
  if(!enabled||!playing||!deck){if(deck)deck.pause();return;}
  const next=track(phase,mission);
  if(next!==current){deck.src=media(next+'.mp3');current=next;}
  else if(restart){try{deck.currentTime=0}catch{}}
  if(deck.paused||restart){try{deck.play()?.catch(()=>{});}catch{}}
 }
 function unlock(){
  if(!enabled)return;
  try{if(!deck&&host.Audio){deck=new host.Audio();deck.loop=true;deck.preload='none';deck.volume=.30;}}catch{}
  // Must call play/resume directly inside touch/click; never await file downloads first.
  sync();
  try{const C=host.AudioContext||host.webkitAudioContext;if(!C)return;
   if(!ctx){ctx=new C();for(const name of new Set(Object.values(FX).map(v=>v[0]))){
     if(!host.fetch)break;host.fetch(media(name+'.ogg')).then(r=>{if(!r.ok)throw Error('Audio unavailable');return r.arrayBuffer()})
     .then(buf=>ctx.decodeAudioData(buf)).then(buf=>cache.set(name,buf)).catch(()=>{});
   }}
   if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
  }catch{}
 }
 return {
  get enabled(){return enabled;},
  toggle(){enabled=!enabled;storage.setItem(SOUND_KEY,enabled?'on':'off');if(enabled)unlock();else silence();return enabled;},
  launch(id){mission=id;playing=true;phase=false;last.clear();if(deck)deck.pause();current='';unlock();},
  pause(){playing=false;silence();},
  resume(){playing=true;unlock();},
  retry(){if(playing&&enabled&&(!deck||deck.paused||ctx?.state==='suspended'||ctx?.state==='interrupted'))unlock();},
  event(type,info={}){
   if(type==='boss'){phase=true;sync();}
   if(!enabled||!playing||!ctx||ctx.state!=='running')return;
   const def=info.kind==='boss'&&type==='kill'?FX.boss:FX[type];if(!def)return;
   const [name,gain,gap]=def,now=clock(),buf=cache.get(name);
   if(!buf||now-(last.get(type)??-Infinity)<gap||voices.size>=12)return;
   last.set(type,now);let source,g;
   try{source=ctx.createBufferSource();g=ctx.createGain();source.buffer=buf;
    source.playbackRate.value=type==='graze'?1.55:type==='ready'?1.4:type==='pickup'?1.24:info.focus?1.12:1;
    g.gain.value=gain;source.connect(g);g.connect(ctx.destination);voices.add(source);
    source.onended=()=>{voices.delete(source);source.disconnect();g.disconnect();};source.start();
   }catch{voices.delete(source);source?.disconnect();g?.disconnect();}
  }
 };
}
