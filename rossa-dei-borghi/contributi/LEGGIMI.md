# Contributi al gioco

**Prima di tutto leggere `STATO.md`: dice chi fa cosa e cosa è già fatto.**

- `muse/`: palazzi e arredi delle città
- `gemini/`: mezzi, interni di aeroporto e stazione
- `chatgpt/`: suoni e missioni
- `riferimenti/`: immagini del livello di grafica da raggiungere

## Regole per tutti

- Non modificare, spostare o cancellare nessun file fuori dalla propria cartella.
- three.js 0.160.0, moduli ES, nessuna libreria esterna, nessuna compilazione.
- Ogni file esporta `MODELLI = { nome: { crea(qualita), lunghezza, larghezza, altezza } }`.
- `crea('alta' | 'media' | 'leggera')` restituisce un `THREE.Group` e non aggiunge nulla alla scena.
- Metri, Y in alto, base a y = 0, centro in x = 0 e z = 0. Edifici e arredi con il fronte verso +Z, mezzi con il muso verso +X.
- Geometrie unite per materiale, texture in canvas da massimo 1024x1024, niente luci, niente timer.
- Nessun marchio, logo, personaggio o attività reale.

| Modello | Alta | Media | Leggera |
|---|---|---|---|
| Edificio | 15.000 triangoli | 5.000 | 1.000 |
| Mezzo | 25.000 | 8.000 | 1.500 |
| Arredo, animale | 5.000 | 2.000 | 500 |

`modello-prova.html` è la pagina di prova già pronta: va copiata nella propria cartella come `prova.html` e basta cambiare l'elenco dei file in alto.

## Regola fissa: il gioco è libero
- Le missioni partono solo se il giocatore le sceglie, e si possono lasciare in ogni momento.
- Nessun paese, mezzo, edificio o oggetto è bloccato dietro una missione.
- Nessuna missione, avviso o inseguimento parte da solo: la polizia reagisce solo ai reati.
