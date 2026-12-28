// Andamento della guerra: le perdite salgono su tutto il fronte, a 800 un comune si arrende e l'esercito di Castel Sant'Elia lo occupa.
// Castel Sant'Elia vince sempre: le sue perdite salgono piano e non arrivano mai alla resa.
import * as THREE from 'three';
export const RESA=800;
const CSE=1;
export function creaGuerra(o){const{L,FZ,io,grp,terra,suolo,msg,suono,mob,nuovo,metti,mezzo,togli,vai,viaVicina,suE,spingi,ran,pos,store}=o;
 L.arresi=[0,0,0];L.invadi=null;const bandiere=[];let t=0;
 const inGara=i=>i!==CSE&&!L.arresi[i];
 const bandiera=i=>{const f=L.casaF?.[i];if(!f)return;const g=new THREE.Group(),c=document.createElement('canvas');c.width=512;c.height=320;const x=c.getContext('2d');x.fillStyle=FZ[CSE].h;x.fillRect(0,0,512,320);x.fillStyle='#fff';x.fillRect(0,118,512,84);x.fillStyle='#14421f';x.textAlign='center';x.font='800 52px "Barlow Condensed",sans-serif';x.fillText('CASTEL SANT\'ELIA',256,178);
  const m=new THREE.CanvasTexture(c);m.colorSpace=THREE.SRGBColorSpace;const palo=new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,11,8),new THREE.MeshStandardMaterial({color:0xd8d8d8,metalness:.6,roughness:.4}));palo.position.y=5.5;
  const te=new THREE.Mesh(new THREE.PlaneGeometry(4.6,2.9,10,1),new THREE.MeshStandardMaterial({map:m,side:2,roughness:.9}));te.position.set(2.35,9.3,0);g.add(palo,te);
  const p={x:f.x+Math.sin(f.a||0)*7,z:f.z+Math.cos(f.a||0)*7};spingi(p,.6,suolo(p.x,p.z)+.5);g.position.set(p.x,terra(p.x,p.z),p.z);grp.add(g);bandiere.push({g,te,b:te.geometry.attributes.position.array.slice()})};
 const azzera=()=>{L.arresi=[0,0,0];L.invadi=null;for(const b of bandiere.splice(0))grp.remove(b.g)};
 const resa=i=>{L.arresi[i]=1;L.perdite[i]=RESA;L.invadi={i,t:120};bandiera(i);
  for(const n of L.omini)if(n!==io&&n.fz===i){n.tg=null;n.mira=0;n.via=1}
  for(const m of L.mezzi.slice())if(m.fz===i&&m.guida!==io&&!m.rott)togli(m);
  for(const f of L.fronti||[])if(f.lati.some(s=>s.fz===i)){f.on=0;for(const n of L.omini)if(n.sch===f)n.via=1;for(const m of L.mezzi.slice())if(m.sch===f&&m.guida!==io)togli(m)}
  L.ost[i]=0;suono('clacson',0,1);setTimeout(()=>suono('clacson',0,1),500);
  const fine=!L.arresi.some((a,k)=>inGara(k)),come=mob?'Tocca Fronte per entrare in paese con l\'esercito.':'Premi N per entrare in paese con l\'esercito.';
  if(fine){L.guerra=0;L.trad=0;L.ost=[0,0,0];for(const n of L.omini)if(n.sch)n.via=1;for(const m of L.mezzi.slice())if(m.sch&&m.guida!==io)togli(m);if(io.fz===CSE)io.soldi+=5000;
   msg('VITTORIA DI CASTEL SANT\'ELIA!',FZ[i].n+' chiede la resa: la guerra è finita e i tre comuni sono nostri. '+come,12)}
  else msg(FZ[i].n.toUpperCase()+' CHIEDE LA RESA!',RESA+' caduti: Castel Sant\'Elia invade il paese. '+come,10)};
 // colonna che entra in paese: carri sulla strada, fanteria intorno a te
 const sfila=(m,e)=>{m.ai={e,s:e.l*.4,dir:Math.random()<.5?1:-1,sfila:1};m.v=3};
 const carro=(p,a,b)=>{const e=viaVicina(p.x,p.z,a,b,4.5);if(!e)return;if(L.libera(e).h<3||L.libera(e).w<2)return;const s=suE(e,e.l*.4,1);if(L.mezzi.some(m=>Math.hypot(m.p.x-s.x,m.p.z-s.z)<13))return;const m=mezzo(['l6','m13','ab','m15'][Math.random()*4|0],s.x,s.z,Math.atan2(-s.tz,s.tx),{fz:CSE,ai:{}});sfila(m,e);return m};
 const fante=(p,r)=>{const a=ran(0,6.28),q={x:p.x+Math.cos(a)*r,z:p.z+Math.sin(a)*r};spingi(q,.5,suolo(q.x,q.z)+.5);if(Math.abs(terra(q.x,q.z,p.y+1)-p.y)>4)return;return metti(nuovo({fz:CSE,arm:1,x:q.x,z:q.z,y:terra(q.x,q.z,p.y+1),yaw:a,yw:ran(0,6.28),mira:0}))};
 const entra=i=>{const f=L.casaF[i];L.invadi=null;vai({x:f.x,z:f.z,a:f.a});const p=pos();for(let k=0;k<16;k++)fante(p,ran(5,22));for(let k=0;k<6;k++)carro(p,12,150);msg(FZ[i].n+' è occupata','L\'esercito di Castel Sant\'Elia è entrato in paese.',6)};
 return{resa,azzera,entra,
  // presidio: chi sta in un paese arreso trova i nostri soldati e i nostri carri di pattuglia
  presidio(i,p,ns,nt){if(ns<10)for(let k=0;k<2;k++)fante(p,ran(28,75));if(nt<3&&Math.random()<.5)carro(p,45,220)},
  passo(dt){t+=dt;for(const b of bandiere){const P=b.te.geometry.attributes.position;for(let i=0;i<P.count;i++){const x=b.b[i*3]+2.3;P.array[i*3+2]=Math.sin(x*1.7-t*5)*.16*x*.5}P.needsUpdate=true}
   if(L.invadi&&(L.invadi.t-=dt)<=0)L.invadi=null;if(!L.guerra)return;
   const vivo=(L.fronti||[]).find(f=>f.on),nem=vivo&&vivo.lati.map(s=>s.fz).filter(k=>k!==io.fz)[0];
   for(let i=0;i<3;i++){if(L.arresi[i])continue;if(i===CSE){L.perdite[i]=Math.min(L.perdite[i]+dt*.3,RESA*.45);continue}L.perdite[i]+=dt*(i===nem?2.4:1.15);if(L.perdite[i]>=RESA)resa(i);if(!L.guerra)return}}}}
