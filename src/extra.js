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
  const PET = [['없음', 0], ['병아리', 80], ['거북이', 90], ['아기 고양이', 120], ['꿀벌', 120], ['꼬마 유령', 140], ['꼬마 로봇', 180], ['아기 용', 250]];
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
  function pet(n) {
    const g = new T.Group(); let fly = 0; const wings = [];
    const wing = (c, x, y, z, w, h, o) => [-1, 1].forEach(s => { const q = new T.Group(); q.position.set(s * x, y, z); add(q, S(), c, [s * w * .8, h * .3, 0], [w, h, .015], [0, 0, s * -.5], o); q.userData.s = s; g.add(q); wings.push(q); });
    if (n === 1) { add(g, S(), '#ffe14a', [0, .17, 0], [.16, .15, .16]); add(g, S(), '#ffe14a', [0, .36, .02], .125); add(g, K(), '#ff9a2e', [0, .345, .15], [.035, .07, .03], [1.571, 0, 0]); eyes(g, .05, .38, .13, .02); wing('#ffd02a', .13, .18, 0, .05, .08); [-.05, .05].forEach(x => add(g, S(), '#ff9a2e', [x, .02, .05], [.04, .018, .06])); }
    if (n === 2) { add(g, G('dome', () => new T.SphereGeometry(1, 26, 12, 0, 6.2832, 0, 1.571)), '#3f9d5a', [0, .1, -.03], [.22, .19, .24]); [[0, .27, -.03], [.11, .22, .02], [-.11, .22, .02], [0, .22, -.17]].forEach(p => add(g, S(), '#6fd08a', p, [.055, .025, .055], [0, 0, 0], { flat: 1 })); add(g, S(), '#a5e06a', [0, .2, .26], [.1, .095, .1]); eyes(g, .045, .22, .345, .018); [[-.16, .12], [.16, .12], [-.16, -.16], [.16, -.16]].forEach(([x, z]) => add(g, S(), '#a5e06a', [x, .06, z], [.06, .06, .075])); add(g, C(), '#e8f3b8', [0, .1, -.03], [.2, .04, .22]); }
    if (n === 3) { add(g, S(), '#ffb866', [0, .16, -.05], [.14, .13, .18]); add(g, S(), '#ffb866', [0, .33, .08], [.155, .135, .135]); [-1, 1].forEach(s => { add(g, K(), '#ffb866', [s * .09, .465, .07], [.055, .1, .04], [0, 0, s * -.25]); add(g, K(), '#ff9dbb', [s * .09, .458, .085], [.03, .06, .03], [0, 0, s * -.25], { flat: 1 }); add(g, S(), '#ffffff', [s * .07, .03, .06], [.045, .04, .06]); }); add(g, S(), '#ffffff', [0, .295, .185], [.065, .045, .04], [0, 0, 0], { flat: 1 }); add(g, S(), '#ff7b95', [0, .315, .225], [.018, .013, .013], [0, 0, 0], { flat: 1 }); eyes(g, .065, .35, .2, .022); add(g, G('tail', () => tor(.22, 3.4)), '#ffb866', [.02, .28, -.24], .1, [0, 1.571, .4]); }
    if (n === 4) { fly = .45; add(g, S(), '#ffd23e', [0, 0, 0], [.14, .135, .19]); [-.06, .05].forEach(z => add(g, C(), '#3a2a2c', [0, 0, z], [.143, .045, .138], [1.571, 0, 0], { flat: 1 })); add(g, S(), '#ffe27a', [0, .02, .19], .105); eyes(g, .045, .04, .28, .02); [-1, 1].forEach(s => { add(g, C(), '#3a2a2c', [s * .04, .14, .2], [.008, .1, .008], [0, 0, s * -.3], { flat: 1 }); add(g, S(), '#3a2a2c', [s * .06, .19, .2], .02, [0, 0, 0], { flat: 1 }); }); wing('#dff6ff', .07, .12, 0, .09, .14, { m: { transparent: true, opacity: .75 } }); }
    if (n === 5) { fly = .55; add(g, S(), '#f4f2ff', [0, .1, 0], [.17, .19, .16]); add(g, C(), '#f4f2ff', [0, 0, 0], [.17, .2, .16]); for (let i = 0; i < 6; i++) add(g, S(), '#f4f2ff', [Math.cos(i * 1.047) * .12, -.11, Math.sin(i * 1.047) * .11], .058); eyes(g, .06, .12, .15, .026); add(g, S(), '#5b4a7a', [0, .05, .158], [.02, .026, .01], [0, 0, 0], { flat: 1 }); [-1, 1].forEach(s => add(g, S(), '#ffb3cf', [s * .1, .065, .14], [.03, .018, .01], [0, 0, 0], { flat: 1 })); wing('#f4f2ff', .15, .02, .03, .045, .05); }
    if (n === 6) { const b = G('box', () => shape(s => { const r = .3, a = .7; s.absarc(a, a, r, 0, 1.571); s.absarc(-a, a, r, 1.571, 3.142); s.absarc(-a, -a, r, 3.142, 4.712); s.absarc(a, -a, r, 4.712, 6.283); }, 1.7)); add(g, b, '#8fd3f0', [0, .2, 0], [.13, .11, .1]); add(g, b, '#d7f2ff', [0, .43, 0], [.17, .12, .12]); add(g, b, '#28375e', [0, .43, .09], [.13, .08, .03], [0, 0, 0], { flat: 1 }); [-1, 1].forEach(s => { add(g, S(), '#6dffd9', [s * .055, .44, .125], [.024, .032, .01], [0, 0, 0], { flat: 1, m: { emissive: '#3dffc8', emissiveIntensity: .8 } }); add(g, C(), '#5b7aa8', [s * .08, .05, 0], [.035, .1, .045]); add(g, S(), '#5b7aa8', [s * .19, .22, 0], [.035, .07, .04]); }); add(g, C(), '#5b7aa8', [0, .6, 0], [.01, .12, .01]); add(g, S(), '#ff5d6c', [0, .67, 0], .035); add(g, He(), '#ff5d8a', [0, .22, .105], .04, [0, 0, 0], { flat: 1 }); }
    if (n === 7) { fly = .5; add(g, S(), '#8d6bff', [0, 0, -.02], [.14, .16, .14]); add(g, S(), '#efe4ff', [0, -.02, .075], [.09, .115, .06], [0, 0, 0], { flat: 1 }); add(g, S(), '#8d6bff', [0, .24, .03], [.155, .135, .14]); add(g, S(), '#b9a3ff', [0, .2, .15], [.08, .055, .055]); eyes(g, .07, .27, .14, .026); [-1, 1].forEach(s => { add(g, K(), '#ffd23e', [s * .07, .4, 0], [.026, .1, .026], [0, 0, s * -.25]); add(g, S(), '#8d6bff', [s * .08, -.15, .04], [.045, .035, .06]); }); add(g, K(), '#8d6bff', [0, -.1, -.2], [.06, .24, .06], [-2, 0, 0]); wing('#ffb3e6', .1, .06, -.1, .1, .13); }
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
    let P = null; if (o.p && !(o.q < 0)) { P = pet(o.p); P.position.set(-.68, P.userData.fly, .22); P.scale.setScalar(.95 * [.62, .8, 1][o.q === undefined ? 2 : o.q]); P.rotation.y = .25; g.add(P); }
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
  const petPic = n => shot('pet' + n, () => { const g = pet(n); if (g.userData.fly) g.position.y = .2; return g; }, [.4, .5, 1.95], [0, .27, 0]);
  /* 집·시설을 작은 그림으로 */
  function shot(key, build, pos, look = [0, .8, 0]) { if (pics[key]) return pics[key]; cam(); const g = build(); S0.add(g); C0.position.set(...pos); C0.lookAt(...look); R0.render(S0, C0); S0.remove(g); return pics[key] = R0.domElement.toDataURL('image/webp', .9); }
  return { petModel: pet, petPic, make, pic, shot, SLOTS };
})();
