/**
 * 우리 반 마을 — 학급 자동 운영 프로그램
 *
 * 모든 기록은 이 스크립트가 붙어 있는 Google 시트에만 저장됩니다.
 * 외부 사이트로 요청을 보내는 기능을 쓰지 않고, 그 권한도 요청하지 않습니다.
 * 학생 실명과 이메일은 저장하지 않습니다. (자리 번호 + 별명 + 암호화한 계정 표시만 저장, 화면에는 번호 대신 두 글자 이름표를 보임)
 *
 * 아래 한 줄은 이 시트 하나만 읽고 쓰게 하는 표시입니다. 지우지 마세요.
 * @OnlyCurrentDoc
 */

var VERSION = '1.22';
var TZ = 'Asia/Seoul';

var SCHEMA = {
  '설정': ['항목', '값'],
  '학생': ['번호', '별명', '지갑', '직업', '캐릭터', '보유', 'PIN', '계정', '실패', '잠금', '집', '방', '응원', '새별명', '생일', '펫'],
  '직업': ['id', '이름', '하는일', '권한', '주급', '정원', '방법', '옷'],  // 방법: 비어 있으면 주급, '일'이면 일급 ('주급' 칸이 하루치)
  '미션': ['id', '이름', '보상', '주기'],
  '규칙': ['id', '이름', '종류', '금액'],  // 종류: 벌금, 보너스
  '확인': ['id', '날짜', '번호', '종류', '대상', '이름', '보상', '기간', '상태', '지급'],
  '물건': ['id', '이름', '값', '재고'],
  '주문': ['id', '시각', '번호', '물건', '이름', '수량', '금액', '상태', '처리'],
  '거래': ['id', '시각', '번호', '종류', '금액', '금고', '메모', '처리', '취소', '참조'],
  '선물': ['id', '시각', '받는이', '보낸이', '아이템', '이름', '값', '말', '상태'],
  '은행': ['id', '번호', '종류', '남은돈', '주최저', '조각', '회차', '주금액', '마지막', '시작', '상태'],  // 종류: 예금, 적금. 조각: 아직 1코인이 안 된 이자(1코인 = 100조각)
  '통장': ['id', '시각', '번호', '계좌', '종류', '금액', '남은돈', '메모']
};
var NUMERIC = { '받는이': 1, '보낸이': 1, '말': 1, '번호': 1, '지갑': 1, '실패': 1, '잠금': 1, '주급': 1, '정원': 1, '보상': 1, '값': 0, '재고': 1, '수량': 1, '금액': 1, '금고': 1, '남은돈': 1, '주최저': 1, '조각': 1, '회차': 1, '주금액': 1 };

var DEFAULTS = {
  '마을이름': '무지개 마을', '금고': 0, '시작금고': 5000, '기본소득': 20, '확인횟수': 3,
  '건설비': 1, '건물': '[]', '다음목표': 'track', '학년도': 0, '마지막주급': '', '기본방법': '주', '마지막일급': '', '주급요일': '금', '도장보너스': 0, '자동실행': 'X', '알림': '', '표정': 'O', '펫쉼': '', '펫쉰날': 0, '선물한도': 30, '생일축하금': 10,
  '선생님등장': 'O', '선생님모습': '', '선생님이름': '선생님', '선생님말': '', '선생님자리': 'fountain',
  '은행': 'O', '예금이자': 2, '적금보너스': 10, '예금한도': 500, '마지막이자': '', '창구': 'O', '은행소식': '', '소득세': 0, '면세지갑': 20, '칭찬수': 5, '벌금수': 3, '규칙소식': ''
};

/** 꾸미기 가게 값표. 윷놀이 게임의 십이지 캐릭터와 순서가 같음. 0은 처음부터 가지고 있는 것 */
var WEAR = {
  z: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],                                              // 동물
  c: [0, 0, 0, 0, 0, 0, 0, 0, 0],                                                       // 옷 색
  o: [0, 0, 60, 60, 90, 140, 160, 160, 220, 50, 90, 70, 100, 60, 80, 90, 130, 180, 110, 60, 90, 110, 80, 90, 80, 60, 60, 70, 70, 110],   // 옷
  h: [0, 40, 40, 50, 60, 70, 80, 90, 130, 200, 20, 30, 35, 40, 50, 70, 80, 90, 150, 45, 50, 45, 50, 20, 80, 40, 100, 120, 50, 70, 40, 60, 40, 30],    // 모자
  f: [0, 25, 40, 50, 60, 30, 70, 30, 45, 20, 25, 80, 10],                               // 얼굴
  l: [0, 25, 30, 40, 50, 50, 80, 90, 40, 60, 70, 25, 30, 90, 30, 50, 40, 30, 20, 30, 30],   // 손
  b: [0, 30, 50, 70, 80, 110, 130, 180, 50, 80, 90, 60],                                // 등
  p: [0, 80, 90, 120, 120, 140, 180, 250, 130, 110, 130, 90],                           // 펫
  k: [0, 40, 40, 70, 90, 120],                                                          // 발밑
  a: [0, 50, 50, 90, 120, 150],                                                         // 효과
  r: [0, 30, 40, 40, 50, 40, 50, 60, 30, 60],                                           // 머리 모양
  e: [0, 0, 0, 20, 20, 20, 20, 20, 20],                                                 // 머리 색
  n: [0, 25, 40, 50, 40, 45, 60, 80, 30, 20]                                                // 장신구
};
var SLOTS = ['z', 'c', 'o', 'h', 'f', 'l', 'b', 'p', 'k', 'a', 'r', 'e', 'n'];

/** 직업 세트. extra.js 의 JOBS 와 같아야 함 (검사로 확인). 맡은 동안 무료로 빌려 입음 */
var SUITS = {
  '경찰관': ['o20', 'h28', 'n9'], '소방관': ['o21', 'h29', 'l15'], '은행원': ['o22', 'l14'], '의사': ['o23', 'l20'], '요리사': ['o24', 'h14', 'l16'], '매점 주인': ['o25', 'h33'],
  '환경 지킴이': ['o26', 'h10', 'l17'], '집배원': ['o27', 'h32', 'l18'], '건설 기술자': ['o28', 'h30'], '비행기 조종사': ['o29', 'h31'], '사서': ['o14', 'f1', 'l19'], '가수': ['o17', 'l4']
};
var SUIT_WORD = [[/환경|청소|분리|재활용|식물|칠판/, '환경 지킴이'], [/사서|도서|책/, '사서'], [/급식|요리|배식/, '요리사'], [/우편|우유|배달|안내장|나눔|심부름/, '집배원'], [/보건|건강/, '의사'], [/안전|소방/, '소방관'], [/음악|노래|방송/, '가수'], [/정비|수리|시설/, '건설 기술자']];
/** 직업에 맞는 옷. 선생님이 고른 것이 먼저이고, 없으면 쓰는 화면과 이름으로 찾음 */
function suit_(j) {
  if (!j || j['옷'] === 'X') return ''; if (SUITS[j['옷']]) return j['옷'];
  var p = { guard: '경찰관', bank: '은행원', shop: '매점 주인' }[j['권한']]; if (p) return p; if (SUITS[j['이름']]) return j['이름'];
  for (var i = 0; i < SUIT_WORD.length; i++) if (SUIT_WORD[i][0].test(j['이름'])) return SUIT_WORD[i][1]; return '';
}
function free_(j) { return SUITS[suit_(j)] || []; }
/** 직업이 바뀌면 빌려 입은 옷을 돌려줌. 산 것과 새 직업 옷은 그대로 */
function returnSuit_(s, j) {
  var a = avatar_(s), own = json_(s['보유'], []), free = free_(j), out = 0;
  SLOTS.forEach(function (k) { var id = k + a[k]; if (WEAR[k][a[k]] > 0 && own.indexOf(id) < 0 && free.indexOf(id) < 0) { a[k] = 0; out++; } });
  if (out) s['캐릭터'] = JSON.stringify(a); return out;
}

/** 집 꾸미기 값표 */
var HOUSE = {
  // 집 모양: 오두막 버섯집 이층집 한옥 나무위집 이글루 로켓 성 / 수박 고양이 선물상자 찻주전자 케이크 등대 온실 돛단배
  S: [0, 120, 180, 200, 220, 200, 300, 400, 140, 160, 180, 200, 240, 260, 280, 350],
  W: [0, 0, 0, 0, 0, 0, 0, 0, 0],                         // 벽 색
  R: [0, 0, 0, 0, 0, 0, 0, 0, 0],                         // 지붕 색
  T: [0, 20, 40, 50, 60, 70, 120],                        // 지붕 장식
  Y: [0, 30, 40, 40, 50, 60, 80, 100, 110, 150, 40, 60, 60, 80, 90, 120],  // 왼쪽 마당
  G: [0, 30, 40, 40, 50, 60, 80, 100, 110, 150, 40, 60, 60, 80, 90, 120],  // 오른쪽 마당
  F: [0, 30, 50, 60, 80, 100, 40, 90],                    // 울타리
  P: [0, 20, 40, 40, 70, 30, 80],                         // 앞길
  N: [0, 20, 30, 40, 50],                                 // 창문
  D: [0, 10, 10, 10, 30, 40, 50]                          // 문
};
var ROOMS = ['S', 'W', 'R', 'T', 'Y', 'G', 'F', 'P', 'N', 'D'];

/** 집 안 값표. 순서는 src/room.js 와 같아야 함 (test/room.test.js 가 검사) */
var INSIDE = {
  A: [0, 0, 40, 40, 50, 60, 60, 70],                      // 벽지
  B: [0, 0, 40, 40, 50, 60, 70, 80],                      // 바닥
  C: [0, 250, 600],                                       // 방 크기
  Q: [0, 0, 0, 0, 60, 30, 50, 60, 40, 80, 90, 80, 150, 70, 15, 40, 30, 40, 30, 35, 90, 70, 100, 120, 130, 110, 90, 60, 80, 30, 40, 50, 20, 25, 30, 25, 30, 35, 40, 60, 10, 20, 25] // 가구
};
/** 선물로만 받을 수 있는 가구 (생일 케이크, 풍선 다발, 선물 더미). 케이크는 생일마다 우리 반이 줌 */
var GIFT_ONLY = ['Q40', 'Q41', 'Q42'], CAKE = 'Q40', GIFT_MAX = 10;
var CARDS = ['생일 축하해!', '늘 고마워!', '태어나 줘서 고마워!', '행복한 하루 보내!', '앞으로도 친하게 지내자!'];
/** 친구에게 줄 수 있는 응원 스티커. 직접 쓰는 글은 없음 */
var CHEERS = ['집이 멋져요', '반가워요', '고마워요', '오늘도 힘내요', '다음에 같이 놀아요', '참 잘했어요'];

/** 마을에 지을 수 있는 곳: [이름, 건설비]. 학급금고에 코인이 들어올 때마다 건설 기금이 같은 만큼 쌓임 */
var BUILDINGS = {
  fountain: ['분수 광장', 500], playground: ['놀이터', 800], track: ['운동장', 1200], arcade: ['게임장', 1500], quiz: ['퀴즈 무대', 1800],
  pond: ['연못 공원', 2000], camp: ['캠핑장', 2200], library: ['도서관', 2500], wheel: ['대관람차', 3500]
};

/* ───────── 화면 열기 ───────── */

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('우리 반 마을')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ───────── 화면에서 부르는 유일한 통로 ───────── */

function api(action, data, token, preview, rid) {
  try {
    data = data || {};
    if (action === 'bell') return { ok: true, bell: bell_(data, token, preview) };
    var who = who_(token, preview);
    if (who.role === 'student' && !preview) CacheService.getScriptCache().put('ON' + who.no, String(now_().getTime()), 180); // 접속 중 표시 (3분 뒤 저절로 사라짐)
    if (action === 'state') return { ok: true, state: state_(who) };
    if (has_(DOOR_, action)) {
      if (who.role !== 'student') fail_('학생만 할 수 있어요.');
      return DOOR_[action](data, who);
    }

    var fn, need;
    if (has_(OPEN_, action)) { fn = OPEN_[action]; need = 'any'; }
    else if (has_(STUDENT_, action)) { fn = STUDENT_[action]; need = 'student'; }
    else if (has_(SHOP_, action)) { fn = SHOP_[action]; need = 'shop'; }
    else if (has_(DESK_, action)) { fn = DESK_[action]; need = 'bank'; }
    else if (has_(GUARD_, action)) { fn = GUARD_[action]; need = 'guard'; }
    else if (has_(TEACHER_, action)) { fn = TEACHER_[action]; need = 'teacher'; }
    else fail_('알 수 없는 요청이에요.');

    var lock = LockService.getScriptLock();
    if (!lock.tryLock(15000)) return { ok: false, retry: true, msg: '지금 많이 붐벼요. 잠시 뒤에 다시 눌러 주세요.' };
    try {
      cfgCache_ = null;
      who = who_(token, preview); // 기다리는 동안 바뀌었을 수 있어 다시 확인
      if (need === 'student' && who.role !== 'student') fail_('학생만 할 수 있어요.');
      if (need === 'teacher' && who.role !== 'teacher') fail_('선생님만 할 수 있어요.');
      if (need === 'shop' && who.role !== 'teacher' && !(who.role === 'student' && perm_(who.no) === 'shop')) fail_('매점 주인만 할 수 있어요.');
      if (need === 'bank' && who.role !== 'teacher' && !(who.role === 'student' && perm_(who.no) === 'bank')) fail_('은행원만 할 수 있어요.');
      if (need === 'guard' && !(who.role === 'student' && perm_(who.no) === 'guard')) fail_('마을 지킴이만 할 수 있어요.');

      // 같은 요청이 두 번 도착해도 코인이 두 번 움직이지 않게 함
      var cache = CacheService.getScriptCache();
      var key = rid ? 'R' + String(rid).slice(0, 60) : '';
      var done = key ? cache.get(key) : null;
      var out;
      if (done) out = JSON.parse(done);
      else {
        out = fn(data, who, preview) || {};
        SpreadsheetApp.flush();
        if (key) cache.put(key, JSON.stringify(out), 600);
      }
      var next = who_(out.token || token, preview);
      return { ok: true, msg: out.msg || '', token: out.token || '', extra: out.extra || null, state: state_(next) };
    } finally {
      lock.releaseLock();
    }
  } catch (e) {
    if (e && e.forUser) return { ok: false, msg: e.message };
    console.error(e && e.stack || e);
    return { ok: false, msg: '문제가 생겼어요. 잠시 뒤에 다시 해 보고, 계속되면 선생님께 알려 주세요.' };
  }
}

function has_(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
function fail_(msg) { var e = new Error(msg); e.forUser = true; throw e; }

/* ───────── 누구인지 확인 ───────── */

function who_(token, preview) {
  var me = Session.getActiveUser().getEmail();
  var owner = Session.getEffectiveUser().getEmail();
  var isOwner = !!me && me === owner;
  if (isOwner && !preview) return { role: 'teacher' };
  if (!installed_()) return { role: 'guest', reason: 'closed' };

  var students = read_('학생'), s = null;
  if (me && !isOwner) {
    var mark = hash_('acct:' + me);
    s = find_(students, '계정', mark);
  } else if (token) {
    var no = CacheService.getScriptCache().get('T' + String(token).slice(0, 80));
    if (no) s = find_(students, '번호', Number(no));
  }
  return s ? { role: 'student', no: s['번호'] } : { role: 'guest', reason: 'login' };
}

/** 번호 대신 쓰는 두 글자 이름표 (AA, KB …). 반마다, 학년도마다 다르게 섞이고 서로 겹치지 않음 */
var TAG_ = 'ABCDEFGHKMNPRTYZQ', tagKey_ = null;
function tag_(no) {
  if (!no) return '';
  var year = cfg_('학년도');
  if (!tagKey_ || tagKey_.year !== year) { var x = hash_('tag:' + year), a = 18 + parseInt(x.slice(1, 7), 16) % 253; tagKey_ = { year: year, a: a % 17 ? a : a + 1, b: parseInt(x.slice(7, 13), 16) % 289 }; }
  var n = (tagKey_.a * no + tagKey_.b) % 289;
  return TAG_.charAt(Math.floor(n / 17)) + TAG_.charAt(n % 17);
}

/** 지금 접속해 있는 학생 */
function online_(students) {
  var got = CacheService.getScriptCache().getAll(students.map(function (s) { return 'ON' + s['번호']; })), t = now_().getTime(), out = {};
  students.forEach(function (s) { var v = got['ON' + s['번호']]; if (v && t - Number(v) < 180000) out[s['번호']] = 1; });
  return out;
}

function secret_() {
  var p = PropertiesService.getScriptProperties(), v = p.getProperty('SECRET');
  if (!v) { v = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('SECRET', v); }
  return v;
}

function hash_(text) {
  var bytes = Utilities.computeHmacSha256Signature(String(text), secret_());
  return 'h' + bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

function perm_(no) {
  var s = find_(read_('학생'), '번호', no);
  var j = s && find_(read_('직업'), 'id', s['직업']);
  return j ? j['권한'] : '';
}

/* ───────── 시트 읽고 쓰기 ───────── */

function sheet_(name) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name); }

