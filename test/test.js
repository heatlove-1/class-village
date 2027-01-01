const fs = require('fs'), vm = require('vm'), assert = require('assert');
const RealDate = Date; let shift = 0;
class D extends RealDate { constructor(...a) { a.length ? super(...a) : super(RealDate.now() + shift); } static now() { return RealDate.now() + shift; } }
const ctx = vm.createContext({ console: { ...console, error: (...a) => { errs.push(a.join(' ')); } }, Date: D, Math, JSON }); const errs = [];
const run = f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), ctx);
run('fake.js'); run('../install/Code.gs');
const F = ctx.FAKE; let n = 0, tok = {};
const as = (u, a, d, o = {}) => { F.user = u; if (a === 'login' && d.no) d = { code: ctx.tag_(d.no), pin: d.pin }; const r = JSON.parse(JSON.stringify(ctx.api(a, d, tok[u] || '', !!o.preview, o.rid || 'r' + ++n))); if (r.token) tok[u] = r.token; return r; };
const T = (a, d, o) => as('teacher', a, d, o), ok = r => { assert(r.ok, r.msg); return r; }, no = (r, re) => { assert(!r.ok, '막혀야 함: ' + r.msg); if (re) assert(re.test(r.msg), r.msg); };
let issued = 0; const total = () => { const s = ok(T('state')).state; assert.equal(s.treasury + s.wallets, issued, '코인 총량'); assert(s.treasury >= 0); return s; };

