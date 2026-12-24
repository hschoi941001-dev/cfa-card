// 판 밖의 화면(승강기, 동료, 보관함, 내 자리, 기록)과 판 안의 지도·보상·상점·난로·사건, 이야기 재생, 새 버전 확인
const img = (n, c = '') => { const a = artOf(n); return `<img class="${c}" src="img/${a}-idle.webp" width="${SPR[a].idle[0]}" height="${SPR[a].idle[1]}" alt="" draggable="false">`; };   // 아직 없는 그림은 비슷한 그림으로
let tab = 'stage', pickStage = 0, pickDiff = 0, sub = 'daily', logCh = null;
const M = () => G.M, uniq = l => [...new Set(l)], has = id => M().seenStory.includes(id);
const total = st => Object.values(QS).filter(q => st === undefined || CARDS[q.card]?.st === st).map(q => q.id);
const okCount = ids => ids.filter(i => prog[i]?.last === 'right').length;
const money = (n, k = 'ink') => `<span class="money">${gi('m-' + k)}<b>${fmt(n)}</b></span>`;
const iga = w => w + (tail(w) ? '이' : '가');
// 적 여러 마리를 말로: 현금 해파리 둘과 묵은 재고
function names(l){ const a = uniq(l).filter(k => FOES[k]).map(k => FOES[k].name + (['', '', ' 둘', ' 셋'][l.filter(x => x === k).length] || '')); return a.length === 2 ? `${wa(a[0])} ${a[1]}` : a.join(', '); }

/* 낱말과 뒤따르는 숫자("방어 2", "0 / 4"), 앞말에 기대는 짧은 말("맞힐 때", "할 수")이 두 줄로 갈리지 않게, 화면에 글이 들어올 때 사이를 묶음. "30%에서 120%로"는 길어서 묶지 않음. "첫 턴", "안 자면"처럼 한 글자 낱말은 뒷말과 묶음 */
const TIE = /([가-힣]) (?=\d|(?:때|수|것|줄)(?![가-힣])|때(?=[는마만])|수(?=[는도])|것(?=[은이을도만]))/g;
const tie = new MutationObserver(l => l.forEach(m => { const w = document.createTreeWalker(m.target, NodeFilter.SHOW_TEXT); let n; while (n = w.nextNode()){ if (n.parentNode.id === 'verNo') continue; const t = glue(n.data).replace(TIE, '$1\u00a0').replace(/에서\u00a0(?=\d)/g, '에서 ').replace(/(^|[^가-힣])([첫한두세네석안못]) (?=[가-힣])/g, '$1$2\u00a0').replace(/(\d) \/ (?=\d)/g, '$1\u00a0/\u00a0'); if (t !== n.data) n.data = t; } }));
['title','hub','map','room','over','story','pop'].forEach(k => tie.observe($(k), {childList:true, subtree:true}));

