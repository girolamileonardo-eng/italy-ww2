# Piano di lavoro a quattro

Tutti lavorano **in parallelo**: nessuno aspetta gli altri. Ognuno scrive solo nella propria cartella. Claude controlla, monta nel gioco e pubblica.

| Chi | Cartella | Lavori, in ordine |
|---|---|---|
| **Antigravity** | `gemini/` | 1. `mezzi.js` corretto (`CORREZIONI-ANTIGRAVITY.md`) 2. `barche.js` (`SANTORIA.md`) 3. `aeroporto.js` (`AEROPORTO.md`) 4. `stazione.js` 5. `edifici.js` |
| **ChatGPT** | `chatgpt/` | 1. `suoni.js` 2. `missioni.js` |
| **Muse** | `muse/` | `testi2.json` |
| **Claude** | gioco | Santoria, mare, Castel Sant'Elia, Nepi, Civita Castellana, strade, luce, persone, guida dei mezzi, montaggio di tutto, prove, pubblicazione |

Quando un file è finito: inviarlo e passare subito al successivo. Le correzioni arrivano in `STATO.md`.

## Regole per tutti
- `git pull --rebase` prima di inviare, mai `push --force`. Chi non può scrivere su GitHub consegna il file a Leonardo.
- Nessuna libreria oltre a three.js 0.160, niente file da altri siti, niente marchi, persone o attività reali.
- Provare davvero il file prima di dire "fatto".

## Antigravity: dettagli dei lavori 4 e 5
**`stazione.js`**, interno con le stesse regole di `AEROPORTO.md`: `atrio_stazione`, `biglietteria`, `biglietteria_automatica`, `tornelli`, `tabellone_treni`, `sottopasso`, `scala_mobile`, `edicola`, `bar_stazione`, `sala_attesa`, `panchina_binario`.

**`edifici.js`**, regole di `LEGGIMI.md`, realistici come in `riferimenti/`:
- Boniland: `grattacielo_vetro_a`, `grattacielo_vetro_b`, `grattacielo_elicoidale`, `grattacielo_gradoni`, `pensilina_tram`
- Oliland: `castello_pietra`; Gugghiland: `castello_rosa`, `porta_mura`, `torre_mura`
- Leolandia: `chalet_a`, `chalet_b`, `albergo_montagna`, `stazione_funivia`
- Santoria: `faro`, `capitaneria`, `club_nautico`, `villa_mare_piscina`, `pontile_galleggiante`

Le idee di forma sono in `EREDITA-MUSE.md`. I normali palazzi di città li fa già Claude.

## ChatGPT
**`suoni.js`**: tutti i suoni generati con Web Audio, senza file audio.
```js
export function creaSuoni(ctx, uscita) // AudioContext e nodo a cui collegarsi
// restituisce:
// { motore(tipo) -> { imposta({ giri, gas, velocita, volume }), ferma() },
//   ambiente(tipo) -> { imposta({ volume }), ferma() },
//   suona(tipo, { volume, distanza }) }
```
- `motore`: `auto`, `sportiva`, `camion`, `moto`, `treno`, `tram`, `elicottero`, `aereo_elica`, `jet`, `motoscafo`, `traghetto`, `carro`
- `ambiente`: `mare`, `citta`, `stazione`, `aeroporto`, `bosco`, `neve`, `pioggia`, `vento`
- `suona`: `clacson`, `clacson_treno`, `sirena_nave`, `porta_treno`, `annuncio` (campanella), `passo`, `freno`, `urto`, `gabbiano`, `campana`, `moneta`, `missione_ok`, `missione_no`, `sparo`, `esplosione`
- Niente scatti all'inizio e alla fine, al massimo 12 nodi per motore, tutto liberato con `ferma()`. Pagina `prova.html` con un pulsante per suono.

**`missioni.js`**: la logica delle missioni, senza grafica e senza leggere tastiera o schermo.
```js
export function creaMissioni(elenco, luoghi) // elenco da ../muse/testi.json; luoghi = { "Nepi": { x, z, r }, ... }
// restituisce { disponibili(x, z), inizia(i), aggiorna(dt, { x, z, mezzo, velocita, danni }), annulla(), stato(), salva(), carica(dati) }
// aggiorna() restituisce gli eventi: 'partenza', 'raccolto', 'consegnato', 'fallita', 'tempo'
```
Tempo massimo calcolato da distanza e mezzo, premio ridotto se si danneggia il carico, serie di missioni che sbloccano le successive. Con prove automatiche in `prova-missioni.html`.

