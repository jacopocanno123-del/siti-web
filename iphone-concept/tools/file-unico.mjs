// Anteprima in un solo file HTML: si apre con un doppio clic, senza server.
import { build } from 'vite';
import { readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
const tmp = 'dist-unico', tipi = { webp: 'image/webp', glb: 'model/gltf-binary', json: 'application/json' };
await build({ logLevel: 'warn', build: { outDir: tmp, assetsInlineLimit: 1e8, cssCodeSplit: false, rollupOptions: { output: { inlineDynamicImports: true } } } });
const risorse = {}, giro = (d) => { for (const f of readdirSync('public/' + d, { withFileTypes: true })) { const p = d + f.name; if (f.isDirectory()) giro(p + '/'); else risorse[p] = `data:${tipi[p.split('.').pop()]};base64,${readFileSync('public/' + p, 'base64')}`; } };
giro('');
let h = readFileSync(tmp + '/index.html', 'utf8');
h = h.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_, f) => `<style>${readFileSync(`${tmp}/${f}`, 'utf8')}</style>`);
let js = '';
h = h.replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g, (_, f) => { js += readFileSync(`${tmp}/${f}`, 'utf8').replaceAll('</script', '<\\/script'); return ''; });
h = h.replace('</body>', () => `<script>globalThis.__risorse=${JSON.stringify(risorse)}</script>\n<script type="module">${js}</script>\n</body>`);
writeFileSync('anteprima.html', h); rmSync(tmp, { recursive: true });
console.log('anteprima.html', (h.length / 1048576).toFixed(1), 'MB');
