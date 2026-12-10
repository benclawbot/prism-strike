// Procedural soundtrack: no sample downloads. Each hit is explicitly bounded.
const graphs=new WeakMap();
function output(c){
 if(graphs.has(c))return graphs.get(c);
 const dry=c.createGain(),wet=c.createGain(),delay=c.createDelay(.5),tail=c.createBiquadFilter(),safety=c.createDynamicsCompressor();
 dry.gain.value=.81;wet.gain.value=.23;delay.delayTime.value=.23;tail.type='lowpass';tail.frequency.value=1800;safety.threshold.value=-17;safety.ratio.value=4;
 dry.connect(safety);dry.connect(delay);delay.connect(tail);tail.connect(wet);wet.connect(safety);safety.connect(c.destination);
 graphs.set(c,dry);return dry;
}
function voice(c,out,t,{freq,end=freq,vol=.04,life=.4,type='sine',attack=.008,lowpass=0}){
 const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+life*.8);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+life);
 o.connect(g);if(lowpass){const l=c.createBiquadFilter();l.type='lowpass';l.frequency.value=lowpass;g.connect(l);l.connect(out)}else g.connect(out);
 o.start(t);o.stop(t+life+.025);
}
const roots=[55,48.999,43.654,41.203];
const mode=[[0,7,12,15,19,15,12,7],[0,3,10,12,15,10,12,7],[0,7,10,12,19,17,15,7],[0,12,15,19,22,19,15,10]];
export function pulse(c,beat,chapter){
 const out=output(c),t=c.currentTime+.018,j=Math.max(0,Math.min(3,chapter)),i=beat%8,r=roots[j],tone=k=>r*Math.pow(2,k/12);
 if(i%2===0||j===3){voice(c,out,t,{freq:117,end:43,vol:j===3?.17:.12,life:.21,attack:.003});}
 if(i===2||i===5||i===7)voice(c,out,t,{freq:tone(i===5?7:0),vol:.053,life:.23,type:'triangle',lowpass:460});
 if((j>0||i%2===0)&&i!==0){const f=tone(mode[j][i]+24);voice(c,out,t,{freq:f,vol:.029,life:j===3?.23:.46,type:'triangle',lowpass:2400});voice(c,out,t+.013,{freq:f*2.001,vol:.008,life:.38});}
 if(i===0){for(const n of [12,19,24+j%2*3])voice(c,out,t,{freq:tone(n),vol:.016,life:1.18,attack:.24,type:'triangle',lowpass:1150});}
 if(j>=2&&i%2===1)voice(c,out,t,{freq:4500,end:2080,vol:.005,life:.061,type:'square',lowpass:5500});
}
