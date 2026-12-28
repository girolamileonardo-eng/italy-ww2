# Metropolitana: specifiche complete per Muse

Obiettivo: il giocatore scende le scale a piedi, passa i tornelli, aspetta in banchina, sale sul treno, viaggia, scende alla fermata che vuole e risale in strada. Tutto in prima persona, tutto in un solo file.

## File
- Parti da una copia di `rossa-dei-borghi/metro.js` (quella attuale, funzionante) e salvala come `contributi/muse/metro.js`. Nella copia cambia solo l'import: `'./geo.js'` diventa `'../../geo.js'`.
- Prova con `contributi/muse/prova-metro.html` (già pronta, non modificarla). Avvia `python3 -m http.server` nella cartella `rossa-dei-borghi` e apri `http://localhost:8000/contributi/muse/prova-metro.html`. Lì c'è il terreno piatto, i tasti e gli stessi agganci del gioco. Con `?file=../../metro.js` vedi la versione vecchia.
- Non toccare nessun altro file.

## Da tenere com'è
`posto`, `FE` (le 3 fermate), il calcolo di `P`, `Y`, `at(s,o)`, la galleria, e l'ingresso in superficie con `f.ux`, `f.uz`, `f.a`, `LU.push`, `addSol`.
`at(s,o)` dà il punto lungo la linea: `s` metri lungo il binario, `o` metri di lato (positivo = banchina), più la direzione `tx,tz`. La linea può curvare: costruisci ogni pezzo diritto e poi piegalo con questa funzione, così non restano fessure.

```js
// geometria diritta: x lungo il binario, y in alto, z di lato -> piegata lungo la linea attorno a s0
const piega=(g,s0)=>{const p=g.attributes.position,q0=at(s0);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),q=at(s0+x,z);p.setXYZ(i,q.x,q0.y+y,q.z)}g.computeVertexNormals();return g};
```
I pezzi lunghi vanno suddivisi ogni 2 metri lungo x.

## Agganci col gioco (nomi obbligatori, su `L.metro`)
| Nome | Cosa fa |
|---|---|
| `su` | `null` in strada, un oggetto quando il giocatore è sottoterra |
| `FE`, `via`, `len`, `s`, `Y` | come adesso |
| `vicino()` | indice della fermata vicina, oppure -1 (come adesso) |
| `entra(i)` | NUOVA: il gioco la chiama quando premi E all'ingresso i. Porta il giocatore in cima alle scale della fermata i |
| `usa()` | NUOVA: tasto E mentre sei sottoterra |
| `testo()` | la scritta in basso: "E: sali sul treno", "E: esci in strada"... oppure '' |
| `passo(dt,mx,my)` | a ogni fotogramma. `mx` destra/sinistra, `my` avanti/indietro, da -1 a 1. Restituisce true se il giocatore è sottoterra, false se è in strada |
| `camera(C)` | posiziona la telecamera in prima persona a 1,65 m dal pavimento |

Direzione dello sguardo: `L.cy` (orizzontale) e `L.cp` (verticale); le muove già il gioco. Avanti è `(cos(L.cy), -sin(L.cy))` nel piano x,z; destra è `(sin(L.cy), cos(L.cy))`.
A ogni passo aggiorna `io.x, io.y, io.z, io.yaw`. Per uscire usa la funzione `esci` che c'è già. Se `io.hp<=0`: `su=null`, `G.visible=false`, restituisci false.
La parte sottoterra sta tutta nel gruppo `G`, visibile solo quando `su` non è null.

## Pianta di ogni stazione (metri; x lungo il binario, z di lato, y dal piano del ferro)
- Binario: asse a z=0. Rotaie a z=±0,72. Fossa da z=-1,6 a z=1,55, profonda 1 m sotto la banchina.
- Banchina: da x=-34 a x=34, da z=1,55 a z=7,5, pavimento a y=1,00. Striscia gialla a rilievo larga 0,40 m a 0,5 m dal bordo.
- Parete dietro il binario a z=-3,2. Parete dietro la banchina a z=7,5. Volta fino a y=5,2.
- Atrio: da x=-9 a x=9, da z=10,5 a z=18, pavimento a y=4,4, soffitto a y=7,8.
- Scala 1, dalla banchina all'atrio: larga 3 m, passa in un varco della parete a z=7,5, da x=-1,5 a x=1,5. 20 gradini da 17 cm.
- Tornelli: fila di 4 a z=13, con passaggi da 0,9 m. Il tornello si apre da solo quando arrivi.
- Scala 2, dall'atrio alla strada: larga 3 m, da x=9 verso x=21, sale di 6 m, 36 gradini con un pianerottolo a metà. In cima luce chiara del giorno. `entra(i)` parte da lì; quando ci torni compare "E: esci in strada".

## Camminare
Velocità 3,2 m/s, 5,5 con shift (`K.shift`). Niente libreria fisica: una lista di rettangoli calpestabili `{x0,x1,z0,z1,y}` e di rampe `{x0,x1,z0,z1,y0,y1,asse}` nel sistema della stazione. Muovi prima x e poi z; se il punto nuovo non è in nessuna zona, annulla solo quell'asse: così scivoli lungo i muri. Raggio del corpo 0,3 m. Dalla banchina non si cade nella fossa.

