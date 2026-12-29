// Fonte: apple.com/it, letto il 29/12/2026. Prezzi in euro, IVA inclusa.
export const PREZZI = { pro: { 256: 1489, 512: 1739, 1024: 2239, 2048: 2989 }, max: { 256: 1639, 512: 1889, 1024: 2389, 2048: 3139 } };
export const CURA = { no: { nome: 'Nessuna', testo: 'Resta la garanzia di legge', una: 0, mese: 0 }, base: { nome: 'AppleCare+', testo: 'Danni accidentali e batteria', una: 249, mese: 12.99 }, furto: { nome: 'AppleCare+ con furto', testo: 'Copre anche furto e smarrimento', una: 319, mese: 15.99 } };
export const TAGLIE = { pro: { nome: 'iPhone 18 Pro', breve: '18 Pro', schermo: '6,3 pollici, 211 g', ore: 34 }, max: { nome: 'iPhone 18 Pro Max', breve: '18 Pro Max', schermo: '6,9 pollici, 249 g', ore: 43 } };
export const NOMI = { borgogna: 'Borgogna', ghiacciaio: 'Ghiacciaio', argento: 'Argento', nero: 'Nero' };
export const PASTIGLIE = { borgogna: '#6e2f3b', ghiacciaio: '#b3c9e6', argento: '#dedcd6', nero: '#2b2c2f' };
export const DIAFRAMMI = {
  '1.48': ['Il massimo della luce.', 'Per interni e sera: lo sfondo si scioglie, le luci diventano dischi.'],
  '1.8': ['Il valore di tutti i giorni.', 'Un equilibrio tra luce raccolta e profondità.'],
  '2.8': ['Più cose a fuoco.', 'I dettagli lontani cominciano a leggersi.'],
  '4.0': ['La massima profondità.', 'La città torna nitida e le luci prendono la forma delle lamelle.'],
};
export const memoria = (g) => (g < 1000 ? `${g} GB` : `${g / 1024} TB`);
export const euro = (n, dec = Number.isInteger(n) ? 0 : 2) => '€\u00a0' + n.toLocaleString('it-IT', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always' });
