# Correzioni per Muse, prima consegna (47 modelli)

**Va bene, da tenere:** pesi sotto i limiti, al massimo 6 mesh per modello, basi a terra, forme varie, nomi chiari, ombrellone, barca, banchina, faro.

**Non va:** l'insieme sembra un cartone animato. L'obiettivo sono le immagini in `riferimenti/`.

## Esito della seconda consegna (ore 10:03)
Migliorati: basi a terra, giardini, terrazze, balconi, camini, ghiaccioli. **Non approvata**, perché restano:
- muri giallo, verde e rosso acceso senza grana né sporco; vetri ancora neri con strisce bianche in diagonale: toglierle;
- nella torretta di `palazzo_acqua_torretta` la finestra in basso è ancora solo una cornice;
- palle verdi al posto degli alberi: servono chiome irregolari con foglie;
- fumo dei camini fatto di palline solide: toglierlo, lo fa il gioco;
- pupazzi di neve, sci e regali uguali davanti a ogni casa: toglierli, sono arredi a parte;
- `abete_innevato` è un albero di Natale con stella e palline: serve un abete del bosco;
- cornici bianche troppo spesse e strisce azzurre luminose sui grattacieli: ridurle.

Il riferimento per materiali e colori è `riferimenti/oliland.jpg`: cemento e intonaco macchiati, vetri scuri, poche tinte.

## Per tutti gli edifici
1. Colori troppo accesi e piatti. Usare tinte da intonaco vero, meno sature, con grana, macchie, colature sotto i davanzali e zoccolo più scuro. Oggi il muro è una tinta unita.
2. Finestre nere e piatte. Vetro arretrato di 15-20 cm nel muro, tende o interni appena visibili, riflesso del cielo nella texture, alcune persiane socchiuse.
3. Tetti in tinta unita. Servono i coppi in rilievo sul bordo e in texture sul resto, gronde, pluviali, camini.
4. Piano terra vivo: negozi, portoni diversi, insegne con nomi inventati, tende, lampioni a muro.
5. Fianchi e retro quasi vuoti: nel gioco ci si gira intorno.
6. Il limite in alta è 15.000 triangoli e i palazzi ne usano circa 7.000: c'è spazio per il dettaglio.

## Singoli modelli
- `palazzo_acqua_torretta`: le due finestre in basso della torretta hanno solo la cornice, manca il vetro.
- Grattacieli di Boniland e Gugghiland: usano da 450 a 3.000 triangoli su 15.000 e sembrano piastrelle. Servono montanti in rilievo, vetri che riflettono il cielo con variazioni leggere, atrio alto e illuminato, terrazze, impianti sul tetto.
- `grattacielo_rosa_gradoni`, `grattacielo_rosa_cilindro`: rosa più chiaro ed elegante, non magenta scuro.
- `castello_pietra`, `castello_rosa`: pietre di misure diverse e non mattoni uguali, bordi consumati, merli più spessi.
- Chalet: neve con spessore e bordo irregolare, ghiaccioli, legno con venature.
- `abete_innevato`: rami veri a ciuffi al posto dei coni impilati.

## Come procedere
Rifare **solo `santoria.js`**, confrontarlo con le immagini di riferimento, inviarlo e fermarsi. Gli altri quattro file partono dopo l'esito in `STATO.md`. Meglio un file fatto bene che cinque di corsa.
