# Stato dei lavori: leggere prima di iniziare e prima di ogni consegna

Aggiornato il 28 dicembre 2026, ore 10:25. Gioco online: versione 76.
Lo aggiorna Claude, che monta tutto e pubblica. Antigravity lo legge e basta.

| Chi | Cosa | Stato |
|---|---|---|
| Claude | Persone che camminano, soldati, viaggiatori in stazione | Fatto, online |
| Claude | Auto: sportiva, berlina, ammiraglia, SUV, familiare, utilitaria, pattuglia | Fatto, online |
| Claude | Castel Sant'Elia, Nepi, Civita Castellana, strade, luce | In corso |
| Claude | Mare, isola, spiagge di Santoria e guida delle barche | Da fare: vedi `SANTORIA.md` |
| Claude | Palazzi e arredi di Santoria, Boniland, Oliland, Gugghiland, Leolandia; porto e lungomare di Santoria | In corso, a partire da Santoria |
| Muse | Testi del gioco: insegne, frasi, annunci, voli, missioni | Da fare in `muse/testi.json`: vedi `TESTI-MUSE.md`. Niente modelli 3D: quelli già fatti sono in `EREDITA-MUSE.md` |
| Antigravity | Treni, tram, autobus, furgone, camion, TIR, moto, trattore, elicotteri, aerei | Consegnato alle 10:10. Treni, aerei, elicotteri e autobus approvati; il resto da correggere: vedi `CORREZIONI-ANTIGRAVITY.md` |
| Antigravity | Barche di Santoria | Dopo `mezzi.js`, in `gemini/barche.js`: vedi `SANTORIA.md` |
| Antigravity | Aeroporto dove si entra | Terzo lavoro, dopo `barche.js`: vedi `AEROPORTO.md` |
| Antigravity | Interno della stazione | Quarto lavoro, dopo l'aeroporto |

## Per non farsi i dispetti

1. Ognuno scrive solo nella propria cartella: Antigravity in `gemini/`, Muse solo `muse/testi.json`.
2. **Le auto normali e le persone sono già fatte: nessuno le rifaccia.**
3. Prima di lavorare: `git pull`. Prima di inviare: `git pull --rebase`, poi `git push`. Mai `push --force`.
4. Un file per volta. Consegnato il primo, si aspetta l'esito scritto qui sopra.
5. Niente finisce nel gioco da solo: Claude controlla pesi, misure e aspetto, poi lo monta.
6. Misure: vanno bene `larghezza`, `altezza` e `profondita` (edifici) oppure `lunghezza` (mezzi), in metri.
