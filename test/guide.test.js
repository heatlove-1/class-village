/* 안내 주민 검사: 어떤 상황에서도 모든 대사가 제대로 나오고, 단추가 진짜 있는 기능을 가리키는지 */
const G = require('../src/guide.js'), assert = require('assert'), fs = require('fs'), app = fs.readFileSync(__dirname + '/../src/app.js', 'utf8');
const P = [['fountain', '분수 광장'], ['playground', '놀이터'], ['track', '운동장'], ['arcade', '게임장'], ['quiz', '퀴즈 무대'], ['pond', '연못 공원'], ['camp', '캠핑장'], ['library', '도서관'], ['wheel', '대관람차']].map(([id, name], i) => ({ id, name, cost: 300 * (i + 1) }));
const base = { town: '무지개 마을', treasury: 3000, fund: 100, need: 3, places: P, orders: [], items: [{ stock: 2 }], tasks: [{ state: '' }], town_: [{ no: 2, name: '구름', bday: true }], giftMax: 30, me: { no: 1, gifts: [], name: '달빛용', wallet: 30, basic: 20, job: null } };
let lines = 0;
for (const built of [[], ['fountain', 'track'], P.map(p => p.id)]) for (const target of ['', 'track', 'arcade']) for (const o of [{}, { fund: 99999, tasks: [], items: [] }, { me: { ...base.me, job: { name: '매점 주인', pay: 40, shop: true } }, shop: { waiting: [1] } }, { tasks: [{ state: '다시' }] }, { tasks: [], orders: [1] }]) {
  const S = { ...base, built, target, ...o }, L = G.list(S);
  assert.equal(L.length, 6 + built.filter(b => b !== 'fountain').length); assert.equal(new Set(L.map(x => x.place + x.dx)).size, L.length, '같은 자리에 둘이 섬');
  for (const { id } of L) for (let i = -1; i < G.WHO[id].ask.length; i++) {
    const s = G.say(S, id, i); lines++; assert(s.text && !/undefined|NaN|null|\[object/.test(s.text), id + i + s.text); assert(s.text.length < 130, '너무 긺: ' + s.text);
    if (s.act) { assert(new RegExp(`[ {,]${s.act[1]}: `).test(app), '없는 단추 ' + s.act[1]); }
  }
}
/* 선생님: 켜면 한 명 늘고, 한마디와 대답이 나옴. 없는 시설을 고르면 분수 광장 */
{ const T = { on: true, name: '사과쌤', look: { z: 6 }, say: '', place: 'library' }, S = { ...base, built: ['fountain'], target: 'track', rules: [], teacher: T }, L = G.list(S), t = L.find(x => x.id === 'teacher'); assert.equal(t.place, 'fountain'); assert(t.big > 1.3); assert.equal(G.list({ ...S, teacher: { ...T, on: false } }).length, L.length - 1); assert.equal(G.list({ ...S, teacher: null }).length, L.length - 1);
  assert.equal(G.say({ ...S, teacher: { ...T, say: '내일은 체육복!' } }, 'teacher').text, '내일은 체육복!'); for (let i = -1; i < 3; i++) { const s = G.say(S, 'teacher', i); assert(s.text && !/undefined|null/.test(s.text)); if (s.act) assert(new RegExp(`[ {,]${s.act[1]}: `).test(app)); } }
assert.equal(new Set(Object.values(G.WHO).map(w => w.look.z)).size, 12, '십이지가 모두 있음');
const S = { ...base, built: ['fountain'], target: 'track' };
for (const id of ['build']) for (const i of [-1, 1]) console.log(G.say(S, id, i).text);
console.log('안내 주민 검사 통과,', lines, '마디');

/* 기관마다 배우기: 모든 기관에 있고, 은행이나 세금이 꺼져 있어도 글이 온전하고, 문제의 답이 맞는 번호인지 */
{ const Learn = require('../src/learn.js'); let pages = 0; for (const id of ['bank', 'vault', 'shop', 'gift', ...P.map(p => p.id)]) assert(Learn.has(id), id + ' 배우기가 없음');
  for (const o of [{}, { payDay: '수', bank: { on: true, rate: 3, bonus: 15, weeks: 8, big: 100 }, tax: { rate: 10, free: 20 } }]) for (const id in Learn.ALL) for (const [name, pg, q] of Learn.topics({ ...base, ...o }, id)) { assert(pg.length >= 2 && name); pg.forEach(x => { pages++; const all = JSON.stringify(x); assert(x.t && (x.s || x.list), id + name); assert(!/undefined|NaN|null|\[object/.test(all), id + all); assert(x.s.length < 130, '너무 긺: ' + x.s); if (x.sum) { const [a, op, b, , c] = x.sum; assert.equal(op === '+' ? +a[1] + +b[1] : +a[1] - +b[1], +c[1], '계산이 틀림 ' + all); } }); assert.equal(q[1].length, 3); assert(q[2] >= 0 && q[2] < 3 && q[3]); }
  console.log('배우기 검사 통과,', pages, '쪽'); }
