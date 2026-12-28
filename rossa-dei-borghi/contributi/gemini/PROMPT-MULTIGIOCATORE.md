# Multigiocatore completo con voce e video per "Il Regno dei 3 Comuni"

Sei lo sviluppatore unico di questa funzione. Falla tutta, dall'inizio alla fine, senza consegne intermedie e senza chiedermi conferme sulle scelte tecniche: quelle importanti sono già decise qui sotto. Lavora un pezzo alla volta, prova ogni pezzo e passa al successivo. Rispondi e scrivi i commenti in italiano.

## 1. Che cosa voglio

Da 2 a 4 persone giocano insieme nello stesso mondo, si parlano col microfono e si vedono con la fotocamera. Microfono e fotocamera si accendono e si spengono ognuno per conto suo, quando si vuole. Deve andare anche se siamo solo in 2 o in 3. Su PC (Chrome, Edge) e su telefono e tablet Android. Il gioco da soli deve restare identico a oggi: se nessuno apre il multigiocatore, non cambia nulla e non si apre nessuna connessione.

## 2. Dove lavori

- Repository: `girolamileonardo-eng/italy-ww2`, cartella `rossa-dei-borghi/`. Il gioco è già online: https://girolamileonardo-eng.github.io/italy-ww2/rossa-dei-borghi/
- Parti da `main` aggiornato e crea il ramo **`multigiocatore`**. Lavora e fai commit solo lì. **Non fare push su `main`**, che è quello che gli utenti giocano: ci pensa Claude a controllare, unire e pubblicare.
- Il tuo codice sta in un file nuovo: `rossa-dei-borghi/multigiocatore.js` (se serve dividilo in altri file `multi-*.js`). Aggiungi i file nuovi alla `importmap` di `index.html`, `avvio.html` e `cuoci.html`, con lo stesso `?v=` degli altri.
- Nei file esistenti metti solo i ganci indispensabili, ognuno su una riga sua e con il commento `// MULTI`, così si uniscono senza conflitti. Claude nel frattempo continua a correggere `libero.js` su `main`: prima di consegnare riallinea il ramo a `main` e risolvi i conflitti tenendo tutte e due le parti.
- **Non toccare mai** `geo.js`, `real.js`, `mappa-borghi.json`: il territorio precalcolato vale solo con quei file identici.
- È JavaScript a moduli, senza compilazione, con three.js 0.160.1 già dentro `lib/three/`. Niente framework, niente librerie caricate da internet.

## 3. Rete: decisioni già prese

- Il sito è statico (GitHub Pages): **niente server nostro**. Usa WebRTC diretto fra i giocatori con **PeerJS 1.5.5** (licenza MIT). Copia la libreria nel repository in `lib/peerjs/` insieme alla licenza, e caricala solo quando uno apre il multigiocatore (`import()` dinamico).
- Per farsi trovare usa il servizio gratuito di PeerJS (`0.peerjs.com`, porta 443). Usa la configurazione ICE predefinita della libreria. Lascia un punto unico, `RETE.iceServers`, dove in futuro si potrà aggiungere un server TURN. **Non inserire chiavi, password o token nel codice**: il repository è pubblico.
- Collegamento **a maglia**: ognuno è connesso con tutti gli altri (al massimo 6 collegamenti in 4). Chi crea la stanza è il **capo**: tiene l'elenco dei giocatori e lo stato della guerra.
- Due canali per ogni coppia:
  - **veloce**, non affidabile e non ordinato (`reliable:false`), per posizioni e movimenti;
  - **sicuro**, affidabile, per eventi: entrate e uscite, spari, danni, esplosioni, mezzi presi o lasciati, guerra, messaggi.
