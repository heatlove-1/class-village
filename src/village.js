/* 우리 반 섬: 친구들의 집과 함께 지은 시설로 이루어진 3D 마을. 화면 전체에 그린다 */
const Village = (() => {
  const T = window.THREE, B = window.Build; if (!T || !B || !window.CHX) return null;
  const { at, grp } = B, PI = Math.PI, calm = matchMedia('(prefers-reduced-motion: reduce)');
  let R, cv, cam, isle, studio, scene, sun, mode = '', raf = 0, last = 0, clock = 0, D = null, keyLand = '', land = null, pickCb = null;
  const C = { x: 0, z: 0, d: 70, h: .62, tx: 0, tz: 0, td: 70, th: .62, y: 1.4, ty: 1.4 }, pad = { r: 0, b: 0, tr: 0, tb: 0 };
  const houses = new Map(), places = new Map(); let people = [], runners = [], coins = [], clouds = [], hero = null, model = null, heroKey = '', spin = 0, mark = null, sea = null, LOT = [], RX = 31, RZ = 23.5;

  /* ── 간판 ── */
  function sign(text, w, bg = '#fffdf4', fg = '#2B4A3F', big) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 150; const x = c.getContext('2d'); let f = big ? 84 : 78; do { x.font = f + 'px Jua,"Malgun Gothic",sans-serif'; f -= 4; } while (x.measureText(text).width > 420); f += 4;
    const L = Math.min(490, x.measureText(text).width + 90); x.shadowColor = '#1d3b3055'; x.shadowBlur = 12; x.shadowOffsetY = 5; x.fillStyle = bg; x.beginPath(); x.roundRect(256 - L / 2, 14, L, 112, 56); x.fill(); x.shadowColor = 'transparent'; x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 74);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.scale.set(w, w * .293, 1); s.renderOrder = 5; return s;
  }
  const drop = s => { if (s && s.material) { s.material.map && s.material.map.dispose(); s.material.dispose(); } };
  const blob = (() => { let m; return (p, r = .55) => { m = m || (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, '#1d3b3088'); g.addColorStop(1, '#1d3b3000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }); })(); const o = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-PI / 2), m); o.scale.set(r, 1, r); o.position.y = .1; p.add(o); return o; }; })();

  /* ── 땅 ── */
  const wob = a => 1 + .022 * Math.sin(3 * a + 1) + .018 * Math.sin(5 * a) + .012 * Math.sin(9 * a + 2);
  const isleG = (a, b, d, up) => { const s = new T.Shape(); for (let i = 0; i <= 120; i++) { const t = i / 120 * 2 * PI, w = wob(t); i ? s.lineTo(Math.cos(t) * a * w, Math.sin(t) * b * w) : s.moveTo(Math.cos(t) * a * w, Math.sin(t) * b * w); } const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: up, bevelThickness: up * .6, bevelSegments: 4, curveSegments: 4 }); g.rotateX(-PI / 2); return g; };
  function grass() {
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#86d67f'; x.fillRect(0, 0, 512, 512); let sd = 7; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) { const X = rn() * 512, Y = rn() * 512, r = 7 + rn() * 8, a = rn() * 6; x.fillStyle = ['#7acb75', '#95e08c', '#80d07a'][i % 3]; for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { x.beginPath(); for (let k = 0; k < 3; k++) x.lineTo(X + dx + Math.cos(a + k * 2.094) * r, Y + dy + Math.sin(a + k * 2.094) * r); x.closePath(); x.fill(); } }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(.11, .11); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function lots(n) {
    const slots = Math.max(24, n), base = 172, k = Math.max(1, slots * 6.9 / base); RX = 31 * k; RZ = 23.5 * k;
    const pts = [], N = 2000; let L = 0, px = RX, pz = 0; const acc = [0]; for (let i = 1; i <= N; i++) { const a = i / N * 2 * PI, x = Math.cos(a) * RX, z = Math.sin(a) * RZ; L += Math.hypot(x - px, z - pz); acc.push(L); px = x; pz = z; }
    for (let i = 0; i < slots; i++) { const want = ((i + .5) / slots + .55) % 1 * L; let j = acc.findIndex(v => v >= want); const a = j / N * 2 * PI; pts.push([Math.cos(a) * RX, Math.sin(a) * RZ]); } return pts;
  }
  function road(g, x1, z1, x2, z2, w) { const l = Math.hypot(x2 - x1, z2 - z1), o = at(g, B.box(), '#f3e2b3', (x1 + x2) / 2, .02, (z1 + z2) / 2, [l, .06, w], [0, -Math.atan2(z2 - z1, x2 - x1), 0]); at(g, B.cyl(), '#f3e2b3', x2, .02, z2, [w / 2, .06, w / 2]); return o; }
  function ground(n) {
    if (land) { isle.remove(land); land.traverse(o => { if (o.geometry && o.userData.mine) o.geometry.dispose(); }); }
    LOT = lots(n); land = new T.Group(); isle.add(land);
    const mine = (g, m, y) => { const o = new T.Mesh(g, m); o.position.y = y; o.receiveShadow = true; o.userData.mine = 1; land.add(o); return o; };
    mine(isleG(RX + 9.5, RZ + 9.5, .5, 1.6), B.M('#f6e2ae', { roughness: 1 }), -2.05); const gm = new T.MeshStandardMaterial({ map: grass(), roughness: .95 }); mine(isleG(RX + 5.2, RZ + 5.4, .5, .9), gm, -1.04);
    const foam = B.M('#ffffff', { transparent: true, opacity: .55, roughness: 1 }); sea = [mine(isleG(RX + 12.6, RZ + 12.6, .01, .1), foam, -1.62), mine(isleG(RX + 14.6, RZ + 14.6, .01, .1), B.M('#a5ecf0', { transparent: true, opacity: .7 }), -1.66)];
    const w = mine(new T.CircleGeometry(330, 60).rotateX(-PI / 2), B.M('#4cc3dc', { roughness: .35 }), -1.7); w.receiveShadow = false;
    const g = new T.Group(), ix = RX - 5.1, iz = RZ - 4.7; for (let i = 0; i < 72; i++) { const a = i / 72 * 2 * PI, b = (i + 1) / 72 * 2 * PI; road(g, Math.cos(a) * ix, Math.sin(a) * iz, Math.cos(b) * ix, Math.sin(b) * iz, 1.5); }
    at(g, B.cyl(), '#f3e2b3', 0, .02, 0, [4.3, .07, 4.3]); at(g, B.cyl(), '#fbf0cf', 0, .035, 0, [3.7, .07, 3.7]);
    Object.values(B.PLACES).forEach(p => road(g, 0, 0, p.x, p.z + (p.z < -5 ? p.r * .7 : 0), 1.35));[[ix, 0], [-ix, 0], [0, iz], [0, -iz]].forEach(([x, z]) => road(g, 0, 0, x, z, 1.5));
    /* 나무와 꽃은 길·집·시설을 피해 심음 */
    let sd = 11; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647, spots = [], spoke = (x, z) => Object.values(B.PLACES).some(p => { const px = p.x, pz = p.z, l2 = px * px + pz * pz || 1, t = Math.max(0, Math.min(1, (x * px + z * pz) / l2)); return Math.hypot(x - px * t, z - pz * t) < 1.5; }) || Math.abs(x) < 1.4 || Math.abs(z) < 1.4;
    const ok = (x, z, r) => { const e = Math.hypot(x / ix, z / iz); if (Math.abs(e - 1) * iz < 1.6 || Math.hypot(x / (RX + 4), z / (RZ + 4.2)) > .985 || Math.hypot(x, z) < 5.4 || spoke(x, z)) return false; if (r > .5 && Math.abs(x) < 8 && z > 3 && z < 26) return false; if (LOT.some(q => Math.abs(q[0] - x) < 3.2 + r && z > q[1] - 3 - r && z < q[1] + (r > .5 ? 12 : 3 + r))) return false; if (Object.values(B.PLACES).some(p => Math.hypot(p.x - x, (p.z - z) * 1.15) < p.r + .7 + r || (r > .5 && Math.abs(p.x - x) < p.r * .8 && z > p.z && z < p.z + p.r + 4))) return false; return !spots.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + r); };
    for (let i = 0, c = 0; i < 9000 && c < 70; i++) { const x = (rn() * 2 - 1) * (RX + 5), z = (rn() * 2 - 1) * (RZ + 5); if (!ok(x, z, .8)) continue; spots.push([x, z, .8]); B.tree(g, x, z, .95 + rn() * .55, [0, 0, 1, 2, 3, 0, 1][c % 7]); c++; }
    for (let i = 0, c = 0; i < 2600 && c < 150; i++) { const x = (rn() * 2 - 1) * (RX + 5), z = (rn() * 2 - 1) * (RZ + 5); if (!ok(x, z, .1)) continue; const q = B.FC[Math.floor(rn() * 5)]; for (let k = 0; k < 3; k++) B.bloom(g, x + Math.cos(k * 2.1) * .28, z + Math.sin(k * 2.1) * .28, q, 1.25); c++; }
    for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI + .3; const q = grp(g, Math.cos(a) * (ix - 1.4), 0, Math.sin(a) * (iz - 1.4)); at(q, B.cyl(), '#4b6b60', 0, 1.0, 0, [.07, 2, .07]); at(q, B.sph(), '#fff3c0', 0, 2.1, 0, .24); at(q, B.cyl(), '#4b6b60', 0, 2.33, 0, [.2, .07, .2]); }
    /* 바닷가: 야자수, 파라솔, 부두와 돛단배 */
    for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI + .22, q = grp(g, Math.cos(a) * (RX + 7.6) * wob(a), -.75, Math.sin(a) * (RZ + 7.6) * wob(a), a); if (i % 3 === 2) { at(q, B.cyl(), '#ffffff', 0, .8, 0, [.05, 1.7, .05]); at(q, B.cone(), ['#ff7a6b', '#4fa3f7'][i % 2], 0, 1.75, 0, [1.05, .5, 1.05]); } else { for (let k = 0; k < 5; k++) at(q, B.cyl(), k % 2 ? '#b98a5a' : '#a97a4c', k * .09, .3 + k * .55, 0, [.17 - k * .014, .58, .17 - k * .014], [0, 0, -.12]); for (let k = 0; k < 7; k++) at(q, B.sph(), k % 2 ? '#4fbf6b' : '#3fae62', .45 + Math.cos(k * .898) * .75, 2.78, Math.sin(k * .898) * .75, [.82, .07, .24], [0, -k * .898, -.42 * Math.cos(k * .898) * 0 - .28]); } }
    const pier = grp(g, 0, -.55, RZ + 11.5); for (let i = 0; i < 9; i++) at(pier, B.box(), i % 2 ? '#c5915f' : '#b98352', 0, 0, i * .62 - 2.4, [2.1, .14, .56]);[-1, 1].forEach(s => [-2, 0, 2.4].forEach(z => at(pier, B.cyl(), '#8a5a3a', s * .95, -.2, z, [.1, 1.3, .1])));
    const boat = grp(g, 4.6, -1.35, RZ + 13.8, -.5); at(boat, B.sph(), '#ff7a6b', 0, .15, 0, [1.5, .55, .72]); at(boat, B.box(), '#fff6e0', 0, .45, 0, [1.9, .12, .9]); at(boat, B.cyl(), '#8a5a3a', 0, 1.7, 0, [.05, 2.6, .05]); at(boat, B.flat('sail', s => { s.moveTo(0, 0); s.lineTo(1.25, 0); s.lineTo(0, 2.1); s.closePath(); }, .04), '#ffffff', .08, .75, 0, 1, [PI / 2, 0, 0]); boat.userData.live = (o, t) => { o.position.y = -1.3 + Math.sin(t * 1.3) * .08; o.rotation.z = Math.sin(t * 1.1) * .05; };
    const m = B.bake(g); m.userData.own && (m.children[0].userData.mine = 1); land.add(m); land.userData.ticks = m.userData.ticks;
  }

  /* ── 준비 ── */
  function light(s, warm) { s.add(new T.HemisphereLight(0xffffff, warm ? 0xffd9cf : 0xb5e2a8, 1.75)); const d = new T.DirectionalLight(0xffedcf, 2.35); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); d.shadow.normalBias = .06; d.shadow.bias = -.0004; s.add(d, d.target); return d; }
  function setup(host) {
    cv = document.createElement('canvas'); cv.className = 'world-cv'; cv.setAttribute('aria-hidden', 'true'); host.append(cv);
    R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
    cam = new T.PerspectiveCamera(30, 1, .5, 420); isle = new T.Scene(); isle.fog = new T.Fog('#d3f1f4', 130, 420); sun = light(isle);
    studio = new T.Scene(); const d = light(studio, 1); d.position.set(-3, 7, 6); Object.assign(d.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); at(studio, B.cyl(), '#ffffff', 0, -.12, 0, [1.3, .2, 1.3]).receiveShadow = true; at(studio, B.cyl(), '#ffd257', 0, -.3, 0, [1.55, .18, 1.55]); at(studio, B.cyl(), '#ff9c96', 0, -.45, 0, [40, .12, 40]).receiveShadow = true;
    clouds = [[-24, 17, -30, 2.6], [12, 21, -44, 3.4], [38, 16, -26, 2.2], [-46, 20, -14, 2.8]].map(([x, y, z, s]) => { const c = new T.Group(); c.position.set(x, y, z); c.scale.setScalar(s); const m = B.M('#ffffff', { roughness: 1, emissive: '#ffffff', emissiveIntensity: .25, fog: false });[[0, 0, .8], [.9, -.1, .55], [-.85, -.1, .52], [.3, .35, .55]].forEach(([a, b, r]) => at(c, B.sph(), m, a, b, 0, [r, r * .7, r * .6])); isle.add(c); return c; });
    mark = new T.Group(); at(mark, B.cone(), B.M('#ffc83d', { emissive: '#ffb000', emissiveIntensity: .35 }), 0, 0, 0, [.62, 1.0, .62], [PI, 0, 0]); mark.visible = false; isle.add(mark);
    new ResizeObserver(size).observe(host); size(); drag();
    document.addEventListener('visibilitychange', () => document.hidden ? stop() : start()); calm.addEventListener('change', () => { stop(); start(); });
  }
  function size() { const h = cv.parentNode; if (!h.clientWidth) return; R.setSize(h.clientWidth, h.clientHeight, false); cam.aspect = h.clientWidth / h.clientHeight; place(1); draw(0); }

  /* ── 손가락과 마우스 ── */
  function drag() {
    const P = new Map(); let moved = 0, pinch = 0; const span = () => { const a = [...P.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P.size === 1) moved = 0; if (P.size === 2) pinch = span(); });
    cv.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (P.size === 2) { const s = span(); if (pinch) zoom(pinch / s); pinch = s; return; }
      if (mode === 'dress') spin += dx * .011; else if (mode === 'town') { const k = C.td * .536 / cv.clientHeight; pan(-dx * k, -dy * k / Math.sin(C.h)); } wake();
    });
    const up = e => { if (P.delete(e.pointerId) && !P.size && moved < 8 && e.type === 'pointerup') tap(e); pinch = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { if (mode !== 'town') return; e.preventDefault(); zoom(Math.exp(e.deltaY * .0011)); }, { passive: false });
  }
  function pan(x, z) { C.tx = Math.max(-RX, Math.min(RX, C.tx + x)); C.tz = Math.max(-RZ, Math.min(RZ + 6, C.tz + z)); C.x = C.tx; C.z = C.tz; wake(); }
  function zoom(k) { if (mode !== 'town') return; C.td = Math.max(15, Math.min(160 * RX / 31, C.td * k)); wake(); }
  function tap(e) {
    if (mode === 'dress') return play(); const r = cv.getBoundingClientRect(), v = new T.Vector3((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2, .5).unproject(cam).sub(cam.position), t = -(cam.position.y - .8) / v.y; if (t < 0) return; const x = cam.position.x + v.x * t, z = cam.position.z + v.z * t; let best = null, bd = 1;
    for (const [id, p] of Object.entries(B.PLACES)) { const q = Math.hypot(x - p.x, z + 1 - p.z) / (p.r + .6); if (q < bd) { bd = q; best = { place: id }; } }
    D.students.forEach((s, i) => { const L = LOT[i], q = Math.max(Math.abs(x - L[0]) / 3.2, Math.abs(z + .8 - L[1]) / 3.6); if (q < bd) { bd = q; best = { no: s.no }; } }); if (best && best.no && D.me && best.no === D.me) play(); if (best && pickCb) pickCb(best);
  }

  /* ── 마을 내용 맞추기: 바뀐 집·시설만 다시 지음 ── */
  function set(d) {
    D = d; const kl = String(Math.max(24, d.students.length)); if (kl !== keyLand) { ground(d.students.length); keyLand = kl; houses.forEach(clearHouse); houses.clear(); places.forEach(p => { isle.remove(p.g); B.free(p.g); isle.remove(p.s); drop(p.s); }); places.clear(); const s = RX + 14; sun.position.set(-s * .55, s * 1.25, s * .75); sun.target.position.set(0, 0, 0); Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: s * 3.4 }); sun.shadow.camera.updateProjectionMatrix(); }
    let dirty = false; const seen = new Set();
    d.students.forEach((s, i) => { const k = JSON.stringify([s.house, s.name, i]), old = houses.get(s.no); seen.add(s.no); if (old && old.k === k) return; if (old) clearHouse(old); const L = LOT[i], g = B.house(s.house); g.position.set(L[0], 0, L[1]); isle.add(g); const t = sign(s.name || s.no + '번', 3.1); t.position.set(L[0], B.TOPY[s.house.S] + (s.house.T ? 2.3 : 1.0), L[1] - .4); isle.add(t); houses.set(s.no, { g, t, k, i }); dirty = true; });
    houses.forEach((v, no) => { if (!seen.has(no)) { clearHouse(v); houses.delete(no); dirty = true; } });
    for (const id in B.PLACES) { const p = B.PLACES[id], on = id === 'vault' || id === 'shop' || d.built.includes(id), tg = !on && d.target === id, k = on + '|' + tg, old = places.get(id); if (old && old.k === k) continue; if (old) { isle.remove(old.g); B.free(old.g); isle.remove(old.s); drop(old.s); } const g = on ? B.place(id) : B.plot(p.r); g.position.set(p.x, 0, p.z); isle.add(g); const s = sign(on ? p.n : tg ? '다음은 ' + p.n : p.n + ' 터', on ? 5 : tg ? 5.4 : 4.2, on ? '#2f8f63' : tg ? '#ffc83d' : '#fff6dccc', on ? '#ffffff' : tg ? '#5a3d00' : '#7a6a48'); s.position.set(p.x, on ? p.top : 2.1, p.z); isle.add(s); places.set(id, { g, s, k }); dirty = true; }
    folk(); if (dirty) R.shadowMap.needsUpdate = true;
  }
  const NM = { vault: ['학급금고', 5.9], shop: ['매점', 5.6], fountain: ['분수 광장', 4.4], playground: ['놀이터', 4.9], track: ['운동장', 5.9], arcade: ['게임장', 7.6], quiz: ['퀴즈 무대', 6.2], pond: ['연못 공원', 3.3], camp: ['캠핑장', 4.0], library: ['도서관', 5.9], wheel: ['대관람차', 10.1] }; for (const k in NM) { B.PLACES[k].n = NM[k][0]; B.PLACES[k].top = NM[k][1]; }
  function clearHouse(h) { isle.remove(h.g); B.free(h.g); isle.remove(h.t); drop(h.t); }
  let folkKey = '';
  function folk() {
    const k = JSON.stringify([D.students.map(s => [s.no, s.avatar, !!s.name]), D.built, D.me, D.title]); if (k === folkKey) return; folkKey = k;
    people.forEach(p => { isle.remove(p.g); p.flat ? 0 : CH.free(p.g); }); people = []; hero = null;
    const S = D.students, mi = S.findIndex(s => s.no === D.me), near = new Set(); if (mi >= 0) { const L = LOT[mi]; near.add(mi); S.map((s, i) => [i, Math.hypot(LOT[i][0] - L[0], LOT[i][1] - L[1])]).sort((a, b) => a[1] - b[1]).slice(1, 4).forEach(q => near.add(q[0])); }
    const spare = []; S.forEach((s, i) => { if (!s.name && !D.title) return; const L = LOT[i]; if (near.has(i)) { const me = i === mi; add3(s.avatar, L[0] + 1.35, L[1] + (me ? 3.35 : 3.2), me ? 1.05 : .95, !me); if (me) hero = people[people.length - 1]; } else spare.push([s, L]); });
    if (D.title) { [[-2.9, 5.6], [-1.75, 6.6], [-.55, 5.9], [.75, 6.8], [1.9, 5.8], [3.0, 6.7]].forEach(([x, z], i) => add3(S[i].avatar, x, z, 1.05)); }
    const run = D.built.includes('track') ? spare.splice(0, 4) : [], hang = D.built.filter(b => b !== 'track'); run.forEach(([s], i) => add2(s.avatar, 0, 0, { run: i }));
    spare.forEach(([s, L], i) => { const b = hang.length && i % 3 === 0 ? B.PLACES[hang[(i / 3) % hang.length]] : null; b ? add2(s.avatar, b.x + ((i * 1.7) % 3 - 1.4), b.z + b.r * .8 + .6) : add2(s.avatar, L[0] + 1.35, L[1] + 3.2); });
  }
  function add3(look, x, z, s, walk) { const g = CHX.make(look); g.traverse(o => { if (o.isMesh) o.castShadow = false; }); g.position.set(x, .06, z); g.scale.setScalar(s); blob(g, .62).position.y = .03; isle.add(g); people.push({ g, walk, home: [x, z], to: null, wait: 1 + Math.random() * 4 }); }
  const texs = {}; function add2(look, x, z, o = {}) { const src = CHX.pic(look, 'full'), t = texs[src] || (texs[src] = new T.TextureLoader().load(src, wake)); t.colorSpace = T.SRGBColorSpace; const g = new T.Group(), s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, alphaTest: .35 })); s.scale.setScalar(2.32); s.position.y = .92; g.add(s); blob(g, .55); g.position.set(x, .06, z); isle.add(g); people.push({ g, s, flat: 1, ph: Math.random() * 9, ...o }); }

  /* ── 카메라 ── */
  function view(m, id) {
    const was = mode; mode = m; mark.visible = false; const wide = cam.aspect > .9; if (m !== 'town' || !id) spin = m === 'dress' ? spin : 0;
    if (m === 'dress') { scene = studio; C.x = C.tx = C.z = C.tz = 0; C.td = C.d = 8.6; C.th = C.h = .12; C.ty = C.y = 1.2; }
    else {
      scene = isle; const jump = !was || was === 'dress' || was === 'title';
      if (m === 'title') { C.tx = 0; C.tz = 4.2; C.td = wide ? 25 : 34; C.th = .22; C.ty = 3.1; }
      if (m === 'home') { const L = LOT[Math.max(0, D.students.findIndex(s => s.no === D.me))]; C.tx = L[0]; C.tz = L[1] + .8; C.td = wide ? 19 : 26; C.th = .17; C.ty = 2.5; }
      if (m === 'house') { const L = LOT[Math.max(0, D.students.findIndex(s => s.no === D.me))]; C.tx = L[0]; C.tz = L[1]; C.td = wide ? 20 : 27; C.th = .4; C.ty = 1.7; }
      if (m === 'town') { C.th = .72; C.ty = 0; if (id === undefined) { C.tx = 0; C.tz = 3; { const f = Math.max(.4, 1 - pad.tr / (cv.clientWidth || 1)), v = Math.max(.4, 1 - pad.tb / (cv.clientHeight || 1)); C.td = Math.min(150 * RX / 31, Math.max((RX + 6) / (.268 * cam.aspect * f), (RZ + 9) * .68 / (.268 * v))); } } else if (typeof id === 'number') { const L = LOT[D.students.findIndex(s => s.no === id)]; if (L) { C.tx = L[0]; C.tz = L[1]; C.td = 26; C.th = .5; } } else { const p = B.PLACES[id]; C.tx = p.x; C.tz = p.z; C.td = 22 + p.r * 3.6; C.th = .5; C.ty = p.top * .55; mark.visible = true; mark.position.set(p.x, p.top + 2.2, p.z); mark.userData.y = p.top + 2; } }
      if (jump) { Object.assign(C, { x: C.tx, z: C.tz, d: C.td * (m === 'home' ? 1.5 : 1), h: C.th, y: C.ty }); }
      /* 우리 집을 볼 때는 앞을 막는 건물과 집을 잠깐 치움 */
      const L = (m === 'home' || m === 'house') && LOT[D.students.findIndex(s => s.no === D.me)], front = (x, z, r) => !!L && z > L[1] + 4 && Math.abs(x - L[0]) < r + 9;
      places.forEach((p, k) => { p.g.visible = p.s.userData.on = !front(B.PLACES[k].x, B.PLACES[k].z, B.PLACES[k].r); }); houses.forEach((q, no) => { q.g.visible = q.t.userData.on = no === D.me || !front(q.g.position.x, q.g.position.z, 0); }); people.forEach(p => p.g.visible = p === hero || !front(p.g.position.x, p.g.position.z, 0));
    } cv.parentNode.dataset.m = m; R.shadowMap.needsUpdate = true; if (calm.matches) place(1); start(); wake();
  }
  function place(k) {
    for (const [a, b] of [['x', 'tx'], ['z', 'tz'], ['d', 'td'], ['h', 'th'], ['y', 'ty']]) C[a] += (C[b] - C[a]) * k; pad.r += (pad.tr - pad.r) * k; pad.b += (pad.tb - pad.b) * k;
    cam.position.set(C.x, C.y + Math.sin(C.h) * C.d, C.z + Math.cos(C.h) * C.d); cam.lookAt(C.x, C.y, C.z); const w = cv.clientWidth || 1, h = cv.clientHeight || 1; pad.r || pad.b ? cam.setViewOffset(w, h, pad.r / 2, pad.b / 2, w, h) : cam.clearViewOffset(); cam.updateProjectionMatrix();
  }
  const inset = (r, b) => { pad.tr = r; pad.tb = b; wake(); };

  function step(dt) {
    clock += dt; place(1 - Math.exp(-dt * 4.2));
    if (mode === 'dress') { if (model) { model.userData.tick(dt, clock); model.rotation.y = spin; } }
    else {
      people.forEach(p => {
        if (p.flat) { if (p.run !== undefined) { const q = B.PLACES.track, L = 4.4, r = 2.75 + p.run * .46, per = 4 * L + 2 * PI * r; let u = (clock * 2.1 * (1 + p.run * .04) + p.run * 7) % per, x, z, dir; if (u < 2 * L) { x = -L + u; z = r; dir = 1; } else if ((u -= 2 * L) < PI * r) { const a = PI / 2 - u / r; x = L + Math.cos(a) * r; z = Math.sin(a) * r; dir = a > 0 ? 1 : -1; } else if ((u -= PI * r) < 2 * L) { x = L - u; z = -r; dir = -1; } else { const a = -PI / 2 - (u - 2 * L) / r; x = -L + Math.cos(a) * r; z = Math.sin(a) * r; dir = a > -PI ? -1 : 1; } p.g.position.set(q.x + x, .16, q.z + z); p.s.scale.x = 2.32 * dir; p.s.position.y = .92 + Math.abs(Math.sin(clock * 9 + p.ph)) * .16; } else p.s.position.y = .92 + Math.max(0, Math.sin(clock * 1.7 + p.ph) - .75) * .9; return; }
        const u = p.g.userData; if (mode === 'home' || mode === 'house' || mode === 'title' || C.d < 40) {
          if (p.walk) { if (!p.to) { if ((p.wait -= dt) < 0) { p.to = [p.home[0] + (Math.random() - .5) * 2.6, p.home[1] + Math.random() * .7]; u.act('walk'); } } else { const dx = p.to[0] - p.g.position.x, dz = p.to[1] - p.g.position.z, l = Math.hypot(dx, dz); if (l < .06) { p.to = null; p.wait = 2 + Math.random() * 5; u.act(Math.random() < .4 ? 'dance' : 'idle', 2); p.g.rotation.y = 0; } else { p.g.position.x += dx / l * dt * .7; p.g.position.z += dz / l * dt * .7; p.g.rotation.y = Math.atan2(dx, dz); } } }
          else if (mode === 'title' && u.now() === 'idle' && Math.random() < dt * .14) u.act(['cheer', 'dance', 'spin'][Math.floor(Math.random() * 3)], 1.5); u.tick(dt, clock);
        }
      });
      const tick = g => (g.userData.ticks || []).forEach(o => o.userData.live(o, clock)); tick(land); const near = (x, z) => Math.hypot(x - C.x, z - C.z) < C.d * .8 + 6; places.forEach((p, id) => near(B.PLACES[id].x, B.PLACES[id].z) && tick(p.g)); houses.forEach(h => near(h.g.position.x, h.g.position.z) && tick(h.g));
      clouds.forEach((c, i) => { c.position.x += dt * (.5 + i * .13); if (c.position.x > 75) c.position.x = -75; }); if (sea) { const s = 1 + Math.sin(clock * .8) * .008; sea[0].scale.set(s, 1, s); const t = 1 + Math.sin(clock * .8 + 1.2) * .01; sea[1].scale.set(t, 1, t); } if (mark.visible) { mark.position.y = mark.userData.y + Math.sin(clock * 4) * .3; mark.rotation.y = clock * 2; }
      coins = coins.filter(c => { c.v -= 9 * dt; c.m.position.y += c.v * dt; c.m.position.x += c.x * dt; c.m.rotation.z += 9 * dt; if (c.m.position.y < .1) { isle.remove(c.m); return false; } return true; });
      tags();
    }
  }
  /* 이름표는 화면에서 비슷한 크기로 보이게 */
  function tags() { const f = s => { const d = s.position.distanceTo(cam.position), k = Math.max(.24, Math.min(1.7, d / 78)), w = s.userData.w || (s.userData.w = s.scale.x); s.scale.set(w * k, w * k * .293, 1); s.visible = mode !== 'title' && d > 9 && s.userData.on !== false; }; houses.forEach((h, no) => { f(h.t); if (mode !== 'town' && no === D.me) h.t.visible = false; }); places.forEach(p => f(p.s)); }
  function draw(dt) { if (!scene) return; if (dt) step(dt); if (mode === 'dress') R.shadowMap.needsUpdate = true; R.render(scene, cam); }
  let slow = 0, seen = 0, ratio = Math.min(devicePixelRatio || 1, 1.5);
  function loop(t) {
    raf = requestAnimationFrame(loop); const dt = (t - last) / 1000; if (dt < .022) return; last = t; draw(Math.min(dt, .06));
    if (++seen > 20) slow = slow * .95 + dt * .05; if (seen > 90) { seen = 20; if (slow > .045 && ratio > .6) { ratio = Math.max(.6, ratio * .78); R.setPixelRatio(ratio); size(); } }
  }
  function start() { if (raf || !cv || !scene || document.hidden || calm.matches || hidden) return; last = performance.now(); raf = requestAnimationFrame(loop); }
  function stop() { cancelAnimationFrame(raf); raf = 0; } let hidden = false; const show = on => { hidden = !on; cv.style.visibility = on ? '' : 'hidden'; on ? start() : stop(); };
  let wk = 0; function wake() { if (!raf && scene && !hidden && !wk) wk = requestAnimationFrame(() => { wk = 0; if (calm.matches) place(1); if (scene === isle) tags(); draw(calm.matches ? .016 : 0); }); }

  /* ── 밖에서 쓰는 것 ── */
  function dress(look) { const k = JSON.stringify(look); if (k === heroKey) return; heroKey = k; if (model) { studio.remove(model); CH.free(model); } model = CHX.make(look); model.scale.setScalar(1.45); studio.add(model); model.userData.act('cheer', .7); wake(); }
  function preview(h) { const s = D.students.find(q => q.no === D.me); if (s) { set({ ...D, students: D.students.map(q => q === s ? { ...q, house: { ...h } } : q) }); wake(); } }
  const who = () => mode === 'dress' ? model : hero && hero.g;
  function play() { const g = who(); if (g && !calm.matches) { g.userData.mood('joy', 1.5); g.userData.act(['cheer', 'dance', 'spin'][Math.floor(Math.random() * 3)], 1.5); } }
  function rain(n = 14) { if (!hero || calm.matches || mode === 'dress') return; play(); const m = B.M('#ffb51f', { metalness: .3, roughness: .35 }); for (let i = 0; i < n; i++) { const o = at(isle, B.cyl(), m, hero.g.position.x + (Math.random() - .5) * 1.4, 1.6 + Math.random(), hero.g.position.z + .3, [.16, .05, .16], [PI / 2, 0, 0]); coins.push({ m: o, v: 3 + Math.random() * 2, x: (Math.random() - .5) * 2 }); } }
  const ICON = {
    tasks: g => { at(g, B.box(), '#c5834e', 0, 1, 0, [1.7, 2.1, .16]); at(g, B.box(), '#fffdf4', 0, .95, .1, [1.4, 1.7, .06]); at(g, B.box(), '#8fa3b5', 0, 2.02, .12, [.7, .26, .14]);[1.45, .95, .45].forEach((y, i) => { at(g, B.sph(), i < 2 ? '#3fae6a' : '#d9e2dc', -.42, y, .16, [.17, .17, .06]); at(g, B.box(), '#b9c9bf', .2, y, .14, [.75, .13, .04]); }); g.rotation.y = -.35; },
    book: g => { [0, 1, 2, 3].forEach(i => at(g, B.cyl(), i % 2 ? '#ffd257' : '#ffbf2e', -.4 + i * .03, .12 + i * .24, 0, [.62, .22, .62])); const c = at(g, B.cyl(), '#ffc83d', .55, .78, .35, [.72, .18, .72], [PI / 2, 0, -.25]); at(g, B.cyl(), '#ffe08a', .55, .78, .45, [.52, .06, .52], [PI / 2, 0, 0]); },
    till: g => { at(g, B.box(), '#ff7a6b', 0, .4, 0, [1.9, .8, 1.4]); at(g, B.box(), '#ff9c8f', 0, 1.05, -.15, [1.7, .6, .8], [-.4, 0, 0]);[0, 1, 2].forEach(i => [0, 1].forEach(j => at(g, B.sph(), ['#ffffff', '#ffd257', '#8fe0c0'][i], -.42 + i * .42, 1.12 - j * .3, .28 + j * .16, .13))); at(g, B.box(), '#2f5d50', 0, 1.75, -.35, [1.1, .5, .12]); at(g, B.box(), '#fff6e0', 0, .3, .72, [1.5, .34, .1]); g.rotation.y = -.35; }
  };
  const icon = k => k === 'store' ? CHX.shot('i-s', () => { const g = B.place('shop'); g.rotation.y = -.35; return g; }, [0, 4, 13.5], [0, 2.05, 0]) : k === 'town' ? CHX.shot('i-t', () => { const g = B.place('fountain'); g.userData.ticks.forEach(o => o.userData.live(o, 1)); return g; }, [0, 6, 12.5], [0, 1.3, 0]) : CHX.shot('i-' + k, () => { const g = new T.Group(); ICON[k](g); return g; }, [0, 2.2, 7], [0, k === 'book' ? .6 : 1, 0]);
  const homePic = (h, big) => CHX.shot('hm' + JSON.stringify(h) + (big || ''), () => B.house(h), big ? [3, 5, 15.5] : [4.5, 6.5, 18], [0, big ? 1.9 : 1.6, 0]);
  const placePic = id => CHX.shot('pl-' + id, () => { const g = B.place(id); g.userData.ticks.forEach(o => o.userData.live(o, 1)); return g; }, [B.PLACES[id].r * 1.4, B.PLACES[id].r * 1.9 + 2, B.PLACES[id].r * 4.9 + 4], [0, B.PLACES[id].top * .4, 0]);
  return { mount(h, cb) { pickCb = cb; setup(h); }, set, view, inset, zoom: k => { zoom(k); }, dress, preview, play, rain, show, icon, homePic, placePic, get mode() { return mode; }, get stats() { return R.info.render; } };
})();
