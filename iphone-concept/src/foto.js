// Foto simulata: targa a fuoco, città sfocata. Raggio del bokeh proporzionale a 1/f, luce a 1/f².
let s = 11; const caso = () => (s = (s * 16807) % 2147483647) / 2147483647;
const TINTE = ['255,196,120', '255,228,184', '255,150,96', '170,205,255', '255,112,92', '190,240,220'];
const luci = Array.from({ length: 74 }, () => { const riga = caso(); return { x: caso() * 1240 - 20, y: 150 + riga * riga * 430, d: 0.45 + caso() * 0.75, i: 0.25 + caso() * 0.55, c: TINTE[(caso() * TINTE.length) | 0] }; }).sort((a, b) => b.d - a.d);
const palazzi = Array.from({ length: 11 }, (_, i) => ({ x: i * 118 - 40, w: 90 + caso() * 60, h: 190 + caso() * 300 }));

export function scattaFoto(tela, f) {
  const x = tela.getContext('2d'), W = 1200, H = 720, k = 1.48 / f, luce = Math.pow(k * k, 1 / 2.2);
  x.setTransform(1, 0, 0, 1, 0, 0);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#182048'); g.addColorStop(0.55, '#4a3358'); g.addColorStop(1, '#1b1322'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.filter = `blur(${(26 * k).toFixed(1)}px)`;
  for (const p of palazzi) { x.fillStyle = '#14122455'; x.fillStyle = 'rgba(16,14,32,.82)'; x.fillRect(p.x, H - p.h - 60, p.w, p.h + 80); }
  x.filter = 'none'; x.globalCompositeOperation = 'lighter';
  const lati = Math.max(0, Math.min(1, (f - 1.48) / 1.1)); // da disco a esagono
  for (const l of luci) {
    const R = 4 + 58 * k * l.d, a = Math.min(0.85, l.i * Math.min(1.6, 0.55 + 6 / R));
    x.beginPath();
    for (let i = 0; i <= 48; i++) { const t = (i / 48) * Math.PI * 2, m = (t % (Math.PI / 3)) - Math.PI / 6, r = R * (1 - lati + lati * Math.cos(Math.PI / 6) / Math.cos(m)); x.lineTo(l.x + r * Math.cos(t + 0.2), l.y + r * Math.sin(t + 0.2)); }
    const b = x.createRadialGradient(l.x, l.y, 0, l.x, l.y, R); b.addColorStop(0, `rgba(${l.c},${a * 0.62})`); b.addColorStop(0.82, `rgba(${l.c},${a * 0.8})`); b.addColorStop(1, `rgba(${l.c},${a})`);
    x.fillStyle = b; x.fill();
  }
  x.globalCompositeOperation = 'source-over';
  // targa in marmo, sempre a fuoco
  x.save(); x.translate(640, 372); x.rotate(-0.035); const w = 660, h = 250;
  x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 40; x.shadowOffsetY = 18; x.fillStyle = '#e9e4da'; x.fillRect(-w / 2, -h / 2, w, h); x.shadowColor = 'transparent';
  const m = x.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); m.addColorStop(0, '#f8f2e6'); m.addColorStop(0.5, '#e2dacd'); m.addColorStop(1, '#b9adab'); x.fillStyle = m; x.fillRect(-w / 2, -h / 2, w, h);
  x.lineCap = 'round'; s = 5;
  for (let i = 0; i < 9; i++) { x.beginPath(); let px = -w / 2 + caso() * w, py = -h / 2; x.moveTo(px, py); while (py < h / 2) { px += (caso() - 0.35) * 46; py = Math.min(h / 2, py + 14 + caso() * 26); px = Math.max(-w / 2, Math.min(w / 2, px)); x.lineTo(px, py); } x.strokeStyle = `rgba(110,100,112,${0.08 + caso() * 0.14})`; x.lineWidth = 1 + caso() * 2; x.stroke(); }
  x.strokeStyle = '#2a2326'; x.lineWidth = 5; x.strokeRect(-w / 2 + 16, -h / 2 + 16, w - 32, h - 32);
  x.fillStyle = '#221b1e'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '640 92px "Inter Variable",sans-serif'; if ('fontStretch' in x) x.fontStretch = 'condensed';
  x.fillText('VIA DELLA LUCE', 0, 6, w - 80);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { x.beginPath(); x.arc(a * (w / 2 - 34), b * (h / 2 - 34), 7, 0, 7); x.fillStyle = '#8d7d62'; x.fill(); }
  x.restore();
  x.fillStyle = `rgba(0,0,0,${1 - luce})`; x.fillRect(0, 0, W, H);
}
