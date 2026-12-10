import * as T from './vendor/three.module.min.js';
const TAU=Math.PI*2;
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),mod=(n,d)=>((n%d)+d)%d;
const hash=(n)=>{const t=Math.sin(n*127.1+311.7)*43758.5453;return t-Math.floor(t)};
const file=n=>new URL('./strike-'+n,import.meta.url).href;
const craftWidth={player:.104,scout:.097,wing:.115,heavy:.166,boss:.34};
const defaultAR={player:.845,scout:.64,wing:.92,heavy:.97,boss:.675};
const pos=(c,x,y)=>{c.beginPath();c.moveTo(x,y)};
const end=(c,color,size)=>{c.strokeStyle=color;c.lineWidth=size;c.stroke()};
function circle(c,x,y,r,col){if(r<=0)return;c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill();}
function ring(c,x,y,r,col,w=1){if(r<=0)return;c.beginPath();c.arc(x,y,r,0,TAU);end(c,col,w);}
function glow(c,x,y,r,col,alpha=1){if(r<=0||alpha<=0)return;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');c.save();c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();}
function poly(c,pts,col){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=col;c.fill();}
function ellipse(c,x,y,rx,ry,a,col){if(rx<=0||ry<=0)return;c.beginPath();c.ellipse(x,y,rx,ry,a,0,TAU);c.fillStyle=col;c.fill();}
function path(c,arr,col,width){c.beginPath();arr.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));end(c,col,width);}
const seaVert=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.999,1.);}`;
const seaFrag=`
precision highp float;varying vec2 vUv;
uniform sampler2D chart;uniform sampler2D vapor;uniform vec2 size;uniform float clockT;uniform float offset;uniform float tile;uniform float pan;uniform float danger;
float wave(vec2 p,float t){
 return sin(p.x*1.37+p.y*2.28+t*1.18+.53*sin(p.x*.73-t*.62))*.53+
        sin(p.y*4.36+p.x*1.64-t*.94+.68*sin(p.y*1.11+t*.4))*.29+
        sin(p.y*6.23-p.x*2.18+t*1.81)*.18;
}
void main(){
 vec2 pix=vec2(vUv.x,1.-vUv.y)*size;vec2 uv=vec2((pix.x-size.x*.5+pan)/tile+.5,(pix.y-offset)/(tile*1.384615));
 vec2 puv=vec2(uv.x,1.-uv.y);vec3 original=texture2D(chart,puv).rgb;
 float water=smoothstep(.008,.095,original.b-original.r)*smoothstep(.04,.38,original.b);
 vec2 wind=uv*90.;float face=wave(wind,clockT);float crest=pow(max(0.,face),6.);
 vec2 bend=vec2(wave(wind+.31,clockT),face)*.00065*water;
 vec3 col=texture2D(chart,puv+bend).rgb+water*crest*vec3(.066,.13,.145);
 vec2 cloudUV=vec2(uv.x*.81-.14+clockT*.0017,1.-pix.y/(tile*1.60)+offset/(tile*.93)+clockT*.0013);
 vec4 clouds=texture2D(vapor,cloudUV);float shadows=texture2D(vapor,cloudUV+vec2(.021,-.031)).a;
 col*=1.-shadows*.22;
 col=mix(col,clouds.rgb,clouds.a*.34);
 float fringe=smoothstep(.32,.8,abs(vUv.x-.5));col*=1.-fringe*.10;
 float heat=danger*.035;col+=vec3(heat,heat*.2,0.);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`;
function svgPrep(){
 const imgs={},promises=[];for(const [id,ext] of Object.entries({archipelago:'webp',clouds:'webp',player:'png',scout:'png',wing:'png',heavy:'png',boss:'png'})){
  const im=new Image();const pr=new Promise(resolve=>{im.onload=()=>{imgs[id]=im;resolve(true)};im.onerror=()=>resolve(false)});im.src=file(id+'.'+ext);promises.push(pr);
 }return {imgs,ready:Promise.all(promises)};
}
function webgl(root,art){
 const el=document.createElement('canvas'),context=el.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});if(!context)return null;
 const renderer=new T.WebGLRenderer({canvas:el,context,alpha:false,antialias:false});renderer.outputColorSpace=T.SRGBColorSpace;
 el.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';el.setAttribute('aria-hidden','true');root.append(el);
 const cam=new T.OrthographicCamera(-1,1,1,-1,.1,100);cam.position.z=10;
 const scene=new T.Scene(),bg=new T.Scene(),tex={},mats={},pool={},taken={};
 const uniforms={chart:{value:null},vapor:{value:null},size:{value:new T.Vector2()},clockT:{value:0},offset:{value:0},tile:{value:1},pan:{value:0},danger:{value:0}};
 const sea=new T.ShaderMaterial({uniforms,vertexShader:seaVert,fragmentShader:seaFrag,depthTest:false,depthWrite:false});const quad=new T.Mesh(new T.PlaneGeometry(2,2),sea);quad.frustumCulled=false;bg.add(quad);
 let ok=false,alive=true,width=0,height=0;
 function load(){for(const [k,img] of Object.entries(art.imgs)){const t=tex[k]=new T.Texture(img);t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;
 if(k==='archipelago'||k==='clouds'){t.wrapS=t.wrapT=T.RepeatWrapping;}else{t.minFilter=T.LinearMipmapLinearFilter;pool[k]=[];taken[k]=0;}}
 uniforms.chart.value=tex.archipelago;uniforms.vapor.value=tex.clouds;ok=!!tex.archipelago&&!!tex.clouds&&!!tex.player;}
 art.ready.then(load);el.addEventListener('webglcontextlost',e=>{e.preventDefault();alive=false;el.style.display='none';});
 return {
  frame(W,H,dpr,t,scroll,tile,pan,danger){
   if(!alive||!ok)return false;if(width!==W||height!==H){width=W;height=H;renderer.setPixelRatio(Math.min(1.5,dpr));renderer.setSize(W,H,false);cam.left=-W/2;cam.right=W/2;cam.top=H/2;cam.bottom=-H/2;cam.updateProjectionMatrix()}
   uniforms.size.value.set(W,H);uniforms.clockT.value=t;uniforms.offset.value=scroll;uniforms.tile.value=tile;uniforms.pan.value=pan;uniforms.danger.value=danger;
   for(const k of Object.keys(taken))taken[k]=0;
   renderer.autoClear=true;renderer.render(bg,cam);renderer.autoClear=false;renderer.clearDepth();return true;
  },
  sprite(k,x,y,w,h,angle,alpha,hit){
   if(!pool[k])return;const i=taken[k]++;let a=pool[k][i];if(!a){const m=new T.SpriteMaterial({map:tex[k],transparent:true,depthTest:false,depthWrite:false});a=new T.Sprite(m);pool[k].push(a);scene.add(a);}
   a.visible=true;a.material.rotation=-angle;a.material.opacity=alpha;
   // A short additive hit tint makes a direct cannon strike readable without swapping models.
   a.material.color.setRGB(1+hit*.8,1+hit*.4,1+hit*.25);a.position.set(x-width/2,height/2-y,0);a.scale.set(w,h,1);a.renderOrder=k==='player'?2:k==='boss'?0:1;
  },
  done(){for(const k of Object.keys(pool))for(let i=taken[k];i<pool[k].length;i++)pool[k][i].visible=false;renderer.render(scene,cam)},
  destroy(){alive=false;renderer.dispose();el.remove();}
 };
}
export function createView(container){
 const A=svgPrep();let gpu;try{gpu=webgl(container,A)}catch(e){console.warn('Using compatibility renderer:',e);gpu=null}
 const cv=document.createElement('canvas');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';cv.setAttribute('aria-hidden','true');container.append(cv);
 const c=cv.getContext('2d');let W=0,H=0,fw=1,left=0,dpr=1,usedGPU=false,pan=0;
 function size(){W=container.clientWidth||innerWidth;H=container.clientHeight||innerHeight;fw=Math.min(W,H*1.08);left=(W-fw)*.5;dpr=Math.min(devicePixelRatio||1,1.6);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);}
 size();addEventListener('resize',size);if(typeof ResizeObserver!=='undefined')new ResizeObserver(size).observe(container);
 const fieldRect=()=>{const b=container.getBoundingClientRect();return {left:b.left+left,top:b.top,width:fw,height:H}};
 const X=v=>W*.5+v*fw*.5,Y=v=>v*H;
 function tiled(img,tileW,tileH,startX,startY,alpha=1){
  if(!img)return;c.save();c.globalAlpha=alpha;
  let xx=mod(startX,tileW)-tileW,yy=mod(startY,tileH)-tileH;
  for(let j=yy;j<H;j+=tileH)for(let i=xx;i<W;i+=tileW)c.drawImage(img,Math.floor(i),Math.floor(j),Math.ceil(tileW+1),Math.ceil(tileH+1));c.restore();
 }
 function water(time,scroll,tile){
  if(A.imgs.archipelago)tiled(A.imgs.archipelago,tile,tile*1.384615,W/2-tile/2-pan,scroll);
  else{const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#325973');g.addColorStop(.6,'#174c64');g.addColorStop(1,'#0a283f');c.fillStyle=g;c.fillRect(0,0,W,H)}
  // A restrained, moving layer of wind ripples sells altitude without obscuring bullets.
  c.lineCap='round';for(let i=0;i<65;i++){const u=hash(i+672),v=hash(i+315);const xx=mod(u*W+Math.sin(i+time*.16)*4-pan,W),yy=mod(v*H+scroll*.84,H);
    const a=.08+.09*Math.max(0,Math.sin(time*1.7+i));path(c,[[xx-4,yy+1],[xx+5,yy],[xx+13,yy-1]],'rgba(163,225,228,'+a+')',.8);}
  const ct=tile*1.26;tiled(A.imgs.clouds,ct,ct*1.384615,W*.3-ct*.5-pan*.82-time*1.1,scroll*1.48,.30);
 }
 function outline(k,x,y,w,h,angle){c.save();c.translate(x,y);c.rotate(angle+(k==='player'?0:Math.PI));poly(c,[[0,-h*.5],[w*.11,-h*.1],[w*.49,h*.19],[w*.46,h*.35],[w*.16,h*.24],[0,h*.47],[-w*.16,h*.24],[-w*.46,h*.35],[-w*.49,h*.19],[-w*.11,-h*.1]],k==='player'?'#d2e4df':'#c98b82');c.restore()}
 function actor(k,x,y,w,h,a,alpha=1,hit=0){
  const img=A.imgs[k];if(usedGPU&&img){gpu.sprite(k,x,y,w,h,a,alpha,hit);return}
  c.save();c.translate(x,y);c.rotate(a);c.globalAlpha=alpha;
  if(img){
   c.shadowColor='rgba(4,17,33,.55)';c.shadowBlur=Math.min(10,w*.05);c.shadowOffsetX=w*.055;c.shadowOffsetY=w*.095;
   if(hit>.2)c.filter='brightness('+Math.min(1.9,1+hit*.8)+')';c.drawImage(img,-w/2,-h/2,w,h);
  }else{c.restore();outline(k,x,y,w,h,a);return}c.restore();
 }
 function exhaust(x,y,w,t,enemy=false,power=1){
  const dir=enemy?-1:1, h=w*(enemy?.19:.34)*(1+.11*Math.sin(t*32+x)),cols=enemy?['#ffd6a0','#ec8258','#e46042']:['#e3fff9','#68e7f9','#4296ef'];
  for(const d of [-1,1]){const xx=x+d*w*(enemy?.18:.124),yy=y;
   const g=c.createLinearGradient(xx,yy,xx,yy+dir*h);g.addColorStop(0,cols[0]);g.addColorStop(.19,cols[1]+'e8');g.addColorStop(.46,cols[2]+'90');g.addColorStop(1,cols[2]+'00');
   poly(c,[[xx-w*.032,yy],[xx+w*.032,yy],[xx+w*.018,yy+dir*h*.57],[xx,yy+dir*h],[xx-w*.014,yy+dir*h*.60]],g);glow(c,xx,yy,w*.09,cols[1],.58);
  }
 }
 function fireball(x,y,rr,q,id,major){if(rr<1)return;
  const inner=(1-q);c.save();c.globalCompositeOperation='screen';
  glow(c,x,y,rr*(.8+q*1.4),major?'#7beefa':'#ff9a58',.50*inner);
  for(let j=0;j<10;j++){const ang=hash(id*3+j*5)*TAU,range=(.42+hash(j+19*id))*(.22+q)*rr,xx=x+Math.cos(ang)*range,yy=y+Math.sin(ang)*range;
   const r=rr*(.24+hash(j+7)*.31)*(1-q*.82);const g=c.createRadialGradient(xx,yy,0,xx,yy,Math.max(1,r));g.addColorStop(0,major?'#d8ffed':'#fff2a4');g.addColorStop(.38,major?'#78e5eb':'#ffc363');g.addColorStop(.8,major?'#46aabc88':'#dc5d4588');g.addColorStop(1,'transparent');circle(c,xx,yy,Math.max(1,r),g);}
  c.restore();for(let j=0;j<12;j++){const ang=hash(id+j*27)*TAU,range=rr*(.32+hash(id*.7+j))*(.45+q*2.7),xx=x+Math.cos(ang)*range,yy=y+Math.sin(ang)*range;
   path(c,[[xx,yy],[xx+Math.cos(ang)*rr*.19*inner,yy+Math.sin(ang)*rr*.19*inner]],'rgba(255,229,168,'+(inner*.85)+')',Math.max(1,rr*.038));}
  ring(c,x,y,rr*(.42+q*1.8),'rgba(255,222,178,'+(inner*.45)+')',Math.max(.8,rr*.034));
 }
 function projectile(b){
  const x=X(b.x),y=Y(b.y),own=b.kind==='player',heavy=b.kind==='heavy',unit=Math.max(2.1,Math.min(5.7,fw*.0063));
  const vx=(b.vx||0)*fw/2,vy=(b.vy||0)*H,ang=Math.atan2(vy,vx),speed=Math.hypot(vx,vy),ax=speed?vx/speed:0,ay=speed?vy/speed:(own?-1:1);
  if(own){const lance=b.style==='lance',wing=b.style==='wing',len=Math.min(H*.045,lance?unit*8:wing?unit*3.7:unit*5.6),r=lance?unit*.91:unit*.66;
   const g=c.createLinearGradient(x,y,x-ax*len,y-ay*len);g.addColorStop(0,'#e3fff4');g.addColorStop(.32,wing?'#71ffe4':'#78e7fc');g.addColorStop(1,'#55d1ff00');
   path(c,[[x,y],[x-ax*len,y-ay*len]],g,r*1.8);circle(c,x,y,r,'#d5fff6');
  }else{const r=heavy?unit*1.95:unit*1.32,len=r*(heavy?3.2:2.8);
   const g=c.createLinearGradient(x,y,x-ax*len,y-ay*len);g.addColorStop(0,'#fc9d50aa');g.addColorStop(1,'#ff885000');path(c,[[x,y],[x-ax*len,y-ay*len]],g,r*1.55);
   circle(c,x,y,r*1.10,'#4a2936');circle(c,x,y,r,heavy?'#ff8357':'#ff9869');circle(c,x-r*.05,y-r*.10,r*.56,'#fff5c8');
   if(heavy){ring(c,x,y,r*1.33,'#ffc489bb',.95);}}
 }
 function render(s={}){
  if(!W||!H)return;
  const t=s.time||0,distance=s.distance??t,scroll=distance*H*.085,tile=Math.max(fw*1.34,H*.78),ship=s.ship||{x:0,y:.8};
  pan+=(clamp(ship.x??0,-1,1)*fw*.052-pan)*.06;
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);c.lineJoin='round';c.lineCap='round';
  usedGPU=!!gpu?.frame(W,H,dpr,t,scroll,tile,pan,s.danger||0);if(!usedGPU)water(t,scroll,tile);
  // Near coast and soft air bands add planar separation from the terrain.
  if(left>22){
   for(const xx of [left,W-left]){c.save();c.globalAlpha=.28;path(c,[[xx,0],[xx,H]],'#a7d7d8',.8);
    for(let j=-1;j<13;j++){const yy=mod(j*H/12+scroll*.25,H);path(c,[[xx-3,yy],[xx+3,yy]],'#c6e7df',1);}c.restore();}
  }
  const camShake=s.dmgFlash?Math.max(0,s.dmgFlash)*4:0;c.save();c.translate(Math.sin(t*80)*camShake,Math.cos(t*61)*camShake);
  const enemies=s.enemies||[],shots=s.shots||[],pickups=s.pickups||[],fx=s.fx||[];
  // Engine trails and target telegraphs sit beneath the ships in Canvas mode;
  // on WebGL these transparent glows are faint enough to read over the sprite layer.
  for(const e of enemies){if(e.age<0||e.dead||e.y<-.25||e.y>1.2)continue;const k=e.kind,x=X(e.x),y=Y(e.y),w=(craftWidth[k]||.10)*fw,h=k==='boss'?Math.min(w*.59,H*.22):w*(defaultAR[k]||.8),a=-(e.angle||0)*.66;
   exhaust(x,y-h*.37,w,t,true);
   actor(k,x,y,w,h,a,1,clamp((e.hit||0)/.115));
   if(e.tell>.17){const p=clamp(e.tell),gunY=y+h*.31;glow(c,x,gunY,Math.max(6,w*.18),'#ffad62',p*.7);
    if(k==='heavy'||k==='boss'){const aim=e.aim||0,ax=Math.sin(aim),ay=Math.cos(aim);c.save();c.globalAlpha=p*.52;c.setLineDash([6,7]);path(c,[[x,gunY],[x+ax*H*.32,gunY+ay*H*.32]],'#ffab74',1.4);c.restore();}
    ring(c,x,gunY,Math.max(3,w*.09*(1.4-p*.58)),'rgba(255,203,126,'+(p*.80)+')',Math.max(1,fw*.0015));}
   if(k==='boss'){const rx=w*.061,ry=h*.092,cy=y+h*.04;glow(c,x,cy,rx*1.85,'#ff8d5b',.39+.15*Math.sin(t*4));ellipse(c,x,cy,rx*.46,ry*.37,0,'#ffcea2');}
  }
  const shipX=X(ship.x||0),shipY=Y(ship.y??.80),sw=fw*craftWidth.player,sh=sw*defaultAR.player;
  if(s.state!=='loss'){
   exhaust(shipX,shipY+sh*.45,sw,t,false,ship.power||1);
   const blink=ship.inv>0?(.5+.5*Math.abs(Math.cos(t*15))):1;actor('player',shipX,shipY,sw,sh,clamp(ship.roll||0,-1,1)*.15,blink);
   if(ship.inv>0){ring(c,shipX,shipY,sw*.54,'rgba(147,254,239,'+(blink*.5)+')',1.25);}
   if(ship.focus){circle(c,shipX,shipY,Math.max(2.8,fw*.0045),'#cffff4');ring(c,shipX,shipY,sw*.205,'#a5ffebc9',1.3);}
  }
  if(usedGPU)gpu.done();
  for(const o of pickups){const ox=X(o.x),oy=Y(o.y),rr=Math.max(8,fw*.017),co=o.kind==='power'?'#9af8b9':'#99eaff';glow(c,ox,oy,rr*2.,co,.42);
   c.save();c.translate(ox,oy);c.rotate(t*.43);poly(c,Array.from({length:6},(_,j)=>[Math.cos(j*TAU/6)*rr,Math.sin(j*TAU/6)*rr]),'#173e47');for(let j=0;j<6;j++){let a=j*TAU/6,b=(j+1)*TAU/6;path(c,[[Math.cos(a)*rr,Math.sin(a)*rr],[Math.cos(b)*rr,Math.sin(b)*rr]],co,2)}c.restore();
   if(o.kind==='power'){path(c,[[ox-rr*.38,oy+rr*.24],[ox,oy-rr*.24],[ox+rr*.38,oy+rr*.24]],co,2.5);}
   else poly(c,[[ox+rr*.17,oy-rr*.58],[ox-rr*.39,oy+.1*rr],[ox-.05*rr,oy+.1*rr],[ox-.19*rr,oy+rr*.55],[ox+rr*.42,oy-rr*.10],[ox+.09*rr,oy-rr*.10]],co);
  }
  for(const b of shots)if(!b.dead)projectile(b);
  for(const e of fx){const f=clamp(1-e.life/(e.max||1)),q=1-f,x=X(e.x),y=Y(e.y),rr=Math.max(3,fw*.065*(e.size||.55));
   if(e.kind==='explosion'){fireball(x,y,rr,f,e.id||1,e.kindOf==='boss');}
   else if(e.kind==='special'){const rad=fw*(.022+f*1.06);ring(c,x,y,rad,'rgba(174,255,247,'+(q*.92)+')',Math.max(1,fw*.013*q));ring(c,x,y,rad*.88,'rgba(90,224,251,'+(q*.43)+')',2);glow(c,x,y,rad*.65,'#5bf4ff',q*.17);}
   else if(e.kind==='hit'){glow(c,x,y,rr*(.6+f),'#ffe9b6',q*.72);for(let j=0;j<5;j++){const a=hash(e.id+j)*TAU;path(c,[[x+Math.cos(a)*rr*.24,y+Math.sin(a)*rr*.24],[x+Math.cos(a)*rr*(.46+f),y+Math.sin(a)*rr*(.46+f)]],'rgba(255,243,209,'+q+')',1.4);}}
   else if(e.kind==='trail'){circle(c,x,y,Math.max(1,fw*.004*q),'rgba(123,244,243,'+(q*.44)+')');}
  }
  c.restore();
 }
 return {render,ready:A.ready,fieldRect,get backend(){return usedGPU?'three':'canvas'},destroy(){removeEventListener('resize',size);gpu?.destroy();cv.remove();}};
}
