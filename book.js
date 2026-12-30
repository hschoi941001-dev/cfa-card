// 과목 고르기, 게시판(목표·의뢰·업적), 서재(단원·오답·비교·이야기·쪽지·도감), 설정
const SUBS = [['daily','목표'],['card','단원'],['wrong','오답'],['vs','비교'],['tale','이야기'],['note','쪽지'],['dex','도감'],['set','설정']];
// 보고 있는 과목. 따로 고르지 않았으면 승강기에서 고른 과목
const lc = () => logCh >= 0 && logCh !== null && G.ready(logCh) ? logCh : G.ready(chOf(pickStage)) ? chOf(pickStage) : SUBJ()[0]?.id || 0;
// 화면 안에서 고른 것. at 틀마다의 스크롤 자리, md 업적, wr 과목마다 보던 오답, nt 쪽지, dx 도감, vs 비교표의 층과 갈래, hit 방금 누른 것(다시 그릴 때 한 번만 연출), way 오답을 넘긴 쪽
const BK = {at:{}, md:null, wr:[], nt:[], dx:{}, vs:{}, hit:'', way:0};
const prize = r => r.ink ? {i:'m-ink', t:r.ink, g:0} : {i:'n-chest', t:GRADE[r.gear], g:r.gear};
const giftBox = r => { const o = prize(r); return `<span class="cell r${o.g} bd-gift">${gi(o.i)}<b>${o.t}</b></span>`; };
const thin = k => `<span class="bk-thin"><i style="transform:scaleX(${k})"></i></span>`;
const glyph = n => (/^[eu]-/.test(n) ? eu : gi)(n);
/* 과목 고르기. 화살표는 한 과목씩, 가운데를 누르면 열 과목이 한 판에. 게시판에는 첫걸음(-1), 도감에는 유물(r)이 더 있음 */
const subList = () => [...(sub === 'daily' ? [-1] : []), ...SUBJ().map(c => c.id), ...(sub === 'dex' ? ['r'] : [])];
const subNow = () => subList().includes(logCh) ? logCh : sub === 'daily' ? goalNow() : lc();
const subFace = k => k === 'r' ? {i:'r-lamp', n:'유물'} : k < 0 ? {i:'u-flag', n:'첫걸음'} : {i:SICON[k], n:CHAPTERS[k].en, sub:CHAPTERS[k].sub, en:1};
const subNews = k => sub === 'daily' && !!G.goalOf(k)?.done;
function bkSubs(){
  const on = subNow(), f = subFace(on), more = subList().some(k => k !== on && subNews(k));
  return `<div class="sj" role="group" aria-label="과목"><button type="button" class="sj-a" data-turn="-1" aria-label="앞 과목">${eu('u-back')}</button><button type="button" class="sj-m" data-subs aria-label="${f.sub || f.n}, 과목 고르기">${glyph(f.i)}<b${f.en ? ' lang="en"' : ''}>${f.n}</b>${more ? '<i class="dot"></i>' : ''}</button><button type="button" class="sj-a" data-turn="1" aria-label="다음 과목">${eu('u-next')}</button></div>`;
}
function turnSub(k){ logCh = k === 'r' ? 'r' : +k; sfx.card(); hub(); }
function subDlg(){
  const on = subNow(), b = lowPop('과목 고르기', `<div class="sj-g">${subList().map(k => { const f = subFace(k), p = k >= 0 && G.passInfo(k); return `<button type="button" class="${f.en ? '' : 'one'}" data-lc="${k}" aria-pressed="${k === on}">${glyph(f.i)}<b${f.en ? ' lang="en"' : ''}>${f.sub || f.n}</b>${p ? aimBar(p) : ''}${subNews(k) ? '<i class="dot"></i>' : ''}</button>`; }).join('')}</div>`);
  sfx.card(); b.onclick = e => { const x = e.target.closest('[data-lc]'); if (!x) return; $('pop').close(); turnSub(x.dataset.lc); };
}
function vLog(){
  const old = $('hubMain').querySelector('[data-k]')?.dataset.k, page = SUBS.findIndex(x => x[0] === sub), k = page && sub !== 'set' ? page * 100 + (sub === 'tale' ? 0 : subNow() === 'r' ? 99 : subNow()) : sub;
  queueMicrotask(settle); if (sub === 'daily') return vBoard(old !== k); if (sub === 'set') return lSet(old !== k);
  return vBook(k, old > 0 ? Math.sign(k - old) : 2);
}
// 다시 그린 뒤: 틀마다 보던 자리로 돌려놓고, 소리 단추의 그림을 채움. 진열장을 처음 열 때는 고른 훈장이 보이는 자리로
function settle(){ const low = e => e.getBoundingClientRect().bottom; $('hubMain').querySelectorAll('[data-keep]').forEach(e => { const k = e.dataset.keep, on = BK.at[k] === undefined && (k === 'md' ? e.querySelector('[aria-pressed=true]') : k === 'tale' && e.querySelector('.now')); e.scrollTop = on ? low(on) - low(e) + 14 : BK.at[k] || 0; }); if (sub === 'set') paintSound(); BK.hit = ''; BK.way = 0; }

