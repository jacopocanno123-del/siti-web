// Carica il modello (geometria + materiali per finitura) e gestisce colori e lamelle del diaframma.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const via = (p) => globalThis.__risorse?.['modello/' + p] || import.meta.env.BASE_URL + 'modello/' + p; // __risorse: anteprima in un solo file
export const MISURE = { pro: { w: 71.9, h: 150, d: 8.75 }, max: { w: 78, h: 163.4, d: 8.75 } };
const LENTE = { pro: [21.56, 41.4, -8.6], max: [24.6, 48.1, -8.6] }; // asse della fotocamera principale

const immagini = new Map();
function texture(def, renderer) {
  const chiave = [def.t, def.uv, def.colore].join();
  if (!immagini.has(chiave)) immagini.set(chiave, new THREE.TextureLoader().loadAsync(via(`t/${def.t}.webp`)).then((t) => {
    t.colorSpace = def.colore ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.channel = def.uv;
    t.wrapS = t.wrapT = def.s_wrapS === 'clamp' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = 8;
    renderer.initTexture(t); return t;
  }));
  return immagini.get(chiave);
}

const CHIUSO = 0.3, SPALANCATO = -0.2, APERTO = 2.95;
const LAMELLA = 'NZtZZWsItDhUsxA'; // schiarita di poco, perché il gesto si legga
// Correzione per finitura: il file per la realtà aumentata è più saturo delle foto ufficiali del prodotto
const TINTA = { borgogna: [1, 0.9, 0.87], ghiacciaio: [1.03, 1.04, 0.91], argento: [1, 1, 0.98], nero: [1, 1, 1] };
const SCHERMO = 'KSynYqGGNGMUJti';

export async function creaCatalogo(renderer) {
  const dati = await (await fetch(via('materiali.json'))).json(), mat = {};
  for (const n in dati.base) mat[n] = new THREE.MeshPhysicalMaterial({ name: n });

  // Prepara i valori di una finitura; le texture arrivano prima, così il cambio è in un solo fotogramma.
  async function valori(finitura) {
    const v = dati.varianti[finitura], o = {};
    await Promise.all(Object.keys(dati.base).map(async (n) => {
      const d = { ...dati.base[n], ...(v[n] || {}) }, r = {}, img = (x, colore) => texture({ ...x, colore }, renderer);
      const [col, emi, nor, occ, rou, met] = await Promise.all([d.diffuseColor?.t && img(d.diffuseColor, true), d.emissiveColor?.t && img(d.emissiveColor, true), d.normal && img(d.normal), d.occlusion && img(d.occlusion), d.roughness?.t && img(d.roughness), d.metallic?.t && img(d.metallic)]);
      r.colore = col ? new THREE.Color(1, 1, 1) : new THREE.Color().fromArray(d.diffuseColor || [0.18, 0.18, 0.18]);
      r.colore.multiply(new THREE.Color().setRGB(...TINTA[finitura]));
      r.map = col || null; r.emissiveMap = emi || null; r.normalMap = nor || null; r.aoMap = occ || null; r.roughnessMap = rou || null; r.metalnessMap = met || null;
      r.roughness = rou ? 1 : d.roughness ?? 0.5; r.metalness = met ? 1 : d.metallic ?? 0;
      r.clearcoat = d.clearcoat || 0; r.clearcoatRoughness = d.clearcoatRoughness || 0; r.opacity = typeof d.opacity === 'number' ? d.opacity : 1;
      o[n] = r;
    }));
    return o;
  }
  let richiesta = 0;
  return {
    mat,
    async applica(finitura, subito) {
      const io = ++richiesta, o = await valori(finitura); if (io !== richiesta) return null;
      const passaggi = [];
      for (const n in o) {
        const { colore, ...r } = o[n], m = mat[n];
        const nuovo = !!m.map !== !!r.map || !!m.emissiveMap !== !!r.emissiveMap || !!m.normalMap !== !!r.normalMap || !!m.aoMap !== !!r.aoMap || !!m.roughnessMap !== !!r.roughnessMap;
        Object.assign(m, r); m.transparent = r.opacity < 1; m.depthWrite = r.opacity >= 1;
        if (subito || r.map) m.color.copy(colore); else passaggi.push([m.color, colore]);
        if (n === SCHERMO) { m.emissive.setRGB(1, 1, 1); m.emissiveIntensity = 0.92; m.clearcoat = 1; m.clearcoatRoughness = 0.04; m.envMapIntensity = 0.35; m.specularIntensity = 0; }
        if (n === LAMELLA) { m.color.setScalar(7); m.envMapIntensity = 4; }
        if (nuovo || subito) m.needsUpdate = true;
      }
      return passaggi;
    },
  };
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export async function caricaTelefono(taglia, catalogo) {
  const g = (await loader.loadAsync(via(`${taglia}.glb`))).scene, asse = LENTE[taglia], lamelle = [];
  for (const o of [...g.children]) {
    const doppio = o.material.side; o.material = catalogo.mat[o.material.name]; if (doppio === THREE.DoubleSide) o.material.side = THREE.DoubleSide;
    if (!o.name.startsWith('L_')) continue;
    // ogni lamella ruota attorno al suo punto più lontano dall'asse, come nel meccanismo vero
    o.updateMatrix(); const p = o.geometry.attributes.position, v = new THREE.Vector3(), lontano = new THREE.Vector3(); let max = -1;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrix); const d = Math.hypot(v.x - asse[0], v.y - asse[1]); if (d > max) { max = d; lontano.copy(v); } }
    const perno = new THREE.Group(); perno.position.set(lontano.x, lontano.y, 0); o.position.sub(perno.position); perno.add(o); g.add(perno); lamelle.push(perno);
  }
  // apotema del foro in funzione dell'angolo: serve a tarare le lamelle sui valori ƒ (diametro proporzionale a 1/ƒ)
  const l0 = lamelle[0], m0 = l0.children[0], punti = [], q = new THREE.Vector3(), pos = m0.geometry.attributes.position; m0.updateMatrix();
  for (let i = 0; i < pos.count; i++) { q.fromBufferAttribute(pos, i).applyMatrix4(m0.matrix); punti.push([q.x, q.y]); }
  const apotema = (a) => { const c = Math.cos(a), s = Math.sin(a); let r = 9; for (const [x, y] of punti) r = Math.min(r, Math.hypot(l0.position.x + c * x - s * y - asse[0], l0.position.y + s * x + c * y - asse[1])); return r; };
  g.userData = { taglia, asse, apotema, angolo(a) { for (const l of lamelle) l.rotation.z = a; }, diaframma(f) { const R = APERTO * 1.48 / f; let lo = CHIUSO, hi = SPALANCATO; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; apotema(m) > R ? (hi = m) : (lo = m); } this.angolo((lo + hi) / 2); } };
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
