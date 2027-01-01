/* 우리 반 섬: 친구들의 집과 함께 지은 시설로 이루어진 3D 마을. 화면 전체에 그린다 */
const Village = (() => {
  const T = window.THREE, B = window.Build; if (!T || !B || !window.CHX) return null;
  const { at, grp } = B, PI = Math.PI, calm = matchMedia('(prefers-reduced-motion: reduce)');
  let pal = null, palKey = '', moving = false, fast = false, stk = { x: 0, z: 0 }, hop = { y: .08, h: 0, v: 0, go: 0, t: -9e9 }, tabbed = false, npcs = [], chat = null, meet = '', map = null, me = null, seat = null, keys = {}, steer = null, dest = null, nearKey = '', nearCb = null, stray = false, treesAt = [], peek = 0, shot = 0;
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

  /* ── 이모티콘 말풍선: 머리 위에 잠깐 떴다가 사라짐 ── */
  const FACES = ['👋', '😊', '😂', '👍', '❤️', '🎉', '😮', '🙏'], btex = {}; let bub = [];
  function bubble(g, k, y, dx = 0, big = 1) {
    if (!btex[k]) { const c = document.createElement('canvas'); c.width = 160; c.height = 180; const x = c.getContext('2d'); x.shadowColor = '#1d3b3066'; x.shadowBlur = 10; x.shadowOffsetY = 4; x.fillStyle = '#fffdf4'; x.beginPath(); x.roundRect(14, 10, 132, 122, 46); x.fill(); x.beginPath(); x.moveTo(62, 126); x.lineTo(80, 162); x.lineTo(98, 126); x.closePath(); x.fill(); x.shadowColor = 'transparent'; x.font = '78px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#2B4A3F'; x.fillText(k, 80, 76); btex[k] = new T.CanvasTexture(c); btex[k].colorSpace = T.SRGBColorSpace; }
    bub.filter(b => b.g === g).forEach(b => { g.remove(b.s); b.s.material.dispose(); }); bub = bub.filter(b => b.g !== g);
    const s = new T.Sprite(new T.SpriteMaterial({ map: btex[k], transparent: true, depthWrite: false, depthTest: false, fog: false })); s.renderOrder = 9; s.center.set(.5, 0); s.position.set(dx, y, dx ? .22 : 0); g.add(s); bub.push({ g, s, big, t: 0 }); wake(); if (calm.matches) setTimeout(() => { bub.forEach(b => { b.g.remove(b.s); b.s.material.dispose(); }); bub = []; wake(); }, 3200);
  }
  function bubbles(dt) { bub = bub.filter(b => { b.t += dt; const k = calm.matches ? 1 : Math.min(1, b.t * 5) * (b.t > 3 ? Math.max(0, 1 - (b.t - 3) * 4) : 1) * (1 + Math.sin(Math.min(1, b.t * 3) * PI) * .18); b.s.scale.set(1.1 * k * b.big + .001, 1.24 * k * b.big + .001, 1); if (b.t < 3.25) return true; b.g.remove(b.s); b.s.material.dispose(); return false; }); }
  /* no 가 0이면 나 */
  function emote(no, k) { if (inn()) { const g = window.Room.body(no); if (g) bubble(g, FACES[k], 1.9); return; } const p = no && (!D.me || no !== D.me) ? people.find(q => q.no === no) : hero; if (p) bubble(p.g, FACES[k], 1.95); }
  /* 내 펫의 기분: 펫 머리 위에 작게 */
  function feel(c) { const p = inn() ? window.Room.pal : pal; if (p && !bub.some(b => b.g === p.g)) bubble(p.g, c, .55 * p.s + .25, .001, .62); }
  let petSad = false;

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
    treesAt = []; LOT = lots(n); land = new T.Group(); isle.add(land);
    const mine = (g, m, y) => { const o = new T.Mesh(g, m); o.position.y = y; o.receiveShadow = true; o.userData.mine = 1; land.add(o); return o; };
    mine(isleG(RX + 9.5, RZ + 9.5, .5, 1.6), B.M('#f6e2ae', { roughness: 1 }), -2.05); const gm = new T.MeshStandardMaterial({ map: grass(), roughness: .95 }); mine(isleG(RX + 5.2, RZ + 5.4, .5, .9), gm, -1.04);
    const foam = B.M('#ffffff', { transparent: true, opacity: .55, roughness: 1 }); sea = [mine(isleG(RX + 12.6, RZ + 12.6, .01, .1), foam, -1.62), mine(isleG(RX + 14.6, RZ + 14.6, .01, .1), B.M('#a5ecf0', { transparent: true, opacity: .7 }), -1.66)];
    const w = mine(new T.CircleGeometry(330, 60).rotateX(-PI / 2), B.M('#4cc3dc', { roughness: .35 }), -1.7); w.receiveShadow = false;
    const g = new T.Group(), ix = RX - 5.1, iz = RZ - 4.7; for (let i = 0; i < 72; i++) { const a = i / 72 * 2 * PI, b = (i + 1) / 72 * 2 * PI; road(g, Math.cos(a) * ix, Math.sin(a) * iz, Math.cos(b) * ix, Math.sin(b) * iz, 1.5); }
    at(g, B.cyl(), '#f3e2b3', 0, .02, 0, [4.3, .07, 4.3]); at(g, B.cyl(), '#fbf0cf', 0, .035, 0, [3.7, .07, 3.7]);
    Object.values(B.PLACES).forEach(p => road(g, 0, 0, p.x, p.z + (p.z < -5 ? p.r * .7 : 0), 1.35));[[ix, 0], [-ix, 0], [0, iz], [0, -iz]].forEach(([x, z]) => road(g, 0, 0, x, z, 1.5));
    /* 나무와 꽃은 길·집·시설을 피해 심음 */
    let sd = 11; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647, spots = [], spoke = (x, z) => Object.values(B.PLACES).some(p => { const px = p.x, pz = p.z, l2 = px * px + pz * pz || 1, t = Math.max(0, Math.min(1, (x * px + z * pz) / l2)); return Math.hypot(x - px * t, z - pz * t) < 1.5; }) || Math.abs(x) < 1.4 || Math.abs(z) < 1.4;
    const ok = (x, z, r) => { const e = Math.hypot(x / ix, z / iz); if (Math.abs(e - 1) * iz < 1.6 || Math.hypot(x / (RX + 4), z / (RZ + 4.2)) > .985 || Math.hypot(x, z) < 5.4 || spoke(x, z)) return false; if (r > .5 && Math.abs(x) < 8 && z > 3 && z < 26) return false; if (LOT.some(q => Math.abs(q[0] - x) < 3.2 + r && z > q[1] - 3 - r && z < q[1] + (r > .5 ? 12 : 3 + r))) return false; if (Object.values(B.PLACES).some(p => Math.hypot(p.x - x, (p.z - z) * 1.15) < p.r + .7 + r || (r > .5 && Math.abs(p.x - x) < 4.6 && z > p.z && z < p.z + p.r + 9.5))) return false; return !spots.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + r); };
    for (let i = 0, c = 0; i < 9000 && c < 70; i++) { const x = (rn() * 2 - 1) * (RX + 5), z = (rn() * 2 - 1) * (RZ + 5); if (!ok(x, z, .8)) continue; spots.push([x, z, .8]); treesAt.push([x, z]); B.tree(g, x, z, .95 + rn() * .55, [0, 0, 1, 2, 3, 0, 1][c % 7]); c++; }
    for (let i = 0, c = 0; i < 2600 && c < 150; i++) { const x = (rn() * 2 - 1) * (RX + 5), z = (rn() * 2 - 1) * (RZ + 5); if (!ok(x, z, .1)) continue; const q = B.FC[Math.floor(rn() * 5)]; for (let k = 0; k < 3; k++) B.bloom(g, x + Math.cos(k * 2.1) * .28, z + Math.sin(k * 2.1) * .28, q, 1.25); c++; }
    for (let i = 0; i < 10; i++) { let a = i / 10 * 2 * PI + .3; /* 건물 문 앞은 비켜서 세움 */ if (Object.values(B.PLACES).some(p => Math.abs(Math.cos(a) * (ix - 1.4) - p.x) < 2.6 && Math.sin(a) * (iz - 1.4) > p.z && Math.sin(a) * (iz - 1.4) < p.z + p.r + 3.5)) a += .24; const q = grp(g, Math.cos(a) * (ix - 1.4), 0, Math.sin(a) * (iz - 1.4)); at(q, B.cyl(), '#4b6b60', 0, 1.0, 0, [.07, 2, .07]); at(q, B.sph(), '#fff3c0', 0, 2.1, 0, .24); at(q, B.cyl(), '#4b6b60', 0, 2.33, 0, [.2, .07, .2]); }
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
    dest = new T.Mesh(new T.RingGeometry(.34, .5, 28).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85, depthWrite: false })); dest.visible = false; isle.add(dest);
    new ResizeObserver(size).observe(host); size(); drag();
    document.addEventListener('visibilitychange', () => document.hidden ? stop() : start()); calm.addEventListener('change', () => { stop(); start(); });
  }
  function size() { const h = cv.parentNode; if (!h.clientWidth) return; R.setSize(h.clientWidth, h.clientHeight, false); cam.aspect = h.clientWidth / h.clientHeight; place(1); draw(0); }

  /* ── 손가락과 마우스 ── */
  function drag() {
    const P = new Map(); let moved = 0, pinch = 0, hold = 0; const span = () => { const a = [...P.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P.size === 1) { moved = 0; if (mode === 'edit') window.Room.down(ray(e)); if (mode === 'walk' || mode === 'room') hold = setTimeout(() => { steer = ground2(e); wake(); }, 260); } if (P.size === 2) pinch = span(); });
    cv.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (P.size === 2) { const s = span(); if (pinch) zoom(pinch / s); pinch = s; return; }
      if (mode === 'edit') { if (moved > 8) window.Room.move(ray(e)); } else if (mode === 'walk' || mode === 'room') { if (moved > 12 || steer) { clearTimeout(hold); steer = ground2(e); } } else if (mode === 'dress') spin += dx * .011; else if (mode === 'town') { const k = C.td * .536 / cv.clientHeight; pan(-dx * k, -dy * k / Math.sin(C.h)); } wake();
    });
    const up = e => { clearTimeout(hold); if (mode === 'edit' && window.Room.hold() && moved > 8 && !window.Room.up()) pickCb({ clash: 1 }); if (P.delete(e.pointerId) && !P.size && moved < 12 && !steer && e.type === 'pointerup') tap(e); steer = null; pinch = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { if (mode !== 'town') return; e.preventDefault(); zoom(Math.exp(e.deltaY * .0011)); }, { passive: false });
  }
  function pan(x, z) { C.tx = Math.max(-RX, Math.min(RX, C.tx + x)); C.tz = Math.max(-RZ, Math.min(RZ + 6, C.tz + z)); C.x = C.tx; C.z = C.tz; wake(); }
  function zoom(k) { if (mode !== 'town') return; C.td = Math.max(15, Math.min(160 * RX / 31, C.td * k)); wake(); }
  /* 집 안: 화면의 한 점에서 뻗는 선 */
  const ray = e => { const r = cv.getBoundingClientRect(), v = new T.Vector3((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2, .5).unproject(cam).sub(cam.position); return { o: cam.position, d: v }; }, inn = () => mode === 'room' || mode === 'edit';
  /* 화면의 한 점이 가리키는 땅 위치 */
  function ground2(e, y = .1) { const r = cv.getBoundingClientRect(), v = new T.Vector3((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2, .5).unproject(cam).sub(cam.position), t = -(cam.position.y - y) / v.y; return t < 0 || t > 400 ? null : [cam.position.x + v.x * t, cam.position.z + v.z * t]; }
  function tap(e) {
    if (mode === 'edit') { window.Room.tap(ray(e)); return wake(); } if (mode === 'room') { if (window.Room.go(ray(e), calm.matches) === 'me') play(); return wake(); }
    if (mode === 'dress') return play(); if (mode === 'pet') { window.Pet.play('l'); return wake(); } if (['title', 'house', 'visit', 'look'].includes(mode)) return; const G = ground2(e, .8); if (!G) return; const [x, z] = G;
    if (mode === 'walk') { const f = ground2(e); if (me && f && Math.hypot(f[0] - me.x, f[1] + .5 - me.z) < 1.1) return play(); const n = f && npcs.find(p => Math.abs(p.g.position.x - f[0]) < .95 * (p.big || 1) && f[1] < p.g.position.z + .7 && f[1] > p.g.position.z - 2.6 * (p.big || 1)); if (n && me) { const c = n.g.position; if (Math.hypot(c.x - me.x, c.z - me.z) < 3) return pickCb({ npc: n.npc }); walkTo(c.x + 1.4, c.z + .5); if (calm.matches) return pickCb({ npc: n.npc }); meet = n.npc; return; } }
    let best = null, bd = 1;
    for (const [id, p] of Object.entries(B.PLACES)) { const q = Math.hypot(x - p.x, z + 1 - p.z) / (p.r + .6); if (q < bd) { bd = q; best = { place: id }; } }
    D.students.forEach((s, i) => { const L = LOT[i], q = Math.max(Math.abs(x - L[0]) / 3.2, Math.abs(z + .8 - L[1]) / 3.6); if (q < bd) { bd = q; best = { no: s.no }; } }); if (mode === 'walk') { const f = ground2(e); if (!f || !me) return; const solid = !map.free(f[0], f[1]); walkTo(...(best && solid ? anchor(best) : f)); return; }
    if (best && best.no && D.me && best.no === D.me) play(); if (best && pickCb) pickCb(best);
  }

  /* ── 마을 내용 맞추기: 바뀐 집·시설만 다시 지음 ── */
  function set(d) {
    D = d; const kl = String(Math.max(24, d.students.length)); if (kl !== keyLand) { ground(d.students.length); keyLand = kl; houses.forEach(clearHouse); houses.clear(); places.forEach(p => { isle.remove(p.g); B.free(p.g); isle.remove(p.s); drop(p.s); }); places.clear(); const s = RX + 14; sun.position.set(-s * .55, s * 1.25, s * .75); sun.target.position.set(0, 0, 0); Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: s * 3.4 }); sun.shadow.camera.updateProjectionMatrix(); }
    let dirty = false; const seen = new Set();
    d.students.forEach((s, i) => { const k = JSON.stringify([s.house, s.name, i, !!s.bday]), old = houses.get(s.no); seen.add(s.no); if (old && old.k === k) return; if (old) clearHouse(old); const L = LOT[i], g = B.house(s.house); g.position.set(L[0], 0, L[1]); isle.add(g); if (s.bday) { const q = B.party(); q.position.set(-1.7, 0, 3.5); g.add(q); g.userData.ticks.push(...q.userData.ticks); } const t = sign((s.bday ? '생일 축하해! ' : '') + (s.name || (d.tags && d.tags[s.no]) || '빈자리'), s.bday ? 4.4 : 3.1, s.bday ? '#ff5d7a' : undefined, s.bday ? '#ffffff' : undefined); t.position.set(L[0], B.TOPY[s.house.S] + (s.house.T ? 2.3 : 1.0), L[1] - .4); isle.add(t); houses.set(s.no, { g, t, k, i, top: B.TOPY[s.house.S] + (s.house.T ? 1 : 0) }); dirty = true; });
    houses.forEach((v, no) => { if (!seen.has(no)) { clearHouse(v); houses.delete(no); dirty = true; } });
    for (const id in B.PLACES) { const p = B.PLACES[id], on = B.BASE.includes(id) || d.built.includes(id), tg = !on && d.target === id, k = on + '|' + tg, old = places.get(id); if (old && old.k === k) continue; if (old) { isle.remove(old.g); B.free(old.g); isle.remove(old.s); drop(old.s); } const g = on ? B.place(id) : B.plot(p.r); g.position.set(p.x, 0, p.z); isle.add(g); const s = sign(on ? p.n : tg ? '다음은 ' + p.n : p.n + ' 터', on ? 5 : tg ? 5.4 : 4.2, on ? '#2f8f63' : tg ? '#ffc83d' : '#fff6dccc', on ? '#ffffff' : tg ? '#5a3d00' : '#7a6a48'); s.position.set(p.x, on ? p.top : 2.1, p.z); isle.add(s); places.set(id, { g, s, k }); dirty = true; }
    if (dirty || !map) map = window.Walk.make({ rx: RX, rz: RZ, lots: LOT.slice(0, d.students.length), fences: d.students.map(s => s.house.F), places: B.PLACES, built: d.built, trees: treesAt });
    if (d.me && seat !== d.me) { seat = d.me; const a = anchor({ no: d.me }); me = { x: a[0], z: a[1], ry: 0, way: [], lap: 0, act: '' }; stray = false; nearKey = ''; } if (!d.me) { seat = null; me = null; }
    if (me && !map.free(me.x, me.z)) { const q = map.snap(me.x, me.z); if (q) { me.x = q[0]; me.z = q[1]; me.way = []; } }
    folk(); buddy(); guides(); if (dirty) shot = 2;
  }
  const NM = { vault: ['학급금고', 5.9], shop: ['매점', 5.6], gift: ['선물 가게', 5.6], bank: ['은행', 6.3], fountain: ['분수 광장', 4.4], playground: ['놀이터', 4.9], track: ['운동장', 5.9], arcade: ['게임장', 7.6], quiz: ['퀴즈 무대', 6.2], pond: ['연못 공원', 3.3], camp: ['캠핑장', 4.0], library: ['도서관', 5.9], wheel: ['대관람차', 10.1] }; for (const k in NM) { B.PLACES[k].n = NM[k][0]; B.PLACES[k].top = NM[k][1]; }
  function clearHouse(h) { isle.remove(h.g); B.free(h.g); isle.remove(h.t); drop(h.t); }
  let folkKey = '';
  function folk() {
    const k = JSON.stringify([D.students.map(s => [s.no, s.avatar, !!(s.name || s.here)]), D.built, D.me, D.title]); if (k === folkKey) return; folkKey = k;
    people.forEach(p => { isle.remove(p.g); if (p.g3) CH.free(p.g3); if (!p.flat) CH.free(p.g); }); people = []; hero = null;
    const S = D.students, spare = []; S.forEach((s, i) => { if (D.title ? i < 6 : !(s.name || s.here)) return; if (s.no === D.me) { add3({ ...s.avatar, p: 0 }, me.x, me.z, 1.05); hero = people[people.length - 1]; hero.g.rotation.y = me.ry; } else spare.push([s, LOT[i]]); });
    if (D.title) { [[-2.9, 5.6], [-1.75, 6.6], [-.55, 5.9], [.75, 6.8], [1.9, 5.8], [3.0, 6.7]].forEach(([x, z], i) => add3(S[i].avatar, x, z, 1.05)); }
    /* 운동장 네 명, 시설마다 몇 명, 나머지는 자기 집 앞 (번호 순서로 정해서 내가 누구든 같은 모습) */
    const run = D.built.includes('track') ? spare.splice(0, 4) : [], hang = D.built.filter(b => b !== 'track'); run.forEach(([s], i) => add2(s.avatar, 0, 0, { run: i, no: s.no }));
    spare.forEach(([s, L], i) => { const b = hang.length && i % 3 === 0 ? hang[(i / 3) % hang.length] : null, p = b && B.PLACES[b]; b ? add2(s.avatar, p.x + ((i * 1.7) % 3 - 1.4), p.z + window.Walk.FRONT[b] + .3, { no: s.no }) : add2(s.avatar, L[0] + 1.35, L[1] + 3.35, { no: s.no, walk: 1 }); });
  }
  function add3(look, x, z, s, walk) { const g = CHX.make(look); g.traverse(o => { if (o.isMesh) o.castShadow = false; }); g.position.set(x, .06, z); g.scale.setScalar(s); blob(g, .62).position.y = .03; isle.add(g); people.push({ g, walk, home: [x, z], to: null, wait: 1 + Math.random() * 4 }); }
  const texs = {}; function add2(look, x, z, o = {}) { const src = CHX.pic(look, 'full'), t = texs[src] || (texs[src] = new T.TextureLoader().load(src, wake)); t.colorSpace = T.SRGBColorSpace; const g = new T.Group(), s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, alphaTest: .35 })); const K = o.big || 1; s.scale.setScalar(2.32 * K); s.position.y = .92 * K; g.add(s); blob(g, .55 * K); g.position.set(x, .06, z); isle.add(g); const p = { g, s, look, flat: 1, ph: Math.random() * 9, home: [x, z], to: null, wait: 1 + Math.random() * 4, ...o }; if (!o.npc) people.push(p); return p; }
  /* 내 펫: 따로 떨어져서 나를 따라다님 */
  function buddy() { const s = D.me && D.students.find(q => q.no === D.me), a = s && s.avatar, k = a && a.p && !(a.q < 0) && window.Pet ? a.p + ':' + (a.q === undefined ? 2 : a.q) : ''; if (k === palKey) return; palKey = k; if (pal) { pal.free(); pal = null; } if (k) { pal = window.Pet.make(a.p, a.q === undefined ? 2 : a.q, 1.3); pal.g.traverse(o => { if (o.isMesh) o.castShadow = false; }); pal.x = pal.tx = me.x - .9; pal.z = pal.tz = me.z + .4; isle.add(pal.g); } }
  /* 안내 주민: 시설 앞 한쪽에 서 있고 파란 이름표를 닮 */
  let npcKey = '';
  function guides() {
    const L = D.npcs || [], k = JSON.stringify([L, D.built]); if (k === npcKey) return; npcKey = k; npcs.forEach(p => { isle.remove(p.g); if (p.g3) CH.free(p.g3); isle.remove(p.tag); drop(p.tag); }); npcs = [];
    L.forEach(o => { const a = anchor({ place: o.place }), q = map.snap(B.PLACES[o.place].x + o.dx, a[1] - .1) || a; npcs.push(add2(o.look, q[0], q[1], { npc: o.id, big: o.big, walk: o.walk })); const p = npcs[npcs.length - 1], t = p.tag = sign(o.label, 3.5, o.big ? '#c93a5a' : '#2f62c9', '#ffffff'); t.position.set(q[0], o.big ? 4.3 : 2.75, q[1]); isle.add(t); }); if (chat) chat = npcs.find(p => p.npc === chat.npc) || null;
  }
  /* 말 걸기: 멀리 있으면 주민 옆으로 가서 마주 봄 */
  function talk(id) {
    chat = npcs.find(p => p.npc === id) || null; if (!chat || !me) return; const c = chat.g.position; me.way = []; me.lap = 0; steer = null;
    const B2 = chat.big || 1, side = me.x < c.x ? -1 : 1; if (Math.hypot(me.x - c.x, me.z - c.z) > 3.4 || Math.abs(me.x - c.x) < .9 * B2 && me.z > c.z - 1) { const q = map.snap(c.x + (B2 > 1 ? side * 2.1 : 1.5), c.z + .4); me.x = q[0]; me.z = q[1]; if (hero) { hero.g.position.x = me.x; hero.g.position.z = me.z; } }
    stray = true; me.act = 'talk'; me.ry = Math.atan2(c.x - me.x, c.z - me.z) * .6; near3(); follow(); clearView(); if (chat.g3) { chat.g3.userData.act('cheer', 1.1); chat.g3.userData.mood('joy', 1.6); } wake();
  }
  function near3() {
    const c = mode === 'walk' && me ? me : C, far = C.d > 48, list = people.concat(npcs).filter(p => p.flat && (p.run === undefined || p.vis)).map(p => [p, Math.hypot(p.g.position.x - c.x, p.g.position.z - c.z)]).sort((a, b) => a[1] - b[1]); let made = 0;
    list.forEach(([p, d], i) => { const want = p === chat || !far && i < 5 && d < (p.on3 ? 15 : 12); if (want && !p.g3) { if (made++ && p !== chat) return; p.g3 = CHX.make(p.look); p.g3.traverse(o => { if (o.isMesh) o.castShadow = false; }); p.g3.scale.setScalar(.98 * (p.big || 1)); p.g.add(p.g3); } if (!want && p.g3 && (far || d > 22)) { p.g.remove(p.g3); CH.free(p.g3); p.g3 = null; } p.on3 = want && !!p.g3; if (p.g3) p.g3.visible = p.on3; p.s.visible = !p.on3; });
  }

  /* ── 걷기 ── */
  function anchor(q) { if (q.place) { const p = B.PLACES[q.place], on = B.BASE.includes(q.place) || D.built.includes(q.place); return [p.x - (on && q.place === 'track' ? 1.8 : 0), p.z + (on ? window.Walk.FRONT[q.place] : p.r * .7 + .7)]; } const L = LOT[D.students.findIndex(s => s.no === q.no)]; return q.no === D.me ? [L[0] + 1.35, L[1] + 3.5] : [L[0], L[1] + 3.6]; }
  function put(q) { chat = null; meet = ''; const a = map.snap(...anchor(q)); Object.assign(me, { x: a[0], z: a[1], ry: 0, way: [], lap: 0 }); stray = !(q.no && q.no === D.me); nearKey = ''; if (hero) hero.g.userData.act('idle'); }
  function walkTo(x, z) { if (!me) return; meet = ''; me.lap = 0; me.act = ''; if (calm.matches) { const q = map.snap(x, z); if (q) { me.x = q[0]; me.z = q[1]; stray = true; } wake(); setTimeout(wake, 60); return; } me.way = map.path(me.x, me.z, x, z); if (me.way.length) { const e = me.way[me.way.length - 1]; dest.position.set(e[0], .13, e[1]); dest.visible = true; } wake(); }
  const lapAt = u => { const L = 4.4, r = 4.05, per = 4 * L + 2 * PI * r; u = ((u + L) % per + per) % per; if (u < 2 * L) return [-L + u, r]; u -= 2 * L; if (u < PI * r) { const a = PI / 2 - u / r; return [L + Math.cos(a) * r, Math.sin(a) * r]; } u -= PI * r; if (u < 2 * L) return [L - u, -r]; const a = -PI / 2 - (u - 2 * L) / r; return [-L + Math.cos(a) * r, Math.sin(a) * r]; }, LAP = 4 * 4.4 + 2 * PI * 4.05;
  function lap() { if (!me || calm.matches) return false; const q = B.PLACES.track; me.way = map.path(me.x, me.z, q.x, q.z + 4.05); me.lap = -1; stray = true; wake(); return true; }
  /* 방향키와 화면 조이스틱을 합친 방향 */
  const dirs = () => { const x = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), z = (keys.d ? 1 : 0) - (keys.u ? 1 : 0); return x || z ? [x, z] : [stk.x, stk.z]; };
  function moveMe(dt) {
    if (!me || !hero) return; const u = hero.g.userData; let vx = 0, vz = 0; const sp = (fast || keys.run ? 8.4 : 4.6) * (hop.h > 0 ? 1.2 : 1);
    if (me.lap > 0) { me.lap += dt * 7.2; const q = B.PLACES.track, a = lapAt(me.lap), b = lapAt(me.lap + .3); me.x = q.x + a[0]; me.z = q.z + a[1]; me.ry = Math.atan2(b[0] - a[0], b[1] - a[1]); if (me.lap >= LAP) { me.lap = 0; u.act('cheer', 1.8); u.mood('joy', 1.8); } }
    else {
      const [kx, kz] = dirs();
      if (kx || kz) { vx = kx; vz = kz; me.way = []; me.lap = 0; } else if (steer) { vx = steer[0] - me.x; vz = steer[1] - me.z; me.way = []; me.lap = 0; if (Math.hypot(vx, vz) < .5) vx = vz = 0; }
      else if (me.way.length) { const w = me.way[0]; vx = w[0] - me.x; vz = w[1] - me.z; const l = Math.hypot(vx, vz); if (l < sp * dt + .02) { me.x = w[0]; me.z = w[1]; me.way.shift(); if (me.way.length) { vx = me.way[0][0] - me.x; vz = me.way[0][1] - me.z; } else { vx = vz = 0; if (me.lap === -1) me.lap = .001; if (meet) { const id = meet; meet = ''; setTimeout(() => pickCb({ npc: id }), 0); } } } }
      /* 걷다가 뛰면 손을 떼어도 가던 쪽으로 날아감 */
      if (hop.h > 0 && hop.go && !vx && !vz) { vx = Math.sin(me.ry); vz = Math.cos(me.ry); }
      const l = Math.hypot(vx, vz); if (l > .001) { if (!hop.h) hop.t = performance.now(); const k = kx || kz ? Math.min(1, Math.max(.45, l)) : 1, a = vx / l * sp * k * dt, b = vz / l * sp * k * dt; stray = true; me.act = ''; if (kx || kz || steer) meet = ''; if (chat && Math.hypot(me.x - chat.g.position.x, me.z - chat.g.position.z) > 3.4) { chat = null; pickCb({ bye: 1 }); } if (me.way.length || map.free(me.x + a, me.z + b)) { me.x += a; me.z += b; } else if (map.free(me.x + a, me.z)) me.x += a; else if (map.free(me.x, me.z + b)) me.z += b; me.ry = Math.atan2(vx, vz); }
    }
    const go = moving = me.lap > 0 || Math.hypot(vx, vz) > .001; if (go && u.now() !== 'walk') u.act('walk'); if (!go && u.now() === 'walk') u.act('idle'); if (!me.way.length) dest.visible = false; else dest.scale.setScalar(1 + Math.sin(clock * 7) * .12);
    const Z = B.PLACES.quiz, y = D.built.includes('quiz') && Math.hypot((me.x - Z.x) / 3.1, (me.z - Z.z) / 2.7) < 1 ? .5 : me.lap > 0 ? .16 : .08; hero.g.position.x = me.x; hero.g.position.z = me.z; hop.y += (y - hop.y) * Math.min(1, dt * 12); if (hop.v || hop.h) { hop.v -= 21 * dt; hop.h += hop.v * dt; if (hop.h <= 0) hop.h = hop.v = 0; } hero.g.position.y = hop.y + hop.h; let d = (go || me.act ? me.ry : 0) - hero.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); hero.g.rotation.y += d * Math.min(1, dt * 11);
  }
  /* 뛰어오르기: 땅에 닿아 있을 때만 */
  function jump() { if (mode === 'room' && !calm.matches) return window.Room.jump(); if (!me || !hero || mode !== 'walk' || calm.matches || hop.h || hop.v) return; if (me.act && me.act !== 'talk') { me.act = ''; hero.g.userData.act('idle'); } hop.v = 7.4; hop.go = performance.now() - hop.t < 1500; hero.g.userData.mood('joy', .7); wake(); }
  /* 가까이 있는 집이나 시설 */
  function around() { let best = null, bd = 2.3; if (me && !(me.lap > 0)) { D.students.forEach(s => { const a = anchor(s.no === D.me ? { no: s.no } : { no: s.no }), d = Math.hypot(a[0] - me.x, a[1] - me.z); if (d < bd) { bd = d; best = { no: s.no }; } }); for (const k in B.PLACES) { const a = anchor({ place: k }), d = Math.hypot(a[0] - me.x, a[1] - me.z) - (k === 'track' ? 1.2 : .4); if (d < bd) { bd = d; best = { place: k }; } } } const key = best ? best.place || 'n' + best.no : '-'; if (key !== nearKey) { nearKey = key; if (nearCb) nearCb(best); } }
  /* 캐릭터 앞을 가리는 집과 건물은 잠깐 치움 */
  function clearView() {
    const on = ['walk', 'house', 'visit', 'look'].includes(mode), x0 = C.tx, z0 = C.tz, tan = Math.tan(C.th), hide = (x, z, r, top) => { if (!on) return false; const dz = z - z0; if (dz < 1.6) return false; const k = 1 - dz / (C.td * Math.cos(C.th)); return k < -.2 ? false : top > C.ty + (dz - r * .4) * tan - 1.4 && Math.abs(x - x0) < r + 1 + 9 * Math.max(0, k); };
    places.forEach((p, k) => { const q = B.PLACES[k]; p.g.visible = p.s.userData.on = !hide(q.x, q.z - (k === 'track' ? 5.5 : 0), q.r, B.BASE.includes(k) || D.built.includes(k) ? q.top : .5); }); houses.forEach(q => { const L = LOT[q.i]; q.g.visible = q.t.userData.on = !hide(L[0], L[1], 2.8, q.top); }); people.concat(npcs).forEach(p => { if (p !== hero && mode !== 'title') p.g.visible = (!on || p.g.position.z < z0 + C.td * .62) && !(chat && p !== chat && Math.hypot(p.g.position.x - chat.g.position.x, p.g.position.z - chat.g.position.z) < 6 && p.g.position.z > chat.g.position.z - 1.5 || chat && p !== chat && Math.abs(p.g.position.x - x0) < 4.5 && p.g.position.z > z0 + 1); });
  }


  /* ── 카메라 ── */
  function follow() { const wide = cam.aspect > .9; C.tx = me.x; C.tz = me.z - (stray ? 0 : 1.6); C.td = stray ? wide ? 23 : 31 : wide ? 19 : 27; C.th = stray ? .5 : .2; C.ty = stray ? .9 : 1.8; if (chat) { C.tx = (me.x + chat.g.position.x) / 2; C.tz = (me.z + chat.g.position.z) / 2; C.td = wide ? 15.5 : 23; C.th = .32; C.ty = wide ? -.35 : .1; if (chat.big) { C.td *= 1.25; C.ty = wide ? .2 : .6; } } }
  /* 놀러 가면 친구가 어디에 있든 문 앞으로 나와 맞아 줌 */
  function door(no) {
    people.forEach(p => { if (p.vis) { p.g.position.set(...p.vis); p.vis = null; p.to = null; } }); const p = no && people.find(q => q.no === no), L = p && LOT[D.students.findIndex(q => q.no === no)]; if (!p) return;
    p.vis = p.g.position.toArray(); p.g.position.set(L[0] + 1.5, .06, L[1] + 3.5); p.s.scale.x = 2.32; if (me) { me.x = L[0] - .3; me.z = L[1] + 3.7; me.way = []; me.ry = 0; me.act = ''; if (hero) { hero.g.position.set(me.x, .08, me.z); hero.g.rotation.y = .5; hero.g.userData.act('cheer', 1.2); } }
  }
  /* 창이 화면을 많이 가리면 그만큼 멀리서 봄 */
  const tight = () => Math.max(1, .8 / Math.max(.25, 1 - pad.tb / (cv.clientHeight || 1)));
  function view(m, id) {
    const was = mode; mode = m; if (m !== 'walk') { chat = null; meet = ''; } if (D && D.students && !inn() && m !== 'dress') door(m === 'visit' ? id : 0); mark.visible = false; const wide = cam.aspect > .9; if (m !== 'town' || !id) spin = m === 'dress' ? spin : 0;
    if (inn()) { const z = window.Room.size, jump = was !== 'room' && was !== 'edit'; scene = window.Room.scene; fitRoom(); if (jump) Object.assign(C, { x: 0, z: C.tz, d: C.td * 1.12, h: C.th, y: C.ty }); }
    else if (m === 'pet') { scene = window.Pet.scene; C.tx = 0; C.tz = .2; C.td = Math.max(8.6 * tight(), 7.2 / (.536 * cam.aspect * Math.max(.4, 1 - pad.tr / (cv.clientWidth || 1))) * .62); C.pd = C.td; C.th = .32; C.ty = .55; if (was !== 'pet') Object.assign(C, { x: 0, z: .2, d: C.td * 1.1, h: C.th, y: C.ty }); }
    else if (m === 'dress') { scene = studio; C.x = C.tx = C.z = C.tz = 0; C.td = C.d = 8.6 * tight(); C.th = C.h = .12; C.ty = C.y = 1.2; }
    else {
      scene = isle; const jump = !was || was === 'dress' || was === 'title' || was === 'room' || was === 'edit' || was === 'pet';
      if (m === 'title') { C.tx = 0; C.tz = 4.2; C.td = wide ? 25 : 34; C.th = .22; C.ty = 3.1; }
      if (m === 'walk') follow();
      if (m === 'visit') { const L = LOT[D.students.findIndex(s => s.no === id)]; C.tx = L[0]; C.tz = L[1] + .8; C.td = wide ? 18 : 25; C.th = .26; C.ty = wide ? .2 : .8; }
      if (m === 'look') { const p = B.PLACES[id]; C.tx = p.x; C.tz = p.z + .6; C.td = ((wide ? 20 : 25) + p.r) * (tight() + 1) / 2; C.th = .26; C.ty = p.top * .42; }
      if (m === 'house') { const L = LOT[Math.max(0, D.students.findIndex(s => s.no === D.me))]; C.tx = L[0]; C.tz = L[1]; C.td = wide ? 20 : 27; C.th = .4; C.ty = 1.7; }
      if (m === 'town') { C.th = .72; C.ty = 0; if (id === undefined) { C.tx = 0; C.tz = 3; { const f = Math.max(.4, 1 - pad.tr / (cv.clientWidth || 1)), v = Math.max(.4, 1 - pad.tb / (cv.clientHeight || 1)); C.td = Math.min(150 * RX / 31, Math.max((RX + 6) / (.268 * cam.aspect * f), (RZ + 9) * .68 / (.268 * v))); } } else if (typeof id === 'number') { const L = LOT[D.students.findIndex(s => s.no === id)]; if (L) { C.tx = L[0]; C.tz = L[1]; C.td = 26; C.th = .5; } } else { const p = B.PLACES[id]; C.tx = p.x; C.tz = p.z; C.td = 22 + p.r * 3.6; C.th = .5; C.ty = p.top * .55; mark.visible = true; mark.position.set(p.x, p.top + 2.2, p.z); mark.userData.y = p.top + 2; } }
      if (jump) { Object.assign(C, { x: C.tx, z: C.tz, d: C.td * (m === 'walk' ? 1.35 : 1), h: C.th, y: C.ty }); }
    } cv.parentNode.dataset.m = m; steer = null; keys = {}; shot = Math.max(shot, 1); if (scene === isle) { near3(); clearView(); } if (calm.matches) place(1); start(); wake();
  }
  function fitRoom() { const [, , W, dz] = window.Room.size, w = cv.clientWidth || 1, h = cv.clientHeight || 1, f = Math.max(.4, 1 - pad.tr / w), v = Math.max(.4, 1 - pad.tb / h); C.tx = 0; C.tz = .1; C.th = .72; C.ty = 1.35; C.td = Math.max((W + 1.5) / (.536 * cam.aspect * f), (dz * .72 + 4.3) / (.536 * v)) + dz * .32; }
  function place(k) {
    for (const [a, b] of [['x', 'tx'], ['z', 'tz'], ['d', 'td'], ['h', 'th'], ['y', 'ty']]) C[a] += (C[b] - C[a]) * k; pad.r += (pad.tr - pad.r) * k; pad.b += (pad.tb - pad.b) * k;
    cam.position.set(C.x, C.y + Math.sin(C.h) * C.d, C.z + Math.cos(C.h) * C.d); cam.lookAt(C.x, C.y, C.z); const w = cv.clientWidth || 1, h = cv.clientHeight || 1; pad.r || pad.b ? cam.setViewOffset(w, h, pad.r / 2, pad.b / 2, w, h) : cam.clearViewOffset(); cam.updateProjectionMatrix();
  }
  const inset = (r, b) => { pad.tr = r; pad.tb = b; wake(); };

  function step(dt) {
    clock += dt; bubbles(dt); if (inn()) { const [x, z] = dirs(); fitRoom(); place(1 - Math.exp(-dt * 5)); window.Room.step(dt, clock, { x, z, run: fast || keys.run, steer, edit: mode === 'edit' }); return; } if (mode === 'pet') { window.Pet.tick(dt, clock); if (C.pd) C.td = C.pd * window.Pet.near; place(1 - Math.exp(-dt * 5)); return; } if (mode === 'walk') { moveMe(dt); follow(); } if (pal) { if (me && mode !== 'visit') window.Pet.follow(pal, dt, clock, { x: me.x, z: me.z, ry: me.ry, on: moving && mode === 'walk', y: .07 }, map && map.free, petSad); else if (me) window.Pet.follow(pal, dt, clock, { x: me.x, z: me.z, ry: 0 }, null, petSad); } place(1 - Math.exp(-dt * 4.2)); if (mode !== 'dress' && (peek -= dt) < 0 && scene === isle) { peek = .22; near3(); clearView(); if (mode === 'walk') around(); }
    if (mode === 'dress') { if (model) { model.userData.tick(dt, clock); model.rotation.y = spin; } }
    else {
      people.concat(npcs).forEach(p => {
        if (p.flat) { if (p.run !== undefined && !p.vis) { const q = B.PLACES.track, L = 4.4, r = 2.75 + p.run * .46, per = 4 * L + 2 * PI * r; let u = (clock * 2.1 * (1 + p.run * .04) + p.run * 7) % per, x, z, dir; if (u < 2 * L) { x = -L + u; z = r; dir = 1; } else if ((u -= 2 * L) < PI * r) { const a = PI / 2 - u / r; x = L + Math.cos(a) * r; z = Math.sin(a) * r; dir = a > 0 ? 1 : -1; } else if ((u -= PI * r) < 2 * L) { x = L - u; z = -r; dir = -1; } else { const a = -PI / 2 - (u - 2 * L) / r; x = -L + Math.cos(a) * r; z = Math.sin(a) * r; dir = a > -PI ? -1 : 1; } p.g.position.set(q.x + x, .16, q.z + z); p.s.scale.x = 2.32 * dir; p.s.position.y = .92 + Math.abs(Math.sin(clock * 9 + p.ph)) * .16; } else p.s.position.y = .92 * (p.big || 1) + Math.max(0, Math.sin(clock * 1.7 + p.ph) - .75) * .9; if (!p.on3) return; }
        const body = p.g3 || p.g, u = body.userData; if (p === hero || mode === 'title' || C.d < 48) {
          if (p.flat && me && mode === 'walk') { const dx = me.x - p.g.position.x, dz = me.z - p.g.position.z, l = Math.hypot(dx, dz); if (l < 2.6 + (p.big ? .9 : 0)) { if (!p.hi) { p.hi = 1; p.to = null; u.act('cheer', 1.1); u.mood('joy', 1.4); } p.wait = 1.5; let a = Math.atan2(dx, dz) - body.rotation.y; body.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 6); } else if (l > 5) p.hi = 0; }
          if (p.walk && !p.vis && p !== chat) { if (!p.to) { if ((p.wait -= dt) < 0) { p.to = [p.home[0] + (Math.random() - .5) * 2.6, p.home[1] + Math.random() * .7]; u.act('walk'); } } else { const dx = p.to[0] - p.g.position.x, dz = p.to[1] - p.g.position.z, l = Math.hypot(dx, dz); if (l < .06) { p.to = null; p.wait = 2 + Math.random() * 5; u.act(Math.random() < .4 ? 'dance' : 'idle', 2); body.rotation.y = 0; } else { p.g.position.x += dx / l * dt * .7; p.g.position.z += dz / l * dt * .7; body.rotation.y = Math.atan2(dx, dz); if (p.tag) { p.tag.position.x = p.g.position.x; p.tag.position.z = p.g.position.z; } } } }
          else if (mode === 'title' && u.now() === 'idle' && Math.random() < dt * .14) u.act(['cheer', 'dance', 'spin'][Math.floor(Math.random() * 3)], 1.5); u.tick(p === hero && u.now() === 'walk' && (fast || keys.run) ? dt * 1.7 : dt, clock);
        }
      });
      const tick = g => (g.userData.ticks || []).forEach(o => o.userData.live(o, clock)); tick(land); const near = (x, z) => Math.hypot(x - C.x, z - C.z) < C.d * .8 + 6; places.forEach((p, id) => near(B.PLACES[id].x, B.PLACES[id].z) && tick(p.g)); houses.forEach(h => near(h.g.position.x, h.g.position.z) && tick(h.g));
      clouds.forEach((c, i) => { c.position.x += dt * (.5 + i * .13); if (c.position.x > 75) c.position.x = -75; }); if (sea) { const s = 1 + Math.sin(clock * .8) * .008; sea[0].scale.set(s, 1, s); const t = 1 + Math.sin(clock * .8 + 1.2) * .01; sea[1].scale.set(t, 1, t); } if (mark.visible) { mark.position.y = mark.userData.y + Math.sin(clock * 4) * .3; mark.rotation.y = clock * 2; }
      coins = coins.filter(c => { c.v -= 9 * dt; c.m.position.y += c.v * dt; c.m.position.x += c.x * dt; c.m.rotation.z += 9 * dt; if (c.m.position.y < .1) { isle.remove(c.m); return false; } return true; });
      tags();
    }
  }
  /* 이름표는 화면에서 비슷한 크기로 보이게 */
  function tags() { const f = s => { const d = s.position.distanceTo(cam.position), k = Math.max(mode === 'town' ? .24 : .46, Math.min(1.7, d / 78)), w = s.userData.w || (s.userData.w = s.scale.x); s.scale.set(w * k, w * k * .293, 1); s.visible = mode !== 'title' && d > 9 && s.userData.on !== false; }; houses.forEach((h, no) => { f(h.t); if (mode !== 'town' && !stray && no === D.me) h.t.visible = false; }); places.forEach(p => f(p.s)); npcs.forEach(p => { f(p.tag); if (p.tag.position.distanceTo(cam.position) > 36 || !p.g.visible) p.tag.visible = false; }); }
  function draw(dt) { if (!scene) return; if (dt) step(dt); if (mode === 'dress' || mode === 'pet' || (scene !== isle && inn() && window.Room.take())) R.shadowMap.needsUpdate = true;
    else if (shot > 0 && scene === isle) { /* 가려서 숨긴 건물의 그림자도 남도록 모두 보이게 두고 그림자를 뜸 */ shot--; const off = []; [...places.values(), ...houses.values()].forEach(q => { if (!q.g.visible) { off.push(q.g); q.g.visible = true; } }); R.shadowMap.needsUpdate = true; R.render(scene, cam); off.forEach(g => g.visible = false); }
    R.render(scene, cam); }
  let slow = 0, seen = 0, ratio = Math.min(devicePixelRatio || 1, 1.5);
  function loop(t) {
    raf = requestAnimationFrame(loop); const dt = (t - last) / 1000; if (dt < .022) return; last = t; draw(Math.min(dt, .06));
    if (++seen > 20) slow = slow * .95 + dt * .05; if (seen > 90) { seen = 20; if (slow > .045 && ratio > .6) { ratio = Math.max(.6, ratio * .78); R.setPixelRatio(ratio); size(); } }
  }
  function start() { if (raf || !cv || !scene || document.hidden || calm.matches || hidden) return; last = performance.now(); raf = requestAnimationFrame(loop); }
  function stop() { cancelAnimationFrame(raf); raf = 0; } let hidden = false; const show = on => { hidden = !on; cv.style.visibility = on ? '' : 'hidden'; on ? start() : stop(); };
  let wk = 0; function wake() { if (!raf && scene && !hidden && !wk) wk = requestAnimationFrame(() => { wk = 0; if (calm.matches) place(1); if (scene === isle) { if (calm.matches) { if (mode === 'walk') { follow(); place(1); around(); } near3(); clearView(); } tags(); } draw(calm.matches ? .016 : 0); }); }

  /* ── 방향키 ── */
  const KEY = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', KeyW: 'u', KeyS: 'd', KeyA: 'l', KeyD: 'r', ShiftLeft: 'run', ShiftRight: 'run', Space: 'jump' };
  addEventListener('keydown', e => { const k = KEY[e.code], f = document.activeElement; if (!k || !['walk', 'room', 'edit'].includes(mode) || hidden || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || (f && /INPUT|SELECT|TEXTAREA/.test(f.tagName))) return; if (mode === 'edit') { const q = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }[k]; if (q && window.Room.sel !== null) { e.preventDefault(); window.Room.nudge(...q); wake(); } return; } if (k === 'jump') { if (tabbed && f && f.matches('button,a')) return; e.preventDefault(); if (f && f.matches('button')) f.blur(); if (!e.repeat) jump(); return; } if (k === 'run') { keys.run = 1; return; } e.preventDefault(); if (calm.matches && mode === 'walk') { const q = { u: [0, -1.5], d: [0, 1.5], l: [-1.5, 0], r: [1.5, 0] }[k]; if (me && map.free(me.x + q[0], me.z + q[1])) walkTo(me.x + q[0], me.z + q[1]); return; } keys[k] = 1; if (calm.matches) wake(); });
  /* 탭 키로 단추를 고르는 중일 때만 스페이스를 단추에 넘김 */
  addEventListener('keydown', e => { if (e.key === 'Tab') tabbed = true; else if (KEY[e.code] && KEY[e.code] !== 'jump') tabbed = false; }, true); addEventListener('pointerdown', () => { tabbed = false; }, true);
  addEventListener('keyup', e => { delete keys[KEY[e.code]]; }); addEventListener('blur', () => { keys = {}; stk = { x: 0, z: 0 }; steer = null; });

  /* ── 밖에서 쓰는 것 ── */
  function pose(a) { if (mode === 'room') { window.Room.pose(a); return wake(); } if (!me || !hero) return; me.way = []; me.lap = 0; me.act = a; me.ry = 0; hero.g.userData.act(a, a === 'sit' ? 0 : 2); hero.g.userData.mood('joy', 2); wake(); }
  function greet(no) { const p = people.find(q => q.no === no); if (p && p.g3) { p.g3.userData.act('cheer', 1.6); p.g3.userData.mood('joy', 1.8); return true; } return false; }

  function dress(look, size = 1.45) { const k = JSON.stringify([look, size]); if (k === heroKey) return; heroKey = k; if (model) { studio.remove(model); CH.free(model); } model = CHX.make(look); model.scale.setScalar(size); studio.add(model); model.userData.act('cheer', .7); wake(); }
  function preview(h) { const s = D.students.find(q => q.no === D.me); if (s) { set({ ...D, students: D.students.map(q => q === s ? { ...q, house: { ...h } } : q) }); wake(); } }
  const who = () => mode === 'dress' ? model : hero && hero.g;
  function play() { if (mode === 'room') return calm.matches ? 0 : window.Room.act(['cheer', 'dance', 'spin'][Math.floor(Math.random() * 3)], 1.5); const g = who(); if (g && !calm.matches) { g.userData.mood('joy', 1.5); g.userData.act(['cheer', 'dance', 'spin'][Math.floor(Math.random() * 3)], 1.5); } }
  function rain(n = 14) { if (!hero || calm.matches || scene !== isle) return; play(); const m = B.M('#ffb51f', { metalness: .3, roughness: .35 }); for (let i = 0; i < n; i++) { const o = at(isle, B.cyl(), m, hero.g.position.x + (Math.random() - .5) * 1.4, 1.6 + Math.random(), hero.g.position.z + .3, [.16, .05, .16], [PI / 2, 0, 0]); coins.push({ m: o, v: 3 + Math.random() * 2, x: (Math.random() - .5) * 2 }); } }
  const ICON = {
    print: g => { at(g, B.box(), '#33418f', 0, .75, 0, [2.5, 1, 1.5]); at(g, B.box(), '#25306f', 0, 1.3, -.1, [2.1, .2, 1.1]); at(g, B.box(), '#ffffff', 0, 1.9, -.35, [1.6, 1.3, .08], [-.25, 0, 0]); at(g, B.box(), '#ffffff', 0, .5, 1.15, [1.7, .07, 1.1], [.16, 0, 0]); [-.25, 0, .25].forEach((z, i) => at(g, B.box(), ['#e5434f', '#3f8fe0', '#2fa866'][i], 0, .58 - z * .17, 1.15 + z, [1.2, .05, .11], [.16, 0, 0])); at(g, B.sph(), '#3fd07f', .95, .95, .76, .1); },
    gear: g => { const q = grp(g, 0, 1.1, 0); q.rotation.set(.1, .35, 0); for (let i = 0; i < 8; i++) at(q, B.box(), '#8b95ad', Math.cos(i * .785) * 1.05, Math.sin(i * .785) * 1.05, 0, [.5, .44, .5], [0, 0, i * .785]); at(q, B.cyl(), '#aeb8cc', 0, 0, 0, [.98, .5, .98], [PI / 2, 0, 0]); at(q, B.cyl(), '#ffc629', 0, 0, .05, [.5, .55, .5], [PI / 2, 0, 0]); },
    bag: g => { at(g, B.sph(), '#e5434f', 0, .78, 0, [1.02, .86, .8]); at(g, B.cyl(), '#e5434f', 0, 1.55, 0, [.4, .34, .34]); at(g, B.cone(), '#ff6b75', 0, 1.88, 0, [.62, .5, .5], [Math.PI, 0, 0]); at(g, B.tor(.2), '#ffc629', 0, 1.55, 0, [.42, .36, .5], [Math.PI / 2, 0, 0]); at(g, B.cyl(), '#ffc629', 0, .78, .74, [.4, .12, .4], [Math.PI / 2, 0, 0]); [-1, 1].forEach(s => { at(g, B.cyl(), '#ffc629', s * .55, 1.1, .42, [.045, .8, .045], [0, 0, s * .5]); at(g, B.sph(), '#2fa866', s * .74, .74, .5, .12); }); g.rotation.y = -.2; },
    me: g => { at(g, B.box(), '#fffdf4', 0, 1.1, 0, [2.3, 2.1, .16]); at(g, B.box(), '#8a5a3a', 0, .0, 0, [2.4, .16, .3]); [['#4fa3f7', .6], ['#ffc83d', 1.05], ['#ff7a6b', .8], ['#3fae6a', 1.4]].forEach(([c, h], i) => at(g, B.box(), c, -.72 + i * .48, .28 + h / 2, .14, [.34, h, .16])); g.rotation.y = -.35; },
    tasks: g => { at(g, B.box(), '#c5834e', 0, 1, 0, [1.7, 2.1, .16]); at(g, B.box(), '#fffdf4', 0, .95, .1, [1.4, 1.7, .06]); at(g, B.box(), '#8fa3b5', 0, 2.02, .12, [.7, .26, .14]);[1.45, .95, .45].forEach((y, i) => { at(g, B.sph(), i < 2 ? '#3fae6a' : '#d9e2dc', -.42, y, .16, [.17, .17, .06]); at(g, B.box(), '#b9c9bf', .2, y, .14, [.75, .13, .04]); }); g.rotation.y = -.35; },
    book: g => { [0, 1, 2, 3].forEach(i => at(g, B.cyl(), i % 2 ? '#ffd257' : '#ffbf2e', -.4 + i * .03, .12 + i * .24, 0, [.62, .22, .62])); const c = at(g, B.cyl(), '#ffc83d', .55, .78, .35, [.72, .18, .72], [PI / 2, 0, -.25]); at(g, B.cyl(), '#ffe08a', .55, .78, .45, [.52, .06, .52], [PI / 2, 0, 0]); },
    guard: g => { at(g, B.cyl(), '#25306f', 0, 1.2, -.06, [1.14, .22, 1.14], [PI / 2, 0, 0]); at(g, B.cyl(), '#3f8fe0', 0, 1.2, 0, [1, .24, 1], [PI / 2, 0, 0]); at(g, B.cone(), '#25306f', 0, .12, -.06, [.95, .95, .22], [PI, 0, 0]); at(g, B.cone(), '#3f8fe0', 0, .24, 0, [.8, .85, .24], [PI, 0, 0]); for (let i = 0; i < 5; i++) { const a = PI / 2 + i * PI * .4; at(g, B.cone(), '#ffc83d', Math.cos(a) * .36, 1.2 + Math.sin(a) * .36, .2, [.3, .62, .14], [0, 0, a - PI / 2]); } at(g, B.sph(), '#ffc83d', 0, 1.2, .2, [.38, .38, .14]); g.rotation.y = -.3; },
    bank: g => { at(g, B.sph(), '#ff9db8', 0, 1.05, 0, [1.15, .98, .95]); at(g, B.cyl(), '#ff86a6', 0, .98, .92, [.36, .26, .3], [PI / 2, 0, 0]); [-1, 1].forEach(s => { at(g, B.sph(), '#2a1e3f', s * .42, 1.35, .82, .1); at(g, B.sph(), '#b8456a', s * .13, .98, 1.07, [.06, .09, .04]); at(g, B.cone(), '#ff7d9f', s * .68, 1.95, .1, [.26, .46, .2], [0, 0, -s * .35]); at(g, B.cyl(), '#ff86a6', s * .6, .16, .35, [.22, .4, .22]); }); at(g, B.box(), '#b8456a', 0, 2.0, -.05, [.72, .06, .16]); at(g, B.cyl(), '#ffc83d', 0, 2.4, -.05, [.48, .14, .48], [PI / 2, 0, 0]); g.rotation.y = -.35; },
    till: g => { at(g, B.box(), '#ff7a6b', 0, .4, 0, [1.9, .8, 1.4]); at(g, B.box(), '#ff9c8f', 0, 1.05, -.15, [1.7, .6, .8], [-.4, 0, 0]);[0, 1, 2].forEach(i => [0, 1].forEach(j => at(g, B.sph(), ['#ffffff', '#ffd257', '#8fe0c0'][i], -.42 + i * .42, 1.12 - j * .3, .28 + j * .16, .13))); at(g, B.box(), '#2f5d50', 0, 1.75, -.35, [1.1, .5, .12]); at(g, B.box(), '#fff6e0', 0, .3, .72, [1.5, .34, .1]); g.rotation.y = -.35; }
  };
  const icon = k => k === 'store' ? CHX.shot('i-s', () => { const g = B.place('shop'); g.rotation.y = -.35; return g; }, [0, 4, 13.5], [0, 2.05, 0]) : k === 'town' ? CHX.shot('i-t', () => { const g = B.place('fountain'); g.userData.ticks.forEach(o => o.userData.live(o, 1)); return g; }, [0, 6, 12.5], [0, 1.3, 0]) : CHX.shot('i-' + k, () => { const g = new T.Group(); ICON[k](g); return g; }, [0, 2.2, 7], [0, k === 'book' ? .6 : 1, 0]);
  const homePic = (h, big) => CHX.shot('hm' + JSON.stringify(h) + (big || ''), () => B.house(h), big ? [3, 5, 15.5] : [4.5, 6.5, 18], [0, big ? 1.9 : 1.6, 0]);
  const placePic = id => CHX.shot('pl-' + id, () => { const g = B.place(id); g.userData.ticks.forEach(o => o.userData.live(o, 1)); return g; }, [B.PLACES[id].r * 1.4, B.PLACES[id].r * 1.9 + 2, B.PLACES[id].r * 4.9 + 4], [0, B.PLACES[id].top * .4, 0]);
  return { mount(h, cb, near) { pickCb = cb; nearCb = near; setup(h); }, set, view, put, lap, jump, run: on => { fast = on; }, stick: (x, z) => { stk.x = x; stk.z = z; wake(); }, sign, wake: () => wake(), pose, greet, again: () => { nearKey = ''; }, get pal() { return pal && { x: pal.x, z: pal.z }; }, get spot() { return me && { x: me.x, z: me.z }; }, walkTo, talk, bye: () => { chat = null; wake(); }, npc: id => { const p = npcs.find(q => q.npc === id); if (!p) return null; const v = p.g.position.clone().setY(1).project(cam), r = cv.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height, p.g.position.x, p.g.position.z]; }, inset, zoom: k => { zoom(k); }, emote, feel, mood: sad => { petSad = sad; window.Room && window.Room.mood(sad); }, FACES, dress, preview, play, rain, show, icon, homePic, placePic, get mode() { return mode; }, get air() { return mode === 'room' ? window.Room.air : hop.h; }, get stats() { return R.info.render; } };
})();