/* 게시판: 큰 편지는 단계 목표, 비뚤게 꽂힌 쪽지 셋은 오늘의 의뢰, 아래 진열장은 업적 */
function vBoard(fresh){
  const d = G.today(), ink = Math.round(30 * (1 + (M().office.board || 0) * .25));
  return `<section class="bd${fresh ? ' fresh' : ''}" data-k="daily"><span class="bd-cork"></span>${bdGoal(subNow())}<div class="bd-q"><span class="tag">오늘의 의뢰</span>${d.q.map((x, i) => bdNote(x, i, ink)).join('')}${bdBag(d)}</div>${bdCase()}</section>`;
}
function bdGoal(ch){
  const g = G.goalOf(ch), of = goalsOf(ch).length, n = Math.min((ch < 0 ? M().first : M().goals[ch]) + 1, of), head = `<i class="bd-pin"></i><header>${bkSubs()}<button type="button" class="more bd-all" data-steps="${ch}" aria-label="전체 단계 ${n} / ${of}">단계<b>${n} / ${of}</b></button></header>`;
  if (!g) return `<article class="bd-goal end">${head}<div class="bd-main"><div><h2>${ch < 0 ? '첫걸음 끝' : `${eng(CHAPTERS[ch].en)} 목표 끝`}</h2><p>${of}단계를 모두 마쳤음</p></div></div><span class="bar gold"><i></i><b>${of} / ${of}</b></span><i class="bd-clear"></i></article>`;
  return `<article class="bd-goal${g.done ? ' ok' : ''}${BK.hit === 'goal' ? ' swap' : ''}">${head}<div class="bd-main"><div><h2>${g.name}</h2><p>${g.text}</p></div>${giftBox(g.reward)}</div>${g.done ? `<button type="button" class="btn gold" data-claim="${ch}">${gift(g.reward)} 받기</button>` : `<span class="bar"><i style="transform:scaleX(${g.now / g.goal})"></i><b>${g.now} / ${g.goal}</b></span>`}</article>`;
}
// 의뢰마다의 그림
const CHORE = {right:'r-bundle', crit:'w-audit', typed:'r-calc', fresh:'r-ledger', redo:'n-ghost', win:'n-battle', big:'n-elite', lift:'i-curse', skill:'e-charge'};
// 쪽지 폭에 맞춰 두 줄로: '다시'나 숫자 앞에서 끊음
const twoLine = t => t.length < 11 ? t : t.replace(/ (?=다시)|^(.{5,}?) (?=\d+[번개장] \S+$)/, '$1<br>');
const boxes = (n, of) => `<span class="bd-box">${Array.from({length:of}, (_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}</span>`;
function bdNote(x, i, ink){
  const [t, goal, key] = DAILY[x.i], n = x.got ? goal : Math.min(x.n, goal), ok = n >= goal;
  return `<button type="button" class="bd-n bd-${i}${x.got ? ' got' : ok ? ' ok' : ''}${BK.hit === 'day' + i ? ' slam' : ''}" data-day="${i}" ${ok && !x.got ? '' : 'disabled'} aria-label="${t}, ${n} / ${goal}, 잉크 ${ink}${x.got ? ', 받음' : ok ? ' 받기' : ''}"><i class="bd-pin"></i><b class="bd-t">${twoLine(t)}</b>${ok ? '' : `<span class="bd-pic">${glyph(CHORE[key])}</span>`}<span class="bd-do">${goal < 6 ? boxes(n, goal) : `${thin(n / goal)}<small>${n} / ${goal}</small>`}</span><span class="bd-ink">${gi('m-ink')}${ink}</span>${ok ? `<i class="bd-ok"></i>${x.got ? '' : `<span class="bd-tool">${gi('r-stamp')}</span>`}` : ''}</button>`;
}
// 셋을 다 받으면 열리는 봉투
function bdBag(d){
  const n = d.q.filter(x => x.got).length, can = n > 2 && !d.all;
  return `<button type="button" class="bd-n bd-bag${d.all ? ' got' : can ? ' ok' : ''}" data-dayall ${d.all ? 'disabled' : ''} aria-label="셋 다 끝내기, 고급 이상 장비 1개, ${d.all ? '받음' : can ? '받기' : `${n} / 3`}">${gi(d.all ? 'n-chest' : 'c-envelope')}<span class="tag">${d.all ? '받음' : can ? '장비 받기' : '다 끝내면 장비'}</span>${can ? '<i class="dot"></i>' : ''}</button>`;
}
// 업적마다의 그림. 숫자는 그 층 우두머리의 모습
const MEDAL = {first:'r-stamp', r100:'a-inkpad', r300:'r-clock', r1000:'r-seal', r2500:'a-watch', q20:'r-clip', q40:'r-bundle', q60:'r-carry', q200:'u-deck', q420:'u-book', q840:'r-ledger', crit30:'w-audit', crit100:'a-lens', typed20:'w-abacus', typed80:'r-calc', redo15:'m-coin', redo40:'a-purse', curse20:'i-curse', streak8:'e-charge', s1:0, b1:1, b2:2, b3:3, b4:4, b5:5, b6:6, b7:7, b8:8, b9:9, b10:10, b11:11, all12:'u-crown', s1x5:'n-boss', pass1:'u-flag', pass5:'r-ribbon', pass10:'u-map', jud60:'w-scale', jud200:'u-swap', hard:'r-lamp', hell:'e-burn', star10:'m-star', star39:'a-badge', star150:'r-fan', epic:'n-chest', legend:'r-key', hero5:'u-heart', hero10:'w-pen', note12:'m-note', note60:'a-memo', note120:'m-story', day7:'u-cal', multi20:'e-all', kill100:'w-sweeper'};
const medalPic = id => typeof MEDAL[id] === 'number' ? img(FOES[uniq([].concat(STAGES[MEDAL[id]].boss))[0]].art, 'md-boss') : glyph(MEDAL[id] || 'm-star');
// 받을 수 있는 것, 받은 것, 많이 찬 것 차례. 고르지 않았으면 받을 것이나 가장 많이 찬 것을 아래에 보여 줌
function bdCase(){
  const l = G.achState(), can = a => !a.got && a.now >= a.goal, w = a => can(a) ? 3 : a.got ? 2 : a.now / a.goal; l.sort((a, b) => w(b) - w(a));
  const at = l.find(a => a.id === BK.md) || l.find(a => !a.got) || l[0];
  return `<div class="bd-case"><span class="tag">업적 ${l.filter(a => a.got).length} / ${l.length}</span><div class="md-g" data-keep="md">${l.map(a => `<button type="button" class="md${a.got ? ' got' : can(a) ? ' ok' : ''}${BK.hit === 'md' + a.id ? ' new' : ''}" style="--p:${Math.floor(a.now / a.goal * 100)}" data-md="${a.id}" aria-pressed="${a === at}" aria-label="${a.name}${a.got ? ', 받음' : can(a) ? ', 받을 수 있음' : ''}">${medalPic(a.id)}${can(a) ? '<i class="dot"></i>' : ''}</button>`).join('')}</div>${mdSay(at)}</div>`;
}
const mdSay = a => `<div class="md-say" aria-live="polite"><p><b>${a.name}</b><small>${a.text}</small></p>${a.got ? '<i class="md-ok" role="img" aria-label="받음"></i>' : a.now >= a.goal ? `<button type="button" class="btn gold" data-ach="${a.id}">${gi('m-ink')}${a.ink}</button>` : `<span class="md-n"><b>${fmt(a.now)} / ${fmt(a.goal)}</b><small>${gi('m-ink')}${a.ink}</small></span>`}</div>`;
// 전체 단계: 결재 칸에 도장이 하나씩 찍힘. 누른 칸의 내용은 아래에
function stepDlg(ch){
  sfx.card(); const l = goalsOf(ch), n = ch < 0 ? M().first : M().goals[ch], g = G.goalOf(ch), b = pop(ch < 0 ? '첫걸음 목표' : `${eng(CHAPTERS[ch].en)} 목표`, `<div class="sc"><ol class="sc-g">${l.map((x, i) => `<li${i === l.length - 1 ? ` style="grid-column:span ${4 - i % 4}"` : ''}><button type="button" class="${i < n ? 'ok' : i === n ? 'now' : ''}" data-i="${i}" aria-label="${i + 1}단계 ${x[0]}${i < n ? ', 끝냄' : ''}">${i < n ? '' : i + 1}</button></li>`).join('')}</ol><div class="sc-say" aria-live="polite"></div></div>`);
  const say = i => { const x = l[i]; b.querySelectorAll('[data-i]').forEach((e, k) => e.setAttribute('aria-pressed', k === i)); b.querySelector('.sc-say').innerHTML = `<p><b>${x[0]}</b><small>${x[1]}</small></p>${giftBox(x[4])}${i === n && g ? `<span class="bar"><i style="transform:scaleX(${g.now / g.goal})"></i><b>${g.now} / ${g.goal}</b></span>` : ''}`; };
  say(Math.min(n, l.length - 1)); b.onclick = e => { const x = e.target.closest('[data-i]'); if (x){ sfx.card(); say(+x.dataset.i); } };
}

