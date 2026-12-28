// Uso: creaCarburante({distributori,seme}); registra il mezzo, consuma a ogni passo.
// inizia(id,distributore,{soldi}) avvia il rifornimento; aggiorna emette litri/kWh e costo da addebitare.
// In assenza di portafoglio si assume saldo zero; il primo 25% resta sempre accessibile.
const DATI={utilitaria:[42,15,'benzina'],suv:[65,14,'diesel'],sportiva:[75,18,'benzina'],furgone:[70,13,'diesel'],autobus:[250,11,'diesel'],camion:[400,13,'diesel'],moto:[16,16,'benzina'],elettrica:[65,15,'elettrica'],barca:[150,10,'benzina'],aereo:[1800,65,'cherosene'],elicottero:[680,42,'cherosene'],berlina:[55,15,'benzina']};
const PREZZI={benzina:1.75,diesel:1.68,elettrica:.42,cherosene:1.40};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a));
const norm=v=>String(v??'').toLowerCase();
export function creaCarburante({distributori=[],seme=1}={}){
 const mezzi=new Map(),eventi=[],attivi=new Map();
 function registra(id,tipoMezzo,alimentazione){
  if(mezzi.has(id))return false;const tipo=norm(tipoMezzo),d=DATI[tipo]||DATI.berlina;const a=norm(alimentazione||d[2]);if(!Object.hasOwn(PREZZI,a))return false;
  const cap=a==='elettrica'?(tipo==='autobus'?320:tipo==='camion'?500:tipo==='moto'?12:tipo==='suv'?85:65):d[0];
  mezzi.set(id,{cap,vel:d[1],a,liv:1,inRiserva:false});return true;
 }
 function consuma(id,dt,{velocita=0,gas=0}={}){
  const m=mezzi.get(id);if(!m||!Number.isFinite(dt)||dt<=0||attivi.has(id))return;
  const v=clamp(Math.abs(velocita),0,180),g=clamp(gas,0,1);
  m.liv=Math.max(.05,m.liv-dt/2400*(.06+.55*clamp(v/m.vel,0,2)+.70*g));
  if(m.liv<=.05&&!m.inRiserva){m.inRiserva=true;eventi.push({tipo:'riserva',id,livello:m.liv});}
 }
 function livello(id){return mezzi.get(id)?.liv??1;}
 function riserva(id){return !!mezzi.get(id)?.inRiserva;}
 function autonomiaKm(id){const m=mezzi.get(id);return m?Math.max(0,(m.liv-.05)*2400*m.vel/1000):0;}
 function compatibile(d,a){const t=d?.alimentazione??d?.tipo??d?.tipi;return Array.isArray(t)?t.includes(a):t===a;}
 function piuVicino(x,z,a){let best=null,min=Infinity;if(!Number.isFinite(x)||!Number.isFinite(z))return null;for(const d of distributori){if(!compatibile(d,a)||!Number.isFinite(d.x)||!Number.isFinite(d.z))continue;const dist=Math.hypot(x-d.x,z-d.z);if(dist<min){min=dist;best=d;}}return best;}
 function inizia(id,d,opzioni={}){
  const m=mezzi.get(id);if(!m||!compatibile(d,m.a)||attivi.has(id)||m.liv>=1)return false;
  const prezzo=Number.isFinite(d.prezzo)&&d.prezzo>0?d.prezzo:PREZZI[m.a];
  const soldi=Number.isFinite(opzioni.soldi)?Math.max(0,opzioni.soldi):Number.isFinite(d.soldi)?Math.max(0,d.soldi):0;
  attivi.set(id,{m,prezzo,soldi});eventi.push({tipo:'rifornimento_iniziato',id,alimentazione:m.a});return true;
 }
 function ferma(id){if(!attivi.delete(id))return false;eventi.push({tipo:'interrotto',id,livello:livello(id)});return true;}
 function aggiorna(dt){
  if(Number.isFinite(dt)&&dt>0)for(const [id,s] of attivi){
   const m=s.m,prima=m.liv;
   const gratuito=Math.max(0,.25-prima),pagabile=s.soldi/(m.cap*s.prezzo);
   let dose=dt/8;
   if(m.a==='elettrica'){const rapida=Math.max(0,.8-prima);const t=Math.min(dt,rapida/(.8/20));dose=t*.8/20+(dt-t)*.012;}
   const inc=Math.min(1-prima,dose,gratuito+pagabile);
   if(inc>0){const costo=Math.min(s.soldi,Math.max(0,inc-gratuito)*m.cap*s.prezzo);s.soldi-=costo;m.liv=Math.min(1,prima+inc);if(m.liv>.05)m.inRiserva=false;eventi.push({tipo:'litri',id,litri:m.a==='elettrica'?0:inc*m.cap,kwh:m.a==='elettrica'?inc*m.cap:0,costo,livello:m.liv});}
   if(m.liv>=1-1e-8){m.liv=1;attivi.delete(id);eventi.push({tipo:'pieno',id,livello:1});}
   else if(inc<=1e-10||s.soldi<=1e-9&&m.liv>=.25-1e-8)ferma(id);
  }return eventi.splice(0);
 }
 return {registra,consuma,livello,autonomiaKm,riserva,fattoreVelocita:id=>riserva(id)?.85:1,piuVicino,inizia,aggiorna,ferma};
}

