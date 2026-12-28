# Interni dei locali — La Rossa dei Borghi (contributi/muse)

Otto interni camminabili in un gruppo unico a `(0,-600,-1500)`, invisibile fuori,
costruiti pigri alla prima entrata, massimo 3 in memoria (LRU con dispose di
geometrie, materiali e texture alla rimozione). Stessi agganci della stazione.

## File

- `interni-locali.js` — modulo completo (8 gruppi attivi)
- `interni-locali.stage2.js` / `.stage4.js` / `.stage6.js` — stesso file, solo i
  primi 2/4/6 gruppi attivi; gli altri tipi ricadono su ALIMENTARI (stage4/6) o
  sul primo gruppo disponibile BAR (stage2), mai errori
- `prova-interni.html` — pulsante per ogni insegna, demo cella/lettino, demo
  compra, WASD/mouse/E; i pupazzi esistono solo qui
- `foto-interni/` — 18 foto (2 per locale, caserma e pronto soccorso distinti),
  render software con colori veri di materiali/vertici e pattern delle texture
  canvas campionati sulle UV; nessuna foto bianca (bianco piatto max 4,6%)

## API

```js
import {costruisciInterni} from './interni-locali.js';
const S = costruisciInterni({W, L, io, msg, mob, K}); // -> L.interni
S.entra({tipo, nome, colore, uscita:{x,y,z,a}}); // tipo insegna maiuscolo
                                                   // o CASERMA / PRONTO SOCCORSO;
                                                   // sconosciuto -> ALIMENTARI
S.su          // null fuori; dentro {tipo,nome,x,z,y,gruppo}
S.gruppo      // gruppo unico (0,-600,-1500)
S.passo(dt,mx,my) / S.camera(C) / S.testo() / S.usa()  // come stazione
S.esci()      // riporta a uscita (io.x/y/z, angolo L.cy); si esce anche a piedi
              // varcando la porta, che si apre avvicinandosi (maniglia, campanello)
S.compra      // hook facoltativo: al bancone chiama S.compra(tipo,nome);
              // senza hook solo messaggio. Mai soldi/salute scalati dal modulo
S.cella()     // parte dentro la cella della caserma; porta a sbarre apribile
S.lettino()   // parte sul lettino del pronto soccorso; porta visita apribile
S.muto        // suoni generati WebAudio (caffè, campanello, attrezzi, monitor)
S.inMemoria() // chiavi dei locali in cache LRU (max 3)
```

Persone: niente pupazzi nel modulo. Righe `L.F.strati.interni` nel formato
stazione `[tipo,x,y,z,dir,riga,null,1]` (y=-600, z=-1500+locale): commesso
dietro il banco + 1-4 clienti con movimenti piccoli, mai dentro i mobili né
addosso al giocatore; svuotate all'uscita.

Tipi: BAR, GELATERIA · FORNO, PIZZERIA · ALIMENTARI, MACELLERIA, FIORI,
TABACCHI, EDICOLA · FARMACIA, PARRUCCHIERE · ABBIGLIAMENTO, CERAMICHE,
ELETTRONICA, CARTOLERIA, FERRAMENTA, ARMERIA, NEGOZIO · OFFICINA · BANCA,
POSTE · CASERMA, PRONTO SOCCORSO. Varianti di merce, colori e insegna interna
per insegna. Misure 8×10 … 12×14 m, soffitto 3,2-3,5 m, porte 2,1 m, banconi
1,1 m. Vetrina con fondale strada finto (marciapiede, strada, case, alberi,
auto parcheggiata). Luce propria (emisferica + 2 puntuali, niente ombre),
leggibile anche di notte. Nessun marchio/stemma/persona reale.

Pezzi approvati montati, non rifatti: `gemini/stazione.js` bar_stazione (BAR/
GELATERIA), edicola (EDICOLA), biglietteria (BANCA/POSTE); `gemini/aeroporto.js`
banco_checkin (accoglienza CASERMA/PRONTO SOCCORSO), negozio (NEGOZIO/
ELETTRONICA). Texture canvas da `muse/insegne.js` (insegna interna) e
`muse/dettagli.js` (vetrina). `muse/soccorsi-modelli.js` non importato:
l'ambulanza esportata costa 186 draw call, fuori budget in un interno.

## Peso per locale (misurato in Node con three vero)

Budget: max 45.000 triangoli, 40 draw call, lite (`K.lite`) max 20.000;
texture canvas del modulo max 4 per locale (≤1024, `willReadFrequently:true`):
pavimento, muro, insegna, vetrina. I modelli Gemini montati portano 3 texture
proprie in più, dichiarate in tabella.

