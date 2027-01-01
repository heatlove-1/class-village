(function () {
  var pins = {}, N = ['번개토끼', '바람호랑', '치즈구름', '달빛용', '초코송이', '별똥이', '구름빵', '콩콩이', '꿀꿀박사', '하늘새', '솜사탕', '반짝별', '모래알', '딸기우유', '우주소', '노을이', '도토리', '파랑새', '감자칩', '해바라기', '눈송이', '은하수'];
  var as = function (u, a, d) { FAKE.user = u; var r = api(a, d || {}, '', false, 'd' + Math.random()); if (!r.ok) console.warn(a, r.msg); return r; }, T = function (a, d) { return as('teacher', a, d); };
  FAKE.url = 'https://script.google.com/a/macros/example/s/DEMO/exec';
  T('setup', { town: '무지개 마을', count: 24, start: 5000 }).extra.pins.forEach(function (p) { pins[p.no] = p.pin; });
  var s = T('state').state, J = {}; s.jobs.forEach(function (j) { J[j.name] = j.id; });
  N.forEach(function (n, i) { var u = 'kid' + (i + 1); as(u, 'login', { code: tag_(i + 1), pin: pins[i + 1] }); as(u, 'rename', { name: n }); });
  T('nameOk', { nos: N.map(function (n, i) { return i + 1; }), ok: true });
  [[1, '매점 주인'], [2, '매점 주인'], [3, '우체부'], [4, '우체부'], [5, '우체부'], [6, '환경 지킴이'], [7, '환경 지킴이'], [8, '환경 지킴이'], [9, '칠판 지킴이'], [10, '마을 기자']].forEach(function (x) { T('student', { no: x[0], name: N[x[0] - 1], job: J[x[1]] }); });
  T('grant', { nos: Array.from({ length: 22 }, function (x, i) { return i + 1; }), amount: 90, memo: '마을 개장 축하금' }); T('grant', { nos: [1, 3, 7, 12], amount: 160, memo: '협동 놀이 우승' });
  [[1, { z: 3, c: 4, o: 1, h: 12, l: 2 }], [2, { z: 2, c: 1, o: 0, h: 11 }], [3, { z: 0, c: 2, h: 10, p: 1 }], [4, { z: 4, c: 6, f: 3 }], [7, { z: 7, c: 3, h: 13, p: 2 }], [12, { z: 11, c: 5, h: 2, b: 2 }], [9, { z: 9, c: 8, f: 1, l: 1 }], [5, { z: 1, h: 1 }], [6, { z: 10, c: 7, k: 1 }], [8, { z: 5, c: 2, f: 5, l: 3 }]].forEach(function (x) { var d = { z: 0, c: 0, o: 0, h: 0, f: 0, l: 0, b: 0, p: 0, k: 0, a: 0, names: {} }; for (var k in x[1]) { d[k] = x[1][k]; d.names[k] = { h: '모자', f: '얼굴 장식', l: '손에 드는 것', b: '등 장식', p: '펫', k: '발밑 장식', o: '옷' }[k]; } as('kid' + x[0], 'dress', d); });
  var ck = function (n, kind, i) { var t = as('kid' + n, 'state').state.tasks.filter(function (t) { return t.kind === kind; })[i || 0]; as('kid' + n, 'check', t); };
  ck(7, 'mission', 1); T('approve', { ids: T('state').state.checks.map(function (c) { return c.id; }) });
  ck(1, 'job'); ck(3, 'job'); ck(5, 'mission'); ck(9, 'job'); ck(12, 'mission', 1);
  var it = T('state').state.items; as('kid3', 'order', { id: it[0].id, qty: 2 }); as('kid2', 'sell', { id: T('state').state.shop.waiting[0].id, ok: 1 }); as('kid7', 'order', { id: it[1].id, qty: 1 }); as('kid12', 'order', { id: it[2].id, qty: 1 });
  /* 체험용 집과 건물 */
  N.forEach(function (n, i) { var s = find_(read_('학생'), '번호', i + 1), k = i * 7 + 3; s['집'] = JSON.stringify({ S: [0, 1, 2, 0, 3, 7, 0, 4, 1, 0, 5, 2, 0, 6, 1, 3, 0, 2, 4, 0, 1, 7][i], W: k % 9, R: (i * 4 + 1) % 9, T: i % 3 ? k % 7 : 0, Y: (i * 3 + 1) % 10, G: i % 2 ? (i * 5) % 10 : 0, F: (i * 5 + 1) % 6, P: i % 5 }); s['보유'] = JSON.stringify(json_(s['보유'], []).concat(['F1', 'Y2', 'P2'])); write_('학생', s); });
  (function () { var s = find_(read_('학생'), '번호', 7); s['집'] = JSON.stringify({ S: 0, W: 7, R: 4, T: 0, Y: 2, G: 0, F: 1, P: 2 }); write_('학생', s); })();
  setCfg_('건물', JSON.stringify(['fountain', 'playground', 'track', 'pond', 'library'])); setCfg_('다음목표', 'arcade'); setCfg_('건설기금', 1320); cfgCache_ = null;
  /* 절반쯤만 접속해 있는 것처럼 */
  N.forEach(function (n, i) { if (i % 2) delete FAKE.cache['ON' + (i + 1)]; else FAKE.cache['ON' + (i + 1)] = String(Date.now() + 1e9); });
  /* 체험용 집 안과 응원, 새 집 모양 */
  (function () {
    var set = function (no, room, own) { var s = find_(read_('학생'), '번호', no); s['방'] = JSON.stringify(room); s['보유'] = JSON.stringify(json_(s['보유'], []).concat(own)); write_('학생', s); };
    set(1, { A: 2, B: 3, C: 0, i: [[0, -5, -3, 0], [4, 3, -4, 0], [30, 2, 0, 0], [17, 6, 1, 3], [14, -2, -5, 0], [38, 1, 4, 0], [16, 7, -5, 0]] }, ['A2', 'B3', 'Q4', 'Q30', 'Q17', 'Q14', 'Q38', 'Q16']);
    [3, 5, 8, 9, 11, 13, 14, 15, 17, 19].forEach(function (no, i) { var s = find_(read_('학생'), '번호', no), o = json_(s['집'], {}); o.S = 8 + i % 8; o.N = i % 5; o.D = i % 7; s['집'] = JSON.stringify(o); write_('학생', s); });
    T('bday', { nos: [12], days: 3 }); T('bday', { nos: [7], days: 1 }); as('kid1', 'gift', { no: 7, id: 'Q41', name: '풍선 다발', k: 0 }); T('bdayEnd', { no: 7 });
    (function () { var now = petClock_(), put = function (no, k, r) { var s = find_(read_('학생'), '번호', no), all = {}; all[k] = r; s['펫'] = JSON.stringify(all); var a = json_(s['캐릭터'], {}); a.p = k; s['캐릭터'] = JSON.stringify(a); s['보유'] = JSON.stringify(json_(s['보유'], []).concat(['p' + k])); write_('학생', s); };
      put(7, 2, { g: 4, f: now - 2, p: now - 1, w: now - 1, d: now - 1, a: 1, b: 0, on: 0, n: '초록이', pat: [] }); put(1, 7, { g: 18, f: now, p: now, w: now, d: now, a: 4, b: 1, on: 1, n: '불꽃', pat: [] }); put(3, 1, { g: 7, f: now, p: now, w: now, d: now, a: 3, b: 2, on: 1, n: '콩이', pat: [] }); put(12, 3, { g: 2, f: now, p: now, w: now, d: now, a: 5, b: 4, on: 1, n: '나비', pat: [] }); })();
    as('kid3', 'cheer', { no: 7, k: 0 }); as('kid12', 'cheer', { no: 7, k: 3 });
  })();
  /* 체험용 통장: 몇 주 동안 모은 것처럼 */
  (function () {
    var ago = function (w) { return day_(new Date(Date.now() - w * 7 * 864e5)) + ' 15:0' + w; }, put = function (no, kind, steps, o) { var n = 0, rows = steps.map(function (x) { n += x[2]; return { id: id_('S'), '시각': ago(x[0]), '번호': no, '계좌': kind, '종류': x[1], '금액': x[2], '남은돈': n, '메모': x[3] || '' }; }); append_('통장', rows); var a = { id: id_('B'), '번호': no, '종류': kind, '남은돈': n, '주최저': n, '조각': 30, '회차': 0, '주금액': 0, '마지막': '', '시작': ago(6).slice(0, 10), '상태': '중' }; for (var k in o) a[k] = o[k]; append_('은행', [a]); };
    put(7, '예금', [[5, '맡김', 60], [4, '이자', 1, '한 주 2%'], [3, '맡김', 40], [3, '이자', 1, '한 주 2%'], [2, '이자', 2, '한 주 2%'], [1, '이자', 2, '한 주 2%']]); put(7, '적금', [5, 4, 3, 2, 1].map(function (w, i) { return [w, '적금', 10, (i + 1) + '번째']; }), { '회차': 5, '주금액': 10, '마지막': '' });
    put(3, '예금', [[2, '맡김', 90]]); put(12, '적금', [[3, '적금', 20, '1번째'], [2, '적금', 20, '2번째']], { '회차': 2, '주금액': 20 }); put(1, '예금', [[1, '맡김', 45]]);
  })();
  /* 체험용 마을 지킴이 */
  (function () {
    T('job', { name: '마을 지킴이', desc: '칭찬할 친구 찾고 규칙 알리기', pay: 45, seats: 2, perm: 'guard' }); var st = T('state').state; T('student', { no: 13, name: N[12], job: st.jobs.filter(function (j) { return j.perm === 'guard'; })[0].id });
    var g = st.rules.filter(function (r) { return !r.fine; }), b = st.rules.filter(function (r) { return r.fine; }); as('kid13', 'guardAsk', { no: 6, id: g[0].id }); as('kid13', 'guardAsk', { no: 15, id: b[0].id }); as('kid13', 'ruleNews', { id: g[1].id });
  })();
  /* 체험용 은행원과 소득세 */
  (function () {
    T('job', { name: '은행원', desc: '은행 창구에서 신청 처리하기', pay: 50, seats: 2, perm: 'bank' }); T('student', { no: 11, name: N[10], job: T('state').state.jobs.filter(function (j) { return j.perm === 'bank'; })[0].id });
    T('taxSet', { rate: 10, free: 20 }); cfgCache_ = null; move_(withTax_([{ no: 7, amt: 40, type: '주급', memo: '환경 지킴이', ref: 'Pdemo' }, { no: 11, amt: 50, type: '주급', memo: '은행원', ref: 'Pdemo2' }]), '자동');
    as('kid3', 'bankIn', { amount: 25 }); as('kid12', 'bankIn', { amount: 40 }); as('kid11', 'bankNews', { k: 0 });
  })();
  FAKE.user = 'kid7';
  var chain = function (o) { return { withSuccessHandler: function (f) { return chain({ s: f, f: o.f }); }, withFailureHandler: function (f) { return chain({ s: o.s, f: f }); }, api: function (a, d, t, p, r) { var u = FAKE.user; setTimeout(function () { var v; try { FAKE.user = u; v = JSON.parse(JSON.stringify(api(a, JSON.parse(JSON.stringify(d)), t, p, r))); } catch (e) { return o.f(e); } o.s(v); }, 180); } }; };
  setInterval(function () { var u = FAKE.user; for (var k in FAKE.cache) { var m = /^KN(\d+)\.(\d+)$/.exec(k); if (m && 'kid' + m[1] !== u && Date.now() - parseInt(FAKE.cache[k]) > 2500) { FAKE.user = 'kid' + m[1]; api('answer', { no: Number(m[2]), ok: true }, '', false, ''); FAKE.user = u; FAKE.cache['ON' + m[1]] = String(Date.now() + 1e9); } } }, 1000);
  /* 체험판에서는 친구가 잠시 뒤 답을 보냄 */
  var emo0 = DOOR_.emote; DOOR_.emote = function (d, who) { var r = emo0(d, who); if (r.ok && r.extra.sent && 'kid' + who.no === FAKE.user) (d.to || []).forEach(function (no) { setTimeout(function () { cachePut_('EM' + who.no + '.' + no, String([0, 1, 2, 4, 1, 4, 2, 1][d.k]), 30000); }, 2500); }); return r; };
  FAKE.come = function () { var u = FAKE.user; FAKE.user = 'kid3'; api('knock', { no: 7 }, '', false, ''); FAKE.user = u; FAKE.cache.ON3 = String(Date.now() + 1e9); }; setTimeout(function () { if (FAKE.user === 'kid7') FAKE.come(); }, 45000);
  window.google = { script: { run: chain({}) } };
  var paint = function () { document.querySelectorAll('.demo [data-u]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.u === FAKE.user || (b.dataset.u === 'new' && FAKE.user === 'kid23'))); }); };
  document.querySelector('.demo').addEventListener('click', function (e) { if (e.target.dataset.g) return guideOpen(); var u = e.target.dataset.u; if (!u) return; FAKE.user = u === 'new' ? 'kid23' : u; paint(); token = ''; ui.view = ''; ui.draft = ui.room = null; ui.spot = null; was = ''; ui.pins = null; ui.talk = null; ui.inn = ui.wait = null; ui.guests = []; ui.glist = null; ui.got = null; ui.eto = 0; gotBox(); ui.knocks = []; bellBox(); S = null; call('state').then(function () { if (u === 'new' && S && S.role === 'guest') toast('체험판에서는 이름표 ' + tag_(23) + ', PIN ' + pins[23] + '을 적어 보세요.'); }); });
  try { sessionStorage.removeItem('town'); } catch (e) { }
  paint();
  document.addEventListener('DOMContentLoaded', function () {
    NO_PRINT = '체험판 안에서는 인쇄 창이 막혀 있어요. 설치한 프로그램에서는 바로 인쇄돼요.';
    ACT.report = function () { toast('실제 프로그램에서는 엑셀로 열 수 있는 결산 파일이 내려받아져요.'); };
    ACT.preview = function () { toast('체험판에서는 위의 학생 버튼을 눌러 보세요.'); };
  });
})();
