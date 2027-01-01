/* 섬에서 걸을 수 있는 곳과 길 찾기. 그림과 상관없는 계산만 해서 test/walk.test.js 로 검사한다 */
const Walk = (() => {
  const Q = .5; // 한 칸 크기
  /* 시설이 막는 자리: [왼쪽, 오른쪽, 뒤, 앞] (시설 가운데 기준) */
  const BLOCK = {
    vault: [[-2.6, 2.6, -1.9, 2.2]], shop: [[-2, 2, -1.5, 2]], gift: [[-2, 2, -1.6, 1.8]], bank: [[-2.3, 2.3, -1.7, 1.9]], fountain: [[-2.3, 2.3, -1.4, 1.4], [-1.4, 1.4, -2.3, 2.3], [-1.9, 1.9, -1.9, 1.9]],
    playground: [[-2.9, 1.4, -.9, .9], [.5, 3, -2, -.6], [.3, 2.5, 1.1, 1.7]], track: [[-5.4, 5.4, -7.1, -4.6], [5.5, 5.9, -.8, .8], [-5.9, -5.5, -.8, .8]],
    arcade: [[-3, 3, -2.7, 2.6]], quiz: [[-3, 3, -2.3, -1.4], [-2.2, 2.2, .1, .9]], pond: [[-3.4, 3.4, -1.6, 1.6], [-2.4, 2.4, -2.2, 2.2]],
    camp: [[-3, -.6, -2, .5], [.6, 3, -2, .5], [-.5, .5, .4, 1.4]], library: [[-2.3, 2.3, -1.8, 2.1]], wheel: [[-2.6, 2.6, -1.6, 1.6]]
  };
  /* 시설 앞에 서는 자리까지의 거리 */
  const FRONT = { vault: 3.2, shop: 3, gift: 3, bank: 3.1, fountain: 3.2, playground: 3.2, track: 5.1, arcade: 3.6, quiz: 3.8, pond: 3.2, camp: 3, library: 3.1, wheel: 2.6 };

  /* 막힌 칸 지도(wall)만 있으면 되는 길 찾기. 마을과 집 안이 함께 씀 */
  function grid(W, H, Q, wall) {
    const w = 2 * W + 1, h = 2 * H + 1, id = (i, j) => (j + H) * w + i + W, cx = x => Math.round(x / Q), inside = (i, j) => i >= -W && i <= W && j >= -H && j <= H;
    const open = (i, j) => inside(i, j) && !wall[id(i, j)], free = (x, z) => open(cx(x), cx(z));
    /* 막힌 곳을 누르면 가장 가까운 빈 곳으로 */
    function snap(x, z) {
      const a = Math.max(-W, Math.min(W, cx(x))), b = Math.max(-H, Math.min(H, cx(z))); if (open(a, b)) return [x, z];
      let best = null, bd = 1e9; for (let r = 1; r < Math.max(w, h) && (!best || r * r <= bd); r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r || !open(a + i, b + j)) continue; const d = i * i + j * j; if (d < bd) { bd = d; best = [(a + i) * Q, (b + j) * Q]; } }
      return best;
    }
    /* 두 점 사이가 뚫려 있는지 */
    function clear(x1, z1, x2, z2) { const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / .2) || 1; for (let k = 0; k <= n; k++) if (!free(x1 + (x2 - x1) * k / n, z1 + (z2 - z1) * k / n)) return false; return true; }
    function path(x1, z1, x2, z2) {
      const S = snap(x1, z1), E = snap(x2, z2); if (!S || !E) return []; if (clear(S[0], S[1], E[0], E[1])) return [E];
      const si = cx(S[0]), sj = cx(S[1]), ei = cx(E[0]), ej = cx(E[1]), g = new Float32Array(w * h).fill(1e9), from = new Int32Array(w * h).fill(-1), done = new Uint8Array(w * h), heap = [];
      const est = (i, j) => { const a = Math.abs(i - ei), b = Math.abs(j - ej); return Math.max(a, b) + .414 * Math.min(a, b); };
      const push = e => { let k = heap.push(e) - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
      const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[k][0] <= heap[c][0]) break; [heap[c], heap[k]] = [heap[k], heap[c]]; k = c; } } return t; };
      const s = id(si, sj), e = id(ei, ej); g[s] = 0; push([est(si, sj), si, sj]); let near = s, nd = est(si, sj);
      while (heap.length) {
        const [, i, j] = pop(), c = id(i, j); if (done[c]) continue; done[c] = 1; const q = est(i, j); if (q < nd) { nd = q; near = c; } if (c === e) break;
        for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b || !open(i + a, j + b) || (a && b && (!open(i + a, j) || !open(i, j + b)))) continue; const n = id(i + a, j + b), v = g[c] + (a && b ? 1.414 : 1); if (v < g[n]) { g[n] = v; from[n] = c; push([v + est(i + a, j + b), i + a, j + b]); } }
      }
      const raw = []; for (let c = near; c !== -1; c = from[c]) raw.push([(c % w - W) * Q, (Math.floor(c / w) - H) * Q]); raw.reverse(); if (near === e) raw[raw.length - 1] = E;
      const out = []; let k = 0, at = S; while (k < raw.length - 1) { let m = raw.length - 1; while (m > k + 1 && !clear(at[0], at[1], raw[m][0], raw[m][1])) m--; k = m; at = raw[m]; out.push(at); } return out;
    }
    return { free, snap, path, clear };
  }
  /* 집 안: 가로 W, 세로 D 인 방에 가구가 놓인 자리를 막음 */
  function room(W, D, boxes, ok) {
    const q = .25, a = Math.ceil(W / 2 / q), b = Math.ceil(D / 2 / q), w = 2 * a + 1, wall = new Uint8Array(w * (2 * b + 1)), R = .34;
    for (let j = -b; j <= b; j++) for (let i = -a; i <= a; i++) { const x = i * q, z = j * q; if (Math.abs(x) > W / 2 - .4 || z < -D / 2 + .3 || z > D / 2 - .25 || ok && !ok(x, z) || boxes.some(o => Math.abs(x - o.x) < o.w / 2 + R - .1 && Math.abs(z - o.z) < o.d / 2 + R - .12)) wall[(j + b) * w + i + a] = 1; }
    return grid(a, b, q, wall);
  }
  function make({ rx, rz, lots, fences, places, built, trees }) {
    const W = Math.ceil((rx + 9) / Q), H = Math.ceil((rz + 9) / Q), w = 2 * W + 1, h = 2 * H + 1, wall = new Uint8Array(w * h);
    const id = (i, j) => (j + H) * w + i + W, cx = x => Math.round(x / Q), inside = (i, j) => i >= -W && i <= W && j >= -H && j <= H;
    const box = (l, r, b, f) => { for (let j = Math.ceil(b / Q); j <= f / Q; j++) for (let i = Math.ceil(l / Q); i <= r / Q; i++) if (inside(i, j)) wall[id(i, j)] = 1; };
    for (let j = -H; j <= H; j++) for (let i = -W; i <= W; i++) if (Math.hypot(i * Q / (rx + 4.6), j * Q / (rz + 4.8)) > 1) wall[id(i, j)] = 1; // 풀밭 밖
    lots.forEach(([x, z], n) => {
      box(x - 1.9, x + 1.9, z - 2.4, z + .6);
      if (fences[n]) { box(x - 2.95, x + 2.95, z - 2.75, z - 2.25); box(x - 2.95, x - 2.45, z - 2.5, z + 2.5); box(x + 2.45, x + 2.95, z - 2.5, z + 2.5); box(x - 2.95, x - .8, z + 2.25, z + 2.75); box(x + .8, x + 2.95, z + 2.25, z + 2.75); }
    });
    for (const k in places) if (k === 'vault' || k === 'shop' || k === 'gift' || k === 'bank' || built.includes(k)) BLOCK[k].forEach(b => box(places[k].x + b[0], places[k].x + b[1], places[k].z + b[2], places[k].z + b[3]));
    trees.forEach(([x, z]) => box(x - .45, x + .45, z - .45, z + .45));

    return grid(W, H, Q, wall);
  }
  return { make, room, FRONT };
})();
if (typeof module !== 'undefined') module.exports = Walk;
