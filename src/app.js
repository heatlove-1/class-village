const $ = s => document.querySelector(s), app = $('#app');
const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const won = n => Number(n || 0).toLocaleString('ko-KR');
document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('#world')) e.preventDefault(); });
let acting = 0, S = null, preview = false, token = '', busy = 0, timer = 0;
const ui = { view: '', slot: 'h', rslot: 'S', draft: null, room: null, spot: null, sel: new Set(), pins: null, talk: null, inn: null, pack: null, item: null, qslot: 'Q0', guests: [], knocks: [], wait: null };
try { token = sessionStorage.getItem('town') || ''; } catch (e) { }

/* ── 서버와 이야기하기: 붐비면 스스로 다시 시도 ── */
function call(action, data = {}, quiet = false) {
  /* 자료를 받아 오는 중에 누르면 끝나기를 기다렸다가 이어서 함. 같은 단추를 두 번 누른 것은 한 번만 */
  if (busy) { if (quiet || acting) return Promise.resolve(null); acting = 1; return new Promise(res => { const t = setInterval(() => { if (busy) return; clearInterval(t); acting = 0; call(action, data).then(res); }, 60); }); }
  busy++; acting = quiet ? 0 : 1; if (!quiet) document.body.classList.add('busy');
  const rid = action === 'state' ? '' : Date.now().toString(36) + Math.random().toString(36).slice(2);
  const send = n => new Promise(res => {
    const again = () => n < 5 ? setTimeout(() => send(n + 1).then(res), 500 * 2 ** n + Math.random() * 900) : res({ ok: false, msg: '연결이 잘 안 돼요. 잠시 뒤에 다시 해 보세요.' });
    google.script.run.withSuccessHandler(r => r && !r.retry ? res(r) : again()).withFailureHandler(again).api(action, data, token, preview, rid);
  });
  return send(0).then(r => {
    busy--; acting = 0; document.body.classList.remove('busy');
    if (r.token) { token = r.token; try { sessionStorage.setItem('town', token); } catch (e) { } }
    if (r.state) {
      const before = S && S.me ? S.me.wallet : null; S = r.state; if (S.me) { S.me.okName = !!S.me.name; S.me.name = S.me.name || S.me.wait; }
      if (S.me && before !== null && S.me.wallet > before) { setTimeout(() => window.Village && Village.rain(), 300); if (quiet) toast((S.me.wallet - before) + ' 코인이 들어왔어요!'); }
    }
    if (!quiet || r.state) if (r.msg && !quiet) toast(r.msg, !r.ok || (r.extra && r.extra.loginFail));
    if (r.state) render();
    return r;
  });
}
let tt; function toast(m, bad) { const t = $('#toast'); t.textContent = m; t.className = bad ? 'bad' : ''; clearTimeout(tt); tt = setTimeout(() => t.textContent = '', bad ? 5000 : 3000); }

/* ── 작은 부품 ── */
const face = a => { let src = ''; try { src = CHX.pic(a, 'bust'); } catch (e) { } return src ? `<img class="face" alt="" src="${src}">` : '<span class="face"></span>'; };
const cd = no => (S && S.tags && S.tags[no]) || '', byTag = (a, b) => cd(a.no) < cd(b.no) ? -1 : 1;
const who = (no, name) => `${cd(no)} ${h(name || '(별명 없음)')}`;
const btn = (label, act, data = {}, cls = '') => `<button type="button" class="btn ${cls}" data-a="${act}" ${Object.entries(data).map(([k, v]) => `data-${k}="${h(v)}"`).join(' ')}>${label}</button>`;
const X = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>';
const panel = (title, body, extra = '', foot = '') => `<section class="panel" aria-label="${title}"><header><h2>${title}</h2>${extra}<button type="button" class="x" data-a="go" data-v="home" aria-label="닫기">${X}</button></header>${body}${foot ? `<div class="foot">${foot}</div>` : ''}</section>`;
const txRow = (t, withName) => `<div class="line"><div class="grow"><b>${withName && t.no ? who(t.no, t.name) + ' · ' : ''}${h(t.type)}</b><span class="sub">${h(t.memo)} · ${h(t.at.slice(5))}</span></div><span class="j ${t.amt > 0 ? 'plus' : ''} ${t.undone ? 'off' : ''}">${t.amt > 0 ? '+' : ''}${won(t.amt)}</span></div>`;
const ph = f => { try { return `<img alt="" src="${f()}">`; } catch (e) { return '<span class="ph"></span>'; } };
const place = id => S.places.find(p => p.id === id);

/* ── 그리기 ── */
const guests = () => Array.from({ length: 24 }, (x, i) => ({ no: i + 1, name: '', avatar: { z: [2, 5, 3, 4, 11, 7, 0, 1, 6, 8, 9, 10][i % 12], o: [1, 0, 3, 6, 2, 5, 0, 1][i % 8], c: i % 9, h: [12, 0, 2, 9, 1, 4, 10, 13][i % 8] }, house: { S: i % 8, W: (i * 4 + 7) % 9, R: (i * 2) % 9, T: i % 7, Y: (i + 1) % 10, G: (i + 5) % 10, F: i % 6, P: i % 5 } }));
let was = '';
function render() {
  const t = S.role === 'teacher', desk = t && S.installed && (ui.pins || ui.view !== 'town'), keep = [...document.querySelectorAll('.wear,.body,.tabs')].map(e => [e.className, e.scrollTop, e.scrollLeft]), pan = !!$('.panel');
  document.body.className = document.body.className.replace(/\b(desk|game|has)\b/g, '').trim() + (desk ? ' desk' : ' game');
  let html = '';
  if (S.role === 'guest') html = S.reason === 'closed' ? closed() : login();
  else if (t) html = !S.installed ? setup() : ui.pins ? pins() : teacher();
  else html = !S.me.name ? naming() : student();
  app.innerHTML = html;
  keep.forEach(([c, y, x]) => { const e = [...document.querySelectorAll('.wear,.body,.tabs')].find(q => q.className === c); if (e) { e.scrollTop = y; e.scrollLeft = x; } });
  document.body.classList.toggle('walks', S.role === 'student' && !!S.me.name && !!window.Village && ['home', 'room'].includes(ui.view));
  const P = $('.panel'); document.body.classList.toggle('has', !!P); if (P && pan) P.style.animation = 'none';
  if (window.Village) try { scene(desk, P); } catch (e) { console.warn(e); window.Village = null; }
  clearTimeout(timer);
  const live = t && S.installed && !ui.pins ? 45 : S.shop ? 30 : S.role === 'student' ? 90 : 0;
  if (live) timer = setTimeout(poll, (live + Math.random() * live * .4) * 1000);
}
function scene(desk, P) {
  const V = Village, w = $('#world'); if (!$('.world-cv')) V.mount(w, onPick, onNear);
  V.show(!desk); if (desk) { was = ''; return; }
  const small = innerWidth <= 760, gate = $('.gate'); P && P.classList.contains('wide') ? V.inset(0, 60) : P ? small ? V.inset(0, P.offsetHeight + (ui.view === 'edit' ? 160 : 90)) : V.inset(P.offsetWidth + 18, 40) : gate ? small ? V.inset(0, gate.offsetHeight) : V.inset(gate.offsetWidth + 60, 0) : V.inset(0, ui.view === 'room' ? 210 : small ? 90 : 60);
  const me = S.role === 'student' && S.me.name ? S.me.no : null, list = S.role === 'teacher' && S.installed ? S.students : me ? S.town_ : null;
  V.set(list ? { students: list.map(x => ({ ...x, avatar: lookOf(x) })), tags: S.tags, me, built: S.built, target: S.target, npcs: window.Guide ? Guide.list(S) : [] } : { students: guests(), me: null, built: ['fountain', 'playground', 'track', 'arcade', 'quiz', 'pond', 'library', 'wheel'], title: 1 });
  const m = !list ? 'title' : !me ? 'town' : ['dress', 'house', 'town', 'visit', 'room', 'edit'].includes(ui.view) ? ui.view : 'walk';
  if (m === 'dress') V.dress(ui.draft); if (m === 'house') V.preview(ui.room); if (m === 'room' || m === 'edit') roomSet(m);
  const key = m + (m === 'room' ? ui.inn.no : '') + (m === 'town' || m === 'visit' ? ':' + (ui.spot ?? '') : ''); if (key !== was) { V.view(m, m === 'town' || m === 'visit' ? ui.spot ?? undefined : undefined); was = key; }
}
/* 펫은 자란 만큼 크게, 돌봄 센터에 있으면 안 보이게 */
const lookOf = x => x.pet ? { ...x.avatar, q: x.pet.cen ? -1 : x.pet.s } : x.avatar;
/* 집 안에 보이는 것 맞추기 */
const mine = () => !ui.inn || ui.inn.no === S.me.no;
function roomSet(m) {
  const own = mine(), r = m === 'edit' ? ui.pack : own ? S.me.room : ui.inn.room; Room.set(r); if (m === 'room') Room.pick(null);
  const pal = no => { const f = S.town_.find(x => x.no === no); return f && { no, look: lookOf(f), name: f.name || cd(no) }; };
  Room.cast([{ no: S.me.no, look: lookOf(S.town_.find(x => x.no === S.me.no)), name: S.me.name }, ...(own ? ui.guests.map(pal).filter(Boolean) : [pal(ui.inn.no)].filter(Boolean))], Village.sign); if (ui.inn && !ui.inn.in) { ui.inn.in = 1; Room.enter(); }
}
function onPick(p) {
  if (S.role === 'guest' || !S.installed) return; const st = S.role === 'student'; if (p.bye) return hush(); if (p.clash) return toast('다른 가구와 겹쳐서 제자리로 돌려놨어요.', true); if (p.npc) { if (st && ui.view === 'home') chatTo(p.npc); return; }
  if (p.no) { if (st && p.no === S.me.no) { if (ui.view === 'town') { ui.spot = p.no; render(); } return; } const s = (st ? S.town_ : S.students).find(x => x.no === p.no); toast(s.name ? `${s.name}의 집` : `${cd(s.no)} 친구의 자리`); if (ui.view === 'town') { ui.spot = p.no; render(); } return; }
  if (ui.view === 'dress' || ui.view === 'house') return; if (p.place === 'gift') { if (st) ACT.go({ v: 'gift' }); return; } if (st && p.place === 'shop') { ui.view = 'store'; ui.spot = null; return render(); } ui.view = 'town'; ui.spot = p.place; render(); const e = $(`[data-spot="${p.place}"]`); if (e) e.scrollIntoView({ block: 'nearest' });
}
/* 집이나 시설 앞에 서면 할 수 있는 일 */
function onNear(p) { ui.near = p; if (!ui.talk) nearDraw(); }
function nearDraw(focus) { const e = $('#near'); if (!e) return; e.innerHTML = nearBox(); const b = focus && e.querySelector('.btn'); if (b) b.focus({ preventScroll: true }); }
/* 안내 주민과 이야기하기 */
function chatTo(id, i) { ui.talk = { id, i }; if (i === undefined && window.Village) Village.talk(id); nearDraw(1); }
function hush() { if (!ui.talk) return; ui.talk = null; if (window.Village) Village.bye(); nearDraw(); }
function talkBox() {
  const t = Guide.say(S, ui.talk.id, ui.talk.i), a = t.act;
  return `<div class="nearbox talk">${face(t.look)}<div class="grow"><b>${h(t.name)} <small>${h(t.job)}</small></b><p>${h(t.text)}</p></div><div class="asks">${a ? btn(a[0], a[1], a[2] || {}, 'g s') : ''}${t.asks.map((q, i) => i === ui.talk.i ? '' : btn(h(q), 'ask', { i }, 's')).join('')}${btn('그만 이야기하기', 'hush', {}, 'plain s')}</div></div>`;
}
const DO = { fountain: ['춤추기', 'dance'], playground: ['신나게 놀기', 'spin'], quiz: ['무대에서 춤추기', 'dance'], pond: ['앉아서 쉬기', 'sit'], camp: ['불 쬐기', 'sit'], library: ['앉아서 쉬기', 'sit'], wheel: ['손 흔들기', 'cheer'] };
function nearBox() {
  if (ui.talk && window.Guide && S.role === 'student' && ui.view === 'home') return talkBox();
  const p = ui.near; if (!p || S.role !== 'student' || ui.view !== 'home') return ''; let name = '', sub = '', b = '';
  if (p.no) { if (p.no === S.me.no) { name = '우리 집'; b = btn('집 안으로 들어가기', 'inside', {}, 'g') + btn('집 겉모습 꾸미기', 'go', { v: 'house' }); } else { const f = S.town_.find(x => x.no === p.no); if (!f) return ''; name = f.here ? `${h(f.name || cd(f.no))}네 집` : `${cd(f.no)} 친구의 자리`; if (f.here) { b = btn('똑똑, 놀러 왔어', 'visit', { no: p.no }, 'g'); b += btn('응원 스티커', 'cheerOpen', { no: p.no }) + petBtn(f); sub = f.on ? '지금 접속 중이에요' : '지금은 접속해 있지 않아요'; } else sub = '아직 마을에 오지 않았어요'; } }
  else if (p.place === 'shop') { name = '매점'; b = btn('물건 보기', 'go', { v: 'store' }, 'g') + (S.shop ? btn('계산대 보기', 'go', { v: 'till' }) : ''); }
  else if (p.place === 'gift') { name = '선물 가게'; const w = S.town_.filter(x => x.bday && x.no !== S.me.no); sub = w.length ? `${w.map(x => h(x.name || cd(x.no))).join(', ')} 생일을 축하해요` : ''; b = btn('들어가기', 'go', { v: 'gift' }, 'g'); }
  else if (p.place === 'vault') { name = '학급금고'; sub = `${won(S.treasury)} 코인이 있어요`; b = btn('기부하기', 'donateOpen', {}, 'g'); }
  else { const q = place(p.place); name = h(q.name); if (!S.built.includes(q.id)) { name += ' 터'; sub = `${won(q.cost)} 코인이 모이면 지을 수 있어요`; } else if (q.id === 'track') b = btn('한 바퀴 달리기', 'lap', {}, 'g'); else if (DO[q.id]) b = btn(DO[q.id][0], 'pose', { p: DO[q.id][1] }, 'g'); else sub = '게임은 아직 준비 중이에요'; }
  if (p.place && window.Guide) b += Guide.at(S, p.place).map(id => btn(`${Guide.WHO[id].job}에게 묻기`, 'chat', { id })).join('');
  return `<div class="nearbox"><span class="grow"><b>${name}</b>${sub ? `<span class="sub">${sub}</span>` : ''}</span>${b}</div>`;
}
/* 집 안 화면 아래쪽 */
const inside = () => { const own = mine(), f = own ? null : S.town_.find(x => x.no === ui.inn.no), g = own ? ui.guests.map(n => S.town_.find(x => x.no === n)).filter(Boolean) : []; return `<div class="near" id="near">${own ? `<div class="nearbox"><span class="grow"><b>우리 집 안</b><span class="sub">${g.length ? `${g.map(x => h(x.name || cd(x.no))).join(', ')} 놀러 왔어요` : ''}</span></span>${btn('가구 놓기', 'edit', {}, 'g')}${btn(`응원 ${S.me.cheers.length}`, 'cheers')}${g.map(x => btn(`${h(x.name || cd(x.no))} 배웅하기`, 'answer', { no: x.no })).join('')}${btn('나가기', 'outside')}</div>` : `<div class="nearbox">${face(f.avatar)}<span class="grow"><b>${h(f.name || cd(f.no))}네 집 안</b></span>${btn('인사하기', 'greet', { no: f.no }, 'g')}${btn('응원 스티커', 'cheerOpen', { no: f.no })}${petBtn(f)}${btn('나가기', 'outside')}</div>`}</div>`; };
/* 가구 놓기 */
const RT = [['Q0', '가구'], ['Q1', '벽 장식'], ['Q2', '깔개'], ['A', '벽지'], ['B', '바닥'], ['C', '방 크기']], LISTS = () => ({ A: Room.PAPER, B: Room.FLOOR, C: Room.SIZE });
const ownIt = (k, n) => !S.inside[k][n] || S.me.own.includes(k + n);
function packNeed() { const p = ui.pack, out = []; ['A', 'B', 'C'].forEach(k => { if (!ownIt(k, p[k])) out.push([k + p[k], LISTS()[k][p[k]][0], S.inside[k][p[k]]]); }); p.i.forEach(q => { if (!ownIt('Q', q[0])) out.push(['Q' + q[0], Room.ITEMS[q[0]][0], S.inside.Q[q[0]]]); }); return out; }
function edit() {
  const p = ui.pack, s = ui.qslot, need = packNeed(), cost = need.reduce((a, x) => a + x[2], 0), same = JSON.stringify(p) === JSON.stringify(S.me.room), short = cost - S.me.wallet; let cards;
  const tag = (k, n, on) => ownIt(k, n) ? S.inside[k][n] ? '내 것' : '무료' : won(S.inside[k][n]) + ' 코인';
  if (s[0] === 'Q') cards = Room.ITEMS.map((x, i) => [x, i]).filter(([x]) => x[4] === Number(s[1])).sort((a, b) => S.inside.Q[a[1]] - S.inside.Q[b[1]] || a[1] - b[1]).map(([x, i]) => { const on = p.i.some(q => q[0] === i); const lock = S.giftOnly.includes('Q' + i) && !S.me.own.includes('Q' + i); return `<button type="button" data-a="furn" data-n="${i}" aria-pressed="${on}" ${lock ? 'disabled' : ''}>${ph(() => Room.pic(i))}<b>${x[0]}</b>${on ? '놓았어요' : lock ? '선물로만' : tag('Q', i)}</button>`; }).join('');
  else cards = LISTS()[s].map((x, i) => `<button type="button" data-a="wall" data-k="${s}" data-n="${i}" aria-pressed="${p[s] === i}">${s === 'C' ? `<span class="sw" style="background:#ffe9c2;width:${40 + i * 14}px;height:${30 + i * 10}px;border-radius:8px"></span>` : `<span class="sw" style="background-image:url(${Room.swatch(s, i)});background-size:cover"></span>`}<b>${x[0]}</b>${tag(s, i)}</button>`).join('');
  const it = ui.item !== null && p.i.some(q => q[0] === ui.item) ? Room.ITEMS[ui.item] : null;
  return panel('집 안 꾸미기', `<div class="tabs" role="group" aria-label="종류">${RT.map(([k, n]) => `<button type="button" data-a="rslot" data-v="${k}" aria-pressed="${k === s}">${n}</button>`).join('')}</div><div class="wear">${cards}</div>`, '', `<span class="sub grow">${short > 0 ? `<b>${won(short)} 코인이 더 필요해요</b>` : cost ? h(need.map(x => x[1]).join(', ')) : same ? '방에 놓인 가구를 끌어서 옮겨요' : '모두 가지고 있어요'}</span><span class="acts">${same ? '' : btn('처음대로', 'unpack', {}, 'plain s')}<button type="button" class="btn g" data-a="pack" ${same || short > 0 ? 'disabled' : ''}>${cost ? won(cost) + ' 코인' : '이대로 하기'}</button></span>`)
    + (it ? `<div class="near held"><div class="nearbox"><span class="grow"><b>${it[0]}</b></span>${[['←', -1, 0, '왼쪽'], ['↑', 0, -1, '뒤'], ['↓', 0, 1, '앞'], ['→', 1, 0, '오른쪽']].map(([t, x, z, n]) => `<button type="button" class="btn s arr" data-a="nudge" data-x="${x}" data-z="${z}" aria-label="${n}으로 옮기기">${t}</button>`).join('')}${it[4] === 1 ? '' : btn('돌리기', 'turn', {}, 's')}${btn('치우기', 'unfurn', {}, 's')}</div></div>` : '');
}
const visit = () => { const f = S.town_.find(x => x.no === ui.spot); if (!f) return ''; return `<div class="near"><div class="nearbox">${face(f.avatar)}<span class="grow"><b>${h(f.name || cd(f.no))}네 집</b><span class="sub">${ui.wait ? '문을 두드렸어요. 친구가 열어 줄 때까지 기다려요' : '친구가 문을 열어 주면 들어갈 수 있어요'}</span></span>${ui.wait ? '' : btn('다시 두드리기', 'visit', { no: f.no }, 'g')}${btn('인사하기', 'greet', { no: f.no })}${btn('나가기', 'go', { v: 'home' })}</div></div>`; };
function poll() {
  const f = document.activeElement;
  if (document.hidden || $('dialog[open]') || busy || (f && /INPUT|SELECT/.test(f.tagName))) { timer = setTimeout(poll, 15000); return; }
  call('state', {}, true);
}
const closed = () => `<div class="logo l">우리 반 마을</div><div class="gate"><h2>아직 문을 열지 않았어요</h2><p style="margin:10px 0 18px">선생님이 마을을 열면 들어올 수 있어요.</p>${btn('다시 확인하기', 'refresh', {}, 'g')}</div>`;
const login = () => `<div class="logo l">${h(S.town)}</div><div class="gate"><h2 style="margin-bottom:16px">마을에 들어가기</h2><form data-f="login"><label>내 이름표 두 글자<input name="code" lang="en" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="4" style="text-transform:uppercase" required autocomplete="off"></label><label>PIN 네 자리<input class="pin" name="pin" type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" required autocomplete="off"></label><button class="btn g">들어가기</button><p class="sub">카드에 적힌 이름표와 PIN을 써요. 한 번 들어오면 다음부터는 바로 열려요.</p></form></div>`;
const naming = () => `<div class="logo l">${h(S.town)}</div><div class="gate"><h2 style="margin-bottom:16px">마을에서 쓸 별명을 정해요</h2><form data-f="rename"><label>별명<input name="name" maxlength="8" required autocomplete="off"></label><p class="sub">진짜 이름은 쓰지 않아요. 8글자까지 쓸 수 있고, 정한 뒤에는 선생님만 바꿀 수 있어요. 선생님이 확인하면 친구들에게 보여요.</p><button class="btn g">이 별명으로 할래요</button></form></div>`;

