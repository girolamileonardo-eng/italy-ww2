import assert from 'node:assert/strict';
import {creaRadio} from './radio.js';
class Param {value=0;setValueAtTime(v,t){assert(Number.isFinite(v+t));}linearRampToValueAtTime(v,t){assert(Number.isFinite(v+t));}exponentialRampToValueAtTime(v,t){assert(v>0&&Number.isFinite(t));}setTargetAtTime(v,t,d){assert(Number.isFinite(v+t+d));}cancelScheduledValues(){}}
class N {gain=new Param;frequency=new Param;Q=new Param;connect(n){assert(n);return n;}disconnect(){this.closed=true;}start(t){assert(Number.isFinite(t));this.started=true;}stop(t){assert(Number.isFinite(t));this.end=t;}}
const nodes=[],mk=()=>{const n=new N;nodes.push(n);return n;};
const ctx={sampleRate:44100,currentTime:0,state:'running',destination:new N,createBuffer:(c,n)=>({getChannelData:()=>new Float32Array(n)}),createGain:mk,createOscillator:mk,createBufferSource:mk,createBiquadFilter:mk};
let timer=null,utterance=null,cancelled=0;globalThis.setInterval=f=>(timer=f,1);globalThis.clearInterval=()=>{timer=null;};
globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
globalThis.speechSynthesis={getVoices:()=>[{lang:'it-IT',localService:true}],speak:u=>{utterance=u;},cancel:()=>{cancelled++;}};
const testi={radio:Array.from({length:5},(_,i)=>({nome:'Radio '+i,interventi:['Annuncio di prova']}))};
const a=creaRadio(ctx,ctx.destination,testi);
assert(!a.accendi(-1));assert(!a.stato().accesa);
for(let i=0;i<5;i++){
 let start=nodes.length;assert(a.accendi('Radio '+i));assert(a.stato().stazione===i);assert(nodes.length>start+6);
 for(let t=0;t<45;t+=.1){ctx.currentTime+=.1;timer();for(const n of nodes){if(n.started&&!n.ended&&n.end<=ctx.currentTime){n.ended=true;n.onended?.();}}}
 assert(utterance.lang==='it-IT');assert(utterance.text==='Annuncio di prova');assert(utterance.voice.localService);
 assert.equal(a.volume(.2),.2);assert.equal(a.volume(4),1);assert.equal(a.volume(0),0);assert(!a.stato().parlato);a.volume(.5);
 a.spegni();ctx.currentTime+=1;for(const n of nodes){if(n.started&&!n.ended){n.ended=true;n.onended?.();}}
 assert(!a.stato().accesa);assert.equal(timer,null);assert(nodes.slice(start).every(n=>n.closed));
 console.log('OK '+i+' — musica programmata, parlato italiano, volume, stop e pulizia');
}
assert(cancelled>=5);assert(a.accendi('rock'));a.spegni();console.log('PASS cinque stazioni, cambio per genere/nome, silenziamento e pulizia');
