import assert from 'node:assert/strict';
import {creaRicercato} from './ricercato.js';
const rete={percorso:(a,b)=>[{x:b.x,z:b.z}],libero:()=>true,stradaVicina:(x,z)=>({x,z,yaw:0})};
const caserme=[{nome:'Nepi',corpo:'carabinieri',x:0,z:0,posti_auto:[{x:0,z:0}],rilascio:{x:1,z:2}}];
const g={x:100,z:0,yaw:0,velocita:20,mezzo:' auto',nascosto:false};
function test(){let s=creaRicercato({rete,caserme,seme:12});let ev=[];for(let i=1;i<=5;i++){s.segnala('eccesso_velocita',{...g,visto:true});assert.equal(s.stato().stelle,i);}
ev.push(...s.aggiorna(1,g));assert(ev.some(e=>e.tipo==='posto_di_blocco'&&Math.hypot(e.x-g.x,e.z-g.z)>=250));
let down=[];for(let i=0;i<600;i++){let e=s.aggiorna(1,{...g,nascosto:true});down.push(...e.filter(e=>e.tipo==='stella_giu').map(e=>e.stelle));for(let u of s.unita())assert([u.x,u.z,u.yaw,u.velocita].every(Number.isFinite));}assert.deepEqual(down,[4,3,2,1,0]);
s.aggiorna(1,{x:NaN,z:Infinity});return s.unita();}
assert.deepEqual(test(),test());
const s=creaRicercato({rete,caserme});s.segnala('furto_auto',{x:0,z:0,visto:true});let ev=[];for(let i=0;i<5;i++)ev.push(...s.aggiorna(1,{x:0,z:0,mezzo:'piedi',velocita:0}));assert(ev.some(e=>e.tipo==='arrestato'&&e.multa===0));console.log('Ricercato: salita, discesa, blocco fuori vista, arresto, 600 s, determinismo e numeri finiti OK.');

// Griglia ortogonale di strade larghe, percorso a incroci.
const snap=v=>Math.round(v/60)*60;
const grid={libero:(x,z)=>Math.abs(x-snap(x))<6||Math.abs(z-snap(z))<6,
 stradaVicina(x,z){return Math.abs(x-snap(x))<Math.abs(z-snap(z))?{x:snap(x),z,yaw:0}:{x,z:snap(z),yaw:0};},
 percorso(a,b){const A=this.stradaVicina(a.x,a.z),B=this.stradaVicina(b.x,b.z),I={x:snap(A.x),z:snap(A.z)},J={x:snap(B.x),z:snap(B.z)};return [A,I,{x:I.x,z:J.z},J,B];}};
const patrol=creaRicercato({rete:grid,caserme,seme:12});let movement=0,prev=null;
for(let i=0;i<600;i++){patrol.aggiorna(1,{x:300,z:0,velocita:0});let u=patrol.unita()[0];if(prev&&u.id===prev.id)movement+=Math.hypot(u.x-prev.x,u.z-prev.z);prev=u;}
assert(movement>100,'Pattuglia in servizio deve percorrere la griglia');console.log('Pattuglia in griglia dopo 10 minuti: '+Math.round(movement)+' m percorsi.');

