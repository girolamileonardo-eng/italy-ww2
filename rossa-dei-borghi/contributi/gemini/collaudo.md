# Collaudo gioco online — La Rossa dei Borghi

- **URL provato:** `https://girolamileonardo-eng.github.io/italy-ww2/rossa-dei-borghi/`
- **Versione provata:** Versione 80 (28 dicembre 2026)
- **Grafica:** Media (`#grafica = media`)
- **Errori in console:** 0
- **Nota FPS:** il gioco non mostra un contatore FPS numerico sullo schermo; è riportata la fluidità percepita in ciascuno dei 6 scenari (fluida ~30–60 fps senza scatti evidenti su PC Windows).

## Fluidità per scenario

| Scenario | Fluidità / FPS percepiti |
|---|---|
| Piazza di Castel Sant'Elia | Fluida (~45–60 fps percepiti), nessun micro-scatto camminando o ruotando la visuale |
| Lungomare di Santoria | Fluida (~45–60 fps percepiti), lieve incaglio collisione contro i tronchi sul marciapiede |
| Centro di Boniland | Fluida (~45–60 fps percepiti), nessun calo apprezzabile |
| Stazione (banchina e treno fino a 142 km/h) | Fluida (~40–55 fps percepiti) sia a piedi sia in marcia |
| In auto a 150 km/h (picco 197 km/h in autostrada) | Fluida (~45–60 fps percepiti), sterzo nervoso ad alta velocità e lieve aliasing sui guardrail |
| In elicottero (fino a 176 km/h e 107 m di quota) | Fluida (~40–55 fps percepiti) anche a lunga distanza di visuale senza scatti di caricamento |

## Difetti riscontrati (una riga per difetto: dove | cosa si vede | gravità)

