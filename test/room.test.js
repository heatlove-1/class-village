/* 집 안 검사: 가구 값표가 서버와 같은지, 겹치지 않게 놓이는지, 어디든 걸어갈 수 있는지 */
const fs = require('fs'), vm = require('vm'), assert = require('assert'), R = require('../src/room.js'), W = require('../src/walk.js');
const c = vm.createContext({}); vm.runInContext(fs.readFileSync(__dirname + '/../install/Code.gs', 'utf8'), c); const I = c.INSIDE, src = fs.readFileSync(__dirname + '/../src/room.js', 'utf8');
assert.deepEqual([...I.Q], R.ITEMS.map(x => x[1])); assert.deepEqual([...I.A], R.PAPER.map(x => x[1])); assert.deepEqual([...I.B], R.FLOOR.map(x => x[1])); assert.deepEqual([...I.C], R.SIZE.map(x => x[1]));
assert.equal(src.split('const MAKE = [')[1].split('\n  ];')[0].split(/\n    g => /).length - 1, R.ITEMS.length, '가구 모형 수');
const b = fs.readFileSync(__dirname + '/../src/build.js', 'utf8'), slots = vm.runInNewContext('(()=>{' + b.match(/  const nm = [\s\S]*?const SLOTS = .*?\n/)[0] + ';return SLOTS})()'); for (const k in slots) assert.equal(slots[k].list.length, c.HOUSE[k].length, '집 꾸미기 수 ' + k); assert.equal(Object.keys(slots).length, c.ROOMS.length);
for (let s = 0; s < 3; s++) { const list = []; R.ITEMS.forEach((x, id) => { const q = R.spot(id, list, s); if (q) { assert.deepEqual(R.fit(q, s), q); assert(R.okAt(q, list)); assert(Math.abs(q[1]) <= 14 && Math.abs(q[2]) <= 14); list.push(q); } }); console.log(R.SIZE[s][0], '에 한꺼번에 놓인 가구', list.length, '개'); }
const base = c.room_({ '방': '' }).i.map(q => [...q]); base.forEach(q => { assert.deepEqual(R.fit(q, 0), q); assert(R.okAt(q, base)); });
const g = W.room(8, 6, base.filter(q => R.ITEMS[q[0]][4] === 0).map(R.box)); assert(g.free(0, 2.4)); const way = g.path(0, 2.4, 0, -2.4); assert(way.length && Math.hypot(way[way.length - 1][0], way[way.length - 1][1] + 2.4) < .3); assert(!g.free(-2.5, -1.5));
console.log('집 안 검사 통과');
