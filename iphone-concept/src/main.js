import './stile.css';
import { PREZZI, CURA, TAGLIE, NOMI, PASTIGLIE, memoria, euro } from './dati.js';
import { PASSO, DURATA } from './tempi.js';

const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const radice = document.documentElement, CHIAVE = 'concept-iphone';
const stato = { taglia: 'pro', finitura: 'borgogna', memoria: 256, cura: 'no', paga: 'intero', fMano: null, vista: 'dorso', scala: 3.78 };
let scena = null;

// --- configurazione da link o da visita precedente ---
const valida = (k, v) => ({ taglia: v in TAGLIE, finitura: v in NOMI, memoria: v in PREZZI.pro, cura: v in CURA, paga: v === 'intero' || v === 'rate' })[k];
function carica(coppie) { for (const [k, v] of coppie) if (valida(k, v)) stato[k] = k === 'memoria' ? +v : v; }
try { carica(Object.entries(JSON.parse(localStorage.getItem(CHIAVE) || '{}'))); stato.scala = +localStorage.getItem(CHIAVE + '-mm') || (matchMedia('(pointer:coarse)').matches ? 6.05 : 3.78); } catch { /* memoria del browser non disponibile */ }
carica(new URLSearchParams(location.search));
const scelta = () => ({ taglia: stato.taglia, finitura: stato.finitura, memoria: stato.memoria, cura: stato.cura, paga: stato.paga });

// --- prezzi ---
const rate = () => stato.paga === 'rate';
const mostra = (n) => (rate() ? euro(n / 24, 2) + ' al mese' : euro(n));
const costo = (c) => (c === 'no' ? 'Gratis' : rate() ? euro(CURA[c].mese) + ' al mese' : euro(CURA[c].una));

