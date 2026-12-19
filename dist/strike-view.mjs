import * as T from './vendor/three.module.min.js';
const TAU=Math.PI*2;
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),mod=(n,d)=>((n%d)+d)%d;
const hash=(n)=>{const t=Math.sin(n*127.1+311.7)*43758.5453;return t-Math.floor(t)};
const file=n=>new URL('./strike-'+n,import.meta.url).href;
const zones=['archipelago','arctic','desert','night-city','volcanic','monsoon','atoll','glacier','shipyard','aurora','eclipse'];
const detailZones=new Set(zones);
const craftWidth={player:.104,scout:.097,wing:.115,heavy:.166,dart:.081,sniper:.14,minelayer:.148,bulwark:.17,gate:.112,skimmer:.12,relay:.153,boss:.34};
const defaultAR={player:.845,scout:.64,wing:.92,heavy:.97,dart:1.15,sniper:.91,minelayer:.63,bulwark:.66,gate:.76,skimmer:.79,relay:.87,boss:.675};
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
uniform sampler2D detail;uniform float hasDetail;uniform vec2 routeSize;uniform sampler2D chart;uniform sampler2D vapor;uniform vec2 size;uniform float clockT;uniform float offset;uniform float tile;uniform float pan;uniform float danger;uniform float zone;
float wave(vec2 p,float t){
 return sin(p.x*1.37+p.y*2.28+t*1.18+.53*sin(p.x*.73-t*.62))*.53+
        sin(p.y*4.36+p.x*1.64-t*.94+.68*sin(p.y*1.11+t*.4))*.29+
        sin(p.y*6.23-p.x*2.18+t*1.81)*.18;
}
void main(){
 vec2 pix=vec2(vUv.x,1.-vUv.y)*size;vec2 uv=vec2((pix.x-size.x*.5+pan)/tile+.5,(pix.y-offset)/(tile*1.384615));
 vec2 puv=vec2(uv.x,1.-uv.y);vec3 original=vec3(0.),col=vec3(0.);
 if(hasDetail<.5){
  original=texture2D(chart,puv).rgb;
  float water=smoothstep(.008,.095,original.b-original.r)*smoothstep(.04,.38,original.b);
  if(zone>.5 && !(zone>5.5 && zone<6.5))water*=.05;
  vec2 wind=uv*90.;float face=wave(wind,clockT);float crest=pow(max(0.,face),6.);
  vec2 bend=vec2(wave(wind+.31,clockT),face)*.00065*water;
  col=texture2D(chart,puv+bend).rgb+water*crest*vec3(.066,.13,.145);
 }
 if(hasDetail>.5){
  // No mirror axes and no per-frame collage: sample the same edge-joined aerial strip as Canvas.
  vec2 dUV=vec2((pix.x-size.x*.5+pan)/routeSize.x+.52,1.-((pix.y-offset)/routeSize.y+.13));
  vec3 rock=texture2D(detail,dUV).rgb;
  float l=dot(rock,vec3(.2126,.7152,.0722));
  float diffuse=clamp(.95+dot(rock-texture2D(detail,dUV+vec2(.002,-.001)).rgb,vec3(.5,.7,.34)),.88,1.11);
  col=rock*diffuse*.92; // The photographic map replaces all proxy structures in the old chart.
  if(zone==4.)col+=vec3(.05,.018,.005)*smoothstep(.20,.7,rock.r-rock.b)*(.55+.45*sin(clockT*1.6+l*9.));
 }
 vec2 cloudUV=vec2(uv.x*.81-.14+clockT*.0017,1.-pix.y/(tile*1.60)+offset/(tile*.93)+clockT*.0013);
 vec4 clouds=texture2D(vapor,cloudUV);float shadows=texture2D(vapor,cloudUV+vec2(.021,-.031)).a;
 if(zone>.5){
  float cloudCover=zone==5.?1.6:zone==1.||zone==6.?.78:.24;
  clouds.a*=cloudCover;shadows*=cloudCover;
  // World-space animation: spectral curtains, drifting ash, glints along veins and whitecaps.
  if(zone==9.){
   float aur=.5+.5*sin(uv.x*11.+sin(uv.y*7.+clockT*.16)*1.4+clockT*.23);
   col+=vec3(.012,.095,.069)*pow(aur,5.)*(.45+.55*clouds.a);
  }else if(zone==4.){
   float heatMask=smoothstep(.08,.42,original.r-original.b)*(1.-hasDetail);
   col+=vec3(.16,.039,.007)*heatMask*(.5+.5*sin(clockT*2.3+uv.x*21.+uv.y*29.));
  }else if(zone==10.){
   float corona=pow(max(0.,.5+.5*sin(uv.x*4.+uv.y*3.+clockT*.15)),6.);
   col+=vec3(.054,.018,.036)*corona;
  }else if(zone==5.){
   vec2 rain=vec2(uv.x*270.+uv.y*74.,uv.y*45.-clockT*4.);
   float streak=pow(max(0.,sin(rain.x)*sin(rain.y+sin(floor(rain.x)*31.))),16.);
   col+=vec3(.047,.063,.075)*streak;
  }
 }
 float highCloud=texture2D(vapor,cloudUV*.58+vec2(.31,-clockT*.0007)).a;
 float sunBreak=.97+.045*sin(uv.x*4.1+uv.y*2.7+clockT*.08);
 col*=sunBreak*(1.-shadows*.22-highCloud*.095);
 col=mix(col,clouds.rgb,clouds.a*(hasDetail>.5?(zone==5.?.125:.06):.34));
 float fringe=smoothstep(.32,.8,abs(vUv.x-.5));col*=1.-fringe*.10;
 float heat=danger*.035;col+=vec3(heat,heat*.2,0.);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`;
// Join the two boundary strips at their least-visible color boundary. Original features
// in the interior remain untouched. Unlike mirrored wrapping, this does not produce
// duplicated, nose-to-nose ships or matching pairs of mountains on a scrolling route.
function quiltRoute(image){
 const n=(w,h)=>{const v=document.createElement('canvas');v.width=w;v.height=h;return v};
 const source=n(image.naturalWidth||image.width,image.naturalHeight||image.height);
 const ctx=source.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
 function join(src,vert){
  const w=src.width,h=src.height,max=vert?h:w,rows=vert?w:h;
  const band=Math.max(4,Math.min(84,Math.round(max*.12))),span=max-band;
  const g=src.getContext('2d',{willReadFrequently:true}),bw=vert?w:band,bh=vert?band:h;
  const base=g.getImageData(0,0,bw,bh),a=base.data,b=g.getImageData(vert?0:span,vert?span:0,bw,bh).data;
  const idx=(i,j)=>4*(vert?i*rows+j:j*band+i),trace=new Int8Array(rows*band);
  let prev=new Float32Array(band),cur=new Float32Array(band);
  for(let j=0;j<rows;j++){
   for(let i=0;i<band;i++){const k=idx(i,j),dr=a[k]-b[k],dg=a[k+1]-b[k+1],db=a[k+2]-b[k+2];
    let which=0,best=prev[i];
    if(i>1&&prev[i-1]+2<best){which=-1;best=prev[i-1]+2}
    if(i<band-2&&prev[i+1]+2<best){which=1;best=prev[i+1]+2}
    trace[j*band+i]=which;cur[i]=best+Math.abs(dr)*.28+Math.abs(dg)*.54+Math.abs(db)*.18+(i<3||i>band-4?300:0);
   }const temp=prev;prev=cur;cur=temp;
  }
  let cut=0;for(let i=1;i<band;i++)if(prev[i]<prev[cut])cut=i;
  for(let j=rows-1;j>=0;j--){for(let i=0;i<band;i++){const k=idx(i,j);
    // Water, night sky and ice fields have slow exposure changes; feather these
    // low-contrast boundaries broadly, but retain a clean cut through structures.
    const water=a[k+2]>a[k]+3&&b[k+2]>b[k]+3&&a[k+1]>=a[k]&&b[k+1]>=b[k];
    const feather=Math.max(1,Math.min(water?band*.39:3,cut+1,band-cut));
    const f=clamp((cut-i+feather)/(2*feather));if(f<=0)continue;
    for(let idx=0;idx<3;idx++)a[k+idx]=a[k+idx]*(1-f)+b[k+idx]*f;}
   cut+=trace[j*band+cut];
  }
  const out=n(vert?w:span,vert?span:h),outg=out.getContext('2d',{willReadFrequently:true});outg.drawImage(src,0,0);outg.putImageData(base,0,0);return out;
 }
 // Lay two different flight headings into one long route. The second pass places
 // familiar landmarks on the opposite bank, with a small lateral phase change.
 // Both joins are quilted (not mirrored); perspective and native proportions survive.
 const base=join(source,false),w=base.width,h=base.height,stack=n(w,h*2),sg=stack.getContext('2d',{willReadFrequently:true});
 sg.drawImage(base,0,0);sg.save();sg.translate(w+Math.round(w*.037),2*h);sg.rotate(Math.PI);
 sg.drawImage(base,0,0);sg.drawImage(base,w,0);sg.restore();
 const first=join(stack,true),pivot=h,turn=n(w,first.height),tg=turn.getContext('2d',{willReadFrequently:true});
 tg.drawImage(first,0,pivot,w,first.height-pivot,0,0,w,first.height-pivot);
 tg.drawImage(first,0,0,w,pivot,0,first.height-pivot,w,pivot);
 const output=join(turn,true);output.routePanelRatio=(source.height/source.width);return output;
}
export function svgPrep(){
 const imgs={},promises=[];for(const [id,ext] of Object.entries({archipelago:'webp',clouds:'webp',player:'png',scout:'png',wing:'png',heavy:'png',boss:'png',dart:'png',sniper:'png',minelayer:'png',bulwark:'png',gate:'svg',skimmer:'svg',relay:'svg',...Object.fromEntries(zones.slice(1).map(z=>['zone-'+z,'webp']))})){
  const im=new Image();const pr=new Promise(resolve=>{im.onload=()=>{imgs[id]=im;resolve(true)};im.onerror=()=>resolve(false)});im.src=file(id+'.'+ext);promises.push(pr);
 }
 const pending=new Set(),loaded=[];
 let visited=null;
 function beginVisit(){visited=null;}
 function detailFor(zone){
  const id='detail-'+zone;
  // Canvas and WebGL request this on every frame. Admit one load per visit,
  // including a replay of the same mission, never a retry loop while offline.
  if(visited!==zone&&detailZones.has(zone)){
   visited=zone;
   if(imgs[id]||pending.has(id))return imgs[id];
   pending.add(id);
   const im=new Image();
   im.onload=()=>{
    pending.delete(id);
    try{imgs[id]=quiltRoute(im)}catch{imgs[id]=im}
    loaded.push(id);
    if(loaded.length>3)delete imgs[loaded.shift()];
   };
   im.onerror=()=>pending.delete(id);
   im.src=file(id+'.webp');
  }
  return imgs[id];
 }
 return {imgs,detailFor,beginVisit,ready:Promise.all(promises)};
}
const routeWidth=(w,h,im)=>{
 // Square routes are composed with terrain on the flanks. A cover-style zoom would
 // crop off every reef, rooftop or lava fissure on a tall phone, leaving only water.
 const ratio=im.routePanelRatio||im.height/im.width;
 if(w/h<.85&&ratio<1.18)return w*1.19;
 return Math.max(Math.min(w,h*1.08)*1.22,Math.min(h*1.03/ratio,w*1.69));
};
function webgl(root,art){
 const el=document.createElement('canvas'),context=el.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});if(!context)return null;
 const renderer=new T.WebGLRenderer({canvas:el,context,alpha:false,antialias:false});renderer.outputColorSpace=T.SRGBColorSpace;
 el.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';el.setAttribute('aria-hidden','true');root.append(el);
 const cam=new T.OrthographicCamera(-1,1,1,-1,.1,100);cam.position.z=10;
 const scene=new T.Scene(),bg=new T.Scene(),tex={},mats={},pool={},taken={};
 const uniforms={detail:{value:null},hasDetail:{value:0},routeSize:{value:new T.Vector2(1,1)},chart:{value:null},vapor:{value:null},size:{value:new T.Vector2()},clockT:{value:0},offset:{value:0},tile:{value:1},pan:{value:0},danger:{value:0},zone:{value:0}};
 const sea=new T.ShaderMaterial({uniforms,vertexShader:seaVert,fragmentShader:seaFrag,depthTest:false,depthWrite:false});const quad=new T.Mesh(new T.PlaneGeometry(2,2),sea);quad.frustumCulled=false;bg.add(quad);
 const detailKeys=[];let ok=false,alive=true,width=0,height=0;
 function load(){for(const [k,img] of Object.entries(art.imgs)){if(k.startsWith('detail-'))continue;const t=tex[k]=new T.Texture(img);t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;
 if(k==='archipelago'||k==='clouds'||k.startsWith('zone-')){t.wrapS=t.wrapT=T.RepeatWrapping;}else{t.minFilter=T.LinearMipmapLinearFilter;pool[k]=[];taken[k]=0;}}
 uniforms.chart.value=tex.archipelago;uniforms.vapor.value=tex.clouds;ok=!!tex.archipelago&&!!tex.clouds&&!!tex.player;}
 art.ready.then(load);el.addEventListener('webglcontextlost',e=>{e.preventDefault();alive=false;el.style.display='none';});
 return {
  frame(W,H,dpr,t,scroll,tile,pan,danger,z){
   if(!alive||!ok)return false;if(width!==W||height!==H){width=W;height=H;renderer.setPixelRatio(Math.min(W<640?2:1.55,dpr));renderer.setSize(W,H,false);cam.left=-W/2;cam.right=W/2;cam.top=H/2;cam.bottom=-H/2;cam.updateProjectionMatrix()}
   uniforms.size.value.set(W,H);uniforms.clockT.value=t;uniforms.offset.value=scroll;uniforms.tile.value=tile;uniforms.pan.value=pan;uniforms.danger.value=danger;
   uniforms.zone.value=z;uniforms.chart.value=tex['zone-'+zones[z]]||tex.archipelago;
   const key='detail-'+zones[z],di=art.detailFor(zones[z]);if(di&&!tex[key]){const m=tex[key]=new T.Texture(di);m.colorSpace=T.SRGBColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping;m.needsUpdate=true;
    detailKeys.push(key);if(detailKeys.length>3){const first=detailKeys.shift();tex[first]?.dispose();delete tex[first];}
   }
   uniforms.detail.value=tex[key]||tex.archipelago;uniforms.hasDetail.value=tex[key]?1:0;if(di){const tw=routeWidth(W,H,di);uniforms.routeSize.value.set(tw,tw*di.height/di.width);}
   for(const k of Object.keys(taken))taken[k]=0;
   renderer.autoClear=true;renderer.render(bg,cam);renderer.autoClear=false;renderer.clearDepth();return true;
  },
  sprite(k,x,y,w,h,angle,alpha,hit){
   if(!pool[k])return;const i=taken[k]++;let a=pool[k][i];if(!a){const m=new T.SpriteMaterial({map:tex[k],transparent:true,depthTest:false,depthWrite:false});a=new T.Sprite(m);pool[k].push(a);scene.add(a);
    const shade=new T.Sprite(new T.SpriteMaterial({map:tex[k],color:0x071221,transparent:true,depthTest:false,depthWrite:false}));shade.renderOrder=-2;scene.add(shade);a.userData.groundShadow=shade;}
   a.visible=true;const sh=a.userData.groundShadow;sh.visible=true;sh.material.opacity=alpha*(k==='boss'?.32:.31);sh.material.rotation=-angle;
   sh.position.set(x-width/2+w*.076,height/2-y-h*.105,0);sh.scale.set(w*.93,h*.93,1);
   a.material.rotation=-angle;a.material.opacity=alpha;
   // A short additive hit tint makes a direct cannon strike readable without swapping models.
   a.material.color.setRGB(1+hit*.8,1+hit*.4,1+hit*.25);a.position.set(x-width/2,height/2-y,0);a.scale.set(w,h,1);a.renderOrder=k==='player'?2:k==='boss'?0:1;
  },
  done(){for(const k of Object.keys(pool))for(let i=taken[k];i<pool[k].length;i++){pool[k][i].visible=false;pool[k][i].userData.groundShadow.visible=false;}renderer.render(scene,cam)},
  destroy(){alive=false;for(const spriteList of Object.values(pool))for(const item of spriteList){item.material.dispose();item.userData.groundShadow.material.dispose();}
   for(const m of Object.values(tex))m.dispose();sea.dispose();quad.geometry.dispose();renderer.dispose();el.remove();}
 };
}
export function createView(container){
 const A=svgPrep();let gpu;try{gpu=webgl(container,A)}catch(e){console.warn('Using compatibility renderer:',e);gpu=null}
 const cv=document.createElement('canvas');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';cv.setAttribute('aria-hidden','true');container.append(cv);
 const c=cv.getContext('2d');let W=0,H=0,fw=1,left=0,dpr=1,usedGPU=false,pan=0;
 const residue=new Map();let lastClock=-1,lastZone=-1,smokeSprite=null;
 function smoke(){if(smokeSprite)return smokeSprite;const b=document.createElement('canvas');b.width=b.height=80;const p=b.getContext('2d');
  const g=p.createRadialGradient(33,27,1,40,40,38);g.addColorStop(0,'rgba(147,145,139,.67)');g.addColorStop(.31,'rgba(97,99,99,.74)');g.addColorStop(.69,'rgba(64,68,78,.63)');g.addColorStop(1,'rgba(44,51,62,0)');p.fillStyle=g;p.fillRect(0,0,80,80);smokeSprite=b;return b;
 }
 function wakesFX(s,t,z){if(t<lastClock||z!==lastZone){residue.clear();}lastClock=t;lastZone=z;
  for(const e of s.fx||[]){if(e.kind!=='explosion'||e.id==null||residue.has(e.id))continue;
   const life=e.max??.65;residue.set(e.id,{x:e.x,y:e.y,t:t-Math.max(0,life-(e.life??life)),size:e.size||.55});if(residue.size>18)residue.delete(residue.keys().next().value);
  }
  for(const [id,e] of residue){const age=t-e.t;if(age>1.75){residue.delete(id);continue;}if(age<.30)continue;
   const q=(age-.30)/1.45,r=fw*.065*e.size,alpha=.43*Math.sin(Math.PI*q)**.8;c.save();c.globalAlpha=alpha;
   for(let i=0;i<4;i++){const dx=hash(id+i*3)-.5,dy=hash(id+i*7+3)-.55,rv=r*(.53+q*.5+i*.11);
    const x=X(e.x)+r*(dx*(.65+q*1.55)+q*.5),y=Y(e.y)+r*(dy*(.65+q*1.55)-q*.98);c.drawImage(smoke(),x-rv,y-rv,rv*2,rv*2);
   }c.restore();
  }
 }
 function size(){W=container.clientWidth||innerWidth;H=container.clientHeight||innerHeight;fw=Math.min(W,H*1.08);left=(W-fw)*.5;dpr=Math.min(devicePixelRatio||1,W<640?2:1.6);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);}
 size();addEventListener('resize',size);const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(size):null;observer?.observe(container);
 const fieldRect=()=>{const b=container.getBoundingClientRect();return {left:b.left+left,top:b.top,width:fw,height:H}};
 const X=v=>W*.5+v*fw*.5,Y=v=>v*H;
 function tiled(img,tileW,tileH,startX,startY,alpha=1){
  if(!img)return;c.save();c.globalAlpha=alpha;
  let xx=mod(startX,tileW)-tileW,yy=mod(startY,tileH)-tileH;
  for(let j=yy;j<H;j+=tileH)for(let i=xx;i<W;i+=tileW)c.drawImage(img,Math.floor(i),Math.floor(j),Math.ceil(tileW+1),Math.ceil(tileH+1));c.restore();
 }
 function water(time,scroll,tile,z){
  const di=A.detailFor(zones[z]),chart=A.imgs['zone-'+zones[z]]||A.imgs.archipelago;
  if(di){const rw=routeWidth(W,H,di),rh=rw*di.height/di.width;tiled(di,rw,rh,W*.5-rw*.52-pan,scroll-rh*.13);c.fillStyle='rgba(10,15,25,.048)';c.fillRect(0,0,W,H);}
  else if(chart)tiled(chart,tile,tile*1.384615,W/2-tile/2-pan,scroll);
  else{const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#325973');g.addColorStop(.6,'#174c64');g.addColorStop(1,'#0a283f');c.fillStyle=g;c.fillRect(0,0,W,H)}
  // A restrained, moving layer of wind ripples sells altitude without obscuring bullets.
  c.lineCap='round';for(let i=0;i<(!di&&(z===0||z===6)?65:0);i++){const u=hash(i+672),v=hash(i+315);const xx=mod(u*W+Math.sin(i+time*.16)*4-pan,W),yy=mod(v*H+scroll*.84,H);
    const a=.08+.09*Math.max(0,Math.sin(time*1.7+i));path(c,[[xx-4,yy+1],[xx+5,yy],[xx+13,yy-1]],'rgba(163,225,228,'+a+')',.8);}
  if(!di&&(z===3||z===4||z===8)){const light=c.createLinearGradient(0,H*.05,W,H*.97);light.addColorStop(0,'rgba(166,188,218,.065)');light.addColorStop(.6,'rgba(61,76,113,0)');light.addColorStop(1,'rgba(13,20,34,.09)');c.fillStyle=light;c.fillRect(0,0,W,H);}
  const ct=tile*1.26;tiled(A.imgs.clouds,ct,ct*1.384615,W*.3-ct*.5-pan*.82-time*1.1,scroll*1.48,di?(z===5?.16:.034):z===0?.30:z===5?.49:z===1||z===6?.23:.08);
 }
 function outline(k,x,y,w,h,angle){c.save();c.translate(x,y);c.rotate(angle+(k==='player'?0:Math.PI));poly(c,[[0,-h*.5],[w*.11,-h*.1],[w*.49,h*.19],[w*.46,h*.35],[w*.16,h*.24],[0,h*.47],[-w*.16,h*.24],[-w*.46,h*.35],[-w*.49,h*.19],[-w*.11,-h*.1]],k==='player'?'#d2e4df':'#c98b82');c.restore()}
 // Treat painted sprites as little models, not rectangular UI icons. Fit the
 // native silhouette to each class envelope without stretching its fuselage.
 function craftSize(k){
  const img=A.imgs[k],ar=img?(img.height/img.width):(defaultAR[k]||.82);
  const env=(craftWidth[k]||.10)*fw;
  const maxH=k==='boss'?Math.min(fw*.245,H*.225):Math.min(env*Math.max(1.1,(defaultAR[k]||.82)*1.14),H*.16);
  const w=Math.min(env,maxH/ar);return [w,w*ar];
 }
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
   // A tapered hot nozzle with alternating supersonic shock diamonds.
   for(let j=0;j<3;j++){const a=(j+.3)/4,b=(j+1)/4,r=w*.021*(1-j*.2);
    poly(c,[[xx,yy+dir*h*a],[xx+r,yy+dir*h*(a+b)/2],[xx,yy+dir*h*b],[xx-r,yy+dir*h*(a+b)/2]],enemy?'#ffd9a7a6':'#d3fffce6');}
   poly(c,[[xx-w*.032,yy],[xx+w*.032,yy],[xx+w*.018,yy+dir*h*.57],[xx,yy+dir*h],[xx-w*.014,yy+dir*h*.60]],g);glow(c,xx,yy,w*.09,cols[1],.58);
  }
 }
 function fireball(x,y,rr,q,id,major){if(rr<1)return;
  const inner=(1-q),pulse=Math.exp(-q*9);
  // Rolling smoke grows as the flash dies; lit leading rims then cool to ash.
  if(q>.13){c.save();for(let j=0;j<6;j++){const a=hash(id+j*47)*TAU,mag=rr*(.22+q*.8)*(.4+hash(id*7+j));
    const sx=x+Math.cos(a)*mag+rr*q*.22,sy=y+Math.sin(a)*mag-rr*q*.52,r=rr*(.29+.48*q)*(.7+hash(j+23)*.4);
    const smoke=c.createRadialGradient(sx-r*.19,sy-r*.24,0,sx,sy,r);
    const op=Math.sin(Math.PI*Math.min(1,(q-.13)/.87))*.7;
    smoke.addColorStop(0,'rgba(94,95,101,'+op+')');smoke.addColorStop(.55,'rgba(55,57,65,'+op+')');smoke.addColorStop(1,'rgba(45,50,61,0)');circle(c,sx,sy,r,smoke);
   }c.restore();}
  c.save();c.globalCompositeOperation='screen';
  glow(c,x,y,rr*(.8+q*1.4),major?'#7beefa':'#ff9a58',.50*inner);
  for(let j=0;j<10;j++){const ang=hash(id*3+j*5)*TAU,range=(.42+hash(j+19*id))*(.22+q)*rr,xx=x+Math.cos(ang)*range,yy=y+Math.sin(ang)*range;
   const r=rr*(.24+hash(j+7)*.31)*(1-q*.82);const g=c.createRadialGradient(xx,yy,0,xx,yy,Math.max(1,r));g.addColorStop(0,major?'#d8ffed':'#fff2a4');g.addColorStop(.38,major?'#78e5eb':'#ffc363');g.addColorStop(.8,major?'#46aabc88':'#dc5d4588');g.addColorStop(1,'transparent');circle(c,xx,yy,Math.max(1,r),g);}
  glow(c,x,y,rr*(.31+pulse*.69),major?'#d2ffff':'#fff3c3',pulse*.97);
  if(pulse>.15){const gw=rr*(.4+pulse*1.32);ellipse(c,x,y,gw,Math.max(.65,rr*.035),-.12,'rgba(255,244,206,'+(pulse*.69)+')');}
  c.restore();
  for(let j=0;j<6;j++){const a=hash(id+j*17)*TAU,range=rr*(.24+hash(id+j))*(.2+q*2.5),xx=x+Math.cos(a)*range,yy=y+Math.sin(a)*range+rr*q*q*.7,r=rr*(.052+hash(id-j)*.04)*inner;
   if(r<.65)continue;c.save();c.translate(xx,yy);c.rotate(a+q*(4+j));poly(c,[[-r*1.5,0],[r*.8,-r*.52],[r,r*.48]],'#494453');path(c,[[-r*1.45,0],[r*.75,-r*.49]],q<.45?'#ffbb7c':'#a2a1a4',Math.max(.5,r*.28));c.restore();
  }
  for(let j=0;j<12;j++){const ang=hash(id+j*27)*TAU,range=rr*(.32+hash(id*.7+j))*(.45+q*2.7),xx=x+Math.cos(ang)*range,yy=y+Math.sin(ang)*range;
   path(c,[[xx,yy],[xx+Math.cos(ang)*rr*.19*inner,yy+Math.sin(ang)*rr*.19*inner]],'rgba(255,229,168,'+(inner*.85)+')',Math.max(1,rr*.038));}
  ring(c,x,y,rr*(.42+q*1.8),'rgba(255,222,178,'+(inner*.45)+')',Math.max(.8,rr*.034));
 }
 function projectile(b){
  const x=X(b.x),y=Y(b.y),own=b.kind==='player',heavy=b.kind==='heavy',unit=Math.max(2.1,Math.min(5.7,fw*.0063));
  const vx=(b.vx||0)*fw/2,vy=(b.vy||0)*H,ang=Math.atan2(vy,vx),speed=Math.hypot(vx,vy),ax=speed?vx/speed:0,ay=speed?vy/speed:(own?-1:1);
  if(b.style==='mine'){const r=unit*2.1;c.save();c.translate(x,y);c.rotate((b.age||0)*1.2);for(let j=0;j<6;j++){const a=j*TAU/6;path(c,[[Math.cos(a)*r*.65,Math.sin(a)*r*.65],[Math.cos(a)*r*1.32,Math.sin(a)*r*1.32]],'#ffd8a3',1.7);}circle(c,0,0,r,'#352d42');ring(c,0,0,r*.78,'#e7ad83',1.35);circle(c,0,0,r*.28,'#ffe1a4');if(b.age>1.25){const q=clamp((b.age-1.25)/.65);ring(c,0,0,r*(2.6-1.16*q),'rgba(255,197,127,'+(.22+.61*q)+')',1+q);}c.restore();return;}
  if(own&&b.style==='missile'){c.save();c.translate(x,y);c.rotate(ang+Math.PI*.5);
   for(let j=1;j<=3;j++)ellipse(c,Math.sin((b.age||0)*18+j*.8)*unit*.35,unit*(2.6+j*1.55),unit*(.4+j*.23),unit*(.9+j*.29),0,'rgba(230,219,200,'+(.23-.047*j)+')');
   poly(c,[[0,-unit*2.4],[unit*.8,unit*.4],[unit*1.12,unit*1.8],[0,unit],[-unit*1.12,unit*1.8],[-unit*.8,unit*.4]],'#fff2d9');poly(c,[[-unit*.44,unit],[unit*.44,unit],[0,unit*4.2]],'#ffaa69');c.restore();return;}
  if(b.style==='scope'||b.style==='shard'){path(c,[[x,y],[x-ax*unit*(b.style==='scope'?6:3),y-ay*unit*(b.style==='scope'?6:3)]],b.style==='scope'?'#e89abc76':'#efb58172',unit*.95);const r=unit*(b.style==='scope'?1.18:.95);c.save();c.translate(x,y);c.rotate(ang);poly(c,[[r*2,0],[0,r],[-r*1.6,0],[0,-r]],b.style==='scope'?'#ff91b6':'#ffc381');circle(c,0,0,r*.42,'#fff5de');c.restore();return;}
  if(own){const lance=b.style==='lance',wing=b.style==='wing',len=Math.min(H*.045,lance?unit*8:wing?unit*3.7:unit*5.6),r=lance?unit*.91:unit*.66;
   const g=c.createLinearGradient(x,y,x-ax*len,y-ay*len);g.addColorStop(0,'#e3fff4');g.addColorStop(.32,wing?'#71ffe4':'#78e7fc');g.addColorStop(1,'#55d1ff00');
   path(c,[[x,y],[x-ax*len,y-ay*len]],g,r*2.35);
   path(c,[[x,y],[x-ax*len*.58,y-ay*len*.58]],wing?'#d3fff4ae':'#d3faffad',Math.max(.8,r*.76));circle(c,x,y,r,'#d5fff6');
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
  const rawTheme=s.theme??s.mission?.theme, z=Math.max(0,zones.indexOf(typeof rawTheme==='string'?rawTheme:rawTheme?.id));
  usedGPU=!!gpu?.frame(W,H,dpr,t,scroll,tile,pan,s.danger||0,z);if(!usedGPU)water(t,scroll,tile,z);
  // Parallax particles give each atmosphere motion, without camouflaging ordnance.
  if([1,4,5,7].includes(z)){const rain=z===5,ash=z===4,snow=z===1||z===7; c.save();
   for(let i=0;i<(rain?30:11);i++){const v=hash(i+28),xx=mod(hash(i+18)*W-pan*.7+t*(rain?-63:snow?12:7),W), yy=mod(hash(i+810)*H+scroll*.13+t*(rain?270:ash?-17:11)*(v+.6),H);
    if(rain)path(c,[[xx,yy],[xx-3,yy+13]],'rgba(185,216,232,.15)',.8);
    else circle(c,xx,yy,.55+v*.7,ash?'rgba(255,187,123,.47)':snow?'rgba(230,251,255,.43)':'rgba(225,207,179,.38)');
   }c.restore();
  }
  // Near coast and soft air bands add planar separation from the terrain.
  if(left>22){
   for(const xx of [left,W-left]){c.save();c.globalAlpha=.28;path(c,[[xx,0],[xx,H]],'#a7d7d8',.8);
    for(let j=-1;j<13;j++){const yy=mod(j*H/12+scroll*.25,H);path(c,[[xx-3,yy],[xx+3,yy]],'#c6e7df',1);}c.restore();}
  }
  wakesFX(s,t,z);
  const camShake=s.dmgFlash?Math.max(0,s.dmgFlash)*4:0;c.save();c.translate(Math.sin(t*80)*camShake,Math.cos(t*61)*camShake);
  const enemies=s.enemies||[],shots=s.shots||[],pickups=s.pickups||[],fx=s.fx||[];
  // Engine trails and target telegraphs sit beneath the ships in Canvas mode;
  // on WebGL these transparent glows are faint enough to read over the sprite layer.
  for(const e of enemies){if(e.age<0||e.dead||e.y<-.25||e.y>1.2)continue;const k=e.kind,x=X(e.x),y=Y(e.y),[w,h]=craftSize(k),a=-(e.angle||0)*.66;
   if(e.form==='relayWing'&&e.linked){const lead=enemies.find(u=>u.id===e.leadId&&!u.dead);if(lead){c.save();c.setLineDash([3,6]);path(c,[[x,y],[X(lead.x),Y(lead.y)]],'rgba(107,228,213,.55)',1.35);c.restore();}}
   exhaust(x,y-h*.37,w,t,true);
   actor(k,x,y,w,h,a,1,clamp((e.hit||0)/.115));
   if(e.tell>.17){const p=clamp(e.tell),gunY=y+h*.31;glow(c,x,gunY,Math.max(6,w*.18),'#ffad62',p*.7);
    if(k==='sniper'&&Number.isFinite(e.aimX)&&Number.isFinite(e.aimY)){const tx=X(e.aimX),ty=Y(e.aimY);c.save();c.globalAlpha=.35+p*.38;c.setLineDash([4,6]);path(c,[[x,gunY],[tx,ty]],'#ffb4d4',1.3);c.restore();ring(c,tx,ty,4+p*6,'#ffb4d499',1);}
    if(k==='heavy'||k==='boss'){const aim=e.aim||0,ax=Math.sin(aim),ay=Math.cos(aim);c.save();c.globalAlpha=p*.52;c.setLineDash([6,7]);path(c,[[x,gunY],[x+ax*H*.32,gunY+ay*H*.32]],'#ffab74',1.4);c.restore();}
    ring(c,x,gunY,Math.max(3,w*.09*(1.4-p*.58)),'rgba(255,203,126,'+(p*.80)+')',Math.max(1,fw*.0015));}
   if(k==='boss'&&e.bossStyle&&e.bossStyle!=='standard'){const i=['fan','spiral','pincer','sniper','mines','storm'].indexOf(e.bossStyle),accent=['#ffb570','#8de8d5','#c4adff','#ff9bbc','#ffe492','#a8dfff'][i]||'#a2ecea';
    for(const side of [-1,1]){for(let j=0;j<1+(Math.max(0,i)%3);j++){const xx=x+side*w*(.19+j*.055),yy=y+h*.08;path(c,[[xx-side*w*.025,yy-h*.14],[xx,yy],[xx-side*w*.012,yy+h*.06]],accent,Math.max(1,w*.011));}}
   }
   if((k==='boss'||k==='bulwark'||k==='heavy')&&e.hp/e.maxHp<.55){
    // Damaged hull: small leeward smoke and an exposed, flickering heat vent.
    const xx=x+w*.22,yy=y-h*.06,damage=1-e.hp/e.maxHp;c.save();c.globalAlpha=.32*damage;
    for(let j=1;j<=3;j++){const r=w*(.038+j*.024),v=(t*.79+j*.27)%1;c.drawImage(smoke(),xx-r+w*.045*v,yy-r-h*.25*v,r*2,r*2);}c.restore();
    glow(c,xx,yy,Math.max(3,w*.074),'#ffad65',.4+.17*Math.sin(t*16));ellipse(c,xx,yy,w*.024,w*.012,-.7,'#ffc887');
   }
   if(k==='boss'){const rx=w*.061,ry=h*.092,cy=y+h*.04;glow(c,x,cy,rx*1.85,'#ff8d5b',.39+.15*Math.sin(t*4));ellipse(c,x,cy,rx*.46,ry*.37,0,'#ffcea2');}
  }
  const shipX=X(ship.x||0),shipY=Y(ship.y??.80),[sw,sh]=craftSize('player');
  if(s.state!=='loss'){
   exhaust(shipX,shipY+sh*.45,sw,t,false,ship.power||1);
   const blink=ship.inv>0?(.5+.5*Math.abs(Math.cos(t*15))):1;actor('player',shipX,shipY,sw,sh,clamp(ship.roll||0,-1,1)*.15,blink);
   // A tiny breech flash follows real shot timing; no blinking HUD marks on the hull.
   if(ship.heat>.032){const a=clamp((ship.heat-.032)/.058),ports=ship.focus?[0]:[-.18,.18];
    for(const side of ports){const xx=shipX+sw*side,yy=shipY-sh*(ship.focus?.45:.24),r=sw*(.028+a*.023);
     poly(c,[[xx-r,yy],[xx,yy-r*(2.4+a)],[xx+r,yy],[xx,yy+r*.5]],'rgba(215,255,253,'+(.75*a)+')');}}
   if(ship.inv>0){ring(c,shipX,shipY,sw*.54,'rgba(147,254,239,'+(blink*.5)+')',1.25);}
   if(ship.shield>0){c.save();c.translate(shipX,shipY);c.rotate(.14*Math.sin(t*1.7));c.beginPath();c.arc(0,0,sw*.64,Math.PI*1.11,Math.PI*1.89);end(c,'#a4f5ff',2.4);c.restore();}
   if(ship.overdrive>0){for(const side of [-1,1]) path(c,[[shipX+side*sw*.33,shipY+sh*.18],[shipX+side*sw*.36,shipY+sh*(.58+.08*Math.sin(t*22))]],'#ffc89d',2);}
   if(ship.focus){circle(c,shipX,shipY,Math.max(2.8,fw*.0045),'#cffff4');ring(c,shipX,shipY,sw*.205,'#a5ffebc9',1.3);}
  }
  if(usedGPU)gpu.done();
  for(const o of pickups){const ox=X(o.x),oy=Y(o.y),rr=Math.max(8,fw*.017),co=({power:'#9af8b9',shield:'#85eaff',repair:'#a7ffac',magnet:'#cfa6ff',missile:'#ffbb79',overdrive:'#ff99bb'})[o.kind]||'#99eaff';glow(c,ox,oy,rr*2.,co,.42);
   c.save();c.translate(ox,oy);c.rotate(t*.43);poly(c,Array.from({length:6},(_,j)=>[Math.cos(j*TAU/6)*rr,Math.sin(j*TAU/6)*rr]),'#173e47');for(let j=0;j<6;j++){let a=j*TAU/6,b=(j+1)*TAU/6;path(c,[[Math.cos(a)*rr,Math.sin(a)*rr],[Math.cos(b)*rr,Math.sin(b)*rr]],co,2)}c.restore();
   if(['shield','repair','magnet','missile','overdrive'].includes(o.kind)){c.save();c.translate(ox,oy);c.scale(rr,rr);
    if(o.kind==='shield')path(c,[[-.47,-.38],[0,-.54],[.47,-.38],[.39,.12],[0,.54],[-.39,.12],[-.47,-.38]],co,.17);
    if(o.kind==='repair'){path(c,[[0,-.49],[0,.49]],co,.28);path(c,[[-.49,0],[.49,0]],co,.28);}
    if(o.kind==='magnet'){c.beginPath();c.arc(0,.04,.36,0,Math.PI);end(c,co,.23);for(const a of [-.36,.36])path(c,[[a,.06],[a,-.43]],co,.23);}
    if(o.kind==='missile')poly(c,[[0,-.61],[.24,-.16],[.23,.12],[.44,.45],[.12,.37],[0,.56],[-.12,.37],[-.44,.45],[-.23,.12],[-.24,-.16]],co);
    if(o.kind==='overdrive')for(const a of [-.22,.18])path(c,[[-.40,a+.15],[0,a-.19],[.40,a+.15]],co,.2);c.restore();
   }else if(o.kind==='power'){path(c,[[ox-rr*.38,oy+rr*.24],[ox,oy-rr*.24],[ox+rr*.38,oy+rr*.24]],co,2.5);}
   else poly(c,[[ox+rr*.17,oy-rr*.58],[ox-rr*.39,oy+.1*rr],[ox-.05*rr,oy+.1*rr],[ox-.19*rr,oy+rr*.55],[ox+rr*.42,oy-rr*.10],[ox+.09*rr,oy-rr*.10]],co);
  }
  for(const b of shots)if(!b.dead)projectile(b);
  for(const e of fx){const f=clamp(1-e.life/(e.max||1)),q=1-f,x=X(e.x),y=Y(e.y),rr=Math.max(3,fw*.065*(e.size||.55));
   if(e.kind==='explosion'){fireball(x,y,rr,f,e.id||1,e.kindOf==='boss');}
   else if(e.kind==='special'){const rad=fw*(.022+f*1.06);ring(c,x,y,rad,'rgba(174,255,247,'+(q*.92)+')',Math.max(1,fw*.013*q));ring(c,x,y,rad*.88,'rgba(90,224,251,'+(q*.43)+')',2);glow(c,x,y,rad*.65,'#5bf4ff',q*.17);}
   else if(e.kind==='hit'){glow(c,x,y,rr*(.6+f),'#ffac63',q*.62);ellipse(c,x,y,rr*(.19+.48*q),Math.max(.7,rr*.066*q),-.36,'rgba(255,250,223,'+q+')');for(let j=0;j<5;j++){const a=hash(e.id+j)*TAU;path(c,[[x+Math.cos(a)*rr*.24,y+Math.sin(a)*rr*.24],[x+Math.cos(a)*rr*(.46+f),y+Math.sin(a)*rr*(.46+f)]],'rgba(255,243,209,'+q+')',1.4);}}
   else if(e.kind==='trail'){circle(c,x,y,Math.max(1,fw*.004*q),'rgba(123,244,243,'+(q*.44)+')');}
  }
  c.restore();
 }
 return {render,beginVisit:A.beginVisit,ready:A.ready,fieldRect,get backend(){return usedGPU?'three':'canvas'},destroy(){removeEventListener('resize',size);observer?.disconnect();gpu?.destroy();cv.remove();}};
}
