// 첫 화면, 이야기 재생, 사무실 틀과 누르기, 새 소식, 기록 옮기기, 새 버전 확인. 방과 승강기는 home.js, 동료와 보관함은 hero.js, 게시판·서재·설정은 book.js, 판 안은 run.js
const img = (n, c = '') => { const a = artOf(n); return `<img class="${c}" src="img/${a}-idle.webp" width="${SPR[a].idle[0]}" height="${SPR[a].idle[1]}" alt="" draggable="false">`; };   // 아직 없는 그림은 비슷한 그림으로
let tab = 'room', pickStage = 0, pickDiff = 0, sub = 'daily', logCh = null;
const M = () => G.M, uniq = l => [...new Set(l)], has = id => M().seenStory.includes(id);
const total = st => Object.values(QS).filter(q => st === undefined || CARDS[q.card]?.st === st).map(q => q.id);
const okCount = ids => ids.filter(i => prog[i]?.last === 'right').length;
const money = (n, k = 'ink') => `<span class="money">${gi('m-' + k)}<b>${fmt(n)}</b></span>`;
const iga = w => w + (tail(w) ? '이' : '가');
const eul = w => w + (tail(w) ? '을' : '를');
// 적 여러 마리를 말로: 현금 해파리 둘과 묵은 재고
function names(l){ const a = uniq(l).filter(k => FOES[k]).map(k => FOES[k].name + (['', '', '\u00a0둘', '\u00a0셋'][l.filter(x => x === k).length] || '')); return a.length === 2 ? `${wa(a[0])} ${a[1]}` : a.join(', '); }

/* 낱말과 뒤따르는 숫자("방어 2", "0 / 4"), 앞말에 기대는 짧은 말("맞힐 때", "할 수")이 두 줄로 갈리지 않게, 화면에 글이 들어올 때 사이를 묶음. "30%에서 120%로"나 "margin(매출총이익률)만 2%"처럼 앞말이 여섯 글자를 넘으면 묶지 않음(묶으면 좁은 칸 밖으로 나감). "첫 턴", "안 자면"처럼 한 글자 낱말은 뒷말과 묶음 */
const TIE = /([가-힣]) (?=\d|(?:때|수|것|줄)(?![가-힣])|때(?=[는마만])|수(?=[는도])|것(?=[은이을도만]))/g;
const tie = new MutationObserver(l => l.forEach(m => { const w = document.createTreeWalker(m.target, NodeFilter.SHOW_TEXT); let n; while (n = w.nextNode()){ if (n.parentNode.id === 'verNo') continue; const t = glue(n.data).replace(TIE, '$1\u00a0').replace(/(에서|\S{6,})\u00a0(?=\d)/g, '$1 ').replace(/(^|[^가-힣])([첫한두세네석안못]) (?=[가-힣])/g, '$1$2\u00a0').replace(/(\d) \/ (?=\d)/g, '$1\u00a0/\u00a0'); if (t !== n.data) n.data = t; } }));
['title','hub','map','room','over','story','pop'].forEach(k => tie.observe($(k), {childList:true, subtree:true}));

/* 과목과 층. 문항이 있는 것만 열림. 마지막에 고른 층과 난이도를 기억함. SICON은 과목 번호 차례의 그림 */
const SICON = ['s-fsa','s-qm','s-eco','s-cf','s-eth','s-eq','s-fi','s-der','s-alt','s-pc'], SUBJ = () => CHAPTERS.filter(c => G.ready(c.id)), floorNo = st => STAGES[st].name.split(' ')[0];   // '1층'
const done12 = () => STAGES.filter(x => M().st['b' + x.id]).length;            // 우두머리를 처리한 층의 수
function setPick(st, d = pickDiff){ pickStage = st; pickDiff = Math.min(d, M().diffs[st]); logCh = null; store.set('pick', [pickStage, pickDiff]); }
function firstPick(){ const p = store.get('pick', null); p && STAGES[p[0]] && G.isOpen(p[0]) ? setPick(p[0], p[1] || 0) : setPick(G.topOf(SUBJ()[0]?.id || 0), 0); }

