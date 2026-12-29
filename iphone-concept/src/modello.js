// Carica il modello (geometria + materiali per finitura) e gestisce colori e lamelle del diaframma.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const via = (p) => globalThis.__risorse?.['modello/' + p] || import.meta.env.BASE_URL + 'modello/' + p; // __risorse: anteprima in un solo file
export const MISURE = { pro: { w: 71.9, h: 150, d: 8.75 }, max: { w: 78, h: 163.4, d: 8.75 } };
const LENTE = { pro: [21.56, 41.4, -8.6], max: [24.6, 48.1, -8.6] }; // asse della fotocamera principale

const immagini = new Map();
// in Chrome le immagini si decodificano fuori dal filo principale, così la pagina non si ferma mentre arrivano
const carica = async (url) => {
  if (!navigator.userAgentData || url.startsWith('data:')) return new THREE.TextureLoader().loadAsync(url);
  const t = new THREE.Texture(await createImageBitmap(await (await fetch(url)).blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); t.flipY = false; t.needsUpdate = true; return t;
};
function texture(def, renderer) {
  const chiave = [def.t, def.uv, def.colore].join();
  if (!immagini.has(chiave)) immagini.set(chiave, carica(via(`t/${def.t}.webp`)).then((t) => {
    t.colorSpace = def.colore ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.channel = def.uv;
    t.wrapS = t.wrapT = def.s_wrapS === 'clamp' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = 4;
    renderer.initTexture(t); return t;
  }));
  return immagini.get(chiave);
}

const CHIUSO = 0.3, SPALANCATO = -0.2, APERTO = 2.95;
const LAMELLA = 'NZtZZWsItDhUsxA'; // schiarita di poco, perché il gesto si legga
// Correzione per finitura: il file per la realtà aumentata è più saturo delle foto ufficiali del prodotto
const TINTA = { borgogna: [1, 0.9, 0.87], ghiacciaio: [1.03, 1.04, 0.91], argento: [1, 1, 0.98], nero: [1, 1, 1] };
const SCHERMO = 'KSynYqGGNGMUJti';

// Un'esposizione per finitura, come in studio
export const LUCE = { borgogna: 1.15, ghiacciaio: 0.78, argento: 0.68, nero: 1.6 };
let dati = null;
export async function creaMateriali(finitura, renderer, ambiente) {
  dati ||= await (await fetch(via('materiali.json'))).json();
  const v = dati.varianti[finitura], mat = {};
  await Promise.all(Object.keys(dati.base).map(async (n) => {
    const d = { ...dati.base[n], ...(v[n] || {}) }, img = (x, colore) => (x?.t ? texture({ ...x, colore }, renderer) : null);
    const [map, emissiveMap, normalMap, aoMap, roughnessMap, metalnessMap] = await Promise.all([img(d.diffuseColor, true), img(d.emissiveColor, true), img(d.normal), img(d.occlusion), img(d.roughness), img(d.metallic)]);
    const m = mat[n] = new THREE.MeshPhysicalMaterial({ name: n, map, emissiveMap, normalMap, aoMap, roughnessMap, metalnessMap, envMap: ambiente,
      roughness: roughnessMap ? 1 : d.roughness ?? 0.5, metalness: metalnessMap ? 1 : d.metallic ?? 0, clearcoat: d.clearcoat || 0, clearcoatRoughness: d.clearcoatRoughness || 0 });
    if (!map) m.color.fromArray(d.diffuseColor || [0.18, 0.18, 0.18]);
    m.color.multiply(new THREE.Color().setRGB(...TINTA[finitura]));
    if (typeof d.opacity === 'number' && d.opacity < 1) { m.opacity = d.opacity; m.transparent = true; m.depthWrite = false; }
    let k = LUCE[finitura];
    if (n === SCHERMO) {
      m.emissive.setRGB(1, 1, 1); m.emissiveIntensity = 0; m.clearcoat = 1; m.clearcoatRoughness = 0.04; m.specularIntensity = 0; k *= 0.35;
      // l'accensione corre dal basso verso l'alto
      const u = m.userData.acceso = { value: 0 };
      m.onBeforeCompile = (sh) => { sh.uniforms.uAcceso = u; sh.fragmentShader = 'uniform float uAcceso;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float fronte = uAcceso * 1.5 - vEmissiveMapUv.y; totalEmissiveRadiance *= smoothstep(0.0, 0.45, fronte) + 2.2 * exp(-pow(fronte * 9.0, 2.0)) * step(0.001, uAcceso);'); };
      m.emissiveIntensity = 0.92;
    }
    if (n === LAMELLA) { m.color.setScalar(5); k *= 1.35; m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse = vec3(0.0); reflectedLight.directSpecular = vec3(0.0);'); }; } // solo riflessi dello studio: la luce diretta cancellerebbe i bordi delle lamelle
    m.userData.k = k;
  }));
  return mat;
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const gltf = {};
export const FRONTE = ['KSynYqGGNGMUJti', 'bjwbzXNxYqKWocZ', 'xTzzeALhtKGEYmp', 'vHOOXzHCgZxAnwZ', 'DnIwCkKmEzIWdJQ', 'KxoFhEDBkxQgtjV'], DORSO = ['IxiedJEUxrDhLIX', 'WElbLmMkunjUugH', 'yPeTOPaiWwFMSdb'];
export async function caricaTelefono(taglia, mat) {
  gltf[taglia] ||= loader.loadAsync(via(`${taglia}.glb`));
  const g = (await gltf[taglia]).scene.clone(true), asse = LENTE[taglia], lamelle = [];
  for (const o of [...g.children]) {
    const doppio = o.material.side; o.material = mat[o.material.name]; if (doppio === THREE.DoubleSide || o.name === 'vUgmkmbQjXTaqEc' || DORSO.includes(o.name)) o.material.side = THREE.DoubleSide;
    if (!o.name.startsWith('L_')) continue;
    // ogni lamella ruota attorno al suo punto più lontano dall'asse, come nel meccanismo vero
    o.updateMatrix(); const p = o.geometry.attributes.position, v = new THREE.Vector3(), lontano = new THREE.Vector3(); let max = -1;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrix); const d = Math.hypot(v.x - asse[0], v.y - asse[1]); if (d > max) { max = d; lontano.copy(v); } }
    const perno = new THREE.Group(); perno.position.set(lontano.x, lontano.y, 0); o.position.sub(perno.position); perno.add(o); g.add(perno); lamelle.push(perno);
  }
  // strati che si aprono: vetro e schermo davanti, ceramica dietro
  const fronte = new THREE.Group(), dorso = new THREE.Group(); g.add(fronte, dorso);
  for (const o of [...g.children]) if (FRONTE.includes(o.name)) fronte.add(o); else if (DORSO.includes(o.name)) dorso.add(o);
  // apotema del foro in funzione dell'angolo: serve a tarare le lamelle sui valori ƒ (diametro proporzionale a 1/ƒ)
  const l0 = lamelle[0], m0 = l0.children[0], punti = [], q = new THREE.Vector3(), pos = m0.geometry.attributes.position; m0.updateMatrix();
  for (let i = 0; i < pos.count; i++) { q.fromBufferAttribute(pos, i).applyMatrix4(m0.matrix); punti.push([q.x, q.y]); }
  const apotema = (a) => { const c = Math.cos(a), s = Math.sin(a); let r = 9; for (const [x, y] of punti) r = Math.min(r, Math.hypot(l0.position.x + c * x - s * y - asse[0], l0.position.y + s * x + c * y - asse[1])); return r; };
  const passoA = (i) => CHIUSO + (SPALANCATO - CHIUSO) * i / 63, tavola = Array.from({ length: 64 }, (_, i) => apotema(passoA(i))); let ultimo = 0; // calcolata una volta, non a ogni fotogramma
  g.userData = { taglia, asse, mat, fronte, dorso, apotema, angolo(a) { for (const l of lamelle) l.rotation.z = a; }, diaframma(f) { if (f === ultimo) return; ultimo = f; const R = APERTO * 1.48 / f; let i = 1; while (i < 63 && tavola[i] < R) i++; const k = Math.min(1, Math.max(0, (R - tavola[i - 1]) / (tavola[i] - tavola[i - 1] || 1))); this.angolo(passoA(i - 1 + k)); } };
  return g;
}

// Studio fotografico: pannelli morbidi trasformati in mappa d'ambiente
export function creaStudio(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0.035, 0.036, 0.04);
  const pannello = (x, y, z, w, h, i, col = '#ffffff') => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(i), side: THREE.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); s.add(p); };
  pannello(0, 9, 1, 11, 6, 6.5);
  pannello(-9, 2, 3, 2.4, 12, 10, '#fff6ee');
  pannello(9, 1, 4, 1.6, 12, 12, '#eff5ff');
  pannello(-4, 4, 10, 7, 5, 2.4);
  pannello(4, 4, -9, 8, 6, 2.6);
  pannello(-8, 0, -6, 1.4, 10, 14);
  pannello(8, 0, -6, 1.2, 10, 11);
  pannello(0, -9, 2, 14, 9, 0.7);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t;
}
