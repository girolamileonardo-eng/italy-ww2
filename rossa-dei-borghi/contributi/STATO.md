# Stato dei lavori: leggere prima di iniziare e prima di ogni consegna

Aggiornato il 28 dicembre 2026, ore 10. Gioco online: versione 76.
Lo aggiorna Claude, che monta tutto e pubblica. Muse e Antigravity lo leggono e basta.

| Chi | Cosa | Stato |
|---|---|---|
| Claude | Persone che camminano, soldati, viaggiatori in stazione | Fatto, online |
| Claude | Auto: sportiva, berlina, ammiraglia, SUV, familiare, utilitaria, pattuglia | Fatto, online |
| Claude | Castel Sant'Elia, Nepi, Civita Castellana, strade, luce | In corso |
| Muse | Palazzi e arredi di Santoria, Gugghiland, Boniland, Oliland, Leolandia | Prima consegna vista, da rifare: vedi `CORREZIONI-MUSE.md` |
| Antigravity | Treni, tram, autobus, furgone, camion, TIR, moto, trattore, elicotteri, aerei, barche | Da consegnare in `gemini/mezzi.js` |
| Antigravity | Interni di aeroporto (check-in, controlli, imbarco) e stazione | Dopo i mezzi |

## Per non farsi i dispetti

1. Ognuno scrive solo nella propria cartella: Muse in `muse/`, Antigravity in `gemini/`.
2. **Le auto normali e le persone sono già fatte: nessuno le rifaccia.**
3. Prima di lavorare: `git pull`. Prima di inviare: `git pull --rebase`, poi `git push`. Mai `push --force`.
4. Un file per volta. Consegnato il primo, si aspetta l'esito scritto qui sopra.
5. Niente finisce nel gioco da solo: Claude controlla pesi, misure e aspetto, poi lo monta.
6. Misure: vanno bene `larghezza`, `altezza` e `profondita` (edifici) oppure `lunghezza` (mezzi), in metri.