no(as('kid1', 'setup', { town: 'x', count: 3, start: 1 }), /선생님만/);
assert.equal(as('kid1', 'state').state.reason, 'closed');
let r = ok(T('setup', { town: '무지개 마을', count: 24, start: 5000 })); issued = 5000; const pin = Object.fromEntries(r.extra.pins.map(p => [p.no, p.pin])); total();
assert.equal(F.triggers.length, 2); no(T('setup', { town: 'x', count: 3, start: 1 })); no(T('seats', { count: 7 }), /30명/);
/* 로그인과 계정 묶기 */
for (let i = 0; i < 5; i++) assert(as('kid2', 'login', { no: 1, pin: 'xxxx' }).extra.loginFail);
no(as('kid1', 'login', { no: 1, pin: pin[1] }), /잠겼/); shift += 11 * 60000;
ok(as('kid1', 'login', { no: 1, pin: pin[1] })); no(as('kid2', 'login', { no: 1, pin: pin[1] }), /다른 구글 계정/); no(as('kid1', 'login', { no: 2, pin: pin[2] }), /이미 다른 이름표/);
for (let i = 2; i <= 24; i++) ok(as('kid' + i, 'login', { no: i, pin: pin[i] }));
tok = {}; assert.equal(as('kid5', 'state').state.me.no, 5, '토큰 없이 계정만으로 들어옴');
assert(!JSON.stringify(Object.values(F.sheets).map(s => s.d)).includes('kid5'), '계정 원문이 저장되면 안 됨');
assert(!JSON.stringify(F.sheets['학생'].d).includes('"' + pin[5] + '"'), 'PIN 원문 저장 금지');
/* 별명 */
no(as('kid1', 'rename', { name: '&"x' })); no(as('kid1', 'rename', { name: '=1+1' })); ok(as('kid1', 'rename', { name: '번개토끼' })); no(as('kid2', 'rename', { name: '번개토끼' }), /이미/); assert.equal(as('kid1', 'state').state.me.wait, '번개토끼'); assert.equal(as('kid2', 'state').state.town_[0].name, '', '확인 전 별명은 안 보임'); no(as('kid1', 'nameOk', { nos: [1], ok: true }), /선생님만/); ok(as('kid2', 'rename', { name: '1e5' })); ok(T('nameOk', { nos: [1], ok: true })); ok(T('nameOk', { nos: [2], ok: false })); ok(as('kid2', 'rename', { name: '1e5' })); ok(as('kid3', 'rename', { name: 'true' })); ok(T('nameOk', { nos: [2, 3], ok: true })); no(as('kid1', 'rename', { name: '또' }), /선생님께/); assert.equal(as('kid2', 'state').state.me.name, '1e5'); assert.equal(as('kid3', 'state').state.me.name, 'true');
/* 권한: 학생은 선생님·매점 기능을 못 씀 */
for (const a of ['grant', 'issue', 'approve', 'payday', 'reset', 'pins', 'job', 'item', 'undo', 'report', 'student', 'settings', 'leave']) no(as('kid1', a, { nos: [1], amount: 100, memo: 'x', confirm: '새 학년' }), /선생님만/);
no(as('kid1', 'sell', { id: 'x' }), /매점 주인만/); no(as('kid1', 'constructor', {})); no(as('kid1', '__proto__', {}));
F.user = 'kid1'; ctx.autoPayday({ triggerUid: 'zz' }); ctx.autoDaily({}); ctx.autoPayday(); total();
/* 직업, 미션, 주급 */
let s = total(); const shop = s.jobs.find(j => j.perm === 'shop'), post = s.jobs.find(j => j.name === '우체부');
ok(T('student', { no: 1, name: '번개토끼', job: shop.id })); ok(T('student', { no: 2, name: '1e5', job: shop.id })); no(T('student', { no: 3, name: 'x', job: shop.id }), /다 찼/); ok(T('student', { no: 4, name: '', job: post.id }));
const day = 86400000; const task = (u, k, i = 0) => as(u, 'state').state.tasks.filter(t => t.kind === k)[i];
let t = task('kid1', 'job'); ok(as('kid1', 'check', t)); assert.equal(task('kid1', 'job').state, '대기'); ok(as('kid1', 'check', t)); assert.equal(task('kid1', 'job').state, ''); ok(as('kid1', 'check', t));
t = task('kid1', 'mission'); ok(as('kid1', 'check', t)); s = total(); assert.equal(s.checks.length, 2);
const ids = s.checks.map(c => c.id); ok(T('approve', { ids })); no(T('approve', { ids }), /이미/); s = total(); assert.equal(s.students[0].wallet, 10); no(as('kid1', 'check', t), /이미 확인/);
t = task('kid4', 'mission'); ok(as('kid4', 'check', t)); s = total(); ok(T('reject', { id: s.checks[0].id })); assert.equal(task('kid4', 'mission').state, '다시'); ok(as('kid4', 'check', t)); assert.equal(task('kid4', 'mission').state, '대기');
ok(T('payday')); s = total(); assert.equal(s.students[0].wallet, 10 + Math.round(50 / 3)); assert.equal(s.students[3].wallet, 0); assert.equal(s.students[10].wallet, 20); no(T('payday'), /이미/);
/* 일급: 확인하면 바로, 주급 날에는 안 나감. 바꿀 때 남은 주급은 먼저 정산 */
{ const W = no => total().students[no - 1].wallet, J = () => total().jobs.find(x => x.id === shop.id), put = (u) => { const t = task(u, 'job'); ok(as(u, 'check', t)); const c = total().checks.find(c => c.no === Number(u.slice(3)) && c.kind === 'job'); ok(T('approve', { ids: [c.id] })); return c; };
  shift += 7 * day; total(); put('kid1'); let a = W(1); ok(T('job', { ...J(), id: shop.id, how: '일', pay: 12 })); assert.equal(W(1), a + Math.round(50 / 3)); assert.equal(J().daily, true); a = W(1);
  shift += day; const c = put('kid1'); assert.equal(c.pay, 12); assert.equal(W(1), a + 12); let m = as('kid1', 'state').state; assert.equal(m.me.job.daily, true); assert.equal(m.need, 5); assert(m.mine.ok >= 1); a = W(1); ok(T('payday')); assert.equal(W(1), a);
  ok(T('jobsPay', { how: '주' })); assert.equal(J().pay, 60); assert(!total().jobs.some(x => x.daily)); no(T('jobsPay', { how: '주' }), /이미/); ok(T('jobsPay', { how: '일' })); assert.equal(J().pay, 12); ok(T('jobsPay', { how: '주' })); ok(T('job', { ...J(), id: shop.id, how: '주', pay: 50 })); no(as('kid1', 'jobsPay', { how: '일' }), /선생님만/);
  const st = total().settings, set = x => T('settings', { town: '무지개 마을', ...st, emote: 'O', ...x }); no(T('basicDay'), /일급/); ok(set({ basicHow: '일', basic: 4 })); a = W(2); const z = total().students.find(x => !x.job && x.here); if (z) { const b = z.wallet; ok(T('basicDay')); assert.equal(W(z.no), b + 4); no(T('basicDay'), /이미/); F.user = ''; ctx.autoDaily({ triggerUid: F.triggers.find(x => x.fn === 'autoDaily').getUniqueId() }); assert.equal(W(z.no), b + 4); } assert.equal(W(2), a); ok(set({ basicHow: '주', basic: 20 })); }