function installed_() { return !!sheet_('설정') && Number(cfg_('학년도')) > 0; }

function read_(name) {
  var sh = sheet_(name), cols = SCHEMA[name], out = [];
  if (!sh || sh.getLastRow() < 2) return out;
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, cols.length).getValues();
  for (var i = 0; i < v.length; i++) {
    if (v[i][0] === '' || v[i][0] === null) continue;
    var o = { _r: i + 2 };
    for (var c = 0; c < cols.length; c++) {
      var x = v[i][c];
      if (x instanceof Date) x = Utilities.formatDate(x, TZ, cols[c] === '시각' ? 'yyyy-MM-dd HH:mm' : 'yyyy-MM-dd');
      if (cols[c] in NUMERIC && name !== '설정') x = Number(x) || 0;
      else x = String(x);
      o[cols[c]] = x;
    }
    out.push(o);
  }
  return out;
}

/** 시트가 글자를 수식·날짜·숫자로 바꾸지 않도록 막음 */
function cell_(x) {
  if (typeof x === 'string' && /^[=+\-@.\d]/.test(x)) return "'" + x;
  return x === undefined || x === null ? '' : x;
}

function row_(name, o) { return SCHEMA[name].map(function (c) { return cell_(o[c]); }); }

function write_(name, o) { sheet_(name).getRange(o._r, 1, 1, SCHEMA[name].length).setValues([row_(name, o)]); }

function append_(name, list) {
  if (!list.length) return;
  var sh = sheet_(name), start = sh.getLastRow() + 1, lack = start + list.length - 1 - sh.getMaxRows();
  if (lack > 0) sh.insertRowsAfter(sh.getMaxRows(), lack + 50);
  sh.getRange(start, 1, list.length, SCHEMA[name].length).setValues(list.map(function (o) { return row_(name, o); }));
}

function remove_(name, o) { sheet_(name).deleteRow(o._r); }

/** 한 열만 한꺼번에 저장 */
function writeCol_(name, col, list) {
  if (!list.length) return;
  var sh = sheet_(name), c = SCHEMA[name].indexOf(col) + 1;
  var range = sh.getRange(2, c, sh.getLastRow() - 1, 1), v = range.getValues();
  list.forEach(function (o) { v[o._r - 2][0] = cell_(o[col]); });
  range.setValues(v);
}

function find_(list, key, val) {
  for (var i = 0; i < list.length; i++) if (list[i][key] === val) return list[i];
  return null;
}

var cfgCache_ = null;
function cfgAll_() {
  if (!cfgCache_) {
    cfgCache_ = {};
    read_('설정').forEach(function (r) { cfgCache_[r['항목']] = r; });
  }
  return cfgCache_;
}
function cfg_(key) { var r = cfgAll_()[key]; return r ? r['값'] : DEFAULTS[key]; }
function setCfg_(key, val) {
  var r = cfgAll_()[key];
  if (r) { r['값'] = String(val); write_('설정', { _r: r._r, '항목': key, '값': val }); }
  else { append_('설정', [{ '항목': key, '값': val }]); cfgCache_ = null; }
}

function id_(prefix) { return prefix + Utilities.getUuid().replace(/-/g, '').slice(0, 10); }

/* ───────── 날짜 ───────── */

function now_() { return new Date(); }
function stamp_() { return Utilities.formatDate(now_(), TZ, 'yyyy-MM-dd HH:mm'); }
function day_(d) { return Utilities.formatDate(d || now_(), TZ, 'yyyy-MM-dd'); }
function monday_() {
  var d = now_(), dow = Number(Utilities.formatDate(d, TZ, 'u'));
  return day_(new Date(d.getTime() - (dow - 1) * 86400000));
}
function period_(cycle) { return cycle === '매일' ? 'D' + day_() : cycle === '매주' ? 'W' + monday_() : 'ONCE'; }
function schoolYear_() {
  var p = day_().split('-');
  return Number(p[1]) >= 3 ? Number(p[0]) : Number(p[0]) - 1;
}
function daysToReset_() {
  var p = day_().split('-').map(Number), y = p[1] >= 3 ? p[0] + 1 : p[0];
  return Math.round((Date.UTC(y, 2, 1) - Date.UTC(p[0], p[1] - 1, p[2])) / 86400000);
}

/* ───────── 입력값 확인 ───────── */

function int_(v, min, max, label) {
  var n = Number(v);
  if (v === '' || v === null || !isFinite(n) || Math.floor(n) !== n || n < min || n > max) fail_(label + '은(는) ' + min + '부터 ' + max + ' 사이 숫자로 적어 주세요.');
  return n;
}
function text_(v, max, label) {
  v = String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').trim();
  if (!v) fail_(label + '을(를) 적어 주세요.');
  if (v.length > max) fail_(label + '은(는) ' + max + '글자까지 쓸 수 있어요.');
  return v;
}
function name_(v, no) {
  v = text_(v, 8, '별명');
  if (!/^[가-힣a-zA-Z0-9 ]+$/.test(v)) fail_('별명에는 한글, 영어, 숫자만 쓸 수 있어요.');
  read_('학생').forEach(function (s) { if ((s['별명'] === v || s['새별명'] === v) && s['번호'] !== no) fail_('이미 쓰고 있는 별명이에요.'); });
  return v;
}

/* ───────── 코인 이동 (모든 코인은 여기로만 움직임) ───────── */

/**
 * list: [{no, amt, type, memo, ref}]  amt > 0 금고→학생, amt < 0 학생→금고
 * tr: 금고가 달라지는 만큼. 적지 않으면 학생 지갑과 반대로 움직임. 은행에 맡긴 돈은 금고 돈이 아니므로 0
 * 학급금고 + 학생 지갑 + 은행에 맡긴 돈의 합은 '발행'할 때만 바뀐다.
 */
function move_(list, by) {
  if (!list.length) return [];
  var students = read_('학생'), byNo = {}, touched = {}, treasury = Number(cfg_('금고')), rows = [], at = stamp_();
  students.forEach(function (s) { byNo[s['번호']] = s; });
  list.forEach(function (x) {
    var s = byNo[x.no];
    if (!s) fail_(tag_(x.no) + ' 학생을 찾을 수 없어요.');
    var tr = x.tr === undefined ? -x.amt : x.tr;
    s['지갑'] += x.amt;
    treasury += tr;
    touched[x.no] = s;
    if (s['지갑'] < 0) fail_('지갑에 코인이 ' + (-s['지갑']) + '개 모자라요.');
    rows.push({ id: id_('T'), '시각': at, '번호': x.no, '종류': x.type, '금액': x.amt, '금고': tr, '메모': x.memo || '', '처리': by, '취소': '', '참조': x.ref || '' });
  });
  if (treasury < 0) fail_('학급금고에 코인이 ' + (-treasury) + '개 모자라요.');
  writeCol_('학생', '지갑', Object.keys(touched).map(function (k) { return touched[k]; }));
  var income = 0;
  list.forEach(function (x) { if (x.amt < 0 && x.tr === undefined && x.type !== '벌금' && x.type !== '되돌림' && x.type !== '정리') income -= x.amt; });
  if (income) setCfg_('건설기금', fund_() + income);
  setCfg_('금고', treasury);
  append_('거래', rows);
  return rows;
}

/** 벌금은 금고로 돌아오지만 건설 기금에는 넣지 않음 (벌금이 많을수록 좋은 일이 되지 않게) */
/** 건설 기금: 이전 버전에서 올라온 반은 그동안 금고에 들어온 코인으로 시작 */
function fund_() {
  if (cfgAll_()['건설기금']) return Number(cfg_('건설기금'));
  return read_('거래').reduce(function (a, t) { return a + (t['금액'] < 0 && t['금고'] > 0 && !t['취소'] && t['종류'] !== '벌금' && t['종류'] !== '되돌림' && t['종류'] !== '정리' ? -t['금액'] : 0); }, 0);
}
function built_() { return json_(cfg_('건물'), []).filter(function (id) { return has_(BUILDINGS, id); }); }
function cost_(id) { return Math.round(BUILDINGS[id][1] * (Number(cfg_('건설비')) || 1)); }
function place_(id) { if (!has_(BUILDINGS, id)) fail_('지을 수 없는 곳이에요.'); return BUILDINGS[id][0]; }

/* ───────── 선물 ───────── */

/** 나중에 생긴 시트는 처음 쓸 때 만듦 */
function need_(name) { if (sheet_(name)) return; var sh = SpreadsheetApp.getActiveSpreadsheet().insertSheet(name); sh.getRange(1, 1, 1, SCHEMA[name].length).setValues([SCHEMA[name]]).setFontWeight('bold').setBackground('#D6ECFF'); sh.setFrozenRows(1); }
function rulesSample_() { need_('규칙'); append_('규칙', [['친구 도와주기', '보너스', 5], ['스스로 교실 정리하기', '보너스', 5], ['우리 반 목표 이루기', '보너스', 10], ['자리 정리 안 하기', '벌금', 3], ['약속 시간 어기기', '벌금', 3]].map(function (r) { return { id: id_('R'), '이름': r[0], '종류': r[1], '금액': r[2] }; })); }
function rules_() { return read_('규칙').map(function (r) { return { id: r.id, name: r['이름'], fine: r['종류'] === '벌금', n: r['금액'] }; }); }
function gifts_() { return read_('선물'); }
/** 이전 버전에서 올라온 반에는 '선물' 시트가 없으므로 처음 쓸 때 만듦 */
function putGift_(to, from, id, name, price, k) {
  need_('선물');
  append_('선물', [{ id: id_('G'), '시각': stamp_(), '받는이': to, '보낸이': from, '아이템': id, '이름': name, '값': price, '말': k, '상태': '새것' }]);
}
function price_(id) { var t = WEAR[id.charAt(0)] || HOUSE[id.charAt(0)] || INSIDE[id.charAt(0)]; return t ? t[Number(id.slice(1))] : undefined; }
/** 지금 축하하는 중이면 {f 시작, u 끝} */
function bday_(s) { var b = json_(s['생일'], {}); return b.u && b.u >= day_() ? b : null; }
function bdayKid_(no, me) { var s = find_(read_('학생'), '번호', no); if (!s || !bday_(s)) fail_('지금은 생일을 축하하는 기간이 아니에요.'); if (no === me) fail_('내 선물은 친구들이 준비해 줄 거예요!'); return s; }
function giftIds_(s) {
  var max = Number(cfg_('선물한도')), own = json_(s['보유'], []), wait = gifts_().filter(function (g) { return g['받는이'] === s['번호'] && g['상태'] === '새것'; }).map(function (g) { return g['아이템']; }), out = [];
  [WEAR, HOUSE, INSIDE].forEach(function (t) { Object.keys(t).forEach(function (k) { t[k].forEach(function (p, i) { var id = k + i; if (p > 0 && p <= max && id !== CAKE && own.indexOf(id) < 0 && wait.indexOf(id) < 0) out.push(id); }); }); });
  return out;
}
/** 지난 축하 기간은 지우고, 올해 축하했다는 표시만 남김 */
function tidyBday_() { read_('학생').forEach(function (s) { var b = json_(s['생일'], {}); if (b.u && b.u < day_()) { s['생일'] = JSON.stringify({ y: b.y }); write_('학생', s); } }); }

/** 친구에게 보이는 펫: 확인받은 이름과, 소개했을 때만 소개말 */
function petCard_(s) { var v = petView_(s); return v ? { k: v.k, s: v.stage, cen: v.cen, on: v.on, name: v.on ? v.name : '', a: v.on ? v.a : 0, b: v.on ? v.b : 0, days: v.on ? v.days : 0 } : null; }
function petWaits_(s) { var all = pets_(s); return Object.keys(all).map(function (k) { return all[k].nw; }).filter(Boolean).join(', '); }

function by_(who) { return who.role === 'teacher' ? '선생님' : tag_(who.no); }

/* ───────── 누구나: 로그인 ───────── */

var OPEN_ = {
  login: function (d, who, preview) {
    if (!installed_()) fail_('선생님이 아직 마을을 열지 않았어요.');
    var me = Session.getActiveUser().getEmail(), isOwner = !!me && me === Session.getEffectiveUser().getEmail();
    var students = read_('학생'), code = String(d.code || '').trim().toUpperCase(), s = students.filter(function (x) { return tag_(x['번호']) === code; })[0];
    if (!s) fail_('이름표나 PIN이 맞지 않아요.');
    var t = now_().getTime();
    if (s['잠금'] > t) fail_('PIN을 여러 번 틀려서 잠겼어요. ' + Math.ceil((s['잠금'] - t) / 60000) + '분 뒤에 다시 하거나 선생님께 말해요.');
    if (s['PIN'] !== hash_('pin:' + s['번호'] + ':' + String(d.pin))) {
      s['실패']++;
      if (s['실패'] >= 5) { s['실패'] = 0; s['잠금'] = t + 600000; }
      write_('학생', s);
      return { msg: '이름표나 PIN이 맞지 않아요.', extra: { loginFail: true } };
    }
    if (me && !isOwner) {
      var mark = hash_('acct:' + me), other = find_(students, '계정', mark);
      if (other && other !== s) fail_('이 구글 계정은 이미 다른 이름표에 연결되어 있어요. 선생님께 말해요.');
      if (s['계정'] && s['계정'] !== mark) fail_('이 이름표는 이미 다른 구글 계정에 연결되어 있어요. 선생님께 말해요.');
      s['계정'] = mark;
    }
    s['실패'] = 0; s['잠금'] = 0;
    write_('학생', s);
    var token = Utilities.getUuid();
    CacheService.getScriptCache().put('T' + token, String(s['번호']), 21600);
    return { token: token, msg: s['별명'] ? s['별명'] + ', 어서 와요!' : '반가워요!' };
  }
};

/* ───────── 학생 ───────── */