// --- controlli ---
let n = 0;
function radio(gruppo, valore, dentro, nome) {
  const l = document.createElement('label'), g = gruppo.dataset.id ||= gruppo.dataset.gruppo + ++n;
  l.innerHTML = `<input type="radio" name="${g}" value="${valore}"${nome ? ` aria-label="${nome}"` : ''}><span>${dentro}</span>`; return l;
}
for (const g of $$('[data-gruppo]')) {
  const k = g.dataset.gruppo, metti = (...x) => g.append(...x);
  if (k === 'finitura') { const d = $('.pastiglie', g); for (const c in NOMI) { const l = radio(g, c, '', NOMI[c]); l.style.setProperty('--c', PASTIGLIE[c]); d.append(l); } }
  if (k === 'f') metti(...['1.48', '1.8', '2.8', '4.0'].map((f) => radio(g, f, 'ƒ/' + f)));
  if (k === 'taglia') metti(...Object.entries(TAGLIE).map(([t, d]) => radio(g, t, g.classList.contains('segmenti') ? d.breve : `<b>${d.nome}<small>${d.schermo}</small></b><em data-p-taglia="${t}"></em>`)));
  if (k === 'memoria') metti(...Object.keys(PREZZI.pro).map((m) => radio(g, m, `<b>${memoria(+m)}</b><em data-p-memoria="${m}"></em>`)));
  if (k === 'cura') metti(...Object.entries(CURA).map(([c, d]) => radio(g, c, `<b>${d.nome}<small>${d.testo}</small></b><em data-p-cura="${c}"></em>`)));
  if (k === 'paga') { const d = document.createElement('div'); d.className = 'giro'; d.append(radio(g, 'intero', 'Prezzo intero'), radio(g, 'rate', '24 rate a tasso zero')); metti(d); }
  g.addEventListener('change', (e) => {
    if (e.target.type !== 'radio') return;
    const v = e.target.value; if (k === 'f') { stato.fMano = +v; return; }
    stato[k] = k === 'memoria' ? +v : v;
    if (g.closest('.pannello')) { if (k === 'finitura') vista('dorso'); if (k === 'taglia' || k === 'memoria') vista('fronte'); }
    dipingi(k);
  });
}
function vista(v) { stato.vista = v; $$('[data-vista]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.vista === v)); scena?.riparti(); }
$$('[data-vista]').forEach((b) => b.addEventListener('click', () => { vista(b.dataset.vista); scena?.aggiorna(); }));

const scrivi = (sel, t) => $$(sel).forEach((e) => { if (e.textContent !== t) e.textContent = t; });
function dipingi(cosa) {
  const { taglia, finitura, memoria: gb, cura } = stato, listino = PREZZI[taglia], base = listino[gb], t = TAGLIE[taglia];
  radice.dataset.finitura = finitura; radice.dataset.taglia = taglia;
  for (const g of $$('[data-gruppo]')) { const k = g.dataset.gruppo; if (k === 'f') continue; const v = String(stato[k]); for (const i of $$('input', g)) i.checked = i.value === v; }
  scrivi('[data-nome-colore]', NOMI[finitura]);
  for (const x in TAGLIE) scrivi(`[data-p-taglia=${x}]`, mostra(PREZZI[x][gb]));
  for (const m in listino) scrivi(`[data-p-memoria="${m}"]`, mostra(listino[m]));
  for (const c in CURA) scrivi(`[data-p-cura=${c}]`, costo(c));
  const totale = rate() ? euro(Math.round((base / 24 + CURA[cura].mese) * 100) / 100, 2) : euro(base + CURA[cura].una);
  scrivi('[data-totale]', totale + (rate() ? ' al mese' : '')); scrivi('[data-prezzo]', totale + (rate() ? '/mese' : ''));
  scrivi('[data-etichetta]', rate() ? 'Per 24 mesi' : 'Totale');
  scrivi('[data-dettaglio]', rate() ? `TAN fisso 0%, telefono ${euro(base)} in tutto.${cura === 'no' ? '' : ` La protezione è ${euro(CURA[cura].mese)} al mese.`} Soggetto ad approvazione.` : 'IVA e spedizione comprese.');
  scrivi('[data-riepilogo]', `${t.nome}, ${NOMI[finitura].toLowerCase()}, ${memoria(gb)}${cura === 'no' ? '' : ', ' + CURA[cura].nome}`);
  scrivi('[data-ore]', String(t.ore));
  const largo = (taglia === 'pro' ? 71.9 : 78) * stato.scala > innerWidth;
  scrivi('[data-ingombro]', (largo ? 'Il tuo schermo è più stretto del telefono: qui ne vedi la parte alta, in scala reale. ' : '') + (taglia === 'pro' ? 'iPhone 18 Pro: 150,0 × 71,9 × 8,75 mm, 211 g.' : 'iPhone 18 Pro Max: 163,4 × 78,0 × 8,75 mm, 249 g. Sono 6 mm in più di larghezza e 38 g in più in tasca.'));
  if (!cosa || cosa === 'finitura') { radice.style.setProperty('--render', `url(${globalThis.__risorse?.[`render/${finitura}.webp`] || new URL(`${import.meta.env.BASE_URL}render/${finitura}.webp`, location.href)})`); }
  if (cosa !== 'scala' && !radice.dataset.pronto && finitura !== 'borgogna') { const v = (n) => globalThis.__risorse?.[`apertura/${n}.webp`] || `${import.meta.env.BASE_URL}apertura/${n}.webp`; $$('.apertura source').forEach((s, i) => { s.srcset = v(finitura + ['-tel', '-largo'][i]); }); $('.apertura img').src = v(finitura); }
  if (cosa) try { localStorage.setItem(CHIAVE, JSON.stringify(scelta())); } catch { /* ignora */ }
  scena?.aggiorna();
}

// --- nero per il racconto, chiaro per l'acquisto ---
const acquisto = $('#componi');
const tema = () => { const t = acquisto.getBoundingClientRect().top < innerHeight * 0.45 ? 'chiaro' : 'scuro'; if (radice.dataset.tema !== t) { radice.dataset.tema = t; $('meta[name=theme-color]').content = t === 'chiaro' ? '#f5f5f7' : '#000000'; } };
addEventListener('scroll', tema, { passive: true }); addEventListener('resize', tema); tema();

// --- grandezza naturale ---
const scala = $('#scala'); scala.value = stato.scala;
const tara = () => { stato.scala = +scala.value; radice.style.setProperty('--mm', stato.scala); dipingi('scala'); };
scala.addEventListener('input', () => { tara(); try { localStorage.setItem(CHIAVE + '-mm', stato.scala); } catch { /* ignora */ } });
tara();

// --- consiglio sulla memoria ---
const usati = $('#usati'); let consigliata = 256;
const consiglia = () => { const u = +usati.value; scrivi('[data-usati]', u + ' GB'); consigliata = Object.keys(PREZZI.pro).map(Number).find((g) => g >= u * 1.5) || 2048; scrivi('[data-consiglio]', `Ti basta la versione da ${memoria(consigliata)}.`); };
usati.addEventListener('input', consiglia); consiglia();
$('[data-applica]').addEventListener('click', () => { stato.memoria = consigliata; dipingi('memoria'); });

// --- link e demo ---
const incorniciato = window.self !== window.top; // in un riquadro il link con la configurazione non arriva: si copia il testo
if (incorniciato) scrivi('[data-copia]', 'Copia questa configurazione');
$('[data-copia]').addEventListener('click', async () => {
  if (incorniciato) {
    const testo = `${$('.riga').textContent.trim()}: ${$('.totale strong').textContent}`;
    try { await navigator.clipboard.writeText(testo); scrivi('[data-stato]', 'Configurazione copiata.'); } catch { scrivi('[data-stato]', testo); }
    return;
  }
  const u = new URL(location.href); u.hash = 'componi'; u.search = new URLSearchParams(scelta());
  try { await navigator.clipboard.writeText(u.href); scrivi('[data-stato]', 'Link copiato: chi lo apre trova la tua stessa configurazione.'); } catch { scrivi('[data-stato]', u.href); }
});
$('.pannello').addEventListener('submit', (e) => { e.preventDefault(); $('#demo').showModal(); });

vista('dorso'); dipingi();
// --- film: altezza, ancore e valore del diaframma ---
radice.style.setProperty('--film', PASSO * DURATA * 100 + 100 + 'svh');
$$('.ancora').forEach((a) => { a.style.top = PASSO * a.dataset.istante * 100 + 'svh'; });
let fDetto = '', fAcceso = null;
// mentre si scorre resta sempre acceso il valore più vicino, e la pillola scivola da uno all'altro
function pillola() {
  const g = $('[data-gruppo=f]'), l = g.querySelector('input:checked')?.closest('label'); if (!l?.offsetWidth) return;
  g.style.setProperty('--x', l.offsetLeft + 'px'); g.style.setProperty('--w', l.offsetWidth + 'px');
}
function accendi(f) {
  const lontano = (i) => Math.abs(Math.log(i.value / f)), vicino = [...$$('[data-gruppo=f] input')].reduce((a, b) => (lontano(b) < lontano(a) ? b : a));
  if (vicino === fAcceso && vicino.checked) return; fAcceso = vicino; vicino.checked = true; pillola();
}
addEventListener('resize', pillola); document.fonts?.ready.then(pillola); $('[data-gruppo=f]').addEventListener('change', pillola);
const diaframma = (f, scorre) => {
  if (f === null) return; if (scorre) accendi(f); const t = (Math.round(f * 100) / 100).toFixed(f > 1.75 ? 1 : 2), v = f < 1.55 ? '1.48' : t; if (v === fDetto) return; fDetto = v;
  $('[data-f]').textContent = 'ƒ/' + v;
};

// --- il 3D arriva dopo il testo; se manca, restano le immagini ---
// dove il 3D non può partire ogni passaggio del film diventa un'immagine della stessa scena
const SCENE = { 1.05: 'obiettivo', 3.6: 'aperto', 5.1: 'nitido', 7.15: 'chip', 9: 'strati', 11.1: 'colori' };
const senza3d = () => {
  if (radice.classList.contains('senza3d')) return; radice.classList.add('senza3d');
  for (const b of $$('.battuta')) { const n = SCENE[b.dataset.da]; if (!n) continue; const i = new Image(980, 957), f = `scene/${n}.webp`; i.className = 'scena'; i.alt = ''; i.src = globalThis.__risorse?.[f] || import.meta.env.BASE_URL + f; b.prepend(i); }
};
let ripartenze = 0, diagnosi = null;
if (new URLSearchParams(location.search).has('diagnosi')) import('./diagnosi.js').then((m) => { diagnosi = m.creaDiagnosi(() => ripartenze); }).finally(() => parti()); else queueMicrotask(() => parti());
const parti = async () => {
  try {
    const { avviaScena } = await import('./scena.js');
    scena = await avviaScena($('#tela'), stato, { pronto: () => { radice.dataset.pronto = ''; }, diaframma, guasto, leggero: ripartenze > 0, diagnosi });
  } catch (e) { console.warn('3D non disponibile:', e.message); arrenditi(); }
};
// il 3D si è interrotto a metà: tela nuova e scena più leggera, due tentativi; poi le immagini
function guasto(motivo) {
  console.warn('3D interrotto, riparto:', motivo); scena = null; if (++ripartenze > 2) return arrenditi();
  const vecchia = $('#tela'), nuova = vecchia.cloneNode(false); vecchia.replaceWith(nuova); setTimeout(parti, 400);
}
// la pagina senza film è più corta: chi stava leggendo resta sulla stessa frase
function arrenditi() {
  const vista = (e) => getComputedStyle(e).visibility !== 'hidden', lontano = (e) => Math.abs(e.getBoundingClientRect().top - innerHeight * 0.4);
  const c = scrollY > 0 && [...$$('.battuta:not(.mirino)'), ...$$('main > section:not(.film)')].filter(vista).sort((a, b) => lontano(a) - lontano(b))[0];
  senza3d(); if (c) c.scrollIntoView({ block: 'center' });
}