/* ── 학생 ── */
function goal() { const p = S.target && place(S.target); if (!p || S.built.includes(p.id)) return ''; const k = Math.min(100, S.fund / p.cost * 100), done = S.fund >= p.cost; return `<button type="button" class="chip goal" data-a="spot" data-id="${p.id}"><span><b>${h(p.name)}</b>${done ? '이제 지을 수 있어요!' : `${won(S.fund)} / ${won(p.cost)}`}</span><div class="bar" role="progressbar" aria-label="${h(p.name)} 건설 기금" aria-valuenow="${Math.round(k)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${k}%"></i></div></button>`; }
function student() {
  const m = S.me, left = S.tasks.filter(t => !t.state || t.state === '다시').length, D = [['me', '내 현황', () => Village.icon('me')], ['tasks', '할 일', () => Village.icon('tasks'), left], ['store', '매점', () => Village.icon('store')], ['dress', '내 모습', () => CHX.pic(m.avatar, 'bust')], ['house', '우리 집', () => Village.homePic(m.house)], ['town', '마을', () => Village.icon('town')], ['book', '용돈', () => Village.icon('book')]];
  if (S.shop) D.splice(3, 0, ['till', '계산대', () => Village.icon('till'), S.shop.waiting.length]);
  if (['room', 'edit'].includes(ui.view) && !(window.Room && Room.scene && window.Village)) ui.view = 'home';
  if (!['home', 'visit', 'room', 'edit', 'gift', 'pet'].includes(ui.view) && !D.some(d => d[0] === ui.view)) ui.view = 'home';
  return `<div class="hud"><button type="button" class="chip" data-a="go" data-v="me" aria-label="내 현황 보기">${face(m.avatar)}<span><b>${h(m.name)}</b><small>${m.okName ? `${cd(m.no)} · ${m.job ? h(m.job.name) : '직업 찾는 중'}` : '별명을 확인하는 중'}</small></span></button>${goal()}<div class="chip purse" aria-label="내 지갑 ${won(m.wallet)} 코인">${won(m.wallet)}</div></div>`
    + bdayBar() + (ui.view === 'home' && S.tasks.length ? `<section class="note1"><h2>오늘 할 일</h2>${S.tasks.slice(0, 4).map(t => taskRow(t, 1)).join('')}</section>` : '')
    + (ui.view === 'home' ? `<div class="near" id="near" aria-live="polite">${nearBox()}</div>${poses()}` : { visit, room: () => inside() + poses(), edit, pet: petHome, gift: giftShop, me: board, tasks, store, dress, house, town, book, till: () => panel('매점 계산대', `<div class="body">${till(false)}</div>`) }[ui.view]())
    + (ui.view === 'town' ? zoomer() : '')
    + `<nav class="dock" aria-label="메뉴">${D.map(([v, n, p, b]) => `<button type="button" data-a="go" data-v="${v}" ${ui.view === v ? 'aria-current="page"' : ''}>${ph(p)}${n}${b ? `<em aria-label="${b}개">${b}</em>` : ''}</button>`).join('')}</nav>`;
}
const poses = () => `<div class="poses act" role="group" aria-label="안내와 움직이기">${ui.emo && S.emoteList ? `<div class="emos">${S.emoteList.map((n, k) => `<button type="button" data-a="emote" data-k="${k}" aria-label="${h(n)}"><span>${Village.FACES[k]}</span>${h(n)}</button>`).join('')}</div>` : ''}${S.me.pet ? `<button type="button" class="petb" data-a="go" data-v="pet" aria-label="내 펫 돌보기">${ph(() => CHX.petPic(S.me.pet.k))}${petNeeds() ? '<em></em>' : ''}</button>` : ''}<button type="button" data-a="emo" aria-expanded="${!!ui.emo}">표정</button>${ui.more ? [['인사', 'cheer'], ['춤', 'dance'], ['앉기', 'sit']].map(([n, p]) => `<button type="button" data-a="pose" data-p="${p}">${n}</button>`).join('') : ''}<button type="button" data-a="more" aria-expanded="${!!ui.more}">몸짓</button>${window.Guide && window.Village && ui.view === 'home' ? '<button type="button" class="help" data-a="chat" data-id="chief">안내</button>' : ''}<button type="button" class="big" data-a="run" aria-pressed="${!!ui.run}">달리기</button><button type="button" class="big" data-a="jump">점프</button></div>`;
const zoomer = () => `<div class="zoom"><button type="button" data-a="zoom" data-k="0.75" aria-label="가까이">+</button><button type="button" data-a="zoom" data-k="1.33" aria-label="멀리">−</button></div>`;
const WAIT = { '대기': '선생님 확인을 기다려요', '승인': '확인받았어요', '다시': '다시 한번 해 볼까요?', '': '' };
function taskRow(t, small) {
  const on = t.state === '대기' || t.state === '승인', ok = t.state === '승인';
  return `<button type="button" class="task ${small ? '' : on ? 'on' : t.state === '다시' ? 'again' : ''}" data-a="check" data-kind="${t.kind}" data-ref="${h(t.ref)}" ${ok ? 'disabled' : ''} aria-pressed="${on}"><svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="${on ? 17 : 15.5}" fill="${ok ? '#1F8357' : on ? '#FFC83D' : '#fff'}" ${on ? '' : 'stroke="#7E9C8B" stroke-width="3"'}/>${on ? `<path d="M10.5 18.500l5.5 5.5 10-11" fill="none" stroke="${ok ? '#fff' : '#4A3300'}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>` : ''}</svg><span class="grow"><b>${h(t.name)}</b><span class="sub">${WAIT[t.state] || (t.kind === 'job' ? '내 직업' : t.cycle + ' 미션')}</span></span>${small && on ? '' : `<span class="j">${t.kind === 'job' ? '주급' : '+' + won(t.pay)}</span>`}</button>`;
}
const tasks = () => panel('오늘 할 일', `<div class="body"><div class="stack">${S.tasks.map(t => taskRow(t)).join('') || '<p class="empty">오늘은 할 일이 없어요.</p>'}</div><p class="sub" style="margin-top:16px">다 한 일을 누르면 선생님께 알려요. ${S.me.job ? `주급 ${won(S.me.job.pay)} 코인은 한 주에 ${S.need}번 확인받으면 다 받아요.` : `직업이 없는 동안에는 한 주 ${won(S.me.basic)} 코인을 받아요.`}</p></div>`);
const store = () => panel('매점', `<div class="body">${S.orders.length ? `<h3 style="font-size:19px">기다리는 주문</h3>${S.orders.map(o => `<div class="line"><div class="grow"><b>${h(o.item)} ${o.qty}개</b><span class="sub">${won(o.cost)} 코인 · 매점 주인에게 말해요</span></div>${btn('취소', 'cancelOrder', { id: o.id }, 's')}</div>`).join('')}` : ''}<div class="goods">${S.items.map(i => `<div class="good"><span class="j">${h(i.name)}</span><span>${won(i.price)} 코인<br><span class="sub">${i.stock ? i.stock + '개 남음' : '다 팔렸어요'}</span></span><button type="button" class="btn g s" data-a="order" data-id="${h(i.id)}" ${i.stock < 1 || S.me.wallet < i.price ? 'disabled' : ''}>${i.stock < 1 ? '품절' : S.me.wallet < i.price ? '코인 부족' : '주문하기'}</button></div>`).join('') || '<p class="empty">아직 물건이 없어요.</p>'}</div><p class="sub" style="margin-top:14px">코인은 물건을 받을 때 나가요.</p></div>`);
/* 내 모습과 우리 집은 같은 틀로 꾸밈 */
const KIT = { dress: { act: 'dress', title: '내 모습 꾸미기', draft: 'draft', slot: 'slot', price: () => S.wear, slots: () => CHX.SLOTS, now: () => S.me.avatar }, house: { act: 'house', title: '우리 집 꾸미기', draft: 'room', slot: 'rslot', price: () => S.home, slots: () => Build.SLOTS, now: () => S.me.house } };
function need(k) { const w = k.price(), d = ui[k.draft], out = []; for (const s in w) { const p = w[s][d[s]]; if (p > 0 && !S.me.own.includes(s + d[s])) out.push([s, p]); } return out; }
function kit(k) {
  if (!ui[k.draft]) ui[k.draft] = { ...k.now() };
  if (!window.CHX || !window.Build) return panel(k.title, '<div class="body"><p>이 기기에서는 3D 화면을 보여 줄 수 없어요. 다른 기기로 들어와 보세요.</p></div>');
  const d = ui[k.draft], s = ui[k.slot], W = k.price(), L = k.slots(), n = need(k), cost = n.reduce((a, x) => a + x[1], 0), same = JSON.stringify(d) === JSON.stringify(k.now()), short = cost - S.me.wallet, col = s === 'c' ? CH.COLORS : L[s].color ? Build.PAL : null;
  const pic = i => k.act === 'house' ? Village.homePic({ ...d, [s]: i }, 1) : CHX.pic({ z: d.z, c: d.c, o: 'klp'.includes(s) ? 0 : d.o, [s]: i }, L[s].v);
  return panel(k.title, `<div class="tabs" role="group" aria-label="종류">${Object.entries(L).map(([q, x]) => `<button type="button" data-a="slot" data-k="${k.act}" data-v="${q}" aria-pressed="${q === s}">${x.n}</button>`).join('')}</div><div class="wear">${L[s].list.map((x, i) => i).sort((a, b) => W[s][a] - W[s][b] || a - b).map(i => { const p = W[s][i], own = !p || S.me.own.includes(s + i); return `<button type="button" data-a="pick" data-k="${k.act}" data-v="${i}" aria-pressed="${d[s] === i}">${col ? `<span class="sw" style="background:${col[i]}"></span>` : ph(() => pic(i))}<b>${h(L[s].list[i][0])}</b>${own ? p ? '내 것' : '무료' : won(p) + ' 코인'}</button>`; }).join('')}</div>`, '', `<span class="sub grow">${short > 0 ? `<b>${won(short)} 코인이 더 필요해요</b>` : cost ? h(n.map(([q]) => L[q].list[d[q]][0]).join(', ')) : same ? '사기 전에 마음껏 바꿔 봐요' : '모두 가지고 있어요'}</span><span class="acts">${same ? '' : btn('처음대로', 'revert', { k: k.act }, 'plain s')}<button type="button" class="btn g" data-a="buy" data-k="${k.act}" ${same || short > 0 ? 'disabled' : ''}>${cost ? won(cost) + ' 코인' : '이대로 하기'}</button></span>`);
}
const dress = () => kit(KIT.dress), house = () => kit(KIT.house).replace('<button type="button" class="x"', btn('집 안으로', 'inside', {}, 's') + '<button type="button" class="x"');
function town() {
  const t = S.role === 'teacher', sort = [...S.places].sort((a, b) => S.built.includes(a.id) - S.built.includes(b.id) || (b.id === S.target) - (a.id === S.target) || a.cost - b.cost);
  const row = p => { const done = S.built.includes(p.id), now = p.id === S.target, can = S.fund >= p.cost; return `<div class="spot ${done ? 'done' : now ? 'now' : ''}" data-spot="${p.id}"><button type="button" class="go" data-a="spot" data-id="${p.id}">${ph(() => Village.placePic(p.id))}<span class="grow"><b>${h(p.name)}</b><span class="sub">${done ? '다 지었어요' : now ? `다음 목표 · ${won(Math.min(S.fund, p.cost))} / ${won(p.cost)}` : won(p.cost) + ' 코인'}</span></span></button>${!t ? now || done || p.id === ui.spot ? btn('가기', 'warp', { place: p.id }, p.id === ui.spot ? 'g s' : 's') : '' : done ? btn('취소', 'unbuildAsk', { id: p.id }, 'plain s') : can ? btn('짓기', 'buildAsk', { id: p.id }, 'g s') : now ? '' : btn('목표로', 'target', { id: p.id }, 's')}</div>`; };
  const me = !t && S.me.no, pals = t ? [] : S.town_.filter(x => x.here && x.no !== me), one = !t && typeof ui.spot === 'number' && S.town_.find(x => x.no === ui.spot);
  const go = t ? '' : `<label style="margin-bottom:12px">친구 집 찾기<select data-a="find"><option value="">누구네 집에 갈까요?</option>${pals.map(x => `<option value="${x.no}" ${x.no === ui.spot ? 'selected' : ''}>${h(x.name || cd(x.no))}${x.on ? ' (접속 중)' : ''}</option>`).join('')}</select></label>${one ? `<div class="spot now">${face(one.avatar)}<span class="grow"><b>${one.no === me ? '우리 집' : one.here ? h(one.name || cd(one.no)) + '네 집' : cd(one.no) + ' 친구의 자리'}</b></span>${btn('가기', 'warp', { no: one.no }, 'g s')}</div>` : ''}`;
  return panel(t ? '마을 짓기' : '우리 마을', `<div class="body">${go}<div class="head" style="margin-bottom:12px"><div><span class="sub">건설 기금</span><div class="j" style="font-size:34px">${won(S.fund)} <span style="font-size:19px">코인</span></div></div>${t ? '' : btn('기부하기', 'donateOpen', {}, 'g')}</div><p class="sub" style="margin-bottom:14px">매점, 꾸미기, 기부로 학급금고에 들어온 코인만큼 기금이 쌓여요. ${t ? '지어도 학급금고의 코인은 줄지 않아요.' : '기금이 모이면 선생님이 마을에 지어 줘요.'}</p>${sort.map(row).join('')}</div>`);
}
/* ── 펫 키우기 ── */
const petKind = k => CHX.SLOTS.p.list[k][0], STAGE = ['성장 1단계', '성장 2단계', '성장 3단계'], CRY = ['', '삐약', '엉금', '야옹', '붕붕', '후우', '삐빅', '크앙'];
/* 기분: [표정, 이름, 하는 말] */
const FEEL = {
  cen: ['🏥', '돌봄 센터에 있어요', ['여기서 잘 쉬고 있어요. 데리러 와 줘요!']], sick: ['🤒', '아파요', ['으슬으슬… 몸이 안 좋아요.', '오랫동안 기다리다가 힘이 빠졌어요.']], warn: ['😿', '많이 지쳤어요', ['오늘은 꼭 돌봐 줘요. 내일은 아플 것 같아요.']],
  hungry: ['🍚', '배고파요', ['꼬르륵… 배고파요!', '맛있는 냄새가 나는 것 같아요.', '밥 주세요, 밥!']], dirty: ['🛁', '씻고 싶어요', ['몸이 간질간질해요.', '흙장난을 너무 많이 했나 봐요.']], bored: ['🥱', '심심해요', ['나랑 놀아 줘요!', '공놀이 하고 싶어요.', '밖이 궁금해요!']],
  joy: ['🥰', '아주 행복해요', ['오늘은 최고의 날이에요!', '세상에서 제일 좋아요!']], happy: ['😊', '기분이 좋아요', ['같이 있어서 좋아요!', '오늘도 고마워요.', '배도 부르고 신나요!']], ok: ['🙂', '편안해요', ['오늘은 뭐 하고 놀까요?', '여기 있을게요!', '날씨가 좋네요.']], rest: ['😴', '쉬는 중이에요', ['지금은 시간이 멈춰서 편히 쉬어요.']]
};
function petMood(v) { return v.cen ? 'cen' : v.sick ? 'sick' : v.warn ? 'warn' : v.food > 1 ? 'hungry' : v.wash > 2 ? 'dirty' : v.play > 1 ? 'bored' : v.joy ? 'joy' : S.petInfo.paused ? 'rest' : v.food < 1 && v.play < 1 ? 'happy' : 'ok'; }
const petNeeds = () => S.me.pet && ['sick', 'warn', 'hungry', 'dirty', 'bored'].includes(petMood(S.me.pet));
const petLine = v => { const l = FEEL[petMood(v)][2]; if (ui.petl === undefined || ui.petm !== petMood(v)) { ui.petl = Math.floor(Math.random() * 9); ui.petm = petMood(v); } return `${CRY[v.k]}! ${l[ui.petl % l.length]}`; };
const intro = (p, n) => `안녕! 나는 ${h(n || petKind(p.k))}(이)야. ${S.petInfo.is[p.a]} ${petKind(p.k)}이고, ${S.petInfo.like[p.b]}을(를) 좋아해!`.replace(/(.)\((이)\)야/, (m, c) => c + (bat(c) ? '이야' : '야')).replace(/(.)이고,/, (m, c) => c + (bat(c) ? '이고,' : '고,')).replace(/(.)을\(를\)/, (m, c) => c + (bat(c) ? '을' : '를'));
const bat = c => { const n = c.charCodeAt(0) - 0xac00; return n >= 0 && n < 11172 && n % 28 > 0; };
const petBtn = f => f.pet && f.pet.on && !f.pet.cen ? btn('펫 만나기', 'petMeet', { no: f.no }) : '';
const petFriends = () => { const L = S.town_.filter(x => x.no !== S.me.no && x.pet && x.pet.on); return `<h3 class="gh">친구들의 펫</h3>${L.length ? `<div class="wear gifts">${L.map(x => `<button type="button" data-a="petMeet" data-no="${x.no}">${ph(() => CHX.petPic(x.pet.k))}<b>${h(x.pet.name || petKind(x.pet.k))}</b>${h(x.name || cd(x.no))}네</button>`).join('')}</div>` : '<p class="sub">아직 소개한 친구가 없어요.</p>'}`; };
const petShop = title => `<h3 class="gh">${title}</h3><div class="wear gifts">${CHX.SLOTS.p.list.map((x, i) => i).slice(1).sort((a, b) => S.wear.p[a] - S.wear.p[b]).map(i => { const own = S.me.own.includes('p' + i), now = S.me.avatar.p === i; return `<button type="button" data-a="petGet" data-n="${i}" aria-pressed="${now}" ${now || !own && S.me.wallet < S.wear.p[i] ? 'disabled' : ''}>${ph(() => CHX.petPic(i))}<b>${petKind(i)}</b>${now ? '함께 다녀요' : own ? '데리고 나가기' : won(S.wear.p[i]) + ' 코인'}</button>`; }).join('')}</div>`;
function petHome() {
  const v = S.me.pet, C = S.petInfo.cost;
  if (!v) return panel('펫 키우기', `<div class="body"><p>펫은 키우고 싶은 사람만 키워요. 먹이 주기, 놀아 주기, 씻겨 주기는 <b>무료</b>예요. 자동 먹이는 한 주에 ${C.weekly} 코인, 오래 돌보지 않아서 아프면 병원비 ${C.heal} 코인이 들어요.</p>${petShop('어떤 펫과 함께할까요?')}${petFriends()}</div>`);
  const mood = petMood(v), F = FEEL[mood], nx = C.grow[v.stage], can = !v.cen && !v.sick, bar = (n, d, max, word) => { const l = Math.max(0, max - d); return `<div class="need"><span>${n}</span><div class="pips" role="img" aria-label="${n} ${l}칸, 모두 ${max}칸">${Array.from({ length: max }, (x, i) => `<i class="${i < l ? l === 1 ? 'low' : 'on' : ''}"></i>`).join('')}</div><small>${word}</small></div>`; };
  const act = (t, k, done, word) => `<button type="button" class="btn ${done ? '' : 'g'}" data-a="petCare" data-k="${k}" ${done || !can ? 'disabled' : ''}>${done ? word : t}</button>`;
  return panel(v.name || v.wait ? h(v.name || v.wait) : `내 ${petKind(v.k)}`, `<div class="body"><div class="petbox ${mood} s${v.stage}"><div class="say"><span>${F[0]}</span><p>${petLine(v)}</p></div>${ph(() => CHX.petPic(v.k))}<b>${F[1]}</b></div>
    <p class="sub" style="text-align:center">${petKind(v.k)} · ${STAGE[v.stage]} · 돌본 날 ${v.days}일<br>${nx ? `${nx - v.days}일 더 돌보면 쑥 자라요` : '다 자랐어요!'}${v.wait ? '<br>이름은 선생님이 확인하면 친구들에게 보여요' : ''}</p>
    ${v.cen ? `<div class="acts mid">${v.ready ? btn('데려오기', 'petCenter', {}, 'g') : '<p>치료하는 중이에요. 다음 평일에 데리러 오세요.</p>'}</div>` : v.sick ? `<div class="acts mid">${btn(`병원에 가기 · ${C.heal} 코인`, 'petCare', { k: 'heal' }, 'g')}${btn('돌봄 센터에 맡기기 · 무료', 'petCenter', { go: 1 })}</div>` : `<div class="needs">${bar('배부름', v.food, 3, v.food < 1 ? '배불러요' : v.food < 2 ? '괜찮아요' : '배고파요')}${bar('재미', v.play, 3, v.play < 1 ? '신나요' : v.play < 2 ? '괜찮아요' : '심심해요')}${bar('깨끗함', v.wash, 4, v.wash < 1 ? '반짝반짝' : v.wash < 3 ? '괜찮아요' : '씻고 싶어요')}</div>
    <div class="acts mid">${act('먹이 주기', 'f', v.fed, '먹였어요')}${act('놀아 주기', 'p', v.play < 1, '놀았어요')}${act('씻겨 주기', 'w', v.wash < 1, '씻겼어요')}</div>
    <h3 class="gh">특별한 간식</h3><div class="acts mid">${C.treat.map((t, i) => `<button type="button" class="btn s" data-a="petCare" data-k="t${i}" ${v.joy || S.me.wallet < t[1] ? 'disabled' : ''}>${t[0]} · ${t[1]} 코인</button>`).join('')}</div><p class="sub">${v.joy ? '오늘은 이미 아주 행복해요!' : '안 사 줘도 괜찮아요. 돌보기만 해도 잘 자라요.'}</p>`}
    ${v.pat.length ? `<p class="pats">${[...new Set(v.pat)].slice(0, 4).map(h).join(', ')} 친구가 쓰다듬어 줬어요!</p>` : ''}
    <div class="acts mid">${btn(v.name || v.wait ? '이름 바꾸기' : '이름 지어 주기', 'petName', {}, 's')}${btn(v.on ? '소개 바꾸기' : '친구들에게 소개하기', 'petIntro', {}, 's')}${v.cen || v.sick ? '' : btn(v.auto ? '자동 먹이 끄기' : `자동 먹이 켜기 · 한 주 ${C.weekly} 코인`, 'petAuto', v.auto ? {} : { on: 1 }, 's') + btn('돌봄 센터에 맡기기', 'petCenter', { go: 1 }, 's')}</div>
    ${petFriends()}${petShop('다른 펫')}</div>`);
}
/* 가끔 펫이 스스로 기분을 말풍선으로 보임 */
setInterval(() => { if (document.hidden || !S || !S.me || !S.me.pet || S.me.pet.cen || !window.Village || !['home', 'room'].includes(ui.view) || ui.talk) return; Village.feel(FEEL[petMood(S.me.pet)][0]); }, 11000);