- **Codice stanza** di 5 caratteri, senza lettere ambigue (niente O, 0, I, 1, L). L'identificativo PeerJS è `regno3c-` più il codice. Se è già occupato, genera un altro codice.
- Pulsante "Copia invito", che copia l'indirizzo del gioco con `?stanza=CODICE`. Chi apre quell'indirizzo trova il codice già scritto e deve solo mettere il nome.
- Il quinto che prova a entrare riceve "Stanza piena". Se due hanno versioni diverse del gioco (`versione.json`), chi entra riceve "Ricarica la pagina: hai una versione diversa".
- Se il capo esce, diventa capo il giocatore entrato per primo fra i rimasti e la partita continua, stanza compresa. Se cade la linea si riprova da soli per 30 secondi, poi un messaggio chiaro. Chi rientra con lo stesso nome torna dov'era.
- Convalida tutto quello che arriva dagli altri: tipi, numeri finiti, limiti. Un messaggio rotto si scarta, non deve mai bloccare il gioco. Nomi e testi vanno mostrati con `textContent`, mai con `innerHTML`.

## 4. Schermate

- Nel menu iniziale un pulsante **"Gioca con gli amici"**, accanto a "Gioca" ed "Esplora le zone". La stessa voce va nel menu di gioco (tasto G).
- Finestra con: nome (salvato nel browser, massimo 14 caratteri), "Crea stanza", "Entra con il codice", elenco dei presenti con colore, paese scelto, qualità del collegamento (ms), stato del microfono e della fotocamera.
- In partita un riquadro piccolo con i nomi e un'icona che si accende quando uno parla. Non deve coprire minimappa, barra delle armi, stelle della polizia o pulsanti a tocco. Provalo a 1280×720, 844×390 e 1200×800.
- Avvisi brevi: "Marco è entrato", "Marco è uscito", "Marco è stato colpito".
- Stile uguale al resto: carattere Barlow Condensed, colori già usati (rosso `#c4101f`, crema `#fff6e6`, giallo `#ffd34d`). Testi in italiano.
- Colori dei quattro giocatori: verde `#57c06a`, azzurro `#4aa3ff`, arancio `#ff9a3d`, viola `#b07cff`.

## 5. Voce

- Audio diretto fra i giocatori con le media connection di PeerJS, `getUserMedia` con `echoCancellation`, `noiseSuppression` e `autoGainControl`.
- Il microfono si chiede **solo** quando il giocatore preme "Attiva microfono", mai all'apertura. Se lo nega o non ce l'ha, gioca lo stesso e sente gli altri.
- Tasto **B tenuto premuto** per parlare, oppure "Microfono sempre aperto" nella finestra. Controlla prima che il tasto B sia libero: oggi in `libero.js` chiama la squadra. Sposta **la voce** su un tasto libero, non i comandi che ci sono già, e scrivilo nel menu. Su telefono un pulsante tondo con l'icona del microfono, almeno 48 px.
- Volume regolabile per ogni persona, e silenzia per ogni persona. Due modalità: **radio** (ti sento sempre uguale, predefinita) e **vicinanza** (la voce cala con la distanza, da 10 a 150 metri).
- Quando qualcuno parla abbassa del 40% i suoni del gioco. L'audio del gioco è un `AudioContext` già creato: leggi come lo espone `game.js` (oggetto `A`, uscita `A.m`) e collegati lì.

### Video

- Ogni giocatore può accendere la **fotocamera** quando vuole. Parte **sempre spenta**, e il permesso si chiede solo quando preme "Attiva fotocamera". Microfono e fotocamera sono indipendenti: solo voce, solo video, tutti e due, nessuno dei due.
- **Due pulsanti sempre visibili in partita**, uno per il microfono e uno per la fotocamera, con icona barrata e colore rosso quando sono spenti. Su PC anche un tasto per ciascuno, scelto fra quelli liberi e scritto nel menu. Sul telefono almeno 48 px.
- **Spegnere vuol dire spegnere davvero**: per la fotocamera ferma la traccia con `track.stop()`, così si spegne anche la spia del dispositivo, e gli altri vedono subito il riquadro con l'iniziale e il colore al posto dell'immagine. Per il microfono la traccia si disattiva all'istante (`enabled=false`), e dopo 30 secondi si ferma del tutto. Uscendo dalla stanza o chiudendo la pagina si ferma tutto.
- Accendere e spegnere **non deve far cadere** il collegamento né la partita: usa `RTCRtpSender.replaceTrack` oppure una chiamata video separata da quella audio.
- **Riquadri video**: piccoli, uno per amico, con nome e bordo del suo colore, che si illumina quando parla. Su PC 160×120 in colonna sul lato destro, sotto la barra delle armi; su telefono 96×72. Si possono trascinare, ingrandire con un clic e nascondere tutti con un pulsante. Non devono coprire minimappa, armi, stelle o comandi a tocco.
- La propria immagine si vede in un riquadro più piccolo, a specchio, e si può nascondere.
- Per ogni amico: "Nascondi video" e "Silenzia", che valgono solo per me.
- Qualità adatta al gioco: 320×240 a 15 immagini al secondo, al massimo 200 kbit/s per collegamento, impostati con `RTCRtpSender.setParameters`. Se la rete o il computer faticano, il video cala per primo (fino a 160×120 a 8 immagini, poi si sospende con un avviso): la voce e il gioco hanno sempre la precedenza.
- Su telefono scelta fra fotocamera davanti e dietro. Se la fotocamera manca, è negata o è usata da un altro programma, messaggio chiaro e si continua a giocare.
- Niente registrazioni, foto o salvataggi di audio e video: le immagini passano solo da un giocatore all'altro.