var STUDENT_ = {
  rename: function (d, who) {
    var s = find_(read_('학생'), '번호', who.no);
    if (s['별명'] || s['새별명']) fail_('별명을 바꾸고 싶으면 선생님께 말해요.');
    s['새별명'] = name_(d.name, who.no);
    write_('학생', s);
    return { msg: s['새별명'] + ', 마을에 온 걸 환영해요!' };
  },

  /** 할 일을 다 했다고 알리기 (한 번 더 누르면 거두기) */
  check: function (d, who) {
    var t = null;
    tasks_(who.no).forEach(function (x) { if (x.kind === d.kind && x.ref === d.ref) t = x; });
    if (!t) fail_('없어진 할 일이에요. 새로 고쳐 보세요.');
    if (t.state === '승인') fail_('이미 확인받은 일이에요.');
    if (t.state === '대기') {
      remove_('확인', find_(read_('확인'), 'id', t.checkId));
      return { msg: '알린 것을 거두었어요.' };
    }
    append_('확인', [{ id: id_('C'), '날짜': 'D' + day_(), '번호': who.no, '종류': t.kind, '대상': t.ref, '이름': t.name, '보상': t.pay, '기간': t.period, '상태': '대기', '지급': '' }]);
    return { msg: '선생님께 알렸어요!' };
  },

  order: function (d, who) {
    var it = find_(read_('물건'), 'id', d.id);
    if (!it) fail_('없어진 물건이에요.');
    var qty = int_(d.qty, 1, 10, '개수');
    var waiting = read_('주문').filter(function (o) { return o['상태'] === '대기'; });
    var held = 0, mine = 0;
    waiting.forEach(function (o) { if (o['물건'] === it.id) held += o['수량']; if (o['번호'] === who.no) mine += o['금액']; });
    if (it['재고'] - held < qty) fail_('물건이 모자라요.');
    var cost = Number(it['값']) * qty, s = find_(read_('학생'), '번호', who.no);
    if (s['지갑'] < mine + cost) fail_('지갑에 코인이 모자라요.');
    append_('주문', [{ id: id_('O'), '시각': stamp_(), '번호': who.no, '물건': it.id, '이름': it['이름'], '수량': qty, '금액': cost, '상태': '대기', '처리': '' }]);
    return { msg: '주문했어요. 매점 주인에게 가 보세요!' };
  },

  cancelOrder: function (d, who) {
    var o = find_(read_('주문'), 'id', d.id);
    if (!o || o['번호'] !== who.no || o['상태'] !== '대기') fail_('취소할 수 없는 주문이에요.');
    o['상태'] = '취소'; write_('주문', o);
    return { msg: '주문을 취소했어요.' };
  },

  donate: function (d, who) {
    var n = int_(d.amount, 1, 100000, '코인');
    move_([{ no: who.no, amt: -n, type: '기부', memo: '마을 건설' }], by_(who));
    return { msg: '고마워요! 건설 기금에 ' + n + ' 코인이 더해졌어요.' };
  },

  dress: function (d, who) { var me = find_(read_('학생'), '번호', who.no), b = avatar_(me).p; wear_(d, who, WEAR, SLOTS, '캐릭터', '꾸미기', free_(find_(read_('직업'), 'id', me['직업']))); var s = find_(read_('학생'), '번호', who.no), a = avatar_(s).p; if (a !== b) { petSwap_(s, b, a); write_('학생', s); } return { msg: '멋지게 갈아입었어요!' }; },
  house: function (d, who) { wear_(d, who, HOUSE, ROOMS, '집', '집 꾸미기'); return { msg: '우리 집이 새로워졌어요!' }; },

  /** 펫 돌보기: 먹이, 놀기, 씻기는 무료. 간식과 병원은 코인이 듦 */
  petCare: function (d, who) {
    var v = myPet_(who), now = petClock_(), k = String(d.k), say = { f: '냠냠! 배가 불러요.', p: '신나게 놀았어요!', w: '보송보송 깨끗해졌어요!' };
    if (v.cen) fail_('지금은 돌봄 센터에 있어요.');
    if (k === 'heal') {
      if (!v.sick) fail_('아픈 곳이 없어요.');
      move_([{ no: who.no, amt: -PET.heal, type: '펫 병원', memo: '치료' }], by_(who));
      petSave_(who.no, v.k, function (r) { r.f = r.p = r.w = now; r.j = now; }); return { msg: '치료를 받고 다 나았어요!' };
    }
    if (v.sick) fail_('펫이 아파요. 병원에 가거나 돌봄 센터에 맡겨 주세요.');
    if (/^t[0-9]$/.test(k)) {
      var t = PET.treat[Number(k.slice(1))]; if (!t) fail_('없는 물건이에요.');
      if (v.joy) fail_('오늘은 이미 아주 행복해요. 내일 또 사 주세요.');
      move_([{ no: who.no, amt: -t[1], type: '펫 ' + t[2], memo: t[0] }], by_(who)); petSave_(who.no, v.k, function (r) { r.j = now; }); return { msg: t[0] + ' 덕분에 아주 행복해해요!' };
    }
    if (!has_(say, k)) fail_('할 수 없는 일이에요.');
    petSave_(who.no, v.k, function (r) { r[k] = now; if (r.d !== now) { r.d = now; r.g++; } });
    return { msg: say[k] };
  },
  petName: function (d, who) { var v = myPet_(who), n = text_(d.name, 8, '이름'); if (!/^[가-힣a-zA-Z0-9 ]+$/.test(n)) fail_('이름에는 한글, 영어, 숫자만 쓸 수 있어요.'); petSave_(who.no, v.k, function (r) { r.nw = n; }); return { msg: n + '! 멋진 이름이에요. 선생님이 확인하면 친구들에게 보여요.' }; },
  petAuto: function (d, who) {
    var v = myPet_(who);
    if (!d.on) { petSave_(who.no, v.k, function (r) { r.auto = 0; }); return { msg: '자동 먹이를 껐어요. 이번 주까지는 저절로 먹어요.' }; }
    if (v.cen || v.sick) fail_('펫이 건강하게 집에 있을 때 켤 수 있어요.');
    var s = find_(read_('학생'), '번호', who.no), r = pets_(s)[v.k] || {}, paid = r.u !== undefined && r.u >= petClock_();
    if (!paid && s['지갑'] < PET.min) fail_('지갑에 ' + PET.min + ' 코인이 있어야 켤 수 있어요. 먹이는 언제나 무료로 직접 줄 수 있어요.');
    if (paid) petSave_(who.no, v.k, function (q) { q.auto = monday_(); }); else petPay_(who.no, v.k, by_(who));
    return { msg: '자동 먹이를 켰어요!' };
  },
  /** 돌봄 센터: 무료. 아픈 펫은 하루 지나야 데려올 수 있음 */
  petCenter: function (d, who) {
    var v = myPet_(who), now = petClock_();
    if (d.go) { if (v.cen) fail_('이미 돌봄 센터에 있어요.'); petSave_(who.no, v.k, function (r) { r.cen = now; r.ill = v.sick ? 1 : 0; }); return { msg: '돌봄 센터에 맡겼어요. 언제든 데리러 오세요.' }; }
    if (!v.cen) fail_('펫은 지금 함께 있어요.');
    if (!v.ready) fail_('아직 치료하는 중이에요. 다음 평일에 데리러 오세요.');
    petSave_(who.no, v.k, function (r) { if (r.ill) { r.f = r.p = r.w = now - 1; } else { var n = now - r.cen; petShift_(r, n); } delete r.cen; delete r.ill; });
    return { msg: '다시 만나서 반가워요!' };
  },
  petIntro: function (d, who) { var v = myPet_(who), a = int_(d.a, 0, PET_IS.length - 1, '성격'), b = int_(d.b, 0, PET_LIKE.length - 1, '좋아하는 것'); petSave_(who.no, v.k, function (r) { r.a = a; r.b = b; r.on = d.on ? 1 : 0; }); return { msg: d.on ? '친구들에게 소개했어요!' : '소개를 거두었어요.' }; },
  /** 친구 펫 쓰다듬기: 소개한 펫만, 하루 한 번 */
  petPat: function (d, who) {
    var no = Number(d.no), s = find_(read_('학생'), '번호', no), v = s && petView_(s), day = day_();
    if (!v || no === who.no || !v.on || v.cen) fail_('쓰다듬을 수 없는 펫이에요.');
    if ((petRec_(pets_(s), v.k, 0).pat || []).some(function (x) { return x[0] === who.no && x[1] === day; })) fail_('오늘은 이미 쓰다듬었어요. 내일 또 만나요!');
    petSave_(no, v.k, function (r) { r.pat = (r.pat || []).concat([[who.no, day]]).slice(-8); });
    return { msg: '쓰담쓰담! 좋아하는 것 같아요.' };
  },

  /** 집 안 꾸미기: 놓은 가구 가운데 아직 없는 것만 삼 */
  room: function (d, who) {
    var used = {}, items = (Array.isArray(d.i) ? d.i : []).map(function (x) {
      var q = (Array.isArray(x) ? x : []).slice(0, 4).map(Number);
      if (q.length !== 4 || q.some(function (v) { return Math.floor(v) !== v; }) || INSIDE.Q[q[0]] === undefined || used[q[0]] || Math.abs(q[1]) > 14 || Math.abs(q[2]) > 14 || q[3] < 0 || q[3] > 3) fail_('놓을 수 없는 가구가 있어요.');
      used[q[0]] = 1; return q;
    });
    var want = [['A', d.A], ['B', d.B], ['C', d.C]].concat(items.map(function (q) { return ['Q', q[0]]; }));
    var s = find_(read_('학생'), '번호', who.no), own = json_(s['보유'], []), list = [], names = d.names || {};
    want.forEach(function (w) {
      var n = Number(w[1]), price = INSIDE[w[0]][n], id = w[0] + n;
      if (Math.floor(n) !== n || price === undefined) fail_('고를 수 없는 모습이에요.');
      if (GIFT_ONLY.indexOf(id) >= 0 && own.indexOf(id) < 0) fail_('선물로만 받을 수 있는 가구예요.');
      if (price > 0 && own.indexOf(id) < 0) { list.push({ no: who.no, amt: -price, type: '집 안 꾸미기', memo: String(names[id] || '가구').replace(/[<>=]/g, '').slice(0, 12), ref: id }); own.push(id); }
    });
    move_(list, by_(who));
    s = find_(read_('학생'), '번호', who.no);
    s['방'] = JSON.stringify({ A: Number(d.A), B: Number(d.B), C: Number(d.C), i: items }); s['보유'] = JSON.stringify(own);
    write_('학생', s);
    return { msg: '집 안이 새로워졌어요!' };
  },

  gift: function (d, who) {
    var s = bdayKid_(Number(d.no), who.no), id = String(d.id), k = int_(d.k, 0, CARDS.length - 1, '카드'), from = bday_(s).f, all = gifts_().filter(function (g) { return g['받는이'] === s['번호'] && g['시각'].slice(0, 10) >= from; });
    if (all.some(function (g) { return g['보낸이'] === who.no; })) fail_('이 친구에게는 이미 선물했어요. 마음이 잘 전해질 거예요!');
    if (all.filter(function (g) { return g['보낸이']; }).length >= GIFT_MAX) fail_('선물 상자가 가득 찼어요. 대신 응원 스티커를 보내 보세요.');
    if (giftIds_(s).indexOf(id) < 0) fail_('이미 가지고 있거나 다른 친구가 고른 선물이에요. 다른 것을 골라 주세요.');
    var price = price_(id), name = String(d.name || '선물').replace(/[<>=]/g, '').slice(0, 12);
    move_([{ no: who.no, amt: -price, type: '선물', memo: name, ref: id }], by_(who));
    putGift_(s['번호'], who.no, id, name, price, k);
    return { msg: '선물을 예쁘게 포장해서 보냈어요!' };
  },
  /** 선물 열기: 그사이 스스로 산 물건이면 값만큼 코인으로 바꿔 받음 */
  openGift: function (d, who) {
    var g = find_(gifts_(), 'id', d.id);
    if (!g || g['받는이'] !== who.no || g['상태'] !== '새것') fail_('열 수 없는 선물이에요.');
    var s = find_(read_('학생'), '번호', who.no), own = json_(s['보유'], []), dup = own.indexOf(g['아이템']) >= 0;
    if (dup) move_([{ no: who.no, amt: Number(g['값']), type: '선물 바꿈', memo: g['이름'], ref: g.id }], by_(who));
    else { own.push(g['아이템']); s['보유'] = JSON.stringify(own); write_('학생', s); }
    g['상태'] = '열음'; write_('선물', g);
    return { msg: dup ? '이미 가지고 있어서 ' + g['값'] + ' 코인으로 받았어요!' : '선물을 열었어요!', extra: { item: g['아이템'], dup: dup } };
  },

  /* 은행. 큰 금액은 선생님이 확인한 뒤에 움직임 */
  bankIn: function (d, who) { return bankAsk_('예금', int_(d.amount, 1, 100000, '코인'), who); },
  bankOut: function (d, who) { return bankAsk_('찾기', int_(d.amount, 1, 100000, '코인'), who); },
  bankStop: function (d, who) { var c = bankWait_(who.no); if (!c) fail_('기다리는 신청이 없어요.'); remove_('확인', c); return { msg: '신청을 거두었어요.' }; },
  /** 적금 시작: 첫 번째 돈은 바로 내고, 다음부터 주급날마다 지갑에서 저절로 나감 */
  saveOpen: function (d, who) {
    bankOn_(); var n = int_(d.amount, 1, 1000, '코인'); if (BANK.pays.indexOf(n) < 0) fail_('고를 수 없는 금액이에요.');
    if (acct_(who.no, '적금')) fail_('이미 적금을 하고 있어요.');
    move_([{ no: who.no, amt: -n, tr: 0, type: '적금', memo: '1번째' }], by_(who)); need_('은행'); need_('통장');
    var a = { id: id_('B'), '번호': who.no, '종류': '적금', '남은돈': n, '주최저': 0, '조각': 0, '회차': 1, '주금액': n, '마지막': 'W' + monday_(), '시작': day_(), '상태': '중' };
    append_('은행', [a]); append_('통장', [slip_(a, '적금', n, '1번째')]);
    return { msg: '적금을 시작했어요! ' + BANK.weeks + '번을 채워 봐요.' };
  },
  /** 적금 끝내기: 다 채웠으면 보너스까지, 아니면 낸 돈만 모두 돌려받음 */
  saveClose: function (d, who) {
    var a = acct_(who.no, '적금'); if (!a) fail_('하고 있는 적금이 없어요.');
    var full = a['회차'] >= BANK.weeks, plus = full ? saveBonus_(a) : 0, sum = a['남은돈'];
    if (!full && !d.early) fail_('아직 다 채우지 않았어요.');
    if (plus > Number(cfg_('금고'))) fail_('지금은 학급금고에 보너스 줄 코인이 모자라요. 선생님께 말해요.');
    move_([{ no: who.no, amt: sum, tr: 0, type: '적금 찾기', memo: full ? '다 채움' : '중간에 그만둠' }].concat(plus ? [{ no: who.no, amt: plus, type: '적금 보너스', memo: BANK.weeks + '번 채움' }] : []), by_(who));
    a['남은돈'] = 0; a['상태'] = '끝'; write_('은행', a); append_('통장', [slip_(a, '찾기', -sum, full ? '다 채움' : '중간에 그만둠')]);
    return { msg: full ? '축하해요! ' + (sum + plus) + ' 코인을 받았어요.' : '낸 돈 ' + sum + ' 코인을 모두 돌려받았어요.' };
  },

  /** 용돈 기입장 전체 (인쇄용) */
  ledger: function (d, who) { return { extra: { books: books_([who.no], d.span) } }; },

  /** 응원 스티커: 정해진 말만, 한 친구에게 하루 한 번 */
  cheer: function (d, who) {
    var k = int_(d.k, 0, CHEERS.length - 1, '스티커'), s = find_(read_('학생'), '번호', Number(d.no)), day = day_();
    if (!s || s['번호'] === who.no || !(s['별명'] || s['새별명'])) fail_('스티커를 줄 수 없는 친구예요.');
    var list = json_(s['응원'], []);
    if (list.some(function (c) { return c[0] === who.no && c[2] === day; })) fail_('이 친구에게는 오늘 이미 스티커를 줬어요. 내일 또 줄 수 있어요.');
    list.push([who.no, k, day]); s['응원'] = JSON.stringify(list.slice(-30));
    write_('학생', s);
    return { msg: "'" + CHEERS[k] + "' 스티커를 붙였어요!" };
  }
};

/* ───────── 은행 ───────── */

