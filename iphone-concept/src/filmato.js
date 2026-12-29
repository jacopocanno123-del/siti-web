// Apertura filmata: fotogrammi disegnati su una tela 2D sopra il 3D, scelti dallo scorrimento.
// Render a luce fisica del modello originale, con la stessa macchina da presa del 3D: ogni fotogramma si allinea alla macchina da presa del 3D e gli cede il posto.
import RIQUADRI from './filmato-dati.js';
export const FINE = 1.45, CEDE = [1.22, 1.42]; // ultimo istante ripreso; tratto in cui il 3D subentra
const FORMATI = { largo: { w: 1680, h: 720, lar: 1680, tot: 960 }, alto: { w: 405, h: 720, lar: 470, tot: 880 } }; // lar e tot: la ripresa continua a destra e sotto l'inquadratura, per gli altri schermi

export function creaFilmato(palco, { alto, quanti, via, segnale }) {
  const f = FORMATI[alto ? 'alto' : 'largo'], tela = document.createElement('canvas'), c = tela.getContext('2d'), img = [], quadri = RIQUADRI[alto ? 'alto' : 'largo'];
  tela.className = 'filmato'; tela.setAttribute('aria-hidden', 'true'); palco.prepend(tela);
  let vivo = true, vista = -1, forma = '';
  const nome = (i) => via(`${alto ? 'alto' : 'largo'}/${String(i).padStart(2, '0')}.webp`);
  const prendi = async (i) => { if (!quadri[i]) return; const x = new Image(); x.src = nome(i); await x.decode(); if (vivo) img[i] = x; };
  // prima un fotogramma ogni otto, poi quelli in mezzo: lo scorrimento funziona anche mentre arrivano
  const pronto = (async () => {
    await prendi(0); const giri = [8, 4, 2, 1], fatti = new Set([0]);
    for (const p of giri) { const g = []; for (let i = 0; i < quanti; i += p) if (!fatti.has(i)) { fatti.add(i); g.push(prendi(i).catch(() => {})); } await Promise.all(g); if (!vivo) return; if (p === 8) segnale(); }
    segnale();
  })();
  pronto.catch(() => spegni());
  function spegni() { vivo = false; tela.remove(); img.length = 0; }
  const vicino = (i) => { for (let d = 0; d < quanti; d++) { if (img[i - d]) return i - d; if (img[i + d]) return i + d; } return -1; };
  return {
    formato: f, spegni, get vivo() { return vivo; }, get visibile() { return vivo && vista > 0.01; },
    // v: inquadratura del 3D nella finestra; rif: la stessa nel formato della ripresa
    disegna(T, W, H, R, v, rif, forza) {
      if (!vivo) return; const o = T >= CEDE[1] ? 0 : (1 - Math.max(0, (T - CEDE[0]) / (CEDE[1] - CEDE[0]))) * forza;
      if (o !== vista) { vista = o; tela.style.opacity = o.toFixed(3); tela.style.visibility = o > 0.01 ? 'visible' : 'hidden'; } if (o <= 0.01) return;
      const i = vicino(Math.round(Math.min(1, T / FINE) * (quanti - 1))); if (i < 0) return;
      const d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (W * R.h))), w = Math.round(W * d), h = Math.round(R.h * d), s = (R.h / v.mm) / (f.h / rif.mm);
      const chiave = [i, w, h, s.toFixed(4), v.x.toFixed(1), v.y.toFixed(1)].join(); if (chiave === forma) return; forma = chiave;
      if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; }
      c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.imageSmoothingQuality = 'high';
      // dove la ripresa finisce prima dello schermo il bordo sfuma nel nero, mai un taglio netto
      const x0 = (v.x - R.x - rif.x * s) * d, y0 = (v.y - R.y - rif.y * s) * d, x1 = x0 + f.lar * s * d, y1 = y0 + f.tot * s * d, q = 0.16 * h, [qx, qy, ql, qa] = quadri[i];
      c.drawImage(img[i], x0 + qx * (x1 - x0), y0 + qy * (y1 - y0), ql * (x1 - x0), qa * (y1 - y0));
      const velo = (a, b, c0, d0, rx, ry, rw, rh) => { const g = c.createLinearGradient(a, b, c0, d0); g.addColorStop(0, '#0000'); g.addColorStop(0.9, '#000'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(rx, ry, rw, rh); };
      if (y1 < h - 1) velo(0, y1 - q, 0, y1, 0, y1 - q, w, q + 2); if (x1 < w - 1) velo(x1 - q, 0, x1, 0, x1 - q, 0, q + 2, h);
    },
  };
}
