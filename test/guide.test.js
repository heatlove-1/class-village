/* 안내 주민 검사: 어떤 상황에서도 모든 대사가 제대로 나오고, 단추가 진짜 있는 기능을 가리키는지 */
const G = require('../src/guide.js'), assert = require('assert'), fs = require('fs'), app = fs.readFileSync(__dirname + '/../src/app.js', 'utf8');
const P = [['fountain', '분수 광장'], ['playground', '놀이터'], ['track', '운동장'], ['arcade', '게임장'], ['quiz', '퀴즈 무대'], ['pond', '연못 공원'], ['camp', '캠핑장'], ['library', '도서관'], ['wheel', '대관람차']].map(([id, name], i) => ({ id, name, cost: 300 * (i + 1) }));
const base = { town: '무지개 마을', treasury: 3000, fund: 100, need: 3, places: P, orders: [], items: [{ stock: 2 }], tasks: [{ state: '' }], town_: [{ no: 2, name: '구름', bday: true }], giftMax: 30, me: { no: 1, gifts: [], name: '달빛용', wallet: 30, basic: 20, job: null } };
let lines = 0;
for (const built of [[], ['fountain', 'track'], P.map(p => p.id)]) for (const target of ['', 'track', 'arcade']) for (const o of [{}, { fund: 99999, tasks: [], items: [] }, { me: { ...base.me, job: { name: '매점 주인', pay: 40, shop: true } }, shop: { waiting: [1] } }, { tasks: [{ state: '다시' }] }, { tasks: [], orders: [1] }]) {
  const S = { ...base, built, target, ...o }, L = G.list(S);
  assert.equal(L.length, 5 + built.filter(b => b !== 'fountain').length); assert.equal(new Set(L.map(x => x.place + x.dx)).size, L.length, '같은 자리에 둘이 섬');
  for (const { id } of L) for (let i = -1; i < G.WHO[id].ask.length; i++) {
    const s = G.say(S, id, i); lines++; assert(s.text && !/undefined|NaN|null|\[object/.test(s.text), id + i + s.text); assert(s.text.length < 130, '너무 긺: ' + s.text);
    if (s.act) { assert(new RegExp(`[ {,]${s.act[1]}: `).test(app), '없는 단추 ' + s.act[1]); }
  }
}
assert.equal(new Set(Object.values(G.WHO).map(w => w.look.z)).size, 12, '십이지가 모두 있음');
const S = { ...base, built: ['fountain'], target: 'track' };
for (const id of ['build']) for (const i of [-1, 1]) console.log(G.say(S, id, i).text);
console.log('안내 주민 검사 통과,', lines, '마디');
