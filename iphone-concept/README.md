# iPhone 18 Pro, concept di pagina d'acquisto in 3D

**Concept di restyling non ufficiale.** Non è un sito di Apple e non è affiliato, sponsorizzato o approvato da Apple Inc. Non vende nulla e non raccoglie dati.

Il modello 3D e gli sfondi del telefono derivano dal file per la realtà aumentata pubblicato da Apple e restano di Apple Inc. Pagina, regia 3D, città notturna, componenti interni e configuratore sono nostri. L'interno del telefono è un'illustrazione, non la disposizione reale dei pezzi. Tenere privata la repository.

## Comandi
- `npm install`, poi `npm run dev`: sviluppo
- `npm run build`: sito pronto in `dist/`
- `npm run pubblica`: aggiorna `docs/iphone-concept/`, la cartella servita da GitHub Pages. I file delle versioni precedenti restano, così chi ha la pagina vecchia in memoria non la trova rotta
- `npm run unico`: `anteprima.html`, un solo file che si apre con un doppio clic

## Dove sta cosa
- `src/dati.js`: prezzi e testi delle scelte
- `src/modello.js`: telefono, finiture, lamelle, luci
- `src/scena.js`: la regia, cioè il film legato allo scorrimento e le sezioni dopo
- `src/tempi.js`: durata del film e soste per il movimento ridotto
- `src/lettere.js`: «Pro» cromato
- `src/citta.js`: città di luci, sfocatura e passaggio al chip
- `src/interno.js`: scheda, batteria, camera di vapore
- `vetrina/`: immagini da mostrare

Strategia in `STRATEGIA.md`, avanzamento in `STATO.md`.
