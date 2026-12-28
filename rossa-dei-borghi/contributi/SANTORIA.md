# Santoria: mare, isola, porto e barche

Obiettivo: un'isola turistica di lusso, con mare trasparente, porto pieno di barche e barche da guidare.

## Claude: codice del gioco
- Mare: onde, trasparenza vicino a riva, schiuma sulla spiaggia, riflesso del cielo e del sole, scia dietro le barche.
- Isola: scogliere, spiagge di sabbia, vegetazione, strade costiere.
- Guida: salire a bordo dal molo, galleggiamento, beccheggio, virata, attracco. Ogni barca con velocità e peso suoi.
- Traghetto che fa servizio da solo tra i porti.

## Antigravity: `gemini/barche.js`, dopo `mezzi.js`
Modelli: `motoscafo`, `motoscafo_sportivo`, `gommone`, `yacht_20m`, `yacht_45m`, `barca_vela`, `catamarano`, `peschereccio`, `traghetto_auto`, `aliscafo`, `moto_acqua`.
- **Eccezione alla regola della base: y = 0 è la linea di galleggiamento.** La chiglia va sotto zero. Prua verso +X.
- Scafo curvo vero (prua affilata, carena, poppa), non una scatola: ponte in teak, vetrate, ringhiere, cime, interni visibili dalla plancia.
- Ponti calpestabili piani. Nel traghetto il garage è vuoto e il portellone è un pezzo a parte, di nome `portellone`.
- Pezzi con nome: `elica`, `radar`, `timone`. Ogni modello esporta anche `posto: [x, y, z]`, cioè dove sta chi guida.
- Triangoli in alta / media / leggera: 25.000 / 8.000 / 1.500. Per `yacht_45m` e `traghetto_auto`: 40.000 / 12.000 / 2.500.

## Muse: dentro `muse/santoria.js`
Dopo i palazzi corretti: `pontile_galleggiante`, `capitaneria`, `club_nautico`, `villa_mare_piscina`, `ristorante_terrazza`, `palma`, `lampione_lungomare`, `cabina_spiaggia`. Stesse correzioni di `CORREZIONI-MUSE.md`.

Nessun marchio o nome di barca reale.