/* 생일 축하와 선물 가게 */
const newGifts = () => S.me.gifts.filter(g => !g.open).length;
function bdayBar() { if (ui.view !== 'home' || ui.talk) return ''; const n = newGifts(), w = S.town_.filter(x => x.bday && x.no !== S.me.no); if (!n && !w.length) return ''; return `<button type="button" class="bday" data-a="go" data-v="gift">${n ? `선물이 ${n}개 도착했어요! 열어 볼까요?` : `오늘은 ${w.map(x => h(x.name || cd(x.no))).join(', ')} 생일을 축하하는 날이에요!`}</button>`; }
/* 물건 번호(예: h10, Y3, Q14)로 이름과 그림 찾기 */
function goods(id, f) { const k = id[0], n = Number(id.slice(1)); if (k === 'Q') return [Room.ITEMS[n][0], () => Room.pic(n)]; if (S.wear[k]) return [CHX.SLOTS[k].list[n][0], () => CHX.pic({ z: f.avatar.z, c: f.avatar.c, [k]: n }, CHX.SLOTS[k].v)]; if (S.home[k]) return [`${Build.SLOTS[k].list[n][0]}${k === 'Y' ? ' (왼쪽 마당)' : k === 'G' ? ' (오른쪽 마당)' : ''}`, () => Village.homePic({ ...f.house, [k]: n }, 1)]; return ['', () => '']; }
function giftShop() {
  const w = S.town_.filter(x => x.bday && x.no !== S.me.no), f = w.find(x => x.no === ui.gto) || w[0], L = ui.glist && f && ui.glist.no === f.no ? ui.glist : null, me = S.me.gifts;
  if (f && !L && !ui.gload) setTimeout(() => giftLoad(f.no), 0);
  const box = me.length ? `<h3 class="gh">내 선물 상자</h3><div class="wear gifts">${me.map(g => g.open ? `<div class="got">${ph(goods(g.item, S.me)[1])}<b>${h(g.name)}</b><span class="sub">${h(g.from)}<br>${h(g.card)}</span></div>` : `<button type="button" data-a="openGift" data-id="${g.id}">${ph(() => Room.pic(42))}<b>새 선물</b>눌러서 열기</button>`).join('')}</div>` : '';
  const shop = !f ? `<p class="empty">${me.length ? '' : '지금은 생일을 축하하는 친구가 없어요.<br>생일인 친구가 생기면 여기에서 선물을 고를 수 있어요.'}</p>` : `${w.length > 1 ? `<label>누구에게 선물할까요?<select data-a="gto">${w.map(x => `<option value="${x.no}" ${x.no === f.no ? 'selected' : ''}>${h(x.name || cd(x.no))}</option>`).join('')}</select></label>` : ''}<div class="gto">${face(f.avatar)}<p><b>${h(f.name || cd(f.no))}</b>의 생일이에요. ${won(S.giftMax)} 코인까지 한 번 선물할 수 있어요.</p></div>${!L ? '<p class="empty">선물을 꺼내 오는 중이에요…</p>' : L.sent ? '<p class="empty">선물을 보냈어요! 친구가 열어 보면 기뻐할 거예요.</p>' : `<div class="wear gifts">${L.ids.map(id => { const [n, p] = goods(id, f), c = cost(id); return `<button type="button" data-a="gift" data-id="${id}" ${S.me.wallet < c ? 'disabled' : ''}>${ph(p)}<b>${h(n)}</b>${S.giftOnly.includes(id) ? '선물로만 · ' : ''}${won(c)} 코인</button>`; }).join('')}</div>`}`;
  return panel('선물 가게', `<div class="body">${newGifts() ? box + shop : shop + box}</div>`);
}
const cost = id => (S.wear[id[0]] || S.home[id[0]] || S.inside[id[0]])[Number(id.slice(1))];
function giftLoad(no) { ui.gload = 1; raw('giftList', { no }).then(r => { ui.gload = 0; ui.glist = r && r.ok ? { ...r.extra } : { no, ids: [], sent: false }; if (ui.view === 'gift') render(); }); }
/* 내 현황: 내 상황을 한눈에 */
function board() {
  const m = S.me, q = S.mine, T = S.tasks, done = T.filter(t => t.state === '승인').length, wait = T.filter(t => t.state === '대기').length, kinds = Object.entries(q.kinds).sort((a, b) => b[1] - a[1]), top = kinds.length ? kinds[0][1] : 1;
  const all = [[S.wear, ''], [S.home, ''], [S.inside, '']].reduce((a, [w]) => a + Object.values(w).flat().filter(p => p > 0).length, 0), goalP = S.target && !S.built.includes(S.target) && place(S.target);
  const say = !window.Guide ? '' : Guide.say(S, 'chief', 0), dots = Array.from({ length: S.need }, (x, i) => `<i class="${i < q.ok ? 'on' : ''}"></i>`).join('');
  const box = (t, body, cls = '') => `<section class="tile ${cls}"><h3>${t}</h3>${body}</section>`;
  return panel('내 현황', `<div class="body tiles">
    ${box('내 지갑', `<div class="j big">${won(m.wallet)}<small>코인</small></div><p class="sub">이번 주에 <b>${won(q.week.in)}</b> 들어오고 <b>${won(q.week.out)}</b> 나갔어요.</p>`, 'gold')}
    ${box('내 직업', m.job ? `<div class="j">${h(m.job.name)}</div><div class="dots" role="img" aria-label="이번 주 확인 ${q.ok}번, 목표 ${S.need}번">${dots}</div><p class="sub">${q.ok >= S.need ? '확인을 다 받았어요!' : `${S.need - q.ok}번 더 확인받으면 주급을 다 받아요.`} 지금까지 받을 주급은 <b>${won(q.pay)} 코인</b>이에요.</p>` : `<div class="j">아직 없어요</div><p class="sub">직업이 없는 동안에는 한 주에 ${won(m.basic)} 코인을 받아요.</p>`)}
    ${box('할 일', `<div class="j">${done} / ${T.length}<small>끝냈어요</small></div><p class="sub">${wait ? `${wait}개는 선생님 확인을 기다려요.` : T.length - done ? `${T.length - done}개가 남았어요.` : '모두 끝냈어요!'}</p>${btn('할 일 보기', 'go', { v: 'tasks' }, 's')}`)}
    ${say ? box('지금 하면 좋은 일', `<p>${h(say.text)}</p>${say.act ? btn(say.act[0], say.act[1], say.act[2] || {}, 'g s') : ''}`, 'blue') : ''}
    ${box('이번 달에 쓴 곳', kinds.length ? `<div class="uses">${kinds.map(([k, n]) => `<div><span>${h(k)}</span><i><u style="width:${Math.max(6, n / top * 100)}%"></u></i><b>${won(n)}</b></div>`).join('')}</div><p class="sub">이번 달에 모두 ${won(q.month.out)} 코인을 썼어요. 들어온 돈은 ${won(q.month.in)} 코인이에요.</p>` : '<p class="sub">이번 달에는 아직 쓴 코인이 없어요.</p>', 'wide')}
    ${box('최근 용돈', `${S.tx.slice(0, 4).map(t => txRow(t)).join('') || '<p class="sub">아직 코인이 오간 적이 없어요.</p>'}${btn('용돈 기입장 보기', 'go', { v: 'book' }, 's')}`, 'wide')}
    ${m.pet ? box('내 펫', `<div class="j">${h(m.pet.name || m.pet.wait || petKind(m.pet.k))}</div><p class="sub">${FEEL[petMood(m.pet)][0]} ${FEEL[petMood(m.pet)][1]}</p>${btn('돌보기', 'go', { v: 'pet' }, petNeeds() ? 'g s' : 's')}`) : box('펫', `<p class="sub">키우고 싶은 사람만 키워요.</p>${btn('펫 보러 가기', 'go', { v: 'pet' }, 's')}`)}
    ${box('모은 꾸미기', `<div class="j">${m.own.length} / ${all}<small>개</small></div><p class="sub">받은 응원 ${m.cheers.length}개</p>`)}
    ${box('우리 마을', goalP ? `<div class="j">${h(goalP.name)}</div><div class="bar"><i style="width:${Math.min(100, S.fund / goalP.cost * 100)}%"></i></div><p class="sub">${S.fund >= goalP.cost ? '기금이 다 모였어요!' : `${won(goalP.cost - S.fund)} 코인이 더 모이면 지어요.`}</p>` : `<p class="sub">지은 시설 ${S.built.length}곳</p>`)}
    ${newGifts() ? box('선물 상자', `<div class="j">${newGifts()}<small>개 도착</small></div>${btn('열어 보기', 'go', { v: 'gift' }, 'g s')}`) : ''}${S.orders.length ? box('기다리는 주문', S.orders.map(o => `<p>${h(o.item)} ${o.qty}개 · ${won(o.cost)} 코인</p>`).join('')) : ''}
  </div>`).replace('class="panel"', 'class="panel wide"');
}
/* 용돈 기입장: 지금 지갑에서 거꾸로 계산해 줄마다 남은 돈을 적음 */
function book() {
  let left = S.me.wallet; const rows = S.tx.map(t => { const r = { ...t, left }; left -= t.amt; return r; }).reverse(), d = x => x.slice(5, 10).replace('-', '.');
  const line = (a, b, c, e, f, cls = '') => `<tr class="${cls}"><td>${a}</td><td class="what">${b}</td><td class="n plus">${c}</td><td class="n">${e}</td><td class="n"><b>${f}</b></td></tr>`;
  return panel('용돈 기입장', `<div class="body" id="book"><table class="ledger"><thead><tr><th>날짜</th><th>내용</th><th class="n">들어온 돈</th><th class="n">나간 돈</th><th class="n">남은 돈</th></tr></thead><tbody>${S.tx.length ? line('', left ? '앞에서 넘어온 돈' : '처음 시작', '', '', won(left), 'first') : ''}${rows.map(t => line(d(t.at), `<b>${h(t.type)}</b> ${h(t.memo)}`, t.amt > 0 ? won(t.amt) : '', t.amt < 0 ? won(-t.amt) : '', won(t.left))).join('')}</tbody></table>${S.tx.length ? '' : '<p class="empty">아직 코인이 오간 적이 없어요.</p>'}</div>`, '', `${btn('인쇄하기', 'bookPrint', {}, 's')}<span class="grow" style="text-align:right">지금 내 지갑</span><b class="j" style="font-size:25px">${won(S.me.wallet)} 코인</b>`);
}
function till(t) {
  const s = S.shop, A = `<h3 style="font-size:21px">기다리는 손님 ${s.waiting.length}명</h3><div>${s.waiting.map(o => `<div class="line" style="flex-wrap:wrap">${face(o.avatar)}<div class="grow" style="min-width:150px"><b>${who(o.no, o.name)}</b><span>${h(o.item)} ${o.qty}개 · ${won(o.cost)} 코인</span></div>${!t && o.no === S.me.no ? '<span class="sub">내 주문은 다른 사람이 처리해요</span>' : btn('돌려보내기', 'sell', { id: o.id }, 's') + btn('물건 줬어요', 'sell', { id: o.id, ok: 1 }, 's g')}</div>`).join('') || '<p class="empty">기다리는 손님이 없어요.</p>'}</div>${t ? '' : '<p class="sub" style="margin:4px 0 22px">손님의 지갑에 얼마가 있는지는 보이지 않아요.</p>'}`;
  const L = `<div class="head"><h3 style="font-size:21px">판매 장부</h3><span class="sub">오늘 <b>${won(s.today)} 코인</b></span></div><div>${s.ledger.map(o => `<div class="line"><div class="grow"><b>${who(o.no, o.name)}</b><span class="sub">${h(o.item)} ${o.qty}개 · ${h(o.at.slice(5))}</span></div><span class="j">${won(o.cost)}</span></div>`).join('') || '<p class="empty">아직 판 물건이 없어요.</p>'}</div>`;
  return t ? `<div class="row"><section class="card" style="flex:1.3 1 460px">${A}</section><section class="card" style="flex:1 1 340px">${L}</section></div>` : A + L;
}

