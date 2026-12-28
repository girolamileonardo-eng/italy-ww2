# Soccorsi: come si costruisce ogni pezzo

Misure in metri. X = lunghezza (muso verso +X), Y = alto, Z = largo. Origine al centro del mezzo, Y=0 a terra.

## Metodo per la carrozzeria (vale per tutti i mezzi)
Vietato partire da un BoxGeometry. Ogni carrozzeria si fa così:
1. Profilo laterale: i punti dati sotto, uniti con curve morbide, almeno 60 punti.
2. Sezioni: per ogni punto del profilo una sezione a U rovesciata con spigoli smussati di 8-12 cm e fianchi che rientrano di 4-6 cm verso il tetto. Almeno 14 punti per sezione.
3. Passaruota: buchi veri nel fianco, raggio ruota + 7 cm, con bordo rialzato di 2 cm e interno nero profondo 25 cm.
4. Vetri: pannelli separati, arretrati di 1 cm rispetto alla lamiera, guarnizione nera di 2 cm, vetro scuro lucido (roughness 0,08). Dentro si intravedono sedili e cruscotto.
5. Linee di porta: solchi neri larghi 6 mm e profondi 1 cm. Maniglie, cerniere, tappo carburante.
6. Scritte e fasce: una texture canvas 2048x1024 per fiancata, disegnata in scala con le misure sotto, mai testo in 3D.
7. Fari: conca, parabola cromata, vetro. Luci posteriori rosse, arancioni e bianche separate.
8. Sotto: telaio nero, assi, serbatoio, marmitta. Si vedono quando il mezzo si ribalta.
9. Sporco: più scuro nei 40 cm in basso, polvere dietro le ruote, colature sotto le serrande.

