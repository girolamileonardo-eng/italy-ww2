# Aeroporto dove si entra a piedi: `gemini/aeroporto.js`

Terzo lavoro di Antigravity, dopo `mezzi.js` corretto e `barche.js`. Riferimento: `riferimenti/aeroporto-interno.jpg`.

## Come viene usato
Il giocatore entra dalla porta, fa il check-in, passa i controlli, arriva al gate e sale sull'aereo. Persone, movimento, porte e carte d'imbarco li programma Claude: qui servono solo i modelli.

## Modelli, uno per uno e affiancabili
`atrio` (modulo da 24 x 24 m, alto 9), `banco_checkin`, `nastro_bagagli`, `controllo_sicurezza`, `sala_imbarco` (modulo da 24 x 18 m), `gate`, `finger`, `ritiro_bagagli`, `bar`, `negozio`, `panchina_attesa`, `tabellone_voli`, `torre_controllo`, `carrello_bagagli`.

## Regole in più
- Interni veri: ci si cammina dentro. Pavimento piano a y = 0, passaggi larghi almeno 2,5 m, porte alte almeno 2,4 m.
- I moduli combaciano sui bordi: niente pareti doppie. Le pareti sono pezzi separati, di nome `parete_nord`, `parete_sud`, `parete_est`, `parete_ovest`, così si possono togliere.
- Le porte automatiche hanno due ante di nome `anta_sx` e `anta_dx`.
- `tabellone_voli` ha uno schermo di nome `schermo`: lo scrive il gioco.
- Ogni modello esporta anche `punti`: dove stanno le persone, per esempio `{ coda: [x, z], addetto: [x, z] }`.
- Niente luci: soffitti e pannelli luminosi con materiale emissivo.
- Triangoli in alta / media / leggera: moduli grandi 15.000 / 5.000 / 1.000, arredi 5.000 / 2.000 / 500. Massimo 8 mesh per modello, più i pezzi con nome.
- Nessuna compagnia, negozio o marchio reale.