/** big 선생님이 확인하는 금액, weeks 적금 횟수, pays 적금으로 고를 수 있는 금액 */
var BANK = { big: 100, weeks: 8, pays: [5, 10, 15, 20, 30] }, BANK_TX = ['예금', '예금 찾기', '적금', '적금 찾기', '적금 보너스', '예금 이자'];
function bankOn_() { if (cfg_('은행') !== 'O') fail_('지금은 은행 문을 닫았어요. 맡긴 돈을 찾는 것만 할 수 있어요.'); }
function acct_(no, kind, all) { return (all || read_('은행')).filter(function (a) { return a['번호'] === no && a['종류'] === kind && a['상태'] === '중'; })[0] || null; }
function bankWait_(no) { return read_('확인').filter(function (c) { return c['번호'] === no && isBank_(c) && c['상태'] === '대기'; })[0] || null; }
/** 은행 신청. bank 는 선생님이 확인하는 큰돈, teller 는 은행원 창구 */
function isBank_(c) { return c['종류'] === 'bank' || c['종류'] === 'teller'; }
/** 은행원을 맡은 학생이 있고 창구를 켜 두었을 때만 창구를 거침. 아니면 바로 처리 */
function desk_() {
  if (cfg_('창구') !== 'O') return false; var jobs = read_('직업').filter(function (j) { return j['권한'] === 'bank'; }).map(function (j) { return j.id; });
  return jobs.length > 0 && read_('학생').some(function (s) { return jobs.indexOf(s['직업']) >= 0; });
}
function saveBonus_(a) { return Math.round(a['남은돈'] * Number(cfg_('적금보너스')) / 100); }
/** 이번 주급날에 통장에 들어올 이자 */
function interest_(a) { return Math.floor((a['조각'] + a['주최저'] * Number(cfg_('예금이자'))) / 100); }
function slip_(a, type, amt, memo) { return { id: id_('S'), '시각': stamp_(), '번호': a['번호'], '계좌': a['종류'], '종류': type, '금액': amt, '남은돈': a['남은돈'], '메모': memo || '' }; }
function bankAsk_(kind, n, who) {
  var s = find_(read_('학생'), '번호', who.no);
  bankCheck_(kind, n, s); if (bankWait_(who.no)) fail_('선생님 확인을 기다리는 신청이 있어요. 먼저 거두거나 기다려 주세요.');
  var small = n <= BANK.big; if (small && (perm_(who.no) === 'bank' || !desk_())) { bankDo_(kind, n, who.no, by_(who)); return { msg: kind === '예금' ? n + ' 코인을 맡겼어요.' : n + ' 코인을 찾았어요.' }; }
  append_('확인', [{ id: id_('C'), '날짜': 'D' + day_(), '번호': who.no, '종류': small ? 'teller' : 'bank', '대상': kind, '이름': kind === '예금' ? '은행에 맡기기' : '은행에서 찾기', '보상': n, '기간': '', '상태': '대기', '지급': '' }]);
  return { msg: small ? '은행 창구에 신청했어요. 은행원이 처리하면 코인이 움직여요.' : '큰돈이라 선생님께 확인을 부탁했어요.' };
}
function bankCheck_(kind, n, s) {
  var a = acct_(s['번호'], '예금'), have = a ? a['남은돈'] : 0, max = Number(cfg_('예금한도'));
  if (kind === '예금') { bankOn_(); if (s['지갑'] < n) fail_('지갑에 코인이 모자라요.'); if (have + n > max) fail_('예금은 ' + max + ' 코인까지 할 수 있어요.'); }
  else if (have < n) fail_('통장에 코인이 모자라요.');
}
function bankDo_(kind, n, no, by) {
  bankCheck_(kind, n, find_(read_('학생'), '번호', no));
  var into = kind === '예금', k = into ? n : -n, a = acct_(no, '예금');
  move_([{ no: no, amt: -k, tr: 0, type: into ? '예금' : '예금 찾기', memo: '마을 은행' }], by); need_('은행'); need_('통장');
  if (!a) { a = { id: id_('B'), '번호': no, '종류': '예금', '남은돈': n, '주최저': 0, '조각': 0, '회차': 0, '주금액': 0, '마지막': '', '시작': day_(), '상태': '중' }; append_('은행', [a]); }
  else { a['남은돈'] += k; a['주최저'] = Math.min(a['주최저'], a['남은돈']); write_('은행', a); }
  append_('통장', [slip_(a, into ? '맡김' : '찾음', k)]);
}
/** 한 주에 한 번: 예금 이자를 넣고 적금을 냄. 한 주 동안 줄곧 맡겨 둔 돈에만 이자가 붙음 */
function bankWeek_(by) {
  var week = 'W' + monday_(); if (cfg_('은행') !== 'O' || cfg_('마지막이자') === week || !sheet_('은행')) return 0;
  var all = read_('은행').filter(function (a) { return a['상태'] === '중'; }), dep = all.filter(function (a) { return a['종류'] === '예금'; }), sav = all.filter(function (a) { return a['종류'] === '적금' && a['회차'] < BANK.weeks && a['마지막'] !== week; }), rate = Number(cfg_('예금이자')), list = [], slips = [];
  var sum = dep.reduce(function (x, a) { return x + interest_(a); }, 0), can = sum <= Number(cfg_('금고')), students = read_('학생');
  dep.forEach(function (a) {
    var n = can ? interest_(a) : 0; a['조각'] += a['주최저'] * rate - n * 100; a['남은돈'] += n; a['주최저'] = a['남은돈'];
    if (n) { list.push({ no: a['번호'], amt: 0, tr: -n, type: '예금 이자', memo: '한 주 ' + rate + '%' }); slips.push(slip_(a, '이자', n, '한 주 ' + rate + '%')); }
  });
  sav.forEach(function (a) {
    var s = find_(students, '번호', a['번호']), n = a['주금액']; a['마지막'] = week;
    if (!s || s['지갑'] < n) return slips.push(slip_(a, '쉬어 감', 0, '지갑이 모자람'));
    a['회차']++; a['남은돈'] += n; list.push({ no: a['번호'], amt: -n, tr: 0, type: '적금', memo: a['회차'] + '번째' }); slips.push(slip_(a, '적금', n, a['회차'] + '번째'));
  });
  move_(list, by); ['남은돈', '주최저', '조각', '회차', '마지막'].forEach(function (c) { writeCol_('은행', c, dep.concat(sav)); });
  if (slips.length) { need_('통장'); append_('통장', slips); } setCfg_('마지막이자', week);
  if (!can) setCfg_('알림', '학급금고가 모자라서 은행 이자 ' + sum + ' 코인을 주지 못했어요. 금고를 채우면 다음 주급날에 함께 나가요.');
  return sum;
}
/** 은행원이 알릴 수 있는 소식. 직접 쓰는 글은 없고, 한 사람의 돈은 나오지 않음 */
function news_(tx) {
  var month = day_().slice(0, 7), sum = function (types, k) { return tx.reduce(function (a, t) { return a + (types.indexOf(t['종류']) >= 0 && !t['취소'] && t['시각'].slice(0, 7) === month ? k * t['금고'] : 0); }, 0); };
  var held = read_('은행').reduce(function (a, x) { return a + (x['상태'] === '중' ? x['남은돈'] : 0); }, 0), paid = sum(['예금 이자', '적금 보너스'], -1), tax = taxMonth_(tx);
  return ['우리 반이 은행에 맡긴 돈이 모두 ' + held + ' 코인이에요!', '이번 달 은행이 준 이자와 보너스는 ' + paid + ' 코인이에요.', '이번 달에 모인 세금은 ' + tax + ' 코인이에요. 우리 마을을 짓는 데 보태요.', payDay_() + '요일에 적금이 나가요. 지갑에 코인이 넉넉한지 확인해요.'];
}
function newsNow_(tx) { var n = json_(cfg_('은행소식'), {}); return n.d && n.d >= day_(new Date(now_().getTime() - 6 * 86400000)) ? { k: n.k, text: news_(tx)[n.k] } : null; }
/** 창구 화면: 신청서만 보이고 친구의 지갑과 통장은 보이지 않음 */
function deskView_(tx, students, names) {
  var all = read_('확인').filter(function (c) { return c['종류'] === 'teller'; }), today = 'D' + day_();
  return { on: cfg_('창구') === 'O', waiting: all.filter(function (c) { return c['상태'] === '대기'; }).map(function (c) { var s = find_(students, '번호', c['번호']); return { id: c.id, no: c['번호'], name: names[c['번호']] || '', avatar: s ? avatar_(s) : {}, kind: c['대상'], n: c['보상'], day: c['날짜'].slice(1) }; }), done: all.filter(function (c) { return c['지급'] === today; }).length, news: news_(tx), now: newsNow_(tx) };
}

/* ───────── 세금 ───────── */

/** 주급과 일급에서 소득세를 뗌. 기본 소득과 미션, 보너스에는 없음. 지갑이 적으면 면제, 소수점은 버림 */
function withTax_(list) {
  var rate = Number(cfg_('소득세')), free = Number(cfg_('면세지갑')); if (!(rate > 0)) return list;
  var wallet = {}, out = []; read_('학생').forEach(function (s) { wallet[s['번호']] = s['지갑']; });
  list.forEach(function (x) { out.push(x); if ((x.type !== '주급' && x.type !== '일급') || wallet[x.no] < free) return; var t = Math.floor(x.amt * rate / 100); if (t > 0) out.push({ no: x.no, amt: -t, type: '소득세', memo: x.type + '의 ' + rate + '%', ref: x.ref }); });
  return out;
}
function taxMonth_(tx) { var month = day_().slice(0, 7); return tx.reduce(function (a, t) { return a + (t['종류'] === '소득세' && !t['취소'] && t['시각'].slice(0, 7) === month ? t['금고'] : 0); }, 0); }
function tax_(tx) { return { rate: Number(cfg_('소득세')), free: Number(cfg_('면세지갑')), month: taxMonth_(tx) }; }

/** 학생 통장 화면 */
function bankMine_(s) {
  var all = read_('은행'), d = acct_(s['번호'], '예금', all), a = acct_(s['번호'], '적금', all), asks = read_('확인').filter(function (c) { return c['번호'] === s['번호'] && isBank_(c); }), last = asks[asks.length - 1], w = last && last['상태'] === '대기' ? last : null;
  if (cfg_('은행') !== 'O' && !d && !a) return null;
  return { on: cfg_('은행') === 'O', rate: Number(cfg_('예금이자')), bonus: Number(cfg_('적금보너스')), limit: Number(cfg_('예금한도')), big: BANK.big, weeks: BANK.weeks, pays: BANK.pays, paid: cfg_('마지막이자') === 'W' + monday_(),
    dep: d ? { n: d['남은돈'], keep: d['주최저'], bit: d['조각'], next: interest_(d) } : null, sav: a ? { n: a['남은돈'], pay: a['주금액'], k: a['회차'], full: a['회차'] >= BANK.weeks, plus: saveBonus_(a), end: a['주금액'] * BANK.weeks + Math.round(a['주금액'] * BANK.weeks * Number(cfg_('적금보너스')) / 100) } : null,
    wait: w ? { kind: w['대상'], n: w['보상'], desk: w['종류'] === 'teller' } : null, back: last && last['상태'] === '다시' && last['날짜'] === 'D' + day_() ? { kind: last['대상'], n: last['보상'] } : null,
    rows: read_('통장').filter(function (r) { return r['번호'] === s['번호']; }).slice(-80).map(function (r) { return { at: r['시각'], acc: r['계좌'], type: r['종류'], amt: r['금액'], left: r['남은돈'], memo: r['메모'] }; }) };
}
/** 선생님 은행 화면 */
function bankAll_(tx) {
  var all = read_('은행').filter(function (a) { return a['상태'] === '중'; }), by = {}, out = { on: cfg_('은행') === 'O', rate: Number(cfg_('예금이자')), bonus: Number(cfg_('적금보너스')), limit: Number(cfg_('예금한도')), weeks: BANK.weeks, big: BANK.big, paid: cfg_('마지막이자') === 'W' + monday_(), dep: 0, sav: 0, next: 0, month: 0 }, month = day_().slice(0, 7);
  all.forEach(function (a) { var x = by[a['번호']] = by[a['번호']] || { no: a['번호'], dep: 0, sav: 0, k: 0 }; if (a['종류'] === '예금') { x.dep = a['남은돈']; out.dep += a['남은돈']; out.next += interest_(a); } else { x.sav = a['남은돈']; x.k = a['회차']; out.sav += a['남은돈']; } });
  tx.forEach(function (t) { if ((t['종류'] === '예금 이자' || t['종류'] === '적금 보너스') && t['시각'].slice(0, 7) === month) out.month -= t['금고']; });
  out.total = out.dep + out.sav; out.list = Object.keys(by).map(function (k) { return by[k]; }).filter(function (x) { return x.dep + x.sav > 0; }); return out;
}

/* ───────── 똑똑: 친구 집에 들어가기 (시트에 남기지 않고 잠깐만 기억) ───────── */

var KNOCK_ = 60000, STAY_ = 45000, PASS_ = 1200000;
function cacheAll_(keys, life) {
  var got = CacheService.getScriptCache().getAll(keys), t = now_().getTime(), out = {};
  keys.forEach(function (k) { var v = got[k] ? String(got[k]).split(':') : null; if (v && t - Number(v[0]) < life) out[k] = v[1] || '1'; });
  return out;
}
function cachePut_(key, val, life) { CacheService.getScriptCache().put(key, now_().getTime() + ':' + val, Math.ceil(life / 1000)); }

/** 친구에게 보내는 이모티콘. 직접 쓰는 글은 없고, 시트에도 남기지 않음 */
var EMOTES = ['안녕!', '좋아!', '하하!', '최고야!', '고마워!', '축하해!', '우아!', '미안해'];

/* ───────── 펫 키우기 ───────── */

/** 펫에 드는 코인. weekly 자동 먹이 한 주, min 자동 먹이를 멈추는 지갑, heal 병원, treat 간식과 장난감(번호가 기록에 쓰이므로 새것은 뒤에만 더함) */
var PET = { weekly: 5, min: 10, heal: 10, treat: [['쿠키', 3, '간식'], ['새 공', 5, '장난감'], ['생크림 케이크', 10, '간식'], ['과일 접시', 5, '간식'], ['비눗방울', 3, '장난감'], ['나비 낚싯대', 8, '장난감']], grow: [5, 15], sick: 5 };
var PET_LIKE = ['낮잠', '달리기', '맛있는 것', '노래', '숨바꼭질', '구름 보기'], PET_IS = ['활발한', '느긋한', '부끄러움이 많은', '호기심 많은', '용감한', '다정한'];

/** 평일만 세는 날짜 번호. 토요일과 일요일은 금요일과 같음 */
function weekday_(day) { var n = Math.round(Date.parse(day + 'T00:00:00Z') / 86400000) + 3; return Math.floor(n / 7) * 5 + Math.min(4, n % 7); }
/** 펫의 시계: 평일에만 가고, 방학 동안 멈춰 둔 날은 뺌 */
function petClock_() { return weekday_(cfg_('펫쉼') || day_()) - Number(cfg_('펫쉰날')); }
function pets_(s) { return json_(s['펫'], {}); }
/** 기록이 없으면 오늘 처음 만난 것으로 봄 */
function petRec_(all, k, now) { return all[k] || { g: 0, f: now - 1, p: now - 1, w: now, d: -1, a: 0, b: 0, on: 0, pat: [] }; }
/** 지금 데리고 다니는 펫의 모습. 돌보지 않은 날수로 기분을 정함 */
function petView_(s, names) {
  var k = avatar_(s).p; if (!k) return null;
  var now = petClock_(), r = petRec_(pets_(s), k, now), t = r.cen !== undefined ? r.cen : now, f = Math.max(r.f, r.u === undefined ? -1e9 : Math.min(t, r.u)), away = t - Math.max(f, r.p, r.w);
  return { k: k, name: r.n || '', wait: r.nw || '', days: r.g, stage: r.g >= PET.grow[1] ? 2 : r.g >= PET.grow[0] ? 1 : 0, cen: r.cen !== undefined, ready: r.cen !== undefined && (!r.ill || now > r.cen),
    food: t - f, play: t - r.p, wash: t - r.w, sick: away > PET.sick, warn: away === PET.sick, joy: r.j === now, fed: r.f === now, auto: !!r.auto, a: r.a || 0, b: r.b || 0, on: !!r.on, pat: names ? (r.pat || []).slice().reverse().map(function (x) { return names[x[0]] || tag_(x[0]); }) : [] };
}
function petSave_(no, k, change) { var s = find_(read_('학생'), '번호', no), all = pets_(s), r = petRec_(all, k, petClock_()); change(r); all[k] = r; s['펫'] = JSON.stringify(all); write_('학생', s); }
/** 다른 펫으로 바꾸면 쉬는 펫의 시간은 멈춤 */
function petSwap_(s, before, after) {
  if (before === after) return; var all = pets_(s), now = petClock_();
  if (before) { var r = petRec_(all, before, now); r.off = now; all[before] = r; }
  if (after) { var q = petRec_(all, after, now); if (q.off !== undefined) { petShift_(q, now - q.off); delete q.off; } all[after] = q; }
  s['펫'] = JSON.stringify(all);
}
function petShift_(r, n) { r.f += n; r.p += n; r.w += n; if (r.u !== undefined) r.u += n; if (r.cen !== undefined) r.cen += n; }
function myPet_(who) { var v = petView_(find_(read_('학생'), '번호', who.no)); if (!v) fail_('함께 다니는 펫이 없어요.'); return v; }
/** 이번 주 자동 먹이 값을 내고, 이번 주 금요일까지 배부르게 함 */
function petPay_(no, k, by) { move_([{ no: no, amt: -PET.weekly, type: '펫 먹이', memo: '자동 먹이 한 주' }], by); petSave_(no, k, function (r) { r.auto = monday_(); r.u = weekday_(monday_()) + 4 - Number(cfg_('펫쉰날')); }); }
/** 날마다 새벽: 새 주가 되면 자동 먹이 값을 냄. 지갑이 적으면 자동 먹이를 멈춤 */
function petDaily_() {
  if (cfg_('펫쉼') || Number(Utilities.formatDate(now_(), TZ, 'u')) > 5) return;
  read_('학생').forEach(function (s) {
    var k = avatar_(s).p, r = k && pets_(s)[k]; if (!r || !r.auto || r.auto === monday_() || r.cen !== undefined) return;
    if (s['지갑'] >= PET.min) petPay_(s['번호'], k, '자동'); else petSave_(s['번호'], k, function (q) { q.auto = 0; });
  });
}

