# Lavoro leggero per Muse: i testi del gioco

Niente 3D. Un solo file, `muse/testi.json`, che il gioco legge così com'è. Italiano corretto, frasi brevi e spiritose, adatte a tutti.

```json
{
  "negozi":   { "santoria": [], "boniland": [], "oliland": [], "gugghiland": [], "leolandia": [] },
  "passanti": { "santoria": [], "boniland": [], "oliland": [], "gugghiland": [], "leolandia": [], "castel_santelia": [], "nepi": [], "civita_castellana": [] },
  "stazione": [],
  "aeroporto": [],
  "voli":     [ { "numero": "AB 101", "destinazione": "Santoria", "ora": "09:15", "gate": "A1" } ],
  "barche":   [],
  "missioni": [ { "titolo": "", "testo": "", "da": "", "a": "", "mezzo": "", "premio": 0 } ]
}
```

- `negozi`: 25 insegne inventate per città, massimo 22 lettere.
- `passanti`: 25 frasi per luogo, massimo 70 lettere.
- `stazione`, `aeroporto`: 25 annunci ciascuno, massimo 110 lettere. Dove serve un nome scrivere `{treno}`, `{citta}`, `{binario}`, `{volo}`, `{gate}`.
- `voli`: 30 voli tra Santoria, Boniland, Oliland, Leolandia e Aeroporto Internazionale. Numeri che iniziano con AB.
- `barche`: 40 nomi inventati di barche.
- `missioni`: 40 missioni pacifiche: consegne, taxi, corse, traghetti, soccorsi, giri turistici. `da` e `a` sono nomi di città del gioco. `mezzo`: auto, treno, barca, aereo, elicottero, autobus o piedi. `premio` tra 50 e 1500.

Vietati: persone, negozi, marchi e compagnie reali, politica, religione, parolacce, prese in giro degli abitanti.
Prima di inviare: controllare che il JSON sia valido, le quantità giuste e nessuna frase ripetuta.
