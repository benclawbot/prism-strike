// Deterministic Canvas gameplay captures. Run: node checks/strike-visual-audit.cjs /tmp/prism-audit
const {createCanvas,Image,loadImage}=require('@napi-rs/canvas'),{fileURLToPath}=require('url'),fs=require('fs'),path=require('path');
const out=process.argv[2]||'/tmp/prism-audit';fs.mkdirSync(out,{recursive:true});const w=390,h=844;
global.document={createElement(){const c=createCanvas(8,8),get=c.getContext.bind(c);c.getContext=k=>k==='webgl2'?null:get(k);c.style={};c.setAttribute=c.remove=()=>{};return c}};
const descriptor=Object.getOwnPropertyDescriptor(Image.prototype,'src'),pending=[];
global.Image=class extends Image{set src(src){const ok=this.onload,no=this.onerror;pending.push(new Promise((resolve,reject)=>{this.onload=(...a)=>{ok?.apply(this,a);resolve()};this.onerror=(...a)=>{no?.apply(this,a);reject(Error('Could not decode '+src))}}));descriptor.set.call(this,fileURLToPath(src));}get src(){return descriptor.get.call(this)}};
global.addEventListener=global.removeEventListener=()=>{};global.devicePixelRatio=1;
let cv;const host={clientWidth:w,clientHeight:h,append(x){cv=x},getBoundingClientRect:()=>({left:0,top:0,width:w,height:h})};
(async()=>{
const {createView}=await import('../dist/strike-view.mjs'),{MISSIONS}=await import('../dist/strike-campaign.mjs'),{createMission,updateMission,STEP}=await import('../dist/strike-sim.mjs');
const test=createView(host);await test.ready;
const sheet=createCanvas(6*202,2*453),c=sheet.getContext('2d');c.fillStyle='#0b1720';c.fillRect(0,0,sheet.width,sheet.height);
for(const m of MISSIONS){
const s=createMission(m.seed,{missionId:m.id});const t=Number(process.argv[3]||18.75);if(!Number.isFinite(t)||t<=0)throw Error('Invalid capture time');for(let frame=0;frame<t/STEP;frame++)updateMission(s,{target:{x:.48*Math.sin(s.time*.72),y:.77+.031*Math.sin(s.time)},focus:false},STEP);
if(s.state!=='play')throw Error(m.title+' early game over @'+s.time);
test.render(s);await Promise.all(pending);test.render(s);const file=path.join(out,m.themeId+'.png');fs.writeFileSync(file,cv.toBuffer('image/png'));
let i=m.id-1,x=i%6*202,y=Math.floor(i/6)*453;c.drawImage(await loadImage(file),x,y,195,422);c.fillStyle='white';c.font='bold 13px sans-serif';c.fillText(m.id+'  '+m.title,x+3,y+442);console.log(m.title,s.enemies.length+' contacts',s.shots.length+' rounds');
}fs.writeFileSync(path.join(out,'sheet.jpg'),sheet.toBuffer('image/jpeg',92));test.destroy();})().catch(e=>{console.error(e);process.exitCode=1});
