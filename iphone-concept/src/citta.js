// La città vista da dentro l'obiettivo: ogni luce è un disco (o un esagono) grande quanto lo decide il diaframma.
// Alla fine del volo le stesse luci si raccolgono e disegnano il chip.
import * as THREE from 'three';

let seme = 7; const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
export const LUNGA = 520;
export function creaCitta(quante) {
  const pos = [], col = [], tipo = [], meta = [];
  const CALDE = [[1, .62, .28], [1, .74, .42], [1, .86, .66], [1, .52, .2]], FREDDE = [[.62, .8, 1], [.8, .92, 1]];
  const metti = (x, y, z, c, forza, t = 0) => { pos.push(x, y, z); col.push(c[0] * forza, c[1] * forza, c[2] * forza); tipo.push(t);
    // bersaglio: contorno del chip e piste ortogonali
    if (caso() < 0.34) { const u = caso() * 4, l = u % 1 * 2 - 1; meta.push(...(u < 1 ? [l, 1] : u < 2 ? [1, l] : u < 3 ? [l, -1] : [-1, l])); }
    else { const lato = (caso() * 4) | 0, corsia = (((caso() * 15) | 0) - 7) / 8, esce = 1.05 + Math.pow(caso(), 1.5) * 5, piega = 1.5 + Math.abs(corsia) * 1.6, k = corsia + (esce > piega ? Math.sign(corsia) * Math.min(esce - piega, 1.2) : 0); meta.push(...(lato === 0 ? [k, esce] : lato === 1 ? [esce, k] : lato === 2 ? [k, -esce] : [-esce, k])); } };
  for (let z = 0; z < LUNGA; z += 26) for (const s of [-1, 1]) metti(s * 11, 7.6, -z - (s > 0 ? 13 : 0), [1, .7, .36], 3.4);             // lampioni
  for (let i = 0; i < quante * 0.13; i++) { const via = caso() < .5; metti((via ? 1 : -1) * (2.4 + ((caso() * 2) | 0) * 3.4) + (caso() < .5 ? -.75 : .75), .75, -caso() * LUNGA, via ? [1, .12, .07] : [1, .95, .84], via ? 1.7 : 2.6, via ? 1 : 2); } // auto
  const palazzi = []; for (let z = 0; z < LUNGA; ) { const prof = 18 + caso() * 22; for (const s of [-1, 1]) palazzi.push({ s, z, prof: prof - 3, x: 17 + caso() * 7, h: 16 + Math.pow(caso(), 1.7) * 74, t: caso() < .22 ? FREDDE : CALDE }); z += prof; }
  while (tipo.length < quante) { const p = palazzi[(caso() * palazzi.length) | 0]; if (caso() * 90 > p.h) continue; const piano = 5 + ((caso() * (p.h - 5) / 3.4) | 0) * 3.4, riga = ((caso() * p.prof / 2.6) | 0) * 2.6, c = p.t[(caso() * p.t.length) | 0];
    if (caso() < .7) metti(p.s * p.x, piano, -p.z - riga, c, .5 + caso() * .9); else metti(p.s * (p.x + ((caso() * 7) | 0) * 2.6), piano, -p.z, c, .4 + caso() * .7); }
  // quattro vertici per luce, senza istanze: è la via più semplice e più compatibile con le schede grafiche meno recenti
  const n = tipo.length, g = new THREE.BufferGeometry(), angoli = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], indici = new Uint16Array(n * 6), vert = new Float32Array(n * 12);
  for (let i = 0; i < n; i++) { vert.set(angoli, i * 12); indici.set([0, 1, 2, 0, 2, 3].map((x) => x + i * 4), i * 6); }
  g.setAttribute('position', new THREE.BufferAttribute(vert, 3)); g.setIndex(new THREE.BufferAttribute(indici, 1));
  const a = (nome, v, k) => { const d = new Float32Array(n * 4 * k); for (let i = 0; i < n * 4; i++) for (let j = 0; j < k; j++) d[i * k + j] = v[(i >> 2) * k + j]; g.setAttribute(nome, new THREE.BufferAttribute(d, k)); }; a('aPos', pos, 3); a('aCol', col, 3); a('aTipo', tipo, 1); a('aMeta', meta, 2);
  const u = { uVolo: { value: 0 }, uTempo: { value: 0 }, uA: { value: 1 }, uSchermo: { value: new THREE.Vector2(1, 1) }, uRaccolta: { value: 0 }, uChip: { value: 0.3 }, uCentro: { value: new THREE.Vector2() }, uRaggio: { value: 9 }, uV: { value: 0 }, uOcchio: { value: new THREE.Vector2() }, uChiuso: { value: 0 }, uOrizzonte: { value: 0 } };
  const crea = (riflesso) => { const m = new THREE.ShaderMaterial({ uniforms: { ...u, uRif: { value: riflesso } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: `attribute vec3 aPos,aCol; attribute float aTipo; attribute vec2 aMeta; uniform float uVolo,uTempo,uA,uRaccolta,uChip,uRif,uOrizzonte; uniform vec2 uSchermo,uOcchio,uCentro; varying vec2 vP; varying vec3 vC; varying vec2 vS; varying float vR;
      void main(){ vec3 p=aPos; if(aTipo>1.5) p.z+=uTempo*11.; else if(aTipo>.5) p.z-=uTempo*6.;
        float z=mod(-p.z-uVolo*${LUNGA.toFixed(1)}*1.6,${LUNGA.toFixed(1)}); z=max(z,.01); float asp=uSchermo.x/uSchermo.y;
        float y=p.y-5.2-uOcchio.y; if(uRif>.5) y=-p.y-5.2-uOcchio.y; vec2 n=vec2((p.x-uOcchio.x)/asp,y)/z*2.5; n.y+=uOrizzonte;
        float r=(1.1+20./z)*uSchermo.y/900.+uA*uSchermo.y*.046; float vic=smoothstep(4.,16.,z)*(1.-smoothstep(${(LUNGA * .72).toFixed(1)},${LUNGA.toFixed(1)},z));
        float ritardo=fract(aPos.x*7.13+aPos.y*3.77+aPos.z*1.31)*.45; float k=smoothstep(ritardo,ritardo+.55,uRaccolta);
        vec2 meta=aMeta*uChip/vec2(asp,1.)+uCentro; float arco=sin(k*3.1416)*.25; n=mix(n,meta,k)+vec2(-(meta-n).y,(meta-n).x)*arco; r=mix(r,(2.1+1.2*fract(aPos.x*3.7))*uSchermo.y/900.,k);
        float pieno=(1.7*uSchermo.y/900.); vC=mix(aCol,vec3(.8,.9,1.)*(.9+.5*length(aCol)),k)*mix(vic,1.,k)*pow(pieno/r,1.12)*mix(3.4,(aTipo>.5?1.1:2.6)*mix(1.,.05,smoothstep(24.,210.,z)),pow(uA,.12))*(1.-smoothstep(.5,1.,length(aMeta)/6.)*k*.7);
        if(uRif>.5) vC*=.3*(1.-k); vec2 q=position.xy; vP=q; vR=r; vec2 est=vec2(1.,uRif>.5?1.+3.5*(1.-uA*.6):1.);
        gl_Position=vec4(n+q*est*(r+1.)*2./uSchermo,0.,1.); vS=gl_Position.xy*vec2(asp,1.); }`,
    fragmentShader: `precision highp float; varying vec2 vP,vS; varying vec3 vC; varying float vR; uniform float uV,uRaggio,uChiuso; uniform vec2 uCentro,uSchermo;
      float esa(vec2 p){ p=abs(p); return max(dot(p,vec2(.866,.5)),p.y)/.93; }
      void main(){ float d=mix(length(vP),esa(vP),uChiuso); float af=1.6/vR; float disco=1.-smoothstep(1.-af,1.,d); float corpo=mix(.62,1.,smoothstep(.55,.96,d)); 
        vec2 c=vS-uCentro*vec2(uSchermo.x/uSchermo.y,1.); float foro=uRaggio>4.?1.:1.-smoothstep(uRaggio*.9,uRaggio,esa(c.yx));
        gl_FragColor=vec4(vC*disco*corpo*foro*uV,0.); }` });
    const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 20; return q; };
  // foschia luminosa sull'orizzonte
  const cielo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: 'precision highp float; varying vec2 v; uniform float uV,uRaccolta,uOrizzonte; uniform vec2 uSchermo; void main(){ float y=v.y-uOrizzonte; float x=v.x*uSchermo.x/uSchermo.y; float d=length(vec2(x*.55,y*(y<0.?1.9:1.))); vec3 c=vec3(.42,.21,.10)*exp(-d*4.2)*.62+vec3(.05,.07,.15)*exp(-abs(y)*2.2)*.7; float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)/255.; gl_FragColor=vec4((c+g)*uV*(1.-uRaccolta),0.); }' })); cielo.frustumCulled = false; cielo.renderOrder = 10;
  const tutto = new THREE.Group(); tutto.add(cielo, crea(1), crea(0)); tutto.userData = { ...u, dimezza() { g.setDrawRange(0, Math.ceil(n / 2) * 6); } }; return tutto;
}