## Muse
**`testi2.json`**, solo testi, stesse regole di `TESTI-MUSE.md`:
- `inglese`: traduzione completa di `testi.json`, stessa struttura
- `radio`: 5 stazioni inventate, con nome e 20 interventi del conduttore ciascuna, massimo 140 lettere
- `schede`: descrizione di 20 mezzi, massimo 90 lettere: auto, treni, barche, aerei, elicotteri
- `aiuti`: 40 consigli di gioco, massimo 90 lettere
- `luoghi`: 5 descrizioni per ciascuna delle cinque città inventate, massimo 120 lettere. Sui tre paesi veri non scrivere niente.

# Secondo giro di lavori

**Prima si finisce e si invia quello che si sta già facendo. Poi si passa a questo elenco, nell'ordine scritto.**

## Antigravity
1. Finire il lavoro in corso e inviarlo.
2. `barche.js`, se non è già fatto: è il più urgente.
3. **Collaudo sul PC di Leonardo**, `gemini/collaudo.md`: aprire il gioco online nel browser, in grafica Media, e scrivere i fotogrammi al secondo e i difetti visti in: piazza di Castel Sant'Elia, lungomare di Santoria, centro di Boniland, stazione, in auto a 150 km/h, in elicottero. Una riga per difetto: dove, cosa si vede, quanto è grave. Non correggere niente.
4. `aeroporto.js`, `stazione.js`, `edifici.js`.

## ChatGPT
1. Finire `suoni.js` e `missioni.js`.
2. **`radio.js`**: `creaRadio(ctx, uscita, testi)` restituisce `{ accendi(stazione), spegni(), volume(v), stato() }`. Cinque stazioni con musica originale composta dal codice (rock, elettronica, jazz, classica, estate) e gli interventi di `muse/testi2.json` letti con la voce italiana del browser. Nessuna melodia esistente.
3. **`meteo.js`**: `creaMeteo(THREE, qualita)` restituisce `{ oggetto, imposta({ pioggia, neve, nebbia, vento }), aggiorna(dt, posizioneCamera) }`. Pioggia e neve con una sola `Points` che segue la camera, al massimo 4.000 particelle in alta, 1.500 in media, 600 in leggera. Niente luci.

## Muse
1. Finire `testi2.json`.
2. **`testi3.json`**: `cartelli` (60 indicazioni stradali tra le città del gioco, massimo 24 lettere), `giornale` (40 titoli di notizie buffe delle cinque città inventate, massimo 80 lettere), `menu` (piatti e prezzi per 10 locali inventati), `trofei` (40 obiettivi: `titolo`, `testo`, `condizione`, come "guida 10 mezzi diversi").

# ChatGPT: prova di grafica, dopo `suoni.js` e `missioni.js`

**`chatgpt/arredi.js`**: arredo urbano. Regole di `LEGGIMI.md`, stesso formato di `gemini/mezzi.js`, che è l'esempio da seguire per qualità e pulizia.

**Prima consegna, solo tre modelli:** `edicola`, `tavolini_bar` (due tavolini, quattro sedie, ombrellone), `fontana`. Poi fermarsi e aspettare l'esito in `STATO.md`.

Se approvati, si continua con: `fermata_autobus`, `semaforo`, `cassonetti`, `cabina_telefonica`, `chiosco_fiori`, `bancarella_mercato`, `cartellone_pubblicitario`, `rastrelliera_bici`, `giostrina`, `statua_piazza`.

- Triangoli in alta / media / leggera: 5.000 / 2.000 / 500. Al massimo 6 mesh.
- Materiali realistici: ferro verniciato, pietra, legno. Colori spenti, bordi smussati, segni d'uso. Niente aspetto da cartone animato.
- Insegne con i nomi di `muse/testi.json`.
- Guardare ogni modello da vicino e da tutti i lati prima di inviare.