## 6. Che cosa deve essere uguale per tutti

Il gioco crea traffico, passanti e soldati **attorno al giocatore**. Se il mondo lo calcolasse solo il capo, gli altri lontani lo vedrebbero vuoto. Quindi usa il **capozona**:

- Ogni giocatore calcola traffico, passanti, soldati e polizia attorno a sé.
- Se due giocatori stanno a meno di 450 metri, per quella zona comanda quello col numero più basso. L'altro **smette di crearne** e mostra quelli ricevuti. Con 60 metri di margine, per non passarsi il comando di continuo.
- Quando si allontanano, ognuno riprende la sua zona. Nessun doppione e nessuna sparizione improvvisa davanti agli occhi.
- Ogni mezzo e ogni persona condivisa ha un identificativo unico `numeroGiocatore:contatore`.

Da sincronizzare:

1. **Giocatori a piedi**: posizione, direzione, velocità, posa (fermo, cammina, corre, mira, spara, pugno, calcio, a terra, in sella), arma in mano, vita. Sopra la testa nome e barra della vita, visibili fino a 120 metri.
2. **Mezzi guidati**: tipo, colore, posizione, tre angoli, velocità, sterzo, torretta e alzo, giri del rotore, vita. Tutti i tipi: auto, moto, camion, carri, elicotteri, aerei, barche.
3. **Passeggeri**: se un amico guida un mezzo con posti liberi, premendo E ci sali accanto e viaggi con lui. Il passeggero vede dal suo mezzo e può sparare con pistola o mitra. Nei carri il secondo giocatore comanda il cannone mentre il primo guida.
4. **Mezzi presi e lasciati**: se due premono E insieme sullo stesso mezzo, decide il capozona e uno solo entra al posto di guida.
5. **Spari, granate, razzi, esplosioni, edifici abbattuti, relitti che precipitano**: l'effetto si vede da tutti nello stesso punto. Il danno lo calcola chi possiede il bersaglio, una sola volta.
6. **Danno tra amici spento** di partenza, con l'interruttore "Fuoco amico" nella finestra, che cambia solo il capo.
7. **Guerra**: inizio, cessate il fuoco, perdite, resa a 800 caduti, rivolta a 300, presidi, bandiere. Comanda il capo; gli altri gli mandano le perdite che causano. Regole già nel gioco da **non cambiare**: Castel Sant'Elia vince sempre, e in guerra il mezzo guidato da un giocatore è indistruttibile. Questa seconda regola vale per tutti i giocatori umani.
8. **Ora del giorno e meteo**: sceglie il capo, uguali per tutti.
9. **Stelle della polizia**: ognuno ha le sue. Le pattuglie si vedono da tutti.
10. **Luoghi interni** (metropolitana, stazioni, aeroporti, negozi, cella): due giocatori nello stesso interno si vedono. Se uno è dentro e l'altro fuori, si sentono ma non si vedono, e sulla mappa resta il segno all'ingresso.
11. **Treni guidati**: chi guida il treno è visto dagli altri sul binario giusto. Se due sono nella stessa stazione, il secondo può salire come passeggero.
12. **Minimappa e mappa grande**: ogni amico è un punto del suo colore con l'iniziale. Se è fuori dal cerchio, una freccia sul bordo.
13. **"Vai da lui"**: accanto a ogni nome, un pulsante che ti porta a circa 6 metri dall'amico, in un punto libero e a terra.
14. **Messaggi scritti** brevi, per chi non ha il microfono.