/* 과목과 층. 문항이 있는 것만 열림. 마지막에 고른 층과 난이도를 기억함 */
const SUBJ = () => CHAPTERS.filter(c => G.ready(c.id)), floorNo = st => STAGES[st].name.split(' ')[0];   // '1층'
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
/* 처음 화면 */
function title(){
  show('title'); const l = M().party, old = has('open'), s = SUBJ();
  $('title').innerHTML = `<div class="t-stage" aria-hidden="true">${l.map(k => img(k)).join('')}</div>
    <div class="t-main"><h1>개장 전야</h1><p class="t-sub">CFA Level I 문제로 싸우는 새벽의 분석실.<br>${s.map(c => eng(c.sub)).join(', ')} ${s.reduce((a, c) => a + G.ids[c.id].length, 0)}문항.</p></div>
    <div class="t-act">${S ? '<button class="btn primary" id="cont" type="button">이어서 올라가기</button>' : ''}<button class="btn${S ? '' : ' primary'}" id="go" type="button">${old ? '사무실로' : '시작하기'}</button>${old ? '' : '<button class="textbtn" id="load" type="button">다른 기기의 기록 가져오기</button>'}</div>`;
  if ($('cont')) $('cont').onclick = route; if ($('load')) $('load').onclick = importUI;
  $('go').onclick = () => old ? hub() : story('open', () => hub('stage'));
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
const PLACES = [['office', /^(open|lose|join_)/], ['bg-rest', /^mid/], ['bg-shop', /^shop/]];
const placeOf = id => { const m = /^(in|boss|out)(\d+)$/.exec(id); return m ? STAGES[m[2]].bg : (PLACES.find(p => p[1].test(id)) || ['bg-t1'])[0]; };
const seen = id => { if (!has(id)) M().seenStory.push(id); M().trig = M().trig.filter(x => x !== id); };
// id는 장면 이름이나 줄 목록. again: 다시 보기. o.stop·o.label: 여러 장면을 이어 볼 때 한꺼번에 끝내는 단추
// 이야기 글: 두 줄이 될 글은 문장과 문장 사이, 없으면 쉼표 뒤에서 나눔. 그럴 자리도 없으면 CSS가 두 줄의 길이를 맞춤
function talk(el, t){
  el.textContent = t; const W = el.clientWidth, n = el.firstChild, g = document.createRange(), x = i => { g.setStart(n, 0); g.setEnd(n, i); return g.getBoundingClientRect().width; }; el.style.whiteSpace = 'nowrap'; const all = x(t.length); let at = 0, gap = 1e9;
  if (all > W) for (const re of [/[.!?]["']? /g, /, /g]) if (!at) for (const m of t.matchAll(re)){ const k = m.index + m[0].length - 1, a = x(k), b = all - x(k + 1), d = Math.abs(a - b); if (Math.max(a, b) <= W && Math.min(a, b) >= Math.max(a, b) * .4 && d < gap){ at = k; gap = d; } }
  el.style.whiteSpace = ''; if (at) el.replaceChildren(t.slice(0, at), document.createElement('br'), t.slice(at + 1));
}
function story(id, then, again, o = {}){
  const l = Array.isArray(id) ? id : STORY[id], d = $('story'); if (!l) return then && then();
  if (!again && !Array.isArray(id)){ seen(id); save(); }
  const solo = uniq(l.map(x => x[0]).filter(n => ACTOR[n])), at = ['', '']; let i = 0; solo.forEach(n => { new Image().src = ACTOR[n].src; });
  d.style.setProperty('--bg', `url(img/${o.bg || placeOf(id)}.webp)`);
  d.innerHTML = `<div class="st-art${solo.length === 1 ? ' solo' : ''}"><span class="st-l"></span><span class="st-r"></span>${gi('m-note', 'st-note')}</div><div class="st-box"><p class="st-who"></p><p class="st-t"></p><p class="st-next" aria-hidden="true"></p></div>${o.stop ? `<button type="button" class="textbtn st-stop" data-stop>${o.label}</button>` : ''}<button type="button" class="textbtn st-skip" data-skip>건너뛰기</button><button type="button" class="st-go" aria-label="다음"></button>`;
  const q = c => d.querySelector(c), end = f => { d.hidden = true; $('app').inert = false; d.onclick = null; f && f(); };
  const draw = () => {
    const [n, t] = l[i]; seats(l, i).forEach((a, p) => { const el = q(p ? '.st-r' : '.st-l'); if (a && at[p] !== a){ at[p] = a; el.innerHTML = `<img src="${ACTOR[a].src}" alt="" decoding="sync" class="${solo.length > 1 && !!ACTOR[a].left === !p ? 'flip' : ''}" onerror="this.remove()">`; } el.classList.toggle('on', !!a && a === n); });
    q('.st-note').style.display = n === '쪽지' ? '' : 'none'; q('.st-who').textContent = n; talk(q('.st-t'), t); q('.st-next').textContent = `${i + 1} / ${l.length}`; q('.st-go').focus({preventScroll:true});
  };
  d.hidden = false; $('app').inert = true; draw();
  d.onclick = e => { if (e.target.closest('[data-skip]')) return end(then); if (e.target.closest('[data-stop]')) return end(o.stop); sfx.card(); ++i >= l.length ? end(then) : draw(); };
}
/* 과목 순서를 안 지켜도 이야기가 꼬이지 않게: 다음 장은 앞 장의 열린 층을 끝까지 본 뒤에만 나옴. 그전에 지나친 장면은 M.trig에 적어 두고 나중에 차례대로 이어 봄 */
const chapOf = id => { const m = /^(in|mid|boss|out|shop)(\d+)$/.exec(id); return !m ? -1 : m[1] === 'shop' ? +m[2] : chOf(+m[2]); };
const chapOpen = ch => ch < 1 || has('out' + CHAPTERS[ch - 1].st.filter(G.made).at(-1));
const orderOf = id => { const [, k, n] = /^([a-z]+)(\d+)$/.exec(id); return chapOf(id) * 1000 + (k === 'shop' ? 0 : G.nth(+n)) * 10 + ['in','shop','mid','boss','out'].indexOf(k); };
const owed = () => M().trig.filter(id => STORY[id] && !has(id) && chapOf(id) >= 0).sort((a, b) => orderOf(a) - orderOf(b));
const due = () => owed().filter(id => chapOpen(chapOf(id)));
const canTell = id => { const ch = chapOf(id); return !!STORY[id] && !has(id) && (ch < 0 || chapOpen(ch) && !owed().some(x => chapOf(x) === ch)); };
function once(id, then){
  if (canTell(id)) return story(id, then);
  if (STORY[id] && !has(id) && !M().trig.includes(id)){ M().trig.push(id); save(); } then();
}
function tellDue(then){ const l = due(); l.length ? story(l[0], () => tellDue(then), 0, l.length > 1 ? {label:'그만 보기', stop:then} : {}) : then(); }
// 난로 대화: 함께 간 두 사람의 대화를 한 번에 하나씩
function camp(then){
  const i = CAMP.findIndex((c, k) => !M().camp.includes(k) && c.of.every(h => S.party.includes(h))); if (i < 0) return then();
  M().camp.push(i); save(); story(CAMP[i].l, then, 0, {bg:'bg-rest'});
}

/* 사무실(허브) */
const TABS = [['stage','승강기','n-battle'],['hero','동료','a-badge'],['bag','보관함','n-chest'],['desk','내 자리','r-lamp'],['log','기록','a-memo']];
function hub(t){
  if (stale && reopen(t || tab)) return;
  if (t) tab = t; G.today(); news.push(...G.unlock().traits); save(); show('hub'); const dot = {log:G.readyCount() || due().length, hero:Object.keys(HEROES).some(todo), bag:M().inv.some(x => x.n)};
  $('hubTop').innerHTML = `<b class="logo">개장 전야</b>${money(M().ink)}<button class="iconbtn" data-sound type="button"></button>`; paintSound();
  $('nav').innerHTML = TABS.map(([k, name, i]) => `<button type="button" data-tab="${k}" ${k === tab ? 'aria-current="page"' : ''}>${gi(i)}<span>${name}</span>${dot[k] ? '<i class="dot"></i>' : ''}</button>`).join('');
  $('hubMain').innerHTML = ({stage:vStage, hero:vHero, bag:vBag, desk:vDesk, log:vLog})[tab](); greet();
}
// 사연은 3, 6, 9레벨에 하나씩. 이야기가 있는 것까지만
const SAGA = [3,6,9], sagasOf = h => SAGA.filter((_, i) => STORY[`saga_${h}_${i + 1}`]), sagaNew = h => sagasOf(h).filter(l => M().heroes[h].lv >= l).length > (M().saga[h] || 0);
const todo = h => G.open(h) && (G.openSkill(h) >= 0 || G.promoteInfo(h)?.ok || G.freeTrait(h) >= 0 || sagaNew(h));   // 이 동료에게 할 일이 남음
/* 사무실에 들어올 때 한 번씩: 새 동료의 합류 장면, 밀린 이야기, 새 특성 */
let news = [];
const traitLine = t => `<li>${gi('t-' + TRAITS[t].k)}<span><b>${TRAITS[t].name}</b><br><small>${TRAITS[t].text}</small></span></li>`;
function greet(){
  if (!$('story').hidden || $('pop').open) return;
  // 조건이 없는 새 동료(청소부, 조리장)는 끝난 판이 하나라도 있으면. 한 번에 셋까지만 이어 보여 주고 나머지는 다음 판이 끝난 뒤에
  const j = Object.keys(HEROES).filter(h => STORY['join_' + h] && !has('join_' + h) && (HEROES[h].need ? G.open(h) : M().st.runs > (S ? 1 : 0))).sort((a, b) => !!HEROES[a].need - !!HEROES[b].need);
  const at = 'joined' + M().st.runs; if (j.length && !has(at)){ M().seenStory.push(at); return joinTell(j.slice(0, 3)); }
  const w = due(), ch = w.length && Math.max(...w.map(chapOf));
  if (w.length && !has('due' + ch)){ M().seenStory.push('due' + ch); save(); return pop(`밀린 이야기 ${w.length}개`, `<p>${ch}장을 끝내서 ${ch + 1}장 이야기를 볼 수 있어요.</p><p>${lines('나중에 봐도 돼요. 기록의 이야기에 모아 두었어요.')}</p>`, '이어 보기', () => tellDue(() => hub()), '나중에'); }
  if (news.length){ const l = news; news = []; pop(`새 특성 ${l.length}개`, `<ul class="rows">${l.map(traitLine).join('')}</ul><p class="hint">동료 화면의 선택 특성에서 달 수 있어요.</p>`); }
}
function joinTell(l){
  const q = [...l], end = () => { l.forEach(h => seen('join_' + h)); save(); heroSel = null; toast(l.length > 2 ? `동료 ${l.length}명 합류` : `${l.map(h => HEROES[h].name).join(', ')} 합류`); hub('hero'); };
  const next = () => { const h = q.shift(); h ? story('join_' + h, next, 0, q.length ? {label:'모두 건너뛰기', stop:end} : {}) : end(); }; next();
}
/* 단계 목표와 목표 막대. 과목마다 따로 */
const gift = r => r.ink ? `잉크 ${r.ink}` : `${GRADE[r.gear]} 장비`;
const meter = k => `<span class="meter"><i style="transform:scaleX(${k})"></i></span>`;
function goalBox(ch){
  const g = G.goalOf(ch); if (!g) return '';
  return `<section class="goal${g.done ? ' ok' : ''}"><header><h2>${g.name}</h2><small>단계 ${g.i + 1} / ${g.of}</small></header><p>${g.text}</p>${g.done ? `<b class="goal-ok" aria-hidden="true">완료</b><button type="button" class="btn full primary" data-claim="${ch}">${gift(g.reward)} 받기</button>` : `<footer>${meter(g.now / g.goal)}<b>${g.now} / ${g.goal}</b><small>${gift(g.reward)}</small></footer>`}</section>`;
}
// 맞힌 문항 막대. 세로 금은 목표 70% 자리
const PCT = Math.round(PASS * 100), aimBar = x => `<span class="reach" role="img" aria-label="${x.total}문항 중 ${x.right}문항 맞힘, 목표는 ${x.line}문항"><i style="width:${100 * x.right / x.total}%"></i><u style="left:${PCT}%"></u></span>`;
// 과목이 하나면 고를 것이 없으므로 막대 하나만, 둘부터는 한 줄에 한 과목씩 눌러서 고름
function passBox(ch){
  const p = G.passInfo(ch), c = CHAPTERS[ch], d = p.days, many = CHAPTERS.length > 1, when = d === null ? '시험일 정하기' : d > 0 ? `시험 ${d}일 전` : d ? '시험일 다시 정하기' : '오늘이 시험일';
  const row = k => { const x = G.passInfo(k.id), on = k.id === ch, done = x.ready && !x.left; return `<button type="button" data-ch="${k.id}" class="${on ? 'on' : ''}${done ? ' ok' : ''}" aria-pressed="${on}" ${x.ready ? '' : 'disabled'}><b>${eng(k.sub)}</b>${x.ready ? `${aimBar(x)}<small>${x.right} / ${x.total}</small>` : '<small>준비 중</small>'}${x.ready && !on && G.goalOf(k.id)?.done ? '<i class="dot"></i>' : ''}</button>`; };
  return `<section class="passbox"><header><h2>${many ? `과목마다 목표 ${PCT}%` : `<span class="wide">${eng(c.sub)}</span><abbr lang="en" title="${c.sub}">${c.en}</abbr>`}</h2><button type="button" class="textbtn" data-exam>${when}</button></header>${many ? `<div class="subj" role="group" aria-label="과목">${CHAPTERS.map(row).join('')}</div>` : aimBar(p)}
    <p><span>${p.left ? `<b>목표 ${PCT}%까지 ${p.left}문항</b>${p.per ? `, <span class="nb">하루 ${p.per}문항</span>` : ''}` : p.right < p.total ? `<b>목표 ${PCT}% 달성</b>, <span class="nb">만점까지 ${p.total - p.right}문항</span>` : '<b>전 문항 맞힘</b>'}</span> <small class="nb">시험 비중 ${c.w}%</small></p></section>`;
}
// 시험일 창. 응시 기간이 지나면 그 단추를 숨김
function examDlg(){
  const put = v => { M().exam = v; save(); const y = scrollY; hub(); scrollTo(0, y); }, x = dayKey() <= EXAM.day ? `<button type="button" class="btn full${M().exam === EXAM.day ? ' on' : ''}" data-day="${EXAM.day}">${EXAM.name}</button><p class="hint near">${lines(EXAM.note)}</p>` : '';
  const b = pop('시험일', `<p>${lines(`CFA Institute는 합격 점수를 공개하지 않아요. 여기서는 과목마다 ${PCT}%를 목표로 잡았어요.`)}</p><p>날짜를 정하면 목표까지 하루에 몇 문항을 맞히면 되는지 알려 줘요.</p>${x}<label class="date">${x ? '다른 날' : '시험일'} <input type="date" value="${esc(M().exam)}" min="${dayKey()}"></label>${M().exam ? '<button type="button" class="textbtn" data-del>시험일 지우기</button>' : ''}`, '저장', () => put(b.querySelector('input').value), '닫기');
  b.onclick = e => { const n = e.target.closest('[data-day]'); if (n || e.target.closest('[data-del]')){ $('pop').close(); put(n ? n.dataset.day : ''); } };
}
function goalPath(ch){ const l = goalsOf(ch), n = M().goals[ch]; return `<details class="more"><summary>${l.length}단계 모두 보기</summary><ol class="rows">${l.map((g, i) => `<li class="${i < n ? 'no' : ''}"><span><b>${i + 1}. ${g[0]}</b><br><small>${g[1]}</small></span><small class="${i < n ? 'done' : ''}">${i < n ? '끝냄' : gift(g[4])}</small></li>`).join('')}</ol></details>`; }
$('nav').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b) return; if (tab === 'bag') M().inv.forEach(x => x.n = 0); if (b.dataset.tab === tab) heroSel = null; sfx.card(); hub(b.dataset.tab); };

/* 승강기: 과목, 층, 난이도, 함께 갈 세 사람 */
const contBox = () => S ? `<section class="cont"><div><b>올라가던 판</b><p>${STAGES[S.stage].name}, ${S.pos ? S.pos[0] + 1 : 0}/8칸, 체력 ${S.hp}</p></div><button class="btn primary" data-a="cont" type="button">이어서</button></section>` : '';
// 층 이름은 '1층'과 '재무제표 분석실' 사이에서만 줄이 바뀜
const floorName = st => st.name.replace(/^(\d+층) (.+)$/, '$1 <span class="nb">$2</span>');
// 층 단추. 건물처럼 위층이 위에 옴. 앞 층 우두머리를 처리하지 않았거나 문항이 없는 층은 불이 꺼져 있음
function liftPanel(c){
  return `<div class="lift" role="group" aria-label="올라갈 층">${[...c.st].reverse().map(s => { const on = s === pickStage, open = G.isOpen(s), ids = total(s), why = () => G.made(s) ? `${floorNo(c.st[G.nth(s) - 1])} 우두머리를 처리하면 열려요` : '준비 중'; return `<button type="button" data-stage="${s}" class="${on ? 'on' : ''}" aria-pressed="${on}" ${open ? '' : 'disabled'}><i>${floorNo(s).replace('층', '')}<span>층</span></i><b>${STAGES[s].short}</b><small>${open ? `${ids.length}문항 중 ${okCount(ids)}문항 맞힘` : why()}</small>${open ? '' : gi('m-lock')}</button>`; }).join('')}</div>`;
}
function vStage(){
  const st = STAGES[pickStage], c = CHAPTERS[st.ch], d = G.today(), duo = G.combos(M().party), top = M().diffs[st.id], boss = uniq([].concat(st.boss)), chief = boss.filter(k => FOES[k].boss);
  return `${contBox()}${passBox(st.ch)}${goalBox(st.ch)}
    ${liftPanel(c)}
    <section class="lair" style="--bg:url(img/${st.bg}.webp)"><div class="lair-art${boss.length > 1 ? ' two' : ''}" aria-hidden="true">${boss.map(k => img(FOES[k].art)).join('')}</div><h2>${floorName(st)}</h2><p>우두머리 ${names(chief)}</p></section>
    <h3 class="h">난이도</h3><div class="seg3" role="group" aria-label="난이도">${DIFF.map((x, i) => `<button type="button" data-diff="${i}" class="${i === pickDiff ? 'on' : ''}" aria-pressed="${i === pickDiff}" ${i > top ? 'disabled' : ''}>${x.name}</button>`).join('')}</div><p class="hint">${lines(diffOf(st.id, pickDiff).text + (top < 2 ? `. ${DIFF[top].name}을 끝내면 다음 난이도가 열려요.` : ''))}</p>${st.match ? '<p class="hint">적의 세기는 동료 레벨에 맞춰져요.</p>' : ''}
    <h3 class="h">함께 갈 세 사람</h3><div class="party">${M().party.map((h, i) => `<button type="button" data-slot="${i}">${face(h)}<b>${HEROES[h].name}</b><small>${M().heroes[h].lv}레벨 ${gtag(M().heroes[h].g)}</small></button>`).join('')}</div>${duo.length ? `<ul class="duo">${duo.map(c => `<li><b>${COMBOS[c].name}</b> ${COMBOS[c].text}</li>`).join('')}</ul>` : '<p class="hint">' + lines('짝이 맞는 두 사람이 함께 가면 조합 특성이 켜져요. 짝은 동료 화면에서 볼 수 있어요.') + '</p>'}
    <button class="btn primary full go" data-a="start" type="button">${floorNo(st.id)} ${ro(c.place)} 올라가기</button>
    <h3 class="h">오늘의 의뢰</h3>${daily(d)}`;
}
function daily(d){ return `<ul class="rows">${d.q.map((x, i) => { const q = DAILY[x.i], ok = x.n >= q[1]; return `<li><span><b>${q[0]}</b><br><small>${x.n} / ${q[1]}</small></span>${x.got ? '<small class="done">받음</small>' : `<button type="button" class="btn sm ${ok ? 'primary' : ''}" data-day="${i}" ${ok ? '' : 'disabled'}>잉크 ${Math.round(30 * (1 + (M().office.board || 0) * .25))}</button>`}</li>`; }).join('')}<li><span><b>셋 다 끝내기</b><br><small>고급 이상 장비 1개</small></span>${d.all ? '<small class="done">받음</small>' : `<button type="button" class="btn sm ${d.q.every(x => x.got) ? 'primary' : ''}" data-dayall ${d.q.every(x => x.got) ? '' : 'disabled'}>장비</button>`}</li></ul>`; }
function startRun(){
  if (!G.isOpen(pickStage)) return;
  const go = () => { S = E.newRun({stage:pickStage, diff:pickDiff, party:M().party}); dealt = false; save(); once('in' + pickStage, route); };
  S ? pop('새로 올라가기', '<p>' + lines('올라가던 판이 있어요. 새로 시작하면 그 판의 카드와 유물은 사라져요. 이긴 전투의 경험치는 이미 받았어요.') + '</p>', '새로 시작', go, '취소') : go();
}

/* 동료 */
let heroSel = null, heroY = 0;
const needBar = n => { const v = G.needNow(n); return `<small>${n[0]}</small>${meter(v / n[1])}<small>${v} / ${n[1]}</small>`; };
// 조합 특성의 짝. 함께 갈 두 사람이 정해져 있으면 켜짐 표시
const duoRows = h => `<ul class="rows">${Object.values(COMBOS).filter(c => c.of.includes(h)).map(c => { const p = c.of.find(x => x !== h), on = c.of.every(x => M().party.includes(x)); return `<li class="${G.open(p) ? '' : 'no'}">${face(p)}<span><b>${c.name}</b> <small class="${on ? 'okc' : ''}">${on ? '켜짐' : `${wa(HEROES[p].name)} 함께`}</small><br><small>${c.text}</small></span></li>`; }).join('')}</ul>`;
// 동료 한 줄. 목록, 누구와 갈까, 누구와 바꿀까에서 함께 씀
function heroRow(h, at, {off = '', duo = '', dot = 0} = {}){
  const H = M().heroes[h], k = HEROES[h];
  return `<button type="button" class="slot who r${H.g}" ${at} ${off ? 'disabled' : ''}>${face(h)}<span class="w-t"><b>${k.name}</b> <small>${k.role}</small><small class="w-l">특기: ${k.good}</small>${duo ? `<small class="w-l duo-on">조합: ${duo}</small>` : ''}</span><span class="w-lv">${H.lv}레벨${off ? `<small>${off}</small>` : gtag(H.g)}</span>${dot ? '<i class="dot"></i>' : ''}</button>`;
}
const shutRow = h => `<button type="button" class="slot who shut" data-hero="${h}">${face(h)}<span class="w-t"><b>${HEROES[h].name}</b> <small>${HEROES[h].role}</small><span class="need">${needBar(HEROES[h].need)}</span></span></button>`;
const trioCard = h => { const H = M().heroes[h]; return `<button type="button" data-hero="${h}" class="hcard r${H.g}"><span class="h-art">${img(h)}</span><span class="h-t"><b>${HEROES[h].name}</b><small>${H.lv}레벨 ${gtag(H.g)}</small></span>${todo(h) ? '<i class="dot"></i>' : ''}</button>`; };
function vShut(h){                                                     // 아직 합류하지 않은 동료
  const k = HEROES[h];
  return `<button type="button" class="textbtn back" data-a="heroes">동료 목록</button><section class="hero shut"><div class="h-big">${img(h)}</div><div><h2>${k.name}</h2><p>${k.role}</p><p>특기: ${k.good}</p></div></section>
    <h3 class="h">합류 조건</h3><div class="need">${needBar(k.need)}</div>
    <dl class="ab"><dt>고유 특성</dt><dd>${k.trait}</dd><dt>기술, ${k.act.name}</dt><dd>${k.act.text}. 문제를 맞혀 ${k.gauge}칸을 채우면 쓸 수 있어요</dd></dl>
    <h3 class="h">조합 특성</h3>${duoRows(h)}`;
}
// 사연. 이야기가 있는 것만 보이고 앞에서부터 차례로 열림
function sagaBox(h){
  const n = M().saga[h] || 0, lv = M().heroes[h].lv, l = sagasOf(h); if (!l.length) return '';
  return `<h3 class="h">사연</h3><div class="seg3 segn saga" style="--n:${l.length}" role="group" aria-label="사연">${l.map((v, i) => { const can = lv >= v && i <= n; return `<button type="button" data-saga="${i}" ${can ? '' : 'disabled'}><b>${l.length > 1 ? ['첫째','둘째','셋째'][i] : '사연 듣기'}</b><small>${lv < v ? `${v}레벨에 열림` : i > n ? '앞 사연 먼저' : i < n ? '다시 보기' : '새 사연'}</small>${can && i === n ? '<i class="dot"></i>' : ''}</button>`; }).join('')}</div>`;
}
function vHero(){
  const all = Object.keys(HEROES), p = M().party, here = all.filter(h => G.open(h) && !p.includes(h)), off = all.filter(h => !G.open(h));
  if (!heroSel) return `<h2 class="v">동료 ${all.length - off.length} / ${all.length}</h2><p class="hint">${lines('특기에 맞는 문제를 맡기면 강해져요. 셋을 골라 올라가요.')}</p>
    <h3 class="h">함께 가는 셋</h3><div class="heroes trio">${p.map(trioCard).join('')}</div>
    <h3 class="h">사무실에 있는 동료</h3><div class="slots">${here.map(h => heroRow(h, `data-hero="${h}"`, {dot:todo(h)})).join('')}</div>
    ${off.length ? `<h3 class="h">아직 합류하지 않은 동료</h3><div class="slots">${off.map(shutRow).join('')}</div>` : ''}`;
  if (!G.open(heroSel)) return vShut(heroSel);
  const h = heroSel, H = M().heroes[h], k = HEROES[h], pr = G.promoteInfo(h), o = G.kit(h), slot = s => { const it = H[s] && G.find(H[s]); return `<button type="button" class="slot r${it ? it.g : 0}" data-slotgear="${s}">${it ? gi(it.k) : ''}<span><b>${it ? G.gearName(it) : s === 'w' ? '무기 없음' : '장신구 없음'}</b><small>${it ? `${GRADE[it.g]}, ${G.gearText(it).join(', ')}` : '눌러서 고르기'}</small></span></button>`; };
  const trait = (l, i) => { const t = TRAITS[H.tr[i]], lock = H.lv < l; return `<button type="button" class="slot tr${t ? ' on' : ''}" data-trait="${i}" ${lock ? 'disabled' : ''}>${t ? gi('t-' + t.k) : ''}<span><b>${lock ? `${l}레벨에 열림` : t ? t.name : '비어 있음'}</b><small>${lock ? '선택 특성 칸' : t ? t.text : '눌러서 고르기'}</small></span></button>`; };
  return `<button type="button" class="textbtn back" data-a="heroes">동료 목록</button><section class="hero r${H.g}"><div class="h-big">${img(h)}</div><div><h2>${k.name}</h2>${gtag(H.g)}<p>${H.lv}레벨${H.lv < MAXLV ? `, 다음까지 ${xpNeed(H.lv) - H.xp}` : ', 최고'}</p><div class="meter"><i style="transform:scaleX(${H.lv < MAXLV ? H.xp / xpNeed(H.lv) : 1})"></i></div><p>기본 위력 ${Math.round((1 + o.pow) * 100)}%</p></div></section>
    <p class="bio">${k.bio}</p>
    <div class="party-set">${p.includes(h) ? '<p class="hint">지금 함께 가는 동료예요.</p>' : `<button type="button" class="btn full" data-join="${h}">함께 가기</button>`}</div>${sagaBox(h)}
    <dl class="ab"><dt>고유 특성</dt><dd>${k.trait}</dd><dt>기술, ${k.act.name}</dt><dd>${k.act.text}. 문제를 맞혀 ${o.need}칸을 채우면 쓸 수 있어요</dd></dl>
    <h3 class="h">선택 특성</h3><div class="slots">${TRAIT_LV.map(trait).join('')}</div>
    <h3 class="h">조합 특성</h3>${duoRows(h)}
    <h3 class="h">스킬</h3>${SKILL_LV.map((l, i) => { const lock = H.lv < l; return `<div class="sk${lock ? ' lock' : ''}"><small>${l}레벨${lock ? '에 열림' : H.sk[i] ? '' : ', 하나 고르기'}</small><div>${k.skills[i].map(s => `<button type="button" data-skill="${i}:${s.id}" class="${H.sk[i] === s.id ? 'on' : ''}" aria-pressed="${H.sk[i] === s.id}" ${lock ? 'disabled' : ''}><b>${s.name}</b><small>${s.text}</small></button>`).join('')}</div></div>`; }).join('')}<p class="hint">특성과 스킬은 판과 판 사이에 언제든 바꿀 수 있어요.</p>
    <h3 class="h">장비</h3><div class="slots">${slot('w')}${slot('a')}</div>
    <h3 class="h">승급</h3>${pr ? `<div class="promo"><p>${gtag(H.g)} 다음 ${gtag(H.g + 1)}<br>${HGRADE_TEXT[H.g + 1]}</p><ul><li class="${H.lv >= pr.lv ? 'ok' : ''}">${pr.lv}레벨 (지금 ${H.lv})</li><li class="${H.spec.length >= pr.sp ? 'ok' : ''}">${k.spText} ${pr.sp}개 (지금 ${H.spec.length})</li><li class="${M().ink >= pr.ink ? 'ok' : ''}">잉크 ${pr.ink} (지금 ${M().ink})</li></ul><button type="button" class="btn full ${pr.ok ? 'primary' : ''}" data-promote ${pr.ok ? '' : 'disabled'}>승급하기</button></div>` : '<p class="hint">가장 높은 등급이에요.</p>'}`;
}
// 선택 특성 고르기: 갈래별로, 열린 것부터
function pickTrait(h, i){
  const l = M().heroes[h].tr, row = ([t, x]) => { const at = l.indexOf(t), txt = `<b>${x.name}</b><small>${x.text}</small>`; return G.openTrait(t) ? `<button type="button" class="tr-b${at === i ? ' on' : ''}" data-t="${t}" aria-pressed="${at === i}">${txt}${at >= 0 && at !== i ? '<small class="okc">다른 칸에 달려 있음</small>' : ''}</button>` : `<div class="tr-b shut">${txt}${needBar(x.need)}</div>`; };
  const b = pop('선택 특성', `${l[i] ? '<button type="button" class="btn full" data-t="">이 칸 비우기</button>' : ''}${Object.entries(TRAIT_KIND).map(([k, n]) => { const g = Object.entries(TRAITS).filter(x => x[1].k === k); return `<h3 class="h tr-h">${gi('t-' + k)}${n} ${g.filter(x => G.openTrait(x[0])).length} / ${g.length}</h3>${g.sort((a, c) => G.openTrait(c[0]) - G.openTrait(a[0])).map(row).join('')}`; }).join('')}`);
  first(b).onclick = e => { const x = e.target.closest('[data-t]'); if (!x) return; G.setTrait(h, i, x.dataset.t || null); sfx.stamp(); $('pop').close(); save(); const y = scrollY; hub(); scrollTo(0, y); };
}
function gearDlg(it, h){
  const worn = G.wornBy(it.u), m = G.mates(it).length, w = G.isW(it.k) ? it.k.slice(2) : null;
  const b = pop(`${G.gearName(it)}`, `<div class="big-i r${it.g}">${gi(it.k)}</div><p>${gtag(it.g)}${worn ? ` ${HEROES[worn].name} 착용 중` : ''}</p><ul class="plain-l">${G.gearText(it).map(t => `<li>${t}</li>`).join('')}</ul>
    <div class="acts">${worn ? '<button type="button" class="btn" data-g="off">벗기</button>' : `<div class="wear">${(w ? [w] : h ? [h] : M().party).map(x => `<button type="button" class="btn primary" data-g="on:${x}">${HEROES[x].name} 착용</button>`).join('')}</div>`}
    ${it.g < 4 ? `<button type="button" class="btn" data-g="fuse" ${m >= 2 ? '' : 'disabled'}>합성 (같은 것 ${Math.min(3, m + 1)}/3)</button>` : ''}${worn ? '' : `<button type="button" class="btn" data-g="sell">팔기, 잉크 ${G.SELL[it.g]}</button>`}</div>`);
  b.onclick = e => { const a = e.target.closest('[data-g]')?.dataset.g; if (!a) return; $('pop').close();
    if (a === 'off') G.unequip(worn, G.isW(it.k) ? 'w' : 'a'); if (a.startsWith('on')) G.equip(a.slice(3), it.u); if (a === 'sell') toast(`잉크 ${G.sell(it.u)} 획득`);
    if (a === 'fuse'){ const n = G.fuse(it.u); if (n){ sfx.win(); save(); hub(); return gearDlg(n); } } sfx.stamp(); save(); hub(); };
}
const gearBtn = it => `<button type="button" class="gear r${it.g}" data-gear="${it.u}">${gi(it.k)}<b>${G.gearName(it)}</b><small>${GRADE[it.g]}${G.wornBy(it.u) ? `, ${HEROES[G.wornBy(it.u)].name}` : ''}</small>${it.n ? '<i class="dot"></i>' : ''}</button>`;
function pickGear(h, s){
  const l = M().inv.filter(x => s === 'w' ? x.k === 'w-' + h : !G.isW(x.k)).sort((a, b) => b.g - a.g);
  const b = pop(s === 'w' ? '무기 고르기' : '장신구 고르기', l.length ? `<div class="gears">${l.map(gearBtn).join('')}</div>` : '<p>' + lines('맞는 장비가 아직 없어요. 정예, 우두머리, 서류함에서 나와요.') + '</p>');
  first(b).onclick = e => { const g = e.target.closest('[data-gear]'); if (g) gearDlg(G.find(+g.dataset.gear), h); };
}
function vBag(){
  const l = M().inv.slice().sort((a, b) => b.g - a.g || (a.k < b.k ? -1 : 1)), sup = Object.entries(M().supply).filter(x => x[1] > 0);
  return `<h2 class="v">보관함</h2><p class="hint">종류와 등급이 같은 장비 3개를 합성하면 다음 등급 1개가 돼요.</p>${l.length ? `<div class="gears">${l.map(gearBtn).join('')}</div>` : '<p class="empty">' + lines('아직 장비가 없어요. 전투에서 이기거나 서류함을 열면 나와요.') + '</p>'}
    <h3 class="h">소모품</h3>${sup.length ? `<ul class="rows">${sup.map(([k, n]) => `<li>${gi('c-' + k)}<span><b>${SUPPLY[k].name} ${n}개</b> ${gtag(SUPPLY[k].g)}<br><small>${SUPPLY[k].text}</small></span></li>`).join('')}</ul><p class="hint">올라갈 때 ${G.squad(M().party).slots}개까지 자동으로 챙겨요.</p>` : '<p class="empty">남은 소모품이 없어요.</p>'}`;
}
/* 내 자리 */
function vDesk(){
  return `<h2 class="v">내 자리</h2><div class="office">${Object.keys(OFFICE).map(k => { const p = OFFICE_POS[k], l = M().office[k] || 0; return l ? `<img src="img/o-${k}.webp" alt="${OFFICE[k].name}" style="left:${p[0] / 10.4}%;top:${p[1] / 7.2}%;width:${p[2] / 10.4}%">` : ''; }).join('')}</div>
    <ul class="rows">${Object.entries(OFFICE).map(([k, o]) => { const l = M().office[k] || 0, c = o.cost[l]; return `<li><img class="furn${l ? '' : ' no'}" src="img/o-${k}.webp" alt=""><span><b>${o.name}</b> <small>${l ? `${l}단계` : '없음'}</small><br><small>${c === undefined ? o.text(l) : `${l + 1}단계: ${o.text(l + 1)}`}</small></span>${c === undefined ? '<small class="done">완성</small>' : `<button type="button" class="btn sm ${M().ink >= c ? 'primary' : ''}" data-office="${k}" ${M().ink >= c ? '' : 'disabled'}>잉크 ${c}</button>`}</li>`; }).join('')}</ul>`;
}

/* 기록 */
const SUBS = [['daily','목표'],['card','단원'],['wrong','오답'],['tale','이야기'],['note','쪽지'],['dex','도감'],['set','설정']];
// 기록에서 보는 과목. 따로 고르지 않았으면 승강기에서 고른 층의 과목
const lc = () => logCh >= 0 && logCh !== null && G.ready(logCh) ? logCh : G.ready(chOf(pickStage)) ? chOf(pickStage) : SUBJ()[0]?.id || 0;
function chSeg(on, l = SUBJ().map(c => [c.id, eng(c.en)])){ return l.length < 2 ? '' : `<div class="seg3 segn" style="--n:${l.length}" role="group" aria-label="과목">${l.map(([k, n]) => `<button type="button" data-lc="${k}" class="${k === on ? 'on' : ''}" aria-pressed="${k === on}">${n}</button>`).join('')}</div>`; }
function vLog(){ return `<div class="subs" role="group" aria-label="기록 종류">${SUBS.map(([k, n]) => `<button type="button" data-sub="${k}" class="${k === sub ? 'on' : ''}" aria-pressed="${k === sub}">${n}${k === 'tale' && due().length ? '<i class="dot"></i>' : ''}</button>`).join('')}</div>${({daily:lDaily, card:lCard, wrong:lWrong, tale:lTale, note:lNote, dex:lDex, set:lSet})[sub]()}`; }
function lDaily(){ const ch = lc(), l = G.achState().sort((a, b) => (b.now >= b.goal && !b.got) - (a.now >= a.goal && !a.got) || a.got - b.got || b.now / b.goal - a.now / a.goal);
  return `<h2 class="h">단계 목표</h2>${chSeg(ch)}${goalBox(ch)}${goalPath(ch)}<h2 class="h">오늘의 의뢰</h2>${daily(G.today())}<h2 class="h">업적 ${l.filter(a => a.got).length} / ${l.length}</h2><ul class="rows">${l.map(a => `<li class="${a.got ? 'got' : ''}"><span><b>${a.name}</b><br><small>${a.text}, ${a.now} / ${a.goal}</small></span>${a.got ? '<small class="done">받음</small>' : `<button type="button" class="btn sm ${a.now >= a.goal ? 'primary' : ''}" data-ach="${a.id}" ${a.now >= a.goal ? '' : 'disabled'}>잉크 ${a.ink}</button>`}</li>`).join('')}</ul>`; }
function lCard(){ const ch = lc(), p = G.passInfo(ch);
  return `<div class="seg-top">${chSeg(ch)}</div><p class="hint">${lines(`${CHAPTERS[ch].en} ${p.total}문항 중 ${p.right}문항 맞힘. 한 단원에서 서로 다른 문항 3개를 맞히면 별 1개를 받아요. 다음 별은 다른 날에 받아요. 별 1개마다 카드 위력 10% 증가.`)}</p>${CHAPTERS[ch].st.filter(G.made).map(s => `<h2 class="h">${STAGES[s].short}</h2><ul class="rows">${Object.keys(CARDS).filter(c => CARDS[c].st === s && G.byCard[c]).map(c => { const l = G.byCard[c], n = okCount(l), left = G.starLeft(c); return `<li><button type="button" class="unit" data-unit="${c}"><span><b>${unit(c)}</b> ${gtag(CARDS[c].g)} ${stars(starOf(c))}<br><small>${n} / ${l.length}문항${left === -1 ? ', 내일 별 도전' : left ? `, 별까지 ${left}문항` : ''}</small>${meter(n / l.length)}</span></button></li>`; }).join('')}</ul>`).join('')}${stdRow(ch)}`; }
/* IFRS와 US GAAP 비교표. 우두머리전의 판정 문항을 세 묶음으로 모아 봄. 한 번이라도 나온 것만 보임 */
const stdRow = ch => { const l = QS.std.filter(i => subjOf(QS[i]) === ch), n = okCount(l); return l.length ? `<h2 class="h">기준 비교표</h2><ul class="rows"><li><button type="button" class="unit" data-std="${ch}"><span><b>${eng(STD)}</b><br><small>${l.length}개 중 ${n}개 맞힘</small>${meter(n / l.length)}</span></button></li></ul>` : ''; };
function stdDlg(ch){
  pop(eng(STD), `${QS.std.some(i => prog[i]) ? '' : '<p class="hint">우두머리전에서 본 회계처리가 여기에 모여요.</p>'}<div class="vs">${[['I', 'IFRS only'], ['G', 'US GAAP only'], ['B', 'Both']].map(([k, t]) => { const all = QS.std.filter(i => subjOf(QS[i]) === ch && QS[i].std === k), l = all.filter(i => prog[i]), n = all.length - l.length;
    return `<h3 class="k-${k}" lang="en">${t}</h3><ul>${l.map(i => `<li><p class="full"><b lang="en">${en(QS[i].full)}</b>${prog[i].last === 'wrong' ? ' <small class="noc">틀림</small>' : ''}</p><p>${esc(QS[i].fix)}</p></li>`).join('')}${n ? `<li class="no">아직 안 나온 것 ${n}개</li>` : ''}</ul>`; }).join('')}</div>`);
}
// 오답 목록에서 문항 이름 아래에 적는 글. 판정 문항은 회계처리, 나머지는 해설 첫머리
const gist = q => q.std ? `<span lang="en">${en(q.full)}</span>` : esc(q.fix || q.hint);
function lWrong(){ const ch = lc(), l = E.wrongs(CHAPTERS[ch].st[0]);
  return `<div class="seg-top">${chSeg(ch)}</div><p class="hint">${lines('틀린 채로 남은 문제예요. 4개 이상이면 지도에 되살아난 오답이 나와요. 맞히면 목록에서 사라져요.')}</p>${l.length ? `<ul class="rows">${l.map(i => `<li><button type="button" class="unit" data-q="${i}"><span><b>${eng(topic(QS[i]))}</b> <small>${qtype(QS[i])}</small><br><small>${gist(QS[i])}</small></span></button></li>`).join('')}</ul>` : `<p class="empty">${SUBJ().length > 1 ? eng(CHAPTERS[ch].en) + '에 ' : ''}남은 오답이 없어요.</p>`}`; }
// 이야기 다시 보기. 아직 안 본 장면은 눌리지 않음
function lTale(){
  const w = due(), later = owed().filter(id => !w.includes(id)), open = l => l.filter(x => has(x[0])), b = ([id, t]) => `<button type="button" class="btn" data-story="${id}" ${has(id) ? '' : 'disabled'}>${t}</button>`, grid = (l, n) => `<div class="tgrid" style="--n:${n}">${l.join('')}</div>`;
  const wait = uniq(later.map(chapOf)).map(ch => `<p class="hint">${ch + 1}장 이야기 ${later.filter(id => chapOf(id) === ch).length}개는 ${ch}장을 끝내면 볼 수 있어요.</p>`).join(''), join = open(Object.keys(HEROES).map(h => ['join_' + h, HEROES[h].name])), lose = open([1,2,3,4].map(i => ['lose' + i, `${['첫', '두', '세', '네'][i - 1]} 번째`]));
  return `${w.length ? `<section class="cont"><div><b>밀린 이야기 ${w.length}개</b><p>지나온 층의 이야기를 차례대로 이어 봐요.</p></div><button type="button" class="btn primary" data-due>이어 보기</button></section>` : ''}${wait}<p class="hint">${lines('본 장면은 다시 볼 수 있어요. 아직 못 본 장면은 잠겨 있어요.')}</p>${grid([b(['open', '멈춘 시계'])], 1)}
    ${SUBJ().map(c => `<h2 class="h">${c.name}</h2>${c.st.filter(G.made).map(s => `<div class="tale"><b>${floorNo(s)}</b>${[['in', '입구'], ['mid', '중간'], ['boss', '결전'], ['out', '끝']].map(([k, t]) => b([k + s, t])).join('')}</div>`).join('')}${grid([b(['shop' + c.id, NODE.shop])], 1)}`).join('')}
    ${lose.length ? `<h2 class="h">쓰러진 새벽</h2>${grid(lose.map(b), 4)}` : ''}${join.length ? `<h2 class="h">합류</h2>${grid(join.map(b), 3)}` : ''}<p class="hint">동료 사연은 동료 화면에서 다시 볼 수 있어요.</p>
    <h2 class="h">난로 대화 ${M().camp.length} / ${CAMP.length}</h2>${grid(M().camp.filter(i => CAMP[i]).map(i => `<button type="button" class="btn" data-camp="${i}">${wa(HEROES[CAMP[i].of[0]].name)} ${HEROES[CAMP[i].of[1]].name}</button>`), 2)}<p class="hint">함께 간 두 사람의 짝이 맞으면 난로 칸에서 하나씩 들을 수 있어요.</p>`; }
function lNote(){ const s = SUBJ(), n = M().notes.filter(i => s.some(c => c.id === Math.floor(i / 12)));
  return `<p class="hint">쪽지 ${n.length} / ${s.length * 12}. 주인 없는 책상이나 정예, 우두머리에게서 얻어요.</p>${s.map(c => { const l = n.filter(i => Math.floor(i / 12) === c.id).sort((a, b) => a - b); return `${s.length > 1 ? `<h2 class="h">${c.name} ${l.length} / 12</h2>` : ''}<ol class="notes">${l.map(i => `<li><b>${i + 1}</b>${NOTES[i]}</li>`).join('')}${l.length < 12 ? `<li class="no"><b></b>아직 찾지 못한 쪽지 ${12 - l.length}장</li>` : ''}</ol>`; }).join('')}`; }
// 적 도감: 과목 안에서 처음 나오는 층별로. 유물은 따로
function lDex(){
  const on = logCh === 'r' ? 'r' : lc(), seg = chSeg(on, [...SUBJ().map(c => [c.id, SUBJ().length > 1 ? eng(c.en) : '적']), ['r', '유물']]);
  if (on === 'r') return `<div class="seg-top">${seg}</div><h2 class="h">유물 ${M().relics.length} / ${Object.keys(RELICS).length}</h2><ul class="rows">${Object.entries(RELICS).sort((a, b) => a[1].g - b[1].g).map(([k, r]) => { const y = M().relics.includes(k); return `<li class="${y ? '' : 'no'}">${gi('r-' + k)}<span><b>${y ? r.name : '모르는 유물'}</b> ${gtag(r.g)}<br><small>${y ? r.text : '얻으면 기록돼요'}</small></span></li>`; }).join('')}</ul>`;
  const all = foesOf(on), left = new Set(all), part = CHAPTERS[on].st.map(s => { const t = STAGES[s]; return [`${floorNo(s)} ${t.short}`, uniq([...t.foes, ...t.enc.flat(), ...t.elite, ...[].concat(t.boss).flatMap(f => [f, ...FOES[f].moves.flatMap(m => m.call || [])])]).filter(k => left.delete(k))]; }); if (left.size) part.push(['여러 층에서 만나는 적', [...left]]);
  const row = k => { const f = FOES[k], n = M().foes[k], rank = f.boss ? '우두머리' : f.elite ? '정예' : f.aide ? '부하' : ''; return `<li class="${n ? '' : 'no'}"><span class="d-art">${img(f.art)}</span><span><b>${n ? f.name : '만나지 못한 적'}</b> <small>${[rank, n ? `${n}번 처리` : ''].filter(Boolean).join(', ')}</small><br><small>${n ? f.lore : '처리하면 기록돼요'}</small>${n ? foeWords(k).map(t => `<small class="trick">${t}</small>`).join('') : ''}</span></li>`; };
  return `<div class="seg-top">${seg}</div><p class="hint">처리한 적 ${all.filter(k => M().foes[k]).length} / ${all.length}</p>${part.map(([t, l]) => l.length ? `<h2 class="h">${t}</h2><ul class="rows dex">${l.map(row).join('')}</ul>` : '').join('')}`;
}
function lSet(){ const t = M().st; askNo(); return `<h2 class="h">버전</h2><dl class="sum"><dt>게임</dt><dd>버전 ${APP}</dd><dt>저장된 버전</dt><dd id="verNo">확인 중</dd></dl><div class="acts"><button type="button" class="btn" data-ver>새 버전 확인</button></div><p class="hint" id="verMsg" role="status">새 버전은 자동으로 받고, 사무실에 있을 때 한 번 다시 열려요.</p>
  <h2 class="h">지금까지</h2><dl class="sum"><dt>맞힌 문제</dt><dd>${t.n ? `${t.n}문제 중 ${t.right}문제` : '아직 없음'}</dd><dt>이긴 전투</dt><dd>${t.win}번</dd><dt>치명타</dt><dd>${t.crit}번</dd><dt>최고 연속 정답</dt><dd>${t.best}문제</dd><dt>달성한 판 목표</dt><dd>${t.goal}개</dd><dt>누적 출근</dt><dd>${M().days}일</dd></dl>
  <h2 class="h">기록 옮기기</h2><p class="hint">${lines('기록은 이 기기의 이 브라우저에만 저장돼요. 코드를 복사해 다른 기기에서 넣으면 이어서 할 수 있어요.')}</p><div class="acts"><button type="button" class="btn" data-a="export">코드 만들기</button><button type="button" class="btn" data-a="import">코드 넣기</button></div>
  <h2 class="h">요약노트</h2><p class="hint">단원마다 정리한 노트를 새 창으로 열어요.</p><div class="acts"><a class="btn" href="${NOTE_URL.replace(/note\/$/, 'notes')}" target="_blank" rel="noopener">CFA 요약노트 열기</a></div>
  <h2 class="h">알려 드려요</h2><p class="hint">${lines('CFA Institute와 관계없는 개인 학습용이에요. 문항은 모두 새로 썼어요.')}</p><p class="hint">CFA는 CFA Institute의 등록 상표예요.</p>`; }
async function exportUI(){ const code = await packCode({v:1, meta:M(), prog, run:S}); const b = pop('기록 코드', `<p>아래 코드를 복사해서 다른 기기의 코드 넣기 칸에 붙여 넣으세요.</p><textarea readonly rows="6" aria-label="기록 코드">${code}</textarea>`, '복사', async () => { try { await navigator.clipboard.writeText(code); toast('복사했어요'); } catch(e){ toast('복사가 막혀 있어요. 글자를 길게 눌러 직접 복사하세요'); exportUI(); } }, '닫기'); b.querySelector('textarea').onclick = e => e.target.select(); }
function importUI(){ const b = pop('코드 넣기', '<p>이 기기의 기록이 코드에 담긴 기록으로 바뀌어요.</p><textarea rows="6" aria-label="기록 코드" placeholder="CF1로 시작하는 코드"></textarea><p class="err" role="alert"></p><div class="acts"><button type="button" class="btn primary" data-load>가져오기</button></div>', '닫기');
  b.onclick = async e => { if (!e.target.closest('[data-load]')) return; const bad = () => b.querySelector('.err').textContent = '코드가 잘렸거나 다른 글자가 섞였어요. 전체를 다시 복사해 주세요.';
    let o; try { o = await unpackCode(b.querySelector('textarea').value); } catch(x){ return bad(); }
    // 가져온 기록으로 사무실을 한 번 그려 본 뒤에만 저장함. 그리지 못하면 있던 기록으로 되돌림
    const old = JSON.stringify([M(), prog, S, store.get('pick', null)]), back = $('title').hidden ? hub : title, put = (m, p, s, k) => { prog = Object.fromEntries(Object.entries(p).filter(([, v]) => isObj(v) && Number.isFinite(v.right) && Number.isFinite(v.wrong))); boot(m); S = s ? E.fixRun(s) : null; heroSel = null; store.set('pick', k); firstPick(); };
    try { put(o.meta, o.prog, o.run, null); hub('stage'); } catch(x){ put(...JSON.parse(old)); save(); back(); return bad(); }
    save(); $('pop').close(); toast('기록을 가져왔어요'); hub('stage'); }; }
const duoNames = l => G.combos(l).map(c => `<span class="nb">${COMBOS[c].name}</span>`).join(', ');
// 고르는 창을 열면 스크롤 상자가 아니라 첫 항목에 포커스를 둠
const first = b => { b.querySelector('button:not([disabled])')?.focus({preventScroll:true}); return b; };
function partyDlg(i){ const l = M().party, row = h => heroRow(h, `data-h="${h}"`, {duo:duoNames(l.map((x, k) => k === i ? h : x)), off:l.includes(h) && l[i] !== h ? '함께 감' : ''}), all = Object.keys(HEROES).filter(G.open), b = first(pop('누구와 갈까', `<div class="slots">${[l[i], ...all.filter(h => !l.includes(h)), ...l.filter((_, k) => k !== i)].map(row).join('')}</div>`)); b.onclick = e => { const x = e.target.closest('[data-h]'); if (!x) return; l[i] = x.dataset.h; $('pop').close(); save(); const y = scrollY; hub(); scrollTo(0, y); }; }
function unitDlg(c){ const l = G.byCard[c]; const b = pop(unit(c), `<p>${gtag(CARDS[c].g)} ${stars(starOf(c))}<br>${effLong({c})}</p>${noteTo(l.map(i => QS[i].s))}<ul class="rows">${l.map((i, k) => { const p = prog[i]; return `<li>${p ? `<button type="button" class="unit" data-q="${i}">` : '<span class="unit">'}<span><b>${k + 1}번 ${qtype(QS[i])}</b> <small class="${p ? p.last === 'right' ? 'okc' : 'noc' : ''}">${p ? p.last === 'right' ? '맞힘' : '틀림' : '아직 안 봄'}</small></span>${p ? '</button>' : '</span>'}</li>`; }).join('')}</ul>`); b.onclick = e => { const x = e.target.closest('[data-q]'); if (x) review(x.dataset.q); }; }
function review(i){ const q = QS[i]; pop(eng(topic(q)), `<div class="review">${q.std ? ruling(q, [[RULE[q.std][2], 'good', '정답']]) : explain(q, {plain:1})}</div>`); }
$('hubMain').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, redo = () => { save(); const y = scrollY; hub(); scrollTo(0, y); };
  if (d.a === 'cont') return route(); if (d.a === 'start') return startRun(); if (d.a === 'heroes'){ heroSel = null; hub(); return scrollTo(0, heroY); } if (d.a === 'export') return exportUI(); if (d.a === 'import') return importUI();
  if (d.ch){ if (+d.ch !== chOf(pickStage)) setPick(G.topOf(+d.ch)); return redo(); } if (d.stage){ setPick(+d.stage); return redo(); } if (d.diff){ setPick(pickStage, +d.diff); return redo(); }
  if (d.trait) return pickTrait(heroSel, +d.trait); if ('exam' in d) return examDlg(); if ('ver' in d) return checkNew(b);
  if (d.claim){ const r = G.claimGoal(+d.claim); if (r){ sfx.win(); redo(); r.gear ? gearDlg(r.gear) : toast(`잉크 ${r.ink} 획득`); } return; }
  if (d.slot) return partyDlg(+d.slot); if (d.hero){ heroSel = d.hero; heroY = scrollY; return hub(); }
  if (d.join) { const l = M().party, bb = first(pop('누구와 바꿀까', `<div class="slots">${l.map((h, i) => heroRow(h, `data-i="${i}"`, {duo:duoNames(l.map((x, k) => k === i ? d.join : x))})).join('')}</div>`)); bb.onclick = x => { const t = x.target.closest('[data-i]'); if (!t) return; l[+t.dataset.i] = d.join; $('pop').close(); redo(); }; return; }
  if (d.saga){ const h = heroSel, i = +d.saga, n = M().saga[h] || 0; M().saga[h] = Math.max(n, i + 1); return story(`saga_${h}_${i + 1}`, redo, i < n); }
  if (d.skill){ const [i, id] = d.skill.split(':'); G.pickSkill(heroSel, +i, id); sfx.stamp(); return redo(); }
  if (d.slotgear) return pickGear(heroSel, d.slotgear); if ('promote' in d){ if (G.promote(heroSel)){ sfx.win(); redo(); pop('승급', `<div class="big-h">${img(heroSel)}</div><p>${HEROES[heroSel].name} ${gtag(M().heroes[heroSel].g)}<br>${HGRADE_TEXT[M().heroes[heroSel].g]}</p>`); } return; }
  if (d.gear) return gearDlg(G.find(+d.gear)); if (d.office){ if (G.buyOffice(d.office)){ sfx.stamp(); toast(`${OFFICE[d.office].name} ${M().office[d.office]}단계`); redo(); } return; }
  if (d.sub){ sub = d.sub; return hub(); } if (d.lc){ logCh = d.lc === 'r' ? 'r' : +d.lc; return hub(); } if (d.ach){ const n = G.claimAch(d.ach); if (n){ sfx.win(); toast(`잉크 ${n} 획득`); } return redo(); }
  if (d.day){ const r = G.claimDaily(+d.day); if (r){ sfx.win(); toast(`잉크 ${r.ink} 획득`); } return redo(); } if ('dayall' in d){ const it = G.claimAll(); if (it){ sfx.win(); redo(); gearDlg(it); } return; }
  if (d.unit) return unitDlg(d.unit); if (d.std) return stdDlg(+d.std); if (d.q) return review(d.q); if (d.story) return story(d.story, null, 1); if (d.camp) return story(CAMP[+d.camp].l, null, 1, {bg:'bg-rest'}); if ('due' in d) return tellDue(redo);
};

/* 지도 */
const NODE_TEXT = {battle:'적과 전투. 한 번에 셋까지 나옴', elite:'강한 적. 유물과 장비를 떨어뜨림', boss:'이 층의 주인', shop:'잔돈으로 카드, 유물, 소모품 구입', rest:'체력 회복이나 카드 강화', event:'무슨 일이 생길지 모름', chest:'장비와 유물', ghost:'틀렸던 문제로만 전투. 잉크 2배'};
function status(){ return `<div class="st-row"><span>체력 <b>${S.hp} / ${S.maxhp}</b></span>${money(S.coin, 'coin')}<button type="button" class="textbtn" data-a="deck">카드 ${S.deck.length}장</button><button type="button" class="textbtn" data-a="relics">유물 ${S.relics.length}개</button></div>`; }
// 판 목표 3개: 지도 위 한 줄, 누르면 자세히
function runGoals(){ const l = E.goalView(S); return l.length ? `<button type="button" class="rgoals" data-a="goals" aria-label="판 목표 자세히 보기">${l.map(g => `<span class="${g.got ? 'ok' : ''}"><small>${g.s}</small><b>${g.got ? '달성' : `${g.now} / ${g.n}`}</b>${meter(g.now / g.n)}</span>`).join('')}</button>` : ''; }
const goalRows = () => `<ul class="rows">${E.goalView(S).map(g => `<li><span><b>${g.text}</b><br><small>${g.now} / ${g.n}</small></span><small class="${g.got ? 'done' : ''}">${g.got ? '달성' : `잉크 ${E.goalInk(S)}`}</small></li>`).join('')}</ul>`;
const wonGoals = o => (o.goals || []).map(id => `<li>${gi('r-stamp')}<span><b>판 목표 달성</b><br><small>${RUNGOALS[id].text}. 잉크 ${E.goalInk(S)}</small></span></li>`).join('') + (o.goalGear ? gearLine(o.goalGear) : '');
function map(){
  show('map'); const R = E.reach(S), next = S.pos ? S.pos[0] + 1 : 0, X = (i, n) => n === 1 ? 50 : 18 + i * 64 / (n - 1), Y = r => 88 - r * 79 / (S.map.length - 1);
  const jit = (r, i) => ((r * 7 + i * 13) % 5 - 2) * 1.3; let lines = '';
  S.map.forEach((row, r) => row.forEach((n, i) => n.to.forEach(j => { const on = S.pos && r === S.pos[0] && i === S.pos[1] || n.done && S.map[r + 1][j].done, m = S.map[r + 1].length; lines += `<line x1="${X(i, row.length) + jit(r, i)}" y1="${Y(r)}" x2="${X(j, m) + jit(r + 1, j)}" y2="${Y(r + 1)}" class="${on ? 'on' : ''}"/>`; })));
  $('map').innerHTML = `<header class="top"><h1 class="where">${STAGES[S.stage].name}</h1><button class="iconbtn" data-sound type="button"></button><button class="textbtn" data-a="home" type="button">나가기</button></header>${status()}${runGoals()}
    <div class="mapbox"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${S.map.map((row, r) => row.map((n, i) => { const can = r === next && R.includes(i), here = S.pos && S.pos[0] === r && S.pos[1] === i; return `<button type="button" class="node n-${n.t}${can ? ' can' : ''}${n.done ? ' done' : ''}${here ? ' here' : ''}" style="left:${X(i, row.length) + jit(r, i)}%;top:${Y(r)}%" ${can ? `data-go="${i}"` : 'disabled'} aria-label="${r + 1}칸 ${NODE[n.t]}${here ? ', 지금 위치' : ''}">${gi('n-' + n.t)}<span>${NODE[n.t]}</span></button>`; }).join('')).join('')}</div><p class="hint" id="mapHint">${S.pos ? '갈 곳을 고르세요.' : '아래에서 위로 올라가요. 첫 칸을 고르세요.'}</p>`; paintSound();
}
function deckDlg(title, act, filter = () => true){ const l = S.deck.map((c, i) => ({c, i})).filter(x => filter(x.c)); const b = pop(title, l.length ? `<div class="deck">${l.map(x => act ? `<button type="button" class="${slipCls(x.c)}" data-i="${x.i}">${slipIn(x.c)}</button>` : `<div class="${slipCls(x.c)}">${slipIn(x.c)}</div>`).join('')}</div>` : '<p>고를 카드가 없어요.</p>'); fitSlips(b); if (act) first(b).onclick = e => { const x = e.target.closest('[data-i]'); if (x){ $('pop').close(); act(+x.dataset.i); } }; }
function runBtn(a){
  if (a === 'home'){ save(); hub('stage'); return true; } if (a === 'deck'){ deckDlg(`카드 ${S.deck.length}장`); return true; }
  if (a === 'goals'){ pop('이번 판 목표', `${goalRows()}<p class="hint">${lines('전투가 끝날 때마다 확인해요. 모두 달성하면 장비 1개를 더 받아요.')}</p>`); return true; }
  if (a === 'relics'){ pop('가진 유물', S.relics.length ? `<ul class="rows">${S.relics.map(r => `<li>${gi('r-' + r)}<span><b>${RELICS[r].name}</b> ${gtag(RELICS[r].g)}<br>${RELICS[r].text}</span></li>`).join('')}</ul>` : '<p>' + lines('아직 없어요. 정예, 서류함, 매점에서 나와요.') + '</p>'); return true; }
}
// 칸에 들어갈 때 나오는 장면: 5번째 칸의 난로·서류함, 첫 매점, 우두머리 앞. 장면이 없는 난로에서는 동료끼리의 대화
function nodeTale(r, t){
  const id = t === 'boss' ? 'boss' + S.stage : t === 'shop' ? 'shop' + chOf(S.stage) : r === 4 && (t === 'rest' || t === 'chest') ? 'mid' + S.stage : '';
  if (id && canTell(id)) return story(id, route); if (id) return once(id, t === 'rest' ? () => camp(route) : route); t === 'rest' ? camp(route) : route();
}
$('map').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; if (runBtn(b.dataset.a)) return; if (b.dataset.go === undefined) return;
  const i = +b.dataset.go, r = S.pos ? S.pos[0] + 1 : 0, t = S.map[r][i].t;
  const go = () => { E.enter(S, i); dealt = false; save(); sfx.stamp(); nodeTale(r, t); };
  has('n-' + t) || t === 'battle' ? go() : pop(NODE[t], `<div class="big-i">${gi('n-' + t)}</div><p>${NODE_TEXT[t]}</p>`, '들어가기', () => { M().seenStory.push('n-' + t); go(); }, '돌아가기');
};

