// Andamento della guerra: le perdite salgono su tutto il fronte, a 9000 un comune si arrende e l'esercito di Castel Sant'Elia lo occupa.
// Castel Sant'Elia vince sempre: le sue perdite salgono piano e non arrivano mai alla resa.
import * as THREE from 'three';
export const RESA=9000; // metà dei 10000 carri e 8000 uomini che Nepi e Civita schierano insieme
const CSE=1;
export function creaGuerra(o){const{L,FZ,io,grp,terra,suolo,msg,suono,mob,nuovo,metti,mezzo,togli,vai,viaVicina,suE,spingi,ran,pos,store}=o;
 // i paesi conquistati restano presidiati, anche riaprendo il gioco; se riscoppia la guerra lì è una rivolta, non un fronte
 const lite=o.lite,RIV=RESA;L.presidi=[0,1,2].map(i=>i!==CSE&&store?.get('presidi',[0,0,0])?.[i]?1:0);L.arresi=L.presidi.slice();L.soglia=i=>L.totale&&i===0?L.st.nem.carri+L.st.nem.uomini:L.presidi[i]?RIV:RESA;L.invadi=null;const bandiere=[];let t=0,pronte=0;
 const inGara=i=>i!==CSE&&!L.arresi[i]&&!(i===2&&L.ally2);
 const bandiera=i=>{const f=L.casaF?.[i];if(!f||bandiere.some(b=>b.i===i))return;const g=new THREE.Group(),c=document.createElement('canvas');c.width=512;c.height=320;const x=c.getContext('2d');x.fillStyle=FZ[CSE].h;x.fillRect(0,0,512,320);x.fillStyle='#fff';x.fillRect(0,118,512,84);x.fillStyle='#14421f';x.textAlign='center';x.font='800 52px "Barlow Condensed",sans-serif';x.fillText('CASTEL SANT\'ELIA',256,178);
  const m=new THREE.CanvasTexture(c);m.colorSpace=THREE.SRGBColorSpace;const palo=new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,11,8),new THREE.MeshStandardMaterial({color:0xd8d8d8,metalness:.6,roughness:.4}));palo.position.y=5.5;
  const te=new THREE.Mesh(new THREE.PlaneGeometry(4.6,2.9,10,1),new THREE.MeshStandardMaterial({map:m,side:2,roughness:.9}));te.position.set(2.35,9.3,0);g.add(palo,te);
  const p={x:f.x+Math.sin(f.a||0)*7,z:f.z+Math.cos(f.a||0)*7};spingi(p,.6,suolo(p.x,p.z)+.5);g.position.set(p.x,terra(p.x,p.z),p.z);grp.add(g);bandiere.push({i,g,te,b:te.geometry.attributes.position.array.slice()})};
 // la prima guerra è contro Nepi e Civita; poi, a ogni rivolta, lo stadio successivo della campagna
 const azzera=()=>{L.rasa?.ferma();L.arresi=[0,0,0];L.invadi=null;L.camp?.inizio();for(const f of L.fronti||[])f.on=0;if(L.totale)L.fronti=L.piano.fronti;else if(L.frT)L.fronti=L.frontiDi(io.fz);L.frT=L.totale;L.es?.inizia()};
 const dopo=()=>L.mg?.ospite?.()?'':L.finita?' Per una guerra nuova '+(mob?'tocca Battaglia.':'premi V.'):' '+(mob?'Tocca Battaglia':'Premi V')+' per '+(L.camp.prossima()===8?'l\'':'la ')+L.camp.nome(L.camp.prossima())[0].toLowerCase()+'.';
 const persa=()=>{L.camp.esito(0);L.invadi=null;L.comanda();suono('clacson',0,1);msg(L.finita?L.camp.vinte()>5?'HAI VINTO LA GUERRA!':'GUERRA PERSA':'BATTAGLIA PERSA',(L.nst===5?'I nostri si ritirano, ma le bombe hanno distrutto Nepi lo stesso. ':'I nostri sono finiti prima dei loro e si ritirano. ')+L.camp.bilancio()+dopo(),14)};
 const resa=i=>{const riv=L.presidi[i];L.arresi[i]=1;L.perdite[i]=L.soglia(i);const lon=L.totale&&L.nst>5;L.presidi[i]=1;for(const f of L.fronti||[])if(f.lati.some(s=>s.fz===i))L.congeda?.(f);store?.set('presidi',L.presidi);L.invadi=lon?null:{i,t:120};if(!lon)bandiera(i);
  for(const n of L.omini)if(n!==io&&n.fz===i){n.tg=null;n.mira=0;n.via=1}
  for(const m of L.mezzi.slice())if(m.fz===i&&m.guida!==io&&!m.rott)togli(m);
  for(const f of L.fronti||[])if(f.lati.some(s=>s.fz===i)){f.on=0;for(const n of L.omini)if(n.sch===f)n.via=1;for(const m of L.mezzi.slice())if(m.sch===f&&m.guida!==io)togli(m)}
  L.ost[i]=0;suono('clacson',0,1);setTimeout(()=>suono('clacson',0,1),500);
  const fine=!L.arresi.some((a,k)=>inGara(k)),come=mob?'Tocca Fronte per entrare in paese con l\'esercito.':'Premi N per entrare in paese con l\'esercito.';
  if(fine){L.guerra=0;L.camp?.vinta();L.congeda?.();L.trad=0;L.ost=[0,0,0];for(const n of L.omini)if(n.sch)n.via=1;for(const m of L.mezzi.slice())if(m.sch&&m.guida!==io)togli(m);if(io.fz===CSE)io.soldi+=5000;
   msg(L.finita?L.camp.vinte()>5?'HAI VINTO LA GUERRA!':'GUERRA PERSA':'BATTAGLIA VINTA!',(L.totale?L.st.vinta:FZ[i].n+' chiede la resa.')+(lon?' ':' '+come+' ')+L.camp.bilancio()+dopo(),14)}
  else msg(riv?'RIVOLTA SOFFOCATA A '+FZ[i].n.toUpperCase():FZ[i].n.toUpperCase()+' CHIEDE LA RESA!',riv?'I presidi hanno ripreso il controllo.':'L\'esercito nemico è distrutto: Castel Sant\'Elia invade il paese. '+come,10)};
 // chi è arrivato dagli altri paesi resta a sorvegliare Nepi e Civita: mezzi di ronda sulle strade e soldati a coppie sui marciapiedi, in mezzo alla gente
 const PAT=['ab','p40','truppa','ab','l6','p40'];let gp=0;
 const coppia=(p,a,b)=>{const e=viaVicina(p.x,p.z,a,b,3);if(!e)return;const dir=Math.random()<.5?1:-1,o=(Math.random()<.5?-1:1)*(e.w/2+.7),s=ran(0,Math.max(0,e.l-2));for(let k=0;k<2;k++){const q=suE(e,s+k*1.3,dir),x=q.x-q.tz*o,z=q.z+q.tx*o;metti(nuovo({fz:CSE,arm:1,ai:{e,s:s+k*1.3,dir,o},nat:1,x,z,y:terra(x,z,suolo(x,z)+1),yaw:Math.atan2(-q.tz,q.tx)}))}};
 // colonna che entra in paese: carri sulla strada, fanteria intorno a te
 const sfila=(m,e)=>{m.ai={e,s:e.l*.4,dir:Math.random()<.5?1:-1,sfila:1};m.v=3};
 const carro=(p,a,b)=>{const e=viaVicina(p.x,p.z,a,b,4.5);if(!e)return;if(L.libera(e).h<3||L.libera(e).w<2)return;const s=suE(e,e.l*.4,1);if(L.mezzi.some(m=>Math.hypot(m.p.x-s.x,m.p.z-s.z)<13))return;const m=mezzo(PAT[gp++%PAT.length],s.x,s.z,Math.atan2(-s.tz,s.tx),{fz:CSE,ai:{}});sfila(m,e);if(m.k=='truppa')m.su9=L.uominiSu?.(8);return m};
 const fante=(p,r,fz=CSE)=>{const a=ran(0,6.28),q={x:p.x+Math.cos(a)*r,z:p.z+Math.sin(a)*r};spingi(q,.5,suolo(q.x,q.z)+.5);if(Math.abs(suolo(q.x,q.z)-p.y)>12)return;return metti(nuovo({fz,arm:1,x:q.x,z:q.z,y:terra(q.x,q.z,suolo(q.x,q.z)+1),yaw:a,yw:ran(0,6.28),mira:0}))};
 // carri di presidio: fermi ai lati delle strade e negli slarghi, col cannone verso la strada
 const TIPI=['p40','ab','m13','p40','sem','ab','p40','m15'];let giro=0;
 const postato=(p,a,b)=>{for(let k=0;k<14;k++){const e=viaVicina(p.x,p.z,a,b,4);if(!e)return;const c=suE(e,ran(.15,.85)*e.l,1),sg=Math.random()<.5?1:-1,la=(e.w/2+ran(1.9,5))*sg,x=c.x-c.tz*la,z=c.z+c.tx*la,y=suolo(x,z);if(spingi({x,z},2.7,y+.5)||Math.abs(y-suolo(c.x,c.z))>1.2||Math.abs(suolo(x+2,z)-suolo(x-2,z))+Math.abs(suolo(x,z+2)-suolo(x,z-2))>1.6||L.mezzi.some(m=>Math.hypot(m.p.x-x,m.p.z-z)<8))continue;
   const m=mezzo(TIPI[giro++%TIPI.length],x,z,Math.atan2(-c.tz,c.tx)+(Math.random()<.5?Math.PI:0),{fz:CSE,ai:{posto:1}});return m}};
 // e nelle piazze, dove c'è posto, col muso verso l'esterno
 const piazza=(p,a,b)=>{for(let k=0;k<40;k++){const w=ran(0,6.28),r=ran(a,b),x=p.x+Math.cos(w)*r,z=p.z-Math.sin(w)*r,y=suolo(x,z);if(Math.abs(y-p.y)>3||spingi({x,z},3,y+.5)||Math.abs(suolo(x+2,z)-suolo(x-2,z))+Math.abs(suolo(x,z+2)-suolo(x,z-2))>1.4||L.mezzi.some(m=>Math.hypot(m.p.x-x,m.p.z-z)<8))continue;return mezzo(TIPI[giro++%TIPI.length],x,z,w,{fz:CSE,ai:{posto:1}})}};
 const entra=i=>{const f=L.casaF[i];L.invadi=null;vai({x:f.x,z:f.z,a:f.a});const p=pos();for(let k=0;k<(lite?18:26);k++)fante(p,ran(5,30));for(let k=0;k<4;k++)piazza(p,9,48);for(let k=0;k<(lite?6:9);k++)postato(p,8,130);for(let k=0;k<5;k++)carro(p,12,150);for(let k=0;k<4;k++)coppia(p,10,90);if(L.guerra&&!L.arresi[i])for(let k=0;k<8;k++)fante(p,ran(35,75),i);const riv=L.guerra&&!L.arresi[i];msg(riv?'Rivolta a '+FZ[i].n:FZ[i].n+' è occupata',riv?'I ribelli sono intorno al municipio. '+(mob?'Fronte':'N')+' per il prossimo scontro.':'L\'esercito di Castel Sant\'Elia è entrato in paese.',6)};
 // si torna a una guerra di prima: le bandiere nostre sui municipi seguono i presidi
 const presidi=v=>{L.presidi.splice(0,3,...v);L.arresi=v.slice();store?.set('presidi',v);L.perdite=[0,0,0];L.invadi=null;for(let k=bandiere.length-1;k>=0;k--)if(!v[bandiere[k].i]){grp.remove(bandiere[k].g);bandiere.splice(k,1)}v.forEach((x,i)=>x&&!(i===0&&L.raso)&&bandiera(i))};
 return{resa,persa,azzera,entra,presidi,
  // presidio: chi sta in un paese arreso trova i nostri soldati e i nostri carri di pattuglia
  presidio(i,p,ns,nt,nr){const via9=i===0&&L.nst>5,AR=!via9&&L.totale&&L.guerra&&i===0&&!L.arresi[0],S=AR?lite?10:16:lite?20:32,T=AR?lite?3:5:lite?10:16;if(ns<S)for(let k=0;k<2;k++)L.guerra||Math.random()<.3?fante(p,ran(26,85)):coppia(p,28,130);if(nt<T)for(let k=0;k<2;k++)Math.random()<.55?postato(p,24,230)||piazza(p,25,110):carro(p,45,220);
   if(!L.guerra||via9||L.arresi[i]||i===2&&L.ally2)return;
   // i ribelli si radunano attorno al municipio: se sei lì vicino escono da quella parte, altrimenti nelle vie intorno a te
   const c=L.casaF[i],vicino=Math.hypot(c.x-p.x,c.z-p.z)<230,q=vicino?{x:c.x,z:c.z,y:suolo(c.x,c.z)}:p,R=AR?lite?18:32:vicino?lite?10:16:6;
   if(nr<R)for(let k=0;k<3;k++)for(let j=0;j<6;j++){const r=ran(vicino?28:40,85);if(fante(q,r,i))break}
   if((vicino||AR)&&L.mezzi.filter(m=>m.fz===i&&m.ai&&!m.rott).length<(AR?lite?6:10:2)&&Math.random()<(AR?.8:.25)){const e=viaVicina(q.x,q.z,40,170,4.5);if(e&&L.libera(e).h>=3&&L.libera(e).w>=2){const s=suE(e,e.l*.4,1);if(Math.hypot(s.x-p.x,s.z-p.z)>35&&!L.mezzi.some(m=>Math.hypot(m.p.x-s.x,m.p.z-s.z)<13))mezzo(AR?['p40','m13','m15','sem','p40'][Math.random()*5|0]:Math.random()<.5?'l6':'ab',s.x,s.z,Math.atan2(-s.tz,s.tx),{fz:i,ai:{}})}}},
  passo(dt){t+=dt;if(!pronte&&L.casaF){pronte=1;L.presidi.forEach((v,i)=>v&&bandiera(i))}for(const b of bandiere){const P=b.te.geometry.attributes.position;for(let i=0;i<P.count;i++){const x=b.b[i*3]+2.3;P.array[i*3+2]=Math.sin(x*1.7-t*5)*.16*x*.5}P.needsUpdate=true}
   if(L.invadi&&(L.invadi.t-=dt)<=0)L.invadi=null;if(!L.guerra)return;
   const vivo=(L.fronti||[]).find(f=>f.on),nem=vivo&&vivo.lati.map(s=>s.fz).filter(k=>k!==io.fz)[0];
   if(L.mg?.ospite?.())return;/* in compagnia i conti li tiene il capo della stanza */if(L.st&&L.perdite[CSE]>=L.st.noi.carri+L.st.noi.uomini)return persa();for(let i=0;i<3;i++){if(L.arresi[i]||i===2&&L.ally2)continue;if(L.totale&&i<2){if(i===0&&L.perdite[0]>=L.soglia(0))resa(0);if(!L.guerra)return;continue}if(i===CSE)continue;/* i soldati del capo non cadono */L.perdite[i]+=dt*(i===nem?6:3);if(L.perdite[i]>=L.soglia(i))resa(i);if(!L.guerra)return}}}}
