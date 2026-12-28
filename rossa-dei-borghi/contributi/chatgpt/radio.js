// Rossa dei Borghi — cinque radio procedurali originali, nessun file musicale.
// Il chiamante sblocca AudioContext con resume() durante un gesto utente.
// testi: oggetto testi2.json, oppure direttamente l'array radio di Muse.
// accendi accetta indice 0..4, genere o nome di stazione.
const STILI=[
 {genere:'rock',nome:'Radio Tufo Rock',bpm:112,root:45,scale:[0,2,3,5,7,9,10],chords:[0,3,5,2],wave:'sawtooth'},
 {genere:'elettronica',nome:'Onde Elettroniche',bpm:124,root:43,scale:[0,2,3,5,7,8,10],chords:[0,5,3,4],wave:'triangle'},
 {genere:'jazz',nome:'Jazz del Belvedere',bpm:92,root:46,scale:[0,2,4,5,7,9,11],chords:[1,4,0,5],wave:'triangle'},
 {genere:'classica',nome:'Classica in Piazza',bpm:76,root:48,scale:[0,2,3,5,7,8,11],chords:[0,3,1,4],wave:'sine'},
 {genere:'estate',nome:'Radio Brezza Marina',bpm:104,root:47,scale:[0,2,4,5,7,9,11],chords:[0,5,1,4],wave:'triangle'}
];
const midi=n=>440*Math.pow(2,(n-69)/12);
const clamp=v=>Math.min(1,Math.max(0,Number.isFinite(v)?v:0));
const norm=v=>String(v??'').trim().toLowerCase();
export function creaRadio(ctx,uscita=ctx.destination,testi=[]){
 const arr=Array.isArray(testi)?testi:testi?.radio??[];
 const stazioni=STILI.map((s,i)=>({...s,nome:typeof arr[i]?.nome==='string'?arr[i].nome:s.nome,
   interventi:Array.isArray(arr[i]?.interventi)?arr[i].interventi.filter(x=>typeof x==='string'&&x.trim()):[]}));
 let indice=-1,livello=.45,timer=null,run=null,voce=null,token=0;
 const synth=globalThis.speechSynthesis;
 const Speech=globalThis.SpeechSynthesisUtterance;
 const noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.25),ctx.sampleRate);
 const wave=noise.getChannelData(0);let ns=88321;
 for(let i=0;i<wave.length;i++){ns=(Math.imul(ns,1664525)+1013904223)>>>0;wave[i]=ns/2147483648-1;}
 const change=(p,v,t=.045)=>{p.cancelScheduledValues(ctx.currentTime);p.setTargetAtTime(v,ctx.currentTime,t);};
 function cancelVoce(){
   if(voce){const previous=voce;voce=null;previous.onend=null;previous.onerror=null;try{synth?.cancel();}catch{}}
 }
 function envelope(g,t,len,amp,attack=.012){
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+Math.min(attack,len*.25));
   g.gain.exponentialRampToValueAtTime(.0001,t+len-.006);g.gain.linearRampToValueAtTime(0,t+len);
 }
 function registra(r,source,nodi,end){
   const item={source,nodi};r.live.add(item);
   source.onended=()=>{r.live.delete(item);for(const n of nodi){try{n.disconnect();}catch{}}if(r.closed&&!r.live.size){try{r.bus.disconnect();}catch{}}};
   source.stop(end+.015);
 }
 function nota(r,n,t,len,amp,w='sine',attack=.012,slide=0){
   const o=ctx.createOscillator(),g=ctx.createGain();o.type=w;o.frequency.setValueAtTime(midi(n),t);
   if(slide)o.frequency.exponentialRampToValueAtTime(midi(n+slide),t+len);
   g.gain.value=0;o.connect(g).connect(r.bus);envelope(g,t,len,amp,attack);o.start(t);registra(r,o,[o,g],t+len);
 }
 function percussione(r,t,len,amp,hz,type='highpass'){
   const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
   n.buffer=noise;n.loop=true;f.type=type;f.frequency.value=hz;f.Q.value=.7;
   n.connect(f).connect(g).connect(r.bus);envelope(g,t,len,amp,.004);n.start(t);registra(r,n,[n,f,g],t+len);
 }
 function casuale(r){r.seed=(Math.imul(r.seed,1664525)+1013904223)>>>0;return r.seed/4294967296;}
 function grado(s,d){return s.root+s.scale[((d%7)+7)%7]+12*Math.floor(d/7);}
 function battuta(r,t){
   const s=r.station,b=60/s.bpm,misura=s.genere==='classica'?3:4,offset=r.bar%8;
   const d=s.chords[Math.floor(r.bar/2)%s.chords.length],root=grado(s,d);
   const chord=[root,grado(s,d+2),grado(s,d+4)];
   const riff=()=>grado(s,d+[0,2,4,6,7,9,11][Math.floor(casuale(r)*7)])+12;
   if(s.genere==='rock'){
     for(let i=0;i<8;i++){const tt=t+i*b/2;nota(r,i%4===3?root+7:root-12,tt,b*.35,.105,'triangle');percussione(r,tt,.05,.034,4200);
       if(i%2===0){nota(r,30,tt,.14,.12,'sine',.003,-9);nota(r,root,tt,b*.28,.048,'sawtooth');nota(r,root+7,tt,b*.28,.043,'sawtooth');}
       if(i===2||i===6)percussione(r,tt,.13,.09,1400,'bandpass');}
     for(let i=0;i<4;i++)if(casuale(r)>.2)nota(r,riff(),t+i*b,b*.54,.047,'triangle');
   }else if(s.genere==='elettronica'){
     for(let i=0;i<8;i++){const tt=t+i*b/2;percussione(r,tt,.055,.04,6000);
       if(i%2===0)nota(r,33,tt,.17,.13,'sine',.005,-12);
       else nota(r,root-12,tt,b*.38,.10,'triangle');}
     chord.forEach((v,i)=>nota(r,v+12,t+i*.025,b*3.5,.034,'triangle',.2));
     for(let i=0;i<8;i++)if(casuale(r)>.4)nota(r,riff(),t+i*b/2,b*.23,.041,'sine');
   }else if(s.genere==='jazz'){
     const walking=[root-12,grado(s,d+2)-12,grado(s,d+4)-12,grado(s,d+6)-12];
     for(let i=0;i<4;i++){nota(r,walking[i],t+i*b,b*.8,.105,'triangle');percussione(r,t+i*b,.07,.045,5400);if(i%2)percussione(r,t+i*b+b*.66,.04,.027,5400);}
     [...chord,grado(s,d+6)].forEach(v=>nota(r,v+12,t+b*.65,b*1.35,.037,'sine'));
     for(let i=0;i<3;i++)if(casuale(r)>.18)nota(r,riff(),t+(i+(i===1?.66:0))*b,b*.45,.055,'triangle',.04);
   }else if(s.genere==='classica'){
     nota(r,root-12,t,b*2.85,.075,'sine',.13);
     for(let i=0;i<6;i++)nota(r,chord[(i+offset)%3]+12,t+i*b/2,b*.48,.048,'sine',.024);
     nota(r,riff(),t,b*1.7,.047,'triangle',.12);nota(r,riff(),t+b*2,b*.9,.04,'triangle',.09);
   }else{
     for(let i=0;i<4;i++){nota(r,root-12+(i===3?7:0),t+i*b,b*.52,.085,'triangle');percussione(r,t+i*b,.045,.035,5500);
       for(const v of chord)nota(r,v+12,t+i*b+b*.5,b*.28,.033,'triangle');}
     for(let i=0;i<4;i++)if(casuale(r)>.24)nota(r,riff(),t+i*b+b*.17,b*.35,.052,'sine');
   }
   r.bar++;return misura*b;
 }
 function parla(r){
   if(!synth||!Speech||!r.station.interventi.length||voce||livello===0||r.closed)return;
   try{
     const u=new Speech(r.station.interventi[r.msg++%r.station.interventi.length]);u.lang='it-IT';u.rate=.97;u.volume=livello;
     const voices=synth.getVoices?.()??[];const it=voices.find(v=>v.localService&&/^it(?:[-_]|$)/i.test(v.lang))||voices.find(v=>/^it(?:[-_]|$)/i.test(v.lang));
     if(it)u.voice=it;voce=u;change(r.bus.gain,livello*.16);
     const finish=()=>{if(voce!==u)return;voce=null;if(!r.closed)change(r.bus.gain,livello*.85,.18);};
     u.onend=finish;u.onerror=finish;synth.speak(u);
   }catch{voce=null;change(r.bus.gain,livello*.85);}
 }
 function tick(){
   const r=run;if(!r||r.closed||ctx.state==='closed'||ctx.state==='suspended')return;
   const t=ctx.currentTime;
   // Non accumulare battute quando il browser è stato sospeso in background.
   if(r.next<t-.1)r.next=t+.04;
   while(r.next<t+.25){r.next+=battuta(r,r.next);}
   if(t>=r.nextParlato){r.nextParlato=t+38;parla(r);}
 }
 function spegni(){
   token++;if(timer!==null){clearInterval(timer);timer=null;}cancelVoce();
   const r=run;run=null;indice=-1;if(!r)return;
   r.closed=true;change(r.bus.gain,0,.025);
   for(const {source} of r.live)try{source.stop(ctx.currentTime+.14);}catch{}
   if(!r.live.size)r.bus.disconnect();
 }
 function accendi(stazione){
   let i=Number.isInteger(stazione)?stazione:stazioni.findIndex(s=>norm(s.nome)===norm(stazione)||s.genere===norm(stazione));
   if(i<0||i>=stazioni.length)return false;
   if(run&&indice===i)return true;
   spegni();indice=i;
   const bus=ctx.createGain();bus.gain.value=0;bus.connect(uscita);
   run={station:stazioni[i],bus,live:new Set(),closed:false,next:ctx.currentTime+.03,bar:0,msg:0,seed:98117+i*3581,nextParlato:ctx.currentTime+15};
   change(bus.gain,livello*.85,.12);
   const id=token;timer=setInterval(()=>{if(id===token)tick();},90);tick();return true;
 }
 function volume(v){livello=clamp(v);if(run)change(run.bus.gain,livello*(voce ? .16 : .85));if(voce){try{voce.volume=livello;}catch{}if(livello===0)cancelVoce();}return livello;}
 function stato(){return {accesa:!!run,stazione:indice,nome:indice>=0?stazioni[indice].nome:null,genere:indice>=0?stazioni[indice].genere:null,volume:livello,parlato:!!voce,stazioni:stazioni.map((s,i)=>({i,nome:s.nome,genere:s.genere}))};}
 return {accendi,spegni,volume,stato};
}

