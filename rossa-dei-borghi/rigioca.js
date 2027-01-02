// Le battaglie si fanno una dopo l'altra col pulsante Battaglia; da questo elenco se ne può scegliere una qualsiasi. I paesi distrutti tornano in piedi se servono.
import {NOMI} from './campagna.js';
export function creaRigioca({L,store,blocca,msg,mob}){
 let pa=null;
 const chiudi=()=>{if(pa)pa.hidden=true;L.menu=0;blocca?.()},stato=n=>n>1?[1,0,1]:[0,0,0];
 // dalla sesta in poi di Nepi restano solo le macerie
 const rasoSubito=()=>{if(L.raso)return;L.raso=1;store?.set('raso',1);try{L.rasa.subito()}catch(e){console.error('raso',e)}};
 const scegli=n=>{const rifare=n<6&&L.raso||L.atom?.fatti.some(q=>!q.mini);
  if(rifare&&L.mg?.suGuerra&&L.mg.attivo?.()){chiudi();return msg('Non con gli amici collegati','Per ricostruire i paesi il gioco si deve riaprire: esci dalla stanza e scegli la battaglia.',7)}
  if(L.guerra)L.comanda();if(L.finita)L.camp.nuova();L.pross=0;
  if(rifare){store?.set('raso',n>5?1:0);store?.set('crateri',[]);store?.set('stadio',n);store?.set('presidi',stato(n));store?.set('avvia',1);store?.set('tieni',1);pa.innerHTML='<h2>Ricostruisco i paesi…</h2>';try{location.reload()}catch{}return}
  chiudi();if(n>5)rasoSubito();L.stadio=n;store?.set('stadio',n);L.gu.presidi(stato(n));L.comanda()};
 const apri=()=>{if(L.mg?.ospite?.())return msg('Decide chi ha creato la stanza','La battaglia la sceglie il capo della partita.',5);
  if(!pa){const s=document.createElement('style');s.textContent="#rigio{position:fixed;inset:0;margin:auto;width:min(760px,96vw);height:fit-content;max-height:94vh;overflow:auto;background:rgba(14,20,30,.96);color:#fff;border:2px solid #e23b3b;border-radius:14px;padding:12px 14px;z-index:30;font:500 17px 'Barlow Condensed',sans-serif}#rigio[hidden]{display:none}#rigio h2{margin:0 0 2px;font-size:25px;color:#ff8a7a}#rigio p{margin:0 0 9px;line-height:1.25}#rigio .gr{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:7px}#rigio button{min-height:50px;border:0;border-radius:9px;background:#a3241c;color:#fff;font:600 18px 'Barlow Condensed',sans-serif;padding:4px 6px;cursor:pointer}#rigio button.vi{background:#2b7a3c}#rigio button.pe{background:#4a4f58}#rigio button.pr{outline:3px solid #ffd34d}#rigio small{display:block;font-weight:500;font-size:14px;opacity:.92}#rigio .an{width:100%;margin-top:8px;min-height:44px;background:#2b2f38}";document.head.append(s);pa=document.createElement('div');pa.id='rigio';document.body.append(pa);
   addEventListener('keydown',e=>{if(pa.hidden||e.repeat)return;const k=e.key.toLowerCase();if(k=='escape'||k=='z'){e.stopImmediatePropagation();chiudi()}else if(k>='0'&&k<='9'){e.stopImmediatePropagation();scegli(+k||10)}},true)}
  const pr=L.camp.prossima();L.menu=5;pa.hidden=false;try{document.exitPointerLock?.()}catch{}
  pa.innerHTML=`<h2>${L.finita?L.camp.vinte()>5?'Hai vinto la guerra!':'Hai perso la guerra':'Scegli la battaglia'}</h2><p>${L.guerra?'La battaglia in corso si ferma e parte quella che scegli.':L.finita?L.camp.bilancio()+' Scegli da quale battaglia cominciare la guerra nuova.':'Con il pulsante Battaglia le fai una dopo l\'altra. '+L.camp.bilancio()}${mob?'':' Vanno bene anche i tasti da 1 a 9, 0 per la decima.'}</p><div class="gr">${NOMI.map((g,i)=>`<button data-g="${i+1}"${i+1===pr?' class="pr"':L.camp.esiti[i]>0?' class="vi"':L.camp.esiti[i]<0?' class="pe"':''}>${i+1}. ${g[0]}<small>${L.camp.esiti[i]>0?'✓ vinta · ':L.camp.esiti[i]<0?'✗ persa · ':''}${g[1]}</small></button>`).join('')}</div><button class="an">Chiudi</button>`;
  pa.querySelector('.an').onclick=chiudi;pa.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>scegli(+b.dataset.g))};
 let t=0;
 return{apri,scegli,rasoSubito,passo(dt){if(t<0)return;if(!L.pronto)return;t+=dt;if(t>2.5){t=-1;if(store?.get('avvia',0)){store.set('avvia',0);if(!L.guerra)L.comanda()}}}}}
