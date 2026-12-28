import {creaMissioni} from './missioni.js';
const elenco=[
 {titolo:'A',da:'A',a:'B',mezzo:'auto',premio:100},
 {titolo:'B',da:'B',a:'C',mezzo:'auto',premio:200},
 {titolo:'C',da:'A',a:'C',mezzo:'barca',premio:150},
 {titolo:'D',da:'A',a:'Z',mezzo:'auto',premio:150},
 {titolo:'E',da:'A',a:'C',mezzo:'piedi',premio:60}
];
const luoghi={A:{x:0,z:0,r:10},B:{x:1000,z:0,r:10},C:{x:0,z:1000,r:10}};
const pos=(x,z,mezzo='auto',danni=0,velocita=0)=>({x,z,mezzo,danni,velocita});
export function provaMissioni(reale){
 const log=[];function check(x,s){if(!x)throw Error(s);log.push('OK '+s);}
 const m=creaMissioni(elenco,luoghi);
 check(JSON.stringify(m.disponibili(0,0))==='[0,2,4]','disponibilità per luogo e serie');
 check(!m.inizia(1)&&!m.inizia(3)&&m.inizia(0)&&!m.inizia(2),'blocco progressione e missione attiva');
 check(m.aggiorna(0,pos(0,0,'barca')).join()==='partenza','partenza, mezzo errato');
 check(!m.aggiorna(.1,pos(0,0,'auto',0,10)).includes('raccolto'),'raccolta solo a bassa velocità');
 check(m.aggiorna(.1,pos(0,0,'sportiva',.2)).includes('raccolto'),'raccolta con alias e danno iniziale');
 m.aggiorna(.5,pos(300,0,'auto',.5));m.aggiorna(.5,pos(400,0,'auto',.1));
 check(Math.abs(m.stato().attiva.danniCarico-.3)<1e-8,'danni incrementali, riparazione non restituisce premio');
 const snapshot=m.salva(),restore=creaMissioni(elenco,luoghi);
 check(restore.carica(JSON.stringify(snapshot))&&restore.stato().attiva.fase==='raccolto','salvataggio e ripresa');
 check(!restore.aggiorna(.5,pos(1000,0,'barca')).includes('consegnato'),'consegna con mezzo errato negata');
 check(restore.aggiorna(.5,pos(1000,0,'auto',.1)).includes('consegnato')&&restore.stato().ultimo.premio===76,'premio ridotto a 76');
 check(restore.aggiorna(1,pos(1000,0)).length===0,'premio non ripetibile');
 check(restore.disponibili(1000,0).includes(1)&&!restore.inizia(0),'sblocco successiva');
 check(restore.inizia(1)&&restore.annulla()&&restore.stato().ultimo.esito==='annullata'&&restore.inizia(1),'annullamento e riprova');
 check(restore.aggiorna(9999,pos(1000,0)).includes('fallita')&&restore.stato().ultimo.motivo==='tempo','scadenza');
 check(!restore.carica({versione:1,completate:[1]}),'caricamento progressione invalida respinto');
 check(restore.inizia(2)&&restore.aggiorna(0,pos(0,0,'yacht')).includes('raccolto'),'catena barca e alias');
 check(restore.aggiorna(1,pos(0,500,'yacht',1)).includes('fallita'),'carico distrutto');
 check(restore.inizia(4)&&restore.aggiorna(0,pos(0,0,null)).includes('raccolto'),'missione a piedi');
 check(restore.aggiorna(1,pos(0,1000,null)).includes('consegnato'),'consegna a piedi');
 const t=creaMissioni(elenco,luoghi);
 check(t.stato().elenco[0].limite<t.stato().elenco[4].limite,'tempo dipendente dal mezzo');
 check(t.aggiorna(-1,{}).length===0&&!t.carica('non JSON'),'input non validi');
 if(reale){
   const nomi=[...new Set(reale.flatMap(x=>[x.da,x.a]))];
   const p=Object.fromEntries(nomi.map((k,i)=>[k,{x:i*1000,z:i*500,r:35}]));
   const q=creaMissioni(reale,p);let n=0;
   for(let i=0;i<reale.length;i++){
     const x=reale[i];if(!q.inizia(i))throw Error('missione reale bloccata '+i);
     if(!q.aggiorna(0,{...p[x.da],mezzo:x.mezzo,velocita:0,danni:0}).includes('raccolto'))throw Error('raccolta '+i);
     if(!q.aggiorna(1,{...p[x.a],mezzo:x.mezzo,velocita:0,danni:0}).includes('consegnato'))throw Error('arrivo '+i);
     if(q.stato().ultimo.premio!==x.premio)throw Error('premio '+i);n++;
   }
   check(q.stato().completate.length===n,'tutte le '+n+' missioni Muse completabili con coordinate di prova');
 }
 return log;
}