/* 갈 곳 정하기 */
function route(){
  if (!S) return hub();
  if (S.phase === 'battle' && !S.open && E.settle(S)) save();                 // 연출 중에 닫았던 판
  if (S.phase === 'battle') return toBattle();
  if (S.phase === 'map') return map();
  if (S.phase === 'clear' || S.phase === 'lose') return over();
  if (S.phase === 'event' && S.open){ room(); return ask(); }
  room();
}
function gameGuide(){
  pop('게임 방법', `<div class="game-guide">
    <p>체력이 다하기 전에 지도 맨 위에 있는 우두머리를 쓰러뜨리면 그 층을 통과해요.</p>
    <h3>첫 전투 시작하기</h3>
    <p>사무실에서 <b>올라가기</b> 버튼을 누르세요. 승강기에서 층과 난이도를 고른 뒤 같은 버튼을 한 번 더 누르면 지도가 펼쳐져요. 맨 아래 칸부터 길을 따라 올라가세요.</p>
    <h3>카드로 공격하고 방어하기</h3>
    <p>카드를 고른 뒤 <b>풀기</b> 버튼을 누르세요. 문제를 맞히면 공격 카드로 적에게 피해를 주고, 방어 카드로는 적의 공격을 막아요. 틀리면 기력만 쓰고 카드 효과는 얻지 못해요.</p>
    <p>적 머리 위에 칼과 숫자 6이 보이면 다음 공격의 위력이 6이라는 뜻이에요. 방어력이 4라면 체력은 2만큼만 줄어요.</p>
    <h3>턴 넘기기</h3>
    <p>매 턴 기력을 기본 ${ENERGY}만큼 받아요. 기력이 남아 있으면 카드를 더 쓸 수 있어요. <b>턴 넘기기</b> 버튼을 누르면 적이 행동하고 다음 턴에 기력이 다시 차요.</p>
    <h3>저주 풀기</h3>
    <p>문제를 틀리면 저주 카드가 생길 수 있어요. 손에 든 채 턴을 넘기면 한 장당 체력이 2씩 줄어요. 저주 카드는 기력 없이 쓸 수 있고, 그 문제를 맞히면 저주가 풀리면서 체력을 4 회복해요.</p>
  </div>`);
}

/* 처음 화면 */
function title(){
  show('title'); const l = M().party, old = has('open'), s = SUBJ();
  $('title').innerHTML = `<div class="home" aria-hidden="true"><img class="wall" src="ui/home.webp" alt="">${sky()}<span class="thing t-lift" style="${seat(SPOT.lift)}"><img src="ui/h-lift.webp" alt=""></span>${l.map((h, i) => { const [x, y, z] = STAND[i]; return `<span class="man m${i}" style="left:${x / 10.8}%;bottom:${(2400 - y) / 24}%;height:${610 * z / 24}%">${img(h)}</span>`; }).reverse().join('')}</div>
    <div class="t-main"><h1>개장 전야</h1><p class="t-sub">CFA Level I ${s.reduce((a, c) => a + G.ids[c.id].length, 0)}문항<br>문제를 풀어 우두머리를 쓰러뜨리세요.</p></div>
    <div class="t-act">${S ? '<button class="btn primary" id="cont" type="button">이어서 올라가기</button>' : ''}<button class="btn${S ? '' : ' primary'}" id="go" type="button">${old ? '사무실로' : '시작하기'}</button><div class="title-links"><button class="textbtn" id="howTo" type="button">게임 방법</button>${old ? '' : '<button class="textbtn" id="load" type="button">다른 기기의 기록 가져오기</button>'}</div></div>`;
  $('howTo').onclick = gameGuide;
  if ($('cont')) $('cont').onclick = route; if ($('load')) $('load').onclick = importUI;
  const lit = $('title').querySelector('.home'); drawn(lit, 6000).then(() => lit.classList.add('lit'));   // 그림이 다 오면 방에 불이 켜짐
  $('go').onclick = () => { if (old) return hub(); M().seenStory.push('v2'); story('open', () => hub('room')); };
}