var DOOR_ = {
  emote: function (d, who) {
    if (cfg_('표정') !== 'O') return { ok: false, msg: '지금은 선생님이 이모티콘 보내기를 꺼 두었어요.' };
    var k = int_(d.k, 0, EMOTES.length - 1, '이모티콘'), c = CacheService.getScriptCache(), mine = 'ES' + who.no, t = now_().getTime();
    if (t - Number(c.get(mine) || 0) < 1500) return { ok: true, extra: { sent: 0 } };
    c.put(mine, String(t), 10);
    var nos = (Array.isArray(d.to) ? d.to : []).slice(0, 6).map(Number), list = read_('학생').filter(function (s) { return nos.indexOf(s['번호']) >= 0 && s['번호'] !== who.no; }), on = online_(list), n = 0;
    list.forEach(function (s) { if (on[s['번호']]) { cachePut_('EM' + s['번호'] + '.' + who.no, String(k), 30000); n++; } });
    return { ok: true, extra: { sent: n } };
  },
  /** 생일인 친구에게 줄 수 있는 선물: 한도 안에서, 아직 없는 것만 */
  giftList: function (d, who) {
    var s = bdayKid_(Number(d.no), who.no);
    return { ok: true, extra: { no: s['번호'], ids: giftIds_(s), sent: gifts_().some(function (g) { return g['받는이'] === s['번호'] && g['보낸이'] === who.no && g['시각'].slice(0, 10) >= bday_(s).f; }) } };
  },
  knock: function (d, who) {
    var no = Number(d.no), students = read_('학생'), s = find_(students, '번호', no);
    if (!s || no === who.no) fail_('갈 수 없는 집이에요.');
    if (!online_([s])[no]) return { ok: false, msg: (s['별명'] || tag_(no)) + ' 친구는 지금 접속해 있지 않아요. 집에는 친구가 있을 때만 들어갈 수 있어요.', extra: { off: true } };
    var pass = 'PS' + no + '.' + who.no, ans = 'AN' + who.no + '.' + no;
    if (cacheAll_([pass], PASS_)[pass]) return { ok: true, extra: { pass: true } };
    if (cacheAll_([ans], KNOCK_)[ans] === 'n') return { ok: false, msg: '지금은 바쁘대요. 조금 뒤에 다시 두드려 보세요.', extra: { busy: true } };
    CacheService.getScriptCache().remove(ans);
    cachePut_('KN' + no + '.' + who.no, '1', KNOCK_);
    return { ok: true, extra: { wait: true } };
  },
  /** 집주인이 들어오게 하거나, 다음에 놀자고 하거나, 와 있는 친구를 배웅함 */
  answer: function (d, who) {
    var no = Number(d.no), c = CacheService.getScriptCache(), kn = 'KN' + who.no + '.' + no;
    if (d.ok) {
      if (!cacheAll_([kn], KNOCK_)[kn]) return { ok: false, msg: '친구가 기다리다 돌아갔어요.' };
      cachePut_('PS' + who.no + '.' + no, '1', PASS_);
    } else { c.remove('PS' + who.no + '.' + no); c.remove('IN' + who.no + '.' + no); }
    c.remove(kn); cachePut_('AN' + no + '.' + who.no, d.ok ? 'y' : 'n', KNOCK_);
    return { ok: true };
  },
  leaveHome: function (d, who) { var c = CacheService.getScriptCache(), k = Number(d.no) + '.' + who.no; c.remove('KN' + k); c.remove('IN' + k); c.remove('PS' + k); return { ok: true }; },
  /** 집 안 모습: 우리 집이거나 허락받은 집만 */
  peek: function (d, who) {
    var no = Number(d.no), s = find_(read_('학생'), '번호', no), pass = 'PS' + no + '.' + who.no;
    if (!s) fail_('갈 수 없는 집이에요.');
    if (no !== who.no && !(cacheAll_([pass], PASS_)[pass] && online_([s])[no])) return { ok: false, msg: '친구가 문을 열어 줘야 들어갈 수 있어요.' };
    if (no !== who.no) cachePut_('IN' + no + '.' + who.no, '1', STAY_);
    return { ok: true, extra: { room: room_(s) } };
  }
};

/** 초인종: 몇 초마다 부르므로 시트를 읽지 않고 잠깐 기억해 둔 것만 봄 */
function bell_(d, token, preview) {
  var me = Session.getActiveUser().getEmail(), c = CacheService.getScriptCache(), no = 0;
  if (preview || !me || me === Session.getEffectiveUser().getEmail()) no = token ? Number(c.get('T' + String(token).slice(0, 80))) : 0;
  else {
    var key = 'AC' + hash_('acct:' + me); no = Number(c.get(key)) || 0;
    if (!no) { var who = who_(token, preview); no = who.no || 0; if (no) c.put(key, String(no), 300); }
  }
  if (!no) return null;
  if (!preview) c.put('ON' + no, String(now_().getTime()), 180);
  var kn = [], inn = [], out = { knocks: [], guests: [] };
  for (var i = 1; i <= 60; i++) { kn.push('KN' + no + '.' + i); inn.push('IN' + no + '.' + i); }
  var a = cacheAll_(kn, KNOCK_), b = cacheAll_(inn, STAY_);
  for (i = 1; i <= 60; i++) { if (a['KN' + no + '.' + i]) out.knocks.push(i); if (b['IN' + no + '.' + i]) out.guests.push(i); }
  var em = []; for (i = 1; i <= 60; i++) em.push('EM' + no + '.' + i);
  var got = c.getAll(em), t = now_().getTime(); out.emotes = [];
  em.forEach(function (key, i) { var v = got[key] ? String(got[key]).split(':') : null; if (v && t - Number(v[0]) < 30000) out.emotes.push([i + 1, Number(v[1]), Number(v[0])]); });
  if (d.at) {
    var h = Number(d.at), ps = 'PS' + h + '.' + no, an = 'AN' + no + '.' + h, on = 'ON' + h, v = c.get(on);
    out.on = !!v && now_().getTime() - Number(v) < 180000;
    out.pass = !!cacheAll_([ps], PASS_)[ps]; out.ans = cacheAll_([an], KNOCK_)[an] || '';
    if (d.inn && out.pass && out.on) cachePut_('IN' + h + '.' + no, '1', STAY_);
  }
  return out;
}

/** 고른 모습 가운데 아직 없는 것만 사고, 모습을 저장 */
function wear_(d, who, table, slots, col, type, free) {
  var s = find_(read_('학생'), '번호', who.no), own = json_(s['보유'], []), now = json_(s[col], {}), list = [], look = {}; // 보내지 않은 칸은 입던 그대로
  slots.forEach(function (slot) {
    var n = Number(d[slot] === undefined && 'ren'.indexOf(slot) >= 0 ? now[slot] || 0 : d[slot]), price = table[slot][n], id = slot + n;
    if (Math.floor(n) !== n || price === undefined) fail_('고를 수 없는 모습이에요.');
    look[slot] = n;
    if (price > 0 && own.indexOf(id) < 0 && (free || []).indexOf(id) < 0) {
      list.push({ no: who.no, amt: -price, type: type, memo: String((d.names || {})[slot] || '아이템').replace(/[<>=]/g, '').slice(0, 12), ref: id });
      own.push(id);
    }
  });
  move_(list, by_(who));
  s = find_(read_('학생'), '번호', who.no);
  s[col] = JSON.stringify(look);
  s['보유'] = JSON.stringify(own);
  write_('학생', s);
}

function json_(t, fallback) { try { return JSON.parse(t) || fallback; } catch (e) { return fallback; } }

/** 한 학생의 지금 할 일 목록 */
function tasks_(no) {
  var s = find_(read_('학생'), '번호', no), checks = read_('확인').filter(function (c) { return c['번호'] === no; }), out = [];
  var add = function (kind, ref, name, pay, cycle) {
    var p = period_(cycle), c = null, again = false;
    checks.forEach(function (x) { if (x['종류'] === kind && x['대상'] === ref && x['기간'] === p) { if (x['상태'] === '다시') again = true; else c = x; } });
    if (cycle === '한 번' && c && c['상태'] === '승인') return;
    out.push({ kind: kind, ref: ref, name: name, pay: pay, cycle: cycle, period: p, state: c ? c['상태'] : again ? '다시' : '', checkId: c ? c.id : '' });
  };
  var j = find_(read_('직업'), 'id', s['직업']);
  if (j) add('job', j.id, j['하는일'] || j['이름'], 0, '매일');
  read_('미션').forEach(function (m) { add('mission', m.id, m['이름'], m['보상'], m['주기']); });
  return out;
}

/* ───────── 매점 주인 (선생님도 가능) ───────── */

var SHOP_ = {
  sell: function (d, who) {
    var o = find_(read_('주문'), 'id', d.id);
    if (!o || o['상태'] !== '대기') fail_('이미 처리한 주문이에요.');
    if (who.role === 'student' && o['번호'] === who.no) fail_('내 주문은 다른 매점 주인이나 선생님이 처리해요.');
    if (!d.ok) { o['상태'] = '거절'; o['처리'] = by_(who); write_('주문', o); return { msg: '주문을 돌려보냈어요.' }; }
    var it = find_(read_('물건'), 'id', o['물건']);
    if (!it || it['재고'] < o['수량']) fail_('물건이 모자라요.');
    move_([{ no: o['번호'], amt: -o['금액'], type: '매점', memo: o['이름'] + ' ' + o['수량'] + '개', ref: o.id }], by_(who));
    it['재고'] -= o['수량']; write_('물건', it);
    o['상태'] = '완료'; o['처리'] = by_(who); write_('주문', o);
    return { msg: o['금액'] + ' 코인이 학급금고로 들어갔어요.' };
  }
};

/* ───────── 은행원 (선생님도 가능) ───────── */

var DESK_ = {
  desk: function (d, who) {
    var c = find_(read_('확인'), 'id', d.id);
    if (!c || c['종류'] !== 'teller' || c['상태'] !== '대기') fail_('이미 처리한 신청이에요.');
    if (who.role === 'student' && c['번호'] === who.no) fail_('내 신청은 다른 은행원이나 선생님이 처리해요.');
    var done = !!d.ok; if (done) try { bankDo_(c['대상'], c['보상'], c['번호'], by_(who)); } catch (e) { if (!e.forUser) throw e; done = false; }
    c['상태'] = done ? '승인' : '다시'; c['지급'] = 'D' + day_(); write_('확인', c);
    return { msg: done ? '도장을 찍었어요. ' + c['보상'] + ' 코인을 처리했어요.' : d.ok ? '지금은 처리할 수 없는 신청이라 돌려보냈어요.' : '신청을 돌려보냈어요.' };
  },
  bankNews: function (d) { if (d.k === '') { setCfg_('은행소식', ''); return { msg: '소식을 내렸어요.' }; } setCfg_('은행소식', JSON.stringify({ k: int_(d.k, 0, 3, '소식'), d: day_() })); return { msg: '친구들에게 소식을 알렸어요!' }; }
};

/* ───────── 마을 지킴이 ───────── */

/**
 * 지킴이는 신청만 하고, 선생님이 승인해야 코인이 움직임.
 * '확인' 시트에 종류 rule, 번호 받는 학생, 대상 '보너스|규칙id', 기간 'G신청한 번호' 로 적음. 신청한 사람은 선생님에게만 보임
 */
function asked_(c) { return c['종류'] === 'rule' ? Number(c['기간'].slice(1)) : 0; }
function fine_(c) { return c['대상'].split('|')[0] === '벌금'; }
var GUARD_ = {
  guardAsk: function (d, who) {
    var r = find_(read_('규칙'), 'id', d.id), s = find_(read_('학생'), '번호', Number(d.no)), today = 'D' + day_();
    if (!r) fail_('없어진 규칙이에요.'); if (!s || !(s['별명'] || s['새별명'])) fail_('친구를 골라 주세요.'); if (s['번호'] === who.no) fail_('나에 대한 신청은 할 수 없어요.');
    var fine = r['종류'] === '벌금', max = Number(cfg_(fine ? '벌금수' : '칭찬수')), all = read_('확인').filter(function (c) { return c['종류'] === 'rule' && c['날짜'] === today; });
    if (all.filter(function (c) { return asked_(c) === who.no && fine_(c) === fine; }).length >= max) fail_('오늘 ' + (fine ? '벌금' : '칭찬') + ' 신청은 ' + max + '번까지예요.');
    if (all.some(function (c) { return c['번호'] === s['번호'] && c['대상'] === r['종류'] + '|' + r.id && (c['상태'] === '대기' || asked_(c) === who.no); })) fail_('오늘 이 친구에게 이미 들어온 신청이에요.');
    append_('확인', [{ id: id_('C'), '날짜': today, '번호': s['번호'], '종류': 'rule', '대상': r['종류'] + '|' + r.id, '이름': r['이름'], '보상': r['금액'], '기간': 'G' + who.no, '상태': '대기', '지급': '' }]);
    return { msg: '선생님께 보냈어요. 확인은 선생님이 해요.' };
  },
  guardStop: function (d, who) { var c = find_(read_('확인'), 'id', d.id); if (!c || asked_(c) !== who.no || c['상태'] !== '대기') fail_('거둘 수 없는 신청이에요.'); remove_('확인', c); return { msg: '신청을 거두었어요.' }; },
  /** 이번 주에 함께 지킬 규칙 하나를 골라 알림 */
  ruleNews: function (d) { if (!d.id) { setCfg_('규칙소식', ''); return { msg: '알림을 내렸어요.' }; } if (!find_(read_('규칙'), 'id', d.id)) fail_('없어진 규칙이에요.'); setCfg_('규칙소식', JSON.stringify({ id: d.id, d: day_() })); return { msg: '친구들에게 알렸어요!' }; }
};
function ruleNow_() { var n = json_(cfg_('규칙소식'), {}), r = n.d && n.d >= day_(new Date(now_().getTime() - 6 * 86400000)) ? find_(read_('규칙'), 'id', n.id) : null; return r ? { id: r.id, name: r['이름'], fine: r['종류'] === '벌금' } : null; }
/** 지킴이 수첩: 오늘 보낸 것만. 선생님이 어떻게 정했는지는 알려 주지 않음 */
function guardView_(no, names) {
  var mine = read_('확인').filter(function (c) { return asked_(c) === no && c['날짜'] === 'D' + day_(); }), used = function (f) { return mine.filter(function (c) { return fine_(c) === f; }).length; };
  return { good: { max: Number(cfg_('칭찬수')), used: used(false) }, bad: { max: Number(cfg_('벌금수')), used: used(true) }, mine: mine.reverse().map(function (c) { return { id: c.id, no: c['번호'], name: names[c['번호']] || '', what: c['이름'], fine: fine_(c), wait: c['상태'] === '대기' }; }) };
}

/* ───────── 선생님 ───────── */