/* 같은 요청 두 번 */
ok(T('grant', { nos: [1, 2], amount: 100, memo: '=SUM' }, { rid: 'dup' })); ok(T('grant', { nos: [1, 2], amount: 100, memo: '=SUM' }, { rid: 'dup' })); s = total(); assert.equal(s.students[1].wallet, 100);
no(T('grant', { nos: [1], amount: -99999, memo: 'x' }), /모자라/); no(T('grant', { nos: [1, 3], amount: 4900, memo: 'x' }), /금고/); no(T('grant', { nos: [1], amount: 1.5, memo: 'x' })); total();
/* 매점 */
const item = s.items.find(i => i.name === '음악 신청권'); no(as('kid1', 'order', { id: item.id, qty: -3 })); no(as('kid1', 'order', { id: item.id, qty: 6 }), /모자라/);
ok(as('kid1', 'order', { id: item.id, qty: 1 })); ok(as('kid1', 'order', { id: item.id, qty: 1 })); let st = as('kid1', 'state').state; const o1 = st.orders[0].id;
no(as('kid1', 'sell', { id: o1, ok: 1 }), /내 주문/); ok(as('kid2', 'sell', { id: o1, ok: 1 })); no(as('kid2', 'sell', { id: o1, ok: 1 }), /이미 처리/); s = total(); assert.equal(s.items.find(i => i.id === item.id).stock, 4);
assert(!JSON.stringify(as('kid2', 'state').state.shop).includes('wallet'), '매점 주인에게 지갑이 보이면 안 됨'); assert(!('students' in as('kid2', 'state').state));
no(T('itemDel', { id: item.id }), /기다리는/); ok(as('kid1', 'cancelOrder', { id: st.orders[1].id }));
let tx = total().tx.find(x => x.type === '매점'); ok(T('undo', { id: tx.id })); no(T('undo', { id: tx.id })); s = total(); assert.equal(s.items.find(i => i.id === item.id).stock, 5);
/* 꾸미기 */
no(as('kid1', 'dress', { z: 3, c: 0, o: 8, h: 0, f: 0, l: 0, b: 0, p: 0, k: 0, a: 0 }), /모자라/); no(as('kid1', 'dress', { z: 99 })); no(as('kid1', 'dress', { z: 0, c: 0, o: 0, h: -1, f: 0, l: 0, b: 0, p: 0, k: 0, a: 0 }));
const look = { z: 3, c: 0, o: 0, h: 10, f: 1, l: 0, b: 0, p: 0, k: 0, a: 0, names: { h: '새싹', f: '동글 안경' } }; const w0 = as('kid1', 'state').state.me.wallet; ok(as('kid1', 'dress', look)); ok(as('kid1', 'dress', look)); st = as('kid1', 'state').state; assert.equal(st.me.wallet, w0 - 45); assert.deepEqual(st.me.own, ['h10', 'f1']);
tx = total().tx.find(x => x.memo === '새싹'); ok(T('undo', { id: tx.id })); st = as('kid1', 'state').state; assert.equal(st.me.avatar.h, 0); assert.equal(st.me.avatar.f, 1); assert.deepEqual(st.me.own, ['f1']); total();
/* 집 꾸미기 */
{ const base = { S: 0, W: 1, R: 2, T: 0, Y: 0, G: 0, F: 0, P: 0, N: 0, D: 0 }; no(as('kid1', 'house', { ...base, S: 7 }), /모자라/); no(as('kid1', 'house', { ...base, F: 99 })); no(as('kid1', 'house', { S: 0 })); const w = as('kid1', 'state').state.me.wallet; ok(as('kid1', 'house', { ...base, T: 1, names: { T: '깃발' } })); let m = as('kid1', 'state').state.me; assert.equal(m.wallet, w - 20); assert.equal(m.house.T, 1); assert.equal(m.avatar.z, 3, '캐릭터는 그대로'); ok(T('undo', { id: total().tx.find(x => x.memo === '깃발').id })); m = as('kid1', 'state').state.me; assert.equal(m.house.T, 0); assert.equal(m.house.R, 2); assert.equal(m.wallet, w); assert(!m.own.includes('T1')); F.sheets['학생'].d[2].length = 10; assert.equal(ok(as('kid2', 'state')).state.me.house.S, 0, '이전 버전 시트'); }
/* 마을 건설 */
s = total(); assert.equal(s.fund, 25, '되돌린 거래는 기금에서 빠짐'); no(as('kid1', 'build', { id: 'track' }), /선생님만/); no(T('build', { id: 'track' }), /모자라/); no(T('build', { id: 'constructor' })); no(as('kid1', 'donate', { amount: -5 })); no(as('kid1', 'donate', { amount: 99999 }), /모자라/);
ok(as('kid1', 'donate', { amount: 5 })); s = total(); assert.equal(s.fund, 30); ok(T('grant', { nos: [1], amount: 1200, memo: '시험' })); ok(as('kid1', 'donate', { amount: 1200 })); const tr = total().treasury; ok(T('build', { id: 'track' })); s = total(); assert.equal(s.fund, 30); assert.equal(s.treasury, tr, '건설은 금고를 줄이지 않음'); assert.deepEqual(s.built, ['track']); assert.equal(s.target, 'fountain'); no(T('build', { id: 'track' }), /이미/);
ok(T('unbuild', { id: 'track' })); assert.equal(total().fund, 1230); ok(T('build', { id: 'track' })); ok(T('target', { id: 'arcade' })); assert.equal(as('kid1', 'state').state.target, 'arcade'); assert(!JSON.stringify(as('kid1', 'state').state.town_).includes('wallet'));
/* 이전 버전에서 올라온 시트: 기금 칸이 없어도 거래에서 이어짐 */
{ const d = F.sheets['설정'].d, i = d.findIndex(x => x[0] === '건설기금'), old = d.splice(i, 1)[0]; ctx.cfgCache_ = null; assert.equal(T('state').state.fund, 1230); d.push(old); ctx.cfgCache_ = null; }
/* 자동 주급: 다음 주 */
shift += 7 * day; F.user = ''; const trg = fn => ({ triggerUid: F.triggers.find(x => x.fn === fn).getUniqueId() }); let before = total().wallets; F.user = ''; ctx.autoPayday(trg('autoPayday')); let after = total().wallets; assert(after > before); F.user = ''; ctx.autoPayday(trg('autoPayday')); assert.equal(total().wallets, after);
/* 금고가 빌 때 */
s = total(); const each = Math.floor(s.treasury / 24); ok(T('grant', { nos: s.students.map(x => x.no), amount: each, memo: '비우기' })); shift += 7 * day; F.user = ''; ctx.autoPayday(trg('autoPayday')); s = total(); assert(/모자라/.test(s.notice), s.notice); ok(T('dismiss')); ok(T('issue', { amount: 3000 })); issued += 3000; total(); ok(T('payday')); total();
/* 이름표: 30명이 서로 다르고, 화면에 번호가 나오지 않음. 접속 표시는 3분 뒤 사라짐 */
{ const g = Array.from({ length: 30 }, (x, i) => ctx.tag_(i + 1)); assert.equal(new Set(g).size, 30); assert(g.every(x => /^[A-Z]{2}$/.test(x))); no(as('kid9x', 'login', { code: '1', pin: '0000' }), /이름표나/); assert(!T('state').state.tx.some(t => /^\d+번$/.test(t.by)));
  const see = n => as('kid1', 'state').state.town_.find(x => x.no === n).on; as('kid2', 'state'); assert.equal(see(2), true); shift += 4 * 60000; assert.equal(see(2), false); as('teacher', 'state', {}, { preview: true }); assert.equal(see(1), true); }
