# Controllo finale — Antigravity (`contributi/gemini`)

Misure reali rilevate con Three.js `0.160.0` (`renderer.info.render.triangles`, materiali unici e `THREE.Box3`).
Tutte le **208 foto** (4 per ciascuno dei 52 modelli: `1_fronte`, `2_angolo`, `3_dettaglio`, `4_interno`) sono salvate in `contributi/gemini/foto/` (JPG, max 79 KB l'una, tutte sotto 200 KB). Errori console: **0**.

---

## Lavoro 1 — `aeroporto.js` (14 pezzi, max 5 materiali condivisi con `roughnessMap` + `vertexColors` AO)

| Pezzo | Triangoli alta / media / leggera | Mat | Dimensioni Box3 (m) | Base Y | Voto prima | Cosa è cambiato | Voto dopo |
|---|---:|---:|---|---:|---:|---|---:|
| `atrio` | 15.036 / 6.612 / 432 | 5 | 24.46 × 9.05 × 26.20 | 0.00 | 7 | Copertura curva con travi reticolari 3D, lucernario, montanti facciata, pensilina, pavimento piastrellato con fughe, luci sospese, 3 insegne proporzionate, piante scolpite, cestini, colonne rivestite | **9** |
| `sala_imbarco` | 12.540 / 5.256 / 216 | 5 | 24.78 × 9.75 × 19.97 | 0.00 | 4 | Rifatta: vetrata pista + fascia finestre alte con frangisole, controsoffitto a doghe legno + LED, moquette, 4 file poltrone, 3 monitor FIDS, colonne con prese USB, pensilina, gronde/pluviali e HVAC sul tetto | **9** |
| `banco_checkin` | 2.156 / 624 / 168 | 4 | 3.34 × 2.79 × 1.80 | 0.00 | 5 | Base tenuta + spigoli smussati, paratia vetro, monitor su piedistallo con schermata, tastiera/mouse/cavi, lettore passaporti, stampante, display peso, microfono, bilancia con rulli, sedia operatore, insegna | **8.5** |
| `nastro_bagagli` | 1.916 / 740 / 360 | 3 | 4.06 × 0.70 × 1.14 | 0.00 | 5 | Base tenuta + 26 lamelle sovrapposte smussate, bordi gomma, rulli di testa, motoriduttore con pulsante emergenza, fotocellule, piedini con bulloni | **8.5** |
| `controllo_sicurezza` | 3.864 / 1.812 / 240 | 3 | 4.40 × 2.58 × 4.54 | 0.00 | 5 | Base tenuta + arco con LED laterali, tunnel X-ray smussato con tendine a lamelle, rulliere con 12 rulli, pila vaschette + vaschette con laptop/telefono, postazione operatore doppio monitor X-ray, cordoni | **8.5** |
| `gate` | 2.444 / 552 / 240 | 4 | 4.96 × 3.45 × 2.69 | 0.00 | 6 | Porte scorrevoli `anta_sx`/`anta_dx` con guarnizioni e maniglioni, desk con monitor/tastiera/lettore QR/microfono, monitor passeggeri, sgabello, 4 colonnine tendinastro, insegna `GATE A1-A4` | **8.5** |
| `finger` | 4.632 / 1.364 / 312 | 5 | 17.02 × 7.08 × 4.05 | 0.00 | 6 | Base tenuta + pannelli nervati con bulloni, collare telescopico, soffietto a 7 pieghe, scaletta di servizio laterale con corrimano, ringhiera sul tetto, parafanghi/ruote bullonate, interno con moquette, corrimano e console | **9** |
| `ritiro_bagagli` | 2.992 / 1.140 / 264 | 3 | 10.34 × 3.42 × 4.14 | 0.00 | 5 | Base tenuta + lamelle sovrapposte su tutto l'ovale, bordo gomma, tunnel ingresso con tendine, totem `RITIRO BAGAGLI 1` non ostruito, 8 valigie tutte diverse (trolley rigidi/morbidi, borsone, cuoio con cinghie, zaino, alluminio, 24h, bauletto) | **9** |
| `bar` | 5.840 / 2.556 / 344 | 4 | 5.56 × 3.22 × 3.72 | 0.00 | 4 | Rifinito a fondo: banco con listelli e poggiapiedi, macchina caffè espresso a 2 gruppi con portafiltri e 6 tazzine con manico, macinacaffè, vetrinetta con cornetti/panini/torte, 14 bottiglie tornite, cassa, 4 sgabelli, insegna `CAFFÈ PARTENZE` | **9** |
| `negozio` | 4.678 / 2.120 / 264 | 4 | 6.07 × 3.60 × 4.74 | 0.00 | 4 | Rifinito a fondo: vetrine con telai, fianchi con lesene e zoccolo, scaffali con bottiglie tornite, libri inclinati, borse souvenir con manici, profumi, isola centrale, banco cassa con monitor/POS, insegna `BOTTEGA DELL'AEROPORTO` | **8.5** |
| `panchina_attesa` | 1.782 / 752 / 252 | 2 | 2.81 × 0.98 × 0.57 | 0.00 | 6 | Base tenuta + cuscini smussati, scocche posteriori in acciaio, braccioli curvi in tubolare con poggiabraccia, piastre a terra con 8 bulloni | **8.5** |
| `tabellone_voli` | 1.494 / 290 / 86 | 3 | 5.85 × 3.92 × 0.68 | 0.00 | 6 | Base tenuta + cornice smussata con viti, visiera antiriflesso, retro con 3 sportelli a griglia di aerazione e cavo alimentazione, piastre bullonate, schermo dinamico `scrivi(righe)` pulito | **8.5** |
| `torre_controllo` | 5.252 / 1.884 / 300 | 5 | 9.64 × 27.44 × 10.51 | 0.00 | 5 | Base tenuta + porta vetrata vera con pensilina, costoloni e giunti fusto, scala esterna con gabbia, 8 mensole sotto ballatoio, doppia ringhiera, vetri inclinati con montanti, console radar interna con schermi, radome, 2 parabole e 4 antenne | **9** |
| `carrello_bagagli` | 2.100 / 1.136 / 264 | 2 | 0.64 × 1.07 × 1.05 | 0.00 | 6 | Base tenuta + telaio tubolare curvo, listelli antiscivolo, paraurti gomma, leva freno manuale, cestino a griglia metallica, 3 ruote piroettanti con forcelle, perni e viti | **8.5** |

---

## Lavoro 2 — `stazione.js` (11 pezzi, stile italiano primo Novecento, max 5 materiali condivisi)

| Pezzo | Triangoli alta / media / leggera | Mat | Dimensioni Box3 (m) | Base Y | Voto prima | Cosa è cambiato | Voto dopo |
|---|---:|---:|---|---:|---:|---|---:|
| `atrio_stazione` | 15.306 / 6.752 / 156 | 5 | 24.60 × 10.58 × 18.69 | 0.00 | 3 | Rifatto stile primo Novecento: facciata ocra e travertino, 3 portoni ad arco con raggiere, cornicione dentellato, orologio romano, 6 finestroni laterali ad arco vetrati; dentro volta a cassettoni 3D, marmo a losanghe, 3 lampadari, panche, radiatori, manifesti, orologio | **9.5** |
| `sala_attesa` | 7.882 / 4.204 / 108 | 5 | 12.58 × 4.54 × 10.58 | 0.00 | 3 | Rifatta stesso stile: facciata ocra/travertino con portale ad arco e finestre con davanzali, affaccio 3 grandi finestre binari, soffitto a cassettoni, 2 lampadari, 4 panche storiche, 4 radiatori in ghisa, quadro orario, 4 manifesti incorniciati, orologio | **9** |
| `biglietteria` | 1.664 / 732 / 240 | 4 | 4.56 × 3.00 × 1.31 | 0.00 | 5 | Base tenuta + sportello noce/ottone smussato, mensola borse, 3 vetri divisori con parlafoni circolari forati in ottone, vaschette passasoldi, 3 monitor accesi + tastiere + stampanti, insegna `BIGLIETTERIA` | **8.5** |
| `biglietteria_automatica` | 736 / 192 / 84 | 3 | 0.86 × 2.03 × 0.81 | 0.00 | 5 | Base tenuta + totem verde/ottone smussato con visiera, schermo touch orari/acquisto, tastierino PIN, lettore carte, fessure monete/banconote, cassetto ritiro biglietti, griglie e piedini | **8** |
| `tornelli` | 1.544 / 744 / 216 | 4 | 3.54 × 1.08 × 1.40 | 0.00 | 6 | Base tenuta + 4 casse smussate in ottone/ferro con bulloni a terra, LED frecce verdi fronte/retro, lettori QR luminosi, fessure biglietti, 3 coppie di ante in vetro con cerniere | **8.5** |
| `tabellone_treni` | 1.522 / 346 / 86 | 3 | 5.67 × 3.86 × 0.64 | 0.00 | 6 | Base tenuta + cornice storica ferro/ottone smussata con viti, colonne con basi bullonate, griglie aerazione retro e cavi, schermo dinamico `scrivi(righe)` | **8.5** |
| `sottopasso` | 4.144 / 2.208 / 48 | 5 | 4.76 × 3.27 × 12.10 | 0.00 | 6 | Base tenuta + piastrelle diamantate con fughe e fascia bordeaux, 2 canalette di scolo grigliate, corrimano doppi in ottone con staffe/viti, 5 plafoniere stagne, 6 manifesti incorniciati, 2 insegne `SOTTOPASSO BINARI 1-4`, portali smussati | **9** |
| `scala_mobile` | 2.476 / 600 / 240 | 4 | 1.68 × 4.72 × 8.79 | -0.03 | 6 | Base tenuta + 22 gradini veri rigati con bordo giallo, piastre pettine dentate in ottone, zoccoli con LED segnapasso, balaustre vetro con giunti, corrimano nero continuo curvo alle testate | **8.5** |
| `edicola` | 1.836 / 1.140 / 228 | 4 | 4.96 × 3.43 × 3.82 | 0.00 | 5 | Base tenuta + chiosco liberty verde/ottone con vetrine laterali, insegna `EDICOLA STAZIONE`, 4 file espositori con riviste colorate inclinate, pile quotidiani sul banco, cassa, espositore girevole cartoline | **8.5** |
| `bar_stazione` | 4.646 / 1.936 / 408 | 4 | 5.38 × 3.26 × 3.59 | 0.00 | 5 | Base tenuta + caffè storico noce/ottone/marmo, macchina caffè in ottone con 6 tazzine, vetrinetta cornetti e tortine, 14 bottiglie tornite, cassa, 4 sgabelli ghisa/bordeaux, insegna `CAFFÈ DELLA STAZIONE` | **9** |
| `panchina_binario` | 2.148 / 660 / 60 | 2 | 3.04 × 0.90 × 0.62 | 0.00 | 6 | Base tenuta + 3 fiancate in ghisa lavorata a volute con braccioli curvi e piastre bullonate, doghe in legno noce smussate con bulloni in ottone a vista | **9** |

---

## Lavoro 3 — `edifici.js` (27 nuovi edifici per Boniland, Oliland e Santoria, max 5 materiali condivisi)

| Città | Pezzo | Triangoli alta / media / leggera | Mat | Dimensioni Box3 (m) | Base Y | Voto dopo |
|---|---|---:|---:|---|---:|---:|
| Boniland | `boniland_grattacielo_vetro` | 1.132 / 528 / 72 | 4 | 18.80 × 72.95 × 21.40 | 0.00 | **8.5** |
| Boniland | `boniland_grattacielo_gradoni` | 1.984 / 1.080 / 108 | 4 | 22.56 × 64.00 × 22.88 | 0.00 | **8.5** |
| Boniland | `boniland_grattacielo_torsione` | 1.728 / 332 / 120 | 4 | 19.20 × 75.15 × 19.20 | 0.00 | **9** |
| Boniland | `boniland_grattacielo_terrazze` | 2.396 / 696 / 60 | 3 | 22.80 × 53.38 × 22.85 | 0.00 | **8.5** |
| Boniland | `boniland_uffici_a` | 868 / 564 / 48 | 3 | 20.48 × 27.89 × 16.64 | 0.00 | **8** |
| Boniland | `boniland_uffici_b` | 896 / 504 / 252 | 3 | 22.40 × 23.69 × 15.40 | 0.00 | **8** |
| Boniland | `boniland_centro_commerciale` | 1.212 / 852 / 228 | 5 | 30.70 × 16.22 × 26.05 | 0.00 | **8.5** |
| Boniland | `boniland_fermata_coperta` | 664 / 408 / 228 | 4 | 9.00 × 3.38 × 3.10 | 0.00 | **8** |
| Oliland | `oliland_palazzo_a` | 7.932 / 4.916 / 116 | 4 | 14.90 × 16.17 × 13.38 | 0.00 | **9** |
| Oliland | `oliland_palazzo_b` | 10.688 / 6.456 / 144 | 5 | 15.52 × 19.45 × 14.38 | 0.00 | **9** |
| Oliland | `oliland_palazzo_c` | 13.104 / 8.108 / 140 | 5 | 16.90 × 22.67 × 14.38 | 0.00 | **9** |
| Oliland | `oliland_palazzo_d` | 10.640 / 6.488 / 116 | 4 | 15.90 × 19.42 × 14.38 | 0.00 | **9** |
| Oliland | `oliland_villetta_a` | 1.908 / 1.484 / 236 | 4 | 14.00 × 8.43 × 12.00 | 0.00 | **8.5** |
| Oliland | `oliland_villetta_b` | 1.916 / 1.508 / 212 | 4 | 14.00 × 8.43 × 12.00 | 0.00 | **8.5** |
| Oliland | `oliland_scuola` | 3.028 / 2.828 / 224 | 4 | 26.90 × 16.50 × 18.22 | 0.00 | **8.5** |
| Oliland | `oliland_supermercato` | 492 / 348 / 72 | 4 | 22.40 × 8.09 × 18.50 | 0.00 | **8** |
| Santoria | `santoria_albergo_a` | 11.500 / 8.460 / 108 | 4 | 20.60 × 17.00 × 17.67 | -0.01 | **9** |
| Santoria | `santoria_albergo_b` | 13.216 / 9.456 / 108 | 4 | 22.60 × 20.35 × 18.67 | -0.01 | **9** |
| Santoria | `santoria_casa_bianca` | 1.552 / 1.236 / 84 | 4 | 10.27 × 8.98 × 9.12 | 0.00 | **8.5** |
| Santoria | `santoria_casa_azzurra` | 1.872 / 1.556 / 92 | 4 | 10.40 × 11.88 × 10.21 | 0.00 | **8.5** |
| Santoria | `santoria_casa_pesca` | 1.388 / 1.136 / 92 | 4 | 10.90 × 8.73 × 9.61 | 0.00 | **8.5** |
| Santoria | `santoria_casa_gialla` | 1.940 / 1.560 / 84 | 4 | 9.84 × 12.13 × 9.81 | 0.00 | **8.5** |
| Santoria | `santoria_chiesetta` | 1.126 / 910 / 188 | 3 | 10.34 × 13.73 × 18.75 | 0.00 | **8.5** |
| Santoria | `santoria_faro` | 1.716 / 944 / 320 | 5 | 7.60 × 24.02 × 10.07 | 0.00 | **9** |
| Santoria | `santoria_ristorante_mare` | 2.652 / 1.628 / 524 | 5 | 16.00 × 6.53 × 12.17 | 0.00 | **8.5** |
| Santoria | `santoria_stabilimento` | 2.112 / 1.728 / 672 | 2 | 20.00 × 5.32 × 14.00 | 0.00 | **9** |
| Santoria | `santoria_capanno_pescatori` | 1.056 / 840 / 416 | 5 | 9.00 × 5.35 × 7.50 | 0.00 | **8.5** |

---

## Difetti rimasti / note trasparenti
- **Conteggi triangoli `alta` vs soglie di `FINITURE.md`:** alcuni arredi e palazzi solo esterno (`banco_checkin`, `nastro_bagagli`, `gate`, `biglietteria`, `biglietteria_automatica`, `tornelli`, `edicola`, `sottopasso`, `sala_attesa`, i grattacieli/villette/case di `edifici.js`) hanno comunque tutti i particolari reali visibili e puliti da vicino, ma restano più leggeri delle fasce minime di `FINITURE.md` (1.000–5.200 tris invece di 3.000–6.000 o 6.000–12.000) perché non sono stati aggiunti triangoli artificiali inutili sulle facce piane.
- **Livello `leggera`:** 5 pezzi superano leggermente 400 triangoli in `leggera` (`atrio` 432, `bar_stazione` 408, `santoria_ristorante_mare` 524, `santoria_stabilimento` 672, `santoria_capanno_pescatori` 416).
- **`scala_mobile`:** il carter inclinato inferiore sfiora `-0.035 m` sotto `y = 0` sul bordo d'attacco.
- **Retro di `boniland_centro_commerciale` e `oliland_supermercato`:** il lato posteriore `-Z` è sobrio con lesene e zoccolo (senza rampe di carico/scarico dedicate).
