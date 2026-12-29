// Regia 3D: un solo canvas fisso. Il film è una ripresa continua legata allo scorrimento;
// dopo il film il telefono segue i riquadri .palco della pagina.
import * as THREE from 'three';
import { creaMateriali, caricaTelefono, creaStudio, MISURE } from './modello.js';
import { creaLettere } from './lettere.js';
import { creaCitta } from './citta.js';
import { creaInterno, CHIP } from './interno.js';
import { DURATA, SOSTE } from './tempi.js';
import { creaFilmato, FINE } from './filmato.js';

const PI = Math.PI, FOV = 24, TAN = Math.tan((FOV / 2) * PI / 180), COLORI = ['borgogna', 'ghiacciaio', 'argento', 'nero'];
const VISTE = { dorso: [0.12, PI + 0.5, 0], fronte: [0.04, -0.34, 0], lato: [0.1, PI / 2 + 0.16, 0] };
const CHIAVE = { borgogna: 2.6, ghiacciaio: 0.6, argento: 0.35, nero: 2.8 }; // intensità della luce principale per finitura
const FILMATE = ['borgogna']; // finiture di cui esiste la ripresa
const LAMA = -7.9, FORO = 2.95; // piano delle lamelle e raggio del foro a ƒ/1.48, in millimetri
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), tra = (x, a, b) => { const t = lim((x - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); }, mix = (a, b, t) => a + (b - a) * t;
// valore a un certo istante: tra una chiave e l'altra il movimento parte e si ferma morbido
const chiavi = (T, k) => { if (T <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (T < k[i][0]) { const t = tra(T, k[i - 1][0], k[i][0]), a = k[i - 1][1], b = k[i][1]; return Array.isArray(a) ? a.map((x, j) => mix(x, b[j], t)) : mix(a, b, t); } return k.at(-1)[1]; };

// grafica integrata o datata: si parte già con meno pixel, senza aspettare che rallenti
const scheda = (r) => { const g = r.getContext(), i = g.getExtension('WEBGL_debug_renderer_info'); return i ? String(g.getParameter(i.UNMASKED_RENDERER_WEBGL)) : ''; };
// il punto più luminoso tra 81 punti della tela
export function luceMassima(r) { const g = r.getContext(), c = r.domElement, px = new Uint8Array(4); let luce = 0, accesi = 0; for (let i = 0; i < 81; i++) { g.readPixels((i % 9 + 0.5) / 9 * c.width | 0, ((i / 9 | 0) + 0.5) / 9 * c.height | 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); const l = Math.max(px[0], px[1], px[2]); luce = Math.max(luce, l); if (l > 6) accesi++; } return { luce, accesi }; }

export async function avviaScena(tela, stato, { pronto, diaframma, guasto, leggero, diagnosi }) {
  const spento = new AbortController(), ascolta = { passive: true, signal: spento.signal }; let vivo = true, errori = 0;
  // se la scheda grafica interrompe il disegno, chi ci ha avviato riparte da capo con una scena più leggera
  const cedi = (motivo) => { if (!vivo) return; vivo = false; spento.abort(); guasto(motivo); };
  tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cedi('scheda grafica'); }, { signal: spento.signal });
  const r = new THREE.WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.2; r.setClearColor(0, 0); r.autoClear = false;
  const ridotto = matchMedia('(prefers-reduced-motion:reduce)'), stretto = matchMedia('(max-width:820px)');
  const scena = new THREE.Scene(), notte = new THREE.Scene(), ambiente = creaStudio(r), camera = new THREE.PerspectiveCamera(FOV, 1, 10, 6000);
  let W = 0, H = 0, sporco = true, debole = /Intel|Mali-[4T]|Adreno \(TM\) [3-5]/i.test(scheda(r)) || (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 2, scala = leggero ? 0.64 : debole ? 0.72 : 1, provata = false, cimaColori = 0;

  // --- telefoni: uno per taglia e finitura, creati quando servono ---
  const materiali = {}, telefoni = {};
  const prendi = (t, c) => telefoni[t + c] ||= (async () => {
    const m = await (materiali[c] ||= creaMateriali(c, r, ambiente)), g = await caricaTelefono(t, m);
    g.visible = false; scena.add(g); g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = !o.material.transparent; }); g.userData.diaframma(1.48); return (telefoni[t + c] = g);
  })();
  const c_e = (t, c) => (telefoni[t + c]?.isObject3D ? telefoni[t + c] : null);
  const luce = (g, k, giro) => { for (const n in g.userData.mat) { const m = g.userData.mat[n]; m.envMapIntensity = m.userData.k * k; m.envMapRotation.y = giro; } };

  // luce principale da studio, ferma rispetto alla macchina da presa: dà volume al blocco fotocamere e un'ombra vera sotto gli obiettivi.
  // Si regola l'intensità e non si spegne: accendere o spegnere una luce farebbe ricompilare i materiali a metà film.
  const chiave = new THREE.DirectionalLight('#fff4ea', 0); chiave.position.set(-150, 210, 230); scena.add(chiave, chiave.target);
  const ombre = !debole && !leggero; r.shadowMap.enabled = ombre; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
  if (ombre) { chiave.castShadow = true; const o = chiave.shadow; o.mapSize.setScalar(stretto.matches ? 1024 : 2048); o.radius = 5; o.bias = -0.0006; o.normalBias = 0.12; Object.assign(o.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 40, far: 700 }); }
  const illumina = (k, ombra) => { chiave.intensity = k; if (ombre) { chiave.shadow.intensity = ombra; if (ombra > 0.01) r.shadowMap.needsUpdate = true; } };

  // --- scenografia del film ---
  prendi('pro', stato.finitura).catch(() => {}); // il telefono si scarica mentre si preparano le lettere
  await document.fonts.load('700 200px "Inter Variable"').catch(() => {});
  const lettere = creaLettere('Pro'); scena.add(lettere);
  const citta = creaCitta(leggero ? 900 : stretto.matches ? 1300 : debole ? 1600 : 2200), uC = citta.userData; notte.add(citta);
  const interno = creaInterno(ambiente), dentro = new THREE.Group(); dentro.add(interno.vapore, interno.scheda, interno.batteria, interno.vassoio); dentro.visible = false; scena.add(dentro);
  // dietro le lamelle: scrive solo la profondità, così nel foro resta la città
  // le luci si disegnano direttamente sulla tela, senza superfici intermedie: su alcuni Mac il passaggio intermedio lasciava tutto nero
  let morbida = 1; // da sfocata la città non ha dettagli: la tela intera scende di risoluzione, un solo cambio all'andata e uno al ritorno
  function disegnaCitta(taglio) { uC.uSchermo.value.set(r.domElement.width, r.domElement.height); r.setScissor(...taglio); r.render(notte, camera); }
  const tappo = new THREE.Mesh(new THREE.CircleGeometry(4.1, 48), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); tappo.renderOrder = -100; tappo.visible = false; scena.add(tappo);

  const palchi = [...document.querySelectorAll('.palco')].map((el) => ({ el, sez: el.parentElement, posa: el.dataset.posa, gira: [0, 0], vel: 0, vivo: null }));
  const FILM = palchi[0], battute = [...document.querySelectorAll('.battuta')].map((el) => ({ el, da: +el.dataset.da, a: +el.dataset.a, o: -1 })), segni = [...document.querySelectorAll('.segno')];
  const punta = { x: 0, y: 0, vx: 0, vy: 0 };
  const eu = new THREE.Euler(), v3 = new THREE.Vector3(), q0 = new THREE.Quaternion();
  const quat = (rot, ordine = 'XZY') => new THREE.Quaternion().setFromEuler(eu.set(rot[0], rot[1], rot[2], ordine));

  // ================= FILM =================
  let T = 0, saluto = ridotto.matches ? 1 : 0, tempo = 0, f = 1.48; const peso = { borgogna: 0, ghiacciaio: 0, argento: 0, nero: 0 };
  function vistaFilm(T, R, W_ = W, H_ = H) {
    const W = W_, H = H_, asp = W / H, alto = asp < 0.8, bassa = H < 560 ? 1.3 : 1, u = c_e('pro', stato.finitura)?.userData, A = u ? [u.asse[0], u.asse[1], LAMA] : [0, 0, LAMA], C = [CHIP[0], CHIP[1], CHIP[2] + 0.4];
    const g = 1 - tra(T, 0.05, 0.9), eroe = alto ? 150 / 0.84 / asp : Math.max(150 / 0.55 / asp, 150) * bassa, scoppio = alto ? 284 : Math.max(246, 345 / asp, 88 * R.h / Math.max(60, 0.55 * R.h - 150)), spazio = Math.max(80, cimaColori - 80), fila = Math.max(alto ? 218 / 0.94 / asp : Math.max(244, 370 / asp), R.h * (alto ? 180 : 162) / spazio), yFila = (66 + spazio / 2) / R.h; // la fila sta sempre tra la barra e il titolo
    const rot = chiavi(T, [[0, [alto ? -1.12 : -1.2, PI + FILM.gira[0] * g, PI / 2]], [1.35, [0.16, PI + 0.42, 0.1]], [2.4, [0, PI, 0]], [3.4, [0, PI, 0]], [3.41, [0, 0, 0]], [7.3, [0, 0, 0]], [8.2, [-0.5, 0.32, 0.12]], [9.3, alto ? [-0.98, 0.42, 0.2] : [0.16, 0.92, 0]], [10, alto ? [-0.94, 0.52, 0.2] : [0.18, 0.8, 0]], [11, [0.06, PI + 0.36, 0]], [DURATA, VISTE.dorso]]);
    const foco = chiavi(T, [[0, [0, 0, 0]], [1.35, A], [3.4, A], [3.41, C], [8.2, C], [9.3, alto ? [0, 4, 20] : [0, 0, 22]], [10, alto ? [0, 4, 20] : [0, 0, 22]], [11, [0, 0, 0]]]);
    const mm = Math.exp(chiavi(T, [[0, Math.log(eroe)], [1.35, Math.log(alto ? 118 : 72)], [2.4, Math.log(alto ? 26 : 17)], [3.4, Math.log(alto ? 4.2 : 2.6)], [3.41, Math.log(62)], [7.3, Math.log(alto ? 80 : 62)], [8.2, Math.log(alto ? 74 : 48)], [9.3, Math.log(scoppio)], [10, Math.log(scoppio * 0.97)], [11, Math.log(fila)], [12.5, Math.log(fila)], [DURATA, Math.log(Math.max(196, 98 / asp))]]));
    const x = chiavi(T, [[0, 0.5], [1.35, alto ? 0.5 : W < 1200 ? 0.74 : 0.66], [2.4, 0.5], [8.2, 0.5], [9.3, alto ? 0.46 : 0.65], [10, alto ? 0.46 : 0.65], [11, 0.5]]), y = chiavi(T, [[0, alto ? 0.505 : bassa > 1 ? 0.52 : 0.575], [1.35, alto ? 0.4 : 0.5], [2.4, 0.5], [7.3, alto ? 0.42 : 0.44], [8.2, alto ? 0.42 : 0.44], [9.3, alto ? 0.39 : 0.55], [10, alto ? 0.39 : 0.55], [11, yFila], [12.5, yFila], [DURATA, 0.5]]);
    const q = quat(rot); if (T < 3.4 || T > 7.4) q.premultiply(q0.setFromEuler(eu.set(punta.vy * 0.05 * libero, punta.vx * 0.09 * libero, 0, 'XYZ')));
    return { q, foco: new THREE.Vector3(...foco), mm, clip: 0, x: R.x + R.w * x, y: R.y + R.h * y, h: R.h };
  }
  // --- apertura filmata: solo per la finitura ripresa; se si trascina il telefono torna il 3D, che si gira davvero ---
  let filmato = null, forza = 0, libero = 1;
  const risorsa = (f) => globalThis.__risorse?.['filmato/' + f] || `${import.meta.env.BASE_URL}filmato/${f}`;
  function mostraFilmato(dt, R) {
    const asp = W / H, alto = asp < 0.8, adatto = (asp <= 0.62 || asp >= 1.2) && FILMATE.includes(stato.finitura) && !leggero && !navigator.connection?.saveData;
    if (filmato && filmato.alto !== alto) { filmato.spegni(); filmato = null; forza = 0; }
    if (adatto && !filmato && T < FINE) { filmato = creaFilmato(FILM.el, { alto, quanti: 60, via: risorsa, segnale: () => { if (filmato) filmato.arrivato = true; sporco = true; } }); filmato.alto = alto; }
    // finché arriva il primo gruppo di fotogrammi resta l'immagine d'apertura, che è il fotogramma zero
    document.documentElement.classList.toggle('attesa', !!(adatto && filmato?.vivo && !filmato.arrivato && T < 0.02));
    const vuole = filmato?.vivo && filmato.arrivato && adatto && Math.hypot(...FILM.gira) < 0.02 ? 1 : 0;
    if (forza !== vuole) { forza = ridotto.matches || (vuole && T < 0.02) ? vuole : vuole ? Math.min(1, forza + dt / 0.5) : Math.max(0, forza - dt / 0.18); sporco = true; }
    libero = 1 - forza * (1 - tra(T, 1.42, 1.8)); if (!filmato?.vivo) return false;
    const rf = filmato.formato, rif = vistaFilm(T, { x: 0, y: 0, w: rf.w, h: rf.h }, rf.w, rf.h), v = vistaFilm(T, R);
    filmato.disegna(T, W, H, R, v, rif, forza); return forza === 1 && T < 1.2; // coperto del tutto: il 3D può riposare
  }
  const apertura = (T) => chiavi(T, [[0, 1.48], [1.35, 4], [2.2, 4], [3.1, 1.48], [4.75, 1.48], [5.95, 4]]);

  function giraFilm(R, dt, taglio, v, sfuma = 1) {
    const alto = W / H < 0.8, principale = c_e('pro', stato.finitura); if (!principale) return;
    // luce d'apertura: dal buio, i pannelli dello studio scorrono sulla scocca
    r.setScissor(...taglio); r.setClearColor(0, 1); r.clear(); r.setClearColor(0, 0); // nel film il fondo è nero pieno: su alcuni schermi le luci senza opacità possono sparire
    const L = 1, passa = Math.sin(PI * tra(saluto, 0, 1)), buio = 1 - (1 - tra(T, 6.2, 6.4)) * tra(T, 3.2, 3.4), giro = passa * 0.9; // la luce passa una volta sul telefono e sulle lettere, partendo dall'immagine già visibile
    // --- città ---
    const c = T > 2 && T < 7.75; citta.visible = c;
    if (c) {
      const manuale = stato.fMano && T > 3.5 && T < 6.3, meta = manuale ? stato.fMano : apertura(T);
      if (!manuale) stato.fMano = null; f = manuale ? mix(f, meta, 1 - Math.exp(-6 * dt)) : Math.abs(f - meta) > 0.4 ? mix(f, meta, 1 - Math.exp(-9 * dt)) : meta;
      uC.uA.value = Math.pow(lim((1 / f - 0.25) / (1 / 1.48 - 0.25)), 1.15); uC.uChiuso.value = lim((f - 1.5) * 4);
      uC.uVolo.value = (T - 2) * 0.085 + tempo * 0.0035; uC.uTempo.value = tempo; uC.uOrizzonte.value = 1 - R.h / H; uC.uOcchio.value.set(punta.vx * 1.5, -punta.vy * 0.7);
      uC.uRaccolta.value = tra(T, 6.1, 7.25); uC.uChip.value = 8.5 / (v.mm / 2); uC.uCentro.value.set(((v.x - W / 2) / W) * 2, -((v.y - H / 2) / H) * 2); uC.uV.value = tra(T, 2.05, 2.9) * (1 - tra(T, 7.2, 7.75));
      if (T < 3.41) { // dentro l'obiettivo: solo il riquadro del foro
        const rag = 11 / v.mm * R.h / H; uC.uRaggio.value = Math.min(rag, 3.9); const px = rag * 1.1 * H / 2, x0 = Math.max(taglio[0], v.x - px), x1 = Math.min(taglio[0] + taglio[2], v.x + px), y0 = Math.max(taglio[1], H - v.y - px), y1 = Math.min(taglio[1] + taglio[3], H - v.y + px);
        if (x1 > x0 && y1 > y0) disegnaCitta([x0, y0, x1 - x0, y1 - y0]);
      } else uC.uRaggio.value = 9;
    } else f = apertura(T);
    diaframma(T > 2 && T < 6.5 ? f : null, !stato.fMano);
    // --- lettere ---
    const vL = tra(L, 0.05, 0.75) * (1 - tra(T, 0.15, 1)); lettere.visible = vL > 0.002;
    // --- telefoni ---
    const inFila = tra(T, 10.45, 11), via = tra(T, 12.5, DURATA), dentroFilm = T > 3.41 && T < 8;
    for (const n of COLORI) {
      const g = c_e('pro', n), mio = n === stato.finitura; peso[n] = mix(peso[n], mio ? 1 : 0, ridotto.matches ? 1 : 1 - Math.exp(-7 * dt)); if (!g) continue;
      if (!mio && (T < 10.8 || via > 0.98)) continue; if (mio && dentroFilm) continue;
      g.visible = true; const i = COLORI.indexOf(n), s = i - 1.5, u = g.userData;
      const passo = alto ? 45 : 74, entra = mio ? 1 : tra(T, 10.8 + i * 0.07, 11.35 + i * 0.07), esce = mio ? 0 : via;
      const pos = v3.set(s * passo * (1 + (1 - entra) * 0.5), (alto ? s * -7 : 0) + peso[n] * (alto ? 8 : 5), (alto ? i * 12 : -Math.abs(s) * 14) + peso[n] * (alto ? 0 : 26) - (1 - entra) * 260 - esce * 320).clone();
      const q = quat([0.05 + punta.vy * 0.05, PI + (alto ? 0.34 : 0.4 - s * 0.05) + punta.vx * 0.12 + (1 - entra) * 0.9 - peso[n] * 0.06, 0]);
      if (mio) { const p = new THREE.Vector3().copy(v.foco).negate().applyQuaternion(v.q), k = inFila * (1 - via); pos.lerpVectors(p, pos, k); q.slerpQuaternions(v.q, q, k); }
      g.position.copy(pos); g.quaternion.copy(q); u.fronte.position.z = 0; u.dorso.position.z = 0;
      let k = mio ? 1 : entra * (1 - esce) * 0.92; if (T < 1.5) k *= tra(L, 0.02, 0.9) * 0.98; luce(g, k * buio * sfuma, T < 3.41 ? giro - tra(T, 0, 1.35) * 1.3 : T > 10.4 ? mix(-0.5, 0, tra(T, 10.8, DURATA)) + punta.vx * 0.15 : 0); u.mat.KSynYqGGNGMUJti.userData.acceso.value = !mio ? 0 : T < 2 ? tra((1 - Math.cos(FILM.gira[0])) / 2, 0.12, 0.6) * (1 - tra(T, 0.6, 1)) : tra(T, 8.9, 9.6); // girandolo verso di sé lo schermo si accende, come su un iPhone vero
      if (mio) u.diaframma(Math.min(f, 4));
    }
    tappo.visible = T > 2 && T < 3.41; if (tappo.visible) { const p = principale; tappo.position.set(p.userData.asse[0], p.userData.asse[1], LAMA + 0.75).applyQuaternion(p.quaternion).add(p.position); tappo.quaternion.copy(p.quaternion); }
    // --- interno, strato per strato ---
    dentro.visible = T > 6.6 && T < 10.45;
    if (dentro.visible) {
      const e = tra(T, 8.2, 9.3) * (1 - tra(T, 9.95, 10.45)), a = tra(T, 8.05, 9.2), k = alto ? 1.15 : 1.5, chip = tra(T, 6.7, 7.4), u = principale.userData;
      const p = new THREE.Vector3().copy(v.foco).negate().applyQuaternion(v.q); dentro.position.copy(p); dentro.quaternion.copy(v.q);
      interno.scheda.position.z = interno.batteria.position.z = mix(0, 17 * k, e); interno.vapore.position.z = 2.2 + 38 * k * e + (1 - a) * 420; interno.vassoio.position.z = -3.2 - (1 - a) * 300; interno.batteria.position.y = -29 - (1 - a) * 190;
      if (T >= 8) { principale.position.add(v3.set(0, 0, -(1 - a) * 300).applyQuaternion(v.q)); u.fronte.position.z = 62 * k * e + (1 - a) * 900; u.dorso.position.z = -34 * k * e; }
      interno.vapore.visible = interno.vassoio.visible = interno.batteria.visible = T > 7.95;
      for (const m of interno.materiali) { m.envMapIntensity = m.userData.k * chip * 0.95; m.envMapRotation.y = (1 - chip) * 1.6 + T * 0.25; }
      const acceso = chip * (1 - tra(T, 8.2, 9.2) * 0.72); interno.acceso.value = acceso * 0.95; interno.faccia.emissiveIntensity = acceso * 0.75;
      scena.updateMatrixWorld(); etichette(tra(T, 9.05, 9.4) * (1 - tra(T, 9.95, 10.2)), k, alto, v);
    } else etichette(0);
    { const vicino = 1 - tra(T, 2.6, 3.35), inRiga = tra(T, 10.5, 11.2) * sfuma; illumina(CHIAVE[stato.finitura] * vicino * 1.3 * tra(T, 0.02, 1.1) + inRiga * 0.6, vicino * 0.85); }
    inquadra(v);
    if (lettere.visible) {
      const z = -150, mmz = v.mm * (camera.position.z - z) / camera.position.z, largo = mmz * (W / H), dim = alto ? largo * 1.02 : Math.min(largo * 0.78, mmz * (H < 560 ? 1.1 : W / H >= 1.75 ? 1.22 : Math.min(1.45, 6 * (0.442 - 175 / H)))), u = lettere.userData;
      lettere.scale.set(dim / 2, dim / 2 * (alto ? 1.45 : 1), 1); lettere.position.set(0, mmz * (alto ? 0.075 : 0.115) + T * mmz * 0.1, z); u.uV.value = vL; u.uL.value.set(mix(-1.5, 0.28, tra(L, 0.05, 1)) + punta.vx * 0.55 + passa * 0.75 + Math.sin(tempo * 0.35) * 0.16, 0.2 - punta.vy * 0.4);
    }
    r.setScissor(...taglio); r.render(scena, camera); if (c && T >= 3.41) disegnaCitta(taglio);
    // controllo unico: se la città risulta nera, si riparte con la scena leggera e poi con le immagini, mai uno schermo vuoto
    if (!provata && T > 3.8 && T < 4.8) { provata = true; if (luceMassima(r).luce < 8) cedi('città nera'); } // dopo l'obiettivo le luci stanno sopra a tutto: si posano sul chip
  }

  // etichette in HTML agganciate agli strati
  const proiezione = new THREE.Vector3(); let vistaSegni = -1;
  function etichette(o, k, alto, v) {
    if (o !== vistaSegni) { vistaSegni = o; for (const s of segni) { s.style.opacity = o; s.style.visibility = o > 0.01 ? 'visible' : 'hidden'; } } if (!(o > 0.01)) return;
    inquadra(v); camera.updateMatrixWorld();
    const zeta = { fronte: 62 * k + 4, vapore: 2.2 + 38 * k, corpo: 0, dorso: -34 * k - 4 };
    for (const s of segni) {
      const z = zeta[s.dataset.strato], lato = s.dataset.lato === 's' ? -1 : 1; proiezione.set(alto ? lato * (s.dataset.strato === 'vapore' ? 28 : 34) : 0, alto ? -10 : s.dataset.strato === 'vapore' ? 54 : s.dataset.strato === 'dorso' ? 28 : 74, z);
      proiezione.applyQuaternion(dentro.quaternion).add(dentro.position).project(camera);
      s.style.transform = `translate3d(${((proiezione.x + 1) / 2 * W).toFixed(1)}px,${((1 - proiezione.y) / 2 * H).toFixed(1)}px,0)`;
    }
  }
  function testi() {
    for (const b of battute) {
      const entra = b.da <= 0 ? 1 : tra(T, b.da, b.da + 0.35), esce = tra(T, b.a - 0.35, b.a), o = +(entra * (1 - esce)).toFixed(3); if (o === b.o) continue; b.o = o;
      b.el.style.opacity = o; b.el.style.visibility = o < 0.01 ? 'hidden' : 'visible'; b.el.style.setProperty('--dy', ridotto.matches ? '0px' : ((1 - entra) * 34 - esce * 34).toFixed(1) + 'px');
    }
  }

  // ================= DOPO IL FILM =================
  function posa(p, R) {
    if (p === FILM) return vistaFilm(T, R);
    const m = MISURE[stato.taglia]; let rot, foco = [0, 0, 0], mm, sopra = 0;
    if (p.posa === 'batteria') { rot = [-0.3, 0.42, 0.06]; mm = stretto.matches ? 172 : 186; }
    else if (p.posa === 'misura') { rot = [0, 0, 0]; mm = Math.max(212, 138 * R.h / R.w); foco = [0, (MISURE.max.h - m.h) / 2, m.d / 2]; } // stessa scala di .confronto nel foglio di stile; i due modelli poggiano sulla stessa base
    else { rot = VISTE[stato.vista]; mm = stretto.matches ? 178 : Math.max(196, (m.h + 8) * R.h / (R.h - 118)); sopra = stretto.matches ? 0 : 30; } // sotto restano i pulsanti per girarlo
    if (p.posa !== 'misura') mm = Math.max(mm, (m.w + 26) * R.h / R.w); // palco stretto: si allontana, tranne nel confronto delle misure
    return { q: quat([rot[0] + p.gira[1], rot[1] + p.gira[0], rot[2]], 'ZXY'), foco: new THREE.Vector3(...foco), mm, clip: 0, x: R.x + R.w / 2, y: R.y + R.h / 2 - sopra, h: R.h };
  }
  const riquadro = (el) => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
  const mescola = (a, b, t) => ({ q: a.q.clone().slerp(b.q, t), foco: a.foco.clone().lerp(b.foco, t), mm: Math.exp(mix(Math.log(a.mm), Math.log(b.mm), t)), clip: mix(a.clip, b.clip, t), x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), h: mix(a.h, b.h, t) });
  function inquadra(v) {
    camera.aspect = W / H; camera.position.z = (H * v.mm) / (2 * TAN * v.h); camera.setViewOffset(W, H, W / 2 - v.x, H / 2 - v.y, W, H);
    camera.near = Math.max(0.4, camera.position.z * 0.4); camera.far = camera.position.z + 700; camera.updateProjectionMatrix();
  }
  let spin = 1, mostrato = null, spinta = 0;
  function disegna(v, taglio, taglia, acceso, chiaro = 1) {
    const g = c_e(taglia, mostrato) || c_e(taglia, stato.finitura); if (!g) return; nascondi();
    g.visible = true; g.quaternion.copy(v.q).multiply(q0.setFromEuler(eu.set(0, spin < 1 ? 2 * PI * tra(spin, 0, 1) : 0, 0))); g.position.copy(v.foco).negate().applyQuaternion(g.quaternion); g.scale.setScalar(1 - spinta);
    const u = g.userData; u.fronte.position.z = u.dorso.position.z = 0; luce(g, chiaro, 0); u.mat.KSynYqGGNGMUJti.userData.acceso.value = acceso; u.diaframma(1.48);
    illumina(0, 0); inquadra(v); r.setScissor(...taglio); r.render(scena, camera); g.visible = false;
  }
  function ammorbidisci(p, v, dt) {
    if (!p.vivo || ridotto.matches) { p.vivo = { q: v.q.clone(), foco: v.foco.clone(), mm: v.mm }; return v; }
    const k = 1 - Math.exp(-9 * dt), o = p.vivo;
    if (o.q.angleTo(v.q) > 1e-3 || o.foco.distanceTo(v.foco) > 0.01 || Math.abs(o.mm - v.mm) > 0.02) sporco = true;
    o.q.slerp(v.q, k); o.foco.lerp(v.foco, k); o.mm += (v.mm - o.mm) * k; return { ...v, q: o.q, foco: o.foco, mm: o.mm };
  }
  const nascondi = () => { for (const k in telefoni) { const g = telefoni[k]; if (g.isObject3D) { g.visible = false; g.scale.setScalar(1); } } lettere.visible = dentro.visible = tappo.visible = false; };

  const grande = { vivo: null }; let prima = 0, conta = 0, gesto = 0, bloccoY = -1, girabile = true;
  // qualità adattiva: se i fotogrammi non arrivano in tempo si riducono i pixel; se non serve a nulla (risparmio energetico) si torna indietro
  const ritmo = { tot: 0, n: 0, salta: 60, prima: 0, basta: false };
  function controllaRitmo(vero) {
    if (ritmo.basta || vero > 1) return; if (ritmo.salta > 0) { ritmo.salta--; return; }
    ritmo.tot += Math.min(vero, 0.12); if (++ritmo.n < 24) return; const media = ritmo.tot / ritmo.n; ritmo.tot = ritmo.n = 0;
    if (ritmo.prima && media > ritmo.prima * 0.93) { scala = Math.min(1, scala / 0.8); ritmo.basta = true; return misura(true); }
    if (media < 0.0205) { ritmo.prima = 0; return; }
    if (scala < 0.6) { ritmo.basta = true; citta.userData.dimezza(); return; }
    ritmo.prima = media; scala *= 0.8; ritmo.salta = 6; misura(true);
  }
  function ciclo(ora) {
    if (!vivo) return; requestAnimationFrame(ciclo);
    try { fotogramma(ora); errori = 0; } catch (e) { if (++errori === 1) console.warn('3D:', e.message); if (errori > 8) cedi(e.message); }
  }
  function fotogramma(ora) {
    const vero = (ora - prima) / 1000, dt = lim(vero || 0.016, 0, 0.05); prima = ora; if (document.hidden) return;
    // istante del film, ammorbidito: la rotella del mouse a scatti diventa un movimento di macchina
    for (const p of palchi) { p.R = riquadro(p.el); p.S = riquadro(p.sez); } // tutte le letture prima, le scritture dopo
    const S = FILM.S; let meta = lim(-S.y / Math.max(1, S.h - FILM.R.h), 0, 1) * DURATA;
    if (ridotto.matches) { meta = SOSTE.reduce((a, b) => (Math.abs(b - meta) < Math.abs(a - meta) ? b : a)); T = meta; }
    else if (Math.abs(meta - T) > 2.6) T = meta; else T += (meta - T) * (1 - Math.exp(-13 * dt)); if (Math.abs(meta - T) < 0.0004) T = meta;
    const fine = S.y + S.h, nelFilm = fine > FILM.R.h * 0.98;
    if (S.y !== bloccoY || sporco) { bloccoY = S.y; gesto = ora; }
    // si ridisegna solo se qualcosa si muove: gesto recente, luci d'apertura, città
    if (Math.abs(meta - T) > 0 || (fine > 0 && (ora - gesto < 1600 || saluto < 1 || (!ridotto.matches && (T < 1 || (T > 2 && T < 7.75)))))) sporco = true;
    if (!sporco) return; sporco = false; tempo += ridotto.matches ? 0 : dt; if (T > 0.5) saluto = 1; else if (saluto < 1) saluto = Math.min(1, saluto + dt / 2.2);
    punta.vx += (punta.x - punta.vx) * (1 - Math.exp(-4 * dt)); punta.vy += (punta.y - punta.vy) * (1 - Math.exp(-4 * dt));
    controllaRitmo(vero);
    const m = T > (debole ? 2.95 : 3.42) && T < 5.35 && f < 2.3 ? 0.6 : 1; if (m !== morbida) { morbida = m; misura(true); ritmo.tot = ritmo.n = 0; ritmo.salta = 4; }
    if (spin < 1) { spin = Math.min(1, spin + dt / 1.05); if (spin > 0.34) mostrato = stato.finitura; sporco = true; } else mostrato = stato.finitura;
    spinta *= Math.exp(-6 * dt); if (spinta > 0.002) sporco = true; else spinta = 0;
    for (const p of palchi) if (Math.abs(p.vel) > 0.01) { p.gira[0] += p.vel * dt; p.vel *= Math.exp(-3.2 * dt); sporco = true; }

    r.setScissorTest(true); r.setScissor(0, 0, W, H); r.clear(); nascondi(); testi(); if (girabile !== (T < 0.9)) { girabile = T < 0.9; FILM.el.toggleAttribute('data-gira', girabile); }
    const coperto = mostraFilmato(dt, FILM.R);
    const intero = [0, 0, W, H], bat = palchi[1], accesa = (R) => tra(R.y / H, 0.75, 0.1), acc = (p, R) => (p === bat ? 1.0001 - tra(R.y / H, 0.05, 0.7) : 1);
    if (stretto.matches) {
      for (const p of palchi) {
        const R = p.R; if (R.y > H || R.y + R.h < 0) continue; const basso = p === FILM ? Math.min(H, fine) : R.y + R.h, taglio = [0, H - basso, W, basso - R.y]; r.setScissor(...taglio);
        if (p === FILM) { if (!coperto) giraFilm(R, dt, taglio, vistaFilm(T, R), tra(fine / R.h, 0.4, 0.95)); } else disegna(ammorbidisci(p, posa(p, R), dt), taglio, stato.taglia, acc(p, R), p === bat ? 1 - tra(R.y / H, 0.3, 0.8) : 1);
      }
    } else if (nelFilm) { if (!coperto) giraFilm(FILM.R, dt, intero, vistaFilm(T, FILM.R)); grande.vivo = null; }
    else {
      let i = 0, t = 0; for (let j = 1; j < palchi.length; j++) { const y = palchi[j].S.y / H; if (y < 0.05) i = j; else { if (y < 0.95) t = tra(0.95 - y, 0, 0.9); break; } }
      const A = palchi[i], RA = { ...A.R }; if (A === FILM) RA.y = 0; let v = posa(A, RA), a = acc(A, RA); if (t) { const B = palchi[i + 1], RB = { ...B.R }; if (i === 0) RB.y = 0; v = mescola(v, posa(B, RB), t); a = B === bat ? tra(t, 0.45, 1) : 1; }
      if (v.y + v.h > 0) { v = ammorbidisci(grande, v, dt); disegna(v, [v.clip, 0, W - v.clip, H], i === 0 && t < 0.5 ? 'pro' : stato.taglia, a); }
    }
    if (++conta === 1) pronto(); if (diagnosi) try { diagnosi({ r, T, f, W, H, scala, morbida, leggero, vero }); } catch (e) { diagnosi = null; console.warn('diagnosi:', e.message); }
  }

  function misura(forza) {
    const w = document.documentElement.clientWidth, h = tela.clientHeight || innerHeight; cimaColori = document.querySelector('.battuta.scelta').offsetTop; sporco = true;
    if (forza !== true && w === W && h === H) return; W = w; H = h; // la barra del browser che va e viene non cambia la tela
    const base = Math.min(devicePixelRatio || 1, 1.5, Math.max(1, Math.sqrt(3.2e6 / (W * H)))); r.setPixelRatio(Math.max(0.75, base * scala) * morbida); r.setSize(W, H, false); r.setViewport(0, 0, W, H);
  }
  addEventListener('resize', misura, ascolta); addEventListener('scroll', () => { sporco = true; }, ascolta); document.addEventListener('visibilitychange', () => { sporco = true; }, ascolta);
  if (matchMedia('(hover:hover)').matches && !ridotto.matches) addEventListener('pointermove', (e) => { punta.x = (e.clientX / W) * 2 - 1; punta.y = (e.clientY / H) * 2 - 1; gesto = performance.now(); }, ascolta);

  for (const p of palchi) if ('gira' in p.el.dataset) {
    let ult = null;
    p.el.addEventListener('pointerdown', (e) => { if (e.target.closest('button,label,a,input') || (p === FILM && T > 0.9)) return; ult = [e.clientX, e.clientY, performance.now()]; p.vel = 0; p.el.setPointerCapture(e.pointerId); }, ascolta);
    p.el.addEventListener('pointermove', (e) => { if (!ult) return; const n = performance.now(), dx = e.clientX - ult[0], dy = e.clientY - ult[1]; p.gira[0] += dx * 0.0105; p.gira[1] = lim(p.gira[1] + dy * 0.006, -0.9, 0.9); p.vel = ridotto.matches ? 0 : dx * 0.0105 / Math.max(0.008, (n - ult[2]) / 1000) * 0.6; ult = [e.clientX, e.clientY, n]; sporco = true; }, ascolta);
    const su = () => { if (ult && performance.now() - ult[2] > 80) p.vel = 0; ult = null; sporco = true; }; p.el.addEventListener('pointerup', su, ascolta); p.el.addEventListener('pointercancel', su, ascolta);
  }

  let finitura = stato.finitura, taglia = stato.taglia, vista = stato.vista;
  async function aggiorna() {
    const c = stato.finitura, t = stato.taglia; await Promise.all([prendi('pro', c), prendi(t, c)]);
    if (c !== finitura) { finitura = c; if (!ridotto.matches) spin = 0; } if (t !== taglia) { taglia = t; if (!ridotto.matches) spinta = 0.07; }
    if (stato.vista !== vista) { vista = stato.vista; const p = palchi.at(-1); p.gira = [0, 0]; p.vel = 0; } sporco = true;
  }
  misura(); await aggiorna(); mostrato = stato.finitura; requestAnimationFrame((ora) => { prima = ora; ciclo(ora); });
  // prova generale: ogni scena si disegna una volta in un pixel, così la prima vera comparsa non inceppa lo scorrimento
  const prova = (cosa) => new Promise((ok) => requestAnimationFrame(() => {
    if (!vivo) return ok();
    nascondi(); if (cosa) { cosa.visible = true; cosa.position.set(0, 0, 0); inquadra({ mm: 200, h: H, x: W / 2, y: H / 2 }); r.setScissor(0, 0, 1, 1); r.render(scena, camera); cosa.visible = false; } else { citta.visible = true; disegnaCitta([0, 0, 1, 1]); }
    ritmo.salta = Math.max(ritmo.salta, 4); sporco = true; ok();
  }));
  // il resto arriva dopo: gli altri colori servono solo a metà film
  (window.requestIdleCallback || setTimeout)(async () => { 
    for (const c of COLORI) { try { const g = await prendi('pro', c); await r.compileAsync(g, camera, scena); await prova(g); } catch { /* resta il colore scelto */ } }
    await prova(dentro); await prova(null); try { await prova(await prendi('max', stato.finitura)); } catch { /* si carica alla scelta */ }
  }, { timeout: 2500 });
  return { aggiorna, riparti: () => { palchi.at(-1).gira = [0, 0]; palchi.at(-1).vel = 0; sporco = true; } };
}
