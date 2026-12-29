// "Pro" cromato: il testo diventa un rilievo, la luce ci scorre sopra e si scompone nei colori.
import * as THREE from 'three';

export function creaLettere(testo = 'Pro') {
  const L = 1024, A = 512, c = document.createElement('canvas'); c.width = L; c.height = A;
  const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, L, A); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.font = '700 470px "Inter Variable","SF Pro Display",sans-serif'; const w = x.measureText(testo).width; x.translate(L / 2, 412); x.scale(Math.min(1.3, 960 / w), 1); x.fillText(testo, 0, 0);
  const d = x.getImageData(0, 0, L, A).data, base = new Float32Array(L * A); for (let i = 0; i < base.length; i++) base[i] = d[i * 4] / 255;
  const sfoca = (src, r) => { let a = src.slice(), b = new Float32Array(a.length); for (let giro = 0; giro < 3; giro++) { for (let y = 0; y < A; y++) { let s = 0; const o = y * L; for (let i = -r; i <= r; i++) s += a[o + Math.max(0, i)]; for (let i = 0; i < L; i++) { b[o + i] = s / (2 * r + 1); s += a[o + Math.min(L - 1, i + r + 1)] - a[o + Math.max(0, i - r)]; } } for (let i = 0; i < L; i++) { let s = 0; for (let y = -r; y <= r; y++) s += b[Math.max(0, y) * L + i]; for (let y = 0; y < A; y++) { a[y * L + i] = s / (2 * r + 1); s += b[Math.min(A - 1, y + r + 1) * L + i] - b[Math.max(0, y - r) * L + i]; } } } return a; };
  const largo = sfoca(base, 13), stretto = sfoca(base, 3), alone = sfoca(base, 24), out = new Uint16Array(L * A * 4), h = THREE.DataUtils.toHalfFloat;
  for (let y = 0; y < A; y++) for (let i = 0; i < L; i++) { const a = y * L + i, b = ((A - 1 - y) * L + i) * 4; out[b] = h(base[a]); out[b + 1] = h(largo[a]); out[b + 2] = h(stretto[a]); out[b + 3] = h(alone[a]); }
  const t = new THREE.DataTexture(out, L, A, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  const uniformi = { uT: { value: t }, uL: { value: new THREE.Vector2(-0.4, 0.2) }, uV: { value: 0 }, uTempo: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: uniformi, transparent: false, depthWrite: false, depthTest: false, toneMapped: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `precision highp float; uniform sampler2D uT; uniform vec2 uL; uniform float uV,uTempo; varying vec2 vUv;
      float ambiente(vec2 r){ float a=exp(-pow((r.x*.86+r.y*.5-uL.x*1.5)*2.6,2.)); float b=exp(-pow((r.y-.62-uL.y*.3)*3.4,2.))*.55; float c=exp(-pow((r.x+.75-uL.x*.4)*4.,2.))*.6; return .035+.16*smoothstep(-1.,.9,-r.y)+a*1.05+b*.5+c*.6; }
      void main(){ vec2 px=vec2(1./1024.,1./512.); vec4 s=texture2D(uT,vUv);
        vec2 g=vec2(texture2D(uT,vUv+vec2(px.x*2.,0.)).g-texture2D(uT,vUv-vec2(px.x*2.,0.)).g, texture2D(uT,vUv+vec2(0.,px.y*2.)).g-texture2D(uT,vUv-vec2(0.,px.y*2.)).g)*5.5;
        vec2 p=(vUv-.5)*vec2(2.,1.); vec2 r=-g*1.5+p*.85; float bordo=clamp(length(g),0.,1.); float sp=.05+.16*bordo;
        vec3 col=vec3(ambiente(r*(1.-sp)-vec2(sp*.35,0.)),ambiente(r),ambiente(r*(1.+sp)+vec2(sp*.35,0.)));
        float filo=smoothstep(.0,.5,s.r)*(1.-smoothstep(.5,.97,s.b)); float vicino=exp(-pow((p.x-uL.x)*1.7,2.)); col+=filo*(.12+vicino*1.1)*vec3(1.,.98,.96);
        float dentro=smoothstep(.35,.65,s.r); float al=max(0.,s.a-s.r)*vicino*.16;
        col=col/(1.+col*.32); col=pow(max(col,0.),vec3(.4545*1.35)); vec3 fuori=vec3(.75,.85,1.)*al;
        gl_FragColor=vec4((col*dentro+fuori)*uV,dentro*uV); }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), m); mesh.renderOrder = -5; mesh.frustumCulled = false; mesh.userData = uniformi; return mesh;
}