/* 집 안: 값을 치르고, 엉뚱한 자료는 막음 */
{ const me = () => as('kid1', 'state').state.me, w0 = me().wallet; if (w0 < 60) { ok(T('grant', { nos: [1], amount: 60, memo: '검사' })); } const w = me().wallet, base = { A: 1, B: 0, C: 0, i: [[0, -5, -3, 0], [14, 0, 0, 1]] }; assert.equal(me().room.i.length, 4);
  ok(as('kid1', 'room', base)); assert.equal(me().wallet, w - 15); assert.deepEqual(me().room, base); ok(as('kid1', 'room', { ...base, i: [[14, 2, 0, 0]] })); assert.equal(me().wallet, w - 15, '한 번 산 가구는 다시 안 냄'); total();
  for (const bad of [{ i: [[99, 0, 0, 0]] }, { i: [[0, 0, 0, 0], [0, 1, 1, 0]] }, { i: [[0, 50, 0, 0]] }, { i: [[0, .5, 0, 0]] }, { i: [[0, 0, 0, 4]] }, { A: 9 }, { B: 'x' }, { i: ['constructor'] }]) no(as('kid1', 'room', { ...base, ...bad })); no(as('kid1', 'room', { ...base, C: 2 }), /모자라/); assert.equal(me().room.C, 0); total();
/* 내 현황과 용돈 기입장 인쇄: 남은 돈이 지갑과 맞고, 남의 것은 못 봄 */
  for (const sp of ['week', 'month', 'all']) { const [b] = ok(as('kid1', 'ledger', { span: sp, nos: [2] })).extra.books; assert.equal(b.no, 1); assert.equal(b.start + b.rows.reduce((a, t) => a + t.amt, 0), me().wallet); if (sp === 'all') assert.equal(b.start, 0); }
  no(as('kid1', 'books', { nos: [2], span: 'all' }), /선생님만/); assert.equal(ok(T('books', { nos: [1, 2], span: 'month' })).extra.books.length, 2); { const q = as('kid1', 'state').state.mine; assert.equal(Object.values(q.kinds).reduce((a, b) => a + b, 0), q.month.out); }
/* 생일과 선물 */
  { const S1 = u => as(u, 'state').state; no(as('kid1', 'giftList', { no: 2 }), /기간이 아니/); no(as('kid1', 'bday', { nos: [1], days: 3 }), /선생님만/); delete F.sheets['선물']; const w2 = S1('kid2').me.wallet; ok(T('bday', { nos: [2], days: 3 })); assert.equal(S1('kid2').me.wallet, w2 + 10); assert(S1('kid1').town_.find(x => x.no === 2).bday); assert.equal(S1('kid2').me.gifts.length, 1); assert(!('name' in S1('kid2').me.gifts[0]), '열기 전에는 무엇인지 안 보임'); total();
    ok(T('bday', { nos: [2], days: 2 })); assert.equal(S1('kid2').me.wallet, w2 + 10, '축하금은 한 해에 한 번'); no(as('kid2', 'giftList', { no: 2 }), /친구들이/); ok(T('grant', { nos: [1, 3], amount: 60, memo: '검사' }));
    const L = ok(as('kid1', 'giftList', { no: 2 })).extra; assert(!L.sent && L.ids.includes('Q41') && !L.ids.includes('Q40') && !L.ids.includes('o8')); const w1 = S1('kid1').me.wallet; ok(as('kid1', 'gift', { no: 2, id: 'Q14', name: '꽃 화분', k: 1 })); assert.equal(S1('kid1').me.wallet, w1 - 15); no(as('kid1', 'gift', { no: 2, id: 'Q41', name: 'x', k: 0 }), /이미 선물/); no(as('kid3', 'gift', { no: 2, id: 'Q14', name: 'x', k: 0 }), /다른 것을/); no(as('kid3', 'gift', { no: 2, id: 'o8', name: 'x', k: 0 })); no(as('kid3', 'gift', { no: 2, id: 'constructor', name: 'x', k: 0 })); total();
    ok(as('kid3', 'gift', { no: 2, id: 'Q41', name: '풍선', k: 0 })); no(as('kid2', 'room', { A: 0, B: 0, C: 0, i: [[41, 0, 0, 0]] }), /선물로만/); assert(!JSON.stringify(S1('kid3').me.gifts).includes('Q14')); const g = S1('kid2').me.gifts; no(as('kid1', 'openGift', { id: g[0].id })); for (const x of g) ok(as('kid2', 'openGift', { id: x.id })); no(as('kid2', 'openGift', { id: g[0].id })); assert(['Q14', 'Q40', 'Q41'].every(q => S1('kid2').me.own.includes(q))); ok(as('kid2', 'room', { A: 0, B: 0, C: 0, i: [[41, 0, 0, 0]] })); assert.equal(T('state').state.students.find(x => x.no === 2).gifts, 2); total();
    ok(T('bdayEnd', { no: 2 })); no(as('kid4', 'giftList', { no: 2 })); shift += 0; }
/* 똑똑: 접속 확인, 허락, 배웅 */
  const bell = (u, d = {}) => { F.user = u; return ctx.api('bell', d, '', false, '').bell; }, k = (a, d, u) => as(u, a, d);
  shift += 4 * 60000; no(k('knock', { no: 2 }, 'kid1'), /접속해 있지/); bell('kid2'); no(k('peek', { no: 2 }, 'kid1'), /열어 줘야/); assert(ok(k('knock', { no: 2 }, 'kid1')).extra.wait); assert.deepEqual([...bell('kid2').knocks], [1]); assert.deepEqual([...bell('kid3').knocks], []);
  assert.equal(bell('kid1', { at: 2 }).pass, false); no(k('answer', { no: 1, ok: true }, 'kid3')); ok(k('answer', { no: 1, ok: true }, 'kid2')); assert.equal(bell('kid1', { at: 2 }).pass, true); assert(ok(k('peek', { no: 2 }, 'kid1')).extra.room.i); assert.deepEqual([...bell('kid2').guests], [1]); no(k('peek', { no: 2 }, 'kid3'));
  ok(k('answer', { no: 1, ok: false }, 'kid2')); assert.equal(bell('kid1', { at: 2 }).pass, false); no(k('peek', { no: 2 }, 'kid1')); no(k('knock', { no: 2 }, 'kid1'), /바쁘대요/); shift += 70000; bell('kid2'); ok(k('knock', { no: 2 }, 'kid1')); shift += 70000; no(k('answer', { no: 1, ok: true }, 'kid2'), /돌아갔/); no(k('knock', { no: 1 }, 'kid1')); no(T('knock', { no: 1 }), /학생만/);
/* 이모티콘: 접속한 친구에게만, 30초 뒤 사라짐, 선생님이 끌 수 있음 */
  bell('kid2'); bell('kid1'); assert.equal(ok(k('emote', { to: [2, 1, 24], k: 3 }, 'kid1')).extra.sent, 1); assert.deepEqual([...bell('kid2').emotes].map(e => [e[0], e[1]]), [[1, 3]]); assert.equal(bell('kid3').emotes.length, 0); assert.equal(ok(k('emote', { to: [2], k: 1 }, 'kid1')).extra.sent, 0, '연달아 누르기'); no(k('emote', { to: [2], k: 99 }, 'kid3')); shift += 31000; assert.equal(bell('kid2').emotes.length, 0);
  ok(T('settings', { town: '무지개 마을', basic: 20, need: 3, scale: '1', gift: 30, cash: 10, emote: 'X' })); no(k('emote', { to: [2], k: 1 }, 'kid1'), /꺼 두었/); ok(T('settings', { town: '무지개 마을', basic: 20, need: 3, scale: '1', gift: 30, cash: 10, emote: 'O' }));
/* 응원 스티커: 하루 한 번 */
  ok(as('kid1', 'cheer', { no: 2, k: 1 })); no(as('kid1', 'cheer', { no: 2, k: 2 }), /이미/); no(as('kid1', 'cheer', { no: 1, k: 2 })); no(as('kid3', 'cheer', { no: 2, k: 77 })); assert.equal(as('kid2', 'state').state.me.cheers[0].name, '번개토끼'); assert(!JSON.stringify(as('kid3', 'state').state).includes('cheers":[{'), '남이 받은 응원은 안 보임'); }