/* 서재: 큰 책 한 권. 위의 책갈피가 여섯 쪽, 쪽 머리에서 과목을 고름. turn 2 처음 펼침, 1 앞으로, -1 뒤로 넘김 */
function vBook(k, turn){
  const on = sub === 'tale' ? 0 : subNow(), [side, body] = ({card:bkCards, wrong:bkWrong, vs:bkVs, tale:bkTale, note:bkNotes, dex:bkDex})[sub](on);
  return `<section class="bk${turn === 2 ? ' fresh' : ''}" data-k="${k}"><nav class="bk-tabs" aria-label="서재">${SUBS.slice(1, 7).map(([s, n]) => `<button type="button" data-sub="${s}" class="${s === sub ? 'on' : ''}" aria-pressed="${s === sub}">${n}</button>`).join('')}</nav>
    <div class="bk-page"><header class="bk-top">${sub === 'tale' ? '' : bkSubs()}${side}</header>${body}${turn && turn !== 2 ? `<i class="bk-leaf${turn < 0 ? ' back' : ''}"></i>` : ''}</div></section>`;
}
const tally = (a, b, t) => `<p class="bk-n"><small>${t}</small><b>${a} / ${b}</b></p>`;
// 단원: 카드 앨범
function bkCards(ch){
  const p = G.passInfo(ch), one = c => { const l = G.byCard[c], n = okCount(l), s = starOf(c); return `<button type="button" class="bk-c" data-unit="${c}" aria-label="${esc(CARDS[c].name)}, 별 ${s}개, ${l.length}문항 중 ${n}문항 맞힘"><span class="${slipCls({c})}">${slipIn({c})}</span><span class="bk-st">${[1, 2, 3].map(i => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</span>${thin(n / l.length)}</button>`; };
  return [aimBar(p), `<div class="bk-in" data-keep="card${ch}">${CHAPTERS[ch].st.filter(G.made).map(s => `<h2 class="ribbon bk-fl">${floorName(STAGES[s])}</h2><div class="bk-cards">${Object.keys(CARDS).filter(c => CARDS[c].st === s && G.byCard[c]).map(one).join('')}</div>`).join('')}</div>`];
}
// 오답: 붉은 펜 자국이 있는 장부. 한 번에 한 문제
const stem = q => en(q.std ? q.full : [...(q.passage || []), q.q].join(' '));      // 문제의 앞부분. 해설은 답을 고른 뒤에만
function bkWrong(ch){
  const l = E.wrongs(CHAPTERS[ch].st[0]), n = l.length, at = BK.wr[ch] = Math.max(0, Math.min(BK.wr[ch] || 0, n - 1)), i = l[at], q = QS[i];
  if (!n) return [tally(0, 0, '오답').replace('0 / 0', '0'), G.ids[ch].some(i => prog[i]) ? '<div class="wr none"><i class="wr-end"></i><p>틀린 문제를 모두 다시 맞혔어요.</p></div>' : `<div class="wr none">${gi('m-note')}<p>아직 푼 문제가 없어요.</p></div>`];
  return [`<div class="wr-nav${n > 9 ? ' long' : ''}"><button type="button" class="iconbtn" data-wr="-1" aria-label="앞 문제" ${at ? '' : 'disabled'}>${eu('u-back')}</button><b>${at + 1} / ${n}</b><button type="button" class="iconbtn" data-wr="1" aria-label="다음 문제" ${at < n - 1 ? '' : 'disabled'}>${eu('u-next')}</button></div>`,
    `<div class="wr"><article class="wr-q${BK.way ? BK.way > 0 ? ' next' : ' prev' : ''}">${cardPic(q.card, 'span', 'wr-art')}<svg class="wr-x" viewBox="0 0 100 100" aria-hidden="true"><path d="M9 15C15 8 21 8 26 14C46 38 70 62 95 80C97 84 93 88 88 86C58 72 28 46 9 15Z"/><path d="M90 8C95 10 95 16 91 21C70 48 44 74 14 95C8 97 4 92 8 87C32 60 62 34 90 8Z"/></svg><div class="wr-t"><h2>${eng(topic(q))}</h2><small>${floorNo(CARDS[q.card].st)} ${qtype(q)}</small><p lang="en">${stem(q)}</p></div><button type="button" class="btn red" data-again="${i}">다시 풀기</button></article><p class="wr-say">${gi('n-ghost')}4개부터 지도에 되살아난 오답이 나타남</p></div>`];
}
/* 비교표: 층마다 우두머리 한 쌍이 뜻하는 두 개념. 우두머리전에서 본 글만 왼쪽, 둘 다, 오른쪽으로 갈라 모음 */
function bkVs(ch){
  const l = CHAPTERS[ch].st.filter(G.made), st = l.includes(BK.vs.st) ? BK.vs.st : l.find(s => QS.std.some(i => QS[i].st === s && prog[i])) ?? l[0], P = PAIRS[st], all = QS.std.filter(i => QS[i].st === st), met = i => !!prog[i], g = BK.vs.g || 'I', mine = all.filter(i => QS[i].std === g), show = mine.filter(met), boss = [].concat(STAGES[st].boss), left = mine.length - show.length;
  const tabs = [['I', boss[0]], ['B'], ['G', boss[1] || boss[0]]].map(([k, f]) => `<button type="button" class="vs-t k-${k}" data-vs="${k}" aria-pressed="${k === g}">${f ? `<span class="vs-pic">${img(FOES[f].art)}</span>` : `<span class="vs-pic both">${eu('u-swap')}</span>`}<b lang="en">${esc(P[k][0])}</b><small>${P[k][1]}</small></button>`).join('');
  return [`${l.length > 1 ? `<div class="vs-fl" role="group" aria-label="층">${l.map(s => `<button type="button" data-vsf="${s}" aria-pressed="${s === st}">${floorNo(s)}</button>`).join('')}</div>` : tally(all.filter(met).length, all.length, '본 글')}`,
    `<div class="vs"><div class="vs-tabs" role="group" aria-label="갈래">${tabs}</div><div class="bk-in vs-l" data-keep="vs${st}${g}">${show.map(i => `<button type="button" class="vs-r${prog[i].last === 'wrong' ? ' bad' : ''}" data-q="${i}"><b lang="en">${en(QS[i].full)}</b><small>${esc(QS[i].fix)}</small></button>`).join('')}${!left ? '' : show.length ? `<p class="bk-say">아직 안 나온 글 ${left}개</p>` : `<div class="vs-none">${gi('n-boss')}<p>우두머리전에서 본 글이 여기에 모임</p></div>`}</div></div>`];
}
/* 이야기: 열두 층이 한 줄로. 층마다 장면 넷에, 과목의 첫 층에는 매점이 더 붙음. 본 장면은 밝은 봉인, 못 본 장면은 자물쇠 */
const TALES = [['in', '입구', 'u-door'], ['mid', '중간', 'n-rest'], ['boss', '결전', 'n-boss'], ['out', '끝', 'u-flag']], LOSE = ['첫', '두', '세', '네'];
const tlSeal = (id, t, i) => { const y = has(id); return `<button type="button" class="tl-b" data-story="${id}" ${y ? '' : 'disabled'} aria-label="${t}${y ? ' 다시 보기' : ', 잠김'}"><span>${y ? glyph(i) : gi('m-lock')}</span><b>${t}</b></button>`; };
function bkTale(){
  const of = s => [...TALES.map(([k, t, i]) => [k + s, t, i]), ...(G.nth(s) ? [] : [['shop' + chOf(s), '매점', 'n-shop']])].filter(x => STORY[x[0]]), met = s => of(s).some(x => has(x[0])), all = STAGES.map(s => s.id).filter(s => of(s).length), now = all.filter(met).at(-1) ?? all[0];   // 가장 높이 간 층은 크게
  const floor = s => { const st = STAGES[s], y = has('boss' + s) || M().st['b' + s], l = of(s); return `<section class="tl-f${met(s) ? '' : ' dark'}${s === now ? ' now' : ''}" style="--bg:url(img/${st.bg}.webp)"><span class="tl-art${y ? '' : ' sil'}">${uniq([].concat(st.boss)).map(k => img(FOES[k].art)).join('')}</span><h2>${floorNo(s)}<small lang="en">${st.short}</small></h2><div class="tl-s" style="--n:${l.length}">${l.map(x => tlSeal(...x)).join('')}</div></section>`; };
  const side = (id, t, i) => STORY[id] ? `<section class="tl-f tl-half${has(id) ? '' : ' dark'}" style="--bg:url(img/${placeOf(id)}.webp)"><div class="tl-s">${tlSeal(id, t, i)}</div></section>` : '';
  const faces = (t, l, none = '') => l.length || none ? `<h2 class="tl-h">${t}</h2>${l.length ? `<div class="tl-m">${l.join('')}</div>` : `<p class="bk-say">${none}</p>`}` : '', me = '<span class="medal"><span class="face tl-me" style="background-image:url(img/npc-me.webp)"></span></span>', after = {4:['act1', '네 층 뒤', 'r-clock'], 8:['act2', '여덟 층 뒤', 'u-clock'], 12:['end', '아침 아홉 시', 'u-crown']};
  const scenes = ['open', 'act1', 'act2', 'end', ...all.flatMap(s => of(s).map(x => x[0]))].filter(x => STORY[x]);
  return [tally(scenes.filter(has).length, scenes.length, '본 장면'), `<div class="bk-in" data-keep="tale">${side('open', '멈춘 시계', 'r-clock')}
    ${all.map(s => floor(s) + (after[s + 1] ? side(...after[s + 1]) : '')).join('')}
    ${faces('쓰러진 새벽', [1, 2, 3, 4].filter(i => has('lose' + i) && STORY['lose' + i]).map(i => `<button type="button" class="tl-p" data-story="lose${i}">${me}<b>${LOSE[i - 1]} 번째</b></button>`))}
    ${faces('합류', Object.keys(HEROES).filter(h => has('join_' + h) && STORY['join_' + h]).map(h => `<button type="button" class="tl-p" data-story="join_${h}"><span class="medal">${face(h)}</span><b>${HEROES[h].name}</b></button>`))}
    ${faces(`난로 대화 ${M().camp.length} / ${CAMP.length}`, M().camp.filter(i => CAMP[i]).map(i => `<button type="button" class="tl-p tl-duo" data-camp="${i}" aria-label="${wa(HEROES[CAMP[i].of[0]].name)} ${HEROES[CAMP[i].of[1]].name}">${CAMP[i].of.map(h => `<span class="medal">${face(h)}</span>`).join('')}</button>`), '특정 동료 둘이 함께하면 난로에서 대화를 들을 수 있어요.')}</div>`];
}
// 쪽지: 과목마다 12장. 고른 쪽지는 위에 크게
function bkNotes(ch){
  const l = Array.from({length:12}, (_, i) => ch * 12 + i).filter(i => NOTES[i]), y = l.filter(i => M().notes.includes(i)), at = y.includes(BK.nt[ch]) ? BK.nt[ch] : y[y.length - 1];
  return [tally(y.length, l.length, '쪽지'), `<div class="nt"><article class="nt-big${at === undefined ? ' none' : ''}${BK.hit === 'nt' ? ' new' : ''}"><i class="bd-pin"></i>${at === undefined ? `${gi('m-note')}<p>주인 없는 책상, 정예, 우두머리에게서 얻을 수 있음</p>` : `<b>${at % 12 + 1}</b><p>${NOTES[at]}</p>`}</article><div class="nt-g">${l.map(i => y.includes(i) ? `<button type="button" class="nt-b" data-nt="${i}" aria-pressed="${i === at}" aria-label="쪽지 ${i % 12 + 1}"><i class="bd-pin"></i>${i % 12 + 1}</button>` : '<span class="nt-no"></span>').join('')}</div></div>`];
}
// 도감: 처음 나오는 층의 차례대로. 고른 것은 위에 크게. 유물도 같은 격자
function bkDex(on){
  const cells = (l, y, r, at, name, pic) => `<div class="bk-in dx-g" data-keep="dex${on}">${l.map(k => `<button type="button" class="cell r${r(k)}${y(k) ? '' : ' no'}" data-dx="${k}" aria-pressed="${k === at}" aria-label="${y(k) ? name(k) : '아직 모름'}">${pic(k)}</button>`).join('')}</div>`;
  if (on === 'r'){
    const l = Object.keys(RELICS).sort((a, b) => RELICS[a].g - RELICS[b].g), y = k => M().relics.includes(k), at = RELICS[BK.dx.r] ? BK.dx.r : l.find(y) || l[0], r = RELICS[at];
    return [tally(M().relics.length, l.length, '유물'), `<article class="dx-st relic${BK.hit === 'dx' ? ' new' : ''}${y(at) ? '' : ' no'}"><span class="cell r${r.g}">${gi('r-' + at)}</span><span class="tag">${GRADE[r.g]}</span><h2>${y(at) ? r.name : '모르는 유물'}</h2></article><div class="dx-say"><p>${y(at) ? r.text : '얻으면 기록됨'}</p></div>${cells(l, y, k => RELICS[k].g, at, k => RELICS[k].name, k => gi('r-' + k))}`];
  }
  const all = foesOf(on), left = new Set(all), l = [], where = {}; CHAPTERS[on].st.forEach(s => { const t = STAGES[s]; uniq([...t.foes, ...t.enc.flat(), ...t.elite, ...[].concat(t.boss).flatMap(f => [f, ...FOES[f].moves.flatMap(m => m.call || [])])]).forEach(k => { if (left.delete(k)){ l.push(k); where[k] = t; } }); }); l.push(...left);
  const y = k => M().foes[k] || 0, at = l.includes(BK.dx[on]) ? BK.dx[on] : l.find(y) || l[0], f = FOES[at], n = y(at), rank = f.boss ? ['n-boss', '우두머리'] : f.elite ? ['n-elite', '정예'] : f.aide ? ['i-call', '부하'] : null;
  return [tally(all.filter(y).length, all.length, '만난 적'), `<article class="dx-st${BK.hit === 'dx' ? ' new' : ''}${n ? '' : ' no'}" style="--bg:url(img/${(where[at] || STAGES[CHAPTERS[on].st[0]]).bg}.webp)"><span class="dx-art">${img(f.art)}</span>${rank ? `<span class="tag">${gi(rank[0])}${rank[1]}</span>` : ''}${n ? `<span class="tag n">${n}번 처리</span>` : ''}<h2>${n ? f.name : '만나지 못한 적'}</h2></article><div class="dx-say"><p>${n ? f.lore : '처리하면 기록됨'}</p>${n ? foeWords(at).map(t => `<p class="skill">${t}</p>`).join('') : ''}</div>${cells(l, y, k => FOES[k].boss ? 4 : FOES[k].elite ? 3 : 0, at, k => FOES[k].name, k => img(FOES[k].art))}`];
}
/* 단원 창: 카드가 뒤집혀 나오고, 문항 구슬을 누르면 해설 */
function unitDlg(c){
  const l = G.byCard[c], s = starOf(c), left = G.starLeft(c), b = pop(unit(c), `<div class="un"><span class="un-c"><span class="${slipCls({c})}">${slipIn({c})}</span><i></i></span><div class="un-t"><span class="un-s" role="img" aria-label="별 ${s}개">${[1, 2, 3].map(i => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</span><p>${effLong({c})}</p><small>${left > 0 ? `오늘 ${left}문항 더 맞히면 별 1개` : left ? '다음 별은 내일부터' : '별을 다 모았음'}</small><small>별 1개당 위력 10% 증가</small></div></div>
    <div class="un-q">${l.map((i, k) => { const p = prog[i]?.last; return `<button type="button" class="${p === 'right' ? 'ok' : p ? 'bad' : ''}" data-q="${i}" ${p ? '' : 'disabled'} aria-label="${k + 1}번 ${qtype(QS[i])}, ${p === 'right' ? '맞힘' : p ? '틀림' : '아직 안 봄'}"><i>${p ? eu(p === 'right' ? 'u-check' : 'u-close') : ''}</i></button>`; }).join('')}</div>${noteTo(l.map(i => QS[i].s))}`);
  b.onclick = e => { const i = e.target.closest('[data-q]')?.dataset.q; if (i) prog[i].last === 'wrong' ? retry(i) : review(i); };
}
// 크롬의 text-wrap:balance는 여섯 줄까지만 듣고 그보다 긴 글은 마지막 줄에 한두 낱말이 남음. 긴 글은 pretty로 바꿈
const evenLines = box => box.querySelectorAll('p,small.n').forEach(e => { e.style.textWrap = e.clientHeight / parseFloat(getComputedStyle(e).lineHeight) > 6.3 ? 'pretty' : 'balance'; });
function review(i){ const q = QS[i]; evenLines(pop(eng(topic(q)), `<div class="review bk-rv">${q.std ? ruling(q, [[PAIRS[q.st][q.std][2], 'good', '정답']]) : explain(q, {plain:1})}</div>`)); }
/* 틀린 문제 다시 풀기: 문제와 보기를 먼저 보여 주고, 답을 고르거나 해설 보기를 누르면 같은 창에 해설. 연습이라 기록은 바꾸지 않음(오답은 전투에서 맞혀야 지워짐) */
function retry(i){
  const q = QS[i], P = q.std && PAIRS[q.st], l = P ? ['I', 'B', 'G'].map(k => [k, P[k][2]]) : OPTS.map(k => [k, q.o[k]]), right = k => P ? k === q.std : isAns(q, k);
  const b = pop(eng(topic(q)), `<div class="review bk-rv">${P ? `<p class="q full" lang="en">${en(q.full)}</p><p class="ask">${P.ask}</p>` : body(q, 1)}<div class="opts">${l.map(([k, t], n) => `<button type="button" class="opt" data-re="${k}"><span class="k">${ABC[n]}</span><span lang="en">${en(t)}</span></button>`).join('')}</div></div>`, '해설 보기', () => {}, '닫기');
  const show = k => {
    const ok = k && right(k), mine = k && !ok ? [[P?.[k][2], 'bad', '내가 고른 답']] : [];
    b.innerHTML = `<div class="review bk-rv">${k ? `<p class="re-say${ok ? '' : ' no'}"><b>${ok ? '정답' : '오답'}</b>오답 기록은 전투에서 맞혀야 지워져요.</p>` : ''}${P ? ruling(q, [[P[q.std][2], 'good', '정답'], ...mine]) : explain(q, {res:{ok:ok || !k}, chosen:k || null, plain:1})}</div>`;
    $('popF').innerHTML = '<button type="button" class="btn" data-no>닫기</button>'; turned = performance.now(); b.onclick = null; b.scrollTop = 0; evenLines(b); if (k) ok ? sfx.stamp() : sfx.no();
  };
  evenLines(b); b.onclick = e => { const x = e.target.closest('[data-re]'); if (x) show(x.dataset.re); };
  $('popF').onclick = e => { const x = e.target.closest('button'); if (!x || early(e)) return; 'ok' in x.dataset ? show() : $('pop').close(); };
}

