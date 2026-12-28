# Stato dei lavori: leggere prima di iniziare e prima di ogni consegna

**Chi fa cosa e in che ordine: `PIANO.md`. Se due file si contraddicono, vale `PIANO.md`.**

Aggiornato il 28 dicembre 2026, ore 11:05. Gioco online: versione 81.
Lo aggiorna Claude, che monta tutto e pubblica. Antigravity lo legge e basta.

| Chi | Cosa | Stato |
|---|---|---|
| Claude | Persone che camminano, soldati, viaggiatori in stazione | Fatto, online |
| Claude | Auto: sportiva, berlina, ammiraglia, SUV, familiare, utilitaria, pattuglia | Fatto, online |
| Claude | Castel Sant'Elia, Nepi, Civita Castellana, strade, luce | In corso |
| Claude | Mare, isola, spiagge di Santoria e guida delle barche | Da fare: vedi `SANTORIA.md` |
| Claude | Palazzi e arredi di Santoria, Boniland, Oliland, Gugghiland, Leolandia; porto e lungomare di Santoria | In corso, a partire da Santoria |
| Muse | `testi.json`, `testi2.json`, `testi3.json` | **Approvati** (5ca4e2e) |
| Muse | `insegne.js`: insegne, cartelli, tabelloni, manifesti, icone | **Approvato** (b029b1f). Ritocco: nel tabellone lo stato esce dal bordo o diventa troppo piccolo |
| ChatGPT | `suoni.js`, `missioni.js`, `radio.js`, `meteo.js` | **Approvati** (7565d44), Claude li monta |
| ChatGPT | Grafica di Gugghiland e Leolandia | **`casa_a`, `casa_b` e `orso_seduto` approvati** (52c2a76): livello giusto. **`chalet_a`, `chalet_b`, `abete_a` approvati** (0f8d9df) con una correzione: tra il triangolo del frontone e lo spiovente si vede il cielo, il frontone deve arrivare fino al tetto. Continuare con tutti gli altri senza aspettare |
| Antigravity | `mezzi.js` | **Approvato** (42ffc01), nel gioco dalla versione 78 |
| Antigravity | `barche.js` | **Approvato** (320fcfa), nel gioco dalla versione 81. Da rifinire dopo: molti meno triangoli del limite, servono interni e dettagli sugli yacht |
| Antigravity | `collaudo.md` | **Ricevuto** (fae9db4), 42 difetti. Li corregge Claude, partendo dai gravi |
| Antigravity | Aeroporto dove si entra | Terzo lavoro, dopo `barche.js`: vedi `AEROPORTO.md` |
| Antigravity | Interno della stazione | Quarto lavoro, dopo l'aeroporto |

## Per non farsi i dispetti

1. Ognuno scrive solo nella propria cartella: Antigravity in `gemini/`, Muse solo i testi in `muse/`, ChatGPT in `chatgpt/`.
2. **Le auto normali e le persone sono già fatte: nessuno le rifaccia.**
3. Prima di lavorare: `git pull`. Prima di inviare: `git pull --rebase`, poi `git push`. Mai `push --force`.
4. Un file per volta, ma senza aspettare: finito uno, si passa al successivo.
5. Niente finisce nel gioco da solo: Claude controlla pesi, misure e aspetto, poi lo monta.
6. Misure: vanno bene `larghezza`, `altezza` e `profondita` (edifici) oppure `lunghezza` (mezzi), in metri.