/* 보상, 서류함, 매점, 난로, 사건 */
const relicCard = (r, a) => `<button type="button" class="offer" ${a}><span class="ri r${RELICS[r].g}">${gi('r-' + r)}</span><span><strong>${RELICS[r].name}</strong>${gtag(RELICS[r].g)}<span class="d">${RELICS[r].text}</span></span></button>`;
const cardOffer = (c, a, x = '') => `<button type="button" class="offer" ${a}><span class="${slipCls({c})}">${slipIn({c})}</span><span><strong>${unit(c)}</strong>${gtag(CARDS[c].g)}<span class="d">${effLong({c})}</span>${x}</span></button>`;
const gearLine = u => { const it = G.find(u); return it ? `<li class="r${it.g}">${gi(it.k)}<span><b>${G.gearName(it)}</b> ${gtag(it.g)}<br><small>${G.gearText(it).join(', ')}</small></span></li>` : ''; };
const upsText = l => l.map(h => `<li>${face(h)}<span><b>${HEROES[h].name} ${M().heroes[h].lv}레벨</b><br><small>${G.openSkill(h) >= 0 ? '새 스킬을 고를 수 있음. 판이 끝나면 동료 화면에서 선택' : G.freeTrait(h) >= 0 ? '선택 특성 칸이 비어 있음. 판이 끝나면 동료 화면에서 선택' : sagaNew(h) ? '새 사연이 열림. 판이 끝나면 동료 화면에서 보기' : '최대 체력 1, 위력 2% 증가'}</small></span></li>`).join('');
function room(){
  show('room'); const o = S.offer, p = S.phase; $('room').dataset.p = p; $('room').style.setProperty('--bg', `url(img/${STAGES[S.stage].bg}.webp)`); let h = '';
  if (p === 'reward') h = `<h1${(o.foes || []).length > 1 ? ' class="long"' : ''}>${names([].concat(o.foes || o.foe))} <span class="nb">처리 완료</span></h1><p class="gain">${money(o.coin, 'coin')}${money(o.ink)}<span>체력 ${o.heal} 회복</span><span>경험치 ${o.xp}</span></p>${o.ups.length || o.gear || o.item || o.goals?.length || (o.note !== null && o.note !== undefined) ? `<ul class="rows">${wonGoals(o)}${upsText(o.ups)}${o.gear ? gearLine(o.gear) : ''}${o.item ? `<li>${gi('c-' + o.item)}<span><b>${SUPPLY[o.item].name}</b><br><small>${SUPPLY[o.item].text}</small></span></li>` : ''}${o.note >= 0 && o.note !== null ? `<li>${gi('m-note')}<span><b>쪽지 ${o.note + 1}</b><br><small>${NOTES[o.note]}</small></span></li>` : ''}</ul>` : ''}
    ${o.relics ? `<h2>유물 하나 고르기</h2><div class="offers">${o.relics.map(r => relicCard(r, `data-relic="${r}"`)).join('')}</div>` : ''}${o.cards.length ? `<h2>카드 한 장 고르기</h2><div class="offers">${o.cards.map(c => cardOffer(c, `data-card="${c}"`)).join('')}</div><button type="button" class="btn full" data-skipcard>대신 잔돈 15 받기</button>` : ''}${!o.relics && !o.cards.length ? '<button type="button" class="btn primary full" data-leave>지도로</button>' : ''}`;
  if (p === 'chest') h = `<div class="room-art">${gi('n-chest')}</div><h1>서류함</h1><p>자물쇠는 이미 부서져 있다.</p><ul class="rows">${gearLine(o.gear)}</ul>${o.relics ? `<h2>유물 하나 고르기</h2><div class="offers">${o.relics.map(r => relicCard(r, `data-relic="${r}"`)).join('')}</div>` : '<button type="button" class="btn primary full" data-leave>지도로</button>'}`;
  if (p === 'shop') h = `<h1>${NODE.shop}</h1><p>주인이 주판을 튕기며 값을 부른다.</p><div class="offers">${o.l.map((x, i) => { const pr = `<span class="price${S.coin < x.p ? ' no' : ''}">${x.sold ? '팔림' : `${gi('m-coin')}${x.p}${x.sale ? ' <em>할인</em>' : ''}`}</span>`, at = `data-buy="${i}" ${x.sold || S.coin < x.p ? 'disabled' : ''}`; return x.k === 'card' ? cardOffer(x.v, at, pr) : x.k === 'relic' ? relicCard(x.v, at).replace('</span></button>', `${pr}</span></button>`) : `<button type="button" class="offer" ${at}><span class="ri r${SUPPLY[x.v].g}">${gi('c-' + x.v)}</span><span><strong>${SUPPLY[x.v].name}</strong>${gtag(SUPPLY[x.v].g)}<span class="d">${SUPPLY[x.v].text}</span>${pr}</span></button>`; }).join('')}</div>
    <div class="acts"><button type="button" class="btn" data-sv="heal" ${o.healed || S.coin < o.heal || S.hp >= S.maxhp ? 'disabled' : ''}>체력 18 회복, 잔돈 ${o.heal}</button><button type="button" class="btn" data-sv="cut" ${o.cutDone || S.coin < o.cut || S.deck.length <= 5 ? 'disabled' : ''}>카드 1장 제거, 잔돈 ${o.cut}</button></div><button type="button" class="btn primary full" data-leave>지도로</button>`;
  if (p === 'rest') h = `<h1>난로</h1><p>${lines('불씨가 남아 있다. 한 가지만 할 시간이 있다.')}</p>${o.done ? '<button type="button" class="btn primary full" data-leave>지도로</button>' : `<div class="choices"><button type="button" data-rest="heal"><b>눈 붙이기</b><small>체력 ${Math.min(S.maxhp - S.hp, Math.round(S.maxhp * .4))} 회복</small></button><button type="button" data-rest="up"><b>카드 다듬기</b><small>카드 1장 위력 30% 증가</small></button><button type="button" data-rest="cut"><b>태우기</b><small>카드 1장 제거</small></button></div>`}`;
  if (p === 'event'){ const v = S.event, ev = EVENTS[v.id]; h = `<div class="room-art">${gi('n-event')}</div><h1>${ev.name}</h1><p class="ev">${lines(ev.text)}</p>${v.stage === 'ask' ? `<div class="choices">${ev.opts.map((x, i) => `<button type="button" data-opt="${i}" ${x.need && !x.need(S) ? 'disabled' : ''}><b>${x.t}</b><small>${x.d}</small></button>`).join('')}</div>` : `<p class="out">${esc(v.out)}</p>${v.note >= 0 ? `<blockquote>${NOTES[v.note]}</blockquote>` : ''}<button type="button" class="btn primary full" data-leave>지도로</button>`}`; }
  $('room').innerHTML = `<header class="top"><p class="where">${STAGES[S.stage].short} ${S.pos[0] + 1}/8칸</p><button class="iconbtn" data-sound type="button"></button><button class="textbtn" data-a="home" type="button">나가기</button></header>${status()}<div class="room-in">${h}</div>`; paintSound(); fitSlips($('room'));
}
$('room').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (runBtn(d.a)) return; const o = S.offer, redo = () => { save(); const y = scrollY; route(); scrollTo(0, y); };
  if ('leave' in d){ E.leave(S); save(); return route(); }
  if (d.relic){ if (S.phase === 'chest'){ E.takeRelic(S, d.relic); o.relics = null; } else E.reward(S, 'relic', d.relic); sfx.stamp(); toast(`${RELICS[d.relic].name} 획득`); return redo(); }
  if (d.card || 'skipcard' in d){ E.reward(S, d.card ? 'card' : 'skip', d.card); sfx.stamp(); if (!o.relics) E.leave(S); return redo(); }
  if (d.buy){ if (E.buy(S, +d.buy)) sfx.stamp(); else toast('소모품 칸이 가득 찼어요'); return redo(); }
  if (d.sv === 'heal'){ E.service(S, 'heal'); sfx.block(); return redo(); } if (d.sv === 'cut') return deckDlg('제거할 카드', i => { E.service(S, 'cut', i); redo(); });
  if (d.rest === 'heal'){ const n = E.rest(S, 'heal'); toast(`체력 ${n} 회복`); sfx.block(); return redo(); }
  if (d.rest) return deckDlg(d.rest === 'up' ? '다듬을 카드' : '태울 카드', i => { E.rest(S, d.rest, i); sfx.stamp(); redo(); }, c => d.rest !== 'up' || (!c.up && !c.curse));
  if (d.opt){ const i = +d.opt, x = EVENTS[S.event.id].opts[i]; S.event.opt = i;
    if (x.quiz){ const id = E.eventQ(S); S.open = {at:'event', q:id, order:OPTS, stage:'ask', half:0, expr:'', tape:[]}; save(); return ask(); }
    if (x.do === 'remove') return deckDlg('파쇄할 카드', k => { E.eventDo(S, 'remove', k); redo(); }); E.eventDo(S, x.do); sfx.card(); return redo(); }
};