## AMBULANZA (furgone tipo Ducato, passo medio, tetto alto; la versione vera del 118 del Lazio)
Lunghezza 5,41, larghezza 2,05, altezza 2,52, con i lampeggianti 2,75. Passo 3,45: ruote anteriori a X=+1,76, posteriori a X=-1,69. Raggio ruota 0,35, larghezza 0,22, a Z=±0,87. Cerchi in acciaio con coppa grigia.
Profilo: (2,70 0,35) (2,72 0,75) (2,66 1,05) cofano corto e molto inclinato (2,15 1,32) base parabrezza (1,35 2,15) cima parabrezza (1,15 2,38) (0,70 2,52) tetto piatto (-2,65 2,52) (-2,71 2,35) coda verticale (-2,71 0,40).
- Muso: paraurti nero alto fino a Y=0,75, calandra nera larga e bassa, fari alti e allungati agli angoli che salgono sul parafango.
- Vetri: parabrezza grande, porta cabina con finestrino, vano sanitario con vetro scuro a banda da X=+0,2 a X=-1,6, Y da 1,45 a 2,0.
- Porta scorrevole sul lato destro da X=+0,45 a X=-0,75, con rotaia. Dietro due battenti alti con vetri opachi.
- COLORI: base bianca. Fascia gialla (#F2C500) in alto lungo tutto il bordo del tetto, alta 0,35, da Y=2,12 a Y=2,47, con 118 nero grande vicino alla cabina e una scritta nera piccola su due righe "SERVIZIO EMERGENZA SANITARIA". Fascia arancione-rossa rifrangente (#F04A18) lungo tutta la fiancata, alta 0,28, da Y=0,98 a Y=1,26, con la scritta bianca UNITÀ MOBILE DI SOCCORSO.
- Muso: la fascia arancione gira sul cofano come un baffo che scende ai lati, più un secondo baffo arancione sopra il parabrezza. Sul cofano AMBULANZA in rosso, rovesciata a specchio.
- Dietro: AMBULANZA in rosso, 118, fascia gialla in alto e arancione in basso.
- Stella della vita azzurra a sei punte su ogni fianco, davanti e dietro. Bollo arancione tondo con 112 sul vetro laterale.
- Lampeggianti: davanti due cupole blu su una mensola bianca sagomata sopra il parabrezza, con faro bianco al centro; dietro due cupole blu agli angoli; due luci blu nella calandra; tre luci piccole per fianco in alto.
- Interno del vano: barella gialla con ruote, sedile girevole, armadietti bianchi, bombole verdi, monitor, corrimano giallo a soffitto, luce bianca.

## AUTOMEDICA
SUV compatto 4,50 x 1,85 x 1,65. Bianca, stessa fascia arancione sulla fiancata, cofano con baffo arancione, scritta AUTOMEDICA, 118 giallo e nero, barra blu piatta sul tetto.

## AUTOPOMPA SERBATOIO (aps: camion medio con cabina doppia; la prima partenza vera)
Lunghezza 6,30, larghezza 2,50, altezza 3,30. Ruote anteriori a X=+1,95, posteriori gemellate a X=-1,35. Raggio 0,48, cerchi bianchi con bulloni e mozzo sporgente.
CABINA da X=+3,15 a X=+0,55. Profilo: (3,15 0,45) (3,20 1,15) (3,17 1,60) base parabrezza (3,02 2,65) (2,80 2,85) tetto (0,55 2,90).
- Quattro porte: davanti con finestrino grande, dietro con finestrino quadrato. Gradini sotto le porte. Specchi neri grandi su bracci, due per lato.
- Calandra nera larga a feritoie sotto il parabrezza, con due luci blu. Paraurti BIANCO avvolgente con i fari dentro, passaruota anteriori BIANCHI, verricello rosso al centro del paraurti.
- Scritta VIGILI DEL FUOCO bianca sotto il parabrezza. Sul tetto due lampeggianti blu a cupola, trombe cromate, faro.
CASSONE da X=+0,45 a X=-3,15, altezza 3,10, staccato dalla cabina di 10 cm.
- Per lato tre serrande in alluminio grigio a stecche orizzontali di 4 cm (nella forma, non solo disegnate), maniglia a barra in basso. Sulle serrande un grande segno grafico rosso e bianco a V, disegno tuo, non lo stemma vero.
- Cornice rossa (#C8102E). Striscia rossa in alto con VIGILI DEL FUOCO bianco. Sulla porta posteriore della cabina: 115 bianco con piccola cornetta. Filetto bianco rifrangente a Y=1,15.
- Dietro: pannello bianco con VIGILI DEL FUOCO, 115 rosso e filetto tricolore, serranda della pompa, scaletta rossa a sinistra, due luci blu in alto, bande oblique rosse e bianche in basso.
- Tetto: scala italiana in legno e metallo a pezzi, tubi di aspirazione neri, cannone ad acqua, corrimano.
- A serrande aperte: manichette arrotolate, naspo rosso, respiratori gialli, estintori, motosega, cesoie, coni.
Serbatoio 2.200 litri, squadra di 5: caposquadra, autista e tre vigili.

## AUTOBOTTE (8.000 litri)
Lunghezza 8,2, cabina corta, cisterna rossa ellittica con passerella, stessi colori.
## AUTOSCALA
Lunghezza 9,9, larghezza 2,5, altezza 3,3. Cabina corta rossa con paraurti bianco, ralla girevole, scala argento a 4 sezioni tralicciate con cestello, quattro stabilizzatori. Pezzi separati: ralla, scala_1 a scala_4, cestello.
## FUORISTRADA_VF
4x4 squadrato 4,6 x 1,8 x 2,1 rosso con paraurti bianco, 115 sulla porta, modulo boschivo con tubo rosso dietro.
## ELIAMBULANZA
Bimotore leggero 11,5 (fusoliera 10), giallo con ventre bianco e fascia rossa, 118 e croce azzurra, portelloni scorrevoli.

## EDIFICI E DOVE VANNO (coordinate del gioco x, z)
- ospedale: (3627, -2566), Civita Castellana, su un pendio: base unica con muro di sostegno, fino a 25 m di dislivello sul retro. Lì c'è già un edificio di circa 3.300 m²: progetta un lotto di 70 x 48 m che lo sostituisce.
- pronto_soccorso: ala dell'ospedale, camera calda passante 14 x 7 m, altezza 4.
- caserma_vf: (3526, -4356), sulla Flaminia a Civita Castellana, terreno piano, lotto di 60 x 45 m con piazzale verso la strada a nord.
- postazione_118: Nepi, accanto a (-2731, 2913), lotto di 14 x 10 m.
- Copie della caserma_vf e del pronto_soccorso servono anche a Boniland e Santoria: niente di legato al terreno.

### Caserma dei Vigili del Fuoco
Corpo rimessa 28 x 14 x 6,5 m con 4 portoni rossi sezionali 4,0 x 4,2 m con oblò, montanti in cemento, insegna rossa VIGILI DEL FUOCO lunga 9 m con lettere bianche. Accanto palazzina uffici 16 x 12 m a 2 piani, intonaco chiaro e zoccolo in mattoni. Castello di manovra in cemento alto 14 m con finestre vuote. Piazzale con segnaletica, pennone, idrante, siepe. Dentro: pavimento in resina grigia con righe gialle, armadietti rossi aperti con giacconi ed elmi, palo di discesa, compressore, lavagna.
### Ospedale
5 piani da 3,4 m, 60 x 18 m, intonaco avorio con fasce marcapiano grigie, finestre a nastro in alluminio, tende, climatizzatori, balconi di servizio, scala antincendio esterna. Ingresso con pensilina e vetrata scorrevole. Insegna OSPEDALE blu sul tetto. Pronto soccorso con insegna rossa luminosa, corsia rossa a terra, sbarra, 4 stalli per ambulanze. Piazzola H in cemento con cerchio bianco e luci. Dentro: accettazione, sala d'attesa con sedie, corridoio con corrimano, porte a battente, letti e barelle.

## ERRORI GIÀ FATTI IN PASSATO, DA NON RIPETERE
- Mezzi fatti di scatole con due colori piatti.
- Ruote grandi come giocattoli o che spuntano dal fianco.
- Finestrini dipinti di azzurro chiaro sulla lamiera.
- Musi piatti senza paraurti, calandra e fari in rilievo.
- Scritte stirate, tagliate o rovesciate dal lato sbagliato.
- Colori accesi uguali su tutta la superficie.
Se una foto del tuo modello, messa accanto a una vera, fa pensare a un cartone animato, il pezzo è da rifare.
