/* 길 찾기 검사: 모든 집과 시설 앞까지 걸어갈 수 있고, 벽을 뚫고 지나가지 않는지 */
const Walk = require('../src/walk.js'), assert = require('assert'), fs = require('fs');
const P = {}; for (const m of fs.readFileSync(__dirname + '/../src/build.js', 'utf8').matchAll(/^\s+(\w+): \{ x: (-?[\d.]+), z: (-?[\d.]+), r: ([\d.]+)/gm)) P[m[1]] = { x: +m[2], z: +m[3], r: +m[4] };
assert.equal(Object.keys(P).length, 12);
const slots = 30, k = Math.max(1, slots * 6.9 / 172); let count = 0;
for (const n of [24, 30]) for (const built of [[], Object.keys(P)]) for (const fence of [0, 1]) {
  const q = Math.max(1, n * 6.9 / 172), rx = 31 * q, rz = 23.5 * q, lots = Array.from({ length: n }, (x, i) => { const a = i / n * 2 * Math.PI; return [Math.cos(a) * rx, Math.sin(a) * rz]; });
  const G = Walk.make({ rx, rz, lots, fences: lots.map(() => fence), places: P, built, trees: [[-12, 1], [10, -14]] }), start = [lots[0][0], lots[0][1] + 3.6];
  const goals = lots.map(l => [l[0], l[1] + 3.6]).concat(Object.entries(P).map(([id, p]) => [p.x, p.z + Walk.FRONT[id]]));
  for (const g of goals) { const t = Date.now(), way = G.path(...start, ...g), end = way[way.length - 1]; assert(Math.hypot(end[0] - g[0], end[1] - g[1]) < .9, `${g} 에 못 감: ${end}`); let at = G.snap(...start); for (const p of way) { assert(G.clear(at[0], at[1], p[0], p[1]), '벽을 지나감'); at = p; } assert(Date.now() - t < 250, '너무 느림'); count++; }
  const sea = G.path(0, 5, 500, 500); assert(sea.every(p => G.free(...p)), '바다로 나감'); const inHouse = G.path(0, 5, lots[5][0], lots[5][1] - 1); assert(G.free(...inHouse[inHouse.length - 1]));
}
console.log('길 찾기 검사 통과,', count, '곳');