/* ── 선생님 ── */
const setup = () => `<div class="logo l">우리 반 마을</div><div class="gate"><h2 style="margin-bottom:6px">선생님, 마을을 열어 볼까요?</h2><p class="sub" style="margin-bottom:16px">직업 5개, 미션 2개, 매점 물건 4개가 예시로 들어가요. 나중에 모두 바꿀 수 있어요.</p><form data-f="setup"><label>마을 이름<input name="town" value="무지개 마을" maxlength="12" required></label><label>학생 수<input name="count" type="number" min="1" max="30" value="24" required></label><label>학급금고에 넣을 시작 코인<input name="start" type="number" min="0" value="5000" required></label><button class="btn g">마을 열기</button></form><p class="sub" style="margin-top:12px">${btn('설치 안내 다시 보기', 'guide', {}, 'plain s')}</p></div>`;
const T_MENU = [['today', '오늘'], ['town', '마을'], ['kids', '학생'], ['jobs', '직업·미션'], ['shopT', '매점'], ['log', '거래 기록'], ['paper', '인쇄'], ['set', '설정']];
function teacher() {
  if (!T_MENU.some(m => m[0] === ui.view)) ui.view = 'today';
  if (ui.view === 'town') return `<div class="hud"><button type="button" class="chip" data-a="go" data-v="today" style="padding-left:20px"><span><b>${h(S.town)}</b><small>담임 화면으로 돌아가기</small></span></button>${goal()}</div>` + town().replace('data-v="home"', 'data-v="today"') + zoomer();
  return `<aside class="side noprint"><h1>${h(S.town)}</h1><p>담임 화면 · 학생 ${S.students.length}명</p>${T_MENU.map(([v, n]) => `<button type="button" data-a="go" data-v="${v}" ${ui.view === v ? 'aria-current="page"' : ''}>${n}${v === 'today' && (S.checks.length || S.students.some(s => s.wait || s.petWait)) ? `<em>${S.checks.length + S.students.filter(s => s.wait).length + S.students.filter(s => s.petWait).length}</em>` : ''}</button>`).join('')}</aside><div class="main">` + (S.notice ? `<div class="note"><b>${h(S.notice)}</b>${btn('확인했어요', 'dismiss', {}, 's')}</div>` : '') + (S.daysLeft <= 28 ? `<div class="note"><b>${S.daysLeft}일 뒤 3월 1일에 학생 기록이 모두 지워져요. 결산 파일을 먼저 받아 두세요.</b>${btn('결산 파일 받기', 'report', {}, 's')}</div>` : '') + (!S.students.length ? `<section class="card" style="max-width:520px;margin:0 auto 20px"><h2 style="margin-bottom:12px">새 학년 학생 자리 만들기</h2><form data-f="seats"><label>학생 수<input name="count" type="number" min="1" max="30" value="24" required></label><button class="btn g">자리 만들기</button></form></section>` : '') + { today, kids, jobs, shopT, log, paper, set }[ui.view]() + '</div>';
}
function today() {
  const all = Math.max(1, S.treasury + S.wallets);
  return `<section class="money" aria-label="학급 화폐 상황"><div class="row"><div style="flex:1 1 220px">학급금고<div class="j huge">${won(S.treasury)} <span style="font-size:23px">코인</span></div></div><div>학생 지갑<div class="j">${won(S.wallets)}</div></div><div>마을 전체 코인<div class="j">${won(S.treasury + S.wallets)}</div></div></div><div class="mix" aria-hidden="true"><i style="flex:${S.treasury / all};background:#FFC93C"></i><i style="flex:${S.wallets / all};background:#8ED0FF"></i></div><div class="key"><span style="--k:#FFC93C">학급금고</span><span style="--k:#8ED0FF">학생 지갑</span><span style="--k:transparent;margin-left:auto">이번 주 금고에 들어온 돈 ${won(S.week.in)}, 나간 돈 ${won(S.week.out)}</span></div></section>
  <div class="row"><section class="card" style="flex:1.25 1 460px"><div class="head"><h2>확인할 일 ${S.checks.length}건</h2>${S.checks.length ? btn('모두 승인', 'approveAll', {}, 'g s') : ''}</div>${S.checks.map(c => `<div class="line" style="flex-wrap:wrap"><div class="grow" style="min-width:170px"><b>${who(c.no, c.name)}</b><span class="sub">${h(c.what)}${c.day !== S.today ? ' · ' + c.day.slice(5) : ''}</span></div><span class="j">${c.kind === 'job' ? '직업' : '+' + won(c.pay)}</span>${btn('다시', 'reject', { id: c.id }, 's')}${btn('승인', 'approve', { id: c.id }, 's g')}</div>`).join('') || '<p class="empty">지금은 확인할 일이 없어요.</p>'}</section>
  <div class="col" style="flex:1 1 340px">${(w => w.length ? `<section class="card"><div class="head"><h2>별명 확인 ${w.length}건</h2>${btn('모두 확인', 'namesOk', {}, 'g s')}</div><p class="sub">진짜 이름이나 놀리는 말이 아닌지 봐 주세요. 확인하기 전에는 친구들에게 이름표로 보여요.</p>${w.map(s => `<div class="line"><b class="grow">${cd(s.no)} ${h(s.wait)}</b>${btn('다시 정하기', 'nameNo', { no: s.no }, 's')}${btn('확인', 'nameOk', { no: s.no }, 's g')}</div>`).join('')}</section>` : '')([...S.students].filter(s => s.wait).sort(byTag))}${(w => w.length ? `<section class="card"><h2>펫 이름 확인 ${w.length}건</h2>${w.map(s => `<div class="line"><b class="grow">${cd(s.no)} ${h(s.petWait)}</b>${btn('다시 정하기', 'petNameNo', { no: s.no }, 's')}${btn('확인', 'petNameOk', { no: s.no }, 's g')}</div>`).join('')}</section>` : '')(S.students.filter(s => s.petWait))}${(w => w.length ? `<section class="card"><h2>생일 축하 중</h2>${w.map(s => `<div class="line"><div class="grow"><b>${who(s.no, s.name)}</b><span class="sub">${s.bday.slice(5).replace('-', '.')}까지 · 친구 선물 ${s.gifts}개</span></div>${btn('마치기', 'bdayEnd', { no: s.no }, 's')}</div>`).join('')}<p class="sub">선물이 적은 아이가 있으면 응원 스티커나 카드를 함께 권해 주세요.</p></section>` : '')(S.students.filter(s => s.bday))}<section class="card"><h2>이번 주 주급</h2><p style="margin:8px 0 14px">${S.paid ? '이번 주 주급을 이미 줬어요.' : `지금 주면 모두 <b>${won(S.payNow)} 코인</b>이 나가요. 직업이 있는 학생은 승인받은 횟수만큼 받아요.`}${S.auto ? '<br><span class="sub">금요일 오후 3시쯤 자동으로 나가요.</span>' : ''}${S.treasury < S.payFull && !S.paid ? '<br><b>학급금고가 모자랄 수 있어요.</b>' : ''}</p>${S.paid ? '' : btn('지금 주기', 'payday')}</section>
  <section class="card"><h2>매점 주문 ${S.shop.waiting.length}건</h2><p style="margin:8px 0 14px">${S.shop.waiting.length ? '매점 주인이 처리하지만, 선생님도 할 수 있어요.' : '기다리는 주문이 없어요.'}</p>${btn('매점 보기', 'go', { v: 'shopT' })}</section></div></div>`;
}
function kids() {
  const jobs = Object.fromEntries(S.jobs.map(j => [j.id, j.name])), n = ui.sel.size;
  return `<section class="card"><div class="head"><h2>학생</h2><div class="acts">${btn(n ? `고른 ${n}명에게 코인 주기` : '모두 고르기', n ? 'grantOpen' : 'selAll', {}, 's' + (n ? ' g' : ''))}${n ? btn('생일 축하 열기', 'bdayOpen', {}, 's') + btn('고르기 풀기', 'selNone', {}, 's') : ''}${btn(n ? `고른 ${n}명 용돈 기입장 인쇄` : '용돈 기입장 인쇄', 'booksPrint', {}, 's')}${btn(n ? '고른 학생 PIN 새로 만들기' : '전체 PIN 새로 만들기', 'pinsAsk', {}, 's')}${btn('학생 늘리기', 'seatsOpen', {}, 's')}</div></div><div class="scroll"><table><thead><tr><th style="width:44px"><span style="position:absolute;clip-path:inset(50%)">고르기</span></th><th style="width:70px"></th><th>이름표와 별명</th><th>직업</th><th class="n">지갑</th><th>구글 계정</th><th></th></tr></thead><tbody>${[...S.students].sort(byTag).map(s => `<tr><td><input type="checkbox" data-a="sel" data-no="${s.no}" aria-label="${cd(s.no)} 고르기" ${ui.sel.has(s.no) ? 'checked' : ''}></td><td>${face(s.avatar)}</td><td><b>${who(s.no, s.name)}</b>${s.wait ? `<span class="sub">새 별명: ${h(s.wait)}</span>` : ''}</td><td>${h(jobs[s.job] || '없음')}</td><td class="n">${won(s.wallet)}</td><td>${s.locked ? 'PIN 잠김' : s.linked ? '연결됨' : '아직'}</td><td class="n">${btn('고치기', 'kidOpen', { no: s.no }, 's')}</td></tr>`).join('')}</tbody></table></div></section>`;
}
const editRow = (title, sub, right, act, id) => `<div class="line"><div class="grow"><b>${h(title)}</b><span class="sub">${sub}</span></div><span class="j">${right}</span>${btn('고치기', act, { id }, 's')}</div>`;
const jobs = () => `<div class="row"><section class="card" style="flex:1.2 1 460px"><div class="head"><h2>직업</h2>${btn('직업 만들기', 'jobOpen', {}, 's g')}</div>${S.jobs.map(j => editRow(j.name, `${h(j.desc)} · ${j.used}/${j.seats}명${j.perm === 'shop' ? ' · 매점 계산대 사용' : ''}`, `주급 ${won(j.pay)}`, 'jobOpen', j.id)).join('')}<p class="sub" style="margin-top:12px">누가 맡을지는 학생 화면의 고치기에서 정해요. 직업이 없으면 한 주 ${won(S.settings.basic)} 코인을 받아요.</p></section><section class="card" style="flex:1 1 380px"><div class="head"><h2>미션</h2>${btn('미션 만들기', 'missionOpen', {}, 's g')}</div>${S.missions.map(m => editRow(m.name, `${m.cycle}마다`.replace('한 번마다', '한 번만').replace('매일마다', '매일').replace('매주마다', '매주'), '+' + won(m.pay), 'missionOpen', m.id)).join('') || '<p class="empty">미션이 없어요.</p>'}</section></div>`;
const shopT = () => `<section class="card" style="margin-bottom:20px"><div class="head"><h2>매점 물건</h2>${btn('물건 만들기', 'itemOpen', {}, 's g')}</div>${S.items.map(i => editRow(i.name, `${i.stock}개 남음`, won(i.price) + ' 코인', 'itemOpen', i.id)).join('') || '<p class="empty">물건이 없어요.</p>'}</section>` + till(true);
const log = () => `<section class="card"><div class="head"><h2>거래 기록</h2><span class="sub">최근 200건 · 잘못된 거래는 되돌리면 반대 기록이 남아요</span></div><div class="scroll"><table><thead><tr><th>시각</th><th>학생</th><th>종류</th><th>내용</th><th class="n">학생 코인</th><th>처리</th><th></th></tr></thead><tbody>${S.tx.map(t => `<tr><td>${h(t.at.slice(5))}</td><td>${t.no ? who(t.no, t.name) : '학급금고'}</td><td>${h(t.type)}</td><td>${h(t.memo)}</td><td class="n ${t.undone ? 'off' : ''}">${t.no ? (t.amt > 0 ? '+' : '') + won(t.amt) : '금고 +' + won(t.vault)}</td><td>${h(t.by)}</td><td class="n">${t.undone ? '되돌림' : t.no && t.type !== '되돌림' && t.type !== '정리' ? btn('되돌리기', 'undoAsk', { id: t.id }, 's') : ''}</td></tr>`).join('')}</tbody></table></div></section>`;
const set = () => `<div class="row"><section class="card" style="flex:1 1 400px"><h2 style="margin-bottom:14px">마을 규칙</h2><form data-f="settings"><label>마을 이름<input name="town" maxlength="12" required value="${h(S.town)}"></label><label>직업이 없는 학생의 한 주 기본 소득<input name="basic" type="number" min="0" required value="${S.settings.basic}"></label><label>주급을 다 받는 데 필요한 확인 횟수<input name="need" type="number" min="1" max="5" required value="${S.settings.need}"></label><label>마을 건설비<select name="scale">${[['0.5', '반값으로 (빨리 지어요)'], ['1', '보통'], ['2', '두 배로 (천천히 지어요)']].map(([v, n]) => `<option value="${v}" ${v === S.settings.scale ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>친구끼리 이모티콘 보내기<select name="emote"><option value="O" ${S.emoteOn ? 'selected' : ''}>켜기</option><option value="X" ${S.emoteOn ? '' : 'selected'}>끄기 (수업에 방해될 때)</option></select></label><label>생일 선물 한도 (코인)<input name="gift" type="number" min="10" max="100" required value="${S.settings.gift}"></label><label>우리 반이 주는 생일 축하금<input name="cash" type="number" min="0" max="1000" required value="${S.settings.cash}"></label><button class="btn g">저장하기</button></form></section>
  <div class="col" style="flex:1 1 400px"><section class="card"><h2>학급금고 채우기</h2><p style="margin:8px 0 14px">코인을 새로 만들어 금고에 넣어요. 너무 자주 하면 코인의 가치가 떨어져요.</p>${btn('코인 만들기', 'issueOpen')}</section><section class="card"><h2>자동 실행</h2><p style="margin:8px 0 14px">${S.auto ? '켜져 있어요. 금요일 오후 3시쯤 주급을 주고, 3월 1일 새벽에 학생 기록을 비워요.' : '꺼져 있어요. 켜야 주급과 3월 1일 리셋이 저절로 돼요.'}</p>${btn(S.auto ? '다시 맞추기' : '자동 실행 켜기', 'auto', {}, S.auto ? '' : 'g')}</section><section class="card"><h2>방학 동안 펫 쉬게 하기</h2><p style="margin:8px 0 14px">${S.petInfo.paused ? '지금 모든 펫의 시간이 멈춰 있어요. 배고프거나 아프지 않아요.' : '펫은 주말에는 저절로 쉬어요. 방학이나 긴 연휴에는 여기서 시간을 멈춰 주세요.'}</p>${btn(S.petInfo.paused ? '다시 시작하기' : '시간 멈추기', 'petPause', S.petInfo.paused ? {} : { on: 1 })}</section><section class="card"><h2>새 학년 리셋</h2><p style="margin:8px 0 14px">3월 1일까지 ${S.daysLeft}일 남았어요. 별명, PIN, 코인, 거래, 캐릭터, 집, 마을 건물을 지우고 직업, 미션, 매점 물건, 규칙은 남겨요.</p><div class="acts" style="justify-content:flex-start">${btn('결산 파일 받기', 'report', {}, 'g')}${btn('지금 리셋하기', 'resetOpen')}</div></section><section class="card"><h2>설치 안내</h2><p style="margin:8px 0 14px">새 버전으로 바꾸는 법, 잘 안 될 때 해결하는 법, 동료 선생님에게 나눠 주는 법이 있어요.</p>${btn('안내 보기', 'guide')}</section>${S.url ? `<section class="card"><h2>학생 화면 미리 보기</h2><p style="margin:8px 0 14px">학생 이름표와 PIN으로 들어가 볼 수 있어요. 학생 계정과는 연결되지 않아요.</p>${btn('학생 화면 열기', 'preview')}</section>` : ''}</div></div>`;
/* 현황 인쇄: 고른 것만 종이에 나옴 */
const PAPER = [['asset', '학급 자산'], ['role', '역할'], ['kid', '학생별 현황'], ['rule', '코인 규칙과 매점 가격'], ['tx', '최근 거래 기록']];
const table = (head, rows, num = []) => `<table class="sheet"><thead><tr>${head.map((x, i) => `<th class="${num.includes(i) ? 'n' : ''}">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((x, i) => `<td class="${num.includes(i) ? 'n' : ''}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const PRINT = {
  asset: () => table(['항목', '코인'], [['학급금고', won(S.treasury)], ['학생 지갑을 모두 더한 돈', won(S.wallets)], ['<b>마을 전체 코인</b>', `<b>${won(S.treasury + S.wallets)}</b>`], ['이번 주 금고에 들어온 돈', won(S.week.in)], ['이번 주 금고에서 나간 돈', won(S.week.out)], ['한 주 주급을 모두 줄 때 드는 돈', won(S.payFull)], ['건설 기금', won(S.fund)]], [1]) + `<p>지은 시설: ${S.built.map(id => h(place(id).name)).join(', ') || '아직 없음'}${S.target && !S.built.includes(S.target) ? ` / 다음 목표: ${h(place(S.target).name)}` : ''}</p>`,
  role: () => table(['직업', '하는 일', '맡은 학생', '정원', '주급'], S.jobs.map(j => [h(j.name), h(j.desc), S.students.filter(s => s.job === j.id).sort(byTag).map(s => who(s.no, s.name)).join(', ') || '없음', `${j.used}/${j.seats}명`, won(j.pay)]), [3, 4]) + (k => k.length ? `<p>직업이 없는 학생 ${k.length}명: ${k.sort(byTag).map(s => who(s.no, s.name)).join(', ')}</p>` : '')(S.students.filter(s => !s.job && s.name)),
  kid: () => { const J = Object.fromEntries(S.jobs.map(j => [j.id, j.name])), w = ui.paper.has('money'); return table(['이름표', '별명', '직업', ...(w ? ['지갑'] : [])], [...S.students].sort(byTag).map(s => [cd(s.no), h(s.name || ''), h(J[s.job] || '없음'), ...(w ? [won(s.wallet)] : [])]), [3]); },
  rule: () => table(['미션', '얼마나 자주', '코인'], S.missions.map(m => [h(m.name), h(m.cycle === '한 번' ? '한 번만' : m.cycle), won(m.pay)]), [2]) + table(['매점 물건', '남은 개수', '값'], S.items.map(i => [h(i.name), i.stock, won(i.price)]), [1, 2]) + `<p>직업이 없는 학생은 한 주에 ${won(S.settings.basic)} 코인을 받아요. 주급은 한 주에 ${S.settings.need}번 확인받으면 다 받아요.</p>`,
  tx: () => table(['시각', '학생', '종류', '내용', '학생 코인', '처리'], S.tx.filter(t => t.no).slice(0, 100).map(t => [h(t.at.slice(5)), who(t.no, t.name), h(t.type), h(t.memo), (t.undone ? '(되돌림) ' : '') + won(t.amt), h(t.by)]), [4])
};
function paper() {
  const on = ui.paper = ui.paper || new Set(['asset', 'role', 'kid']), list = PAPER.filter(([k]) => on.has(k)), secret = on.has('tx') || on.has('kid') && on.has('money');
  const box = (k, n) => `<label class="pick"><input type="checkbox" data-a="paperSel" data-k="${k}" ${on.has(k) ? 'checked' : ''}>${n}</label>`;
  return `<section class="card noprint" style="margin-bottom:20px"><div class="head"><h2>현황 인쇄</h2><button type="button" class="btn g" data-a="paperGo" ${list.length ? '' : 'disabled'}>인쇄하기</button></div><div class="picks">${PAPER.map(([k, n]) => box(k, n)).join('')}${on.has('kid') ? box('money', '학생별 지갑 금액 넣기') : ''}</div><p class="sub">${secret ? '<b>학생의 돈이 들어 있어요. 교실에 붙이지 말고 선생님만 보관해 주세요.</b>' : '지금 고른 내용에는 학생 한 명 한 명의 돈이 들어 있지 않아서 교실에 붙여도 돼요.'}</p></section><section class="card sheets"><h1>${h(S.town)} 현황</h1><p>${h(S.today)} 기준</p>${list.map(([k, n]) => `<article><h2>${n}</h2>${PRINT[k]()}</article>`).join('') || '<p class="empty">인쇄할 내용을 골라 주세요.</p>'}</section>`;
}
function pins() {
  const qr = u => { try { const q = qrcode(0, 'M'); q.addData(u); q.make(); return q.createSvgTag({ cellSize: 3, margin: 0, scalable: true }); } catch (e) { return ''; } };
  const pic = S.url ? qr(S.url) : '';
  return `<aside class="side noprint"><h1>${h(S.town)}</h1><p>학생 카드 나눠 주기</p></aside><div class="main"><section class="card"><div class="noprint"><div class="head"><h2>학생 카드</h2><div class="acts">${btn('인쇄하기', 'print', {}, 'g')}${btn('다 나눠 줬어요', 'pinsDone')}</div></div><p style="margin-top:8px"><b>이 화면을 닫으면 PIN을 다시 볼 수 없어요.</b> 잘라서 섞은 뒤 나눠 주면 출석번호와 이어지지 않아요. 누가 어떤 카드를 받았는지는 선생님 종이에만 적어 두세요. 잃어버리면 새로 만들 수 있어요.</p></div><div class="pins">${[...ui.pins].sort(byTag).map(p => `<div class="pcard">${pic}<div><div class="j">이름표 ${cd(p.no)}</div><div class="j">PIN ${p.pin}</div><span class="sub">${h(S.town)}</span></div></div>`).join('')}</div></section></div>`;
}

/* 한글 자판으로 친 이름표를 영어로 바꿈 (ㅁㅁ → AA, 하 → GK) */
const KEYS = { ㄱ: 'R', ㄲ: 'R', ㄴ: 'S', ㄷ: 'E', ㄸ: 'E', ㄹ: 'F', ㅁ: 'A', ㅂ: 'Q', ㅃ: 'Q', ㅅ: 'T', ㅆ: 'T', ㅇ: 'D', ㅈ: 'W', ㅉ: 'W', ㅊ: 'C', ㅋ: 'Z', ㅌ: 'X', ㅍ: 'V', ㅎ: 'G', ㅏ: 'K', ㅐ: 'O', ㅑ: 'I', ㅒ: 'O', ㅓ: 'J', ㅔ: 'P', ㅕ: 'U', ㅖ: 'P', ㅗ: 'H', ㅘ: 'HK', ㅙ: 'HO', ㅚ: 'HL', ㅛ: 'Y', ㅜ: 'N', ㅝ: 'NJ', ㅞ: 'NP', ㅟ: 'NL', ㅠ: 'B', ㅡ: 'M', ㅢ: 'ML', ㅣ: 'L', ㄳ: 'RT', ㄺ: 'FR', ㄻ: 'FA', ㄼ: 'FQ', ㄽ: 'FT', ㅀ: 'FG', ㅄ: 'QT' };
const latin = v => [...String(v).normalize('NFC')].map(c => { const n = c.charCodeAt(0) - 0xac00; return n >= 0 && n < 11172 ? KEYS['ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor(n / 588)]] + KEYS['ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'[Math.floor(n / 28) % 21]] : KEYS[c] || c; }).join('').toUpperCase().replace(/[^A-Z]/g, '');

/* ── 용돈 기입장 인쇄: 미리 보고 인쇄 ── */
const span = (title, go) => form(title, [{ name: 'span', label: '언제 것을 인쇄할까요?', value: 'month', opts: [['week', '이번 주'], ['month', '이번 달'], ['all', '처음부터 모두']] }], f => go(f.span), { ok: '미리 보기' });
let books = null;
function sheets(r) { if (!r || !r.ok || !r.extra) return; books = r.extra.books; if (!books.length) return toast('인쇄할 학생이 없어요.', true); drawSheets(false); document.body.classList.add('sheeting'); $('#sheet').scrollTop = 0; $('#sheet .g').focus(); }
function drawSheets(blank) {
  const d = x => x.slice(2, 10).replace(/-/g, '.');
  $('#sheet').innerHTML = `<div class="bar2"><b class="grow">미리 보기 ${books.length > 1 ? `(${books.length}명)` : ''}</b><label class="pick"><input type="checkbox" ${blank ? 'checked' : ''}>남은 돈 칸 비우기 (직접 계산하기)</label><button type="button" class="btn g" data-p="go">인쇄하기</button><button type="button" class="btn" data-p="x">닫기</button></div>` + books.map(b => {
    let left = b.start; const into = b.rows.reduce((a, t) => a + Math.max(0, t.amt), 0), out = b.rows.reduce((a, t) => a + Math.max(0, -t.amt), 0), cell = n => blank ? '' : won(n);
    return `<article class="page"><h1>용돈 기입장</h1><p class="who"><span>${h(S.town)}</span><span>${cd(b.no)} ${h(b.name || '')}</span><span>${b.from ? d(b.from) : b.rows.length ? d(b.rows[0].at) : d(b.to)} ~ ${d(b.to)}</span></p>${table(['날짜', '내용', '들어온 돈', '나간 돈', '남은 돈'], [['', b.start ? '앞에서 넘어온 돈' : '처음 시작', '', '', won(b.start)], ...b.rows.map(t => { left += t.amt; return [d(t.at), `${h(t.type)} ${h(t.memo)}`, t.amt > 0 ? won(t.amt) : '', t.amt < 0 ? won(-t.amt) : '', cell(left)]; }), ['', '<b>합계</b>', `<b>${won(into)}</b>`, `<b>${won(out)}</b>`, `<b>${cell(b.end)}</b>`]], [2, 3, 4])}<p>잘 쓴 돈과 아쉬운 돈을 적어 봐요.</p><div class="lines"><i></i><i></i><i></i></div></article>`; }).join('');
}
function guideOpen() { $('#sheet').innerHTML = `<div class="bar2"><b class="grow">설치 안내</b><button type="button" class="btn" data-p="go">인쇄하기</button><button type="button" class="btn g" data-p="x">닫기</button></div><article class="page doc">${$('#guide').innerHTML}</article>`; document.body.classList.add('sheeting'); $('#sheet').scrollTop = 0; $('#sheet .g').focus(); }
$('#sheet').addEventListener('click', e => { const p = e.target.dataset.p; if (p === 'x') { document.body.classList.remove('sheeting'); $('#sheet').innerHTML = ''; } if (p === 'go') printNow(); });
$('#sheet').addEventListener('change', e => { if (e.target.type === 'checkbox') drawSheets(e.target.checked); });
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('sheeting')) $('#sheet [data-p=x]').click(); });
var printNow = () => print();

/* ── 이모티콘 주고받기 ── */
/* 집 안에서는 함께 있는 친구에게, 마을에서는 앞에 있는 집 친구에게 보냄 */
function emoteTo() { if (ui.eto) return [ui.eto]; if (ui.view === 'room') return mine() ? ui.guests : [ui.inn.no]; if (ui.view === 'home' && ui.near && ui.near.no && ui.near.no !== S.me.no) { const f = S.town_.find(x => x.no === ui.near.no); return f && f.here ? [f.no] : []; } return []; }
/* 주고받는 동안에는 소식을 더 자주 확인 */
function hot() { ui.hot = Date.now() + 60000; ring(3500); }
let gt = 0; const seen = {};
function gotEmotes(list) {
  (list || []).forEach(([no, k, t]) => { if (seen[no] === t) return; seen[no] = t; if (ui.rest > Date.now()) return; const f = S.town_.find(x => x.no === no); if (!f) return; if (window.Village && ['home', 'room', 'visit'].includes(ui.view)) Village.emote(no, k); ui.hot = Date.now() + 60000; if (ui.view === 'room' && Room.body(no)) return; ui.got = { no, k }; clearTimeout(gt); gt = setTimeout(() => { ui.got = null; gotBox(); }, 9000); gotBox(); });
}
function gotBox() { const g = ui.got, e = $('#got'), f = g && S.town_ && S.town_.find(x => x.no === g.no); e.innerHTML = f ? `<div class="nearbox"><span class="big">${window.Village ? Village.FACES[g.k] : ''}</span><span class="grow"><b>${h(f.name || cd(f.no))}</b><span class="sub">${h(S.emoteList[g.k])}</span></span>${btn('답하기', 'emoteBack', { no: f.no }, 'g s')}${btn('잠깐 쉬기', 'emoteRest', {}, 'plain s')}</div>` : ''; }
$('#got').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) ACT[b.dataset.a](b.dataset, b); });

