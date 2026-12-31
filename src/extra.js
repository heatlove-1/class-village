/* 십이지 캐릭터(char.js)에 더 붙이는 꾸미기: 새 모자 · 얼굴 · 손 · 펫 · 발밑 */
const CHX = (() => {
  const T = window.THREE; if (!T || !window.CH || !CH.make) return null;
  const g0 = {}, G = (k, f) => g0[k] || (g0[k] = f()), m0 = {};
  const M = (c, o = {}) => m0[c + JSON.stringify(o)] || (m0[c + JSON.stringify(o)] = new T.MeshStandardMaterial({ color: c, roughness: .5, side: T.DoubleSide, ...o }));
  const line = new T.MeshBasicMaterial({ color: '#38243f', side: T.BackSide }); line.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=normal*.011;'); };
  const sph = () => new T.SphereGeometry(1, 22, 16), cyl = (a = 1) => new T.CylinderGeometry(a, 1, 1, 26), cone = () => new T.ConeGeometry(1, 1, 22), tor = (t, a = 6.2832) => new T.TorusGeometry(1, t, 10, 30, a);
  const shape = (f, d = .3) => { const s = new T.Shape(); f(s); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 2, curveSegments: 14 }); g.translate(0, 0, -d / 2); return g; };
  const star = CH.starS, heart = s => { s.moveTo(0, -.9); s.bezierCurveTo(-1.5, .1, -.9, 1.2, 0, .5); s.bezierCurveTo(.9, 1.2, 1.5, .1, 0, -.9); }, leaf = s => { s.moveTo(0, 0); s.quadraticCurveTo(.7, .5, 0, 1.4); s.quadraticCurveTo(-.7, .5, 0, 0); };
  /* 크기를 도형에 구워 넣어 외곽선 굵기를 일정하게 */
  const add = (p, geo, c, pos = [0, 0, 0], s = 1, r = [0, 0, 0], o = {}) => {
    const g = geo.clone(), k = Array.isArray(s) ? s : [s, s, s]; g.scale(...k); g.computeVertexNormals();
    const m = new T.Mesh(g, M(c, o.m)); m.position.set(...pos); m.rotation.set(...r); m.castShadow = true; p.add(m);
    if (!o.flat) m.add(new T.Mesh(g, line)); return m;
  };
  const S = () => G('s', sph), C = () => G('c', () => cyl()), K = () => G('k', cone), R = (t = .2) => G('t' + t, () => tor(t)), St = () => G('st', () => shape(star)), He = () => G('he', () => shape(heart)), Lf = () => G('lf', () => shape(leaf, .12));

  /* [이름, 값] — 값은 Code.gs 의 WEAR 와 같아야 함 */
  const HAT = [['새싹', 20], ['큰 리본', 30], ['야구 모자', 35], ['생일 고깔', 40], ['요리사 모자', 50], ['마술사 모자', 70], ['딸기 모자', 80], ['개구리 모자', 90], ['별 왕관', 150]];
  const FACE = [['없음', 0], ['동글 안경', 25], ['선글라스', 40], ['하트 안경', 50], ['별 안경', 60], ['콧수염', 30], ['탐정 돋보기', 70]];
  const HAND = [['없음', 0], ['빨간 풍선', 25], ['막대 사탕', 30], ['꽃다발', 40], ['마이크', 50], ['우리 반 깃발', 50], ['요술봉', 80], ['무지개 우산', 90]];
  const PET = [['없음', 0], ['병아리', 80], ['거북이', 90], ['아기 고양이', 120], ['꿀벌', 120], ['꼬마 유령', 140], ['꼬마 로봇', 180], ['아기 용', 250], ['강아지', 130], ['토끼', 110], ['펭귄', 130], ['햄스터', 90]];
  const FLOOR = [['없음', 0], ['꽃밭', 40], ['눈밭', 40], ['뭉게구름', 70], ['무지개 고리', 90], ['별 무대', 120]];

  function hat(H, n) {
    const g = new T.Group(); g.position.y = .37; H.add(g);
    if (n === 0) { add(g, C(), '#4c9b45', [0, .09, 0], [.02, .2, .02]); add(g, Lf(), '#6ccf58', [0, .16, 0], .14, [0, 0, -.95]); add(g, Lf(), '#58bb48', [0, .16, 0], .14, [0, 0, .95]); }
    if (n === 1) { [-1, 1].forEach(s => add(g, K(), '#ff5d8a', [s * .16, .07, .1], [.14, .24, .08], [0, 0, s * 1.571])); add(g, S(), '#ff9dbb', [0, .07, .13], .07); }
    if (n === 2) { add(g, G('dome', () => new T.SphereGeometry(1, 26, 12, 0, 6.2832, 0, 1.571)), '#2f7fe6', [0, -.07, -.02], [.37, .27, .35]); add(g, C(), '#1f5fb8', [0, -.05, .32], [.24, .03, .2], [.16, 0, 0]); add(g, S(), '#ffffff', [0, .2, -.02], .035); add(g, St(), '#ffd23e', [0, .07, .31], .07, [-.35, 0, 0], { flat: 1 }); }
    if (n === 3) { add(g, K(), '#6fd0ff', [0, .2, 0], [.2, .46, .2]); [['#ff5d8a', .1, .14], ['#ffd23e', .2, .1], ['#ffffff', .29, .065]].forEach(([c, y, r]) => add(g, R(.16), c, [0, y, 0], [r, r, r * .8], [1.571, 0, 0], { flat: 1 })); add(g, S(), '#ffd23e', [0, .45, 0], .055); }
    if (n === 4) { add(g, C(), '#ffffff', [0, .06, 0], [.25, .2, .25]); for (let i = 0; i < 6; i++) add(g, S(), '#ffffff', [Math.cos(i * 1.047) * .17, .24, Math.sin(i * 1.047) * .17], [.15, .14, .15]); add(g, S(), '#ffffff', [0, .3, 0], .17); add(g, C(), '#ffe9c9', [0, 0, 0], [.262, .05, .262]); }
    if (n === 5) { add(g, C(), '#2c2540', [0, .0, 0], [.4, .035, .4]); add(g, C(), '#2c2540', [0, .19, 0], [.23, .36, .23]); add(g, C(), '#e8404f', [0, .07, 0], [.238, .08, .238]); [-.05, .05].forEach((x, i) => add(g, S(), '#fff4f0', [.1 + x, .46, 0], [.03, .13, .03], [0, 0, i ? -.2 : .2])); }
    if (n === 6) { add(g, S(), '#f2384f', [0, .08, 0], [.34, .3, .33]); for (let i = 0; i < 12; i++) { const a = i * 2.4, y = .02 + (i % 4) * .07; add(g, S(), '#ffe27a', [Math.cos(a) * .34 * Math.cos((y - .05) * 2.6), y + .04, Math.sin(a) * .33 * Math.cos((y - .05) * 2.6)], [.014, .022, .014], [0, 0, 0], { flat: 1 }); } for (let i = 0; i < 6; i++) add(g, Lf(), '#4fb648', [0, .37, 0], [.13, .15, .12], [1.35, i * 1.047, 0]); add(g, C(), '#4fb648', [0, .42, 0], [.022, .1, .022]); }
    if (n === 7) { add(g, G('dome', () => new T.SphereGeometry(1, 26, 12, 0, 6.2832, 0, 1.571)), '#6fcf4f', [0, -.09, -.02], [.41, .32, .4]); [-1, 1].forEach(s => { add(g, S(), '#6fcf4f', [s * .18, .2, .13], .115); add(g, S(), '#ffffff', [s * .18, .21, .2], .072, [0, 0, 0], { flat: 1 }); add(g, S(), '#2c2540', [s * .18, .21, .256], .034, [0, 0, 0], { flat: 1 }); }); }
    if (n === 8) { add(g, R(.14), '#ffc93a', [0, -.01, 0], [.27, .27, .3], [1.571, 0, 0]); for (let i = 0; i < 7; i++) { const a = i * .8976 + 1.571; add(g, St(), i % 2 ? '#ffe27a' : '#ffc93a', [Math.cos(a) * .27, .13, Math.sin(a) * .27], i ? .085 : .12, [0, -a + 1.571, 0], { m: { emissive: '#c98500', emissiveIntensity: .25 } }); } }
  }
  function face(H, n) {
    const g = new T.Group(); g.position.set(0, -.0, .425); H.add(g); const E = .155;
    const pair = f => [-1, 1].forEach(s => f(s, s * E));
    if (n === 1) { pair((s, x) => add(g, R(.12), '#7a4a2c', [x, 0, 0], .115, [0, s * .28, 0], { flat: 1 })); add(g, C(), '#7a4a2c', [0, .02, .03], [.012, .09, .012], [0, 0, 1.571], { flat: 1 }); }
    if (n === 2) { pair((s, x) => add(g, S(), '#1c1830', [x, 0, 0], [.128, .1, .03], [0, s * .28, 0], { m: { roughness: .12 } })); add(g, C(), '#1c1830', [0, .03, .03], [.015, .1, .015], [0, 0, 1.571], { flat: 1 }); }
    if (n === 3) { pair((s, x) => add(g, He(), '#ff4f7b', [x, 0, .0], [.13, .125, .06], [0, s * .28, 0], { m: { roughness: .15 } })); add(g, C(), '#ffffff', [0, .02, .03], [.012, .08, .012], [0, 0, 1.571], { flat: 1 }); }
    if (n === 4) { pair((s, x) => add(g, St(), '#ffc93a', [x, 0, .0], [.15, .15, .06], [0, s * .28, 0], { m: { roughness: .2 } })); add(g, C(), '#e59a00', [0, .0, .03], [.012, .08, .012], [0, 0, 1.571], { flat: 1 }); }
    if (n === 5) { [-1, 1].forEach(s => { add(g, S(), '#4a2c20', [s * .06, -.2, .06], [.075, .03, .03], [0, s * .3, s * -.35]); add(g, S(), '#4a2c20', [s * .13, -.18, .035], [.045, .018, .02], [0, 0, s * .7]); }); }
    if (n === 6) { add(g, R(.14), '#c9902a', [E, 0, .02], .135, [0, .28, 0]); add(g, S(), '#bfe8ff', [E, 0, .01], [.125, .125, .01], [0, .28, 0], { flat: 1, m: { transparent: true, opacity: .38 } }); add(g, C(), '#7a4a2c', [E + .15, -.17, -.03], [.02, .17, .02], [0, 0, .75]); }
  }
  function hand(A, n, col) {
    const g = new T.Group(); g.position.set(0, -.33, .06); g.rotation.x = 0; A.add(g); const u = new T.Group(); g.add(u); g.userData.up = u;
    const stick = (c, h, y = h / 2) => add(u, C(), c, [0, y, 0], [.014, h, .014]);
    if (n === 1) { stick('#ffffff', .75); add(u, S(), '#f2384f', [0, .95, 0], [.2, .24, .2], [0, 0, 0], { m: { roughness: .2 } }); add(u, K(), '#f2384f', [0, .7, 0], [.04, .05, .04]); }
    if (n === 2) { stick('#ffffff', .36); add(u, C(), '#ff7bb0', [0, .46, 0], [.14, .05, .14], [1.571, 0, 0]); [.1, .055].forEach(r => add(u, R(.16), '#ffffff', [0, .46, .028], [r, r, .05], [0, 0, 0], { flat: 1 })); }
    if (n === 3) { add(u, K(), '#fff1c2', [0, .08, 0], [.12, .28, .12], [3.1416, 0, 0]); ['#ff5d8a', '#ffd23e', '#b18cff', '#ffffff', '#ff8a5c'].forEach((c, i) => { const a = i * 1.257; add(u, S(), c, [i ? Math.cos(a) * .08 : 0, .25 + (i ? 0 : .05), i ? Math.sin(a) * .08 : 0], .062); }); add(u, Lf(), '#58bb48', [.1, .16, 0], .1, [0, 0, -.8]); }
    if (n === 4) { add(u, C(), '#2c2540', [0, .08, 0], [.032, .22, .032]); add(u, S(), '#aeb8cc', [0, .23, 0], .07, [0, 0, 0], { m: { metalness: .5, roughness: .35 } }); add(u, R(.18), '#ffc93a', [0, .185, 0], [.045, .045, .05], [1.571, 0, 0], { flat: 1 }); }
    if (n === 5) { stick('#b07a48', .72, .3); add(u, G('flag', () => shape(s => { s.moveTo(0, 0); s.quadraticCurveTo(.5, .16, 1, 0); s.lineTo(1, .62); s.quadraticCurveTo(.5, .78, 0, .62); s.closePath(); }, .02)), col, [.02, .4, 0], [.36, .36, .4]); add(u, St(), '#ffffff', [.2, .55, .02], .055, [0, 0, 0], { flat: 1 }); }
    if (n === 6) { stick('#b18cff', .4); add(u, St(), '#ffd23e', [0, .5, 0], .13, [0, 0, 0], { m: { emissive: '#ffb000', emissiveIntensity: .5 } }); [-1, 1].forEach(s => add(u, Lf(), '#ff8fd0', [0, .37, 0], .1, [0, 0, s * 2])); }
    if (n === 7) { stick('#8a5a3a', .95, .42); ['#ff5d6c', '#ff9d3c', '#ffd23e', '#54bc6b', '#4fa3f7', '#8d6bff'].forEach((c, i) => add(u, G('um' + i, () => new T.SphereGeometry(1, 8, 10, i * 1.0472, 1.0472, 0, 1.3)), c, [0, .72, 0], [.5, .32, .5])); add(u, S(), '#ffffff', [0, 1.05, 0], .03); }
  }
  const eyes = (g, x, y, z, r = .025) => [-1, 1].forEach(s => { add(g, S(), '#2c1f33', [s * x, y, z], r, [0, 0, 0], { flat: 1 }); add(g, S(), '#ffffff', [s * x + r * .3, y + r * .35, z + r * .8], r * .35, [0, 0, 0], { flat: 1 }); });
  /* 펫. t: 0 아기, 1 어린이, 2 다 자람. 아기는 머리와 눈이 크고 몸이 작음 */
  function pet(n, t = 2) {
    const g = new T.Group(), wings = [], baby = t === 0, full = t === 2, F = { flat: 1 }; let fly = 0;
    /* c 를 중심으로 크기만 다른 묶음 */
    const part = (c, k) => { const q = new T.Group(); q.scale.setScalar(k); q.position.set(...c.map(v => v * (1 - k))); g.add(q); return q; }, by = (...v) => v[t];
    const wing = (p, c, x, y, z, w, h, o) => [-1, 1].forEach(s => { const q = new T.Group(); q.position.set(s * x, y, z); add(q, S(), c, [s * w * .8, h * .3, 0], [w, h, .015], [0, 0, s * -.5], o); q.userData.s = s; p.add(q); wings.push(q); });
    const look = (p, x, y, z, r) => eyes(p, x, y, z, r * by(1.4, 1.12, 1)), blush = (p, x, y, z) => [-1, 1].forEach(s => add(p, S(), '#ffa3b8', [s * x, y, z], [.026, .015, .01], [0, 0, 0], F));
    const gold = { m: { metalness: .35, roughness: .3 } };
    if (n === 1) {
      const y = by('#ffe45c', '#ffe14a', '#fff4d8'), b = part([0, .02, 0], by(.84, 1, 1.12)), m = part([0, .24, 0], by(1.18, 1.03, 1));
      add(b, S(), y, [0, .17, 0], [.16, .15, .16]); if (full) m.position.y += .05; add(m, S(), y, [0, .36, .02], .125); add(m, K(), '#ff9a2e', [0, .345, .15], [.035, .07, .03], [1.571, 0, 0]); look(m, .05, .38, .13, .02); wing(b, full ? '#ffb45c' : '#ffd02a', by(.13, .13, .15), .18, 0, by(.04, .055, .075), by(.055, .085, .12));
      [-.05, .05].forEach(x => add(g, S(), '#ff9a2e', [x, .02, .05], [.04, .018, .06]));
      if (baby) { add(m, G('egg', () => { const q = new T.SphereGeometry(1, 28, 10, 0, 6.2832, 0, 1.25), p = q.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < .34) p.setY(i, p.getY(i) + (i % 4 < 2 ? .2 : -.12)); return q; }), '#fffdf6', [0, .372, .01], [.142, .142, .142]); add(m, S(), '#ffd9a0', [.07, .48, .07], [.022, .018, .02], [0, 0, 0], F); add(m, S(), '#ffd9a0', [-.05, .5, .05], [.016, .014, .016], [0, 0, 0], F); }
      if (t === 1) { add(m, S(), '#f2384f', [0, .49, .03], [.022, .04, .035]); [-.35, 0, .35].forEach(r => add(b, Lf(), '#ffc21f', [0, .2, -.13], [.045, .1, .05], [-.7, 0, r])); }
      if (full) { [[.055, .475, .032], [0, .5, .042], [-.055, .48, .034]].forEach(([z, h, r]) => add(m, S(), '#f2384f', [0, h, z], [.024, r + .012, r])); add(m, S(), '#f2384f', [0, .275, .145], [.026, .04, .02]); ['#e5434f', '#ff9d3c', '#2fa866', '#3f8fe0', '#8d6bff'].forEach((c, i) => add(b, Lf(), c, [0, .19, -.12], [.07, .19, .06], [-.75 - (i % 2) * .15, 0, (i - 2) * .42])); }
    }
    if (n === 2) {
      const b = part([0, .02, -.03], by(.86, .97, 1.08)), m = part([0, .16, .18], by(1.3, 1.06, 1)); if (full) { m.position.z += .02; m.position.y += .035; }
      add(b, G('dome', () => new T.SphereGeometry(1, 26, 12, 0, 6.2832, 0, 1.571)), by('#7ccf86', '#3f9d5a', '#2f8a4c'), [0, .1, -.03], [.22, by(.17, .19, .22), .24]); add(b, C(), '#e8f3b8', [0, .1, -.03], [.2, .04, .22]);
      if (!baby) { const u = full ? .03 : 0; [[0, .27 + u, -.03], [.11, .22 + u, .02], [-.11, .22 + u, .02], [0, .22 + u, -.17]].concat(full ? [[.12, .2 + u, -.12], [-.12, .2 + u, -.12]] : []).forEach(p => add(b, S(), full ? '#8fe0a0' : '#6fd08a', p, [.055, .025, .055], [0, 0, 0], F)); }
      add(m, S(), '#a5e06a', [0, .2, .26], [.1, .095, .1]); look(m, .045, .22, .345, .018); blush(m, .066, .185, .335); [[-.16, .12], [.16, .12], [-.16, -.16], [.16, -.16]].forEach(([x, z]) => add(b, S(), '#a5e06a', [x, .06, z], [.06, .06, .075])); add(b, K(), '#a5e06a', [0, .07, -.29], [.03, .08, .025], [-1.8, 0, 0]);
      if (full) { add(b, C(), '#58bb48', [0, .37, -.05], [.012, .12, .012]); [-1, 1].forEach(s => add(b, Lf(), '#6fd45a', [0, .42, -.05], [.06, .08, .06], [0, 0, s * 1.1])); [[.12, .285, .05, '#ff8fb5'], [-.13, .27, .02, '#ffffff'], [.06, .28, -.19, '#ffd23e']].forEach(([x, y, z, c]) => { for (let i = 0; i < 5; i++) add(b, S(), c, [x + Math.cos(i * 1.257) * .03, y + .01, z + Math.sin(i * 1.257) * .03], [.021, .014, .021], [0, 0, 0], F); add(b, S(), '#ffb020', [x, y + .02, z], .015, [0, 0, 0], F); }); }
    }
    if (n === 3) {
      const o = '#ffb866', d = '#e88f3c', b = part([0, .02, 0], by(.84, .98, 1.1)), m = part([0, .24, .06], by(1.16, 1.03, .98)); if (full) m.position.y += .045;
      add(b, S(), o, [0, .16, -.05], [.14, .13, .18]); add(m, S(), o, [0, .33, .08], [.155, .135, .135]);
      [-1, 1].forEach(s => { const e = by(.075, .1, .115); add(m, K(), o, [s * .09, .415 + e / 2, .07], [.055, e, .04], [0, 0, s * -.25]); add(m, K(), '#ff9dbb', [s * .09, .408 + e / 2, .085], [.03, e * .6, .03], [0, 0, s * -.25], F); add(b, S(), '#ffffff', [s * .07, .03, .06], [.045, .04, .06]); add(b, S(), o, [s * .08, .03, -.14], [.045, .035, .055]); });
      add(m, S(), '#ffffff', [0, .295, .185], [.065, .045, .04], [0, 0, 0], F); add(m, S(), '#ff7b95', [0, .315, .225], [.018, .013, .013], [0, 0, 0], F); look(m, .065, .35, .2, .022);
      if (baby) add(b, S(), o, [0, .2, -.24], [.045, .06, .05]); else add(b, G('tail' + t, () => tor(full ? .38 : .22, 3.4)), o, [by(0, .04, .1), by(0, .28, .3), -.22], by(0, .1, .125), [0, 1.571 - by(0, .3, .6), .4]);
      if (!baby) { [-.05, 0, .05].forEach(x => add(m, S(), d, [x, .452 - Math.abs(x) * .3, .125], [.011, .03, .03], [-.5, 0, 0], F)); [-.02, -.1, -.17].forEach(z => add(b, R(.12), d, [0, .165, z], [.128 - Math.abs(z + .05) * .2, .12 - Math.abs(z + .05) * .2, .12], [0, 0, 0], F)); }
      if (full) { add(b, S(), '#fff6e6', [.15, .425, -.18], [.055, .065, .055]); add(b, S(), '#fff6e6', [0, .17, .085], [.085, .09, .06]); add(m, R(.14), '#e5434f', [0, .225, .075], [.1, .1, .14], [1.571, 0, 0]); add(m, S(), '#ffc93a', [0, .195, .185], .034, [0, 0, 0], gold); }
    }
    if (n === 4) {
      fly = .45; const b = part([0, 0, 0], by(.8, 1, 1.14)), m = part([0, .01, .15], by(1.3, 1.06, 1)); if (full) m.position.z += .03;
      add(b, S(), by('#ffe06a', '#ffd23e', '#ffc61f'), [0, 0, 0], [.14, .135, by(.16, .19, .21)]); by([0], [-.06, .05], [-.12, -.02, .08]).forEach(z => add(b, C(), '#3a2a2c', [0, 0, z], [.146 - Math.abs(z) * .16, .04, .141 - Math.abs(z) * .16], [1.571, 0, 0], F));
      add(m, S(), '#ffe27a', [0, .02, .19], .105); look(m, .045, .04, .28, .02); blush(m, .072, .0, .272); [-1, 1].forEach(s => { const h = by(.05, .1, .12); add(m, C(), '#3a2a2c', [s * .04, .1 + h / 2, .2], [.008, h, .008], [0, 0, s * -.3], F); add(m, S(), full ? '#ffc93a' : '#3a2a2c', [s * by(.05, .06, .065), .1 + h, .2], by(.018, .02, .026), [0, 0, 0], F); });
      wing(b, '#dff6ff', .07, .12, 0, by(.055, .09, .13), by(.08, .14, .2), { m: { transparent: true, opacity: .75 } }); if (full) { wing(b, '#cfeaff', .07, .08, -.1, .08, .11, { m: { transparent: true, opacity: .7 } }); for (let i = 0; i < 9; i++) add(b, S(), '#fff3cf', [Math.cos(i * .698) * .1, Math.sin(i * .698) * .1, .15], .043, [0, 0, 0], F); add(m, C(), '#ffc93a', [0, .135, .18], [.05, .035, .05], [0, 0, 0], gold); [0, 1, 2, 3, 4].forEach(i => add(m, K(), '#ffc93a', [Math.cos(i * 1.257 + .314) * .042, .17, .18 + Math.sin(i * 1.257 + .314) * .042], [.016, .045, .016], [0, 0, 0], gold)); }
    }
    if (n === 5) {
      fly = .55; const w = '#f4f2ff', b = part([0, 0, 0], by(.74, 1, 1.12)); add(b, S(), w, [0, .1, 0], [.17, .19, .16]); if (baby) add(b, K(), w, [.02, .3, -.01], [.05, .12, .05], [0, 0, -.35]);
      add(b, C(), w, [0, by(.03, 0, -.02), 0], [.17, by(.14, .2, .24), .16]); const low = by(-.05, -.11, -.15); for (let i = 0; i < 6; i++) add(b, S(), w, [Math.cos(i * 1.047) * .12, low, Math.sin(i * 1.047) * .11], .058);
      look(b, .06, .12, .15, .026); add(b, S(), '#5b4a7a', [0, .05, .158], [.02, .026, .01], [0, 0, 0], F); if (!baby) [-1, 1].forEach(s => add(b, S(), '#ff9fc0', [s * .105, .065, .138], [.034, .021, .01], [0, 0, 0], F)); wing(b, w, .15, .02, .03, by(.03, .045, .055), by(.035, .05, .06));
      if (t === 1) { [-1, 1].forEach(s => add(b, S(), '#ff7bb0', [.09 + s * .05, .29, .04], [.05, .038, .025], [0, 0, s * .4 - .4])); add(b, S(), '#ffffff', [.09, .29, .055], .02, [0, 0, 0], F); }
      if (full) { add(b, G('cape', () => new T.CylinderGeometry(.62, 1.15, 1, 26, 1, true, 1.05, 4.18)), '#5a49b8', [0, -.02, -.005], [.2, .3, .19]); [[.75, 0], [-.75, -.05], [0, .05], [.4, -.1], [-.4, .02]].forEach(([a, y]) => add(b, St(), '#ffe27a', [Math.sin(a) * -.2, y - .02, -Math.cos(a) * .195], [.026, .026, .03], [0, a, 0], { flat: 1, m: { emissive: '#ffc93a', emissiveIntensity: .7 } })); add(b, St(), '#ffc93a', [0, -.015, .185], [.036, .036, .05], [0, 0, 0], gold); add(b, St(), '#ffe27a', [0, .35, 0], .055, [0, 0, .2], { m: { emissive: '#ffc93a', emissiveIntensity: .7 } }); }
    }
    if (n === 6) {
      const box = G('box', () => shape(s => { const r = .3, a = .7; s.absarc(a, a, r, 0, 1.571); s.absarc(-a, a, r, 1.571, 3.142); s.absarc(-a, -a, r, 3.142, 4.712); s.absarc(a, -a, r, 4.712, 6.283); }, 1.7)), m = part([0, .3, 0], by(1.06, 1, 1.04)), k = part([0, 0, 0], 1); if (baby) m.position.y -= .13;
      if (baby) { add(k, box, '#b5e3f5', [0, .15, 0], [.1, .065, .08]); add(k, C(), '#28375e', [0, .06, 0], [.06, .13, .06], [0, 0, 1.571]); [-1, 1].forEach(s => add(k, C(), '#ffc93a', [s * .075, .06, 0], [.035, .02, .035], [0, 0, 1.571], F)); }
      else { add(k, box, full ? '#5aaee6' : '#8fd3f0', [0, .2, 0], [by(0, .13, .145), .11, .1]); [-1, 1].forEach(s => { add(k, C(), '#5b7aa8', [s * .08, .05, 0], [.035, .1, .045]); add(k, S(), full ? '#ffc93a' : '#5b7aa8', [s * by(0, .19, .21), .22, 0], [.035, .07, .04]); if (full) { add(k, S(), '#ffc93a', [s * .18, .29, 0], [.055, .04, .055]); add(k, S(), '#ffc93a', [s * .08, .025, .025], [.05, .03, .065]); } }); }
      add(m, box, '#d7f2ff', [0, .43, 0], [.17, .12, .12]); add(m, box, '#28375e', [0, .43, .09], [.13, .08, .03], [0, 0, 0], F); [-1, 1].forEach(s => add(m, S(), '#6dffd9', [s * .055, .44, .125], [.024 * by(1.3, 1.1, 1), .032 * by(1.3, 1.1, 1), .01], [0, 0, 0], { flat: 1, m: { emissive: '#3dffc8', emissiveIntensity: .8 } }));
      if (!full) { add(m, C(), '#5b7aa8', [0, .6, 0], [.01, by(.07, .12), .01]); add(m, S(), '#ff5d6c', [0, by(.645, .67), 0], .035); if (!baby) add(k, He(), '#ff5d8a', [0, .22, .105], .04, [0, 0, 0], F); }
      else { [-1, 1].forEach(s => { [0, 1, 2].forEach(i => add(m, Lf(), ['#ffc93a', '#ffdf7a', '#fff0b8'][i], [s * .165, .46, -.01], [.045, .15 - i * .025, .06], [0, 0, s * (-.55 - i * .5)], { m: { metalness: .3, roughness: .35 } })); }); add(m, K(), '#ffc93a', [0, .6, 0], [.035, .09, .035], [0, 0, 0], gold); add(k, C(), '#28375e', [0, .215, .095], [.062, .02, .062], [1.571, 0, 0]); add(k, S(), '#7dfff0', [0, .215, .11], [.044, .044, .02], [0, 0, 0], { flat: 1, m: { emissive: '#3dffe0', emissiveIntensity: 1.2 } }); }
    }
    if (n === 7) {
      fly = by(.3, .42, .5); const v = by('#a98bff', '#8d6bff', '#7a55f2'), b = part([0, -.05, 0], by(.8, .98, 1.14)), m = part([0, .13, .03], by(1.16, 1.03, 1)); if (full) { m.position.y += .035; m.position.z += .02; }
      add(b, S(), v, [0, 0, -.02], [.14, .16, .14]); add(b, S(), '#efe4ff', [0, -.02, .075], [.09, .115, .06], [0, 0, 0], F); add(m, S(), v, [0, .24, .03], [.155, .135, .14]); add(m, S(), '#c9b8ff', [0, .2, .15], [.08, .055, .055]); look(m, .07, .27, .14, .026);
      [-1, 1].forEach(s => { const h = by(.045, .1, .16); add(m, K(), '#ffd23e', [s * by(.06, .07, .08), .35 + h / 2, 0], [by(.024, .026, .032), h, by(.024, .026, .032)], [full ? -.25 : 0, 0, s * -.25]); add(b, S(), v, [s * .08, -.15, .04], [.045, .035, .06]); add(b, S(), v, [s * .125, -.01, .07], [.03, .05, .035], [0, 0, s * .5]); });
      add(b, K(), v, [0, -.1, by(-.15, -.2, -.24)], [.06, by(.13, .24, .36), .06], [-2, 0, 0]); if (full) add(b, He(), '#ff8fd0', [0, -.02, -.42], .055, [-.4, 0, 3.1416]);
      if (!baby) [[.1, -.155], [0, -.17], [-.09, -.18]].forEach(([y, z]) => add(b, K(), '#ffd23e', [0, y, z], [.026, .06, .026], [-1.35, 0, 0])); if (!baby) add(m, K(), '#ffd23e', [0, .37, -.05], [.024, .055, .024], [-.5, 0, 0]);
      [-1, 1].forEach(s => { const q = new T.Group(), z = by(.1, .2, .33); q.position.set(s * .1, .05, -.11); const w = add(q, G('bat', () => shape(p => { p.moveTo(0, 0); p.quadraticCurveTo(.25, .75, 1, 1); p.quadraticCurveTo(.98, .5, 1.12, .12); p.quadraticCurveTo(.82, .22, .74, -.12); p.quadraticCurveTo(.5, .1, .36, -.22); p.quadraticCurveTo(.2, -.02, 0, -.12); p.closePath(); }, .05)), by('#ffcdee', '#ffb3e6', '#ff9ade'), [0, 0, 0], [s * z, z, .18]); w.rotation.y = s * .25; q.userData.s = s; b.add(q); wings.push(q); });
    }
    if (n === 8) {
      const o = '#f0c48c', d = '#a9693a', w = '#fff8ec', b = part([0, .02, 0], by(.84, .98, 1.12)), m = part([0, .24, .06], by(1.16, 1.03, 1)); if (full) m.position.y += .05;
      add(b, S(), o, [0, .16, -.05], [.14, .13, .18]); add(b, S(), w, [0, .15, .06], [.09, .1, .08], [0, 0, 0], F); add(m, S(), o, [0, .34, .07], [.15, .14, .135]); add(m, S(), w, [0, .3, .175], [.075, .055, .065]); add(m, S(), '#3a2a2c', [0, .33, .235], [.028, .02, .018], [0, 0, 0], F); look(m, .065, .37, .19, .022);
      add(m, S(), d, [.07, .375, .165], [.043, .05, .02], [0, .35, 0], F); eyes(m, .065, .37, .197, .02 * by(1.4, 1.12, 1)); [-1, 1].forEach(s => { const e = by(.065, .09, .11); add(m, S(), d, [s * .155, .41 - e * .75, .05], [.036, e, .06], [0, 0, s * .22]); add(b, S(), w, [s * .075, .03, .07], [.047, .04, .062]); add(b, S(), o, [s * .085, .03, -.14], [.047, .035, .055]); });
      if (baby) add(b, S(), o, [0, .23, -.21], [.035, .05, .035]); else { add(b, S(), o, [0, .29, -.22], [by(0, .04, .055), by(0, .1, .13), by(0, .04, .055)], [-.35, 0, 0]); add(b, S(), w, [0, by(0, .37, .4), by(0, -.25, -.26)], by(0, .04, .06)); add(m, S(), '#ff7b95', [0, .262, .222], [.02, .028, .012], [.2, 0, 0], F); }
      if (full) { add(m, R(.2), '#e5434f', [0, .225, .06], [.105, .105, .16], [1.571, 0, 0]); add(m, K(), '#e5434f', [0, .16, .165], [.075, .1, .025], [3.25, 0, 0]); add(m, St(), '#ffe27a', [0, .175, .19], .024, [0, 0, 0], F); add(b, S(), d, [.04, .27, -.1], [.07, .03, .08], [0, 0, 0], F); }
      else if (t === 1) { add(m, R(.14), '#3f8fe0', [0, .225, .06], [.098, .098, .14], [1.571, 0, 0]); }
    }
    if (n === 9) {
      const o = by('#fff3f0', '#fff', '#fffaf4'), k = '#ffb3c6', b = part([0, .02, 0], by(.84, 1, 1.1)), m = part([0, .24, .05], by(1.16, 1.03, 1)), e = by(.07, .13, .17); if (full) m.position.y += .05;
      add(b, S(), o, [0, .16, -.03], [.14, .145, .15]); add(b, S(), o, [0, .13, -.19], by(.045, .055, .07)); add(m, S(), o, [0, .34, .06], [.145, .135, .13]); [-1, 1].forEach(s => { const fold = full && s > 0; const q = new T.Group(); q.position.set(s * .065, .44, .03); q.rotation.z = s * -.14; m.add(q); add(q, S(), o, [0, fold ? e * .5 : e * .85, 0], [.042, fold ? e * .6 : e, .028]); add(q, S(), k, [0, fold ? e * .5 : e * .85, .02], [.022, (fold ? e * .6 : e) * .75, .016], [0, 0, 0], F); if (fold) { add(q, S(), o, [.05, e * .95, .02], [.085, .04, .028], [0, 0, -.45]); } add(b, S(), o, [s * .075, .025, .06], [.05, .035, .085]); add(b, S(), o, [s * .07, .15, .12], [.032, .045, .035]); });
      add(m, S(), '#ff7b95', [0, .335, .188], [.018, .013, .013], [0, 0, 0], F); look(m, .062, .365, .165, .023); blush(m, .092, .315, .162); [-1, 1].forEach(s => add(m, S(), '#ffffff', [s * .012, .295, .18], [.011, .018, .008], [0, 0, 0], F));
      if (t === 1) { add(b, K(), '#ff8a2e', [.0, .15, .185], [.03, .12, .03], [3.1416, 0, .5]); [-.3, .3].forEach(r => add(b, Lf(), '#58bb48', [.035, .2, .185], [.025, .05, .025], [0, 0, r - .5])); }
      if (full) { for (let i = 0; i < 8; i++) add(b, S(), '#ffe9ef', [Math.cos(i * .785) * .095, .255, Math.sin(i * .785) * .095 + .02], .045, [0, 0, 0], F); for (let i = 0; i < 5; i++) add(m, S(), '#ff8fb5', [-.1 + Math.cos(i * 1.257) * .032, .46 + Math.sin(i * 1.257) * .032, .1], [.024, .024, .015], [0, 0, 0], F); add(m, S(), '#ffd23e', [-.1, .46, .115], .018, [0, 0, 0], F); }
    }
    if (n === 10) {
      const o = by('#a9b4c8', '#3f5480', '#27375f'), b = part([0, .02, 0], by(.84, 1, 1.12)), m = part([0, .3, 0], by(1.15, 1.03, 1)); if (full) m.position.y += .035;
      add(b, S(), o, [0, .2, 0], [.15, .19, .14]); add(b, S(), '#ffffff', [0, .18, .05], [.11, .155, .105], [0, 0, 0], F); add(m, S(), o, [0, .4, .01], [.13, .12, .12]); [-1, 1].forEach(s => { add(m, S(), '#ffffff', [s * .045, .395, .06], [.055, .065, .072], [0, 0, 0], F); add(b, S(), '#ff9a2e', [s * .065, .015, .06], [.05, .018, .07]); });
      add(m, K(), '#ff9a2e', [0, .375, .15], [.03, .06, .02], [1.571, 0, 0]); look(m, .05, .41, .125, .02); wing(b, o, .13, .19, 0, .035, by(.07, .1, .12)); if (baby) { [-.2, .1, .35].forEach(r => add(m, S(), o, [r * .09, .52, 0], [.012, .035, .012], [0, 0, -r * 2])); }
      if (t === 1) { add(m, R(.22), '#e5434f', [0, .285, .005], [.105, .1, .17], [1.571, 0, 0]); add(b, S(), '#e5434f', [.06, .22, .135], [.028, .07, .018], [0, 0, .15]); }
      if (full) { [-1, 1].forEach(s => { add(m, S(), '#ffc629', [s * .105, .37, .045], [.03, .05, .045], [0, 0, 0], F); add(m, Lf(), '#ffc629', [s * .06, .47, .05], [.022, .08, .03], [.2, 0, s * -1.1]); }); add(b, S(), '#ffe08a', [0, .31, .105], [.07, .035, .04], [0, 0, 0], F); [-1, 1].forEach(s => add(b, K(), '#e5434f', [s * .035, .3, .15], [.03, .06, .02], [0, 0, s * 1.571])); add(b, S(), '#e5434f', [0, .3, .155], .018); }
    }
    if (n === 11) {
      const o = by('#ffdcae', '#f5bd78', '#eeb067'), w = '#fffaf0', b = part([0, .02, 0], by(.84, 1, 1.18));
      add(b, S(), o, [0, .19, 0], [.17, .17, .155]); add(b, S(), w, [0, .145, .05], [.125, .115, .12], [0, 0, 0], F); [-1, 1].forEach(s => { add(b, S(), o, [s * .1, .345, .0], [.042, .042, .022]); add(b, S(), '#ffb3c6', [s * .1, .345, .016], [.026, .026, .012], [0, 0, 0], F); const c = by(.045, .055, .078); add(b, S(), w, [s * .085, .185, .115], [c, c * .85, c * .8], [0, 0, 0], full ? {} : F); add(b, S(), '#ffb3a0', [s * .065, .015, .07], [.035, .02, .05]); add(b, S(), '#ffb3a0', [s * .045, by(.1, .115, .12), by(.165, .175, .19)], [.02, .022, .02]); });
      add(b, S(), '#ff7b95', [0, .225, .162], [.017, .013, .012], [0, 0, 0], F); look(b, .065, .26, .138, .022); add(b, S(), '#ffb3a0', [0, .08, -.16], .025);
      if (!baby) { add(b, S(), '#c9803f', [0, .3, -.06], [.03, .06, .1], [0, 0, 0], F); add(b, S(), '#5a4636', [0, by(0, .12, .125), .2], [.022, .034, .013]); add(b, S(), '#f3ead8', [0, by(0, .12, .125), .211], [.007, .024, .008], [0, 0, 0], F); }
      if (full) { const q = new T.Group(); q.position.set(.02, .37, .02); q.rotation.set(.35, 0, -.2); b.add(q); for (let i = 0; i < 10; i++) add(q, S(), '#ffc629', [Math.cos(i * .628) * .07, .01, Math.sin(i * .628) * .07], [.034, .014, .02], [0, -i * .628, 0], F); add(q, S(), '#7a4a26', [0, .018, 0], [.048, .026, .048]); }
    }
    g.userData.fly = fly; g.userData.wings = wings; return g;
  }
  function floor(n) {
    const g = new T.Group();
    if (n === 1) { add(g, C(), '#7fd48a', [0, .015, 0], [.56, .03, .56]); ['#ff8fb5', '#ffffff', '#ffd23e', '#b18cff'].forEach((c, k) => { for (let i = 0; i < 4; i++) { const a = i * 1.571 + k * .393; add(g, S(), c, [Math.cos(a) * .47, .07, Math.sin(a) * .47], [.055, .035, .055]); add(g, S(), '#ffb020', [Math.cos(a) * .47, .1, Math.sin(a) * .47], .018, [0, 0, 0], { flat: 1 }); } }); }
    if (n === 2) { add(g, C(), '#f3faff', [0, .02, 0], [.56, .04, .56]); for (let i = 0; i < 9; i++) add(g, S(), '#ffffff', [Math.cos(i * .698) * .5, .04, Math.sin(i * .698) * .5], [.13, .075, .13]); [.13, .08].forEach((r, i) => add(g, S(), '#ffffff', [.46, .13 + i * .17, .2], r)); add(g, K(), '#ff8a2e', [.46, .3, .3], [.016, .07, .016], [1.571, 0, 0], { flat: 1 }); }
    if (n === 3) for (let i = 0; i < 12; i++) { const a = i * .5236; add(g, S(), i % 2 ? '#ffffff' : '#e3f2ff', [Math.cos(a) * .44, .03, Math.sin(a) * .44], [.18, .11, .18], [0, 0, 0], { flat: 1 }); }
    if (n === 4) ['#ff5d6c', '#ff9d3c', '#ffd23e', '#54bc6b', '#4fa3f7', '#8d6bff'].forEach((c, i) => add(g, R(.055), c, [0, .025, 0], [.62 - i * .055, .62 - i * .055, .5], [1.571, 0, 0], { flat: 1, m: { emissive: c, emissiveIntensity: .3 } }));
    if (n === 5) { add(g, C(), '#5a49b8', [0, .03, 0], [.58, .06, .58]); add(g, R(.05), '#ffc93a', [0, .06, 0], [.56, .56, .6], [1.571, 0, 0], { flat: 1 }); for (let i = 0; i < 8; i++) add(g, St(), '#ffe27a', [Math.cos(i * .785) * .45, .07, Math.sin(i * .785) * .45], [.06, .06, .05], [-1.571, 0, i], { flat: 1, m: { emissive: '#ffc93a', emissiveIntensity: .6 } }); }
    return g;
  }

  function make(L) {
    const o = { z: 3, o: 0, c: 0, h: 0, b: 0, a: 0, f: 0, l: 0, p: 0, k: 0, ...L }, more = o.h >= CH.HAT.length;
    const g = CH.make({ z: o.z, o: o.o, c: o.c, h: more ? 0 : o.h, b: o.b, a: o.a }), U = g.userData, hip = g.children[0], base = U.tick;
    g.children[1].visible = false;
    if (more) hat(U.head, o.h - CH.HAT.length);
    if (o.f) face(U.head, o.f);
    if (o.l) hand(hip.children[2], o.l, CH.COLORS[o.c]);
    if (o.k) { const f = floor(o.k); g.add(f); U.floor = f; }
    let P = null; if (o.p && !(o.q < 0)) { P = pet(o.p, o.q === undefined ? 2 : o.q); P.position.set(-.68, P.userData.fly, .22); P.scale.setScalar(.95 * [.62, .8, 1][o.q === undefined ? 2 : o.q]); P.rotation.y = .25; g.add(P); }
    const held = o.l ? hip.children[2].children.find(x => x.userData.up) : null;
    U.tick = (dt, q) => {
      base(dt, q);
      if (held) { const r = hip.children[2].rotation; r.z = Math.max(r.z, 1.05); r.x = Math.min(r.x, -.25); held.rotation.set(-r.x, 0, -r.z, 'ZYX'); }
      if (P) { const y = P.userData.fly; P.position.y = y ? y + Math.sin(q * 2.6) * .06 : Math.abs(Math.sin(q * 4)) * .05; P.rotation.z = y ? 0 : Math.sin(q * 4) * .05; P.userData.wings.forEach(w => w.rotation.z = w.userData.s * Math.sin(q * (y ? 22 : 6)) * .3); }
      if (o.k === 4 || o.k === 5) U.floor.rotation.y = q * .4;
    };
    U.tick(.3, 0); return g;
  }

  /* 목록·물건 그림 */
  const pics = {}; let R0, S0, C0;
  function cam() { if (R0) return; R0 = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R0.setSize(200, 200); S0 = new T.Scene(); S0.add(new T.HemisphereLight(0xffffff, 0xd8c6c0, 2.2)); const d = new T.DirectionalLight(0xfff2dd, 2); d.position.set(-2, 3, 4); S0.add(d); C0 = new T.PerspectiveCamera(24, 1, .1, 90); }
  const VIEW = { bust: [[.5, 1.35, 3.5], [0, 1.14, 0]], full: [[.7, 1.3, 5.2], [0, .86, 0]], hat: [[.4, 1.7, 3.6], [0, 1.4, 0]], back: [[0, 1.3, 4.6], [0, .85, 0]], pet: [[-.5, .8, 2.9], [-.72, .42, .22]], floor: [[.2, 1.9, 3.6], [0, .22, 0]], hand: [[.9, 1.1, 4.4], [.3, .95, .1]] };
  function pic(L, view = 'bust') {
    const key = JSON.stringify([L, view]); if (pics[key]) return pics[key]; cam();
    const g = make(L), v = VIEW[view]; g.rotation.y = view === 'back' ? 2.6 : 0; S0.add(g); C0.position.set(...v[0]); C0.lookAt(...v[1]); R0.render(S0, C0); S0.remove(g); CH.free(g);
    return pics[key] = R0.domElement.toDataURL('image/webp', .9);
  }
  const SLOTS = {
    z: { n: '동물', list: CH.ZOO.map(n => [n, 0]), v: 'bust' }, c: { n: '옷 색', list: ['빨강', '주황', '노랑', '초록', '파랑', '보라', '분홍', '남색', '하양'].map(n => [n, 0]) },
    o: { n: '옷', list: CH.OUT, v: 'full' }, h: { n: '모자', list: CH.HAT.concat(HAT), v: 'hat' }, f: { n: '얼굴', list: FACE, v: 'bust' }, l: { n: '손', list: HAND, v: 'hand' },
    b: { n: '등', list: CH.BACK, v: 'back' }, p: { n: '펫', list: PET, v: 'pet' }, k: { n: '발밑', list: FLOOR, v: 'floor' }, a: { n: '효과', list: CH.AURA, v: 'full' }
  };
  const petPic = (n, t = 2) => shot('pet' + n + t, () => { const g = pet(n, t); g.scale.setScalar([1.04, 1, .92][t] * ({ 6: .84, 7: .84, 9: .86, 10: .95 }[n] || 1)); g.rotation.y = .3; if (g.userData.fly) g.position.y = .2; return g; }, [.4, .5, 1.95], [0, .27, 0]);
  /* 집·시설을 작은 그림으로 */
  function shot(key, build, pos, look = [0, .8, 0]) { if (pics[key]) return pics[key]; cam(); const g = build(); S0.add(g); C0.position.set(...pos); C0.lookAt(...look); R0.render(S0, C0); S0.remove(g); return pics[key] = R0.domElement.toDataURL('image/webp', .9); }
  return { petModel: pet, petPic, make, pic, shot, SLOTS };
})();
