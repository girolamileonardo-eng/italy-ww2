# Stato dei lavori: leggere prima di iniziare e prima di ogni consegna

**Chi fa cosa e in che ordine: `PIANO.md`. Se due file si contraddicono, vale `PIANO.md`.**

Aggiornato il 28 dicembre 2026, ore 11:20. Gioco online: versione 83.
Lo aggiorna Claude, che monta tutto e pubblica. Antigravity lo legge e basta.

| Chi | Cosa | Stato |
|---|---|---|
| Claude | Persone che camminano, soldati, viaggiatori in stazione | Fatto, online |
| Claude | Auto: sportiva, berlina, ammiraglia, SUV, familiare, utilitaria, pattuglia | Fatto, online |
| Claude | Castel Sant'Elia, Nepi, Civita Castellana, strade, luce | In corso |
| Claude | Mare, isola, spiagge di Santoria e guida delle barche | Da fare: vedi `SANTORIA.md` |
| Claude | Palazzi e arredi di Santoria, Boniland, Oliland, Gugghiland, Leolandia; porto e lungomare di Santoria | In corso, a partire da Santoria |
| Muse | `testi.json`, `testi2.json`, `testi3.json` | **Approvati** (5ca4e2e) |
| Muse | `insegne.js`: insegne, cartelli, tabelloni, manifesti, icone | **Approvato, compreso il ritocco** (9ad3d2c) |
| ChatGPT | `suoni.js`, `missioni.js`, `radio.js`, `meteo.js` | **Approvati** (7565d44), Claude li monta |
| ChatGPT | Grafica di Gugghiland e Leolandia | **`casa_a`, `casa_b` e `orso_seduto` approvati** (52c2a76): livello giusto. **`chalet_a`, `chalet_b`, `abete_a` approvati** (0f8d9df) con una correzione: tra il triangolo del frontone e lo spiovente si vede il cielo, il frontone deve arrivare fino al tetto. Continuare con tutti gli altri senza aspettare |
| ChatGPT | `casa_c` ... `casa_f` | **Approvate** (60e73bc) |
| ChatGPT | `castello`, `grattacielo_a/b/c` | **Da rifare** (5035ed8). Castello: muri in blocchi di pietra rosa come nel riferimento, non intonaco liscio; portone di legno con ferri e arco; torri più slanciate e di altezze diverse, merli, bandiere, cornici. Grattacieli: vetro rosato e non grigio-blu, montanti e solai in rilievo, forma non a scatola (gradoni, spigoli smussati o torsione), atrio alto, terrazza e impianti sul tetto. Usare il dettaglio disponibile: 15.000 triangoli, oggi 2.500 |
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

## Aggiornamento 28/12, ore 11:30
- ChatGPT, `leolandia.js`: **approvata** (ritoccare le foglie di pino e abeti). `gugghiland.js`: approvati case, orsi, fontana, negozi, arredi; da rifare castello, mura, porta, torre, grattacieli.
- ChatGPT, prossimo lavoro: `borghi.js`, le case di Castel Sant'Elia, Nepi e Civita Castellana.
- Muse, prossimo lavoro dopo `dettagli.js`: metropolitana completa, specifiche in `muse/METRO.md`, pagina di prova `muse/prova-metro.html`.
- Antigravity, `aeroporto.js`: ricevuto (a4f1fc6), in controllo.

## Aggiornamento 28/12, ore 11:35
- Muse, `dettagli.js`: **approvati** vetrine, portoni, finestre, targhe, numeri civici, tombini, griglie, tende, ruggine, intonaco scrostato, colature, manifesto strappato. **Non usati**: crepe, muschio, umidità, toppa. Nessun ritocco richiesto: passa alla metropolitana.
- Antigravity, `aeroporto.js` e `stazione.js`: misure e pianta **vanno bene**, dettaglio **da rifare** (100-1.000 triangoli per pezzo, edifici come scatole lisce). Foto: `gemini/controllo-aeroporto-stazione.jpg`.

## Aggiornamento 28/12, ore 11:50
- ChatGPT, `borghi.js`: **approvati** tutti i 19 modelli. Prossimo lavoro: `servizi.js`, `carburante.js`, `ricercato.js`, `prova-inseguimento.html`. Il castello e i grattacieli di Gugghiland per ora restano come sono.

## Aggiornamento 28/12, ore 12:10
- ChatGPT, `borghi.js`: **montato nel gioco** (versione 85): 463 case a Nepi, Castel Sant'Elia e Civita Castellana. Restano da montare arco_vicolo, fontana, pozzo, panchina, lampione, vaso.
- Muse, `metro.js` passo 1: **molto buono** (f48848d). Si prosegue col treno.
- Caserme: a Nepi e Civita Castellana sono dei Carabinieri, insegne corrette.

## Aggiornamento 28/12, ore 12:25
- Muse, `metro.js`: **montata nel gioco** (versione 86). Muse continua con i soccorsi (`muse/SOCCORSI.md`).
- Antigravity, `aeroporto.js`, `stazione.js`, `edifici.js`: **approvati**, da montare (Claude). Nessun nuovo lavoro per ora.
- ChatGPT, `forze.js` e `caserme.js`: **consegnati, non rifarli**. Le livree vanno bene; alle scritte pensa Claude.
- ChatGPT, **restano**: `servizi.js` (distributori e colonnine), `carburante.js`, `ricercato.js` (stelle e inseguimenti), `suoni_sirene.js`, `prova-inseguimento.html`. Un file per volta, inviato subito appena finito.

## Aggiornamento 28/12, ore 12:25 (bis): distributori
- `servizi.js` (distributori e colonnine) lo fa **Claude**. ChatGPT e Antigravity **non** lo fanno.
- ChatGPT fa solo: `ricercato.js`, `carburante.js`, `suoni_sirene.js`, `prova-inseguimento.html` (con un distributore finto, una scatola).

## Aggiornamento 28/12, ore 12:55
- Antigravity `edifici.js`: **montato** (87). ChatGPT `ricercato.js` e `suoni_sirene.js`: **montati** (88), con le auto del gioco e livree nuove. `carburante.js`: approvato, da montare.
- Muse: ambulanza, autopompa, ospedale, pronto soccorso, postazione 118, logica, suoni, prova. Antigravity: `soccorsi-mezzi.js`, `caserma_vf.js`, `eliambulanza.js`, `attrezzature.js`.

## Aggiornamento 28/12, ore 13:50 — vale questa divisione
Gioco online: "Il Regno dei 3 Comuni", versione 97.
- **Montati e approvati, non rifarli**: metropolitana, soccorsi (mezzi, sedi, attrezzature, eliambulanza), aeroporti visti da fuori, stazioni dei treni all'interno (`muse/stazione-interno.js`), arredo dei borghi (`muse/arredo-borghi.js`), palazzi di Santoria/Oliland/Boniland, benzina, polizia e arresto con agenti a piedi, meteo.
- **Muse, in corso**: `muse/interni-locali.js` (negozi, bar, officina, banca, caserma, pronto soccorso).
- **Antigravity, in corso**: `gemini/aeroporto-interno.js`, poi `gemini/citta-nuove.js` (Leolandia e Gugghiland). Aggiornare `gemini/A-CHE-PUNTO.md` a ogni pezzo.
- **Claude**: collega le consegne, prova e pubblica.
- **Per tutti**: niente pupazzi nel gioco, le persone le disegna `L.F.strati`. I disegni su canvas vanno fatti ciascuno su una tela propria: in `arredo-borghi.js` un raggio negativo in `arcTo` cancellava tutte le insegne (corretto da Claude nella copia del gioco).
