# La Rossa dei Borghi

Gioco 3D da browser: si guida un treno rosso ad alta velocità da Nepi a Civita Castellana, passando per Castel Sant'Elia.
Mondo aperto e libero da esplorare a piedi, in auto, elicottero, carro armato, barca o treno.

## Santoria (v65)

Nuova città sul mare in onore di Santoro, nell'angolo sud-ovest sotto Boniland e a sud-ovest di Nepi:
costa e spiaggia, porto con gru e container, faro, piazza con la statua di Santoro, lungomare,
idroscalo, motoscafi e traghetto guidabili, isola con la fortezza. Tutti i personaggi sono grandi e ciccioni.

Collegamenti (rifatti in v65: stazione sul lato est della città, tracciati continui e pendenze dolci):
- Treno diretto Civita Castellana Centrale → Civita Castellana → Castel Sant'Elia → Nepi → Santoria Porto,
  con binario continuo che si stacca dalla linea di Nepi e scende in curva ampia fino alla stazione
- Treno Santoria Porto → Aeroporto di Boniland → Boniland (niente aeroporto nuovo: si usa quello di Boniland),
  con binario continuo fino alla stazione dell'aeroporto e raccordo sulla linea di Boniland
- Superstrada di Santoria: svincolo Aeroporto di Boniland → tangenziale est con svincolo per Santoria Porto
  e il centro → Nepi/autostrada dei Tre Comuni

**Gioca:** https://girolamileonardo-eng.github.io/italy-ww2/rossa-dei-borghi/

## Comandi

| Tasto | Azione |
|---|---|
| ↑ ↓ oppure W S | Leva: trazione e freno |
| Spazio | Freno massimo |
| C | Cambia vista |
| F | Foto al monumento |
| H | Tromba |
| P | Pausa |

Su telefono e tablet si usano la leva e i pulsanti sullo schermo.

## File

- `index.html`: pagina, menu e strumenti di guida
- `game.js`: guida, telecamere, audio e punteggio
- `world.js`: terreno, paesi, boschi, stazioni, cielo
- `geo.js`: mappa del territorio e tracciato della linea
- `monuments.js`: monumenti
- `train.js`: treno
- `tex.js`: texture disegnate in canvas
- `santoria.js`: la città sul mare, porto, faro e fortezza

## Crediti

Strade, corsi d'acqua e centri abitati ricalcati da © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL). Grafica 3D con [three.js](https://threejs.org). Linea e treno sono di fantasia.