var TEACHER_ = {
  setup: function (d) {
    if (installed_()) fail_('이미 마을을 열었어요.');
    var n = int_(d.count, 1, 30, '학생 수'), start = int_(d.start, 0, 1000000, '시작 코인'), town = text_(d.town, 12, '마을 이름');
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    ss.setSpreadsheetTimeZone(TZ);
    Object.keys(SCHEMA).forEach(function (name) {
      var sh = ss.getSheetByName(name) || ss.insertSheet(name);
      sh.clear();
      sh.getRange(1, 1, 1, SCHEMA[name].length).setValues([SCHEMA[name]]).setFontWeight('bold').setBackground('#D6ECFF');
      sh.setFrozenRows(1);
    });
    cfgCache_ = null;
    append_('설정', Object.keys(DEFAULTS).map(function (k) { return { '항목': k, '값': DEFAULTS[k] }; }));
    cfgCache_ = null;
    setCfg_('마을이름', town); setCfg_('시작금고', start);
    append_('직업', [
      ['매점 주인', '매점 문 열고 물건 세기', 'shop', 50, 2], ['우체부', '안내장 나눠 주기', '', 40, 3],
      ['환경 지킴이', '맡은 자리 청소하기', '', 40, 6], ['칠판 지킴이', '쉬는 시간마다 칠판 닦기', '', 40, 2],
      ['마을 기자', '우리 반 소식 한 줄 쓰기', '', 45, 2]
    ].map(function (j) { return { id: id_('J'), '이름': j[0], '하는일': j[1], '권한': j[2], '주급': j[3], '정원': j[4] }; }));
    append_('미션', [['책 한 권 읽고 한 줄 쓰기', 10, '매주'], ['친구 칭찬 한 가지 적기', 5, '매주']]
      .map(function (m) { return { id: id_('M'), '이름': m[0], '보상': m[1], '주기': m[2] }; }));
    append_('물건', [['연필', 15, 20], ['지우개', 15, 20], ['음악 신청권', 30, 5], ['자리 고르기 쿠폰', 80, 3]]
      .map(function (i) { return { id: id_('I'), '이름': i[0], '값': i[1], '재고': i[2] }; }));
    rulesSample_(); issue_(start, '시작 코인');
    var pins = seats_(n);
    setCfg_('학년도', schoolYear_()); // 마지막에 적어야 '열림'이 됨
    triggers_();
    return { msg: town + ' 문을 열었어요!', extra: { pins: pins } };
  },

  seats: function (d) {
    var n = int_(d.count, 1, 30, '학생 수'), have = read_('학생').length;
    if (have + n > 30) fail_('학생은 30명까지 만들 수 있어요.');
    return { msg: n + '명 자리를 만들었어요.', extra: { pins: seats_(n) } };
  },

  /** 전학 등: 지갑은 금고로 돌려놓고 자리를 지움 */
  leave: function (d) {
    var s = find_(read_('학생'), '번호', Number(d.no));
    if (!s) fail_('없는 번호예요.');
    var held = read_('은행').filter(function (a) { return a['번호'] === s['번호']; }), kept = held.reduce(function (a, x) { return a + x['남은돈']; }, 0);
    if (kept) move_([{ no: s['번호'], amt: 0, tr: kept, type: '정리', memo: '은행에 맡긴 돈' }], '선생님');
    held.reverse().forEach(function (a) { remove_('은행', a); }); read_('통장').filter(function (r) { return r['번호'] === s['번호']; }).reverse().forEach(function (r) { remove_('통장', r); });
    if (s['지갑'] > 0) move_([{ no: s['번호'], amt: -s['지갑'], type: '정리', memo: '자리 정리' }], '선생님');
    read_('주문').forEach(function (o) { if (o['번호'] === s['번호'] && o['상태'] === '대기') { o['상태'] = '취소'; write_('주문', o); } });
    read_('확인').filter(function (c) { return c['번호'] === s['번호'] || asked_(c) === s['번호']; }).reverse().forEach(function (c) { remove_('확인', c); });
    remove_('학생', find_(read_('학생'), '번호', s['번호']));
    return { msg: tag_(s['번호']) + ' 자리를 비웠어요.' };
  },

  pins: function (d) {
    var nos = (d.nos || []).map(Number), out = [];
    var list = read_('학생').filter(function (s) { return !nos.length || nos.indexOf(s['번호']) >= 0; });
    list.forEach(function (s) { var p = pin_(); s['PIN'] = hash_('pin:' + s['번호'] + ':' + p); s['실패'] = 0; s['잠금'] = 0; out.push({ no: s['번호'], pin: p }); });
    ['PIN', '실패', '잠금'].forEach(function (c) { writeCol_('학생', c, list); });
    return { msg: '새 PIN을 만들었어요. 이전 PIN은 쓸 수 없어요.', extra: { pins: out } };
  },

  unlink: function (d) {
    var s = find_(read_('학생'), '번호', Number(d.no));
    if (!s) fail_('없는 번호예요.');
    s['계정'] = ''; write_('학생', s);
    return { msg: s['번호'] + '번의 계정 연결을 풀었어요.' };
  },

  student: function (d) {
    var students = read_('학생'), s = find_(students, '번호', Number(d.no));
    if (!s) fail_('없는 번호예요.');
    s['별명'] = String(d.name || '').trim() ? name_(d.name, s['번호']) : ''; s['새별명'] = '';
    if (d.job) {
      var j = find_(read_('직업'), 'id', d.job);
      if (!j) fail_('없는 직업이에요.');
      var n = students.filter(function (x) { return x['직업'] === j.id && x !== s; }).length;
      if (n >= j['정원']) fail_(j['이름'] + ' 자리가 다 찼어요. 직업에서 인원을 늘려 주세요.');
    }
    s['직업'] = d.job || '';
    returnSuit_(s, d.job ? j : null);
    write_('학생', s);
    return { msg: '저장했어요.' };
  },

  /** 학생이 적은 별명을 확인해야 친구들에게 보임 */
  nameOk: function (d) {
    var nos = (d.nos || []).map(Number), k = 0;
    read_('학생').forEach(function (s) {
      if (!s['새별명'] || nos.indexOf(s['번호']) < 0) return;
      if (d.ok) s['별명'] = s['새별명'];
      s['새별명'] = ''; write_('학생', s); k++;
    });
    if (!k) fail_('확인할 별명이 없어요.');
    return { msg: d.ok ? '별명 ' + k + '개를 확인했어요.' : '별명을 다시 정하게 했어요.' };
  },

  petNameOk: function (d) {
    var nos = (d.nos || []).map(Number), n = 0;
    read_('학생').forEach(function (s) { if (nos.indexOf(s['번호']) < 0) return; var all = pets_(s), hit = false; Object.keys(all).forEach(function (k) { if (!all[k].nw) return; if (d.ok) all[k].n = all[k].nw; delete all[k].nw; hit = true; }); if (hit) { s['펫'] = JSON.stringify(all); write_('학생', s); n++; } });
    if (!n) fail_('확인할 이름이 없어요.');
    return { msg: d.ok ? '펫 이름을 확인했어요.' : '펫 이름을 다시 정하게 했어요.' };
  },
  /** 방학: 모든 펫의 시간을 멈추거나 다시 가게 함 */
  petPause: function (d) {
    var from = cfg_('펫쉼');
    if (d.on) { if (from) fail_('이미 멈춰 있어요.'); setCfg_('펫쉼', day_()); return { msg: '펫들의 시간을 멈췄어요. 편히 쉬어도 괜찮아요.' }; }
    if (!from) fail_('지금은 멈춰 있지 않아요.');
    setCfg_('펫쉰날', Number(cfg_('펫쉰날')) + weekday_(day_()) - weekday_(from)); setCfg_('펫쉼', '');
    return { msg: '펫들의 시간이 다시 흘러요.' };
  },

  /** 생일 축하 열기: 생일 날짜는 적지 않고, 축하하는 기간만 잠깐 기억했다가 지움 */
  bday: function (d) {
    var nos = (d.nos || []).map(Number), days = int_(d.days, 1, 7, '날수'), cash = Number(cfg_('생일축하금')), until = day_(new Date(now_().getTime() + (days - 1) * 86400000)), year = String(cfg_('학년도')), list = read_('학생').filter(function (s) { return nos.indexOf(s['번호']) >= 0; });
    if (!list.length) fail_('학생을 골라 주세요.');
    var first = list.filter(function (s) { return String(json_(s['생일'], {}).y) !== year; });
    if (cash) move_(first.map(function (s) { return { no: s['번호'], amt: cash, type: '생일 축하', memo: '우리 반이 주는 축하금' }; }), '선생님');
    read_('학생').filter(function (s) { return nos.indexOf(s['번호']) >= 0; }).forEach(function (s) {
      var isFirst = String(json_(s['생일'], {}).y) !== year;
      s['생일'] = JSON.stringify({ y: year, f: day_(), u: until }); write_('학생', s);
      if (isFirst && json_(s['보유'], []).indexOf(CAKE) < 0) putGift_(s['번호'], 0, CAKE, '생일 케이크', 0, 0);
    });
    return { msg: list.length + '명의 생일 축하를 시작했어요!' };
  },
  bdayEnd: function (d) { var s = find_(read_('학생'), '번호', Number(d.no)); if (s) { s['생일'] = JSON.stringify({ y: json_(s['생일'], {}).y || '' }); write_('학생', s); } return { msg: '생일 축하를 마쳤어요.' }; },

  grant: function (d) {
    var amt = int_(d.amount, -100000, 100000, '코인'), memo = text_(d.memo, 20, '까닭');
    if (!amt) fail_('0이 아닌 숫자를 적어 주세요.');
    var nos = (d.nos || []).map(Number);
    if (!nos.length) fail_('학생을 골라 주세요.');
    move_(nos.map(function (no) { return { no: no, amt: amt, type: amt > 0 ? '받음' : '냄', memo: memo }; }), '선생님');
    return { msg: nos.length + '명에게 처리했어요.' };
  },

  approve: function (d) {
    var ids = d.ids || [], list = read_('확인').filter(function (c) { return ids.indexOf(c.id) >= 0 && c['상태'] === '대기'; });
    if (!list.length) fail_('이미 처리한 일이에요.');
    var pays = list.filter(function (c) { return (c['종류'] === 'mission' || c['종류'] === 'rule' && !fine_(c)) && c['보상'] > 0; })
      .map(function (c) { return { no: c['번호'], amt: c['보상'], type: c['종류'] === 'rule' ? '보너스' : '미션', memo: c['이름'], ref: c.id }; });
    /* 지킴이의 벌금 신청: 지갑에 있는 만큼만 */
    var fines = list.filter(function (c) { return c['종류'] === 'rule' && fine_(c); });
    if (fines.length) { var left = {}; read_('학생').forEach(function (s) { left[s['번호']] = s['지갑']; }); pays.forEach(function (x) { left[x.no] += x.amt; }); fines.forEach(function (c) { var n = Math.min(c['보상'], left[c['번호']]); left[c['번호']] -= n; if (n > 0) pays.push({ no: c['번호'], amt: -n, type: '벌금', memo: c['이름'], ref: c.id }); }); }
    move_(pays, '선생님');
    /* 일급 직업은 확인받는 그때 하루치가 나감 */
    var jobs = read_('직업'), daily = [];
    list.forEach(function (c) { var j = c['종류'] === 'job' && find_(jobs, 'id', c['대상']); if (j && j['방법'] === '일') { c._pay = j; daily.push(c); } });
    move_(withTax_(daily.filter(function (c) { return c._pay['주급'] > 0; }).map(function (c) { return { no: c['번호'], amt: c._pay['주급'], type: '일급', memo: c._pay['이름'], ref: c.id }; })), '선생님');
    list.forEach(function (c) { c['상태'] = '승인'; });
    /* 은행: 그사이 지갑이 줄어 할 수 없게 된 신청은 돌려보냄 */
    var back = 0; list.forEach(function (c) { if (!isBank_(c)) return; try { bankDo_(c['대상'], c['보상'], c['번호'], '선생님'); } catch (e) { if (!e.forUser) throw e; c['상태'] = '다시'; back++; } });
    daily.forEach(function (c) { c['지급'] = 'O'; });
    writeCol_('확인', '상태', list); if (daily.length) { writeCol_('확인', '지급', daily); stampDaily_(daily); }
    return { msg: (list.length > back ? list.length - back + '건을 승인했어요.' : '') + (back ? ' 은행 신청 ' + back + '건은 코인이 모자라서 돌려보냈어요.' : '') };
  },

  reject: function (d) {
    var c = find_(read_('확인'), 'id', d.id);
    if (!c || c['상태'] !== '대기') fail_('이미 처리한 일이에요.');
    c['상태'] = '다시'; write_('확인', c);
    return { msg: isBank_(c) || c['종류'] === 'rule' ? '신청을 돌려보냈어요.' : '다시 해 보라고 돌려보냈어요.' };
  },

  payday: function () {
    if (cfg_('마지막주급') === 'W' + monday_()) fail_('이번 주 주급은 이미 줬어요.');
    return { msg: payday_() + '명에게 주급을 줬어요.' };
  },

  /** 은행 문 열고 닫기, 이자와 한도 */
  bankSet: function (d) {
    var v = { '은행': d.on === 'X' ? 'X' : 'O', '예금이자': int_(d.rate, 0, 10, '예금 이자'), '적금보너스': int_(d.bonus, 0, 50, '적금 보너스'), '예금한도': int_(d.limit, 10, 100000, '예금 한도') };
    Object.keys(v).forEach(function (k) { setCfg_(k, v[k]); }); return { msg: '저장했어요.' };
  },
  guardSet: function (d) { var a = int_(d.good, 0, 30, '칭찬 신청'), b = int_(d.bad, 0, 30, '벌금 신청'); setCfg_('칭찬수', a); setCfg_('벌금수', b); return { msg: '저장했어요.' }; },
  deskSet: function (d) { setCfg_('창구', d.on === 'X' ? 'X' : 'O'); return { msg: d.on === 'X' ? '이제 저절로 처리돼요.' : '은행원이 있으면 창구에서 처리해요.' }; },
  taxSet: function (d) { var r = int_(d.rate, 0, 30, '소득세'), f = int_(d.free, 0, 10000, '면제 금액'); setCfg_('소득세', r); setCfg_('면세지갑', f); return { msg: r ? '다음 급여부터 소득세 ' + r + '%를 떼요.' : '소득세를 걷지 않아요.' }; },
  bankPay: function () { bankOn_(); if (cfg_('마지막이자') === 'W' + monday_()) fail_('이번 주 이자는 이미 줬어요.'); return { msg: '이자 ' + bankWeek_('선생님') + ' 코인을 주고 적금을 모았어요.' }; },

  job: function (d) {
    var o = { '이름': text_(d.name, 10, '직업 이름'), '하는일': text_(d.desc, 24, '하는 일'), '권한': ['shop', 'bank', 'guard'].indexOf(d.perm) >= 0 ? d.perm : '', '주급': int_(d.pay, 0, 10000, '주급'), '정원': int_(d.seats, 1, 30, '인원') };
    o['방법'] = d.how === '일' ? '일' : '';
    var old = d.id && find_(read_('직업'), 'id', d.id), was = old ? suit_(old) : ''; if (old && old['방법'] !== '일' && o['방법'] === '일') settle_([old]);
    if (d.suit !== undefined) o['옷'] = d.suit === 'X' || SUITS[d.suit] ? d.suit : ''; else if (old) o['옷'] = old['옷'];
    var r = save_('직업', 'J', d.id, o);
    if (old) { var now = find_(read_('직업'), 'id', d.id); if (suit_(now) !== was) read_('학생').forEach(function (s) { if (s['직업'] === d.id && returnSuit_(s, now)) write_('학생', s); }); }
    return r;
  },
  /** 모든 직업을 한꺼번에 주급이나 일급으로. 한 주를 5일로 보고 금액을 맞춤 */
  jobsPay: function (d) {
    var to = d.how === '일' ? '일' : '', list = read_('직업').filter(function (j) { return (j['방법'] === '일' ? '일' : '') !== to; });
    if (!list.length) fail_('이미 모두 ' + (to ? '일급' : '주급') + '이에요.');
    if (to) settle_(list);
    list.forEach(function (j) { j['방법'] = to; j['주급'] = to ? Math.max(j['주급'] > 0 ? 1 : 0, Math.round(j['주급'] / 5)) : Math.min(10000, j['주급'] * 5); write_('직업', j); });
    return { msg: '직업 ' + list.length + '개를 ' + (to ? '일급' : '주급') + '으로 바꿨어요.' };
  },
  /** 직업이 없는 학생에게 오늘 기본 소득 주기 */
  basicDay: function () {
    if (cfg_('기본방법') !== '일') fail_('기본 소득을 일급으로 정했을 때만 쓸 수 있어요.');
    if (cfg_('마지막일급') === 'D' + day_()) fail_('오늘 기본 소득은 이미 줬어요.');
    return { msg: basicDay_() + '명에게 오늘 기본 소득을 줬어요.' };
  },
  jobDel: function (d) {
    var j = find_(read_('직업'), 'id', d.id);
    if (!j) fail_('없는 직업이에요.');
    if (read_('학생').some(function (s) { return s['직업'] === j.id; })) fail_('이 직업을 맡은 학생이 있어요. 먼저 다른 직업으로 바꿔 주세요.');
    remove_('직업', j); return { msg: '지웠어요.' };
  },
  /** 선생님 캐릭터: 모습은 모두 무료. 보낸 것만 바꿈 */
  teach: function (d) {
    var v = {};
    if (d.z !== undefined) { var look = {}; SLOTS.forEach(function (k) { var n = Number(d[k] || 0); if (WEAR[k][n] === undefined) fail_('고를 수 없는 모습이에요.'); look[k] = n; }); v['선생님모습'] = JSON.stringify(look); }
    if (d.on !== undefined) v['선생님등장'] = d.on === 'O' ? 'O' : 'X';
    if (d.name !== undefined) v['선생님이름'] = text_(d.name, 8, '부를 이름');
    if (d.say !== undefined) v['선생님말'] = String(d.say).trim() ? text_(d.say, 60, '한마디') : '';
    if (d.place !== undefined) { if (!stand_(d.place)) fail_('설 수 없는 곳이에요.'); v['선생님자리'] = d.place; }
    Object.keys(v).forEach(function (k) { setCfg_(k, v[k]); });
    return { msg: d.on === undefined ? '저장했어요.' : d.on === 'O' ? '선생님이 마을에 나타났어요!' : '선생님이 마을에서 쉬러 갔어요.' };
  },
  /** 우리 반 규칙: 벌금과 보너스 */
  rule: function (d) { need_('규칙'); return save_('규칙', 'R', d.id, { '이름': text_(d.name, 20, '규칙 이름'), '종류': d.kind === '벌금' ? '벌금' : '보너스', '금액': int_(d.n, 1, 1000, '코인') }); },
  ruleDel: function (d) { var r = find_(read_('규칙'), 'id', d.id); if (r) remove_('규칙', r); return { msg: '지웠어요.' }; },
  rulesSample: function () { if (read_('규칙').length) fail_('이미 규칙이 있어요.'); rulesSample_(); return { msg: '예시 규칙을 넣었어요. 우리 반에 맞게 고쳐 주세요.' }; },
  /** 고른 학생에게 규칙 적용. 벌금은 지갑에 있는 만큼만 걷고 빚은 만들지 않음 */
  ruleRun: function (d) {
    var r = find_(read_('규칙'), 'id', d.id), nos = (d.nos || []).map(Number), short = 0; if (!r) fail_('없어진 규칙이에요.');
    if (!nos.length) fail_('학생을 골라 주세요.');
    var fine = r['종류'] === '벌금', students = read_('학생'), list = nos.map(function (no) { var s = find_(students, '번호', no), n = r['금액']; if (!s) fail_('학생을 찾을 수 없어요.'); if (fine && s['지갑'] < n) { n = s['지갑']; short++; } return { no: no, amt: fine ? -n : n, type: r['종류'], memo: r['이름'] }; }).filter(function (x) { return x.amt; });
    move_(list, '선생님');
    return { msg: nos.length + '명에게 ' + (fine ? '벌금을 걷었어요.' + (short ? ' ' + short + '명은 지갑에 있는 만큼만 걷었어요.' : '') : '보너스를 줬어요.') };
  },
  mission: function (d) {
    var o = { '이름': text_(d.name, 24, '미션 이름'), '보상': int_(d.pay, 0, 10000, '코인'), '주기': ['매일', '매주', '한 번'].indexOf(d.cycle) >= 0 ? d.cycle : '매주' };
    return save_('미션', 'M', d.id, o);
  },
  missionDel: function (d) { var m = find_(read_('미션'), 'id', d.id); if (m) remove_('미션', m); return { msg: '지웠어요.' }; },
  item: function (d) {
    var o = { '이름': text_(d.name, 14, '물건 이름'), '값': int_(d.price, 1, 100000, '값'), '재고': int_(d.stock, 0, 9999, '남은 개수') };
    return save_('물건', 'I', d.id, o);
  },
  itemDel: function (d) {
    var i = find_(read_('물건'), 'id', d.id);
    if (i && read_('주문').some(function (o) { return o['물건'] === i.id && o['상태'] === '대기'; })) fail_('기다리는 주문이 있어요. 주문부터 처리해 주세요.');
    if (i) remove_('물건', i);
    return { msg: '지웠어요.' };
  },

  /** 잘못된 거래 되돌리기: 기록은 남기고 반대 거래를 추가 */
  undo: function (d) {
    var t = find_(read_('거래'), 'id', d.id);
    if (!t || t['취소'] || !t['번호'] || t['종류'] === '되돌림' || t['종류'] === '정리' || BANK_TX.indexOf(t['종류']) >= 0) fail_('되돌릴 수 없는 거래예요.');
    move_([{ no: t['번호'], amt: -t['금액'], type: '되돌림', memo: t['종류'] + ' ' + t['메모'], ref: t.id }], '선생님');
    if (t['금액'] < 0 && t['종류'] !== '벌금') setCfg_('건설기금', Math.max(0, fund_() + t['금액']));
    t['취소'] = 'O'; writeCol_('거래', '취소', [t]);
    if (t['종류'] === '매점') {
      var o = find_(read_('주문'), 'id', t['참조']), it = o && find_(read_('물건'), 'id', o['물건']);
      if (o) { o['상태'] = '취소'; write_('주문', o); }
      if (it) { it['재고'] += o['수량']; write_('물건', it); }
    }
    if (t['종류'] === '꾸미기' || t['종류'] === '집 꾸미기') {
      var s = find_(read_('학생'), '번호', t['번호']), col = t['종류'] === '꾸미기' ? '캐릭터' : '집', w = json_(s[col], {}), slot = t['참조'].charAt(0);
      s['보유'] = JSON.stringify(json_(s['보유'], []).filter(function (x) { return x !== t['참조']; }));
      if (slot + w[slot] === t['참조']) w[slot] = 0;
      s[col] = JSON.stringify(w); write_('학생', s);
    }
    return { msg: '되돌렸어요.' };
  },

  build: function (d) {
    var name = place_(d.id), list = built_(), cost = cost_(d.id), fund = fund_();
    if (list.indexOf(d.id) >= 0) fail_('이미 지은 곳이에요.');
    if (fund < cost) fail_('건설 기금이 ' + (cost - fund) + ' 코인 모자라요.');
    list.push(d.id);
    setCfg_('건설기금', fund - cost); setCfg_('건물', JSON.stringify(list));
    if (cfg_('다음목표') === d.id) {
      var rest = Object.keys(BUILDINGS).filter(function (k) { return list.indexOf(k) < 0; });
      setCfg_('다음목표', rest[0] || '');
    }
    return { msg: name + ' 완성! 마을이 더 커졌어요.' };
  },
  unbuild: function (d) {
    var name = place_(d.id), list = built_();
    if (list.indexOf(d.id) < 0) fail_('아직 짓지 않은 곳이에요.');
    setCfg_('건설기금', fund_() + cost_(d.id)); setCfg_('건물', JSON.stringify(list.filter(function (k) { return k !== d.id; })));
    return { msg: name + ' 짓기를 취소하고 기금을 돌려놓았어요.' };
  },
  target: function (d) {
    var name = place_(d.id);
    if (built_().indexOf(d.id) >= 0) fail_('이미 지은 곳이에요.');
    setCfg_('다음목표', d.id);
    return { msg: '다음 목표를 ' + name + '(으)로 정했어요.' };
  },

  issue: function (d) {
    issue_(int_(d.amount, 1, 1000000, '코인'), '금고 채우기');
    return { msg: '학급금고를 채웠어요.' };
  },

  settings: function (d) {
    var v = { '마을이름': text_(d.town, 12, '마을 이름'), '기본소득': int_(d.basic, 0, 10000, '기본 소득'), '기본방법': d.basicHow === '일' ? '일' : '주', '확인횟수': int_(d.need, 1, 5, '확인 횟수'), '건설비': ['0.5', '1', '2'].indexOf(String(d.scale)) >= 0 ? Number(d.scale) : 1, '표정': d.emote === 'X' ? 'X' : 'O', '선물한도': int_(d.gift, 10, 100, '선물 한도'), '생일축하금': int_(d.cash, 0, 1000, '생일 축하금') };
    if (d.stamp !== undefined) v['도장보너스'] = int_(d.stamp, 0, 1000, '도장 보너스');
    var moved = d.day !== undefined && has_(DAYS, d.day) && d.day !== payDay_(); if (moved) v['주급요일'] = d.day;
    Object.keys(v).forEach(function (k) { setCfg_(k, v[k]); });
    if (moved && cfg_('자동실행') === 'O') { triggers_(); if (cfg_('자동실행') !== 'O') return { msg: '저장했지만 자동 실행이 꺼졌어요. 설정에서 다시 켜 주세요.' }; }
    return { msg: moved ? '이제 ' + d.day + '요일마다 줘요.' : '저장했어요.' };
  },

  auto: function () { triggers_(); return { msg: cfg_('자동실행') === 'O' ? '자동 실행을 켰어요.' : '자동 실행을 켜지 못했어요.' }; },

  dismiss: function () { setCfg_('알림', ''); return {}; },

  /** 고른 학생들의 용돈 기입장 (인쇄용) */
  books: function (d) { return { extra: { books: books_((d.nos || []).map(Number), d.span) } }; },

  report: function () {
    return {
      extra: {
        report: {
          year: Number(cfg_('학년도')),
          students: read_('학생').map(function (s) { return [tag_(s['번호']), s['별명'], s['지갑'], bankOf_(s['번호']), jobName_(s['직업'])]; }),
          tx: read_('거래').map(function (t) { return [t['시각'], tag_(t['번호']), t['종류'], t['금액'], t['메모'], t['처리'], t['취소']]; })
        }
      }
    };
  },

  reset: function (d) {
    if (d.confirm !== '새 학년') fail_("확인 칸에 '새 학년'이라고 적어 주세요.");
    reset_();
    return { msg: '새 학년 준비를 마쳤어요. 학생 자리를 만들어 주세요.' };
  }
};