/* ── 똑똑: 문 두드리기와 초인종 ── */
const raw = (action, data = {}) => new Promise(res => google.script.run.withSuccessHandler(r => res(r || { ok: false })).withFailureHandler(() => res({ ok: false, msg: '연결이 잘 안 돼요. 잠시 뒤에 다시 해 보세요.' })).api(action, data, token, preview, ''));
async function knock(no) {
  const r = await raw('knock', { no }); if (!r.ok) { if (ui.view === 'visit') { ui.view = 'home'; ui.wait = null; render(); } return toast(r.msg, true); }
  if (r.extra.pass) return enterHome(no); ui.wait = no; ui.until = Date.now() + 58000; ui.view = 'visit'; ui.spot = no; render(); ring(3000);
}
async function enterHome(no) { const r = await raw('peek', { no }); ui.wait = null; if (!r.ok) { ui.view = 'home'; render(); return toast(r.msg, true); } hush(); ui.view = 'room'; ui.spot = null; ui.inn = { no, room: r.extra.room }; render(); toast('친구가 문을 열어 줬어요!'); ring(9000); }
/* 나올 때 집주인에게 알림 */
function quit(no) { raw('leaveHome', { no }); ui.wait = null; }
async function door(no, ok) { ui.knocks = ui.knocks.filter(n => n !== no); if (!ok) ui.guests = ui.guests.filter(n => n !== no); bellBox(); const r = await raw('answer', { no, ok }); if (!r.ok) return toast(r.msg || '연결이 잘 안 돼요.', true); if (ok) { ui.guests = [...new Set([...ui.guests, no])]; if (ui.view !== 'room' || !mine()) { if (!['edit', 'dress', 'house'].includes(ui.view)) ACT.inside(); else toast('친구가 집 안에서 기다려요. 집 안으로 들어가 보세요.'); } } if (ui.view === 'room') render(); }
let bt = 0; function ring(ms) { clearTimeout(bt); bt = setTimeout(listen, ms); }
async function listen() {
  if (!S || S.role !== 'student' || !S.me.name || document.hidden) return ring(12000);
  const away = ui.view === 'room' && ui.inn && !mine() ? ui.inn.no : 0, at = ui.wait || away, r = await raw('bell', at ? { at, inn: !!away } : {}), b = r.bell;
  if (b && S.role === 'student') {
    if (ui.wait && ui.wait === at) { const f = S.town_.find(x => x.no === at), n = f.name || cd(at); if (b.pass) return enterHome(at); if (b.ans === 'n' || !b.on || Date.now() > ui.until) { const m = !b.on ? `${n} 친구가 방금 나갔어요.` : b.ans === 'n' ? '지금은 바쁘대요. 다음에 또 놀러 와요.' : '친구가 아직 못 봤나 봐요. 다음에 다시 두드려 보세요.'; quit(at); ui.view = 'home'; ui.spot = null; render(); toast(m); } }
    else if (away && ui.view === 'room' && ui.inn && ui.inn.no === away && !(b.pass && b.on)) { ACT.outside(); toast('오늘은 여기까지 놀아요. 친구가 배웅해 줬어요.'); }
    gotEmotes(b.emotes); const g = b.guests.join(), k = b.knocks.join(); if (g !== ui.guests.join()) { ui.guests = b.guests; if (ui.view === 'room' && mine() && !$('dialog[open]')) render(); } if (k !== ui.knocks.join()) { ui.knocks = b.knocks; bellBox(); }
  }
  ring(ui.wait || ui.hot > Date.now() ? 3500 : 11000 + Math.random() * 2500);
}
function bellBox() { const e = $('#bell'), had = e.dataset.k || '', k = ui.knocks.join(); if (k === had) return; e.dataset.k = k; e.innerHTML = ui.knocks.slice(0, 2).map(no => { const f = S.town_.find(x => x.no === no); return f ? `<div class="nearbox">${face(f.avatar)}<span class="grow"><b>똑똑! ${h(f.name || cd(no))}</b><span class="sub">우리 집에 놀러 오고 싶대요</span></span>${btn('들어와', 'letIn', { no }, 'g')}${btn('다음에 놀자', 'answer', { no })}</div>` : ''; }).join(''); }
$('#bell').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) ACT[b.dataset.a](b.dataset, b); });

