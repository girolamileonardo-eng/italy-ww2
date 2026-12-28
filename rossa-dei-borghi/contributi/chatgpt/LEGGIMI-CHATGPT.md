# Contributi ChatGPT — Rossa dei Borghi
Consegnare **solo** il contenuto di questa cartella al ramo main, in
`rossa-dei-borghi/contributi/chatgpt/`. Claude effettua il montaggio.

## Moduli
- `suoni.js`: creaSuoni(ctx, uscita). Parametri giri, gas e volume normalizzati 0..1, velocita in m/s, distanza in metri. Chiamare ctx.resume() da gesto utente, quindi imposta() per attivare il volume desiderato. ferma() è idempotente. Il generatore è audio Web Audio procedurale, senza risorse.
- `missioni.js`: creaMissioni(testi.missioni, luoghi). Coordinate e raggi in metri, dt in secondi, velocita in m/s, danni cumulativi 0..1. disponibili restituisce gli indici originali dell'elenco; inizia accetta uno di essi. aggiorna restituisce array di eventi; su 'consegnato' accreditare stato().ultimo.premio una sola volta. Catene separate per mezzo. Passare punti di raccolta/consegna realmente raggiungibili dai mezzi (i dati di Muse indicano alcuni percorsi tra località che possono richiedere un porto/aeroporto dedicato).
- `radio.js`: creaRadio(ctx, uscita, testi2), accendi(0..4) oppure nome/genere. Testi dalla proprietà radio di testi2.json; il parlato richiede SpeechSynthesis e una voce italiana disponibile nel browser. La musica è composta proceduralmente, senza registrazioni o melodie preesistenti. spegni() libera timer e nodi.
- `meteo.js`: creaMeteo(THREE, 'alta'|'media'|'leggera'). Aggiungere oggetto alla scena, imposta({pioggia,neve,nebbia,vento}) con intensità 0..1; vento -1..1 o {x,z}. Chiamare aggiorna(dt,camera.position) ogni frame. Per la nebbia globale il montatore può usare oggetto.userData.nebbia come intensità di scene.fog; il modulo attenua le particelle ma non modifica la scena. Se si smonta il gioco, oggetto.userData.dispose().

## Test
In terminale dalla cartella chatgpt:
- node prova-audio.mjs — 35 tipi, connessioni, limiti nodi, arresto, pulizia e distanza. Adattatore Web Audio.
- node prova-radio.mjs — 5 stazioni, note programmate, annunci, cambio radio, volume e pulizia. Adattatore Web Audio e speech.
- node prova-meteo.mjs — 3 profili, pioggia/neve miste, vento, camera, teletrasporto, limiti, dispose. Adattatore Three.
- Per le missioni, aprire prova-missioni.html via server HTTP locale; prova-missioni.mjs esporta provaMissioni(elenco) e non richiede il DOM.
- prova.html: pulsanti interattivi e collaudo con OfflineAudioContext reale; servire con HTTP locale (non file://). Collaudo in Node effettuato; il browser non era raggiungibile da questo ambiente, pertanto ascolto, rendering audio reale, voce reale e WebGL restano da verificare.
- Test di missioni: 20 controlli funzionali più completamento di tutte le 40 missioni originali con coordinate simulate; percorsi veri non verificati.

I file sono stati controllati sintatticamente e i test di logica sono stati eseguiti. GitHub ha rifiutato il commit tramite API (403); Git da terminale non risolve il dominio. Nessun file del progetto esterno è stato modificato.


## Polizia, riserva e suoni (28/12/2026)

- ricercato.js: creaRicercato({rete,caserme,seme,opzioni}); rete.percorso(a,b), libero(x,z), stradaVicina(x,z); caserme con posizione mondiale e posti_auto/rilascio locali. Yaw compatibile Three.js, muso +X. Chiamare segnala solo per reati osservati, poi aggiorna(dt,giocatore) e consumare gli eventi. unita() restituisce una lista di snapshot; stato() include anche il blocco corrente (varco 3,5 m). opzioni.visibile(x,z,giocatore) permette di delegare la visibilità alla camera reale; senza callback viene usata una distanza prudenziale di 250 m. opzioni.corpoZona(x,z) permette di usare i confini reali delle città; in assenza si sceglie la caserma più vicina. guerra congela le stelle; polizia:'spenta' elimina il servizio. Il portafoglio rimane del gioco: passare soldi nel giocatore, sottrarre una volta gli importi degli eventi. L'agente è rappresentato dalla prossimità alla pattuglia (il montatore deve realizzare l'animazione a piedi). Blocchi e fermate sono rappresentazioni logiche, il montatore deve inserire collisioni con un varco.
- carburante.js: creaCarburante({distributori,seme}); registra(id,tipo,alimentazione) una volta. consuma(id,dt,{velocita,gas}); livello e fattoreVelocita; inizia(id,distributore,{soldi}) con saldo del gioco e distributori {x,z,tipo,prezzo}; aggiornare e addebitare costo degli eventi litri una sola volta. 5% minimo e 25% gratuito; kWh distinto dai litri. Nessun blocco motore.
- suoni_sirene.js: creaSirene(ctx,uscita). imposta(id,{corpo,distanza,velocitaRelativa,attiva}), ferma(id), fermaTutto(), radio(), elicottero(distanza), pompaCarburante(attiva), ricarica(attiva), dispose(). Velocità relativa positiva in avvicinamento. Quattro canali indipendenti; audio procedurale, volume moderato.
- prova-inseguimento.html: servire su HTTP locale, importmap Three.js r160 da jsdelivr. WASD/frecce, cifre, E, N e bottone audio. Mappa e HUD. Distributore dimostrativo semplificato, non il modello definitivo.

### Modelli
Nessun nuovo modello MODELLI in questa consegna: servizi.js è stato riassegnato nel file STATO.md a un altro collaboratore, pertanto non sono disponibili i conteggi di triangoli, materiali e misure dei suoi modelli. forze.js, caserme.js e borghi.js non modificati.

### Collaudo effettuato
- node prova-ricercato.mjs: salita 1–5, discesa 5–0, blocco a distanza fuori vista in rete simulata, arresto con zero saldo, valori finiti, due esecuzioni con stesso seme, pattuglia in griglia dopo 600 secondi (3543 m percorsi).
- node prova-carburante.mjs: 5% minimo, riserva, 25% gratis, pieno con saldo, ricarica elettrica, valori finiti e ripetibilità.
- node prova-sirene.mjs: adattatore Web Audio, quattro canali, 100 richieste, parametri finiti, arresto e dispose.
- node --check per i moduli e per lo script ES estratto dalla pagina HTML.
- Non verificati: WebGL reale, ascolto delle sirene, conformità acustica a sirene vere, visuale in gioco reale, arresto con agente animato, collisioni reali dei posti di blocco e assenza assoluta di stalli in reti arbitrarie. I test sono un collaudo sintetico, non sostituiscono il montaggio e il collaudo di Claude.
- Git CLI non risolve il dominio; API scrittura 403. Pubblicazione salvata via interfaccia GitHub autenticata in un singolo commit di codice, senza force push.