/* 이야기. 말하는 이의 그림은 인물(HEROES)과 이야기 인물(NPC)에서 고름. 그림 파일이 없으면 글만 보여 줌. left: 왼쪽을 보고 선 그림 */
const ACTOR = {}; for (const k in HEROES) ACTOR[HEROES[k].name] = {src:`img/${artOf(k)}-idle.webp`};
for (const k in NPC) ACTOR[NPC[k].name] = {src:`img/npc-${NPC[k].art}.webp`, left:k !== 'me'};
// 자리는 왼쪽과 오른쪽 둘. 마지막으로 말한 두 사람이 마주 섬. '나'는 왼쪽부터, 상대는 오른쪽부터
function seats(l, i){
  const s = [null, null], at = [-1, -1], me = l.some(x => x[0] === '나');
  for (let k = 0; k <= i; k++){ const n = l[k][0]; if (!ACTOR[n]) continue; let p = s.indexOf(n); if (p < 0){ const w = n === '나' || !me ? 0 : 1; p = !s[w] ? w : !s[1 - w] ? 1 - w : at[0] < at[1] ? 0 : 1; s[p] = n; } at[p] = k; }
  return s;
}
// 장면마다의 배경. 층에서 벌어지는 장면은 그 층의 그림
const PLACES = [['office', /^(open|lose\d|join_|saga_)/], ['bg-lift', /^act\d/], ['bg-t12', /^end/], ['bg-rest', /^mid/], ['bg-shop', /^shop/]];
const placeOf = id => { const m = /^(in|boss|out)(\d+)$/.exec(id); return m ? STAGES[m[2]].bg : (PLACES.find(p => p[1].test(id)) || ['bg-t1'])[0]; };
const seen = id => { if (!has(id)) M().seenStory.push(id); M().trig = M().trig.filter(x => x !== id); };
// 이야기 글: 두 줄이 될 글은 문장과 문장 사이, 없으면 쉼표 뒤에서 나눔. 그럴 자리도 없으면 CSS가 두 줄의 길이를 맞춤
function sayLine(el, t){
  el.textContent = t; const W = el.clientWidth, n = el.firstChild, g = document.createRange(), x = i => { g.setStart(n, 0); g.setEnd(n, i); return g.getBoundingClientRect().width; }; if (!n) return; el.style.whiteSpace = 'nowrap'; const all = x(t.length); let at = 0, gap = 1e9;
  if (all > W) for (const re of [/[.!?]["']? /g, /, /g]) if (!at) for (const m of t.matchAll(re)){ const k = m.index + m[0].length - 1, a = x(k), b = all - x(k + 1), d = Math.abs(a - b); if (Math.max(a, b) <= W && Math.min(a, b) >= Math.max(a, b) * .4 && d < gap){ at = k; gap = d; } }
  el.style.whiteSpace = ''; if (at) el.replaceChildren(t.slice(0, at), document.createElement('br'), t.slice(at + 1));
}
// id는 장면 이름이나 줄 목록. again: 다시 보기. o.stop·o.label: 여러 장면을 이어 볼 때 한꺼번에 끝내는 단추
function story(id, then, again, o = {}){
  const at0 = Array.isArray(id) ? '' : id, l = (at0 ? STORY[id] : id)?.map(([n, t]) => [n, fillStory(at0, t, M().seenStory)]), d = $('story'); if (!l) return then && then();
  if (!again && !Array.isArray(id)){ seen(id); save(); }
  const solo = uniq(l.map(x => x[0]).filter(n => ACTOR[n])), at = ['', ''], pair = /^boss\d/.test(at0) ? chiefs(STAGES[at0.slice(4)]) : []; let i = 0; solo.forEach(n => { new Image().src = ACTOR[n].src; });
  d.style.setProperty('--bg', `url(img/${o.bg || placeOf(id)}.webp)`);
  d.innerHTML = `<div class="st-art${solo.length === 1 ? ' solo' : ''}"><span class="st-l"></span><span class="st-r"></span>${pair.length ? `<div class="st-foes">${pair.map(k => img(FOES[k].art)).join('')}</div>` : ''}${gi('m-note', 'st-note')}</div><div class="st-box"><p class="st-who"></p><p class="st-t"></p><p class="st-next" aria-hidden="true"><span></span>${eu('u-next')}</p></div>${o.stop ? `<button type="button" class="textbtn st-stop" data-stop>${o.label}</button>` : ''}<button type="button" class="textbtn st-skip" data-skip>건너뛰기</button><button type="button" class="st-go" aria-label="다음"></button>`;
  const q = c => d.querySelector(c), end = f => { d.hidden = true; $('app').inert = false; d.onclick = null; f && f(); };
  const draw = () => {
    const [n, t] = l[i]; seats(l, i).forEach((a, p) => { const el = q(p ? '.st-r' : '.st-l'); if (a && at[p] !== a){ at[p] = a; el.innerHTML = `<img src="${ACTOR[a].src}" alt="" decoding="sync" class="${solo.length > 1 && !!ACTOR[a].left === !p ? 'flip' : ''}" onerror="this.remove()">`; } el.classList.toggle('on', !!a && a === n); });
    if (pair.length){ const hit = w => w.map(x => t.toLowerCase().includes(x.toLowerCase())), lit = [hit(['푸른', '붉은']), hit(pair.map(k => FOES[k].name))].find(x => x[0] !== x[1]); q('.st-art').classList.toggle('st-duel', !n); d.querySelectorAll('.st-foes img').forEach((x, p) => x.classList.toggle('off', !!lit && !lit[p])); }   // 우두머리 한 쌍은 아무도 말하지 않는 줄에 나오고, 한쪽만 다루는 줄에서는 그쪽만 밝음
    q('.st-note').style.display = n === '쪽지' ? '' : 'none'; q('.st-who').textContent = n; sayLine(q('.st-t'), t); q('.st-t').classList.remove('new'); void q('.st-t').offsetWidth; q('.st-t').classList.add('new'); q('.st-next span').textContent = `${i + 1} / ${l.length}`; q('.st-go').focus({preventScroll:true});
  };
  d.hidden = false; $('app').inert = true; draw();
  d.onclick = e => { if (e.target.closest('[data-skip]')) return end(then); if (e.target.closest('[data-stop]')) return end(o.stop); sfx.card(); ++i >= l.length ? end(then) : draw(); };
}
/* 층의 장면은 과목 차례와 상관없이 처음 겪을 때 한 번 나옴. 지난 층의 수에 따라 바뀌는 시각과 빈칸은 fillStory가 채움 */
const canTell = id => !!STORY[id] && !has(id), once = (id, then) => canTell(id) ? story(id, then) : then();
// 난로 대화: 함께 간 두 사람의 대화를 한 번에 하나씩
function camp(then){
  const i = CAMP.findIndex((c, k) => !M().camp.includes(k) && c.of.every(h => S.party.includes(h))); if (i < 0) return then();
  M().camp.push(i); save(); story(CAMP[i].l, then, 0, {bg:'bg-rest'});
}

/* 사무실. 방(room)의 물건을 누르면 들어감: stage 승강기, hero 동료, bag 보관함, log 게시판·서재·설정 */
const ROOMS = {hero:'동료', bag:'보관함'}, logName = () => ({daily:'게시판', set:'설정'})[sub] || '서재';
function hub(t){
  if (stale && reopen(t || tab)) return;
  if (t === 'desk'){ t = 'room'; decor = true; } const was = $('hub').hidden ? '' : tab, top = $('hubMain').scrollTop; if (t) tab = t; if (S && tab === 'stage' && was !== tab) setPick(S.stage, S.diff); if (tab !== 'room') decor = false;
  G.today(); news.push(...G.unlock().traits); save(); show('hub'); $('hub').dataset.tab = tab; const inn = tab === 'room';
  const days = G.passInfo(chOf(pickStage)).days, ink = `<span class="plate">${gi('m-ink')}<b>${fmt(M().ink)}</b></span>`;
  $('hubTop').innerHTML = inn ? `<button type="button" class="plate" data-exam>${eu('u-cal')}<b>${days === null ? '시험일 정하기' : days < 0 ? '시험일 다시 정하기' : days ? `D-${days}` : '오늘이 시험일'}</b></button><i></i>${ink}<button type="button" class="iconbtn" data-guide aria-label="게임 방법">${eu("u-help")}</button><button type="button" class="iconbtn" data-sub="set" aria-label="설정">${eu('u-set')}</button>` : `<button type="button" class="iconbtn" data-tab="room" aria-label="사무실로">${eu('u-back')}</button>${tab === 'stage' ? '' : `<h1>${ROOMS[tab] || logName()}</h1>`}<i></i>${tab === 'stage' ? '' : ink}`;
  $('hubMain').innerHTML = ({room:vRoom, stage:vLift, hero:vHero, bag:vBag, log:vLog})[tab](); $('hubMain').scrollTop = was === tab && !t ? top : 0;
  if (was && was !== tab && tab !== 'stage') appear($('hub'));
  if (was !== tab && !calm()){ const el = document.querySelector('.lift'); if (el){ el.classList.add('shut'); void el.offsetWidth; drawn(el).then(() => setTimeout(() => { el.classList.remove('shut'); sfx.ding(); }, 60)); } }
  spare(warm); greet();
}
// 사연은 3, 6, 9레벨에 하나씩. 이야기가 있는 것까지만
const SAGA = [3,6,9], sagasOf = h => SAGA.filter((_, i) => STORY[`saga_${h}_${i + 1}`]), sagaNew = h => sagasOf(h).filter(l => M().heroes[h].lv >= l).length > (M().saga[h] || 0);
// 함께 가는 동료의 빈 장비 칸(w 무기, a 장신구)에 끼울 것이 보관함에 있음
const bare = (h, s) => M().party.includes(h) && !G.find(M().heroes[h][s]) && M().inv.some(x => !G.wornBy(x.u) && (s === 'w' ? x.k === 'w-' + h : !G.isW(x.k)));
const todo = h => G.open(h) && (G.openSkill(h) >= 0 || G.promoteInfo(h)?.ok || G.freeTrait(h) >= 0 || sagaNew(h) || bare(h, 'w') || bare(h, 'a'));   // 이 동료에게 할 일이 남음
/* 사무실에 들어올 때 한 번씩: 새 소식, 넷째·여덟째·마지막 층을 끝낸 뒤의 장면, 새 동료의 합류 장면, 새 특성 */
let news = [];
const ACTS = [[4, 'act1'], [8, 'act2'], [12, 'end']];                          // 처리한 층의 수와 그때 나오는 장면
const traitPic = t => anyIcon(TRAIT_PIC[t] || 't-' + TRAITS[t].k), traitLine = t => `<li>${traitPic(t)}<span><b>${TRAITS[t].name}</b><br><small>${TRAITS[t].text}</small></span></li>`;
function greet(){
  if (!$('story').hidden || $('pop').open) return;
  if (!has('v2')){ M().seenStory.push('v2'); save(); if (has('open') || M().st.runs || S) return newsDlg(); }   // 1.0을 하던 사람에게만 한 번. 처음 온 사람은 표시만 남김
  const act = !S && ACTS.find(([n, id]) => done12() >= n && canTell(id)); if (act) return story(act[1], () => hub());
  // 조건이 없는 새 동료(청소부, 조리장)는 끝난 판이 하나라도 있으면. 한 번에 셋까지만 이어 보여 주고 나머지는 다음 판이 끝나거나 날이 바뀐 뒤에
  const j = Object.keys(HEROES).filter(h => STORY['join_' + h] && !has('join_' + h) && (HEROES[h].need ? G.open(h) : M().st.runs > (S ? 1 : 0))).sort((a, b) => !!HEROES[a].need - !!HEROES[b].need);
  const at = `joined${M().st.runs}-${M().days}`; if (j.length && !has(at)){ M().seenStory.push(at); return joinTell(j.slice(0, 3)); }
  if (news.length){ const l = news; news = []; pop(`새 특성 ${l.length}개`, `${l.length > 3 ? `<ul class="t-new">${l.map(t => `<li><span class="cell">${traitPic(t)}</span><b>${TRAITS[t].name}</b></li>`).join('')}</ul>` : `<ul class="rows">${l.map(traitLine).join('')}</ul>`}<p class="hint">동료 화면에서 선택 특성을 장착하세요.</p>`); }
}
// 아직 합류 장면을 못 본 동료(조건이 없는 청소부와 조리장)를 먼저 데려가면 그 장면부터 보여 줌
const meetFirst = (h, then) => once('join_' + h, then);
function joinTell(l){
  const q = [...l], end = () => { l.forEach(h => seen('join_' + h)); save(); heroSel = null; toast(l.length > 2 ? `동료 ${l.length}명 합류` : `${l.map(h => HEROES[h].name).join(', ')} 합류`); hub('hero'); };
  const next = () => { const h = q.shift(); h ? story('join_' + h, next, 0, q.length ? {label:'모두 건너뛰기', stop:end} : {}) : end(); }; next();
}
// 새 소식: 1.0을 하던 사람이 2.0을 처음 열 때 한 번. 옛 메뉴가 방의 어느 물건으로 옮겨 갔는지도 함께
function newsDlg(){
  const n = SUBJ().reduce((a, c) => a + G.ids[c.id].length, 0), at = [['lift','승강기','층과 난이도'],['board','게시판','의뢰, 목표, 업적'],['shelf','서재','단원, 오답, 이야기'],['cabinet','보관함','장비와 소모품']];
  pop('새로 생긴 것', `<ul class="nw">${[['12', '열두 층', '과목별로 층을 나눴어요.'], ['10', '열 과목', `모두 ${n}문항`]].map(([k, b, t]) => `<li><b>${k}</b><span>${b}<small>${t}</small></span></li>`).join('')}</ul><p class="nw-say">사무실에서 물건을 누르면 해당 메뉴가 열려요.</p><ul class="tour">${at.map(([k, n, t]) => `<li><img src="ui/h-${k}.webp" alt=""><b>${n}</b><small>${t}</small></li>`).join('')}</ul>`, '둘러보기');
  $('pop').addEventListener('close', toHub, {once:true});
}
function toHub(){ if (!$('hub').hidden) hub(); }   // 안내 창이 닫힌 뒤. 그 사이 판이 시작됐으면 그대로 둠
const leave = () => { if (tab === 'bag') M().inv.forEach(x => x.n = 0); };
$('hubTop').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if ('guide' in d) return gameGuide(); if ('exam' in d) return examDlg(); sfx.card(); if (d.sub){ sub = d.sub; return hub('log'); } heroSel = null; leave(); hub(d.tab); };

async function exportUI(){ const code = await packCode({v:1, meta:M(), prog, run:S}); const b = pop('기록 코드', `<p>아래 코드를 복사한 뒤 다른 기기에서 기록 가져오기를 열고 붙여 넣으세요.</p><textarea readonly rows="6" aria-label="기록 코드">${code}</textarea>`, '복사', async () => { try { await navigator.clipboard.writeText(code); toast('복사 완료'); } catch(e){ toast('코드를 길게 눌러 직접 복사하세요.'); exportUI(); } }, '닫기'); b.querySelector('textarea').onclick = e => e.target.select(); }
function importUI(){ const b = pop('기록 가져오기', '<p>가져오면 이 기기의 기존 기록을 덮어써요.</p><textarea rows="6" aria-label="기록 코드" placeholder="CF1로 시작하는 코드"></textarea><p class="err" role="alert"></p><div class="acts"><button type="button" class="btn primary" data-load>가져오기</button></div>', '닫기');
  b.onclick = async e => { if (!e.target.closest('[data-load]')) return; const bad = () => b.querySelector('.err').textContent = '코드를 읽을 수 없어요. 전체를 다시 복사해 주세요.';
    const code = b.querySelector('textarea').value; if (!code.trim()) return b.querySelector('.err').textContent = '다른 기기에서 만든 코드를 붙여 넣으세요.';
    let o; try { o = await unpackCode(code); } catch(x){ return bad(); }
    // 가져온 기록으로 사무실을 한 번 그려 본 뒤에만 저장함. 그리지 못하면 있던 기록으로 되돌림
    const old = JSON.stringify([M(), prog, S, store.get('pick', null)]), left = kept, back = $('title').hidden ? hub : title, put = (m, p, s, k) => { prog = Object.fromEntries(Object.entries(p).filter(([, v]) => isObj(v) && Number.isFinite(v.right) && Number.isFinite(v.wrong))); boot(m); S = s ? E.fixRun(s) : null; heroSel = null; store.set('pick', k); firstPick(); };
    try { kept = null; put(o.meta, o.prog, o.run, null); for (const t of ['stage', 'hero', 'bag', 'log', 'room']) hub(t); } catch(x){ kept = left; news = []; put(...JSON.parse(old)); save(); back(); return bad(); }
    save(); $('pop').close(); toast('기록을 가져왔어요.'); hub('room'); }; }
$('hubMain').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, redo = () => { save(); hub(); };
  if (d.man) return chat(d.man, b); if (d.tab){ sfx.card(); heroSel = null; return hub(d.tab); } if (d.fix) return fixDlg(d.fix); if (d.goals){ sub = 'daily'; logCh = +d.goals; sfx.card(); return hub('log'); } if (d.steps) return stepDlg(+d.steps);
  if (d.a === 'lift') return toLift(); if (d.a === 'fix' || d.a === 'fixed'){ decor = d.a === 'fix'; sfx.stamp(); return hub(); }
  if (d.a === 'cont') return route(); if (d.a === 'again') return location.reload(); if (d.a === 'start') return startRun(); if (d.a === 'export') return exportUI(); if (d.a === 'import') return importUI();
  if (d.stage) return +d.stage === pickStage ? 0 : ride(+d.stage); if (d.diff){ setPick(pickStage, +d.diff); sfx.stamp(); document.querySelector('.lever')?.style.setProperty('--d', pickDiff); return calm() ? redo() : setTimeout(redo, 170); }
  if (d.trait) return pickTrait(heroSel, +d.trait); if ('guide' in d) return gameGuide(); if ('exam' in d) return examDlg(); if ('ver' in d) return checkNew(b);
  if (d.claim){ const r = G.claimGoal(+d.claim); if (r){ sfx.win(); redo(); r.gear ? gearDlg(r.gear) : toast(`잉크 ${r.ink} 획득`); } return; }
  if (d.slot) return partyDlg(+d.slot); if (d.hero){ heroSel = d.hero; hub(); $('hubMain').scrollTop = 0; return; }
  if (d.join) { const l = M().party, bb = first(pop('누구와 바꿀까', `<div class="slots">${l.map((h, i) => heroRow(h, `data-i="${i}"`, {duo:duoNames(l.map((x, k) => k === i ? d.join : x))})).join('')}</div>`)); bb.onclick = x => { const t = x.target.closest('[data-i]'); if (!t) return; $('pop').close(); meetFirst(d.join, () => { l[+t.dataset.i] = d.join; redo(); }); }; return; }
  if (d.slotgear) return pickGear(heroSel, d.slotgear);
  if (d.gear) return gearDlg(G.find(+d.gear));
  if (d.sub){ sub = d.sub; sfx.card(); return hub('log'); } if (d.lc) return turnSub(d.lc); if ('subs' in d) return subDlg(); if (d.ach){ const n = G.claimAch(d.ach); if (n){ sfx.win(); toast(`잉크 ${n} 획득`); } return redo(); }
  if (d.day){ const r = G.claimDaily(+d.day); if (r){ sfx.win(); toast(`잉크 ${r.ink} 획득`); } return redo(); } if ('dayall' in d){ const it = G.claimAll(); if (it){ sfx.win(); redo(); gearDlg(it); } else toast('의뢰 셋의 잉크를 다 받으면 고급 이상 장비 1개'); return; }
  if (d.unit) return unitDlg(d.unit); if (d.again) return retry(d.again); if (d.q) return review(d.q); if (d.story) return story(d.story, null, 1); if (d.camp) return story(CAMP[+d.camp].l, null, 1, {bg:'bg-rest'});
};

/* 새 버전. BUILD는 이 화면이 몇 번째 판인지(sw.py가 sw.js와 함께 고침). 저장된 판 번호는 서비스 워커가 만든 저장소 이름 cfacard-N.
   같은 주소를 쓰는 다른 게임의 저장소는 이름이 달라 건드리지 않음. 새 판이 자리를 잡으면 처음 화면과 사무실에서는 한 번 다시 열고, 판 안에서는 알림만 띄웠다가 사무실로 나올 때 다시 엶 */
const APP = '3.1', BUILD = 5, SW = navigator.serviceWorker, tabMem = {get(k){ try { return sessionStorage.getItem(k); } catch(e){ return null; } }, set(k, v){ try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); return true; } catch(e){ return false; } }};
let stale = 0, asked = Date.now();
const savedNo = async () => { try { return Math.min(...(await caches.keys()).map(k => +(/^cfacard-(\d+)$/.exec(k) || [])[1]).filter(Boolean)); } catch(e){ return 0; } };
async function askNo(){ const n = await savedNo(); if ($('verNo')) $('verNo').textContent = n > 0 && n < Infinity ? n : '없음'; }
const idle = () => (!$('title').hidden || !$('hub').hidden) && $('story').hidden && $('sheet').hidden && !$('pop').open;
// 이 판 때문에 다시 열었다는 것을 적어 둘 수 없으면 끝없이 다시 열릴 수 있어 그대로 둠
function reopen(t){ if (!tabMem.set('cfNew', stale)){ stale = 0; return false; } tabMem.set('cfBack', JSON.stringify([t, sub])); save(); location.reload(); return true; }
async function newRuled(){
  const n = await savedNo(); if ($('verNo')){ askNo(); if (n === BUILD) $('verMsg').textContent = '최신 버전이에요.'; }
  if (!(n > BUILD && n < Infinity) || tabMem.get('cfNew') === String(n)) return;      // 이 화면이 이미 새 판이거나, 이 판 때문에 한 번 다시 연 뒤
  stale = n; if (!idle() || !reopen($('title').hidden ? tab : '')) toast('새 버전이 나왔어요.');
}
// 새 판이 있는지 물어봄. null 저장된 판 없음, off 연결 끊김, new 받는 중, same 최신
async function lookNew(){ asked = Date.now(); try { const r = await SW?.getRegistration(); if (!r) return null; await r.update(); return r.installing || r.waiting ? 'new' : 'same'; } catch(e){ return 'off'; } }
async function checkNew(b){
  const say = t => { if ($('verMsg')) $('verMsg').textContent = t; }; b.disabled = true; say('확인하는 중.'); const r = await lookNew(); b.disabled = false; askNo();
  say(r === null ? '이 브라우저에서는 게임을 열 때마다 새로 내려받아요.' : r === 'off' ? '연결이 끊겼어요. 잠시 후 다시 시도하세요.' : r === 'new' ? '새 버전을 내려받는 중이에요. 다운로드가 끝나면 자동으로 적용돼요.' : '최신 버전이에요.');
}
if (SW){
  // 창이 열려 있어 미뤘다면 그 창을 닫을 때 바로 다시 엶
  $('pop').addEventListener('close', () => { if (stale && idle()) reopen($('title').hidden ? tab : ''); });
  // 넘겨받았다는 신호는 옛 저장본을 지우기 전에 옴. 다 지워 자리를 잡은 뒤에 몇 번째 판인지 봄. 넘겨받으면 미리 불러 둔 아이콘을 브라우저가 버리므로 다시 불러 둠
  SW.addEventListener('controllerchange', () => { icoWarm(); const w = SW.controller; if (!w || w.state === 'activated') return newRuled(); w.addEventListener('statechange', () => { if (w.state === 'activated') newRuled(); }); });
  newRuled(); setTimeout(lookNew, 4000);
  SW.addEventListener('message', e => { if (e.data === 'cfacard?') e.ports[0]?.postMessage(BUILD); }); SW.startMessages?.();   // 새 서비스 워커가 옛 화면을 가려낼 때 물어봄
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - asked > 6e5) lookNew(); });
}

firstPick();
const back = JSON.parse(tabMem.get('cfBack') || 'null'); tabMem.set('cfBack', null); if (back){ sub = back[1]; toast('새 버전으로 바꿨음'); }
S && S.open ? route() : back?.[0] ? hub(back[0]) : title();
icoWarm();