/* ── 화면 조이스틱: 끈 방향으로 걷기 ── */
(() => {
  const j = $('#stick'), k = j.firstElementChild; let id = null; const set = (x, z) => { k.style.transform = `translate(${x * 34}px,${z * 34}px)`; if (window.Village && Village.stick) Village.stick(x, z); };
  const mv = e => { const r = j.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width * .36), z = (e.clientY - r.top - r.height / 2) / (r.height * .36); const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } l < .18 ? set(0, 0) : set(x, z); }, off = e => { if (e.pointerId === id) { id = null; set(0, 0); } };
  j.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; j.setPointerCapture(id); mv(e); }); j.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); }); j.addEventListener('pointerup', off); j.addEventListener('pointercancel', off); addEventListener('blur', () => { id = null; set(0, 0); });
  if (window.Room && Room.on) Room.on((items, sel) => { if (ui.view !== 'edit' || !ui.pack) return; ui.pack.i = items; ui.item = sel; render(); });
})();

/* ── 입력 창 ── */
const dlg = $('dialog');
function form(title, fields, onOk, o = {}) {
  dlg.innerHTML = `<h2>${title}</h2>${o.text ? `<p style="margin-bottom:14px">${o.text}</p>` : ''}<form method="dialog">${fields.map(f => `<label>${f.label}${f.opts ? `<select name="${f.name}">${f.opts.map(([v, n]) => `<option value="${h(v)}" ${v === f.value ? 'selected' : ''}>${h(n)}</option>`).join('')}</select>` : `<input name="${f.name}" type="${f.type || 'text'}" value="${h(f.value ?? '')}" ${f.max ? `maxlength="${f.max}"` : ''} ${f.opt ? '' : 'required'} autocomplete="off">`}</label>`).join('')}<div class="acts">${(o.extra || []).map(([n, k]) => `<button type="button" class="btn plain" data-x="${k}">${n}</button>`).join('')}<button type="button" class="btn" data-x="close">닫기</button><button class="btn g">${o.ok || '저장하기'}</button></div></form>`;
  dlg.onclick = e => { const x = e.target.closest('[data-x]'); if (!x) return; dlg.close(); if (x.dataset.x !== 'close') o.on(x.dataset.x); };
  dlg.querySelector('form').onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); dlg.close(); onOk(d); };
  dlg.showModal();
}
const ask = (title, text, ok, go) => form(title, [], go, { text, ok });
const showPins = r => { if (r && r.ok && r.extra && r.extra.pins) { ui.pins = r.extra.pins; render(); scrollTo(0, 0); } };
const by = (list, id) => list.find(x => x.id === id);

