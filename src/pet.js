/* 펫의 몸짓: 따라다니기, 돌아다니기, 먹기, 놀기, 씻기. 펫 화면의 작은 마당도 여기서 그림 */
const Pet = (() => {
  const T = window.THREE, B = window.Build; if (!T || !B || !window.CHX) return null;
  const { at, grp, sph, cyl, cone, tor, glow, M, low } = B, bx = B.box, PI = Math.PI, SIZE = [.86, 1.02, 1.2], turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  /* 종류마다 걷는 모습: 0 콩콩 뛰기, 1 뒤뚱뒤뚱, 2 날기, 3 미끄러지기 */
  const GAIT = [0, 0, 1, 0, 2, 2, 3, 2];
  /* 펫 한 마리. body 는 기울고 눌리는 몸, g 는 땅 위의 자리 */
  function make(k, stage = 2, big = 1) {
    const g = new T.Group(), body = new T.Group(), m = CHX.petModel(k, stage), s = SIZE[stage] * big; body.add(m); g.add(body); body.scale.setScalar(s); B.shade(g, .3 * s).position.y = .02;
    const P = { g, body, k, s, stage, fly: m.userData.fly ? .32 : 0, x: 0, z: 0, ry: 0, v: 0, ph: 0, tx: 0, tz: 0, wait: 1, trick: 0, t: 0, lean: 0, pose: '' };
    P.free = () => { g.parent && g.parent.remove(g); CH.free(m); };
    /* 한 걸음: 가려는 곳으로 speed 만큼. 걷는 모습에 맞춰 몸을 튕김 */
    P.go = (dt, x, z, speed) => { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz), step = Math.min(d, speed * dt); if (d > .03) { P.x += dx / d * step; P.z += dz / d * step; P.ry += turn(P.ry, Math.atan2(dx, dz)) * Math.min(1, dt * 10); } P.v += ((d > .03 ? speed : 0) - P.v) * Math.min(1, dt * 9); return d; };
    P.face = (dt, a) => { P.ry += turn(P.ry, a) * Math.min(1, dt * 7); };
    P.draw = (dt, q, o = {}) => {
      const run = Math.min(1, P.v / 1.6), gait = GAIT[k], sad = o.sad ? 1 : 0; P.ph += dt * (4 + P.v * 3.4) * (gait === 1 ? .8 : 1);
      let y = 0, sy = 1, rz = 0, rx = 0; const hop = Math.abs(Math.sin(P.ph)), breathe = Math.sin(q * (sad ? 1.6 : 3)) * .025;
      if (gait === 0) { y = hop * .2 * run; sy = 1 + (hop - .5) * .22 * run; rx = run * .12; } if (gait === 1) { rz = Math.sin(P.ph) * .16 * run; y = hop * .03 * run; } if (gait === 2) { y = P.fly * (sad ? .35 : 1) + Math.sin(q * 2.6) * .07; rx = run * .32; rz = Math.sin(q * 2) * .05; } if (gait === 3) { rz = Math.sin(q * 5) * .03 * (1 + run); rx = run * .1; }
      sy += breathe; if (sad) { sy -= .1; rz += Math.sin(q * 1.3) * .06; rx += .12; }
      if (P.trick > 0) { P.trick -= dt; const u = Math.max(0, P.trick) / .8; y += Math.sin(u * PI) * .42; body.rotation.y = (1 - u) * 2 * PI; if (P.trick <= 0) body.rotation.y = 0; }
      y += o.y || 0; sy *= o.sy || 1; rx += o.rx || 0; rz += o.rz || 0; g.position.set(P.x, (o.base || 0) + y * P.s, P.z); g.rotation.y = P.ry + (o.ry || 0); body.rotation.x = rx; body.rotation.z = rz; body.scale.set(P.s * (2 - sy) ** .5, P.s * sy, P.s * (2 - sy) ** .5);
      m.userData.wings.forEach(w => w.rotation.z = w.userData.s * Math.sin(q * (P.fly ? 22 : 6 + run * 14)) * (.3 + run * .2)); g.children[1].position.y = .02 - g.position.y + (o.base || 0);
    };
    return P;
  }
  /* 주인을 따라다니기: 걸으면 뒤를 쫓고, 멈추면 둘레를 돌아다니며 논다 */
  function follow(P, dt, q, h, free, sad) {
    const far = Math.hypot(h.x - P.x, h.z - P.z); if (far > 7) { P.x = h.x - .9; P.z = h.z + .2; }
    if (h.on || far > 2) { P.tx = h.x - Math.sin(h.ry) * .95 - Math.cos(h.ry) * .4; P.tz = h.z - Math.cos(h.ry) * .95 + Math.sin(h.ry) * .4; P.wait = .5; const d = Math.hypot(P.tx - P.x, P.tz - P.z); P.go(dt, P.tx, P.tz, Math.min(10, .6 + d * 4)); }
    else { const d = P.go(dt, P.tx, P.tz, sad ? .9 : 1.7); if (d < .06 && (P.wait -= dt) < 0) { if (!sad && Math.random() < .35) { P.trick = .8; P.wait = 1.6; } else { for (let i = 0; i < 8; i++) { const a = Math.random() * 2 * PI, r = .85 + Math.random() * .7, x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r * .8; if (!free || free(x, z)) { P.tx = x; P.tz = z; break; } } P.wait = .4 + Math.random() * 1.2; } } else if (d < .06) P.face(dt, Math.sin(q * .7) * .5); }
    P.draw(dt, q, { base: (h.y || .05), sad });
  }

  /* ── 펫 마당 ── */
  const scene = new T.Scene(); scene.add(new T.HemisphereLight(0xffffff, 0xc4e8b4, 1.85)); const sun = new T.DirectionalLight(0xfff0d2, 2.2); sun.position.set(-4, 8, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 22 }); scene.add(sun);
  const yard = (() => { const g = new T.Group(); at(g, cyl(), '#e9cf9a', 0, -.34, 0, [3.5, .4, 2.75]); at(g, cyl(), '#8edb84', 0, -.12, 0, [3.35, .24, 2.6]); at(g, cyl(), '#a4e698', 0, .005, .3, [1.9, .02, 1.3]); for (let i = 0; i < 15; i++) { const a = PI * .06 + i / 14 * PI * .88, x = -Math.cos(a) * 3.05, z = -Math.sin(a) * 2.3; const q = grp(g, x, 0, z, -a + PI / 2); at(q, bx(), '#ffffff', 0, .32, 0, [.2, .62, .09]); at(q, cone(), '#ffffff', 0, .68, 0, [.11, .14, .06]); at(q, bx(), '#ffffff', 0, .3, -.05, [.66, .1, .05]); }
    B.tree(g, -2.35, -1.05, 1.15, 3); B.tree(g, 2.5, -.9, .9, 2); const hs = grp(g, 1.45, 0, -1.35, -.35); at(hs, bx(), '#ffd76a', 0, .42, 0, [1.15, .84, .95]); at(hs, B.gable(.6), '#e5434f', 0, .82, 0, [1.3, .9, 1.15]); at(hs, cyl(), '#5a3a2c', 0, .34, .48, [.27, .06, .3], [PI / 2, 0, 0]); at(hs, bx(), '#5a3a2c', 0, .17, .48, [.54, .34, .06]); [[-1.2, 1.5], [1.6, 1.4], [-2.2, .6], [2.4, .5], [-.4, -1.7]].forEach(([x, z], i) => { for (let j = 0; j < 3; j++) B.bloom(g, x + Math.cos(j * 2.1) * .13, z + Math.sin(j * 2.1) * .13, B.FC[i], .8); });
    const k = B.bake(g); scene.add(k); return k; })();
  const bowl = new T.Group(), food = []; at(bowl, cyl(), '#e5434f', 0, .1, 0, [.36, .2, .36]); at(bowl, cyl(), '#ffffff', 0, .205, 0, [.31, .02, .31]); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = .055 * Math.sqrt(i) * 1.15; food.push(at(bowl, low(), ['#b5723c', '#c98a4b', '#e2a55e'][i % 3], Math.cos(a) * r, .235 + (13 - i) * .006, Math.sin(a) * r, .065)); }
  const cake = new T.Group(); at(cake, cyl(), '#ffffff', 0, .03, 0, [.34, .05, .34]); at(cake, cyl(), '#fff3dc', 0, .16, 0, [.27, .22, .27]); at(cake, cyl(), '#ff9dc2', 0, .28, 0, [.28, .06, .28]); for (let i = 0; i < 6; i++) at(cake, sph(), '#ff3f55', Math.cos(i * 1.047) * .19, .35, Math.sin(i * 1.047) * .19, .055);
  const ball = new T.Group(); at(ball, sph(), '#ffffff', 0, 0, 0, .2); [['#e5434f', 0], ['#ffc629', 1.047], ['#3f8fe0', 2.094]].forEach(([c, a]) => at(ball, tor(.14), c, 0, 0, 0, [.185, .185, .3], [0, a, 0]));
  const tub = new T.Group(); at(tub, cyl(), '#6fb8ee', 0, .2, 0, [.66, .4, .56]); at(tub, tor(.1), '#ffffff', 0, .4, 0, [.63, .53, .7], [PI / 2, 0, 0]); at(tub, cyl(), M('#bfeaff', { roughness: .1 }), 0, .35, 0, [.6, .04, .5]); const foam = []; for (let i = 0; i < 11; i++) foam.push(at(tub, sph(), '#ffffff', Math.cos(i * .571) * .46, .42, Math.sin(i * .571) * .37, .12 + (i % 3) * .03));
  const props = { bowl, cake, ball, tub }; Object.values(props).forEach(o => { o.traverse(m => { if (m.isMesh) m.castShadow = true; }); o.visible = false; scene.add(o); });
  const heartG = (() => { const s = new T.Shape(); s.moveTo(0, -.9); s.bezierCurveTo(-1.5, .1, -.9, 1.2, 0, .5); s.bezierCurveTo(.9, 1.2, 1.5, .1, 0, -.9); return new T.ExtrudeGeometry(s, { depth: .4, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 2 }); })(), starG = B.star(), dropG = low(); let bits = [];
  const bit = (geo, c, x, y, z, s, vy, o = {}) => { const m = new T.Mesh(geo, typeof c === 'string' ? glow(c, .35) : c); m.position.set(x, y, z); m.scale.setScalar(.001); scene.add(m); bits.push({ m, s, vy, vx: (Math.random() - .5) * (o.w || .5), vz: (Math.random() - .5) * .3, g: o.g || 0, life: o.life || 1.3, t: 0, spin: o.spin || 0, pull: o.pull }); };
  const hearts = (n = 5) => { for (let i = 0; i < n; i++) bit(heartG, '#ff5d8a', me.x + (Math.random() - .5) * .7, .75 * me.s + Math.random() * .3, me.z + .2, .1 + Math.random() * .05, .7 + Math.random() * .5); }, stars = (n = 6) => { for (let i = 0; i < n; i++) bit(starG, '#ffc629', me.x + (Math.random() - .5) * .8, .6 * me.s + Math.random() * .4, me.z + .1, .1, .5 + Math.random() * .6, { spin: 4 }); };
  /* 자라는 순간에 쓰는 빛 기둥, 빛 구슬, 번지는 고리 */
  const lit = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide }), beam = new T.Mesh(new T.CylinderGeometry(.75, .95, 5, 32, 1, true), lit('#fff3b8', .5)), orb = new T.Mesh(new T.SphereGeometry(1, 40, 28), lit('#fffbe6', 1)), halo = new T.Mesh(orb.geometry, lit('#ffe27a', .4)), ring = new T.Mesh(new T.TorusGeometry(1, .05, 10, 48), lit('#ffffff', .9)), glowing = [beam, orb, halo, ring]; ring.rotation.x = PI / 2; glowing.forEach(m => { m.visible = false; scene.add(m); });
  const lamps = scene.children.filter(o => o.isLight).map(o => [o, o.intensity]), dim = k => lamps.forEach(([o, v]) => o.intensity = v * k), CONF = ['#e5434f', '#ffc629', '#2fa866', '#3f8fe0', '#ff8fd0'];
  let me = null, key = '', mood = 'ok', act = null, seat = 0, still = 0, next = null, near = 1, onGrow = null;
  /* 모습 바꾸기. 자리와 방향은 그대로 */
  const swap = (k, stage) => { const old = me; me = make(k, stage, 1.55); if (old) { me.x = old.x; me.z = old.z; me.ry = old.ry; old.free(); } else { me.x = 0; me.z = .3; } scene.add(me.g); }, calm = () => { glowing.forEach(m => m.visible = false); dim(1); near = 1; };
  const grow = stage => { act = { n: 'g', t: 0, next: 0, to: stage }; Object.values(props).forEach(o => o.visible = false); me.trick = 0; me.body.rotation.y = 0; };
  /* 2초쯤 빛을 모으고, 빛 구슬 안에서 새 모습으로 바뀌어 터지듯 나옴 */
  function growing(dt, q, o, A) {
    const t = A.t, X = 0, Z = .45, ease = u => u * u * (3 - 2 * u), hold = 2.5; me.go(dt, X, Z, 2.4); if (t > .5) me.face(dt, 0); near = t < hold ? 1 - .3 * ease(Math.min(1, t / hold)) : t < 5 ? .7 : .7 + .3 * ease(Math.min(1, (t - 5) / .8)); dim(t < hold ? 1 - .5 * ease(Math.min(1, t / 1.2)) : Math.min(1, .5 + (t - hold) * 1.1));
    if (t < hold) {
      const u = Math.max(0, (t - .5) / (hold - .5)); beam.visible = true; beam.position.set(me.x, 2.4, me.z); beam.scale.set(.3 + u * .7, 1, .3 + u * .7); beam.material.opacity = .42 * u; o.y = u * .35; o.rz = Math.sin(q * (8 + u * 14)) * .05 * u; o.ry = u * u * 7;
      if ((A.next -= dt) < 0) { A.next = .07; const a = Math.random() * 2 * PI, r = 1.1 + Math.random() * .4; bit(starG, CONF[Math.floor(Math.random() * 5)], me.x + Math.cos(a) * r, .1 + Math.random() * .6, me.z + Math.sin(a) * r * .6, .07, .9, { life: .9, spin: 5, pull: 1 }); }
      const w = Math.max(0, (t - 1.5) / 1); if (w > 0) { orb.visible = halo.visible = true; const s = ease(w) * .92; [orb, halo].forEach(m => m.position.set(me.x, .55 * me.s, me.z)); orb.scale.setScalar(s); halo.scale.setScalar(s * 1.25 + Math.sin(q * 9) * .03); orb.material.opacity = Math.min(1, w * 2); halo.material.opacity = .4; }
    } else {
      if (!A.done) { A.done = 1; swap(me.k, A.to); me.ry = 0; ring.visible = true; for (let i = 0; i < 26; i++) bit(i % 3 ? starG : low(), CONF[i % 5], me.x, .75, me.z, .06 + Math.random() * .05, 2 + Math.random() * 1.8, { g: 4.2, life: 1.7, w: 4.5, spin: 6 }); hearts(6); if (onGrow) onGrow(A.to); }
      const v = t - hold, f = Math.min(1, v / .45), k = Math.min(1, v / .7), pop = 1 + Math.sin(k * PI * 2.5) * .28 * (1 - k); [orb, halo].forEach(m => { m.scale.setScalar(.92 + f * .9); m.material.opacity = (1 - f) * (m === orb ? 1 : .4); m.visible = f < 1; }); beam.material.opacity = .42 * Math.max(0, 1 - v / 1.1); beam.visible = v < 1.1;
      ring.position.set(me.x, .08, me.z); ring.scale.setScalar(.4 + v * 2.6); ring.material.opacity = Math.max(0, .9 - v * 1.1); ring.visible = v < .8; o.sy = pop; o.y = .35 * Math.max(0, 1 - v * 2); if (v > .8 && !A.spin) { A.spin = 1; me.trick = .8; } if (v > 1.9 && A.spin === 1) { A.spin = 2; me.trick = .8; hearts(4); } o.ry = Math.sin(v * 1.6) * .5; if (t > 5.8) { act = null; calm(); }
    }
  }
  /* 지금 보여 줄 펫과 기분 */
  function set(k, stage, m) { const q = k + ':' + stage; mood = m; if (q === key) return; const grew = me && key.split(':')[0] === String(k) && stage > me.stage; key = q; if (grew) { next = stage; return; } next = null; calm(); swap(k, stage); act = null; Object.values(props).forEach(o => o.visible = false); }
  const sadNow = () => ['sick', 'warn', 'hungry', 'bored', 'dirty'].includes(mood);
  /* f 먹이, c 케이크, p 공놀이, w 목욕, h 치료, l 쓰다듬기 */
  function play(n) { if (!me || act && act.n === 'g') return; Object.values(props).forEach(o => o.visible = false); act = { n, t: 0, k: 0, next: 0, ate: 0 }; me.trick = 0; me.body.rotation.y = 0; food.forEach(f => f.visible = true); if (n === 'p') { ball.position.set(1.3, 2.2, .5); act.b = { x: 1.3, z: .5, y: 2.2, vy: 0, vx: -.6, vz: 0 }; } }
  const pop = (o, t, x, y, z) => { o.visible = true; const u = Math.min(1, t * 2.6), b = Math.abs(Math.cos(u * PI * 1.5)) * (1 - u); o.position.set(x, y + b * 1.3, z); o.scale.setScalar(Math.min(1, t * 5) * 1.15); }, bye = (o, u) => { o.scale.setScalar(Math.max(.001, 1.15 * (1 - u))); if (u >= 1) o.visible = false; };
  function tick(dt, q, ctl = {}) {
    yard.userData.ticks.forEach(o => o.userData.live(o, q)); bits = bits.filter(b => { b.t += dt; b.vy -= b.g * dt; b.m.position.x += b.vx * dt; b.m.position.y += b.vy * dt; b.m.position.z += b.vz * dt; b.m.rotation.z += b.spin * dt; if (b.pull && me) { b.m.position.x += (me.x - b.m.position.x) * dt * 3; b.m.position.z += (me.z - b.m.position.z) * dt * 3; } const u = b.t / b.life; b.m.scale.setScalar(Math.max(.001, b.s * Math.min(1, u * 6) * (u > .7 ? (1 - u) / .3 : 1))); if (u < 1) return true; scene.remove(b.m); return false; });
    if (!me) return; if (!act && next !== null) { const s = next; next = null; grow(s); } const o = {}, A = act; if (A) A.t += dt;
    if (A && A.n === 'g') growing(dt, q, o, A);
    else if (mood === 'cen' || mood === 'rest') { me.go(dt, .2, .4, 1); me.face(dt, .5); o.sy = .82; o.rx = .1; if ((seat += dt) > 1.6) { seat = 0; bit(dropG, '#bcd4ff', me.x + .3, .8 * me.s, me.z, .07, .4, { life: 1.8, w: .2 }); } }
    else if (A && (A.n === 'f' || A.n === 'c')) {
      const p = A.n === 'f' ? bowl : cake, X = .62, Z = .75; if (A.t < 6) pop(p, A.t, X, .01, Z); const d = A.t > .5 ? me.go(dt, X - .62 * me.s, Z, 2.6) : 9;
      if (d < .08 || A.k) { A.k = 1; A.ate += dt; me.face(dt, PI / 2); const c = Math.sin(A.ate * 15); if (A.ate < 3) { o.rx = .38 + c * .2; o.sy = 1 + c * .05; if ((A.next -= dt) < 0) { A.next = .22; const n = Math.floor(A.ate / 3 * food.length); food.forEach((f, i) => f.visible = i >= n || A.n === 'c'); if (A.n === 'c') cake.children.forEach((m, i) => { if (i > 1) m.visible = i > 1 + Math.floor(A.ate / 3 * 8); }); for (let i = 0; i < 2; i++) bit(dropG, A.n === 'f' ? '#c98a4b' : '#ff9dc2', X, .4, Z, .035, 1.1, { g: 5, life: .6, w: 1.6 }); } } else { if (!A.done) { A.done = 1; me.trick = .8; hearts(7); } me.face(dt, .2); if (A.ate > 3.6) bye(p, (A.ate - 3.6) * 2); if (A.ate > 4.4) { p.visible = false; cake.children.forEach(m => m.visible = true); act = null; } } }
    } else if (A && A.n === 'p') {
      const b = A.b; ball.visible = true; ball.scale.setScalar(1.1); b.vy -= 9 * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; if (b.y < .23) { b.y = .23; b.vy = Math.abs(b.vy) * .62; } if (Math.abs(b.x) > 2.1) { b.vx = -Math.sign(b.x) * Math.abs(b.vx); b.x = Math.sign(b.x) * 2.1; } if (b.z > 1.4 || b.z < -.7) { b.vz *= -1; b.z = Math.max(-.7, Math.min(1.4, b.z)); } ball.position.set(b.x, b.y, b.z); ball.rotation.x += b.vz * dt * 4; ball.rotation.z -= b.vx * dt * 4;
      const d = me.go(dt, b.x, b.z, 3.1); if (d < .42 * me.s && b.y < .9 && A.t > A.next) { A.next = A.t + .55; A.k++; const a = Math.random() * 2 * PI; b.vx = (b.x > 0 ? -1 : 1) * (1.2 + Math.random()); b.vz = Math.sin(a) * 1.1; b.vy = 4.2 + Math.random(); me.trick = me.trick > 0 ? me.trick : A.k % 2 ? .8 : 0; stars(3); }
      if (A.t > 6.5) { bye(ball, (A.t - 6.5) * 2); if (!A.done) { A.done = 1; hearts(6); } if (A.t > 7.1) act = null; }
    } else if (A && A.n === 'w') {
      if (A.t < 4.6) pop(tub, A.t, 0, .01, .55); const d = A.k ? 0 : A.t > .5 ? me.go(dt, 0, .56, 2.4) : 9; if (d < .3) A.k = 1;
      if (A.k && A.t < 4.6) { me.x += (0 - me.x) * dt * 8; me.z += (.55 - me.z) * dt * 8; me.face(dt, Math.sin(q * 3) * .7); o.base = .26; o.rz = Math.sin(q * 16) * .1; foam.forEach((f, i) => f.position.y = .42 + Math.sin(q * 5 + i) * .05); if ((A.next -= dt) < 0) { A.next = .1; bit(sph(), M('#e6f8ff', { transparent: true, opacity: .75, roughness: .05 }), (Math.random() - .5) * 1.1, .6, .55 + (Math.random() - .5) * .6, .05 + Math.random() * .08, .6 + Math.random() * .7, { life: 1.6 }); } }
      if (A.t >= 4.6) { bye(tub, (A.t - 4.6) * 2.2); o.rz = A.t < 5.4 ? Math.sin(q * 42) * .22 : 0; if (!A.done) { A.done = 1; stars(10); for (let i = 0; i < 10; i++) bit(dropG, '#9fdcff', me.x, .7, me.z, .04, 1.6, { g: 6, life: .7, w: 3 }); } if (A.t > 6) act = null; }
    } else if (A && (A.n === 'h' || A.n === 'l')) { me.face(dt, 0); o.sy = 1 + Math.sin(A.t * 14) * .1 * Math.max(0, 1 - A.t); if (!A.done) { A.done = 1; hearts(A.n === 'h' ? 10 : 4); if (A.n === 'h') stars(8); me.trick = A.n === 'h' ? .8 : 0; } if (A.t > 1.4) act = null; }
    else if (mood === 'sick') { me.go(dt, -.2, .5, .6); me.face(dt, .3); o.sy = .84; o.sad = 1; }
    else { const sad = sadNow(); if (mood === 'hungry') { bowl.visible = true; bowl.scale.setScalar(1.15); bowl.position.set(.95, .01, .75); food.forEach(f => f.visible = false); } else if (bowl.visible) bowl.visible = false;
      const d = me.go(dt, me.tx, me.tz, sad ? 1 : 1.9); if (d < .06) { me.face(dt, mood === 'hungry' ? 1.1 : Math.sin(q * .6) * .35); if ((me.wait -= dt) < 0) { if (!sad && Math.random() < .45) { me.trick = .8; me.wait = 1.8; if (mood === 'joy') hearts(4); } else if (mood === 'hungry') { me.tx = .35; me.tz = .75; me.wait = 3; } else { me.tx = (Math.random() - .5) * 3; me.tz = -.4 + Math.random() * 1.7; me.wait = 1 + Math.random() * 2; } } } o.sad = sad; }
    me.draw(dt, q, o);
  }
  /* 이미 자란 펫의 자라던 순간을 다시 보기 */
  const again = () => { if (!me || act || !me.stage) return; const s = me.stage; swap(me.k, s - 1); grow(s); };
  return { make, follow, scene, set, play, tick, again, set onGrow(f) { onGrow = f; }, get near() { return near; }, get busy() { return !!act; }, get spot() { return me && { x: me.x, z: me.z, y: me.g.position.y, act: act && act.n, shown: Object.keys(props).filter(k => props[k].visible), food: food.filter(f => f.visible).length }; } };
})();
