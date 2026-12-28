# Antigravity: lavoro completo, senza controlli intermedi

Tre file, in quest'ordine: `aeroporto.js`, `stazione.js` (da migliorare, non da riscrivere: stessi nomi e misure), `edifici.js` (nuovo: Boniland, Oliland, Santoria).

## Non ripartire da capo
Prima guarda ogni pezzo che esiste già e dagli un voto da 1 a 10.
- 8 o più: resta com'è, non si tocca.
- da 5 a 7: tieni la base e aggiungi solo quello che manca.
- sotto 5: si rifà quel pezzo, solo quello.
Lavora sul file esistente: non cancellarlo e non riscriverlo da zero.

## Soglia minima al dettaglio alto
| Tipo di pezzo | Triangoli | Materiali |
|---|---|---|
| Edificio con interno | 12.000-20.000 | max 5 |
| Palazzo solo esterno | 6.000-12.000 | max 5 |
| Banco, bar, negozio, edicola | 3.000-6.000 | max 4 |
| Arredo piccolo | 1.500-3.000 | max 3 |
Dettaglio medio: un terzo. Leggero: sotto 400. Se un pezzo già fatto è sotto il minimo, aggiungi i particolari che mancano: non buttarlo. I triangoli devono servire a particolari che si vedono, non a suddividere superfici piatte.

## Regole di qualità
- Nessuna scatola: ogni spigolo in vista è smussato (1-3 cm), ogni pannello ha spessore, ogni parete ha zoccolo, giunti e cornice.
- Nessuna superficie grande a tinta unita: texture su canvas 512 o 1024 con sporco, giunti, usura, e mappa di rugosità.
- Ombra negli angoli con i colori dei vertici.
- Porte, finestre e vetri hanno telaio, spessore, maniglie, guarnizioni.
- Gli oggetti sono riconoscibili da soli: bottiglie, tazze, giornali, tastiere, telefoni, valigie. Mai cubetti colorati.
- Niente pezzi che si compenetrano, facce che sfarfallano, fessure, oggetti sospesi, facce mancanti viste da dentro.
- Nessun marchio reale, nessun edificio reale copiato.

## Controllo che fai tu, su ogni pezzo
1. Misura triangoli, materiali e dimensioni con `renderer.info` e `Box3`: scrivi i numeri veri.
2. Scatta 4 foto: fronte a 10 m, angolo a 5 m, da 1 m, e dall'interno a 1,65 m di altezza.
3. Guarda ogni foto e dai un voto da 1 a 10. Sotto 8: scrivi il difetto, correggi, rifai la foto.
4. Solo quando tutti i pezzi sono almeno 8 il lavoro è finito.
Metti le foto finali in `contributi/gemini/foto/` (JPG, massimo 200 KB l'una) e la tabella con numeri e voti in `contributi/gemini/controllo-finale.md`.