function bankOf_(no) { return read_('은행').reduce(function (a, x) { return a + (x['번호'] === no ? x['남은돈'] : 0); }, 0); }
function save_(name, prefix, id, o) {
  if (id) {
    var old = find_(read_(name), 'id', id);
    if (!old) fail_('이미 지워진 항목이에요.');
    o.id = id; o._r = old._r; write_(name, o);
  } else { o.id = id_(prefix); append_(name, [o]); }
  return { msg: '저장했어요.' };
}

function jobName_(id) { var j = find_(read_('직업'), 'id', id); return j ? j['이름'] : ''; }

function issue_(amount, memo) {
  if (!amount) return;
  setCfg_('금고', Number(cfg_('금고')) + amount);
  append_('거래', [{ id: id_('T'), '시각': stamp_(), '번호': 0, '종류': '발행', '금액': 0, '금고': amount, '메모': memo, '처리': '선생님', '취소': '', '참조': '' }]);
}

function pin_() {
  // 0000, 1234 같은 쉬운 PIN은 피함
  for (;;) {
    var p = ('000' + parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 8), 16) % 10000).slice(-4);
    if (!/^(\d)\1{3}$/.test(p) && '01234567890'.indexOf(p) < 0 && '09876543210'.indexOf(p) < 0) return p;
  }
}

function seats_(n) {
  var used = {}, rows = [], out = [];
  read_('학생').forEach(function (s) { used[s['번호']] = 1; });
  for (var no = 1; rows.length < n; no++) {
    if (used[no]) continue;
    var p = pin_();
    out.push({ no: no, pin: p });
    rows.push({ '번호': no, '별명': '', '지갑': 0, '직업': '', '캐릭터': JSON.stringify({ z: (no - 1) % 12, c: (no * 4) % 9 }), '보유': '[]', 'PIN': hash_('pin:' + no + ':' + p), '계정': '', '실패': 0, '잠금': 0, '집': JSON.stringify({ W: no % 9, R: (no * 5) % 9 }) });
  }
  append_('학생', rows);
  return out;
}

/** 이번 주급 계산: 직업이 있으면 승인받은 횟수만큼, 없으면 기본 소득 */
var STAMP = '도장 다 받기';
function payPlan_() {
  var need = Number(cfg_('확인횟수')), basic = cfg_('기본방법') === '일' ? 0 : Number(cfg_('기본소득')), jobs = read_('직업'), count = {}, bonus = Number(cfg_('도장보너스'));
  var checks = read_('확인').filter(function (c) { return c['종류'] === 'job' && c['상태'] === '승인' && !c['지급']; });
  checks.forEach(function (c) { count[c['번호']] = (count[c['번호']] || 0) + 1; });
  var list = [], full = 0;
  read_('학생').forEach(function (s) {
    var j = find_(jobs, 'id', s['직업']); if (j && j['방법'] === '일') return;
    var amt = j ? Math.round(j['주급'] * Math.min(1, (count[s['번호']] || 0) / need)) : basic;
    full += j ? j['주급'] : basic;
    if (j && bonus > 0 && (count[s['번호']] || 0) >= need) list.push({ no: s['번호'], amt: bonus, type: '보너스', memo: STAMP });
    if (amt > 0) list.push({ no: s['번호'], amt: amt, type: j ? '주급' : '기본 소득', memo: j ? j['이름'] : '한 주' });
  });
  return { list: list, checks: checks, full: full };
}

/** 일급 직업은 한 주에 다섯 번째 확인을 받는 순간 도장 보너스 */
function stampDaily_(list) {
  var n = Number(cfg_('도장보너스')), week = monday_(); if (!(n > 0)) return;
  var all = read_('확인'), tx = read_('거래'), nos = {}; list.forEach(function (c) { nos[c['번호']] = 1; });
  move_(Object.keys(nos).map(Number).filter(function (no) {
    return all.filter(function (c) { return c['번호'] === no && c['종류'] === 'job' && c['상태'] === '승인' && c['날짜'].slice(1) >= week; }).length >= 5 && !tx.some(function (t) { return t['번호'] === no && t['종류'] === '보너스' && t['메모'] === STAMP && !t['취소'] && t['시각'].slice(0, 10) >= week; });
  }).map(function (no) { return { no: no, amt: n, type: '보너스', memo: STAMP }; }), '선생님');
}

/** 주급에서 일급으로 바꿀 때: 이번 주에 이미 확인받은 만큼을 옛 주급으로 먼저 줌 */
function settle_(jobs) {
  var need = Number(cfg_('확인횟수')), checks = read_('확인').filter(function (c) { return c['종류'] === 'job' && c['상태'] === '승인' && !c['지급'] && find_(jobs, 'id', c['대상']); }), sum = {};
  checks.forEach(function (c) { var k = c['번호'] + '|' + c['대상']; sum[k] = (sum[k] || 0) + 1; });
  move_(withTax_(Object.keys(sum).map(function (k) { var p = k.split('|'), j = find_(jobs, 'id', p[1]); return { no: Number(p[0]), amt: Math.round(j['주급'] * Math.min(1, sum[k] / need)), type: '주급', memo: j['이름'], ref: 'P' + id_('') }; }).filter(function (x) { return x.amt > 0; })), '선생님');
  checks.forEach(function (c) { c['지급'] = 'O'; }); if (checks.length) writeCol_('확인', '지급', checks);
}

/** 기본 소득이 일급이면 직업이 없는 학생에게 하루치 */
function basicDay_() {
  var n = Number(cfg_('기본소득')), jobs = read_('직업'), list = read_('학생').filter(function (s) { return !find_(jobs, 'id', s['직업']) && (s['별명'] || s['새별명']); });
  if (n > 0) move_(list.map(function (s) { return { no: s['번호'], amt: n, type: '기본 소득', memo: '하루' }; }), '자동');
  setCfg_('마지막일급', 'D' + day_()); return n > 0 ? list.length : 0;
}
/** 평일 새벽마다. 방학으로 멈춘 동안에는 쉼 */
function basicAuto_() { if (cfg_('기본방법') !== '일' || cfg_('펫쉼') || Number(Utilities.formatDate(now_(), TZ, 'u')) > 5 || cfg_('마지막일급') === 'D' + day_()) return; basicDay_(); }

function payday_() {
  var p = payPlan_();
  move_(withTax_(p.list.map(function (x) { if (x.type === '주급') x.ref = 'P' + id_(''); return x; })), '자동');
  p.checks.forEach(function (c) { c['지급'] = 'O'; });
  writeCol_('확인', '지급', p.checks);
  setCfg_('마지막주급', 'W' + monday_());
  bankWeek_('자동');
  return p.list.length;
}

