# Stato al 29/12/2026

## Fatto
- **Film in una sola ripresa**, guidato dallo scorrimento: apertura con «Pro» cromato, ingresso nell'obiettivo, città notturna che va a fuoco, luci che disegnano il chip, telefono aperto strato per strato, quattro colori
- Batteria con schermo che si accende, confronto delle due misure, configuratore, scheda, domande
- Modello originale Pro e Pro Max, 4 finiture calibrate a occhio sulle foto ufficiali
- Provati sulla build: conti, salvataggio, diaframma a mano, scelta del colore nel film, ancore, 320, 820, 844x390 e 1920 px, movimento ridotto, riserva senza 3D, riquadro con regole di sicurezza simili all'artifact

## Fluidità e difetti corretti
- Luci della città disegnate a risoluzione ridotta quando sono sfocate; risoluzione massima 1,5x, che scende da sola se i fotogrammi arrivano tardi; niente sfocatura sulla barra; si ridisegna solo se qualcosa si muove; ogni scena è provata in anticipo in un pixel
- Confronto senza scheda grafica, 1440x900 retina: città sfocata da 1 a 5,7 fotogrammi al secondo, città nitida da 6 a 12,3. Serve solo a confrontare le due versioni
- Telefono: la barra del browser che va e viene non sposta più le scene
- Telefono tagliato a fine configuratore: difetto di Chrome con un fondo opaco sopra la tela. Per questo i fondi di `.scheda` e `footer` sono quasi pieni: non renderli pieni

## Apertura e interruzioni
- Il primo fotogramma è un'immagine (`public/apertura/`, tre formati per colore): se cambia la posa iniziale in `scena.js` va rifatta
- Nero da ƒ/1.48 in poi su un Mac con Intel Iris Plus 645: risolto e confermato dall'utente (52 fotogrammi al secondo nella città). La causa era la superficie intermedia su cui si disegnava la città: non reintrodurla
- Grafica integrata o datata: si parte con meno pixel e meno luci. Se la città risulta nera la scena riparte leggera, poi restano le immagini di `public/scene/`, una per passaggio
- `?diagnosi` in fondo all'indirizzo mostra un riquadro con lo stato del 3D su quel computer; non invia nulla
- Nel film il fondo della tela è nero pieno: prima le luci avevano colore senza opacità, e alcuni schermi possono non mostrarle
- Se la scheda grafica interrompe il 3D, la scena riparte più leggera (due volte), poi restano le immagini. Provato togliendo il contesto di proposito

## Manca
- Prova su iPhone e Android veri e su Safari: fluidità non misurata. La scena più pesante è quella dei quattro colori (160 chiamate di disegno, 285.000 triangoli)
- Prova con lettore di schermo
- Scheda per la vetrina, quando si sa dove va

## Da decidere
- Pubblicazione: contiene modello e logo di Apple. Serve una scelta esplicita.

## Resa fotografica (29/12/2026)
- Prove con Higgsfield (Nano Banana Pro) partendo dai fotogrammi del sito: luce ottima, ma il prodotto cambia (flash e sensore in più, lamelle moltiplicate). Usate solo come guida per la luce, nessuna immagine generata è nel sito.
- Nel film il modello originale ha una luce principale con ombre (spente sulle schede grafiche deboli) e lo studio ruota di 1,3 radianti fino alla scena degli obiettivi.

## Apertura filmata (29/12/2026)
- 60 fotogrammi larghi e 60 verticali del modello originale, calcolati con Blender Cycles (luce fisica) dalla stessa macchina da presa del sito. Avanzano con lo scorrimento e cedono al 3D tra T 1,22 e 1,42. Circa 1,6 MB, si scarica un solo formato.
- Solo borgogna, che è il colore iniziale. Restano in 3D: gli altri colori, le finestre quasi quadrate (rapporto tra 0,62 e 1,2), la versione leggera, il risparmio dati e il telefono trascinato.
- Se cambiano pose o macchina da presa in `scena.js` prima di T 1,45 vanno rifatti: `lavorazione/render/` (pose, `tutto.sh`, `striscia.sh`, poi `prepara.py`), insieme alle immagini `public/apertura/borgogna*`.
- Video Higgsfield (Seedance 2.6) provati e scartati: telefono identico, ma nessun guadagno di realismo. Nel sito non c'è nulla di generato.
- Girando il telefono in apertura lo schermo si accende.
