// ?diagnosi in fondo all'indirizzo: un riquadro dice che cosa sta succedendo su questo computer. Non invia nulla.
export function creaDiagnosi(ripartenze) {
  const el = document.createElement('pre'); el.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:99;margin:0;padding:12px 14px;border-radius:10px;background:#062;color:#fff;font:13px/1.45 ui-monospace,monospace;white-space:pre-wrap;max-width:34rem;pointer-events:none';
  document.body.append(el); const errori = []; let ultimo = 0, media = 0.016;
  addEventListener('error', (e) => errori.push(e.message)); const w = console.warn; console.warn = (...a) => { errori.push(a.join(' ').slice(0, 140)); w(...a); };
  return ({ r, T, f, W, H, scala, morbida, leggero, vero }) => {
    media += (Math.min(vero, 0.5) - media) * 0.05; const ora = performance.now(); if (ora - ultimo < 400) return; ultimo = ora;
    const g = r.getContext(), info = g.getExtension('WEBGL_debug_renderer_info'), c = r.domElement, N = 9, px = new Uint8Array(4); let luce = 0, accesi = 0;
    for (let i = 0; i < N * N; i++) { g.readPixels(((i % N) + 0.5) / N * c.width | 0, (((i / N) | 0) + 0.5) / N * c.height | 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); const l = Math.max(px[0], px[1], px[2]); luce = Math.max(luce, l); if (l > 6) accesi++; }
    const e = g.getError(), b = c.getBoundingClientRect(), s = getComputedStyle(c); if (e) errori.push('GL ' + e);
    el.textContent = `versione 4 · istante ${T.toFixed(2)} · ƒ/${f.toFixed(2)}\npunti accesi ${accesi} su ${N * N} · luce massima ${luce}\nscheda ${info ? g.getParameter(info.UNMASKED_RENDERER_WEBGL) : '?'}\ntela ${c.width}x${c.height}, pagina ${W}x${H}, schermo x${devicePixelRatio}\nriquadro ${b.x | 0},${b.y | 0} ${b.width | 0}x${b.height | 0} · ${s.display} ${s.visibility} ${s.opacity} · unica ${document.querySelectorAll('canvas').length}\nfotogrammi ${(1 / media).toFixed(0)} al secondo · scala ${scala.toFixed(2)} x ${morbida}\ninterrotta ${g.isContextLost()} · ripartenze ${ripartenze()}${leggero ? ' (leggera)' : ''}\nerrori ${errori.slice(-3).join(' | ') || 'nessuno'}`;
  };
}
