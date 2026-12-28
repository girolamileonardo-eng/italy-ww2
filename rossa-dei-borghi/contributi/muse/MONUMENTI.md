# Monumenti di Gugghiland

Modelli in `gugghiland-monumenti.js`: `export const MODELLI = { nome: { crea(q), larghezza, profondita, altezza } }`
con `q` = `'alta' | 'media' | 'leggera'`. Base a y=0, centro in x=0 z=0, fronte verso +Z, misure in metri.
Impronte come quelle attuali in `gugghi.js` (castello 62×58, mura alte 11 con merli a 12,9 e spessore 3,
torre R 4,8, porta con torri R 6, grattacieli lato 20–27), così si sostituiscono senza spostare nulla.

Solo 5 materiali condivisi per tutto il file (pietra rosa a blocchi con giunti, ardesia a scandole,
vetro rosato con finestre accese in emissiveMap, legno/ferro, crema/oro), geometrie unite per materiale:
3–5 chiamate per modello. Texture canvas ≤ 1024, ognuna su tela propria con `willReadFrequently: true`.

## Tabella misurata (three 0.160.1, harness Node)

| modello | misure L×P×H (m) | alta tri / limite | media tri / limite | leggera tri / limite | chiamate a/m/l |
|---|---|---|---|---|---|
| castello | 62 × 58 × 72 | 14.462 / 15.000 | 5.990 / 6.000 | 480 / 500 | 5/5/4 |
| mura_tratto | 30 × 3,6 × 12,9 | 2.682 / 3.000 | 1.164 / 1.200 | 132 / 150 | 4/3/1 |
| mura_angolo | 18 × 18 × 12,9 | 2.919 / 3.000 | 1.192 / 1.200 | 144 / 150 | 4/3/1 |
| porta_citta | 30 × 12 × 34 | 2.919 / 3.000 | 1.196 / 1.200 | 148 / 150 | 5/5/3 |
| torre | 9,6 × 9,6 × 30 | 2.578 / 3.000 | 1.133 / 1.200 | 132 / 150 | 5/5/5 |
| grattacielo_a | 26 × 26 × 98 | 7.850 / 8.000 | 2.988 / 3.000 | 180 / 200 | 4/4/3 |
| grattacielo_b | 24 × 24 × 86 | 7.742 / 8.000 | 2.782 / 3.000 | 156 / 200 | 3/3/3 |
| grattacielo_c | 22 × 22 × 112 | 7.732 / 8.000 | 2.912 / 3.000 | 180 / 200 | 4/4/3 |

## Modelli

- **castello**: piattaforma 62×58 con scalinata, corpo centrale, cortile con mura basse e torrette,
  7 torri slanciate di altezze diverse con coni in ardesia, sfera dorata e bandiere senza stemmi,
  merli, cornici marcapiano, contrafforti, finestre ad arco con vetri, balcone, portone ad arco in
  legno con ferri e borchie, camino e abbaini. Muri in blocchi di pietra rosa con giunti veri.
- **mura_tratto**: modulo da 30 m ripetibile, estremità piatte a x=±15, merli e copertine a passo 2
  ancorati ai bordi: in fila si unisce senza fessure. Cammino di ronda, feritoie, lesene.
- **mura_angolo**: due bracci a L da 18×18 che si innestano sui tratti, merli continui.
- **porta_citta**: arco libero 6 m di larghezza × 5 m di altezza (imposta a y=2, chiave a y=5),
  soglia piana, portoni aperti in nicchie laterali, due torri ai lati, corpo sopra l'arco con
  finestre, merli e bandiere, conci radiali, lanterne. Si attraversa a piedi e in auto.
- **torre**: R 4,8, base scarpata, cornici, feritoie e finestre ad arco, corona di merli, cono, bandiera.
- **grattacielo_a**: a gradoni, vetro rosato, montanti e solai in rilievo, atrio a doppia altezza
  con porte e pensilina, terrazze, impianti e antenna sul tetto, finestre accese di notte.
- **grattacielo_b**: spigoli smussati (pianta ottagonale), fasce di solaio, atrio, terrazza, impianti.
- **grattacielo_c**: ritorto, piani ruotati progressivamente, solai che seguono la rotazione,
  atrio, corona sul tetto, antenna.

## Controlli eseguiti

- `node --check` OK; harness Node con three locale: triangoli/chiamate/bbox per modello e qualità,
  minY = 0 ovunque, nessun NaN in posizioni e UV, materiali identici tra chiamate ripetute,
  qualità invalida ricade su media.
- Porta: campionamento dei triangoli nel vuoto ad arco ristretto di 0,08 m: 0 invasori in alta e media.
- Mura: estremità a x = ±15,000 esatti in tutte le qualità, passo merli allineato ai bordi.
- Foto in `foto-monumenti/` (4 per modello: fronte, tre-quarti, dietro-alto, notte), guardate una per una.
- Prova in `prova-monumenti.html`: prato, giorno/notte, camminata in prima persona, mura in fila,
  in angolo e porta attraversabile.

## Limiti onesti

- In `leggera` l'arco della porta è poligonale: 6×5 esatti sugli assi, alle diagonali la corda
  rientra di circa 0,10 m rispetto al cerchio ideale.
- In `media` la cornice delle finestre ad arco è piana, non estrusa (in alta è in rilievo):
  serve per stare nei limiti di triangoli.
- Alcuni conteggi media sono a ridosso del limite (castello 5.990/6.000): deterministici con
  three 0.160.1, ma senza margine per aggiunte.
- Le foto sono render software con colori dei vertici e texture approssimata (pietra rosa a blocchi
  e ardesia simulate): nel browser le texture canvas vere rendono giunti e scandole più ricchi.
  Resa reale in browser e fps vanno confermati aprendo `prova-monumenti.html`.
