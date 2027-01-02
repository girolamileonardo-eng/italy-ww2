// Leolandia e Gugghiland: case e arredi di ChatGPT montati da Antigravity (ext/gemini-citta-nuove.js),
// messi sui posti che il gioco aveva già scelto, con gli stessi livelli di dettaglio dei palazzi.
import {montaCitta} from './ext/gemini-citta-nuove.js';
export function monta({W,q,citta,lotti,vie,libero,quota,addSol,occ,tinte}){
 const C=montaCitta({W,citta,lotti,vie,quota,libero,lite:q.lite,addSol:(p,h)=>addSol(p,quota((p[0][0]+p[2][0])/2,(p[0][1]+p[2][1])/2)+h)});
 // facciate pastello diverse, come nei borghi di montagna colorati
 if(tinte)C.lista.forEach((v,i)=>{if(v.tipo=='casa')v.c=tinte[(i*5+(i/7|0))%tinte.length]});
 for(const v of C.lista)if(v.tipo=='arredo')occ.push([v.x,v.z,1.2]);
 let cx=0,cz=0,R=0;for(const l of lotti){cx+=l.x/lotti.length;cz+=l.z/lotti.length}for(const l of lotti)R=Math.max(R,Math.hypot(l.x-cx,l.z-cz));
 const v0=W.vista,vd=q.lite?1100:1800;let rasa=0;(W.rase??=[]).push((x,z,r)=>{if(Math.hypot(x-cx,z-cz)<(r<400?r*.35:300))rasa=1});W.vista=(c,modo)=>{v0?.(c,modo);const on=!rasa&&Math.hypot(c.x-cx,c.z-cz)<R+vd;C.gruppo.visible=on;if(on)C.vista(c)};(W.cittaBelle??={})[citta]=C;return C}
