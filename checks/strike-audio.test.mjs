import assert from 'node:assert/strict';
import {flightAudio,SOUND_KEY} from '../dist/strike-audio.mjs';
import {readFile,stat} from 'node:fs/promises';
const entries=new Map(),storage={getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v)};
const players=[],ctxs=[],requests=[],sources=[];let secs=1;
class Audio {constructor(){this.paused=true;players.push(this)} play(){this.paused=false;this.count=(this.count??0)+1;return Promise.resolve()}pause(){this.paused=true}}
class Context{constructor(){ctxs.push(this);this.state='suspended';this.destination={}}async resume(){this.state='running'}async decodeAudioData(b){return b}createGain(){return {connect(){},disconnect(){},gain:{value:0}}}createBufferSource(){const s={playbackRate:{value:0},connect(){},disconnect(){},start(){sources.push(this)},stop(){this.stopped=true;this.onended?.()}};return s}}
const host={Audio,AudioContext:Context,fetch:async url=>{requests.push(url);return {ok:true,arrayBuffer:()=>Promise.resolve(new ArrayBuffer(16))}}};
const make=()=>flightAudio({host,storage,clock:()=>secs});
const a=make();assert.equal(a.enabled,true);assert.equal(players.length,0);assert.equal(requests.length,0);
a.launch(1);assert.equal(players.length,1);const p=players[0];assert.match(p.src,/flight.mp3$/);assert.equal(p.paused,false);assert.equal(ctxs[0].state,'running');
await new Promise(r=>setTimeout(r,0));assert.equal(requests.length,6);assert.equal(new Set(requests).size,6);
a.event('fire');a.event('fire');assert.equal(sources.length,1,'concurrent repeat throttled');secs+=.4;a.event('fire');assert.equal(sources.length,2);
a.pause();assert.equal(p.paused,true);assert.ok(sources.every(s=>s.stopped));a.event('kill');assert.equal(sources.length,2);
a.resume();assert.equal(p.paused,false);a.event('boss');assert.match(p.src,/boss.mp3$/);a.toggle();assert.equal(p.paused,true);assert.equal(entries.get(SOUND_KEY),'off');
const b=make();assert.equal(b.enabled,false);b.launch(2);b.retry();b.event('boss');assert.equal(players.length,1,'saved mute never starts media');b.toggle();assert.match(players[1].src,/boss.mp3$/);
b.launch(2);assert.match(players[1].src,/alternate.mp3$/);b.pause();assert.equal(players[1].paused,true);
for(const name of ['flight','alternate','boss'])assert.ok((await stat(new URL('../dist/audio/'+name+'.mp3',import.meta.url))).size>100000);
for(const url of requests.slice(0,6))assert.equal((await readFile(new URL(url))).toString('ascii',0,4),'OggS');
console.log('Audio verified: silent title, first-gesture audio, disabled reload, three local scores, six real OGG assets, voice throttling, pause/resume, boss switch.');
