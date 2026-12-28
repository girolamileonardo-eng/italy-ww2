// Uso: creaSirene(ctx,uscita); chiamare imposta per ogni pattuglia a ogni frame.
// Distanza in metri, velocitaRelativa positiva in avvicinamento (m/s).
// Il chiamante sblocca ctx.resume(); fermaTutto silenzia e dispose libera tutti i nodi.
const TONI={carabinieri:[440,585,1.05],polizia:[510,680,.85],ambulanza:[620,835,.72],pompieri:[370,495,.96]};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a));
export function creaSirene(ctx,uscita=ctx.destination){
 const sorgenti=new Map(),slot=[],master=ctx.createGain();master.gain.value=.65;master.connect(uscita);
 let seed=123456,disposto=false;const buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*2),ctx.sampleRate),data=buf.getChannelData(0);
 for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed/2147483648-1;}
 const target=(p,v,t=.045)=>{p.setTargetAtTime(v,ctx.currentTime,t);};
 const att=(d)=>1/(1+(clamp(d,0,100000)/38)**1.5);
 function tono(f,type='triangle'){let o=ctx.createOscillator();o.type=type;o.frequency.value=f;return o;}
 function gain(v){let g=ctx.createGain();g.gain.value=v;return g;}
 for(let i=0;i<4;i++){const o=tono(500),lfo=tono(1,'square'),mod=gain(80),v=gain(0);o.connect(v).connect(master);lfo.connect(mod).connect(o.frequency);o.start();lfo.start();slot.push({o,lfo,mod,v,id:null});}
 const ordine=[];
 function mix(){
  if(disposto)return;ordine.length=0;for(const [id,s] of sorgenti)if(s.attiva)ordine.push(s);ordine.sort((a,b)=>a.distanza-b.distanza);
  for(let i=0;i<4;i++){const v=slot[i],s=ordine[i];if(!s){v.id=null;target(v.v.gain,0);continue;}
   const [a,b,t]=TONI[s.corpo]||TONI.polizia,dop=343/(343-clamp(s.velocitaRelativa,-65,65));
   target(v.o.frequency,(a+b)*.5*dop);target(v.mod.gain,(b-a)*.5*dop);target(v.lfo.frequency,t*dop);target(v.v.gain,.12*att(s.distanza));v.id=s.id;
  }
 }
 function imposta(id,{corpo='polizia',distanza=0,velocitaRelativa=0,attiva=true}={}){
  if(disposto)return;if(!attiva){ferma(id);return;}let s=sorgenti.get(id);if(!s){s={id};sorgenti.set(id,s);}
  s.corpo=corpo;s.distanza=clamp(distanza,0,1e6);s.velocitaRelativa=velocitaRelativa;s.attiva=true;mix();
 }
 function ferma(id){sorgenti.delete(id);mix();}
 function effetto(freq,cut,rate){
  const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),o=tono(freq),g=gain(0),ng=gain(.40),og=gain(.26);
  n.buffer=buf;n.loop=true;f.type='lowpass';f.frequency.value=cut;n.connect(f).connect(ng).connect(g);o.connect(og).connect(g);g.connect(master);
  let l=null,lg=null;if(rate){l=tono(rate,'sine');lg=gain(.18);l.connect(lg).connect(ng.gain);l.start();}
  n.start();o.start();return {g,n,o,f,ng,og,l,lg};
 }
 const el=effetto(42,330,16),pompa=effetto(87,950,0),carica=effetto(145,420,0);
 function radio(){if(disposto)return;let n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=gain(0),t=ctx.currentTime;n.buffer=buf;f.type='bandpass';f.frequency.value=1700;f.Q.value=1.6;n.connect(f).connect(g).connect(master);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.025);g.gain.linearRampToValueAtTime(.03,t+.17);g.gain.linearRampToValueAtTime(.10,t+.25);g.gain.linearRampToValueAtTime(0,t+.38);n.onended=()=>{n.disconnect();f.disconnect();g.disconnect();};n.start(t);n.stop(t+.4);}
 function elicottero(distanza){if(!disposto)target(el.g.gain,Number.isFinite(distanza)?.18*att(distanza):0);}
 function pompaCarburante(attiva){if(!disposto)target(pompa.g.gain,attiva?.11:0);}
 function ricarica(attiva){if(!disposto)target(carica.g.gain,attiva?.055:0);}
 function fermaTutto(){sorgenti.clear();mix();elicottero(Infinity);pompaCarburante(false);ricarica(false);}
 function dispose(){if(disposto)return;fermaTutto();disposto=true;for(const s of slot){s.o.stop();s.lfo.stop();for(const n of [s.o,s.lfo,s.mod,s.v])n.disconnect();}for(const e of [el,pompa,carica]){e.n.stop();e.o.stop();e.l?.stop();for(const n of Object.values(e))n?.disconnect();}master.disconnect();}
 return {imposta,ferma,fermaTutto,radio,elicottero,pompaCarburante,ricarica,dispose};
}

