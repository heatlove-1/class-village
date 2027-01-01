/* 마을 안내 주민: 누가 어디에 서고 무엇을 알려 주는지. 대사를 고치려면 이 파일만 고친다 */
const Guide = (() => {
  const n = v => Number(v || 0).toLocaleString('ko-KR');
  /* 받침에 맞춰 조사를 고름 */
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
  const place = (S, id) => S.places.find(p => p.id === id), on = (S, id) => S.built.includes(id), left = S => S.tasks.filter(t => !t.state || t.state === '다시').length;
  const goal = S => { const p = S.target && !on(S, S.target) && place(S, S.target); return p || null; };
  /* 지금 이 학생에게 맞는 다음 할 일 하나 */
  const next = S => {
    const k = left(S), p = goal(S);
    if (S.me.gifts && S.me.gifts.some(g => !g.open)) return ['아직 열지 않은 선물이 있어요. 열어 볼까요?', ['선물 상자 보기', 'go', { v: 'gift' }]];
    if (S.bank && S.bank.sav && S.bank.sav.full) return ['적금을 끝까지 채웠어요! 은행에서 보너스와 함께 찾아가세요.', ['은행 가기', 'go', { v: 'bank' }]];
    if (S.shop && S.shop.waiting.length) return [`매점에 기다리는 손님이 ${S.shop.waiting.length}명 있어요. 계산대부터 가 볼까요?`, ['계산대 보기', 'go', { v: 'till' }]];
    if (S.teller && S.teller.waiting.some(x => x.no !== S.me.no)) return ['은행 창구에 기다리는 친구가 있어요. 신청서를 확인해 볼까요?', ['은행 창구 보기', 'go', { v: 'desk' }]];
    if (S.tasks.some(t => t.state === '다시')) return ['선생님이 다시 해 보자고 한 일이 있어요. 할 일을 확인해 봐요.', ['할 일 보기', 'go', { v: 'tasks' }]];
    if (k) return [`아직 안 한 일이 ${k}개 있어요. 다 했으면 할 일에서 눌러 선생님께 알려요.`, ['할 일 보기', 'go', { v: 'tasks' }]];
    if (S.orders.length) return ['주문한 물건이 있어요. 매점 주인 친구에게 가서 받으세요.', ['주문 보기', 'go', { v: 'store' }]];
    if (S.me && S.me.suit && (S.me.free || []).some(id => !(S.me.own || []).includes(id)) && !(S.me.free || []).some(id => id[0] === 'o' && S.me.avatar.o === Number(id.slice(1)))) return ['맡은 직업의 옷을 무료로 빌려 입을 수 있어요. 한번 입어 볼까요?', ['직업 옷 보기', 'suit', {}]];
    if (p) return [`할 일을 다 했네요! 지금은 ${josa(p.name, '을', '를')} 지으려고 모으는 중이에요. 마을을 둘러보며 쉬어도 좋아요.`, ['마을 지도 보기', 'go', { v: 'town' }]];
    return ['할 일을 다 했네요! 친구 집에 놀러 가 볼까요?', ['마을 지도 보기', 'go', { v: 'town' }]];
  };
  /* z 동물, c 옷 색, o 옷, h 모자, f 얼굴, l 손, b 등 · hi 첫인사 · ask [질문, 대답, 단추] */
  const WHO = {
    chief: { name: '용용', job: '촌장', look: { z: 4, c: 1, o: 8, h: 1 }, hi: S => `어서 와요, ${S.me.name}! 여기는 ${S.town}이에요. 궁금한 걸 물어봐요.`, ask: [
      ['지금 뭐 하면 좋아요?', S => next(S)[0], S => next(S)[1]],
      ['코인은 어떻게 벌어요?', S => S.me.job ? `맡은 일과 미션을 하고 할 일에서 누르면 돼요. ${josa(S.me.job.name, '은', '는')} ${S.me.job.daily ? `일급이라 확인받는 날마다 ${n(S.me.job.pay)} 코인이 바로 들어와요.` : `한 주에 ${S.need}번 확인받으면 ${S.payDay || '금'}요일에 주급 ${n(S.me.job.pay)} 코인을 다 받아요.`}` : `미션을 하고 할 일에서 누르면 선생님이 확인하고 코인을 줘요. 직업이 없는 동안에는 ${S.me.basicDaily ? '날마다' : '한 주에'} ${n(S.me.basic)} 코인을 받아요.`, ['할 일 보기', 'go', { v: 'tasks' }]],
      ['우리 반 규칙이 뭐예요?', S => (S.rules || []).length ? `선생님이 정한 규칙이 있어요. ${S.rules.some(r => !r.fine) ? `${S.rules.filter(r => !r.fine).slice(0, 2).map(r => r.name).join(', ')}에는 보너스를 받아요. ` : ''}${S.rules.some(r => r.fine) ? `${S.rules.filter(r => r.fine).slice(0, 2).map(r => r.name).join(', ')}에는 벌금을 내요. ` : ''}할 일에서 모두 볼 수 있어요.` : '아직 정한 규칙이 없어요. 선생님이 정하면 할 일에서 볼 수 있어요.', ['규칙 보기', 'go', { v: 'tasks' }]],
      ['코인은 어디에 써요?', () => '매점에서 물건을 사고, 내 모습과 우리 집을 꾸미고, 마을에 기부할 수 있어요. 쓴 돈은 용돈 기입장에 적혀요.', ['용돈 기입장 보기', 'go', { v: 'book' }]],
      ['펫은 어떻게 키워요?', S => `키우고 싶은 사람만 데려와요. 먹이고, 놀아 주고, 씻겨 주면 쑥쑥 자라요. 이름을 지어 주고 친구들에게 소개할 수도 있어요.`, ['펫 보러 가기', 'go', { v: 'pet' }]],
      ['어떻게 돌아다녀요?', () => '땅을 누르면 걸어가요. 왼쪽 아래 조이스틱이나 방향키를 써도 돼요. 빨리 가려면 달리기 단추나 시프트 키, 뛰어오르려면 점프 단추나 스페이스 키를 눌러요.', ['마을 지도 보기', 'go', { v: 'town' }]]] },
    build: { name: '음머', job: '목수', look: { z: 1, c: 3, o: 28, h: 30 }, hi: S => { const p = goal(S); return p ? `다음은 ${josa(p.name, '을', '를')} 지을 차례예요. ${S.fund >= p.cost ? '기금이 다 모였어요. 이제 선생님이 지어 주실 거예요!' : `앞으로 ${n(p.cost - S.fund)} 코인이 더 모이면 돼요.`}` : '마을 짓는 일이라면 나에게 물어봐요.'; }, ask: [
      ['기금은 어떻게 모아요?', () => '매점, 꾸미기, 기부로 학급금고에 코인이 들어올 때마다 건설 기금도 그만큼 쌓여요.', ['기부하기', 'donateOpen']],
      ['다음에는 뭘 지어요?', S => { const p = goal(S), r = S.places.filter(x => !on(S, x.id) && (!p || x.id !== p.id)); return `${p ? `${p.name}이 먼저예요. `.replace(/(.)이 먼저/, (m, c) => josa(c, '이', '가') + ' 먼저') : ''}${r.length ? `아직 짓지 않은 곳은 ${r.map(x => x.name).join(', ')}이에요.`.replace(/(.)이에요\.$/, (m, c) => josa(c, '이에요', '예요') + '.') : '나머지는 모두 지었어요!'}`; }, ['마을 지도 보기', 'go', { v: 'town' }]],
      ['우리 집도 고칠 수 있어요?', () => '그럼요. 겉모습뿐 아니라 집 안 가구와 벽지도 바꿀 수 있어요. 사기 전에 마음껏 바꿔 보세요.', ['겉모습 꾸미기', 'go', { v: 'house' }]]] },
    vault: { name: '꿀꿀', job: '금고지기', at: 'vault', look: { z: 11, c: 7, o: 2, h: 5 }, hi: S => `학급금고에 지금 ${n(S.treasury)} 코인이 있어요. 우리 반 모두의 돈이에요.`, ask: [
      ['이 돈은 어디에 써요?', () => '주급, 일급, 미션 코인이 여기에서 나가요. 여러분이 매점이나 꾸미기에 쓴 코인은 다시 여기로 돌아와요.'],
      ['기부하면 어떻게 돼요?', () => '학급금고도 늘고 건설 기금도 늘어요. 누가 얼마를 했는지는 친구들에게 보이지 않아요. 하고 싶은 만큼만 하면 돼요.', ['기부하기', 'donateOpen']],
      ['세금은 왜 내요?', S => S.tax && S.tax.rate ? `모두가 함께 쓰는 것을 만들려고 조금씩 모으는 돈이에요. 주급과 일급에서 ${S.tax.rate}%를 내고, 마을을 짓는 데 보태요.` : '모두가 함께 쓰는 것을 만들려고 조금씩 모으는 돈이에요. 지금 우리 마을은 세금을 걷지 않아요.'],
      ['내 돈은 어디서 봐요?', S => `지금 지갑에 ${n(S.me.wallet)} 코인이 있어요. 언제 들어오고 나갔는지는 용돈 기입장에 있어요.`, ['용돈 기입장 보기', 'go', { v: 'book' }]]] },
    bank: { name: '짤랑', job: '은행 안내원', at: 'bank', look: { z: 0, c: 4, o: 22, f: 1 }, hi: S => S.bank && S.bank.on ? '어서 와요! 여기는 마을 은행이에요. 예금, 적금, 이자가 궁금하면 자세히 알려 줄게요.' : '어서 와요! 지금은 은행 문을 닫았지만, 은행이 어떤 곳인지는 알려 줄 수 있어요.', ask: [
      ['예금이 뭐예요?', S => `쓰지 않을 코인을 맡겨 두는 거예요.${S.bank && S.bank.on ? ` 한 주 동안 그대로 두면 ${S.bank.rate}% 이자가 붙고,` : ''} 언제든 다시 찾을 수 있어요.`, ['예금 자세히 배우기', 'learn', { id: 'bank', k: 0 }]],
      ['적금이 뭐예요?', () => '매주 같은 돈을 모으기로 약속하는 거예요. 끝까지 지키면 보너스를 더 받아요.', ['적금 자세히 배우기', 'learn', { id: 'bank', k: 2 }]],
      ['이자가 뭐예요?', () => '돈을 맡겨 준 고마움으로 은행이 조금 더 주는 돈이에요. 오래 맡길수록 많아져요.', ['이자 자세히 배우기', 'learn', { id: 'bank', k: 1 }]]] },
    shop: { name: '깡총', job: '매점 안내원', at: 'shop', look: { z: 3, c: 6, o: 25, h: 33 }, hi: S => { const k = S.items.filter(i => i.stock > 0).length; return k ? `어서 와요! 오늘은 물건이 ${k}가지 있어요.` : '어서 와요! 지금은 물건이 다 팔렸어요.'; }, ask: [
      ['물건은 어떻게 사요?', () => '물건을 골라 주문하고, 매점 주인 친구에게 가서 받으면 돼요.', ['물건 보기', 'go', { v: 'store' }]],
      ['코인은 언제 나가요?', () => '주문할 때가 아니라 물건을 받을 때 나가요. 받기 전에는 주문을 취소할 수 있어요.'],
      ['매점 주인은 무슨 일을 해요?', S => S.shop ? '바로 여러분 일이에요! 계산대에서 주문을 보고, 물건을 준 다음 물건 줬어요를 눌러요.' : '주문을 받고 물건을 내주는 직업이에요. 직업은 선생님이 정해 줘요.']] },
    gift: { name: '총총', job: '선물 가게 직원', at: 'gift', look: { z: 3, c: 0, o: 2, h: 11, l: 1 }, hi: S => { const b = S.town_.filter(x => x.bday && x.no !== S.me.no); return S.me.bday ? '생일 축하해요! 선물 상자를 열어 볼까요?' : b.length ? `지금 ${b.map(x => x.name || '새 친구').join(', ')} 친구의 생일을 축하하고 있어요!` : '여기는 선물 가게예요. 지금은 생일인 친구가 없어요.'; }, ask: [
      ['선물은 어떻게 해요?', S => `생일인 친구에게 ${n(S.giftMax)} 코인까지 선물할 수 있어요. 한 친구에게 한 번이에요. 비싼 선물보다 마음이 중요해요.`, ['선물 가게 열기', 'go', { v: 'gift' }]],
      ['코인을 선물해도 돼요?', () => '코인은 선물할 수 없어요. 대신 꾸미기 물건을 골라 카드와 함께 보내요.'],
      ['내 생일에는요?', () => '선생님이 생일 축하를 열어 주면 우리 반이 케이크와 축하금을 줘요. 친구들이 보낸 선물은 나와 선생님만 볼 수 있어요.', ['선물 상자 보기', 'go', { v: 'gift' }]]] },
    playground: { name: '끼끼', job: '놀이터 지킴이', at: 'playground', look: { z: 8, c: 2, o: 1, h: 11 }, hi: () => '여기는 놀이터예요. 미끄럼틀, 그네, 시소가 있어요!', ask: [
      ['몸짓은 어떻게 해요?', () => '화면 오른쪽 몸짓 단추로 인사, 춤, 앉기를 하고, 표정 단추로 이모티콘을 띄워요. 여기에서는 신나게 놀기도 할 수 있어요.', ['신나게 놀기', 'pose', { p: 'spin' }]],
      ['친구를 만나려면요?', () => '마을 지도에서 친구 집을 찾아가요. 친구가 접속해 있으면 똑똑 두드리고, 문을 열어 주면 집 안에 들어갈 수 있어요.', ['마을 지도 보기', 'go', { v: 'town' }]]] },
    track: { name: '따각', job: '달리기 코치', at: 'track', look: { z: 6, c: 0, o: 1, h: 4 }, hi: () => '여기는 운동장이에요. 몸 좀 풀어 볼까요?', ask: [
      ['한 바퀴 달리고 싶어요', () => '좋아요! 단추를 누르면 출발선까지 가서 한 바퀴를 달려요.', ['한 바퀴 달리기', 'lap']],
      ['달리기 대회도 해요?', () => '반 친구들과 함께하는 대회는 아직 준비 중이에요. 열리면 내가 제일 먼저 알려 줄게요.']] },
    arcade: { name: '찍찍', job: '게임장지기', at: 'arcade', look: { z: 0, c: 5, o: 1, h: 4 }, hi: () => '여기는 게임장이에요. 게임기를 닦고 있었어요!', ask: [['무슨 게임이 있어요?', () => '게임은 아직 준비 중이에요. 조금만 기다려 줘요.']] },
    quiz: { name: '꼬꼬', job: '퀴즈 진행자', at: 'quiz', look: { z: 9, c: 2, o: 2, l: 4 }, hi: () => '여기는 퀴즈 무대예요. 무대 위에 올라가 봐도 좋아요!', ask: [['퀴즈 대회는 언제 해요?', () => '아직 준비 중이에요. 그때까지 무대에서 춤 연습을 해 봐요.', ['무대에서 춤추기', 'pose', { p: 'dance' }]]] },
    pond: { name: '스르르', job: '연못지기', at: 'pond', look: { z: 5, c: 3, o: 3, h: 2 }, hi: () => '여기는 연못 공원이에요. 오리가 헤엄치는 걸 보며 쉬어 가요.', ask: [['앉아서 쉴래요', () => '좋아요. 숨을 천천히 쉬면서 물결을 봐요.', ['앉아서 쉬기', 'pose', { p: 'sit' }]]] },
    camp: { name: '어흥', job: '캠핑장지기', at: 'camp', look: { z: 2, c: 1, o: 1, h: 10, b: 1 }, hi: () => '여기는 캠핑장이에요. 모닥불이 따뜻하지요?', ask: [['불 쬐어도 돼요?', () => '물론이에요. 진짜 불은 꼭 어른과 함께 써야 해요!', ['불 쬐기', 'pose', { p: 'sit' }]]] },
    library: { name: '매애', job: '사서', at: 'library', look: { z: 7, c: 4, o: 14, f: 1, l: 19 }, hi: () => '여기는 도서관이에요. 마을에서 쓰는 말을 알려 줄게요.', ask: [
      ['학급금고가 뭐예요?', () => '우리 반이 함께 쓰는 돈을 모아 두는 곳이에요. 주급과 일급이 여기에서 나가요.', ['금고로 가기', 'warp', { place: 'vault' }]],
      ['주급과 일급이 뭐예요?', () => '맡은 일을 하고 받는 돈이에요. 주급은 한 주에 한 번 모아서 받고, 일급은 일한 날마다 바로 받아요. 어느 쪽인지는 선생님이 정해요.'],
      ['예금과 적금은 어떻게 달라요?', () => '예금은 넣고 싶을 때 넣고 찾고 싶을 때 찾아요. 적금은 매주 같은 돈을 모으기로 약속해요. 끝까지 지키면 보너스를 더 받아요.'],
      ['용돈 기입장은 왜 써요?', () => '돈이 언제, 왜 들어오고 나갔는지 보면 다음에 더 잘 쓸 수 있어요. 여기서는 저절로 적혀요.', ['용돈 기입장 보기', 'go', { v: 'book' }]]] },
    wheel: { name: '멍멍', job: '관람차 기관사', at: 'wheel', look: { z: 10, c: 4, o: 29, h: 31 }, hi: S => { const k = S.built.length; return `여기는 대관람차예요. 우리가 함께 지은 곳이 벌써 ${k}곳이에요!`; }, ask: [['마을을 한눈에 보고 싶어요', () => '마을 지도를 열면 섬 전체가 보여요. 두 손가락이나 마우스 바퀴로 크기를 바꿀 수 있어요.', ['마을 지도 보기', 'go', { v: 'town' }]]] }
  };
  /* 지금 마을에 나와 있는 주민과 서 있는 곳. 시설을 지어야 그곳 주민이 이사 온다 */
  function list(S) {
    const g = goal(S), out = [];
    for (const id in WHO) { const w = WHO[id]; if (id === 'chief') out.push({ id, place: 'fountain', dx: -2.7 }); else if (id === 'build') out.push(g ? { id, place: g.id, dx: 2.5 } : { id, place: 'fountain', dx: 2.7 }); else if (['vault', 'shop', 'gift', 'bank'].includes(w.at) || on(S, w.at)) out.push({ id, place: w.at, dx: w.at === 'track' ? -4.4 : -2.5 }); }
    const L = out.map(o => ({ ...o, look: WHO[o.id].look, label: `${WHO[o.id].job} ${WHO[o.id].name}` })), t = S.teacher;
    if (t && t.on) { const p = ['vault', 'shop', 'gift', 'bank'].includes(t.place) || on(S, t.place) ? t.place : 'fountain'; L.push({ id: 'teacher', place: p, dx: p === 'fountain' || p === 'track' ? 4.3 : 3, look: t.look, label: t.name, big: 1.9, walk: 1 }); }
    return L;
  }
  /* 선생님: 담임 화면에서 정한 모습과 한마디로 말함 */
  const who = (S, id) => { if (id !== 'teacher') return WHO[id]; const t = S.teacher || { name: '선생님', look: {}, say: '' }, same = q => WHO.chief.ask.find(a => a[0].includes(q)); return { name: t.name, job: '담임', look: t.look, hi: () => t.say || `안녕, ${S.me.name}! 오늘도 즐겁게 지내요.`, ask: [['저 이제 뭐 하면 좋아요?', S => next(S)[0], S => next(S)[1]], same('규칙'), same('벌어요')] }; };
  const at = (S, p) => list(S).filter(o => o.place === p).map(o => o.id);
  /* 말풍선 내용: i 가 없으면 첫인사 */
  function say(S, id, i) { const w = who(S, id), q = w.ask[i]; return { name: w.name, job: w.job, look: w.look, text: q ? q[1](S) : w.hi(S), act: q ? typeof q[2] === 'function' ? q[2](S) : q[2] || null : null, asks: w.ask.map(a => a[0]) }; }
  return { WHO, who, list, at, say };
})();
if (typeof module !== 'undefined') module.exports = Guide;