/* 펫 키우기 */
{ const me = () => as('kid1', 'state').state.me, P = () => me().pet, care = (k, u = 'kid1') => as(u, 'petCare', { k }), wd = () => new Date(RealDate.now() + shift + 9 * 36e5).getUTCDay(), next = () => { do shift += day; while (wd() % 6 === 0); }; while (wd() !== 1) shift += day; ok(T('grant', { nos: [1], amount: 300, memo: '검사' })); no(care('f'), /펫이 없/);
  const av = me().avatar; ok(as('kid1', 'dress', { ...av, p: 1, names: { p: '병아리' } })); let w = me().wallet; assert.equal(P().k, 1); assert.equal(P().days, 0);
  ok(care('f')); ok(care('p')); ok(care('w')); assert.equal(P().days, 1, '하루에 한 번만 자람'); assert.equal(me().wallet, w, '돌보기는 무료'); next(); assert.equal(P().food, 1); next(); assert.equal(P().food, 2); ok(care('f')); assert.equal(P().days, 2);
  ok(care('t0')); assert.equal(me().wallet, w - 3); no(care('t1'), /이미/); no(care('t9')); no(care('constructor')); no(care('heal'), /아픈 곳/); total();
  /* 주말에는 시간이 안 감 */ while (wd() !== 5) next(); ok(care('f')); shift += 2 * day; assert.equal(P().food, 0); shift += day; assert.equal(P().food, 1);
  /* 자동 먹이: 한 주 값만 내고 금요일까지 배부름, 월요일에 다시 냄, 지갑이 적으면 멈춤 */ w = me().wallet; ok(as('kid1', 'petAuto', { on: true })); assert.equal(me().wallet, w - 5); ok(as('kid1', 'petAuto', { on: false })); ok(as('kid1', 'petAuto', { on: true })); assert.equal(me().wallet, w - 5, '같은 주에 두 번 안 냄'); while (wd() !== 5) next(); assert.equal(P().food, 0); assert(!P().sick);
  while (wd() !== 1) shift += day; F.user = ''; ctx.autoDaily(trg('autoDaily')); assert.equal(me().wallet, w - 10); F.user = ''; ctx.autoDaily(trg('autoDaily')); assert.equal(me().wallet, w - 10); ok(as('kid1', 'donate', { amount: me().wallet - 6 })); while (wd() !== 5) next(); while (wd() !== 1) shift += day; F.user = ''; ctx.autoDaily(trg('autoDaily')); assert.equal(me().wallet, 6); assert.equal(P().auto, false); total();
  /* 아픔: 미리 알리고, 병원은 유료, 돌봄 센터는 무료 */ ok(care('f')); for (let i = 0; i < 5; i++) next(); assert(P().warn && !P().sick); next(); assert(P().sick); no(care('f'), /아파요/); no(care('heal'), /모자라/); ok(as('kid1', 'petCenter', { go: true })); assert(P().cen && !P().ready); no(as('kid1', 'petCenter', {}), /치료/); next(); ok(as('kid1', 'petCenter', {})); assert(!P().sick && !P().cen); ok(as('kid1', 'petCenter', { go: true })); for (let i = 0; i < 9; i++) next(); ok(as('kid1', 'petCenter', {})); assert(!P().sick, '센터에서는 시간이 멈춤');
  /* 방학 */ ok(care('f')); ok(T('petPause', { on: true })); for (let i = 0; i < 12; i++) next(); assert.equal(P().food, 0); ok(T('petPause', {})); assert.equal(P().food, 0); next(); assert.equal(P().food, 1); no(as('kid1', 'petPause', { on: true }), /선생님만/);
  /* 이름과 소개 */ ok(as('kid1', 'petName', { name: '삐삐' })); no(as('kid1', 'petName', { name: '&"x' })); const seen = () => as('kid2', 'state').state.town_.find(x => x.no === 1).pet; no(as('kid2', 'petPat', { no: 1 })); ok(as('kid1', 'petIntro', { a: 1, b: 2, on: true })); assert.equal(seen().name, ''); ok(T('petNameOk', { nos: [1], ok: true })); assert.equal(seen().name, '삐삐'); ok(as('kid2', 'petPat', { no: 1 })); no(as('kid2', 'petPat', { no: 1 }), /이미/); no(as('kid1', 'petPat', { no: 1 })); assert.equal(P().pat.length, 1); ok(as('kid1', 'petIntro', { a: 1, b: 2, on: false })); assert.equal(seen().name, '');
  /* 다른 펫과 바꾸기 */ ok(T('grant', { nos: [1], amount: 200, memo: '검사' })); const d0 = P().days; ok(as('kid1', 'dress', { ...me().avatar, p: 2, names: { p: '거북이' } })); assert.equal(P().days, 0); for (let i = 0; i < 8; i++) next(); ok(as('kid1', 'dress', { ...me().avatar, p: 1, names: {} })); assert(!P().sick, '쉬는 펫은 안 아픔'); assert.equal(P().days, d0); assert.equal(P().name, '삐삐'); total(); }