/* 판의 끝. 쓰러진 장면은 lose1~4를 차례로, 판마다 하나 */
const loseId = () => [1,2,3,4].map(i => 'lose' + i).find(id => STORY[id] && !has(id));
function over(){
  const win = S.phase === 'clear', st = STAGES[S.stage];
  if (!S.told){ S.told = 1; save(); const id = win ? 'out' + S.stage : loseId(); if (id) return once(id, over); }
  show('over'); const s = S.stats, o = S.offer = S.offer || {ups:[]}, nw = o.nw = o.nw || G.unlock(); save(); const gear = s.gear.map(gearLine).join('');
  const up = CHAPTERS[st.ch].st[G.nth(S.stage) + 1], next = up !== undefined && G.isOpen(up) && M().st['b' + S.stage] === 1 ? `${iga(STAGES[up].name)} 열렸어요.` : S.diff < 2 ? '더 높은 난이도에 도전할 수 있어요.' : '가장 높은 난이도까지 끝냈어요.';
  $('over').innerHTML = `<h1>${win ? '보고서 <span class="nb">회수 완료</span>' : '회수 실패'}</h1><p>${lines(win ? `${names([].concat(st.boss).filter(k => FOES[k].boss))} 처리 완료. ${next}` : `${FOES[S.lostTo] ? `${FOES[S.lostTo].name}에게 쓰러졌어요. ` : ''}경험치와 잉크, 장비는 그대로 남아요.`)}</p>
    <dl class="sum"><dt>맞힌 문제</dt><dd>${s.n}문제 중 ${s.right}문제 (${s.n ? Math.round(s.right / s.n * 100) : 0}%)</dd>${s.rule ? `<dt>판정</dt><dd>${s.rule}번 중 ${s.ruleOk}번 맞힘</dd>` : ''}<dt>최고 연속 정답</dt><dd>${s.best}문제</dd><dt>치명타</dt><dd>${s.crit}번</dd><dt>직접 입력 성공</dt><dd>${s.typed}번</dd><dt>푼 저주</dt><dd>${s.cleared}장</dd><dt>얻은 경험치</dt><dd>${Math.round(s.xp)}</dd><dt>얻은 잉크</dt><dd>${s.ink}</dd></dl>
    ${nw.heroes.length || nw.traits.length ? `<div><h2>새로 열림</h2><ul class="rows">${nw.heroes.map(h => `<li>${face(h)}<span><b>동료, ${HEROES[h].name}</b><br><small>사무실에서 대기 중</small></span></li>`).join('')}${nw.traits.map(t => traitLine(t).replace('<b>', '<b>특성, ')).join('')}</ul></div>` : ''}
    ${E.goalView(S).length ? `<div><h2>판 목표</h2>${goalRows()}${o.goalGear ? '<p class="hint">셋을 다 채워 장비 1개를 더 받았어요.</p>' : ''}</div>` : ''}
    ${o.ups.length || gear ? `<ul class="rows">${upsText(o.ups)}${gear}</ul>` : ''}
    ${s.wrong.length ? `<div class="miss"><h2>이번 판에 틀린 문제 ${s.wrong.length}개</h2><ul class="rows">${s.wrong.map(i => `<li><button type="button" class="unit" data-q="${i}"><span><b>${eng(topic(QS[i]))}</b><br><small>${gist(QS[i])}</small></span></button></li>`).join('')}</ul></div>` : ''}<button class="btn primary full" type="button" data-home>사무실로</button>`;
}
$('over').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.q) return review(b.dataset.q); if ('home' in b.dataset){ const win = S.phase === 'clear'; if (win) setPick(G.topOf(chOf(S.stage))); S = null; save(); hub(win ? 'stage' : 'hero'); } };

