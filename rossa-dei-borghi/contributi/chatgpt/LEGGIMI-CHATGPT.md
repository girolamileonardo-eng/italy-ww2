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

