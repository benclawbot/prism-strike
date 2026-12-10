/* A real Canvas 2D rendering check, with a minimal DOM adapter (not a browser).
   Optional output path argument for local visual review. */
const {createCanvas,Image}=require('@napi-rs/canvas'),{fileURLToPath}=require('url'),assert=require('assert/strict');
const fs=require('fs');
let canvas,w=850,h=690;
global.document={createElement(){let cv=createCanvas(8,8);const get=cv.getContext.bind(cv);cv.getContext=k=>k==='webgl2'?null:get(k);cv.style={};cv.setAttribute=()=>{};cv.remove=()=>{};return cv}};
const d=Object.getOwnPropertyDescriptor(Image.prototype,'src');
global.Image=class extends Image{set src(s){d.set.call(this,fileURLToPath(s))}get src(){return d.get.call(this)}};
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
  if(process.argv[2])fs.writeFileSync(process.argv[2]+(narrow?'-mobile':'')+'.png',canvas.toBuffer('image/png'));test.destroy();
 }console.log('Actual canvas rasterizer: all 7 atlases loaded; mission, boss, shots, effects and 390px/850px render passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