Soldi, missioni e salvataggi restano personali.

## 7. Movimento fluido

- Invia lo stato del giocatore e del suo mezzo **15 volte al secondo**, il traffico della zona **8 volte al secondo**, solo entro 450 metri dal destinatario. Se è fermo, una volta al secondo.
- Formato **binario** (`DataView`), non JSON, sul canale veloce: posizione in centimetri relativa a un'origine, angoli in 16 bit, numero progressivo per scartare i pacchetti vecchi. Obiettivo: meno di 40 KB al secondo in invio per giocatore in 4, voce e video esclusi.
- Chi riceve **interpola** con 120 ms di ritardo; se manca un pacchetto prosegue al massimo per 250 ms, poi rallenta e si ferma. Niente scatti, niente mezzi che affondano o volano. Angoli interpolati sulla via più corta.
- Se qualcuno mette la scheda in secondo piano il browser rallenta: mostralo come "in pausa", non farlo sparire.
- Il multigiocatore non deve togliere più di 2 ms per fotogramma con 4 giocatori. Niente oggetti nuovi creati a ogni fotogramma.

## 8. Il codice che trovi (nomi veri, controllali nel file prima di usarli)

L'oggetto `L` (in `libero.js`, visibile dalla console come `window.__t.LB`) contiene:

