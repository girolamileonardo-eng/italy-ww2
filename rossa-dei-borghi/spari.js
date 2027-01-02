// I suoni della battaglia: spari, cannoni, scoppi e crolli preparati una volta sola e poi riusati.
// Quando sparano in migliaia suonano solo i più vicini; tutti gli altri diventano il brontolio della battaglia in lontananza. Un limitatore impedisce di gracchiare.
export function creaSpari(c,uscita,lite){
 const SR=24000,R=Math.random,campione=(len,fa,picco=.85)=>{const n=SR*len|0,b=c.createBuffer(1,n,SR),d=b.getChannelData(0);fa(d,n);let m=.001,dc=0;for(let i=0;i<n;i++)dc+=d[i];dc/=n;for(let i=0;i<n;i++){d[i]-=dc;m=Math.max(m,Math.abs(d[i]))}const a=SR*.0015,z=SR*Math.min(.12,len*.3);for(let i=0;i<n;i++)d[i]*=picco/m*Math.min(1,i/a)*Math.min(1,(n-1-i)/z);return b};
 // rumore filtrato: taglio che scende da f0 a f1 in T secondi, volume che si spegne con costante k
 const soffio=(d,n,f0,f1,T,k,g,s=0)=>{let a=0,b=0;for(let i=s*SR|0;i<n;i++){const t=i/SR-s,f=f1+(f0-f1)*Math.exp(-t/T),w=1-Math.exp(-6.283*f/SR);a+=(R()*2-1-a)*w;b+=(a-b)*w;d[i]+=b*g*Math.exp(-t/k)}},
  tonfo=(d,n,f0,f1,T,k,g)=>{let p=0;for(let i=0;i<n;i++){const t=i/SR;p+=6.283*(f1+(f0-f1)*Math.exp(-t/T))/SR;d[i]+=Math.sin(p)*g*Math.exp(-t/k)}},
  duro=(d,n,g)=>{for(let i=0;i<n;i++)d[i]=Math.tanh(d[i]*g)};
 const S={
  colpo:[0,1,2,3].map(i=>campione(.55,(d,n)=>{soffio(d,n,9000,3500,.01,.007,1.5);soffio(d,n,2600,500,.03,.035+i*.005,2.6);soffio(d,n,700,220,.1,.13,2.2);tonfo(d,n,170,70,.02,.035,.7);duro(d,n,1.5)})),
  mitra:[0,1,2,3].map(i=>campione(.3,(d,n)=>{soffio(d,n,8000,2600,.008,.006,1.4);soffio(d,n,2200,450,.02,.028+i*.003,2.8);soffio(d,n,600,200,.06,.07,2);tonfo(d,n,150,75,.02,.03,.8);duro(d,n,1.6)})),
  cannone:[0,1,2].map(i=>campione(1.7,(d,n)=>{soffio(d,n,7000,1500,.01,.012,1.1);soffio(d,n,1100,130,.07,.17+i*.03,4.2);soffio(d,n,260,90,.3,.5,7);tonfo(d,n,95,34,.06,.24,1.5);duro(d,n,1.25)})),
  boom:[0,1,2].map(i=>campione(2.5,(d,n)=>{soffio(d,n,5000,700,.02,.03,1.2);soffio(d,n,850,80,.12,.36+i*.06,5);soffio(d,n,210,60,.5,.8,8);tonfo(d,n,70,26,.1,.42,1.5);/* terra e sassi che ricadono */for(let j=0;j<26;j++){const s=.35+R()*1.5,n1=Math.min(n,(s+.06)*SR|0),g=.05+R()*.1;let a=0;for(let i=s*SR|0;i<n1;i++){a+=(R()*2-1-a)*.35;d[i]+=a*g*Math.exp(-(i/SR-s)/.012)}}duro(d,n,1.2)})),
  crollo:[0,1].map(()=>campione(3.3,(d,n)=>{soffio(d,n,600,80,.9,1.1,5);for(let j=0;j<90;j++){const s=R()**1.4*2.8,n1=Math.min(n,(s+.16)*SR|0),g=(.25+R()*.6)*(1-s/3.3),w=.06+R()*.2;let a=0;for(let i=s*SR|0;i<n1;i++){a+=(R()*2-1-a)*w;d[i]+=a*g*Math.exp(-(i/SR-s)/.03)}}duro(d,n,1.1)}))};
 const fondo=campione(6,(d,n)=>{for(let j=0;j<70;j++){const s=R()*5.6,len=.25+R()*.5,w=.012+R()*.05,g=.4+R();let a=0,b=0;for(let i=s*SR|0,e=Math.min(n,(s+len*3)*SR|0);i<e;i++){const t=i/SR-s;a+=(R()*2-1-a)*w;b+=(a-b)*w;d[i]+=b*g*6*Math.min(1,t/.01)*Math.exp(-t/len*2.4)}}},.7);
 const bus=c.createGain(),lim=c.createDynamicsCompressor();bus.gain.value=.8;lim.threshold.value=-15;lim.knee.value=10;lim.ratio.value=14;lim.attack.value=.002;lim.release.value=.16;bus.connect(lim).connect(uscita);
 let bg=null,en=0,te=0;const letto=t=>{if(!bg){bg=c.createGain();bg.gain.value=0;const b=c.createBufferSource();b.buffer=fondo;b.loop=true;b.connect(bg).connect(bus);b.start(t)}};
 //      voci insieme, pausa minima, volume, distanza a cui dimezza
 const REG={colpo:[lite?4:6,.035,.5,22],mitra:[lite?4:6,.04,.5,26],cannone:[lite?4:6,.06,.85,60],boom:[lite?4:6,.07,.95,70],crollo:[2,.3,.7,50]},voci={},ult={};
 const suona=(k,d,p=1,ora)=>{const r=REG[k];if(!r)return false;const t0=ora??c.currentTime,v=(d<14?1.45:1)*r[2]*(.75+Math.min(9,p)*.04)/(1+(d/r[3])**1.25);letto(t0);
  // l'energia di chi non si sente da solo alimenta il fondo
  en=en*Math.exp(-(t0-te)/.7)+v*.12;te=t0;bg.gain.setTargetAtTime(Math.min(.42,en*.16),t0,.35);if(v<.012)return true;
  const V=(voci[k]??=[]);for(let i=V.length-1;i>=0;i--)if(V[i].f<t0)V.splice(i,1);const vic=d<14;if(!vic&&t0-(ult[k]??-9)<r[1])return true;
  if(V.length>=r[0]){let q=0;for(let i=1;i<V.length;i++)if(V[i].v*(1-(t0-V[i].t)/V[i].l)<V[q].v*(1-(t0-V[q].t)/V[q].l))q=i;const w=V[q];if(!vic&&w.v*(1-(t0-w.t)/w.l)>v*.8)return true;V.splice(q,1);try{w.g.gain.cancelScheduledValues(t0);w.g.gain.setTargetAtTime(0,t0,.012);w.b.stop(t0+.08)}catch{}}
  ult[k]=t0;const B=S[k],b=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),t=t0+Math.min(.6,d/340);b.buffer=B[R()*B.length|0];b.playbackRate.value=.9+R()*.2-Math.min(.12,p*.01);f.type='lowpass';f.Q.value=.3;f.frequency.value=Math.max(260,11000/(1+d/35));g.gain.value=v*(.85+R()*.3);b.connect(f).connect(g).connect(bus);b.onended=()=>{try{b.disconnect();f.disconnect();g.disconnect()}catch{}};b.start(t);const l=b.buffer.duration/b.playbackRate.value;V.push({b,g,v,t,l,f:t+l});return true};
 return{suona,get voci(){return Object.values(voci).reduce((a,v)=>a+v.length,0)}}}
// ultimo argine prima delle casse: qualunque somma di suoni resta pulita
export const argine=c=>{const l=c.createDynamicsCompressor(),w=c.createWaveShaper(),n=2049,K=new Float32Array(n);l.threshold.value=-9;l.knee.value=8;l.ratio.value=12;l.attack.value=.003;l.release.value=.2;for(let i=0;i<n;i++){const x=(i/(n-1)*2-1),a=Math.abs(x);K[i]=Math.sign(x)*(a<.7?a:.7+.26*Math.tanh((a-.7)/.26))}w.curve=K;l.connect(w);w.connect(c.destination);return l};
