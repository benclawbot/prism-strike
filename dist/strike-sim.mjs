// Coordinates are camera-relative: x from -1 to +1, y from 0 (far edge) to 1.
// The simulation is deterministic given its seed and input sampled at 120 Hz.
import {MISSIONS, DIFFICULTIES} from "./strike-campaign.mjs";
export const STEP=1/120;
export const BOSS_TIME=53.2;
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const TWO=Math.PI*2, MX=.435;
const scoreTable={scout:100,wing:185,heavy:410,dart:150,sniper:260,minelayer:330,bulwark:515,gate:150,skimmer:185,relay:330,boss:4200};
const radius={scout:[.082,.031],wing:[.1,.038],heavy:[.155,.055],dart:[.075,.030],sniper:[.12,.042],minelayer:[.13,.05],bulwark:[.16,.056],gate:[.085,.033],skimmer:[.096,.032],relay:[.115,.043],boss:[.30,.073]};
export function createMission(seed=0x51e9c,{missionId=1,difficulty='normal'}={}){
 const mission=MISSIONS.find(m=>m.id===Number(missionId))||MISSIONS[0],rules=DIFFICULTIES[difficulty]||DIFFICULTIES.normal;
 const hull=rules.hull;
 return {state:'play',mission,missionId:mission.id,difficulty:rules.id,rules,maxHull:hull,seed:seed>>>0,uid:1,time:0,distance:0,progress:0,danger:0,bossHP:0,
  ship:{x:0,y:.80,roll:0,inv:0,power:1,focus:false,heat:0,shield:0,magnet:0,missiles:0,overdrive:0,missileIn:0},
  enemies:[],shots:[],pickups:[],fx:[],events:[],score:0,hull,charge:100,chain:0,chainTimer:0,grazes:0,
  kills:0,weaponXP:0,wave:0,scheduled:0,bossSpawned:false,bossPhase:0,fireIn:.05,
  pulseUntil:0,dmgFlash:0,lockedAim:0,claimedPower:0,launched:0,streakBest:0};
}
function rng(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
function events(s,type,extra={}){s.events.push({type,...extra});if(s.events.length>96)s.events.shift();}
function effect(s,kind,x,y,max=.30,extra={}){s.fx.push({id:s.uid++,kind,x,y,life:max,max,...extra});if(s.fx.length>170)s.fx.shift();}
function intersect(x,y,X,Y,rx,ry){return ((x-X)/rx)**2+((y-Y)/ry)**2<1}
function shot(s,x,y,vx,vy,kind,damage=1,style=''){
 if(s.shots.length>290)return;
 if(kind!=='player'){vx*=s.rules.shotSpeed;vy*=s.rules.shotSpeed;}
 s.shots.push({id:s.uid++,x,y,vx,vy,kind,damage,style,age:0,grazed:false});
}
function heading(x,y,tx,ty){return Math.atan2((tx-x)*MX,ty-y)}
function angled(s,x,y,angle,speed,kind='enemy',damage=1,style=''){shot(s,x,y,Math.sin(angle)*speed/MX,Math.cos(angle)*speed,kind,damage,style)}
function enemy(s,kind,x,y,form,dx=0,delay=0,modifier={}){const hp={scout:2,wing:4,heavy:15,dart:3,sniper:7,minelayer:10,bulwark:20,gate:3,skimmer:3,relay:8,boss:415}[kind]*s.rules.enemyHp*(kind==='boss'?s.mission.bossHpScale:1);
 const e={id:s.uid++,kind,x,y,baseX:x,baseY:y,form,dx,age:-delay,hp,maxHp:hp,angle:0,tell:0,
  gun:.95+rng(s)*.85,cadence:0,aim:0,hit:0,drop:'',phase:0,volley:0,series:0,subTimer:0,spin:rng(s)*TWO,...modifier};
 s.enemies.push(e);return e;
}
function spawn(s,form,side){
 const d=Math.sign(side)||1;
 if(form==='slidingGate'){
  // Two combs drift together: the central opening never narrows or closes.
  for(const i of [-2,-1,1,2])enemy(s,'gate',i*.30,-.09-Math.abs(i)*.035,form,d,0,{gun:1.8,drop:i===d?'power':''});
 }else if(form==='switchback'){
  for(let i=0;i<4;i++)enemy(s,'skimmer',d*(i%2?-.83:.83),-.09,form,d*(i%2?-1:1),i*.56,{gun:1.35,drop:i===2?'charge':''});
 }else if(form==='relayConvoy'){
  const lead=enemy(s,'relay',d*.46,-.12,form,d,0,{gun:1.6,drop:'shield'});
  for(const flank of [-1,1])enemy(s,'wing',d*.46+flank*.25,-.13,'relayWing',d,0,{leadId:lead.id,flank,gun:1.65});
 }else if(form==='carousel'){
  for(let i=0;i<4;i++)enemy(s,'skimmer',0,-.1,form,d,0,{orbit:i*Math.PI/2,gun:1.65+i*.15,drop:i===1?'overdrive':''});
 }else if(form==='divepack'){for(let i=0;i<5;i++)enemy(s,'dart',d*(.79-.17*i),-.09,form,d,i*.39,{gun:.82,drop:i===2?'overdrive':''});}
 else if(form==='sightline'){for(let i=0;i<2;i++)enemy(s,'sniper',(i?-d:d)*.70,-.1,form,d,i*.9,{gun:1.6,drop:i?'missile':'shield'});}
 else if(form==='minefield'){for(let i=0;i<2;i++)enemy(s,'minelayer',(i?-d:d)*.48,-.12,form,i?-d:d,i*.86,{gun:1.3,drop:i?'repair':'magnet'});}
 else if(form==='bastion'){enemy(s,'bulwark',d*.48,-.1,form,d,0,{gun:1.7,drop:'shield'});for(const i of [-1,1])enemy(s,'dart',clamp(d*.48+i*.28,-.88,.88),-.12,'divepack',i,.6,{gun:1,drop:i>0?'missile':''});}
 else if(form==='spear'){for(let i=-2;i<=2;i++){enemy(s,'scout',clamp(side+i*.26,-.86,.86),-.055-Math.abs(i)*.068,'spear',side?.15*Math.sign(side):.12,0,{gun:.8+Math.abs(i)*.12,drop:i===0?'power':''})}}
 else if(form==='hook'){for(let i=0;i<4;i++)enemy(s,'wing',side*(.68-i*.1),-.13,'hook',side,i*.34,{gun:1.6+i*.06,drop:i===2?'power':''})}
 else if(form==='braid'){for(let i=0;i<3;i++)for(const d of [1,-1])enemy(s,'scout',d*side*(.73-i*.082),-.10,'braid',d*side,i*.43,{gun:1.2+i*.28,drop:i===1&&d===1?'charge':''})}
 else if(form==='anchor'){enemy(s,'heavy',side,-.1,'anchor',side,0,{gun:1.7,drop:'power'});for(const d of [-1,1])enemy(s,'scout',clamp(side+d*.30,-.85,.85),-.21,'spear',d*.17,0,{gun:1.3});}
 else if(form==='siege'){for(const d of [1,-1])enemy(s,'heavy',d*.58,-.14,'anchor',d*.38,d===side?0:.7,{gun:1.8,drop:d===side?'power':'charge'});}
}
function enterBoss(s){
 s.bossSpawned=true;s.bossPhase=1;s.wave=3;
 for(const e of s.enemies)e.flee=true;
 s.shots=s.shots.filter(b=>b.kind==='player');
 s.charge=Math.min(100,s.charge+25);
 enemy(s,'boss',0,-.15,'boss',0,0,{gun:2.4,bossStyle:s.mission.bossStyle});
 events(s,'boss',{text:'CONTACT · '+s.mission.bossTitle});events(s,'phase',{value:1});
}
function pickup(s,x,y,kind){s.pickups.push({id:s.uid++,x,y,kind,age:0,spin:rng(s)*TWO,vx:(rng(s)-.5)*.075});}
function addCharge(s,v){const old=s.charge;s.charge=clamp(s.charge+v,0,100);if(old<100&&s.charge===100)events(s,'ready');}
function kill(s,e,byPulse){
 e.dead=true;s.kills++;s.chain=clamp(s.chain+1,1,32);s.chainTimer=3.2;s.streakBest=Math.max(s.streakBest,s.chain);
 const mult=1+Math.min(5,Math.floor(s.chain/4));const pts=Math.round(scoreTable[e.kind]*mult*s.rules.scoreScale);
 s.score+=pts;addCharge(s,byPulse?0:e.kind==='heavy'?9:3);
 effect(s,'explosion',e.x,e.y,e.kind==='boss'?1.65:e.kind==='heavy'?.72:.42,{size:e.kind==='boss'?2.2:e.kind==='heavy'?1.1:.58,kindOf:e.kind});
 events(s,'kill',{kind:e.kind,points:pts});
 if(e.kind==='boss'){s.state='win';s.progress=1;s.bossHP=0;s.score+=s.hull*400+s.grazes*15;events(s,'win');}
 else if(e.drop)pickup(s,e.x,e.y,e.drop);
 else if(s.kills%9===0)pickup(s,e.x,e.y,'charge');
}
function hurt(s,e,d,byPulse=false){
 if(e.dead||e.flee||e.y<-.085)return;
 e.hp-=d;e.hit=.115;
 if(e.hp<=0){kill(s,e,byPulse);return}if(e.kind==='boss')s.bossHP=e.hp/e.maxHp;
}
export function detonate(s){
 if(s.state!=='play'||s.charge<99.999)return false;
 s.charge=0;s.pulseUntil=.83;s.ship.inv=Math.max(s.ship.inv,.72);s.launched++;
 const count=s.shots.reduce((n,b)=>n+(b.kind!=='player'),0);
 for(const b of s.shots)if(b.kind!=='player')effect(s,'hit',b.x,b.y,.26,{size:.32});
 s.shots=s.shots.filter(b=>b.kind==='player');s.score+=count*12;
 effect(s,'special',s.ship.x,s.ship.y,.83,{size:1});
 for(const e of s.enemies)if(e.age>=0&&e.y>=-.015&&e.y<=1.04)hurt(s,e,e.kind==='boss'?14:12,true);
 events(s,'pulse',{cleared:count});return true;
}
function hitShip(s){
 if(s.ship.inv>0||s.state!=='play')return;
 if(s.ship.shield){s.ship.shield--;s.ship.inv=1.4;effect(s,'special',s.ship.x,s.ship.y,.42,{size:.5});events(s,'shieldBreak');return;}
 s.hull--;s.ship.inv=1.9;s.chain=0;s.chainTimer=0;s.dmgFlash=.37;addCharge(s,14);
 effect(s,'explosion',s.ship.x,s.ship.y,.54,{size:.70,ship:true});events(s,'hurt');
 for(const b of s.shots)if(b.kind!=='player'&&intersect(s.ship.x,s.ship.y,b.x,b.y,.31,.14))b.dead=true;
 if(s.hull<=0){s.state='loss';events(s,'loss');}
}
function fire(s){
 const p=s.ship,x=p.x,y=p.y-.043,rank=p.power;
 if(p.focus){
  const shots=rank===1?[0]:[-.024,.024];for(const a of shots)shot(s,x+a,y,0,-1.51,'player',rank===1?2:rank===2?1.6:2.15,'lance');
  s.fireIn=.135;
 }else{
  for(const a of [-1,1])shot(s,x+a*.032,y,a*.024,-1.13,'player',1,'pulse');
  if(rank>1){for(const d of [-1,1])shot(s,x+d*.055,y+.012,d*(rank===2?.19:.32),-1.03,'player',.7,'wing');}
  if(rank>=3)shot(s,x,y-.016,0,-1.32,'player',1.25,'lance');
  s.fireIn=.172;
 }if(p.overdrive>0)s.fireIn*=.63;
 if(p.missiles&&p.missileIn<=0){for(let i=0;i<p.missiles;i++)shot(s,x+(i?.06:-.06),y,i?.32:-.32,-.75,'player',3,'missile');p.missileIn=.85;}
 p.heat=.09;events(s,'fire');
}
function regularFire(s,e){
 const x=e.x,y=e.y+.024;const a=e.aim;
 if(e.kind==='gate')shot(s,x,y,0,.34,'enemy',1,'amber');
 else if(e.kind==='skimmer'){for(const dir of [-1,1])angled(s,x,y,dir*.37,.33,'enemy');}
 else if(e.kind==='relay'){events(s,'relayBeat');}
 else if(e.form==='relayWing'){if(e.linked)angled(s,x,y,a,.34,'enemy');angled(s,x,y,e.flank*.28,.29,'enemy');}
 else if(e.kind==='sniper')angled(s,x,y,a,.67,'heavy',1,'scope');
 else if(e.kind==='minelayer')shot(s,x,y,0,.094,'heavy',1,'mine');
 else if(e.kind==='bulwark'){for(let i=-2;i<=2;i++)angled(s,x,y,.32*Math.sin(e.cadence)+i*.28,.29,'heavy',1,'amber');}
 else if(e.kind==='dart'){angled(s,x,y,a,.40);}
 else if(e.kind==='heavy'){
  const fan=e.cadence%2===0?[-.45,-.22,0,.22,.45]:[-.33,-.11,.11,.33];
  for(const q of fan)angled(s,x,y,clamp(a,-.60,.60)+q,.31,'heavy',1,'amber');
 }else if(e.kind==='wing'){
  angled(s,x,y,a-.09,.34);angled(s,x,y,a+.09,.34);
 }else{angled(s,x,y,a,.29);}
 e.cadence++;events(s,'enemyFire',{kind:e.kind});
}
function bossPrimary(s,e){
 e.volley++;const phase=e.phase,alt=e.volley%2===0?1:-1;
 const style=e.bossStyle;
 if(style==='fan'){for(let i=-4;i<=4;i++)if(i!==alt)angled(s,e.x,e.y+.045,i*.22+alt*.06,.28+.025*phase,'heavy',1,'amber');}
 else if(style==='spiral'){for(let i=0;i<7+phase;i++)angled(s,e.x,e.y+.04,i*TWO/(7+phase)+e.volley*.36,.31,'heavy',1,'amber');}
 else if(style==='pincer'){for(const d of [-1,1])for(let i=0;i<phase+2;i++)angled(s,e.x+d*.21,e.y+.03,-d*(.14+i*.21),.32);}
 else if(style==='sniper'){for(const d of [-1,1])angled(s,e.x+d*.16,e.y+.03,e.aim,.47+.03*phase,'heavy',1,'scope');e.series=phase;e.startAim=e.aim;e.attackDir=alt;e.subTimer=.28;}
 else if(style==='mines'){for(const d of [-1,1])shot(s,e.x+d*.14,e.y+.04,d*.12,.10,'heavy',1,'mine');if(phase>1)angled(s,e.x,e.y,e.aim,.34);}
 else if(style==='storm'){for(let i=-3;i<=3;i++)angled(s,e.x,e.y+.04,e.aim+i*.29+alt*.12,.28+.02*phase,'heavy',1,'amber');if(e.volley%2===0)shot(s,e.x,e.y+.04,alt*.15,.11,'heavy',1,'mine');}
 else if(phase===1){
  // A clean gap in each fan teaches the first attack before aim is introduced.
  const a=clamp(e.aim,-.35,.35)+alt*.07;
  for(const q of [-.89,-.64,-.39,-.14,.14,.39,.64,.89])angled(s,e.x,e.y+.045,a+q,.30,'heavy',1,'amber');
  if(e.volley%2===0)for(const d of [-1,1])angled(s,e.x+d*.18,e.y+.015,e.aim,.34,'enemy');
 }else if(phase===2){
  // Alternating coils leave advancing gaps; aimed follow-ups reward movement.
  for(let i=0;i<11;i++)angled(s,e.x,e.y+.02,(i-5)*.24+alt*.16,.32,'heavy',1,'amber');
  e.series=2;e.subTimer=.29;e.startAim=e.aim;e.attackDir=alt;
 }else{
  // Three-step tracing arc. The sightline locks before the first burst.
  for(const d of [-1,1])for(const q of [-.51,0,.51])angled(s,e.x+d*.18,e.y+.02,e.aim+q,.35,'heavy',1,'amber');
  e.series=3;e.subTimer=.18;e.startAim=e.aim-.4*alt;e.attackDir=alt;
 }
 events(s,'enemyFire',{kind:'boss'});
}
function stepEnemy(s,e,dt){
 e.age+=dt;e.hit=Math.max(0,e.hit-dt);
 if(e.age<0)return;const t=e.age;
 if(e.flee){e.y-=dt*.34;e.x+=Math.sign(e.x||1)*dt*.37;e.angle=Math.sign(e.x)*.35;if(e.y<-.20||Math.abs(e.x)>1.3)e.dead=true;return;}
 const old=e.x;
 if(e.form==='slidingGate'){e.x=e.baseX+e.dx*.24*Math.sin(t*1.05);e.y=e.baseY+.108*t;}
 if(e.form==='switchback'){e.x=e.dx*(.82-.73*(1-Math.cos(Math.min(t,3.4)*1.30)));e.y=e.baseY+.13*t+Math.max(0,t-3.4)*.21;}
 if(e.form==='carousel'){const r=.32*Math.min(1,t*.9),a=e.orbit+e.dx*t*1.23;e.x=e.dx*.18+r*Math.cos(a);e.y=-.16+t*.119+r*.36*Math.sin(a);}
 if(e.form==='relayConvoy'||e.form==='relayWing'){
  const leader=e.form==='relayWing'&&s.enemies.find(u=>u.id===e.leadId&&!u.dead&&!u.flee);
  e.linked=!!leader;
  if(e.form==='relayConvoy'||leader){e.x=e.baseX+e.dx*.24*Math.sin(t*.85);e.y=e.baseY+.087*t;}
  else{e.x+=e.flank*.21*dt;e.y+=.22*dt;}
 }
 if(e.form==='divepack'){e.x=e.baseX-e.dx*.46*Math.sin(t*1.46);e.y=e.baseY+.12*t+.07*Math.max(0,t-1.4)**2;}
 if(e.form==='sightline'){e.x=e.baseX+.09*Math.sin(t*.9);e.y=e.baseY+Math.min(t,2)*.15+Math.max(0,t-6.4)*.24;}
 if(e.form==='minefield'){e.x=e.dx*.63*Math.cos(t*.83);e.y=e.baseY+.114*t;}
 if(e.form==='bastion'){e.x=e.baseX*Math.cos(t*.61);e.y=e.baseY+Math.min(t,2)*.18+Math.max(0,t-6)*.16;}
 if(e.form==='spear'){e.x=e.baseX+e.dx*Math.sin(t*1.45);e.y=e.baseY+t*.136;}
 if(e.form==='hook'){e.x=e.baseX-e.dx*(.44*Math.sin(t*.98)+.078*t);e.y=e.baseY+t*.13+.05*Math.sin(t*1.6);}
 if(e.form==='braid'){e.x=e.dx*(.61*Math.cos(t*1.1)+.07*Math.sin(t*2));e.y=e.baseY+t*.15;}
 if(e.form==='anchor'){e.x=e.baseX+.15*Math.sin(t*1.20+e.spin);e.y=t<2?e.baseY+t*.19:.24+.045*Math.sin((t-2)*1.2)+Math.max(0,t-5.7)*.18;}
 if(e.form==='boss'){
  e.y=t<2.05?-.15+t*.155:.165+.028*Math.sin((t-2)*1.18);e.x=.52*Math.sin(t*.82)*clamp(t/2,0,1);s.bossHP=Math.max(0,e.hp/e.maxHp);
  const phase=e.hp>e.maxHp*.67?1:e.hp>e.maxHp*.32?2:3;
  if(phase!==e.phase){const oldPhase=e.phase;e.phase=phase;s.bossPhase=phase;
   if(oldPhase){e.gun=Math.max(e.gun,.95);e.series=0;events(s,'phase',{value:phase});effect(s,'special',e.x,e.y,.50,{size:.43,enemy:true});}
  }
  if(e.series){e.subTimer-=dt;if(e.subTimer<=0){const a=e.startAim+e.attackDir*(e.phase===2?(2-e.series)*.18:(3-e.series)*.30);
    for(const d of [-1,1])angled(s,e.x+d*.13,e.y+.04,a,e.phase===2?.37:.40,'enemy');e.series--;e.subTimer=.20;}}
 }
 e.angle=clamp((e.x-old)/dt*.45,-.46,.46);
 if(e.y>1.12||Math.abs(e.x)>1.35){e.dead=true;return;}
 if(e.age>0&&e.y>=-.004){
  const interval=e.kind==='boss'?([0,1.62,1.56,1.48][e.phase]):e.kind==='sniper'?2.25:e.kind==='minelayer'?2.55:e.kind==='bulwark'?2.05:e.kind==='heavy'?1.9:e.kind==='wing'?2.6:3.7;
  e.gun-=dt;const lead=e.kind==='sniper'?.83:e.kind==='boss'?.65:e.kind==='heavy'?.52:.39;
  if(e.gun>0&&e.gun<=lead&&e.tell===0){e.aimX=s.ship.x;e.aimY=s.ship.y;e.aim=heading(e.x,e.y,e.aimX,e.aimY);}
  e.tell=clamp(1-e.gun/lead,0,1);
  if(e.gun<=0){
   if(e.kind==='boss')bossPrimary(s,e);
   else if(e.y<s.ship.y-.10&&Math.abs(e.x)<1.04)regularFire(s,e);
   e.gun=interval/s.rules.attackRate;e.tell=0;
  }
 }
 if(e.y>0&&e.y<.98){
  const [rx,ry]=radius[e.kind];if(intersect(s.ship.x,s.ship.y,e.x,e.y,rx*.73,ry*.77))hitShip(s);
 }
}
function stepPickups(s,dt){
 for(const p of s.pickups){
  p.age+=dt;p.x+=p.vx*dt;p.y+=dt*.175;const mag=intersect(s.ship.x,s.ship.y,p.x,p.y,s.ship.magnet>0?.97:.47,s.ship.magnet>0?.63:.22);
  if(mag){const t=1-Math.exp(-dt*(s.ship.focus?6.5:4.4));p.x+=(s.ship.x-p.x)*t;p.y+=(s.ship.y-p.y)*t;}
  if(intersect(s.ship.x,s.ship.y,p.x,p.y,.112,.055)){
   p.dead=true;
   if(p.kind==='power'){s.weaponXP++;const was=s.ship.power;s.ship.power=s.weaponXP>=3?3:2;addCharge(s,was===3?23:13);s.claimedPower++;events(s,'pickup',{kind:'power',rank:s.ship.power,upgrade:was!==s.ship.power});}
   else{if(p.kind==='shield')s.ship.shield=Math.min(2,s.ship.shield+1);
    else if(p.kind==='repair'){if(s.hull<s.maxHull)s.hull++;else addCharge(s,30);}
    else if(p.kind==='magnet')s.ship.magnet=Math.min(36,s.ship.magnet+18);
    else if(p.kind==='missile')s.ship.missiles=Math.min(2,s.ship.missiles+1);
    else if(p.kind==='overdrive')s.ship.overdrive=Math.min(20,s.ship.overdrive+10);
    else addCharge(s,32);events(s,'pickup',{kind:p.kind});}
   s.score+=175;effect(s,'hit',p.x,p.y,.32,{size:.7,pickup:true});
  }else if(p.y>1.09||Math.abs(p.x)>1.25)p.dead=true;
 }
 s.pickups=s.pickups.filter(p=>!p.dead);
}
function stepShots(s,dt){
 for(const b of s.shots){
  if(b.dead)continue;b.age+=dt;
  if(b.style==='mine'&&b.age>=1.9){b.dead=true;for(let i=0;i<6;i++)angled(s,b.x,b.y,i*TWO/6,.235,'enemy',1,'shard');effect(s,'hit',b.x,b.y,.24,{size:.52});continue;}
  if(b.style==='missile'){let target=null,best=Infinity;for(const e of s.enemies){if(e.dead||e.flee||e.age<0||e.y>b.y||e.y<0)continue;const ds=((e.x-b.x)*MX)**2+(e.y-b.y)**2;if(ds<best){best=ds;target=e;}}if(target){const a=heading(b.x,b.y,target.x,target.y),k=1-Math.exp(-dt*7);b.vx+=(Math.sin(a)*.97/MX-b.vx)*k;b.vy+=(Math.cos(a)*.97-b.vy)*k;}}
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(b.y<-.18||b.y>1.14||Math.abs(b.x)>1.22){b.dead=true;continue;}
  if(b.kind==='player'){
   for(const e of s.enemies){if(e.dead||e.flee||e.age<0||e.y<-.02)continue;
    const [rx,ry]=radius[e.kind];if(intersect(b.x,b.y,e.x,e.y,rx,ry)){hurt(s,e,b.damage);b.dead=true;effect(s,'hit',b.x,b.y,.14,{size:b.style==='lance'?.35:.24});break;}
   }
  }else{
   const p=s.ship;
   if(intersect(b.x,b.y,p.x,p.y,b.kind==='heavy'?.046:.038,b.kind==='heavy'?.022:.018)){if(p.inv<=0){b.dead=true;hitShip(s);}}
   else if(!b.grazed&&p.inv<=0&&intersect(b.x,b.y,p.x,p.y,.114,.053)){
    b.grazed=true;s.grazes++;s.score+=35;addCharge(s,6);s.chainTimer=Math.max(s.chainTimer,.6);
    effect(s,'trail',p.x,p.y,.25,{size:.45,graze:true});events(s,'graze');
   }
  }
 }
 s.shots=s.shots.filter(b=>!b.dead);
}
export function updateMission(s,input={},dt=STEP){
 if(s.state!=='play')return;s.time+=dt;s.distance+=dt;s.dmgFlash=Math.max(0,s.dmgFlash-dt);
 const p=s.ship;p.overdrive=Math.max(0,p.overdrive-dt);p.magnet=Math.max(0,p.magnet-dt);p.missileIn-=dt;p.focus=!!input.focus;p.inv=Math.max(0,p.inv-dt);p.heat=Math.max(0,p.heat-dt);
 s.pulseUntil=Math.max(0,s.pulseUntil-dt);s.chainTimer=Math.max(0,s.chainTimer-dt);if(!s.chainTimer)s.chain=0;
 const oldX=p.x;
 let ix=clamp(input.x||0,-1,1),iy=clamp(input.y||0,-1,1),n=Math.max(1,Math.hypot(ix,iy));ix/=n;iy/=n;
 const f=p.focus?.61:1;let dx=ix*1.92*f*dt,dy=iy*.9*f*dt;
 if(input.target&&ix===0&&iy===0){
  dx=input.target.x-p.x;dy=input.target.y-p.y;const mag=Math.hypot(dx*MX,dy),lim=(p.focus?.85:1.32)*dt;
  if(mag>lim){dx*=lim/mag;dy*=lim/mag;}
 }
 p.x=clamp(p.x+dx,-.935,.935);p.y=clamp(p.y+dy,.095,.915);
 p.roll+= (clamp((p.x-oldX)/dt*.33,-.55,.55)-p.roll)*(1-Math.exp(-dt*11));
 if(input.pulse)detonate(s);
 if(s.state!=='play')return;
 const formations=s.mission.formations,bossTime=s.mission.bossTime;
 while(s.scheduled<formations.length&&formations[s.scheduled][0]<=s.time){const [,type,side]=formations[s.scheduled++];spawn(s,type,side);}
 const nextWave=s.time<bossTime*.31?0:s.time<bossTime*.64?1:s.time<bossTime?2:3;
 if(nextWave!==s.wave&&nextWave!==3){s.wave=nextWave;events(s,'wave',{value:nextWave});}
 if(s.time>=bossTime&&!s.bossSpawned)enterBoss(s);
 s.fireIn-=dt;if(s.fireIn<=0)fire(s);
 for(const e of s.enemies){if(!e.dead)stepEnemy(s,e,dt);}
 stepShots(s,dt);stepPickups(s,dt);s.enemies=s.enemies.filter(e=>!e.dead);
 for(const fx of s.fx)fx.life-=dt;s.fx=s.fx.filter(fx=>fx.life>0);
 s.danger=clamp(s.shots.filter(b=>b.kind!=='player'&&b.y>.35).length/18+s.dmgFlash*.4,0,1);
 s.progress=s.state==='win'?1:s.bossSpawned?.73+.27*(1-s.bossHP):.73*s.time/bossTime;
}