- `L.io`: il giocatore. Campi: `x,y,z`, `yaw`, `v` (velocità), `vy`, `hp`, `ar` (arma: 0 pugni, 1 pistola, 2 mitra, 3 pompa, 4 precisione, 5 lanciarazzi, 6 granate), `mira`, `pit`, `pug`, `calc`, `giu`, `in` (il mezzo su cui è, oppure null), `fz` (0 Nepi, 1 Castel Sant'Elia, 2 Civita Castellana), `soldi`.
- `L.mezzi`: tutti i mezzi. Campi: `k` (tipo), `t` (famiglia: auto, moto, camion, carro, eli, aereo, barca), `p` (posizione, Vector3), `yaw`, `pitch`, `roll`, `v`, `vy`, `st` (sterzo), `tor`, `alz` (torretta), `hp`, `hp0`, `guida` (chi guida), `ai`, `fz`, `rott` (distrutto), `pol`, `soc`, `mio`, `fermo`, `g` (gruppo three.js), `L`, `W`, `H` (misure).
- `L.mezzo(tipo, x, z, yaw, {fz, ai, col})` crea un mezzo e lo aggiunge a `L.mezzi`.
- `L.omini`: passanti e soldati (il primo è `L.io`). `n.via` vuol dire libero da riusare, `n.fz` −1 civile.
- `L.F.strati`: persone disegnate in gruppo. Uno strato è un elenco di voci `[tipo, x, y, z, direzione, riga, tinta, scala, inclinazione, 0, oggetto, rollio]`. Per gli amici crea uno strato tuo, `L.F.strati.amici`, e prendi come esempio `inSella()` in `libero.js`, che disegna motociclista e casco. Pose: `L.F.riga(tipo, 'fermo'|'cammina'|'corre'|'mira'|'calcio'|'pugno'|'moto', fase)`.
- `L.step(dt)` è un passo di gioco, `L.camera(dt)` aggiorna la vista, `L.pos()` dà la posizione anche dentro gli interni, `L.giu()` l'interno attivo, `L.terra(x,z,y)` la quota del suolo, `L.spingi(o,raggio,y)` evita i muri, `L.vai({x,z,a})` sposta il giocatore, `L.boom(x,y,z,raggio,danno,chi)` fa un'esplosione.
- Guerra: `L.guerra`, `L.comanda()`, `L.perdite`, `L.arresi`, `L.presidi`, `L.soglia(i)`, `L.gu` (in `guerra.js`).
- Ora e meteo: `W.setOra('giorno'|'tramonto'|'notte')`, `W.setTempo('sereno'|'pioggia'|'neve'|'nebbia')`.
- Funzioni interne di `libero.js` da agganciare con una riga `// MULTI`: `popola` (crea traffico e soldati), `passoAI`, `ferisci`, `colpisci`, `scoppia`, `fuoco`, `spara`, `entra`, `scendi`.

Attenzione ai nomi già in uso: `m.fz` è la fazione del mezzo, `m.soc` sono i soccorsi, `m.pol` la polizia. Per i tuoi campi usa sempre il prefisso `mg` (`m.mgId`, `m.mgProprietario`).

I mezzi degli altri vanno aggiunti a `L.mezzi`, così si scontrano e si possono colpire, ma **senza** fisica né guida locale: `passoAI` e il passo del giocatore devono saltarli. `popola` non deve eliminarli né contarli.

## 9. Prove da fare prima di consegnare

Provale davvero, aprendo il gioco in finestre separate con Playwright (due e poi quattro pagine, voce e video con `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream`). Per non dipendere dalla rete, nei test usa un PeerServer locale (pacchetto npm `peer`), poi fai almeno una prova con quello vero.

1. In 2: crea, entra col codice, entra con l'indirizzo d'invito, esci, rientra.
2. In 4: tutti si vedono; il quinto è rifiutato con il messaggio giusto.
3. A cammina, corre, prende un'auto, una moto, un carro, un elicottero e una barca. B lo vede entro 300 ms, nel punto giusto, con errore sotto 1 metro a 100 km/h.
4. B sale sull'auto di A, viaggiano, B spara e scende. B usa il cannone del carro di A.
5. A e B premono E insieme sullo stesso mezzo: uno solo guida.
6. A e B vicini: un solo traffico, lo stesso per tutti e due. Si allontanano di 2 km e tornano: nessun doppione. Conta gli elementi.
7. Guerra: la avvia A, B combatte. Perdite uguali su tutti e due gli schermi, resa di Nepi, presidi e bandiere uguali.
8. Il capo chiude la pagina: gli altri continuano con un capo nuovo.
9. Linea tolta per 10 secondi: si ricollega da sola.
10. Voce: il segnale di A arriva a B; silenzia, volume e vicinanza funzionano. Microfono negato: si gioca lo stesso.
11. Video: A accende la fotocamera e B lo vede; A la spegne, la traccia risulta `ended` e B vede l'iniziale; A la riaccende. Accendere e spegnere 10 volte di seguito microfono e fotocamera, in tutti gli ordini, senza far cadere la partita. Solo voce, solo video, tutti e due, nessuno. In 4 con tutte le fotocamere accese il gioco non deve perdere più del 15% di fotogrammi rispetto a senza video. Fotocamera negata: si gioca lo stesso.
12. 15 minuti di partita in 2 e 10 minuti in 4: il numero di oggetti in scena, di mezzi e la memoria non devono crescere senza fine, e in console nessun errore.
13. Partita da soli: nessuna connessione aperta, nessun permesso chiesto, nessun rallentamento, tutto come prima.
14. Telefono simulato 844×390 col tocco: pulsanti e riquadri video raggiungibili e non sovrapposti.

Se una prova fallisce, correggi e rifalla. Non consegnare funzioni finte, pulsanti che non fanno nulla o parti "da completare".

## 10. Consegna

Sul ramo `multigiocatore`, tutto con commit e push:

- il codice e la libreria PeerJS con la sua licenza;
- `contributi/gemini/MULTIGIOCATORE.md` con: come funziona, elenco dei ganci `// MULTI` (file e funzione), formato dei messaggi, tasti usati, tabella delle 14 prove con risultato e numeri misurati;
- le immagini delle prove in `contributi/gemini/foto-multi/`: due schermate affiancate con A e B nello stesso posto, passeggero in auto, guerra in due, quattro giocatori insieme con i riquadri video, finestra della stanza su PC e su telefono;
- lo script delle prove, rilanciabile.

Nel messaggio finale scrivi soltanto: ultimo commit, che cosa funziona, che cosa **non** hai potuto verificare. Se qualcosa non va, dillo chiaramente.

Se ti fermi per limite di utilizzo, prima fai commit e push e aggiorna `contributi/gemini/A-CHE-PUNTO.md` con quello che è fatto e quello che manca, così si riparte da lì.
