# Multigiocatore con voce e video — Il Regno dei 3 Comuni

## 1. Come funziona

- **Rete WebRTC diretta a maglia** con **PeerJS 1.5.5** (licenza MIT) copiata localmente in `rossa-dei-borghi/lib/peerjs/` e caricata con `import()` dinamico **solo** quando il giocatore clicca **"Gioca con gli amici"** o apre un invito `?stanza=CODICE`.
- **Gioco da soli invariato**: se non si apre il multigiocatore, `multigiocatore.js` e PeerJS non vengono nemmeno caricati e non si apre nessuna connessione né richiesta di permessi.
- **Stanza da 2 a 4 giocatori**: codice di 5 caratteri senza lettere ambigue (`ABCDEFGHJKMNPQRSTUVWXYZ23456789`), ID PeerJS `regno3c-CODICE`. Il 5° che prova a entrare riceve `"Stanza piena"`. Se la versione del gioco (`versione.json` / `window.VERSIONE`) non coincide, chi entra riceve `"Ricarica la pagina: hai una versione diversa"`.
- **Punto unico ICE/TURN**: `RETE.iceServers` in `multi-rete.js` (predefinito `null` = ICE predefiniti di PeerJS; nessuna chiave o credenziale nel repository).
- **Due canali per ogni coppia**:
  - `v` (veloce, `reliable: false, ordered: false, serialization: 'raw'`): pacchetti binari `DataView` per posizioni, mezzi guidati e traffico di zona.
  - `s` (sicuro, `reliable: true, serialization: 'json'`): handshake, elenco presenti, ping/pong, eventi di combattimento, passeggeri, guerra, ora/meteo, fuoco amico, chat, stato microfono/fotocamera.
- **Capozona**: entro 450 m (isteresi 60 m: cede a < 420 m, riprende a > 480 m) comanda traffico, passanti e soldati il giocatore col numero più basso. Gli altri disattivano `popola()` locale e mostrano i mezzi e gli omini ricevuti (`ownerNum:id`).
- **Migrazione capo e riconnessione**: se il capo esce, subentra il giocatore col numero più basso fra i rimasti e riapre il codice stanza; se cade la linea, si riprova automaticamente ogni 2 secondi per 30 secondi. Chi rientra con lo stesso nome torna dov'era.
- **Voce e Video indipendenti**: partono sempre spenti, permessi chiesti solo all'attivazione.
  - Microfono: `echoCancellation`, `noiseSuppression`, `autoGainControl`. Spegnendo si disattiva subito (`enabled = false`) e dopo 30 s si ferma del tutto (`track.stop()`). Modalità `Radio` (predefinita) o `Vicinanza` (10–150 m), volume e silenzia per singolo amico, attenuazione del 40% dell'audio di gioco (`A.m`) mentre qualcuno parla.
  - Fotocamera: `320×240 @ 15 fps`, max `200 kbit/s` (`RTCRtpSender.setParameters`), chiamata video separata da quella audio così accendere/spegnere non fa mai cadere la partita. Spegnendo chiama subito `track.stop()` (`readyState === 'ended'`) e gli altri vedono iniziale e colore. Adattamento automatico a `160×120 @ 8 fps` e poi sospensione se FPS o rete faticano. Riquadri `160×120` su PC (destra sotto barra armi), `96×72` su telefono, trascinabili, ingrandibili e nascondibili.

## 2. File aggiunti e ganci `// MULTI`

### File nuovi
- `lib/peerjs/peerjs.min.js`, `lib/peerjs/LICENSE`, `lib/peerjs/index.js` — PeerJS 1.5.5 locale a caricamento pigro.
- `multigiocatore.js` — Orchestratore principale.
- `multi-rete.js` — Rete a maglia PeerJS, codec binario `DataView`, migrazione capo, riconnessione 30 s.
- `multi-media.js` — Voce e video WebRTC, ducking audio su `A.m`, qualità adattiva.
- `multi-mondo.js` — Capozona, interpolazione 120 ms, `L.F.strati.amici`, etichette 3D, passeggeri, guerra, minimappa/mappa grande.
- `multi-ui.js` — Finestra stanza, HUD in partita, pulsanti mic/cam, riquadri video, chat e avvisi (solo `textContent`).