const ACT = {
  refresh: () => call('state'), go: d => { hush(); if (ui.wait) quit(ui.wait); if (d.v === 'home' && ui.view === 'edit') d = { v: 'room' }; else if (ui.view === 'room' && ui.inn && !mine()) quit(ui.inn.no); if (d.v !== 'room') { ui.inn = null; ui.pack = null; } ui.view = d.v; ui.draft = ui.room = null; const back = ui.view; ui.spot = null; render(); if (d.v === 'book' && $('#book')) $('#book').scrollTop = 1e6; if (d.v === 'home' && back === 'home' && window.Village && S.role === 'student') Village.again(); if (document.body.classList.contains('desk')) scrollTo(0, 0); }, zoom: d => Village.zoom(Number(d.k)),
  chat: d => chatTo(d.id), ask: d => chatTo(ui.talk.id, Number(d.i)), hush,
  pose: d => { hush(); if (window.Village) Village.pose(d.p); }, jump: () => { if (window.Village) Village.jump(); }, run: (d, el) => { ui.run = !ui.run; el.setAttribute('aria-pressed', ui.run); if (window.Village) Village.run(ui.run); },
  inside: () => { hush(); ui.view = 'room'; ui.spot = null; ui.room = null; ui.inn = { no: S.me.no }; render(); }, outside: () => { const no = ui.inn.no; if (!mine()) quit(no); ui.view = 'home'; ui.inn = null; Village.put({ no }); was = ''; render(); },
  edit: () => { ui.view = 'edit'; ui.pack = JSON.parse(JSON.stringify(S.me.room)); ui.item = null; Room.pick(null); render(); }, rslot: d => { ui.qslot = d.v; render(); $('.wear').scrollTop = 0; }, unpack: () => { ui.pack = JSON.parse(JSON.stringify(S.me.room)); ui.item = null; render(); },
  furn: d => { const n = Number(d.n), p = ui.pack; if (p.i.some(q => q[0] === n)) { ui.item = n; Room.pick(n); return render(); } const q = Room.spot(n, p.i, p.C); if (!q) return toast('놓을 자리가 없어요. 다른 가구를 치우거나 방을 넓혀 보세요.', true); p.i.push(q); ui.item = n; render(); Room.pick(n); Village.wake(); },
  wall: d => { const p = ui.pack; if (d.k === 'C') { const n = Number(d.n), i = p.i.map(q => Room.fit(q, n)); if (i.some((q, a) => !Room.okAt(q, i))) return toast('가구가 다 들어가지 않아요. 몇 개를 먼저 치워 주세요.', true); p.i = i; } p[d.k] = Number(d.n); render(); },
  nudge: d => { if (!Room.nudge(Number(d.x), Number(d.z))) toast('그쪽에는 놓을 수 없어요.', true); }, turn: () => { if (!Room.turn()) toast('여기서는 돌릴 수 없어요.', true); }, unfurn: () => { ui.pack.i = ui.pack.i.filter(q => q[0] !== ui.item); ui.item = null; render(); },
  pack: () => { const n = packNeed(), c = n.reduce((a, x) => a + x[2], 0), names = Object.fromEntries(n.map(x => [x[0], x[1]])), go = () => call('room', { ...ui.pack, names }).then(r => { if (r && r.ok) { ui.pack = null; ui.view = 'room'; render(); } }); c ? ask('살까요?', `${n.map(x => h(x[1])).join(', ')}<br><b>${won(c)} 코인</b>을 쓰면 ${won(S.me.wallet - c)} 코인이 남아요.`, '살래요', go) : go(); },
  cheerOpen: d => { const f = S.town_.find(x => x.no === Number(d.no)); form(`${h(f.name || cd(f.no))}에게 응원 스티커`, [{ name: 'k', label: '어떤 말을 붙일까요?', opts: S.cheerList.map((x, i) => [String(i), x]) }], v => call('cheer', { no: f.no, k: Number(v.k) }), { text: '한 친구에게 하루에 한 번 붙일 수 있어요.', ok: '붙이기' }); },
  cheers: () => { dlg.innerHTML = `<h2>받은 응원</h2><div class="cheers">${S.me.cheers.map(c => `<div class="line"><b class="grow">${h(S.cheerList[c.k])}</b><span class="sub">${h(c.name)} · ${h(c.day.slice(5).replace('-', '.'))}</span></div>`).join('') || '<p class="empty">아직 받은 스티커가 없어요.</p>'}</div><form method="dialog"><div class="acts"><button class="btn g">닫기</button></div></form>`; dlg.onclick = null; dlg.showModal(); },
  answer: d => door(Number(d.no), false), letIn: d => door(Number(d.no), true), more: () => { ui.more = !ui.more; ui.emo = false; const e = $('.poses.act'); if (e) e.outerHTML = poses(); },
  namesOk: () => call('nameOk', { nos: S.students.filter(s => s.wait).map(s => s.no), ok: true }), nameOk: d => call('nameOk', { nos: [d.no], ok: true }), nameNo: d => call('nameOk', { nos: [d.no], ok: false }),
  lap: () => { hush(); if (window.Village && Village.lap()) { ui.near = null; onNear(null); toast('준비, 출발!'); } },
  visit: d => call('state', {}, true).then(() => { const f = S.town_.find(x => x.no === Number(d.no)); if (!f || !['home', 'visit'].includes(ui.view)) return; knock(f.no); }), greet: d => { const f = S.town_.find(x => x.no === Number(d.no)); if (ui.view === 'room') Room.greet(f.no); else if (window.Village) Village.greet(f.no); if (window.Village) Village.pose('cheer'); toast(`${f.name || cd(f.no)} 친구에게 손을 흔들었어요`); },
  warp: d => { hush(); const q = d.no ? { no: Number(d.no) } : { place: d.place }; ui.view = 'home'; ui.spot = null; ui.near = null; if (window.Village) { Village.put(q); was = ''; } render(); }, find: (d, el) => { ui.spot = Number(el.value) || null; el.blur(); render(); },
  spot: d => { const same = ui.view === 'town' && ui.spot === d.id; ui.view = 'town'; ui.spot = same ? null : d.id; render(); }, target: d => call('target', { id: d.id }),
  buildAsk: d => { const p = place(d.id); ask(`${h(p.name)}을(를) 지을까요?`, `건설 기금 <b>${won(p.cost)} 코인</b>을 써요. 학급금고의 코인은 그대로예요.`, '짓기', () => { ui.spot = d.id; was = ''; call('build', { id: d.id }); }); },
  unbuildAsk: d => { const p = place(d.id); ask(`${h(p.name)} 짓기를 취소할까요?`, `건물이 사라지고 기금 ${won(p.cost)} 코인이 돌아와요.`, '취소하기', () => call('unbuild', { id: d.id })); },
  donateOpen: () => form('마을에 기부하기', [{ name: 'amount', label: '기부할 코인', type: 'number', value: Math.min(5, S.me.wallet) }], f => call('donate', { amount: Number(f.amount) }), { text: `내 지갑에 ${won(S.me.wallet)} 코인이 있어요. 하고 싶은 만큼만 하면 돼요. 누가 얼마를 했는지는 친구들에게 보이지 않아요.`, ok: '기부하기' }),
  check: d => call('check', { kind: d.kind, ref: d.ref }), cancelOrder: d => call('cancelOrder', { id: d.id }),
  order: d => { const i = by(S.items, d.id); form(h(i.name), [{ name: 'qty', label: '몇 개를 살까요?', opts: Array.from({ length: Math.max(1, Math.min(10, i.stock, Math.floor(S.me.wallet / i.price))) }, (x, n) => [String(n + 1), `${n + 1}개, ${won(i.price * (n + 1))} 코인`]) }], f => call('order', { id: i.id, qty: Number(f.qty) }), { ok: '주문하기' }); },
  slot: d => { ui[KIT[d.k].slot] = d.v; render(); $('.wear').scrollTop = 0; }, pick: d => { const k = KIT[d.k]; ui[k.draft][ui[k.slot]] = Number(d.v); render(); const b = $(`.wear [data-v="${d.v}"]`); b && b.focus({ preventScroll: true }); }, revert: d => { ui[KIT[d.k].draft] = { ...KIT[d.k].now() }; render(); },
  buy: d => { const k = KIT[d.k], dr = ui[k.draft], L = k.slots(), names = {}; for (const q in dr) names[q] = L[q].list[dr[q]][0]; const n = need(k), c = n.reduce((a, x) => a + x[1], 0), go = () => call(k.act, { ...dr, names }).then(r => r && r.ok && window.Village && Village.play()); c ? ask('살까요?', `${n.map(([q]) => h(names[q])).join(', ')}<br><b>${won(c)} 코인</b>을 쓰면 ${won(S.me.wallet - c)} 코인이 남아요.`, '살래요', go) : go(); },
  sell: d => call('sell', { id: d.id, ok: !!d.ok }),
  approve: d => call('approve', { ids: [d.id] }), approveAll: () => call('approve', { ids: S.checks.map(c => c.id) }), reject: d => call('reject', { id: d.id }),
  payday: () => ask('지금 주급을 줄까요?', `모두 <b>${won(S.payNow)} 코인</b>이 학급금고에서 나가요. 아직 승인하지 않은 일은 다음 주로 넘어가요.`, '주급 주기', () => call('payday')),
  dismiss: () => call('dismiss'), auto: () => call('auto'),
  sel: (d, el) => { const n = Number(d.no); el.checked ? ui.sel.add(n) : ui.sel.delete(n); render(); const c = $(`[data-a=sel][data-no="${n}"]`); c && c.focus(); }, selAll: () => { S.students.forEach(s => ui.sel.add(s.no)); render(); }, selNone: () => { ui.sel.clear(); render(); },
  grantOpen: () => form(`${ui.sel.size}명에게 코인 주기`, [{ name: 'amount', label: '코인 (빼려면 앞에 -를 붙여요)', type: 'number' }, { name: 'memo', label: '까닭', max: 20 }], f => call('grant', { nos: [...ui.sel], amount: Number(f.amount), memo: f.memo }).then(r => { if (r && r.ok) { ui.sel.clear(); render(); } }), { ok: '처리하기' }),
  pinsAsk: () => ask('PIN을 새로 만들까요?', `${ui.sel.size ? '고른 ' + ui.sel.size + '명' : '모든 학생'}의 이전 PIN은 쓸 수 없게 돼요.`, '새로 만들기', () => call('pins', { nos: [...ui.sel] }).then(showPins)),
  seatsOpen: () => form('학생 늘리기', [{ name: 'count', label: '몇 명을 늘릴까요?', type: 'number', value: 1 }], f => call('seats', { count: Number(f.count) }).then(showPins), { ok: '늘리기' }),
  kidOpen: d => { const s = S.students.find(x => x.no === Number(d.no)); form(who(s.no, s.name), [{ name: 'name', label: '별명 (비우면 학생이 다시 정해요)', value: s.name, max: 8, opt: 1 }, { name: 'job', label: '직업', value: s.job, opts: [['', '없음'], ...S.jobs.map(j => [j.id, `${j.name} (${j.used}/${j.seats}명)`])] }], f => call('student', { no: s.no, ...f }), { extra: [['계정 연결 풀기', 'unlink'], ['자리 비우기', 'leave']], on: k => k === 'unlink' ? call('unlink', { no: s.no }) : setTimeout(() => ask(`${cd(s.no)} 자리를 비울까요?`, `지갑에 있는 ${won(s.wallet)} 코인은 학급금고로 돌아가고, 캐릭터와 집, 별명은 지워져요. 되돌릴 수 없어요.`, '비우기', () => call('leave', { no: s.no }))) }); },
  jobOpen: d => { const j = by(S.jobs, d.id) || { seats: 1, pay: 40 }; form(j.id ? '직업 고치기' : '직업 만들기', [{ name: 'name', label: '직업 이름', value: j.name, max: 10 }, { name: 'desc', label: '날마다 하는 일', value: j.desc, max: 24 }, { name: 'pay', label: '한 주 주급', type: 'number', value: j.pay }, { name: 'seats', label: '인원', type: 'number', value: j.seats }, { name: 'perm', label: '쓸 수 있는 화면', value: j.perm, opts: [['', '기본 화면만'], ['shop', '매점 계산대']] }], f => call('job', { id: j.id, ...f }), { extra: j.id ? [['지우기', 'del']] : [], on: () => call('jobDel', { id: j.id }) }); },
  missionOpen: d => { const m = by(S.missions, d.id) || { cycle: '매주', pay: 5 }; form(m.id ? '미션 고치기' : '미션 만들기', [{ name: 'name', label: '미션', value: m.name, max: 24 }, { name: 'pay', label: '코인', type: 'number', value: m.pay }, { name: 'cycle', label: '얼마나 자주', value: m.cycle, opts: [['매일', '매일'], ['매주', '매주'], ['한 번', '한 번만']] }], f => call('mission', { id: m.id, ...f }), { extra: m.id ? [['지우기', 'del']] : [], on: () => call('missionDel', { id: m.id }) }); },
  itemOpen: d => { const i = by(S.items, d.id) || { price: 20, stock: 10 }; form(i.id ? '물건 고치기' : '물건 만들기', [{ name: 'name', label: '물건 이름', value: i.name, max: 14 }, { name: 'price', label: '값 (코인)', type: 'number', value: i.price }, { name: 'stock', label: '남은 개수', type: 'number', value: i.stock }], f => call('item', { id: i.id, ...f }), { extra: i.id ? [['지우기', 'del']] : [], on: () => call('itemDel', { id: i.id }) }); },
  undoAsk: d => { const t = by(S.tx, d.id); ask('이 거래를 되돌릴까요?', `${who(t.no, t.name)} · ${h(t.type)} ${h(t.memo)}<br><b>${won(Math.abs(t.amt))} 코인</b>이 ${t.amt > 0 ? '학생에게서 학급금고로' : '학급금고에서 학생에게'} 돌아가요.`, '되돌리기', () => call('undo', { id: t.id })); },
  issueOpen: () => form('학급금고 채우기', [{ name: 'amount', label: '새로 만들 코인', type: 'number', value: 500 }], f => call('issue', { amount: Number(f.amount) }), { ok: '만들기' }),
  resetOpen: () => form('지금 새 학년으로 리셋할까요?', [{ name: 'confirm', label: "확인을 위해 '새 학년'이라고 적어 주세요" }], f => call('reset', f), { text: `학생 ${S.students.length}명의 별명, 코인, 거래 기록, 캐릭터, 집, 지은 건물이 모두 지워져요. 되돌릴 수 없으니 결산 파일을 먼저 받아 두세요.`, ok: '리셋하기' }),
  gto: (d, el) => { ui.gto = Number(el.value); ui.glist = null; el.blur(); render(); },
  gift: d => { const f = S.town_.find(x => x.no === ui.glist.no), n = goods(d.id, f)[0]; form('이 선물을 보낼까요?', [{ name: 'k', label: '함께 보낼 카드', opts: S.cards.map((x, i) => [String(i), x]) }], v => call('gift', { no: f.no, id: d.id, name: n, k: Number(v.k) }).then(r => { ui.glist = null; if (r) render(); }), { text: `${h(f.name || cd(f.no))}에게 보낼 선물: <b>${h(n)}</b><br> ${won(cost(d.id))} 코인을 쓰면 ${won(S.me.wallet - cost(d.id))} 코인이 남아요.`, ok: '선물하기' }); },
  openGift: d => call('openGift', { id: d.id }).then(r => { if (!r || !r.ok) return; const g = S.me.gifts.find(x => x.id === d.id); if (!g || !g.open) return; dlg.innerHTML = `<div class="opened">${ph(goods(g.item, S.me)[1])}<h2>${h(g.name)}</h2><p class="card1">${h(g.card)}</p><p><b>${h(g.from)}</b>${g.from === '우리 반' ? ' 친구들이' : '의'} 선물이에요.</p>${r.extra.dup ? '<p class="sub">이미 가지고 있어서 코인으로 받았어요.</p>' : `<p class="sub">${g.item[0] === 'Q' ? '집 안 꾸미기' : S.wear[g.item[0]] ? '내 모습 꾸미기' : '우리 집 꾸미기'}에서 쓸 수 있어요.</p>`}</div><form method="dialog"><div class="acts"><button class="btn g">고마워!</button></div></form>`; dlg.onclick = null; dlg.showModal(); }),
  bdayOpen: () => { const k = S.students.filter(s => ui.sel.has(s.no)); form(`${k.length}명의 생일 축하 열기`, [{ name: 'days', label: '며칠 동안 축하할까요?', value: '3', opts: [['1', '오늘 하루'], ['3', '3일'], ['5', '5일'], ['7', '7일']] }], f => call('bday', { nos: k.map(s => s.no), days: Number(f.days) }).then(r => { if (r && r.ok) { ui.sel.clear(); render(); } }), { text: `${k.map(s => who(s.no, s.name)).join(', ')}<br>우리 반이 케이크와 축하금 ${won(S.settings.cash)} 코인을 줘요. 생일이 알려지는 것을 싫어하는 아이도 있으니 먼저 물어봐 주세요. 방학이나 주말 생일은 다른 날을 골라도 돼요.`, ok: '축하 시작' }); },
  bdayEnd: d => ask('생일 축하를 마칠까요?', '선물 가게에서 더는 선물할 수 없어요. 받은 선물은 그대로 남아요.', '마치기', () => call('bdayEnd', { no: d.no })),
  guide: () => guideOpen(),
  emo: () => { ui.emo = !ui.emo; ui.more = false; ui.eto = 0; const e = $('.poses.act'); if (e) e.outerHTML = poses(); },
  emote: d => { const k = Number(d.k), to = emoteTo(); if (Date.now() - (ui.elast || 0) < 1600) return; ui.elast = Date.now(); Village.emote(0, k); if (k === 0 || k === 5) Village.pose('cheer'); ACT.emo(); if (!to.length) return; raw('emote', { to, k }).then(r => { if (!r.ok) return toast(r.msg, true); const n = to.map(x => { const f = S.town_.find(q => q.no === x); return f ? f.name || cd(x) : ''; }).join(', '); toast(r.extra.sent ? `${n}에게 보냈어요` : `${n} 친구는 지금 접속해 있지 않아요`); hot(); }); },
  emoteBack: d => { ui.got = null; gotBox(); ui.emo = true; ui.more = false; ui.eto = Number(d.no); if (!['home', 'room'].includes(ui.view)) { ui.view = 'home'; render(); } else { const e = $('.poses.act'); if (e) e.outerHTML = poses(); } }, emoteRest: () => { ui.rest = Date.now() + 600000; ui.got = null; gotBox(); toast('10분 동안 이모티콘을 받지 않아요.'); }, emoteOk: () => { ui.got = null; gotBox(); },
  petCare: d => call('petCare', { k: d.k }).then(r => { ui.petl = undefined; if (r && r.ok && window.Village) { Village.feel({ f: '😋', p: '🤸', w: '🫧', heal: '💖' }[d.k] || '🥰'); if (ui.view === 'pet') render(); } }),
  petGet: d => { const n = Number(d.n), own = S.me.own.includes('p' + n), c = S.wear.p[n], C = S.petInfo.cost, go = () => call('dress', { ...S.me.avatar, p: n, names: { p: petKind(n) } }).then(r => { if (r && r.ok) { ui.petl = undefined; toast(own ? '함께 나왔어요!' : '새 식구가 생겼어요! 이름을 지어 주세요.'); } }); own ? go() : ask(`${petKind(n)}을(를) 데려올까요?`.replace(/(.)을\(를\)/, (m, x) => x + (bat(x) ? '을' : '를')), `<b>${won(c)} 코인</b>을 쓰면 ${won(S.me.wallet - c)} 코인이 남아요.<br>먹이, 놀이, 씻기기는 무료예요. 자동 먹이를 켜면 한 주에 ${C.weekly} 코인이 들어요. 평일에 자주 돌봐 줄 수 있나요?`, '네, 데려올래요', go); },
  petName: () => form('펫 이름 짓기', [{ name: 'name', label: '이름 (8글자까지)', value: S.me.pet.name || S.me.pet.wait, max: 8 }], f => call('petName', f), { text: '사람의 진짜 이름은 쓰지 않아요.', ok: '정하기' }), petAuto: d => call('petAuto', { on: !!d.on }), petCenter: d => d.go ? ask('돌봄 센터에 맡길까요?', '맡기는 동안 돈이 들지 않고, 시간이 멈춰서 배고프거나 아프지 않아요. 언제든 데려올 수 있어요.', '맡기기', () => call('petCenter', { go: true })) : call('petCenter', {}),
  petIntro: () => { const v = S.me.pet, o = l => l.map((x, i) => [String(i), x]); form('친구들에게 소개하기', [{ name: 'a', label: '성격', value: String(v.a), opts: o(S.petInfo.is) }, { name: 'b', label: '좋아하는 것', value: String(v.b), opts: o(S.petInfo.like) }], f => call('petIntro', { a: Number(f.a), b: Number(f.b), on: true }), { text: '소개하면 친구들이 내 펫을 만나고 쓰다듬을 수 있어요.', ok: '소개하기', extra: v.on ? [['소개 거두기', 'off']] : [], on: () => call('petIntro', { a: v.a, b: v.b, on: false }) }); },
  petMeet: d => { const f = S.town_.find(x => x.no === Number(d.no)), p = f.pet; form(h(p.name || petKind(p.k)), [], () => call('petPat', { no: f.no }), { text: `<span class="opened" style="display:block">${ph(() => CHX.petPic(p.k))}</span>${intro(p, p.name)}<br><span class="sub">${h(f.name || cd(f.no))}의 ${petKind(p.k)} · ${STAGE[p.s]} · 돌본 날 ${p.days}일</span>`, ok: '쓰다듬기' }); },
  petNameOk: d => call('petNameOk', { nos: [Number(d.no)], ok: true }), petNameNo: d => call('petNameOk', { nos: [Number(d.no)], ok: false }), petPause: d => call('petPause', { on: !!d.on }),
  bookPrint: () => span('용돈 기입장 인쇄', s => call('ledger', { span: s }).then(sheets)), booksPrint: () => span(ui.sel.size ? `고른 ${ui.sel.size}명의 용돈 기입장` : '모든 학생의 용돈 기입장', s => call('books', { span: s, nos: ui.sel.size ? [...ui.sel] : S.students.filter(x => x.name || x.wait).map(x => x.no) }).then(sheets)),
  paperSel: d => { ui.paper.has(d.k) ? ui.paper.delete(d.k) : ui.paper.add(d.k); render(); const c = $(`[data-a=paperSel][data-k=${d.k}]`); if (c) c.focus(); }, paperGo: () => print(),
  print: () => print(), pinsDone: () => { ui.pins = null; ui.view = 'today'; render(); }, preview: () => open(S.url + '?view=student', '_blank'),
  report: () => call('report').then(r => { if (!r || !r.ok) return; const R = r.extra.report, q = v => { v = String(v ?? ''); if (/^[=+\-@]/.test(v) && isNaN(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }, rows = [['학생 결산'], ['이름표', '별명', '지갑', '직업'], ...R.students, [], ['거래 기록'], ['시각', '이름표', '종류', '금액', '내용', '처리', '되돌림'], ...R.tx]; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(x => x.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = `${S.town} ${R.year}학년도 결산.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('결산 파일을 만들었어요.'); })
};
/* 조이스틱을 누른 채 다른 손가락으로도 눌리도록 달리기와 점프는 닿는 순간 움직임 */
const QUICK = ['jump', 'run']; let quick = 0;
app.addEventListener('pointerdown', e => { const b = e.target.closest('[data-a]'); if (!b || !QUICK.includes(b.dataset.a) || e.button) return; e.preventDefault(); quick = Date.now(); ACT[b.dataset.a](b.dataset, b); });
app.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && QUICK.includes(b.dataset.a) && Date.now() - quick < 900) return; if (b && !b.disabled && b.type !== 'checkbox') ACT[b.dataset.a](b.dataset, b); });
app.addEventListener('change', e => { if (e.target.dataset.a) ACT[e.target.dataset.a](e.target.dataset, e.target); });
app.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target.dataset.f, d = Object.fromEntries(new FormData(e.target)); document.activeElement && document.activeElement.blur();
  if (f === 'login') call('login', { code: latin(d.code), pin: d.pin }); else if (f === 'setup' || f === 'seats') call(f, d).then(showPins); else if (f === 'rename') call(f, d).then(r => { if (r && r.ok && window.Guide && window.Village) setTimeout(() => ui.view === 'home' && chatTo('chief'), 1200); }); else call(f, d);
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && S && S.role !== 'guest' && !ui.pins && !$('dialog[open]')) poll(); });
function boot() { (document.fonts ? Promise.all([document.fonts.load('20px Jua', '가'), document.fonts.load('20px Jua', 'A')]).catch(() => 0) : Promise.resolve()).then(() => call('state')).then(r => { ring(8000); if (r && !r.state) app.innerHTML = `<div class="card" style="max-width:480px;margin:12vh auto"><h2>연결하지 못했어요</h2><p style="margin:10px 0 16px">${h(r.msg)}</p><button type="button" class="btn g" onclick="location.reload()">다시 하기</button></div>`;  }); }
if (window.google && google.script.url) google.script.url.getLocation(l => { preview = !!(l.parameter && l.parameter.view === 'student'); boot(); }); else boot();

addEventListener('resize', () => { clearTimeout(window.rz); window.rz = setTimeout(() => { if (S && window.Village && !$('dialog[open]')) try { scene(document.body.classList.contains('desk'), $('.panel')); } catch (e) { } }, 200); });