/* 설정: 책상 위의 가죽 서류철 하나 */
function lSet(fresh){
  const t = M().st, nums = [['맞힌 문제', t.right, 'r-stamp'], ['이긴 전투', t.win, 'n-battle'], ['치명타', t.crit, 'e-finish'], ['최고 연속 정답', t.best, 'e-charge'], ['달성한 판 목표', t.goal, 'u-flag'], ['누적 출근', M().days, 'u-cal']]; askNo();
  return `<section class="sf${fresh ? ' fresh' : ''}" data-k="set"><div class="sf-in">
    <div class="sf-snd"><h2>소리</h2><button type="button" class="sf-sw${snd ? ' on' : ''}" data-sound role="switch" aria-checked="${snd}"></button></div>
    <dl class="sf-n">${nums.map(([n, v, i]) => `<div><dd>${glyph(i)}${fmt(v)}</dd><dt>${n}</dt></div>`).join('')}</dl>
    <div class="sf-row"><p><b>기록 옮기기</b><small>이 브라우저에만 저장됨</small></p><button type="button" class="btn" data-a="export">코드 만들기</button><button type="button" class="btn" data-a="import">코드 넣기</button></div>
    <div class="sf-row one"><p><b>버전 ${APP}</b></p><button type="button" class="btn" data-ver>새 버전 확인</button><small>저장된 버전 <span id="verNo">확인 중</span><span id="verMsg" role="status"></span></small></div>
    <a class="btn" href="${NOTE_URL.replace(/note\/$/, 'notes')}" target="_blank" rel="noopener">${eu('u-book')}CFA 요약노트 열기</a>
    <div class="sf-law"><p>CFA Institute와 관계없는 개인 학습용. 문항은 모두 새로 썼음.</p><p>CFA는 CFA Institute의 등록 상표.</p></div></div></section>`;
}

