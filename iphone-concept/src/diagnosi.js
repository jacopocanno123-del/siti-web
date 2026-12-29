import { luceMassima } from './scena.js';
// ?diagnosi in fondo all'indirizzo: un riquadro dice che cosa sta succedendo su questo computer. Non invia nulla.
export function creaDiagnosi(ripartenze) {
  const el = document.createElement('pre'); el.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:99;margin:0;padding:12px 14px;border-radius:10px;background:#062;color:#fff;font:13px/1.45 ui-monospace,monospace;white-space:pre-wrap;max-width:34rem;pointer-events:none';
  document.body.append(el); const errori = [], scene = {}, NOMI = [[1, 'apertura'], [2.6, 'obiettivo'], [3.4, 'dentro'], [5.1, 'città'], [6.4, 'nitida'], [8.2, 'chip'], [10.4, 'strati'], [12.6, 'colori'], [99, 'fine']]; let ultimo = 0, media = 0.016;
  addEventListener('error', (e) => errori.push(e.message)); const w = console.warn; console.warn = (...a) => { errori.push(a.join(' ').slice(0, 140)); w(...a); };
  return ({ r, T, f, W, H, scala, morbida, leggero, vero }) => {
    media += (Math.min(vero, 0.5) - media) * 0.05; const ora = performance.now(); if (ora - ultimo < 400) return; ultimo = ora;
    const g = r.getContext(), info = g.getExtension('WEBGL_debug_renderer_info'), c = r.domElement, { luce, accesi } = luceMassima(r);
    const e = g.getError(), b = c.getBoundingClientRect(), s = getComputedStyle(c); if (e) errori.push('GL ' + e);
    const nome = NOMI.find(([t]) => T < t)[1], q = scene[nome] ||= { luce: 0, fps: 999 }; q.luce = Math.max(q.luce, luce); q.fps = Math.min(q.fps, Math.round(1 / media));
    el.textContent = `versione 5 · istante ${T.toFixed(2)} · ƒ/${f.toFixed(2)}\npunti accesi ${accesi} su 81 · luce massima ${luce}\nscheda ${info ? g.getParameter(info.UNMASKED_RENDERER_WEBGL) : '?'}\ntela ${c.width}x${c.height}, pagina ${W}x${H}, schermo x${devicePixelRatio}\nriquadro ${b.x | 0},${b.y | 0} ${b.width | 0}x${b.height | 0} · ${s.display} ${s.visibility} ${s.opacity} · unica ${document.querySelectorAll('canvas').length}\nfotogrammi ${(1 / media).toFixed(0)} al secondo · scala ${scala.toFixed(2)} x ${morbida}\ninterrotta ${g.isContextLost()} · ripartenze ${ripartenze()}${leggero ? ' (leggera)' : ''}\nerrori ${errori.slice(-3).join(' | ') || 'nessuno'}\nscene viste, luce/fotogrammi minimi:\n${Object.entries(scene).map(([n, s]) => `${n} ${s.luce}/${s.fps}`).join(' · ')}`;
  };
}
