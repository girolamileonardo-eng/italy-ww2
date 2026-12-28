// Adattatore Web Audio: convalida i nodi, i valori numerici e la gestione delle sorgenti.
import assert from 'node:assert/strict';import {creaSirene} from './suoni_sirene.js';
let osc=0,stopped=0;const param=()=>({value:0,setTargetAtTime(v){assert(Number.isFinite(v));this.value=v;},setValueAtTime(v){assert(Number.isFinite(v));},linearRampToValueAtTime(v){assert(Number.isFinite(v));}});
const node=()=>({gain:param(),frequency:param(),Q:param(),connect(n){return n;},disconnect(){},start(){},stop(){stopped++;this.onended?.();}});
const ctx={sampleRate:24000,currentTime:0,destination:node(),createGain:node,createOscillator(){osc++;return node();},createBiquadFilter:node,createBufferSource:node,createBuffer(c,n){return {getChannelData:()=>new Float32Array(n)}}};
let a=creaSirene(ctx);for(let i=0;i<100;i++)a.imposta(i,{corpo:['carabinieri','polizia','ambulanza','pompieri'][i%4],distanza:i,velocitaRelativa:NaN});assert.equal(osc,12);a.ferma(0);a.radio();a.elicottero(40);a.pompaCarburante(true);a.ricarica(true);a.fermaTutto();a.dispose();assert(stopped>=15);console.log('Sirene: quattro canali, parametri finiti, effetti e dispose OK (adattatore).');
