// Regia 3D: un solo canvas fisso; il telefono segue i riquadri .palco della pagina.
import * as THREE from 'three';
import { creaCatalogo, caricaTelefono, creaStudio, MISURE } from './modello.js';

const PI = Math.PI, FOV = 24, TAN = Math.tan((FOV / 2) * PI / 180);
const LUCE = { borgogna: 1.15, ghiacciaio: 0.78, argento: 0.68, nero: 1.6 }; // un'esposizione per finitura, come in studio
const VISTE = { dorso: [0.12, PI + 0.5, 0], fronte: [0.04, -0.34, 0], lato: [0.1, PI / 2 + 0.16, 0] };

export async function avviaScena(tela, stato, segnala) {
  const r = new THREE.WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.2; r.setClearColor(0, 0); r.autoClear = false;
  const scena = new THREE.Scene(); scena.environment = creaStudio(r);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 6000);
  const perno = new THREE.Group(), centro = new THREE.Group(); perno.add(centro); scena.add(perno);
  const catalogo = await creaCatalogo(r);
  const modelli = {}, ridotto = matchMedia('(prefers-reduced-motion:reduce)'), stretto = matchMedia('(max-width:820px)');
  let dprMax = stretto.matches ? 1.75 : 2, W = 0, H = 0, sporco = true;

  async function prendi(t) { if (!modelli[t]) { const g = await caricaTelefono(t, catalogo); if (!modelli[t]) { modelli[t] = g; g.visible = false; centro.add(g); } } return modelli[t]; }
  const palchi = [...document.querySelectorAll('.palco')].map((el) => ({ el, sez: el.parentElement, posa: el.dataset.posa, gira: [0, 0], vel: 0, vivo: null }));
  const mira = new THREE.Quaternion(), eu = new THREE.Euler(), giro = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();

  // Posa richiesta da ogni capitolo: rotazione, punto a fuoco, mm inquadrati
  function posa(p, R) {
    const m = MISURE[taglia], t = modelli[taglia].userData; let rot, foco = [0, 0, 0], mm, clip = false;
    if (p.posa === 'apertura') { rot = [0.1, PI + 0.5, -0.1]; mm = 158; }
    else if (p.posa === 'fotocamera') { rot = [0.26, PI + 0.3, 0.04]; foco = t.asse; mm = stretto.matches ? 26 : 30; clip = stretto.matches; }
    else if (p.posa === 'batteria') { rot = [-0.86, 0.5, 0.3]; mm = 168; }
    else if (p.posa === 'misura') { rot = [0, 0, 0]; mm = R.h / stato.scala; foco = [0, Math.max(0, m.h / 2 + 6 - mm / 2), m.d / 2]; clip = stretto.matches; }
    else { rot = VISTE[stato.vista]; mm = stretto.matches ? 178 : 196; }
    // nella misura reale, se il telefono non ci sta si vede dalla cima
    // se il palco è stretto, si allontana (mai nella misura reale o nel primo piano)
    if (p.posa !== 'fotocamera' && p.posa !== 'misura') mm = Math.max(mm, (m.w + 26) * R.h / R.w);
    eu.set(rot[0] + p.gira[1], rot[1] + p.gira[0], rot[2], 'ZXY'); mira.setFromEuler(eu);
    return { q: mira.clone(), foco: new THREE.Vector3(...foco), mm, clip: clip ? R.x : 0, x: R.x + R.w / 2, y: R.y + R.h / 2, h: R.h };
  }
  const riquadro = (el) => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
  const mescola = (a, b, t) => { const l = (u, v) => u + (v - u) * t; qa.copy(a.q); return { q: qa.clone().slerp(b.q, t), foco: a.foco.clone().lerp(b.foco, t), mm: Math.exp(l(Math.log(a.mm), Math.log(b.mm))), clip: l(a.clip, b.clip), x: l(a.x, b.x), y: l(a.y, b.y), h: l(a.h, b.h) }; };

  function disegna(v, taglio) {
    perno.quaternion.copy(v.q); centro.position.copy(v.foco).negate();
    camera.aspect = W / H; camera.position.z = (H * v.mm) / (2 * TAN * v.h);
    camera.setViewOffset(W, H, W / 2 - v.x, H / 2 - v.y, W, H);
    camera.near = Math.max(5, camera.position.z - 200); camera.far = camera.position.z + 400; camera.updateProjectionMatrix();
    r.setScissor(...taglio); r.render(scena, camera);
  }

  // smorzamento verso l'obiettivo: il riquadro è esatto (segue lo scroll), rotazione e zoom sono morbidi
  function ammorbidisci(p, v, dt) {
    if (!p.vivo || ridotto.matches) { p.vivo = { q: v.q.clone(), foco: v.foco.clone(), mm: v.mm }; return v; }
    const k = 1 - Math.exp(-7 * dt), o = p.vivo;
    if (o.q.angleTo(v.q) > 1e-3 || o.foco.distanceTo(v.foco) > 0.01 || Math.abs(o.mm - v.mm) > 0.02) sporco = true;
    o.q.slerp(v.q, k); o.foco.lerp(v.foco, k); o.mm += (v.mm - o.mm) * k;
    return { ...v, q: o.q, foco: o.foco, mm: o.mm };
  }

  const vivoGrande = { vivo: null }; let taglia = null, fine = null, f = 1.48, spinta = 0, prima = 0, lenti = 0, conta = 0;
  if (!ridotto.matches) vivoGrande.vivo = { q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, 0.2, 0.05)), foco: new THREE.Vector3(), mm: 230 };

  function ciclo(ora) {
    requestAnimationFrame(ciclo);
    const dt = Math.min(0.05, (ora - prima) / 1000 || 0.016); prima = ora;
    if (!sporco || document.hidden) return;
    sporco = false;
    // qualità adattiva
    if (dt > 0.034) { if (++lenti > 24 && dprMax > 1) { dprMax = Math.max(1, dprMax - 0.35); lenti = 0; misura(); } } else lenti = Math.max(0, lenti - 1);
    // colori
    if (fine) { let fatto = true; for (const [c, t] of fine) { c.lerp(t, ridotto.matches ? 1 : 1 - Math.exp(-6 * dt)); if (Math.abs(c.r - t.r) + Math.abs(c.g - t.g) + Math.abs(c.b - t.b) > 0.004) fatto = false; else c.copy(t); } fatto ? (fine = null) : (sporco = true); }
    // diaframma
    if (Math.abs(f - stato.f) > 0.002) { f = ridotto.matches ? stato.f : f + (stato.f - f) * (1 - Math.exp(-8 * dt)); sporco = true; for (const t in modelli) modelli[t].userData.diaframma(f); }
    spinta *= Math.exp(-6 * dt); if (spinta > 0.002) sporco = true; else spinta = 0; perno.scale.setScalar(1 - spinta);
    for (const p of palchi) if (Math.abs(p.vel) > 0.01) { p.gira[0] += p.vel * dt; p.vel *= Math.exp(-3.2 * dt); sporco = true; }

    r.setScissorTest(true); r.setScissor(0, 0, W, H); r.clear();
    if (stretto.matches) {
      for (const p of palchi) {
        const R = riquadro(p.el); if (R.y > H || R.y + R.h < 0) continue;
        const v = ammorbidisci(p, posa(p, R), dt); disegna(v, [0, H - R.y - R.h, W, R.h]);
      }
    } else {
      let i = 0, t = 0;
      for (let j = 1; j < palchi.length; j++) { const y = palchi[j].sez.getBoundingClientRect().top / H; if (y < 0.05) { i = j; } else if (y < 0.7) { t = THREE.MathUtils.smoothstep(0.7 - y, 0, 0.65); break; } else break; }
      const A = palchi[i]; let v = posa(A, riquadro(A.el));
      if (t) v = mescola(v, posa(palchi[i + 1], riquadro(palchi[i + 1].el)), t);
      if (v.y + v.h > 0) { v = ammorbidisci(vivoGrande, v, dt); disegna(v, [v.clip, 0, W - v.clip, H]); }
    }
    if (++conta === 1) segnala();
  }

  function misura() { W = document.documentElement.clientWidth; H = tela.clientHeight || innerHeight; r.setPixelRatio(Math.min(devicePixelRatio || 1, dprMax)); r.setSize(W, H, false); r.setViewport(0, 0, W, H); sporco = true; }
  addEventListener('resize', misura); addEventListener('scroll', () => { sporco = true; }, { passive: true });
  document.addEventListener('visibilitychange', () => { sporco = true; });

  for (const p of palchi) if ('gira' in p.el.dataset) {
    let ult = null;
    p.el.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; ult = [e.clientX, e.clientY, performance.now()]; p.vel = 0; p.el.setPointerCapture(e.pointerId); });
    p.el.addEventListener('pointermove', (e) => { if (!ult) return; const n = performance.now(), dx = e.clientX - ult[0], dy = e.clientY - ult[1]; p.gira[0] += dx * 0.0105; p.gira[1] = Math.max(-0.9, Math.min(0.9, p.gira[1] + dy * 0.006)); p.vel = ridotto.matches ? 0 : dx * 0.0105 / Math.max(0.008, (n - ult[2]) / 1000) * 0.6; ult = [e.clientX, e.clientY, n]; sporco = true; });
    const su = () => { if (ult && performance.now() - ult[2] > 80) p.vel = 0; ult = null; sporco = true; }; p.el.addEventListener('pointerup', su); p.el.addEventListener('pointercancel', su);
  }

  let finitura = null, attesa = null, vista = stato.vista;
  async function aggiorna() {
    if (stato.taglia !== attesa) {
      const t = attesa = stato.taglia; await prendi(t);
      if (t === attesa) { const c = taglia; taglia = t; for (const k in modelli) modelli[k].visible = k === t; modelli[t].userData.diaframma(f); if (c && !ridotto.matches) spinta = 0.07; }
    }
    if (stato.finitura !== finitura) { const primo = !finitura; finitura = stato.finitura; scena.environmentIntensity = LUCE[finitura]; const p = await catalogo.applica(finitura, primo || ridotto.matches); if (p) fine = p.length ? p : null; }
    if (stato.vista !== vista) { vista = stato.vista; const p = palchi.at(-1); p.gira = [0, 0]; p.vel = 0; }
    sporco = true;
  }
  misura(); await aggiorna(); r.compile(scena, camera); requestAnimationFrame(ciclo);
  (window.requestIdleCallback || setTimeout)(() => prendi(stato.taglia === 'pro' ? 'max' : 'pro').catch(() => {}), { timeout: 6000 });
  return { aggiorna, riparti: () => { palchi.at(-1).gira = [0, 0]; palchi.at(-1).vel = 0; sporco = true; } };
}