/* 이 화면들만의 누르기. 나머지는 hub.js의 처리기가 받음 */
$('hubMain').addEventListener('scroll', e => { const k = e.target.dataset?.keep; if (k) BK.at[k] = e.target.scrollTop; }, true);
$('hubMain').addEventListener('click', e => { const d = e.target.closest('button')?.dataset; if (!d) return; BK.hit = d.day ? 'day' + d.day : d.claim ? 'goal' : d.ach ? 'md' + d.ach : ''; if (d.ach) BK.md = null; }, true);
$('hubMain').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.md){ BK.md = d.md; sfx.card(); $('hubMain').querySelectorAll('[data-md]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('hubMain').querySelector('.md-say').outerHTML = mdSay(G.achState().find(x => x.id === d.md)); return; }
  if (d.turn){ const l = subList(); return turnSub(l[(l.indexOf(subNow()) + +d.turn + l.length) % l.length]); }
  if (d.vs || d.vsf){ if (d.vsf) BK.vs.st = +d.vsf; else BK.vs.g = d.vs; sfx.card(); return hub(); }
  if (d.wr){ BK.wr[lc()] += +d.wr; BK.way = +d.wr; sfx.card(); return hub(); }
  if (d.nt){ BK.nt[lc()] = +d.nt; BK.hit = 'nt'; sfx.card(); return hub(); }
  if (d.dx){ BK.dx[logCh === 'r' ? 'r' : lc()] = d.dx; BK.hit = 'dx'; sfx.card(); hub(); }
});
document.addEventListener('click', e => { const b = e.target.closest('.sf-sw'); if (b){ b.classList.toggle('on', snd); b.setAttribute('aria-checked', snd); } });
// 오답 장부는 옆으로 밀어서도 넘김
{ let x0 = null, y0 = 0; const m = $('hubMain'); m.addEventListener('pointerdown', e => { x0 = e.target.closest('.wr') ? e.clientX : null; y0 = e.clientY; }); m.addEventListener('pointerup', e => { if (x0 === null) return; const x = e.clientX - x0, y = e.clientY - y0; x0 = null; if (Math.abs(x) > 44 && Math.abs(x) > Math.abs(y) * 1.5) m.querySelector(`[data-wr="${x < 0 ? 1 : -1}"]:not(:disabled)`)?.click(); }); }