## Il treno
- 3 carrozze lunghe 17 m, larghe 2,80 m, pavimento a y=1,00, passaggio aperto fra una e l'altra. Tre porte doppie per lato, larghe 1,40 m, a x=-5,5, 0, 5,5 di ogni carrozza.
- Un treno passa da solo in ogni direzione. Il giocatore non aspetta mai più di 20 secondi.
- Fasi: `arriva` (frena dolcemente e si ferma al centro) -> `aperte` (le ante scorrono in 1 s, restano aperte 10 s) -> `chiude` (3 bip, 1 s) -> `viaggia` (accelera 1,2 m/s², massimo 22 m/s) -> fermata dopo. Ai capolinea inverte la direzione.
- Sali e scendi camminando attraverso le porte aperte, senza premere tasti. Dentro cammini liberamente mentre il treno va: la posizione del giocatore si calcola nel sistema della carrozza.
- Se le porte si chiudono sei dentro o fuori, mai a metà: spingi il giocatore dal lato più vicino.
- Se sei dentro, il pavimento segue la linea e la telecamera gira con la carrozza.
- Annunci con `msg(titolo,testo,secondi)`: "Prossima fermata: ..." e "Aeroporto dei Tre Comuni, si scende a destra".

## Aspetto: qui si decide se è bella
Deve sembrare una metropolitana moderna vera, non un giocattolo.
- Ogni superficie grande ha una texture disegnata su canvas 512x512, ripetuta, con sporco e piccole differenze: piastrelle bianche 20x10 cm con fughe grigie, pavimento in graniglia, cemento con casseri, acciaio spazzolato, gradini in granito. Mai tinte piatte.
- Materiali `MeshStandardMaterial`: piastrelle roughness 0,35; graniglia 0,5; acciaio metalness 0,8 roughness 0,4; plastica dei sedili 0,6. Colori spenti: bianco sporco #d9d6cf, grigio #6b6e72, rosso scuro #8e2a2a, giallo #d9a520.
- Luce: sottoterra non arriva il sole. Usa una `HemisphereLight` dentro `G` (bassa) e 4 `PointLight` al massimo, nella stazione dove si trova il giocatore. Disegna le lampade come strisce luminose bianche calde (`MeshBasicMaterial`).
- Oscuramento negli angoli: colora i vertici più scuri vicino a pavimento, soffitto e spigoli (dal 60 al 100%).
- Spigoli smussati dove la mano tocca: corrimano, sedili, tornelli, pali. Tubi con almeno 12 lati.
- Dettagli obbligatori: panchine, cestini, mappa della linea, orologio, altoparlanti, telecamere, estintori, cavi in galleria, segnaletica di uscita, nome della fermata ripetuto ogni 8 m, 4 manifesti per stazione presi dal tuo `insegne.js`.
- Dentro il treno: sedili lungo le pareti, pali gialli, maniglie appese che oscillano, luci sul soffitto, mappa sopra le porte, finestrini con vetro trasparente.
- Nessun marchio o logo reale, niente contorni neri, niente colori accesi.

## Persone
In `passo`, se `L.F` esiste e ha `riga`: `L.F.strati.metro=[[tipo,x,y,z,direzione,L.F.riga(tipo,clip,fase),null,1],...]` con `tipo` da 1 a 9 e `clip` uguale a `'fermo'`, `'parla'` o `'cammina'`. `fase` avanza di `dt/L.F.durata(tipo,clip)` a ogni passo. Circa 12 persone nella stazione dove sei e 8 nel treno. Quando esci: `L.F.strati.metro=[]`. Nella pagina di prova le persone non si vedono: è normale.

## Velocità
Massimo 120.000 triangoli e 60 chiamate di disegno con tutto visibile. Unisci le geometrie per materiale con `mergeGeometries`, usa `InstancedMesh` per i pezzi ripetuti, disegna solo la stazione vicina e la galleria entro 200 m. Dentro `passo` non creare oggetti nuovi.

## Ordine di lavoro: un commit per ogni passo, senza fermarsi
1. Stazione e scale con le texture, camminata completa: scendi, tornelli, banchina, risali, esci.
2. Treno con interno, porte, salita, viaggio e discesa in tutte e 3 le fermate, nei due sensi.
3. Persone, dettagli, luci, suoni.
Nessun controllo intermedio: alla fine di ogni passo fai tu tutti i controlli qui sotto, correggi e vai al passo dopo. Rispondi "Fatto" solo quando tutti e 3 i passi sono finiti e ogni controllo è superato.

## Controlli alla fine di ogni passo
- Nessun errore nella console.
- Parti da ognuna delle 3 fermate, arriva alle altre 2 ed esci in strada.
- Cammina contro tutti i muri: non si passa e non ci si incastra.
- Guarda in alto, in basso e negli angoli: nessuna fessura, nessun buco, nessun pezzo che sfarfalla.
- Guarda 6 fotografie: scala, atrio, banchina vuota, treno in arrivo, interno del treno, galleria. Se una sembra un cartone animato, rifalla.