- **Generale / Mappa** | Nella sovrimpressione `Mappa` le etichette e le icone attorno a Castel Sant'Elia e Nepi si sovrappongono rendendo difficile la lettura | **medio**
- **Generale / Comandi** | Cliccare sul canvas per attivare la visuale fa sparare subito il mitra equipaggiato sprecando colpi | **medio**
- **Generale / Comandi** | A piedi le frecce destra/sinistra non ruotano la telecamera (funziona solo il trascinamento del mouse) | **lieve**
- **Generale / Montagna sullo sfondo** | Il grande picco innevato mostra un taglio verticale piatto e innaturale sul fianco, visibile da più zone | **medio**
- **Piazza di Castel Sant'Elia** | Nella schermata "Esplora le zone" la parete rocciosa ha texture stirate verticalmente e uno stacco netto tra roccia e prato | **medio**
- **Piazza di Castel Sant'Elia** | A destra della porta del borgo e sul parcheggio in selciato compaiono strisce scure e artefatti d'ombra triangolari allungati | **medio**
- **Piazza di Castel Sant'Elia** | Giunzione scura verticale visibile tra la torre dell'orologio e il muro dell'arco | **lieve**
- **Piazza di Castel Sant'Elia** | Sull'asfalto fuori dalla porta si notano sottili linee di giunzione poligonali e una fascia marrone netta tra selciato e asfalto | **lieve**
- **Piazza di Castel Sant'Elia** | Un'auto parcheggiata (*Tuscia, familiare* blu) presenta una fessura tra cofano e parabrezza e un'ombra triangolare seghettata sotto il telaio | **medio**
- **Piazza di Castel Sant'Elia** | Le targhe bianche sulla porta di pietra sono vuote e alcuni tetti dietro le mura appaiono piatti e privi di dettaglio | **lieve**
- **Piazza di Castel Sant'Elia** | Un furgone del traffico passa molto stretto nell'arco accanto al lampione doppio rischiando compenetrazioni | **medio**
- **Lungomare di Santoria** | Una foglia triangolare verde di palma fluttua staccata accanto alla chioma | **medio**
- **Lungomare di Santoria** | Artefatto poligonale blu scuro visibile dietro la scritta `Mitra` nell'angolo in alto a destra | **medio**
- **Lungomare di Santoria** | La segnaletica orizzontale tratteggiata bianca lungo il viale si sovrappone in modo seghettato | **medio**
- **Lungomare di Santoria** | Fessura arancione visibile sul montante posteriore del SUV parcheggiato (*Serpe Q*) | **lieve**
- **Lungomare di Santoria** | Linee poligonali scure sull'asfalto vicino ai piedi del giocatore e fronde di palma spigolose in primo piano | **lieve**
- **Lungomare di Santoria** | Palme e alberi del viale spuntano direttamente dal cemento/asfalto senza aiuole o cordoli alla base | **lieve**
- **Lungomare di Santoria** | Il lungomare termina di colpo contro la linea dell'orizzonte e il sottotitolo giallo nell'HUD tocca quasi gli stemmi in alto a sinistra | **lieve**
- **Centro di Boniland** | Durante la camminata il mitra impugnato dal personaggio compenetra la gamba destra e il pavimento (riprodotto anche alla Base Elicotteri) | **medio**
- **Centro di Boniland** | Le insegne `BONILAND` e `TORRE DELL'INTELLIGENZA` sporgono oltre gli spigoli inclinati dei grattacieli elicoidali | **medio**
- **Centro di Boniland** | Passaruota sfaccettati e lieve fessura sul montante posteriore dell'auto rossa parcheggiata | **lieve**
- **Centro di Boniland** | Striscia chiara sull'orizzonte lontano e piccolo puntino nero fluttuante vicino alla montagna a sinistra | **lieve**
- **Stazione** | Una volta in marcia sul treno il tasto `Scendi (E)` sparisce e, anche frenando a `0 km/h` lontano da una stazione, non è più possibile scendere se non tornando al menu principale | **grave**
- **Stazione** | Uscendo dalla stazione i binari salgono con pendenza irrealistica, una lastra piatta di cemento attraversa i binari e i pali della catenaria restano sospesi in modo innaturale sulle scarpate | **medio**
- **Stazione** | Il messaggio `E: prendi il treno` appare già sulle scale esterne prima della banchina e la finestra scelta linea si sovrappone leggermente al testo `E:` in basso | **lieve**
- **Stazione** | Macchie scure irregolari sulle pareti/soffitto del sottopasso, triangoli della pensilina che tagliano gli angoli inferiori della visuale treno e ciuffi d'erba sporgenti in orizzontale dalle scarpate | **medio**
- **Stazione** | Piccoli puntini scuri fluttuanti nel cielo sopra gli alberi durante la corsa in treno | **lieve**
- **In auto a 150 km/h** | In autostrada (casello di Nepi) e alla Base Elicotteri una coupé sportiva bassa nera viene etichettata erroneamente `Serpe Q, SUV sportivo` | **medio**
- **In auto a 150 km/h** | Un singolo urto contro un muro urbano a `54 km/h` (dopo lievi urti precedenti) distrugge subito l'auto e lascia il personaggio steso compenetrato nella carcassa bruciata | **grave**
- **In auto a 150 km/h** | Triangoli di selciato compenetrano (z-fighting) l'asfalto stradale davanti alle strisce pedonali di Castel Sant'Elia | **medio**
- **In auto a 150 km/h** | Lo spartitraffico centrale dell'autostrada è una striscia piatta grigia senza barriera guard-rail/new jersey e sulla carreggiata opposta non compare traffico | **medio**
- **In auto a 150 km/h** | Un albero cresce sul bordo della carreggiata urbana, si notano aloni scuri sulle facciate e la targa posteriore dell'auto è bianca vuota | **lieve**
- **In elicottero** | Una lunga striscia d'ombra/giunzione scura dritta e netta taglia in diagonale campi e strade (visibile da terra fino a `65 m` di quota) | **grave**
- **In elicottero** | Un lungo viadotto ferroviario ad archi appare sospeso a mezz'aria sul fianco ripido della montagna innevata e tra collina e parete, con ritagli grigi piatti alla base | **grave**
- **In elicottero** | Giunzioni rettangolari nette tra zone di terreno di colore diverso e frutteti disposti in griglie geometriche troppo rigide | **medio**
- **In elicottero** | Alcune strade terminano bruscamente nel prato e piccoli gruppi di case risultano isolati in mezzo a pianure vuote | **medio**
- **In elicottero** | Un blocco rettangolare verde scuro verticale appare nel prato in lontananza dietro l'eliporto | **medio**
- **In elicottero** | L'elicottero militare usa cerchioni cromati lucidi da auto, le pale ferme dell'elicottero civile piegano molto verso il basso e in volo a 176 km/h il rotore non ha effetto scia/disco | **medio**
- **In elicottero** | Bordo grigio scuro netto sul piazzale dell'eliporto e cartello `BASE ELICOTTERI` con sostegni quasi invisibili | **lieve**
- **In elicottero** | All'orizzonte in alto a sinistra il mare incontra la terraferma con una linea piatta priva di costa | **lieve**
