import assert from 'node:assert/strict';
import {creaSuoni,TIPI_MOTORE,TIPI_AMBIENTE,TIPI_SUONO} from './suoni.js';
class Param {value=0; events=[]; setValueAtTime(v,t){this.events.push([v,t]);} linearRampToValueAtTime(v,t){this.events.push([v,t]);} exponentialRampToValueAtTime(v,t){assert(v>0);this.events.push([v,t]);} cancelScheduledValues(){} setTargetAtTime(v,t,d){assert(Number.isFinite(v)&&d>0);this.events.push([v,t]);}}
class Node {gain=new Param;frequency=new Param;Q=new Param; disconnected=false; connect(n){assert(n);return n;} disconnect(){this.disconnected=true;} start(t){assert(t>=0);this.started=true;} stop(t){assert(this.started&&t>=0);this.end=t;}}
function context(){ const nodes=[];const mk=()=>{let n=new Node;nodes.push(n);return n}; return {nodes,destination:new Node,currentTime:0,sampleRate:44100,createGain:mk,createOscillator:mk,createBufferSource:mk,createBiquadFilter:mk,createBuffer(ch,n){let v=new Float32Array(n);return {getChannelData(){return v}}}};}
let n=0;
for(const [kind,types] of [['motore',TIPI_MOTORE],['ambiente',TIPI_AMBIENTE],['suona',TIPI_SUONO]])for(const t of types){
 const c=context(),a=creaSuoni(c,c.destination);
 if(kind==='suona')a.suona(t,{volume:.8,distanza:10});else{const h=a[kind](t);h.imposta({volume:.5,giri:.5,gas:1,velocita:20});h.imposta({volume:.8,giri:1,gas:0,velocita:50});h.ferma();h.ferma();h.imposta({volume:1});}
 if(kind==='motore')assert(c.nodes.length<=12);
 const sources=c.nodes.filter(x=>x.started);assert(sources.length);assert(sources.every(x=>Number.isFinite(x.end)));
 for(const s of sources)s.onended?.();assert(c.nodes.every(x=>x.disconnected));n++;
}
const near=context(),far=context();creaSuoni(near).suona('clacson',{distanza:0});creaSuoni(far).suona('clacson',{distanza:100});assert(far.nodes[0].gain.value<near.nodes[0].gain.value*.5);
console.log('PASS:',n,'tipi; limite nodi, avvio/stop, pulizia, distanza.');