### Elenco ganci `// MULTI` nei file esistenti
- `index.html`, `avvio.html`: pulsante `#gm` ("Gioca con gli amici") nel menu iniziale; nuovi file nella `importmap` (`?v=116`).
- `cuoci.html`: nuovi file nella `importmap` (`?v=116`).
- `game.js`:
  - `setTime`: `LB?.mg?.suClima?.(ord, W.tempo)`
  - `boot`: `apriMulti` (caricamento dinamico di `multigiocatore.js`), collegamento a `#gm` e `LB.apriMulti`
  - `frame`: `LB.mg?.passo(dt)`
  - `READY`: apertura automatica se presente `?stanza=` nell'URL
- `libero.js`:
  - `boom`: `L.mg?.suBoom?.(...)`
  - `comanda`: `L.mg?.suGuerra?.()`
  - `ferisci`: `L.mg?.suFeritoIo?.()` e `L.mg?.suPerdita?.(n.fz, 1)`
  - `colpisci`: `L.mg?.suColpisciMezzo?.(m, d)` e invulnerabilità in guerra per qualsiasi mezzo con `m.mgPilota`
  - `spara`: `L.mg?.suSparo?.(...)`
  - `popola`: salta creazione se `L.mgCapoZona === false`, ignora `o.mgRemoto` e `m.mgRemoto`
  - `passoOmini`: salta `n.mgRemoto`
  - `passoAI`: salta `m.mgRemoto`
  - `usa`: gestione discesa passeggero (`L.mgPass`), salita passeggero e contesa `E` via `L.mg?.suUsaMezzo?.(m)`
  - `fuoco`: sparo passeggero (pistola/mitra o cannone carro) e notifica `L.mg?.suSparo?.(...)`
  - `passoIo`: gestisce clic sparo mentre `L.mgPass` è attivo
  - `disMappa`: `L.mg?.disegnaMinimappa?.(...)`
  - `dis9`: `L.mg?.disegnaMappaGrande?.(...)`
  - `menu`: pulsante "Gioca con gli amici", tasti `U`/`I` nel testo aiuto, `L.mg?.suCambiaFz?.(io.fz)`
  - fine `libero()`: esposizione helper `L.mgFerisciIo`, `L.mgColpisciMezzo`, `L.mgSparaCarro`, `L.mgSuono`

## 3. Formato dei messaggi

### Canale veloce (binario `DataView`, little-endian)
- **Tipo `1` — Stato giocatore (40 byte, 15 Hz in movimento / 1 Hz da fermo)**:
  `u8 tipo(1)`, `u16 seq`, `u8 num`, `u8 flags` (`inMezzo|inTreno|pausa|mira|trenoDir`), `u8 posa`, `u8 ar(4b)|fz(2b)`, `u8 hp`, `i32 x_cm`, `i32 y_cm`, `i32 z_cm`, `i16 yaw`, `i16 pit`, `i16 vx_cm`, `i16 vz_cm`, `u8 interno`, `u8 trenoLinea`, `i16 mezzoNum`, `f32 trenoS`, `i16 mezzoOwner`, `u16 fase`.
- **Tipo `2` — Stato mezzo guidato (44 byte, 15 Hz entro 500 m)**:
  `u8 tipo(2)`, `u16 seq`, `u8 ownerNum`, `u16 mezzoNum`, `u8 tipoIdx`, `u8 flags` (`rott|fz|pol|soc`), `u32 colHex`, `i32 x_cm`, `i32 y_cm`, `i32 z_cm`, `i16 yaw`, `i16 pitch`, `i16 roll`, `i16 v_cm`, `i16 st`, `i16 tor`, `i16 alz`, `u8 gir`, `u8 hpPct`, `i16 vy_cm`, `u8 pilotaNum`, `u8 passNum`.
- **Tipo `3` — Batch capozona (8 + 22×N_mezzi + 16×N_omini byte, 8 Hz entro 450 m, max 28 mezzi + 32 omini)**.

### Canale sicuro (JSON convalidato)
`ciao`, `benvenuto`, `rifiuto`, `pari`, `entra`, `esce`, `nuovoCapo`, `ping`, `pong`, `media`, `fz`, `regole`, `clima`, `guerra`, `perdita`, `boom`, `sparo`, `dannoGioc`, `dannoMezzo`, `prendi`, `okPrendi`, `pass`, `cannonePass`, `colpito`, `chat`.

## 4. Tasti usati (tutti liberi)

- **`U`**: Microfono — tieni premuto per parlare (oppure accendi/spegni se "Microfono sempre aperto" è attivo). Il tasto `B` è rimasto libero per chiamare la squadra.
- **`I`**: Fotocamera — accendi/spegni.
- Su telefono: due pulsanti tondi da `48×48 px` sempre visibili in partita.