/* 자리 비우기, PIN, 미리 보기 */
ok(T('leave', { no: 24 })); s = total(); assert.equal(s.students.length, 23); assert.equal(as('kid24', 'state').state.role, 'guest'); const p5 = ok(T('pins', { nos: [5] })).extra.pins[0].pin;
r = ok(as('teacher', 'login', { no: 5, pin: p5 }, { preview: true })); assert.equal(r.state.me.no, 5); assert.equal(as('kid5', 'state').state.me.no, 5); tok = {};
ok(T('seats', { count: 1 })); assert.equal(total().students.length, 24); ok(T('report'));
F.locked = 1; assert(T('issue', { amount: 5 }).retry); F.locked = 0; total();
/* 3월 1일 */
const target = RealDate.UTC(2027, 1, 28, 16, 10); shift = target - 40 * day - RealDate.now(); F.user = ''; ctx.autoDaily(trg('autoDaily')); assert(total().students.length === 24, '3월 1일 전에는 안 지워짐');
shift = RealDate.UTC(2027, 1, 28, 14, 50) - RealDate.now(); F.user = ''; ctx.autoDaily(trg('autoDaily')); assert.equal(total().students.length, 24, '2월 28일 밤에는 안 지워짐'); assert.equal(T('state').state.daysLeft, 1);
shift = target - RealDate.now(); F.user = ''; ctx.autoDaily(trg('autoDaily')); s = T('state').state; assert.equal(s.students.length, 0); assert.equal(s.treasury, 5000); assert.equal(s.jobs.length, 5); assert.equal(s.tx.length, 1); assert.equal(s.fund, 0); assert.deepEqual(s.built, []); issued = 5000; ok(T('seats', { count: 20 })); F.user = ''; ctx.autoDaily(trg('autoDaily')); assert.equal(total().students.length, 20);
assert.deepEqual(errs, []); console.log('모든 검사 통과,', n, '번 요청');
