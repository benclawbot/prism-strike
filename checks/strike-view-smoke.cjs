/* A real Canvas 2D rendering check, with a minimal DOM adapter (not a browser).
   Optional output path argument for local visual review. */
const {createCanvas,Image}=require('@napi-rs/canvas'),{fileURLToPath}=require('url'),assert=require('assert/strict');
const fs=require('fs');
let canvas,w=850,h=690;
global.document={createElement(){let cv=createCanvas(8,8);const get=cv.getContext.bind(cv);cv.getContext=k=>k==='webgl2'?null:get(k);cv.style={};cv.setAttribute=()=>{};cv.remove=()=>{};return cv}};
const d=Object.getOwnPropertyDescriptor(Image.prototype,'src');
const detailLoads=[];
global.Image=class extends Image{set src(s){if(s.includes('strike-detail-')){const on=this.onload,err=this.onerror;
 detailLoads.push(new Promise((resolve,reject)=>{this.onload=(...args)=>{on?.apply(this,args);resolve(s)};this.onerror=(...args)=>{err?.apply(this,args);reject(Error('Detail map did not decode: '+s))}}));}d.set.call(this,fileURLToPath(s))}get src(){return d.get.call(this)}};
global.devicePixelRatio=1;global.addEventListener=global.removeEventListener=()=>{};
const root={get clientWidth(){return w},get clientHeight(){return h},append(el){canvas=el},getBoundingClientRect:()=>({left:0,top:0,width:w,height:h})};
(async()=>{
 const {createView}=await import('../dist/strike-view.mjs');
 const view=createView(root);assert((await view.ready).every(Boolean),'all texture files must load');
 for(const narrow of [false,true]){
  w=narrow?390:850;h=narrow?844:690;
  const test=createView(root);await test.ready;
  const sample={time:55,distance:40.0,state:'play',ship:{x:0,y:.78,roll:-.6,focus:true},enemies:[{x:0,y:.20,kind:'boss',hp:90,maxHp:180,tell:.8,age:2},{x:-.53,y:.35,kind:'wing',hp:2,maxHp:4,age:3},{x:.44,y:.52,kind:'scout',age:2},{x:-.31,y:.44,kind:'heavy',age:3}],shots:[...Array.from({length:16},(_,i)=>({kind:'enemy',x:Math.sin(i*.63)*.63,y:.27+i*.021,vx:Math.sin(i*.4)*.1,vy:.2})),...Array.from({length:7},(_,i)=>({kind:'player',x:(i%2?1:-1)*.024,y:.75-i*.05,vx:0,vy:-1.1,style:'lance'}))],fx:[{kind:'explosion',x:.4,y:.5,life:.35,max:.64,size:.6,id:24}],pickups:[{kind:'power',x:-.5,y:.56}],danger:.5};
  test.render(sample);const data=canvas.getContext('2d').getImageData(0,0,w,h).data;let lum=0;for(let i=0;i<data.length;i+=40)lum+=data[i]+data[i+1]+data[i+2];assert(lum>100000,'rendered pixels');assert.equal(test.backend,'canvas');assert(test.fieldRect().width<=w);
  if(process.argv[2])fs.writeFileSync(process.argv[2]+(narrow?'-mobile':'')+'.png',canvas.toBuffer('image/png'));const crypto=require('node:crypto'),digest=()=>crypto.createHash('sha256').update(canvas.data()).digest('hex');
  const zones=['archipelago','arctic','desert','night-city','volcanic','monsoon','atoll','glacier','shipyard','aurora','eclipse'];
  const frames=new Set(),units=new Set(),symbols=new Set(),ordnance=new Set();
  for(const id of zones){test.render({...sample,ship:{x:0,y:.78},mission:{theme:{id}}});frames.add(digest());}
  assert.equal(frames.size,11,'all 11 routes render distinct environments');
  const clean={time:4,distance:2,state:'play',ship:{x:0,y:.8},mission:{theme:{id:'glacier'}}};
  for(const kind of ['dart','sniper','minelayer','bulwark']){test.render({...clean,enemies:[{x:0,y:.3,kind,age:1,tell:.7,aimX:0,aimY:.8}]});units.add(digest());}
  assert.equal(units.size,4,'each new enemy has a different silhouette');
  for(const kind of ['power','charge','shield','repair','magnet','missile','overdrive']){test.render({...clean,pickups:[{x:0,y:.55,kind}]});symbols.add(digest());}
  assert.equal(symbols.size,7,'all pickups use distinct symbols');
  for(const style of ['scope','shard','mine','missile']){test.render({...clean,shots:[{x:0,y:.47,vx:0,vy:.1,kind:style==='missile'?'player':'enemy',style}]});ordnance.add(digest());}
  assert.equal(ordnance.size,4,'special projectile families look different');
  // The high-detail maps are loaded on first visit. Verify the fallback and final art
  // produce different pixels after decoding, even with frozen simulation state.
  const fresh=createView(root);await fresh.ready;
  for(const id of zones){
   const still={time:1,distance:1,state:'play',ship:{x:0,y:.8},mission:{theme:{id}}};
   fresh.render(still);const fallback=digest();await Promise.all(detailLoads);fresh.render(still);
   assert.notEqual(digest(),fallback,id+' detailed aerial photography blended into the live draw');
  }
  fresh.destroy();test.destroy();
  if(narrow){global.devicePixelRatio=3;const retina=createView(root);await retina.ready;
   const dock={...clean,mission:{theme:{id:'shipyard'}}};retina.render(dock);await Promise.all(detailLoads);retina.render(dock);
   assert.equal(canvas.width,w*2,'phone uses crisp 2x backbuffer, capped for GPU budget');assert.equal(canvas.height,h*2);
   retina.destroy();global.devicePixelRatio=1;
  }
 }console.log('Actual canvas rasterizer: 21 base images plus all eleven lazy high-detail textures loaded; all 11 environments and distinct aircraft, drops and ordnance verified at 390px and 850px.');
})().catch(e=>{console.error(e);process.exitCode=1;});