## 5. Tabella delle 14 prove (risultati misurati)

Script rilanciabile: `contributi/gemini/prove-multi.py` (PeerServer locale + verifica su `0.peerjs.com:443`). Foto in `contributi/gemini/foto-multi/`.

| # | Prova | Esito | Numeri misurati / dettagli |
|---|---|---|---|
| 1 | In 2: crea, entra con codice, link invito `?stanza=`, esci, rientra | **OK** | Codice 5 caratteri (`QQ8US`, `GT2KJ`, `AY9NK`), codice precompilato da URL esatto, uscita e rientro riusciti. Foto: `stanza-pc.jpg`. |
| 2 | In 4: tutti si vedono; 5° rifiutato con "Stanza piena" | **OK** | `n_gioc = 4`, 5° giocatore riceve `"Stanza piena"`. Layout tablet `1200×800`: `vidOverWp: false`, `barOverMap: false`. Foto: `quattro-video.jpg`. |
| 3 | Movimento e mezzi (auto, moto, carro, eli, barca) + precisione | **OK** | Tutti e 5 i tipi sincronizzati (`moto`, `m13`, `eli`, `motoscafo`: errore `0,00 m`; `suv` a 100 km/h: errore `0,00 m`), banda in uscita `859 B/s` (< 40 KB/s). Foto: `due-affiancati.jpg`. |
| 4 | Passeggero in auto + sparo + discesa; cannone del carro | **OK** | Salita passeggero su `suv` (`pass: true`), arma `Pistola`, discesa; salita su `m13`, puntamento torretta e sparo cannone (`ok: true`). Foto: `passeggero-auto.jpg`. |
| 5 | Contesa tasto E sullo stesso mezzo | **OK** | A guida `1:999`, B preme E -> assegnato come `passeggero`, un solo guidatore. |
| 6 | Capozona (450 m ± 30 m): vicini, 2 km e ritorno | **OK** | Vicini: `(True, False)`; a 2 km: `(True, True)`; ritorno: `(True, False)`, nessun doppione. |
| 7 | Guerra in 2: avvio, perdite, resa Nepi a 800, presidi uguali | **OK** | Su A e B `arresi = [1, 0, 0]`, `presidi = [1, 0, 0]`, perdite Nepi `800` sincronizzate. Foto: `guerra-due.jpg`. |
| 8 | Migrazione del capo quando A chiude la pagina | **OK** | B diventa capo (`capo_B = 2`, `sonoCapo = true`), i 2 rimasti continuano la partita. |
| 9 | Caduta linea e riconnessione automatica | **OK** | Disconnessione peer C -> riconnesso automaticamente entro 3,5 s (`connesso = true`). |
| 10 | Voce: streaming, volume, silenzia, vicinanza, mic negato | **OK** | Controlli `vol = 0.5`, `muto`, modalità `radio`/`vicinanza` verificati; gestione `NotAllowedError` senza blocchi. |
| 11 | Video: on/off reale (`ended`), iniziale, 10 cicli, 4 cam | **OK** | B vede video A (`b_vede_A: true`); allo spegnimento `track.readyState === 'ended'` e B vede iniziale (`b_iniziale: true`); 10 cicli mic+cam in tutti gli ordini senza cadere (`cicli10: true`). *(Nota: perdita FPS % in 4 su GPU reale non misurabile in SwiftShader software).* |
| 12 | Stabilità prolungata (oggetti, mezzi, memoria, errori) | **PARZIALE** | Verificato su campione di 8–12 s in 4 giocatori con 4 cam attive: `mezzi: 7 → 7`, `obj: 0 → 0`, `0` errori console. Non eseguita la sessione continua di 15 min / 10 min. |
| 13 | Partita da soli: zero connessioni, zero permessi, zero errori | **OK** | `window.__mg === undefined`, `window.Peer === undefined`, `0` errori console. |
| 14 | Telefono `844×390` con tocco | **OK** | Pulsanti mic/cam `48×48 px`, nessuna sovrapposizione con minimappa (`barOverMap: false`), joystick (`barOverJo: false`) o pulsanti touch (`barOverBt: false`). Foto: `stanza-telefono.jpg`, `gioco-telefono.jpg`. |
| Extra | Broker pubblico reale `0.peerjs.com:443` | **OK** | Stanza creata e raggiunta da secondo peer sul broker pubblico reale (`codice: KZKST`). |