function reset_() {
  ['학생', '확인', '주문', '거래', '선물', '은행', '통장'].forEach(function (name) {
    var sh = sheet_(name);
    if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, SCHEMA[name].length).clearContent();
  });
  setCfg_('금고', 0); setCfg_('마지막주급', ''); setCfg_('마지막일급', ''); setCfg_('마지막이자', ''); setCfg_('은행소식', ''); setCfg_('규칙소식', ''); setCfg_('알림', ''); setCfg_('건설기금', 0); setCfg_('건물', '[]'); setCfg_('펫쉼', ''); setCfg_('펫쉰날', 0); setCfg_('다음목표', 'track'); setCfg_('학년도', schoolYear_());
  issue_(Number(cfg_('시작금고')), '시작 코인');
}

/* ───────── 자동 실행 ───────── */

/** 주급과 기본 소득을 주는 요일 */
var DAYS = { '월': 'MONDAY', '화': 'TUESDAY', '수': 'WEDNESDAY', '목': 'THURSDAY', '금': 'FRIDAY' };
function payDay_() { var d = cfg_('주급요일'); return has_(DAYS, d) ? d : '금'; }
function triggers_() {
  try {
    ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
    ScriptApp.newTrigger('autoPayday').timeBased().onWeekDay(ScriptApp.WeekDay[DAYS[payDay_()]]).atHour(15).inTimezone(TZ).create();
    ScriptApp.newTrigger('autoDaily').timeBased().everyDays(1).atHour(1).inTimezone(TZ).create();
    setCfg_('자동실행', 'O');
  } catch (e) { console.error(e); setCfg_('자동실행', 'X'); }
}

/** 학생이 화면 밖에서 직접 부르지 못하도록, 진짜 예약 실행인지 확인 */
function auto_(e, job) {
  var uid = e && e.triggerUid ? String(e.triggerUid) : '';
  var real = uid && ScriptApp.getProjectTriggers().some(function (t) { return t.getUniqueId() === uid; });
  if (!real || !installed_()) return;
  var lock = LockService.getScriptLock();
  lock.waitLock(60000);
  try {
    cfgCache_ = null;
    job();
    SpreadsheetApp.flush();
  } catch (err) {
    cfgCache_ = null;
    setCfg_('알림', err.forUser ? '자동으로 돈을 주지 못했어요. ' + err.message : '자동 실행 중에 문제가 생겼어요.');
  } finally { lock.releaseLock(); }
}

/** 매주 정한 요일 오후 3시쯤 */
function autoPayday(e) { auto_(e, function () { if (cfg_('마지막주급') !== 'W' + monday_()) payday_(); else bankWeek_('자동'); }); }

/** 매일 새벽 1시쯤: 학년도가 바뀌었으면(3월 1일) 학생 기록을 비움 */
function autoDaily(e) { auto_(e, function () { if (Number(cfg_('학년도')) < schoolYear_()) reset_(); tidyBday_(); petDaily_(); basicAuto_(); }); }

/* ───────── 화면에 보낼 내용 ───────── */

/** 선생님이 설 수 있는 곳: 처음부터 있는 곳과 다 지은 시설 */
function stand_(id) { return ['fountain', 'vault', 'shop', 'gift', 'bank'].indexOf(id) >= 0 || built_().indexOf(id) >= 0; }
function teacher_() {
  var a = json_(cfg_('선생님모습'), { z: 6, c: 4, o: 10, r: 1, e: 1, f: 7, n: 8 }), o = {}; SLOTS.forEach(function (k) { o[k] = WEAR[k][a[k]] === undefined ? 0 : a[k]; });
  return { on: cfg_('선생님등장') === 'O', look: o, name: cfg_('선생님이름') || '선생님', say: cfg_('선생님말'), place: stand_(cfg_('선생님자리')) ? cfg_('선생님자리') : 'fountain' };
}
function avatar_(s) { var a = json_(s['캐릭터'], {}), o = {}; SLOTS.forEach(function (k) { o[k] = WEAR[k][a[k]] === undefined ? 0 : a[k]; }); return o; }
/** 집 안: 처음에는 무료 가구 네 개가 놓여 있음 */
function room_(s) { var r = json_(s['방'], {}); return { A: r.A || 0, B: r.B || 0, C: r.C || 0, i: Array.isArray(r.i) ? r.i : [[0, -5, -3, 0], [1, 4, -5, 0], [2, 4, -3, 2], [3, 0, 1, 0]] }; }
function house_(s) { var a = json_(s['집'], { W: s['번호'] % 9, R: (s['번호'] * 5) % 9 }), o = {}; ROOMS.forEach(function (k) { o[k] = HOUSE[k][a[k]] === undefined ? 0 : a[k]; }); return o; }
/** 내 현황판에 쓸 숫자: 이번 주와 이번 달에 들어오고 나간 돈, 이번 주에 받을 주급 */
function mine_(s, j, tx, need) {
  var week = monday_(), month = day_().slice(0, 7), out = { week: { in: 0, out: 0 }, month: { in: 0, out: 0 }, kinds: {}, ok: 0, pay: 0, paid: cfg_('마지막주급') === 'W' + week };
  tx.forEach(function (t) {
    if (t['번호'] !== s['번호'] || t['취소'] || t['종류'] === '되돌림' || ['예금', '예금 찾기', '적금', '적금 찾기'].indexOf(t['종류']) >= 0) return; // 맡기고 찾는 것은 벌거나 쓴 돈이 아님
    var k = t['금액'] > 0 ? 'in' : 'out', n = Math.abs(t['금액']), day = t['시각'].slice(0, 10);
    if (day >= week) out.week[k] += n;
    if (day.slice(0, 7) === month) { out.month[k] += n; if (k === 'out') out.kinds[t['종류']] = (out.kinds[t['종류']] || 0) + n; }
  });
  var daily = j && j['방법'] === '일';
  read_('확인').forEach(function (c) { if (c['번호'] !== s['번호'] || c['종류'] !== 'job' || c['상태'] !== '승인') return; if (daily ? c['날짜'].slice(1) >= week : !c['지급']) out.ok++; });
  out.pay = daily ? j['주급'] * out.ok : j ? Math.round(j['주급'] * Math.min(1, out.ok / need)) : Number(cfg_('기본소득'));
  return out;
}

/** 용돈 기입장: 고른 기간의 거래와 그 전까지 남은 돈. span 은 week, month, all */
function books_(nos, span) {
  var from = span === 'week' ? monday_() : span === 'month' ? day_().slice(0, 7) + '-01' : '', tx = read_('거래');
  return read_('학생').filter(function (s) { return nos.indexOf(s['번호']) >= 0; }).map(function (s) {
    var rows = tx.filter(function (t) { return t['번호'] === s['번호'] && t['금액'] && t['시각'].slice(0, 10) >= from; });
    return { no: s['번호'], name: s['별명'] || s['새별명'], from: from, to: day_(), start: rows.reduce(function (a, t) { return a - t['금액']; }, s['지갑']), end: s['지갑'], rows: rows.map(function (t) { return { at: t['시각'], type: t['종류'], memo: t['메모'], amt: t['금액'] }; }) };
  });
}
function txOut_(t, names) { return { id: t.id, at: t['시각'], no: t['번호'], name: names ? names[t['번호']] || '' : '', type: t['종류'], amt: t['금액'], vault: t['금고'], memo: t['메모'], by: t['처리'], ref: t['참조'], undone: !!t['취소'] }; }
function orderOut_(o, names) { return { id: o.id, at: o['시각'], no: o['번호'], name: names[o['번호']] || '', item: o['이름'], qty: o['수량'], cost: o['금액'], state: o['상태'], by: o['처리'] }; }
function itemOut_(i) { return { id: i.id, name: i['이름'], price: Number(i['값']), stock: i['재고'] }; }

function state_(who) {
  if (who.role === 'teacher' && !installed_()) return { role: 'teacher', installed: false, version: VERSION };
  if (who.role === 'guest') return { role: 'guest', reason: who.reason, town: installed_() ? cfg_('마을이름') : '' };

  var students = read_('학생'), names = {};
  students.forEach(function (s) { names[s['번호']] = s['별명']; });
  var out = { role: who.role, installed: true, version: VERSION, town: cfg_('마을이름'), treasury: Number(cfg_('금고')), fund: fund_(), built: built_(), target: cfg_('다음목표'), places: Object.keys(BUILDINGS).map(function (k) { return { id: k, name: BUILDINGS[k][0], cost: cost_(k) }; }), wear: WEAR, home: HOUSE, inside: INSIDE, cheerList: CHEERS, petInfo: { cost: PET, like: PET_LIKE, is: PET_IS, paused: !!cfg_('펫쉼') }, emoteList: EMOTES, emoteOn: cfg_('표정') === 'O', cards: CARDS, giftOnly: GIFT_ONLY, giftMax: Number(cfg_('선물한도')), today: day_() };
  out.tags = {}; students.forEach(function (s) { out.tags[s['번호']] = tag_(s['번호']); });
  var items = read_('물건'), orders = read_('주문'), tx = read_('거래');

  if (who.role === 'student') {
    var s = find_(students, '번호', who.no), j = find_(read_('직업'), 'id', s['직업']);
    out.me = { no: s['번호'], name: s['별명'], wait: s['새별명'], room: room_(s), cheers: json_(s['응원'], []).slice().reverse().map(function (c) { return { name: names[c[0]] || tag_(c[0]), k: c[1], day: c[2] }; }), wallet: s['지갑'], avatar: avatar_(s), house: house_(s), own: json_(s['보유'], []), suit: suit_(j), free: free_(j), job: j ? { name: j['이름'], pay: j['주급'], shop: j['권한'] === 'shop', daily: j['방법'] === '일' } : null, basic: Number(cfg_('기본소득')), basicDaily: cfg_('기본방법') === '일' };
    out.need = j && j['방법'] === '일' ? 5 : Number(cfg_('확인횟수'));
    out.me.bday = !!bday_(s); out.me.pet = petView_(s, names);
    out.me.gifts = gifts_().filter(function (g) { return g['받는이'] === who.no; }).slice(-30).reverse().map(function (g) { return g['상태'] === '새것' ? { id: g.id, open: false } : { id: g.id, open: true, item: g['아이템'], name: g['이름'], card: CARDS[g['말']] || '', from: g['보낸이'] ? names[g['보낸이']] || tag_(g['보낸이']) : '우리 반' }; });
    out.mine = mine_(s, j, tx, out.need);
    out.tasks = tasks_(who.no); out.rules = rules_(); out.payDay = payDay_(); var tc = teacher_(); out.teacher = tc.on ? tc : null; out.stamp = j ? Number(cfg_('도장보너스')) : 0;
    out.items = items.map(itemOut_);
    out.orders = orders.filter(function (o) { return o['번호'] === who.no && o['상태'] === '대기'; }).map(function (o) { return orderOut_(o, names); });
    out.ruleNow = ruleNow_(); if (j && j['권한'] === 'guard') out.guard = guardView_(who.no, names);
    out.bank = bankMine_(s); out.tax = tax_(tx); if (out.bank) out.bank.news = newsNow_(tx); if (j && j['권한'] === 'bank') out.teller = deskView_(tx, students, names);
    out.tx = tx.filter(function (t) { return t['번호'] === who.no && t['금액']; }).slice(-30).reverse().map(function (t) { return txOut_(t); });
    var on = online_(students);
    out.town_ = students.map(function (x) { return { bday: !!bday_(x), pet: petCard_(x), on: !!on[x['번호']], here: !!(x['별명'] || x['새별명']), no: x['번호'], name: x['별명'], avatar: avatar_(x), house: house_(x) }; });
    if (j && j['권한'] === 'shop') out.shop = shop_(orders, names, students);
    return out;
  }

  var jobs = read_('직업'), count = {}, week = monday_(), plan = payPlan_();
  students.forEach(function (s) { count[s['직업']] = (count[s['직업']] || 0) + 1; });
  out.wallets = students.reduce(function (a, s) { return a + s['지갑']; }, 0);
  out.bank = bankAll_(tx); out.tax = tax_(tx); out.teller = deskView_(tx, students, names); out.week = { in: 0, out: 0 };
  tx.forEach(function (t) { if (t['시각'].slice(0, 10) >= week && t['종류'] !== '발행') out.week[t['금고'] > 0 ? 'in' : 'out'] += Math.abs(t['금고']); });
  var got = {}; gifts_().forEach(function (g) { if (g['보낸이']) got[g['받는이']] = (got[g['받는이']] || 0) + 1; });
  out.students = students.map(function (s) { return { no: s['번호'], name: s['별명'], wait: s['새별명'], bday: bday_(s) ? bday_(s).u : '', petWait: petWaits_(s), pet: petCard_(s), gifts: bday_(s) ? got[s['번호']] || 0 : 0, here: !!(s['별명'] || s['새별명']), wallet: s['지갑'], job: s['직업'], avatar: avatar_(s), house: house_(s), linked: !!s['계정'], locked: s['잠금'] > now_().getTime() }; });
  out.jobs = jobs.map(function (j) { return { id: j.id, name: j['이름'], desc: j['하는일'], perm: j['권한'], suit: j['옷'] || '', wears: suit_(j), pay: j['주급'], daily: j['방법'] === '일', seats: j['정원'], used: count[j.id] || 0 }; });
  out.rules = rules_(); out.ruleNow = ruleNow_(); out.guardSet = { good: Number(cfg_('칭찬수')), bad: Number(cfg_('벌금수')) };
  out.missions = read_('미션').map(function (m) { return { id: m.id, name: m['이름'], pay: m['보상'], cycle: m['주기'] }; });
  out.items = items.map(itemOut_);
  out.checks = read_('확인').filter(function (c) { return c['상태'] === '대기' && c['종류'] !== 'teller'; }).map(function (c) { return { id: c.id, day: c['날짜'].slice(1), no: c['번호'], name: names[c['번호']] || '', kind: c['종류'], fine: c['종류'] === 'rule' && fine_(c), from: asked_(c), fromName: names[asked_(c)] || '', what: c['이름'], pay: c['종류'] !== 'job' ? c['보상'] : (function (j) { return j && j['방법'] === '일' ? j['주급'] : 0; })(find_(jobs, 'id', c['대상'])) }; });
  out.shop = shop_(orders, names, students);
  out.tx = tx.slice(-200).reverse().map(function (t) { return txOut_(t, names); });
  out.settings = { basic: Number(cfg_('기본소득')), basicHow: cfg_('기본방법') === '일' ? '일' : '주', need: Number(cfg_('확인횟수')), scale: String(Number(cfg_('건설비')) || 1), gift: Number(cfg_('선물한도')), cash: Number(cfg_('생일축하금')), stamp: Number(cfg_('도장보너스')), day: payDay_() };
  out.paid = cfg_('마지막주급') === 'W' + week;
  out.payNow = plan.list.reduce(function (a, x) { return a + x.amt; }, 0);
  out.payFull = plan.full; out.basicPaid = cfg_('마지막일급') === 'D' + day_();
  out.weekCost = plan.full + students.reduce(function (a, s) { var j = find_(jobs, 'id', s['직업']); return a + (j ? j['방법'] === '일' ? j['주급'] * 5 : 0 : cfg_('기본방법') === '일' ? Number(cfg_('기본소득')) * 5 : 0); }, 0);
  out.auto = cfg_('자동실행') === 'O';
  out.teacher = teacher_(); out.notice = cfg_('알림');
  out.daysLeft = daysToReset_();
  try { out.url = ScriptApp.getService().getUrl(); } catch (e) { out.url = ''; }
  return out;
}

function shop_(orders, names, students) {
  var av = {};
  students.forEach(function (s) { av[s['번호']] = avatar_(s); });
  var today = day_();
  var done = orders.filter(function (o) { return o['상태'] === '완료'; });
  return {
    waiting: orders.filter(function (o) { return o['상태'] === '대기'; }).map(function (o) { var x = orderOut_(o, names); x.avatar = av[o['번호']]; return x; }),
    ledger: done.slice(-30).reverse().map(function (o) { return orderOut_(o, names); }),
    today: done.filter(function (o) { return o['시각'].slice(0, 10) === today; }).reduce(function (a, o) { return a + o['금액']; }, 0)
  };
}