| Tipo | Misure m | Triangoli | Draw call | Tri lite | Texture modulo (+modello) |
|---|---|---|---|---|---|
| BAR | 8×10×3.2 | 14.066 | 16 | 10.544 | 4 (+3 modello) |
| GELATERIA | 8×10×3.2 | 15.349 | 16 | 11.110 | 4 (+3 modello) |
| FORNO | 8×10×3.2 | 19.035 | 12 | 9990 | 4 (+0 modello) |
| PIZZERIA | 8×10×3.2 | 16.947 | 12 | 10.898 | 4 (+0 modello) |
| ALIMENTARI | 10×12×3.3 | 14.222 | 12 | 9500 | 4 (+0 modello) |
| MACELLERIA | 10×12×3.3 | 15.318 | 12 | 9336 | 4 (+0 modello) |
| FIORI | 10×12×3.3 | 23.066 | 12 | 15.320 | 4 (+0 modello) |
| TABACCHI | 10×12×3.3 | 15.422 | 12 | 10.340 | 4 (+0 modello) |
| EDICOLA | 10×12×3.3 | 12.866 | 16 | 9404 | 4 (+3 modello) |
| FARMACIA | 8×10×3.2 | 13.822 | 12 | 8876 | 4 (+0 modello) |
| PARRUCCHIERE | 8×10×3.2 | 12.886 | 12 | 9172 | 4 (+0 modello) |
| ABBIGLIAMENTO | 10×12×3.3 | 8218 | 12 | 5976 | 4 (+0 modello) |
| CERAMICHE | 10×12×3.3 | 13.842 | 12 | 9888 | 4 (+0 modello) |
| ELETTRONICA | 10×12×3.3 | 10.098 | 16 | 7992 | 4 (+3 modello) |
| CARTOLERIA | 10×12×3.3 | 8922 | 12 | 6432 | 4 (+0 modello) |
| FERRAMENTA | 10×12×3.3 | 9306 | 12 | 6912 | 4 (+0 modello) |
| ARMERIA | 10×12×3.3 | 8014 | 12 | 6196 | 4 (+0 modello) |
| NEGOZIO | 10×12×3.3 | 9890 | 16 | 8072 | 4 (+3 modello) |
| OFFICINA | 12×14×3.5 | 9582 | 12 | 8580 | 4 (+0 modello) |
| BANCA | 10×12×3.4 | 14.054 | 16 | 8816 | 4 (+3 modello) |
| POSTE | 10×12×3.4 | 13.866 | 16 | 8652 | 4 (+3 modello) |
| CASERMA | 12×14×3.4 | 8898 | 17 | 7092 | 4 (+3 modello) |
| PRONTO SOCCORSO | 12×14×3.4 | 8770 | 18 | 7660 | 4 (+3 modello) |

Merce vera 3D (bottiglie, pane, scatole etichettate, frutta, vestiti, attrezzi,
vasi, giornali…) unita per materiale in 3 mesh (solido/basico/vetro) più
piani texturizzati, porta e modello montato: 12-18 draw call totali.
AO per vertice verso il pavimento e ombreggiatura per normale; mai bianco piatto.

## Controlli eseguiti (harness Node, three 0.160.1 vero)

- Entra/esci per tutte le 23 insegne + CASERMA/PRONTO SOCCORSO + tipo
  sconosciuto/minuscolo/null: zero errori, uscita ripristinata esatta
  (x/y/z/angolo), righe persone svuotate, gruppo spento.
- Autopilota waypoint spawn → bancone → porta per ogni locale: nessun incastro;
  spinta contro pareti e bancone: nessuna penetrazione; uscita a piedi dalla
  porta verificata; cella → corridoio → accoglienza → strada e lettino →
  sala visita → attesa → strada a piedi, porte apribili.
- `usa` al bancone: hook `S.compra(tipo,nome)` chiamato, senza hook solo
  messaggio; soldi e salute invariati in entrambi i casi.
- Persone: formato righe stazione, clienti mai dentro i mobili dopo 3 s di
  movimento; commesso dietro il banco.
- 30 entrate/uscite a rotazione su tutti i tipi: cache sempre ≤3 locali,
  geometrie/materiali/texture vivi non crescono (36-41 mesh a regime a seconda
  dei 3 locali in cache), dispose alla rimozione LRU.
- `dt=0`, `dt=1`, `dt` negativo/NaN: posizioni finite. `mob=true`: testo senza
  prefisso «E:». Lite: percorso completo e triangoli sotto budget per tutti.
- Stage 2/4/6: tipi fuori stage ricadono su ALIMENTARI/BAR senza errori,
  percorso e cella/lettino senza errori.
- 18 foto guardate una a una (contatti): corretti camera dentro i mobili
  (banca/forno/bar), manichini a uovo, macchie d'olio enormi, cartello
  corridoio fluttuante, cordoni a punti, sacchi di farina a uovo; bianco
  piatto residuo max 4,6% (farmacia, scaffali bianchi voluti).

## Difetti onesti / non verificato

- Foto = render software: colori materiali/vertici veri e pattern texture
  approssimati sulle UV; nel browser le texture canvas (insegna con nome,
  vetrina, pavimento, intonaco) e le mappe dei modelli Gemini si vedono per
  intero. Il bancone Gemini del bar è chiaro di suo: in foto sembra più bianco
  che nel browser con le sue texture.
- Non verificato nel browser vero (fps, console, audio): suoni WebAudio
  generati e leggeri, mai provati su un dispositivo; la voce/qualità dipende
  dal browser. Montaggio nel gioco (aggancio porte dei negozi in strada,
  economia `S.compra`) è di Leonardo/altro sviluppatore.
- Il nome sull'insegna interna è quello della prima costruzione del locale in
  cache: rientrando con un nome diverso finché è in memoria (max 3) l'insegna
  resta la prima; il messaggio di benvenuto usa sempre il nome nuovo.
- I clienti si muovono in un raggio piccolo attorno alla loro ancora e si
  fermano se il giocatore è vicino; non c'è evitamento reciproco tra clienti.
