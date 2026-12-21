/* Motor del pastel 3D. Ángulo 0 = frente; positivo = derecha. */
window.crearPastel = function (canvas) {
  const T = THREE; T.ColorManagement.legacyMode = false;
  const R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.LinearToneMapping; R.toneMappingExposure = .8;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.physicallyCorrectLights = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 60);
  const TAU = Math.PI * 2, CUT = [.62, 1.5];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* luz de estudio */
  { const e = new T.Scene(), box = (c, i, s, p) => { const m = new T.Mesh(new T.BoxGeometry(...s), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(...p); e.add(m); };
    e.add(new T.Mesh(new T.BoxGeometry(20, 12, 20), new T.MeshBasicMaterial({ color: new T.Color('#f7c9d3').multiplyScalar(.55), side: T.BackSide })));
    box('#fff6ee', 7, [6, .1, 5], [-2, 5.8, 1]); box('#ffffff', 5, [.1, 6, 4], [-9.8, 1, 3]); box('#ffe3d0', 2.4, [.1, 5, 5], [9.8, 0, 0]); box('#ffffff', 1.2, [8, 3, .1], [0, 2, 9.8]);
    const p = new T.PMREMGenerator(R); scene.environment = p.fromScene(e, .03).texture; }
  const key = new T.DirectionalLight('#fff1e2', 1.55); key.position.set(-4, 7.5, 5.5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0004; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 5, bottom: -3, near: 1, far: 20 }); scene.add(key);
  const suelo = new T.Mesh(new T.CircleGeometry(9, 48), new T.ShadowMaterial({ color: '#7a1030', opacity: .3 })); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; scene.add(suelo);

  const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const tex = (c, srgb) => { const t = new T.CanvasTexture(c); if (srgb) t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };
  const rayas = tex(lienzo(512, 512, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = rnd() * w, y = rnd() * h, r = 30 + rnd() * 90, v = rnd() > .5 ? 255 : 0, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${v},${v},${v},${.05 + rnd() * .06})`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } }));

  const std = (c, o) => new T.MeshPhysicalMaterial(Object.assign({ color: c, roughness: .55, envMapIntensity: .62 }, o));
  const betun = c => std(c, { roughness: .5, bumpMap: rayas, bumpScale: .0025, sheen: .3, sheenRoughness: .6, sheenColor: new T.Color('#ffffff') });

  /* superficie de revolución con perfil que puede variar con el ángulo */
  function superficie(perfil, a0, a1, nu, nv) {
    const P = [], U = [], I = [], lleno = a1 - a0 > TAU - .001;
    for (let i = 0; i <= nu; i++) { const a = a0 + (a1 - a0) * i / nu; for (let j = 0; j <= nv; j++) { const [r, y] = perfil(j / nv, a); P.push(r * Math.sin(a), y, r * Math.cos(a)); U.push(a / TAU * 3, j / nv * 1.5); } }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    if (lleno) { const n = g.attributes.normal, k = nu * (nv + 1), v = new T.Vector3(); for (let j = 0; j <= nv; j++) { v.set(n.getX(j) + n.getX(k + j), n.getY(j) + n.getY(k + j), n.getZ(j) + n.getZ(k + j)).normalize(); n.setXYZ(j, v.x, v.y, v.z); n.setXYZ(k + j, v.x, v.y, v.z); } }
    return g;
  }
  const B = .09; /* radio del borde */
  const perfilPiso = (r, h, y) => t => { const a = .5, b = .68; if (t < a) return [r, y + (h - B) * t / a]; if (t < b) { const k = (t - a) / (b - a) * Math.PI / 2; return [r - B + B * Math.cos(k), y + h - B + B * Math.sin(k)]; } return [(r - B) * (1 - (t - b) / (1 - b)), y + h]; };

  /* piezas repetidas */
  const concha = (() => { const g = new T.SphereGeometry(1, 30, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const f = Math.atan2(y, x), k = (1 + .16 * Math.cos(7 * f)) * (1 - .42 * (z + 1) / 2); p.setXYZ(i, x * k, y * k, z * 1.35); } g.computeVertexNormals(); return g; })();
  const roseton = (() => { const N = 190, M = 20, P = [], I = []; for (let i = 0; i <= N; i++) { const t = i / N, a = t * TAU * 2.7, R0 = .17 * (1 - t) + .012, cy = .05 + .17 * Math.pow(t, 1.15), rr = .088 * (1 - .62 * t) * Math.min(1, (1 - t) * 14 + .05, t * 16 + .02); for (let j = 0; j <= M; j++) { const f = j / M * TAU, k = rr * (1 + .2 * Math.cos(6 * f + i * .09)); const rad = R0 + Math.cos(f) * k; P.push(rad * Math.sin(a), cy + Math.sin(f) * k, rad * Math.cos(a)); } } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; })();
  const fresaG = new T.LatheGeometry([[0, 0], [.035, .006], [.075, .04], [.112, .1], [.132, .165], [.128, .215], [.095, .25], [.04, .262], [0, .262]].map(p => new T.Vector2(...p)), 28);
  const fresaC = lienzo(512, 256, (g, w, h) => { const d = g.createLinearGradient(0, h, 0, 0); d.addColorStop(0, '#b80d1c'); d.addColorStop(.7, '#d5182a'); d.addColorStop(1, '#f0705a'); g.fillStyle = d; g.fillRect(0, 0, w, h); for (let r = 0; r < 9; r++) for (let c = 0; c < 18; c++) { const x = (c + (r % 2) / 2) * w / 18, y = 18 + r * 26; g.fillStyle = 'rgba(110,0,14,.55)'; g.beginPath(); g.ellipse(x, y, 5, 8, 0, 0, 7); g.fill(); g.fillStyle = '#f3c765'; g.beginPath(); g.ellipse(x, y, 2.6, 5, 0, 0, 7); g.fill(); } });
  const fresaM = std('#ffffff', { map: tex(fresaC, 1), roughness: .28, clearcoat: .7, clearcoatRoughness: .2 });
  const hojaG = (() => { const gs = [], P = [], I = []; for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, b = P.length / 3, s = Math.sin(a), c = Math.cos(a), w = .032; P.push(0, .266, 0, s * .06 + c * w, .272, c * .06 - s * w, s * .06 - c * w, .272, c * .06 + s * w, s * .135, .245, c * .135); I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; })();
  const hojaM = std('#4f8a35', { side: T.DoubleSide, roughness: .6 });
  const velaC = lienzo(64, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c4122f'; g.lineWidth = 15; for (let y = -64; y < h + 64; y += 43) { g.beginPath(); g.moveTo(-10, y + 64); g.lineTo(w + 10, y - 4); g.stroke(); } });

  const inst = (g, geo, mat, ms, cols) => { if (!ms.length) return; const m = new T.InstancedMesh(geo, mat, ms.length); ms.forEach((x, i) => { m.setMatrixAt(i, x); if (cols) m.setColorAt(i, cols[i]); }); m.castShadow = m.receiveShadow = true; g.add(m); };
  const M = (x, y, z, rx, ry, rz, s) => { const o = new T.Object3D(); o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.updateMatrix(); return o.matrix; };
  const libre = (a, corte, m = .1) => { if (!corte) return true; a = ((a % TAU) + TAU) % TAU; return a < CUT[0] - m || a > CUT[1] + m; };

  const PISOS = { 10: [[1.18, 1.02]], 20: [[1.52, 1.12]], 35: [[1.6, 1.02], [1.04, .86]], 60: [[1.82, .98], [1.28, .84], [.78, .74]] };
  const giro = new T.Group(); scene.add(giro); let grupo = null, alto = 1, radio = 1, llamas = [];

  function miga(s) { const p = s.panC, f = s.rellenoC; return tex(lienzo(512, 512, (g, w, h) => {
    g.fillStyle = s.betunC; g.fillRect(0, 0, w, h); const x1 = w * .945, top = h * .07; let y = top; const capas = 3, hf = h * .06, hp = (h - top - hf * (capas - 1)) / capas;
    for (let c = 0; c < capas; c++) { g.fillStyle = p; g.fillRect(0, y, x1, hp); for (let i = 0; i < 1100; i++) { const a = rnd(); g.fillStyle = a > .5 ? `rgba(255,240,210,${.1 + rnd() * .2})` : `rgba(60,20,5,${.06 + rnd() * .16})`; g.beginPath(); g.ellipse(rnd() * x1, y + rnd() * hp, 1 + rnd() * 4, 1 + rnd() * 2.4, rnd() * 3, 0, 7); g.fill(); } y += hp;
      if (c < capas - 1) { g.fillStyle = '#fff4e4'; g.fillRect(0, y - 3, x1, hf + 6); g.fillStyle = f; g.beginPath(); g.moveTo(0, y + 5); for (let x = 0; x <= x1; x += 16) g.lineTo(x, y + 5 + Math.sin(x * .07 + c) * 2.5); for (let x = x1; x >= 0; x -= 16) g.lineTo(x, y + hf - 5 + Math.sin(x * .05 + c) * 2.5); g.fill(); if (s.trozos) for (let i = 0; i < 26; i++) { g.fillStyle = s.trozos; g.beginPath(); g.ellipse(rnd() * x1, y + hf * (.25 + rnd() * .5), 6 + rnd() * 9, 5 + rnd() * 6, rnd() * 3, 0, 7); g.fill(); } y += hf; } } }), 1); }

  function letrero(g, txt, r, h, color) { if (!txt) return; const W = 2048, H = 512; const dibuja = (bg, fg, blur) => lienzo(W, H, c => { c.fillStyle = bg; c.fillRect(0, 0, W, H); let z = 320; c.font = `${z}px Pacifico, cursive`; const w = c.measureText(txt).width; if (w > W * .92) { z *= W * .92 / w; c.font = `${z}px Pacifico, cursive`; } c.textAlign = 'center'; c.textBaseline = 'middle'; if (blur) c.filter = `blur(${blur}px)`; c.fillStyle = c.strokeStyle = fg; c.lineWidth = 9; c.lineJoin = 'round'; c.strokeText(txt, W / 2, H / 2); c.fillText(txt, W / 2, H / 2); });
    const A = Math.min(.98, 1.3 / r), alt = A * r * 2 * H / W, yc = h * .4, geo = superficie(t => [r + .012, yc - alt / 2 + alt * t], -A, A, 70, 10), uv = geo.attributes.uv; for (let i = 0; i <= 70; i++) for (let j = 0; j <= 10; j++) uv.setXY(i * 11 + j, i / 70, j / 10);
    const m = new T.Mesh(geo, std(color, { alphaMap: tex(dibuja('#000', '#fff')), bumpMap: tex(dibuja('#000', '#fff', 7)), bumpScale: .03, transparent: true, roughness: .32, clearcoat: .4 })); m.receiveShadow = true; g.add(m); }

  function armar(s) {
    seed = 7; if (grupo) { giro.remove(grupo); grupo.traverse(o => { if (o.geometry && ![concha, roseton, fresaG, hojaG].includes(o.geometry)) o.geometry.dispose(); }); }
    const g = grupo = new T.Group(), pisos = PISOS[s.tam], corte = s.corte, a0 = corte ? CUT[1] : Math.PI, a1 = a0 + (corte ? TAU - (CUT[1] - CUT[0]) : TAU); llamas = []; giro.add(g);
    const base = .62, mB = betun(s.betunC), m2 = std(s.adornoC, { roughness: .42 }), mCh = std('#3b190d', { roughness: .16, clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: .9 }), oro = std('#e2b04a', { metalness: 1, roughness: .22, envMapIntensity: 1.3 });
    const R0 = pisos[0][0] + .3;
    const plato = new T.Mesh(new T.LatheGeometry([[0, 0], [R0 * .5, 0], [R0 * .52, .03], [R0 * .46, .07], [.2, .16], [.15, .3], [.2, .44], [R0 * .6, .52], [R0 - .03, .535], [R0, .56], [R0 + .01, .6], [R0 - .02, .62], [R0 - .07, .605], [0, .6]].map(p => new T.Vector2(...p)), 96), std('#ffffff', { roughness: .18, clearcoat: 1, clearcoatRoughness: .08, side: T.DoubleSide })); plato.castShadow = plato.receiveShadow = true; g.add(plato);
    const conchas = [], rosas = [], fresas = [], perlas = [], chispas = [], cChis = [], cols = ['#e8344e', '#ffd04d', '#4db6c9', '#ffffff', '#f48fb0', '#7bbf5a'].map(c => new T.Color(c));
    let y = base; const D = s.deco, tMiga = corte ? miga(s) : null;
    pisos.forEach(([r, h], n) => {
      const ult = n === pisos.length - 1, rs = ult ? 0 : pisos[n + 1][0], cuerpo = new T.Mesh(superficie(perfilPiso(r, h, y), a0, a1, 128, 44), mB); cuerpo.castShadow = cuerpo.receiveShadow = true; g.add(cuerpo);
      if (corte) for (const a of CUT) { const pts = [[0, 0], [r, 0], [r, h - B]]; for (let i = 1; i <= 8; i++) { const k = i / 8 * Math.PI / 2; pts.push([r - B + B * Math.cos(k), h - B + B * Math.sin(k)]); } pts.push([0, h]); const ge = new T.BufferGeometry(), P = [], U = [], I = []; pts.forEach(([a1, b1]) => { P.push(a1 * Math.sin(a), y + b1, a1 * Math.cos(a)); U.push(a1 / r, b1 / h); }); for (let i = 1; i < pts.length - 1; i++) I.push(0, i, i + 1); ge.setAttribute('position', new T.Float32BufferAttribute(P, 3)); ge.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); ge.setIndex(I); ge.computeVertexNormals(); const m = new T.Mesh(ge, new T.MeshStandardMaterial({ map: tMiga, side: T.DoubleSide, roughness: .95, envMapIntensity: .9 })); m.receiveShadow = true; g.add(m); }
      const nc = Math.round(TAU * r / .185); for (let i = 0; i < nc; i++) { const a = i / nc * TAU; if (libre(a, corte, .05)) conchas.push(M((r + .035) * Math.sin(a), y + .075, (r + .035) * Math.cos(a), 0, a + Math.PI / 2, 0, .088)); }
      if (D.includes('escurrido')) { const nd = Math.round(r * 13), ds = Array.from({ length: nd }, (_, i) => [(i + rnd() * .5) / nd * TAU, .1 + rnd() * h * .34, (.062 + rnd() * .02) / r]); const L = a => { let v = .07; for (const [c, A, w] of ds) { let d = Math.abs(((a - c) % TAU + TAU) % TAU); d = Math.min(d, TAU - d); const frente = n === 0 && s.msj && (c < 1.1 || c > TAU - 1.1) ? .5 : 1; const q = d / (w * 1.25); if (q < 1) v = Math.max(v, .07 + A * frente * Math.pow(1 - q * q, .42)); } return v; };
        const G = .032, geo = superficie((t, a) => { const l = L(a), t1 = .3, t2 = .5; if (t < t1) return [(r - B) * t / t1, y + h + G * .8]; if (t < t2) { const k = (1 - (t - t1) / (t2 - t1)) * Math.PI / 2; return [r - B + (B + G) * Math.cos(k), y + h - B + (B + G * .8) * Math.sin(k)]; } const k = (t - t2) / (1 - t2), o = k < .72 ? G * (1 + .35 * k) : G * 1.25 * Math.sqrt(Math.max(0, 1 - Math.pow((k - .72) / .28, 2))); return [r + o - .004, y + h - B - l * k + (k > .72 ? 0 : 0)]; }, a0, a1, 760, 46); const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) { const q = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = q; } geo.computeVertexNormals(); const m = new T.Mesh(geo, mCh.clone()); m.material.side = T.DoubleSide; m.castShadow = m.receiveShadow = true; g.add(m); }
      const top = y + h + (D.includes('escurrido') ? .025 : 0), rr = ult ? r - .35 : (r + rs) / 2 + .01, e = ult ? Math.min(1, r * .8) : Math.min(1, (r - rs) * 1.4), nr = Math.max(6, Math.round(TAU * rr / (.52 * e)));
      const hayR = D.includes('rosetones'), hayF = D.includes('fresas');
      for (let i = 0; i < nr; i++) { const a = (i + .5) / nr * TAU; if (!libre(a, corte, .2 / r)) continue; const x = rr * Math.sin(a), z = rr * Math.cos(a); if (hayR) rosas.push(M(x, top - .01, z, 0, a, 0, e)); if (hayF && (hayR ? i % 2 === 0 : (ult || i % 3 !== 1))) { const f = e * (hayR ? .95 : 1.2); if (hayR) fresas.push(M(x, top + .17 * e, z, .2, a, 0, f)); else fresas.push(M(x, top + .1 * f, z, 1.25 + rnd() * .25, a + (rnd() - .5) * 1.2, 0, f)); } }
      if (D.includes('perlas')) { const np = Math.round(TAU * r / .3); for (let i = 0; i < np; i++) for (let k = 0; k < 3; k++) { const a = (i + (k % 2) / 2) / np * TAU; if (!libre(a, corte, .04)) continue; if (n === 0 && s.msj && (a < 1.05 || a > TAU - 1.05) && k > 0) continue; perlas.push(M((r + .008) * Math.sin(a), y + .27 + k * .17, (r + .008) * Math.cos(a), 0, 0, 0, .026 + (k === 0 ? .01 : 0))); } }
      if (D.includes('chispas')) { const nn = Math.round(r * 330); for (let i = 0; i < nn; i++) { const a = rnd() * TAU; if (!libre(a, corte, .04)) continue; if (i % 5 < 3) { const q = Math.pow(rnd(), 2.2) * h * .62; if (n === 0 && s.msj && (a < 1 || a > TAU - 1) && q > .2 * h) continue; chispas.push(M((r + .008) * Math.sin(a), y + .12 + q, (r + .008) * Math.cos(a), 0, a, rnd() * 3, 1)); } else { const q = Math.sqrt(rnd()) * (r - .12); if (q < rs) continue; chispas.push(M(q * Math.sin(a), top + .014, q * Math.cos(a), Math.PI / 2, rnd() * 6, 0, 1)); } cChis.push(cols[i % 6]); } }
      if (n === 0) letrero(g, s.msj, r, y * 0 + h, s.letraC), g.children[g.children.length - 1].position.y = s.msj ? y : g.children[g.children.length - 1].position.y;
      y += h;
    });
    const rt = pisos[pisos.length - 1][0], t0 = y;
    if (s.velas) { const vg = new T.CylinderGeometry(.032, .032, .62, 16), vm = std('#fff', { map: tex(velaC, 1), roughness: .35 }), lg = new T.SphereGeometry(.05, 16, 16), rv = s.velas === 1 ? 0 : Math.min(.4, rt * .42); for (let i = 0; i < s.velas; i++) { const a = corte && s.velas > 1 ? CUT[1] + .25 + (TAU - (CUT[1] - CUT[0]) - .5) * i / (s.velas - 1) : (i + .5) / s.velas * TAU, x = rv * Math.sin(a), z = rv * Math.cos(a), v = new T.Mesh(vg, vm); v.position.set(x, t0 + .31, z); v.castShadow = true; g.add(v); const me = new T.Mesh(new T.CylinderGeometry(.006, .006, .06), new T.MeshBasicMaterial({ color: '#3a1a10' })); me.position.set(x, t0 + .645, z); g.add(me); const l = new T.Mesh(lg, new T.MeshBasicMaterial({ color: '#ffb52e' })); l.scale.set(.75, 1.75, .75); l.position.set(x, t0 + .74, z); g.add(l); const l2 = new T.Mesh(lg, new T.MeshBasicMaterial({ color: '#fff6cf' })); l2.scale.set(.4, 1, .4); l2.position.set(x, t0 + .71, z); l2.renderOrder = 2; l2.material.depthTest = true; g.add(l2); llamas.push(l); } y += .75; }
    inst(g, concha, m2, conchas); inst(g, roseton, m2, rosas); inst(g, fresaG, fresaM, fresas); inst(g, hojaG, hojaM, fresas); inst(g, new T.SphereGeometry(1, 14, 12), oro, perlas);
    if (chispas.length) inst(g, new T.CapsuleGeometry(.011, .05, 3, 8), std('#ffffff', { roughness: .3 }), chispas, cChis);
    if (!s.velas && (D.includes('fresas') || D.includes('rosetones'))) y += .3;
    alto = y; radio = R0;
  }
  let ult = null, yaw = -.12;
  function encuadre(w, h, aire = 1.12) { const asp = w / h, f = Math.tan(cam.fov * Math.PI / 360), d1 = (alto * .5 + .25) / f, d2 = (radio + .1) / (f * asp), d = Math.max(d1, d2) * aire + radio * .8; cam.aspect = asp; const el = .3; cam.position.set(0, alto * .5 + Math.sin(el) * d, Math.cos(el) * d); cam.lookAt(0, alto * .47, 0); cam.updateProjectionMatrix(); }
  return {
    poner(s) { ult = s; armar(s); }, get yaw() { return yaw; }, set yaw(v) { yaw = v; },
    dibujar(w, h, o = {}) { const dpr = o.dpr || 1; if (R.domElement.width !== Math.round(w * dpr) || R.domElement.height !== Math.round(h * dpr)) { R.setPixelRatio(dpr); R.setSize(w, h, false); } encuadre(w, h, o.aire); giro.rotation.y = yaw; const e = o.esc || 1; giro.scale.set(1 / Math.sqrt(e), e, 1 / Math.sqrt(e)); if (o.t) llamas.forEach((l, i) => { l.scale.y = 1.75 + Math.sin(o.t / 90 + i * 2) * .16; }); R.render(scene, cam); }
  };
};