/* 새 버전. BUILD는 이 화면이 몇 번째 판인지(sw.py가 sw.js와 함께 고침). 저장된 판 번호는 서비스 워커가 만든 저장소 이름 cfacard-N.
   새 판이 자리를 잡으면 처음 화면과 사무실에서는 한 번 다시 열고, 판 안에서는 알림만 띄웠다가 사무실로 나올 때 다시 엶 */
const APP = '1.0', BUILD = 1, SW = navigator.serviceWorker, tabMem = {get(k){ try { return sessionStorage.getItem(k); } catch(e){ return null; } }, set(k, v){ try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); return true; } catch(e){ return false; } }};
let stale = 0, asked = Date.now();
const savedNo = async () => { try { return Math.min(...(await caches.keys()).map(k => +(/^cfacard-(\d+)$/.exec(k) || [])[1]).filter(Boolean)); } catch(e){ return 0; } };
async function askNo(){ const n = await savedNo(); if ($('verNo')) $('verNo').textContent = n > 0 && n < Infinity ? `cfacard-${n}` : '없음'; }
const idle = () => (!$('title').hidden || !$('hub').hidden) && $('story').hidden && $('sheet').hidden && !$('pop').open;
// 이 판 때문에 다시 열었다는 것을 적어 둘 수 없으면 끝없이 다시 열릴 수 있어 그대로 둠
function reopen(t){ if (!tabMem.set('cfNew', stale)){ stale = 0; return false; } tabMem.set('cfBack', JSON.stringify([t, sub])); save(); location.reload(); return true; }
async function newRuled(){
  const n = await savedNo(); if ($('verNo')){ askNo(); if (n === BUILD) $('verMsg').textContent = '최신 버전이에요.'; }
  if (!(n > BUILD && n < Infinity) || tabMem.get('cfNew') === String(n)) return;      // 이 화면이 이미 새 판이거나, 이 판 때문에 한 번 다시 연 뒤
  stale = n; if (!idle() || !reopen($('title').hidden ? tab : '')) toast('새 버전이 있어요');
}
// 새 판이 있는지 물어봄. null 저장된 판 없음, off 연결 끊김, new 받는 중, same 최신
async function lookNew(){ asked = Date.now(); try { const r = await SW?.getRegistration(); if (!r) return null; await r.update(); return r.installing || r.waiting ? 'new' : 'same'; } catch(e){ return 'off'; } }
async function checkNew(b){
  const say = t => { if ($('verMsg')) $('verMsg').innerHTML = lines(t); }; b.disabled = true; say('확인하는 중이에요.'); const r = await lookNew(); b.disabled = false; askNo();
  say(r === null ? '이 브라우저에는 저장된 버전이 없어요. 열 때마다 새로 받아요.' : r === 'off' ? '연결이 끊겨 확인하지 못했어요. 잠시 뒤에 다시 눌러 주세요.' : r === 'new' ? '새 버전을 받고 있어요. 다 받으면 자동으로 바뀌어요.' : '최신 버전이에요.');
}
if (SW){
  // 창이 열려 있어 미뤘다면 그 창을 닫을 때 바로 다시 엶
  $('pop').addEventListener('close', () => { if (stale && idle()) reopen($('title').hidden ? tab : ''); });
  // 넘겨받았다는 신호는 옛 저장본을 지우기 전에 옴. 다 지워 자리를 잡은 뒤에 몇 번째 판인지 봄
  SW.addEventListener('controllerchange', () => { const w = SW.controller; if (!w || w.state === 'activated') return newRuled(); w.addEventListener('statechange', () => { if (w.state === 'activated') newRuled(); }); });
  newRuled(); setTimeout(lookNew, 4000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - asked > 6e5) lookNew(); });
}

firstPick();
const back = JSON.parse(tabMem.get('cfBack') || 'null'); tabMem.set('cfBack', null); if (back){ sub = back[1]; toast('새 버전으로 바꿨어요'); }
S && S.open ? route() : back?.[0] ? hub(back[0]) : title();
