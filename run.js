// 판 안의 화면: 지도, 보상·서류함·매점·난로·사건, 판의 끝. 화면 하나가 장소 하나이고 서식은 run.css
const NODE_TEXT = {battle:'적과 전투. 한 번에 셋까지 나옴', elite:'강한 적이 기다리고 있어요. 이기면 유물과 장비를 얻어요.', boss:'우두머리를 쓰러뜨리면 이 층을 통과해요.', shop:'잔돈으로 카드나 유물, 소모품을 살 수 있어요.', rest:'체력을 회복하거나 카드를 강화하세요.', event:'어떤 일이 벌어질까요?', chest:'장비와 유물', ghost:'틀렸던 문제가 다시 나와요. 이기면 잉크를 두 배로 받아요.'};
const rnG = (n, c = '') => /^[eu]-/.test(n) ? eu(n, c) : gi(n, c);
const rnRatio = a => { const [w, h] = SPR[artOf(a)].idle; return (w / h).toFixed(3); };      // 그림의 가로 ÷ 세로. 쓰러진 모습으로 눕힐 때 씀
const rnDown = k => { const a = FOES[k].art, r = rnRatio(a); return `<span${r > 1.3 ? ' class="rn-belly"' : ''} style="--r:${r}">${img(a)}</span>`; };      // 쓰러진 적. 키보다 폭이 큰 것은 옆으로 눕히면 서 있는 듯 보여 배를 위로 뒤집음
let rn = {}, rnBusy = false, rnWas = null;      // rn: 방 안에서 어디까지 봤는지(저장하지 않음). rnBusy: 말이 걷거나 카드가 나는 동안 누름을 막음

/* 공통: 머리줄(나가기, 칸 위치, 소리)과 상태(체력, 잔돈, 카드 묶음, 유물) */
function rnTop(){
  const at = S.pos ? S.pos[0] : -1, L = S.relics, n = L.length > 4 ? 3 : 4;
  return `<div class="rn-bg"></div><header class="rn-top"><button class="iconbtn" data-a="home" type="button" aria-label="나가기">${eu('u-door')}</button><h1 class="where"><span>${STAGES[S.stage].short}</span><span class="pips" role="img" aria-label="8칸 가운데 ${at + 1}칸">${Array.from({length:8}, (_, i) => `<i class="${i < at ? 'on' : i === at ? 'now' : ''}"></i>`).join('')}</span></h1><button class="iconbtn" data-sound type="button"></button></header>
    <div class="rn-stat"><span class="rn-hp">${eu('u-heart')}<span class="bar" role="img" aria-label="체력 ${S.hp} / ${S.maxhp}"><i style="transform:scaleX(${S.hp / S.maxhp})"></i><b>${S.hp} / ${S.maxhp}</b></span></span><span class="tag rn-coin" role="img" aria-label="잔돈 ${S.coin}">${gi('m-coin')}${S.coin}</span><button type="button" class="rn-deck" data-a="deck" aria-label="카드 ${S.deck.length}장"><b>${S.deck.length}</b></button><button type="button" class="rn-rel" data-a="relics" aria-label="유물 ${L.length}개">${L.slice(-n).map(r => gi('r-' + r)).join('') || '<i></i>'}${L.length > n ? `<b>${L.length}</b>` : ''}</button></div>`;
}
// 앞 화면보다 체력이 달라졌으면 막대가 움직이고, 잔돈·카드·유물이 달라졌으면 그 자리가 튐
function rnMoved(el){
  const now = {hp:S.hp / S.maxhp, coin:S.coin, deck:S.deck.length, rel:S.relics.length}, was = rnWas; rnWas = now; if (!was || calm()) return;
  if (was.hp !== now.hp) el.querySelector('.rn-hp .bar i').animate([{transform:`scaleX(${was.hp})`}, {transform:`scaleX(${now.hp})`}], {duration:650, easing:'cubic-bezier(.16,1,.3,1)'});
  [['coin','.rn-coin'], ['deck','.rn-deck'], ['rel','.rn-rel']].forEach(([k, q]) => was[k] !== now[k] && bump(el.querySelector(q), 'rn-bump'));
}
function runBtn(a){
  if (a === 'home'){ save(); hub('room'); return true; } if (a === 'deck'){ deckDlg(`카드 ${S.deck.length}장`); return true; }
  if (a === 'goals'){ pop('이번 판 목표', `${rnGoals()}<p class="rn-note">${rnG('u-bag')}셋 다 채우면 장비 1개를 더 받음</p>`); return true; }
  if (a === 'relics'){ relicPop(); return true; }
}
/* 카드 묶음 창: 한 줄에 석 장. 누르면 커지면서 효과를 글로 보여 주고, 고르는 창이면 거기서 확정. view: 확대해서 보일 때의 카드(다듬은 뒤의 모습) */
function deckDlg(title, act, filter = () => true, view = c => c){
  const l = S.deck.map((c, i) => ({c, i})).filter(x => filter(x.c)); if (!l.length) return pop(title, '<p class="rn-none">고를 수 있는 카드가 없어요.</p>');
  const b = pop(title, `<div class="rn-pile">${l.map((x, k) => `<button type="button" class="${slipCls(x.c)}" data-see="${k}" aria-label="${slipSay(x.c)}">${slipIn(x.c)}</button>`).join('')}</div><div class="rn-see" hidden></div>`), pile = b.querySelector('.rn-pile'), see = b.querySelector('.rn-see'); let y = 0;
  const flip = on => { if (on) y = b.scrollTop; pile.hidden = on; see.hidden = !on; $('popF').hidden = on; b.scrollTop = on ? 0 : y; };
  b.onclick = e => {
    const s = e.target.closest('[data-see]'), d = e.target.closest('[data-i]'); if (d){ $('pop').close(); return act(+d.dataset.i); } if (e.target.closest('[data-pile]')) return flip(false); if (!s) return;
    const x = l[s.dataset.see], c = view(x.c); sfx.card(); flip(true);
    see.innerHTML = `<div class="${slipCls(c)}">${slipIn(c)}</div><p>${c.curse ? '맞히면 사라지고 체력 4 회복. 쥐고 턴을 넘기면 체력 2 감소.' : effLong(c)}</p><div class="rn-two"><button type="button" class="btn" data-pile>${act ? '다른 카드' : '돌아가기'}</button>${act ? `<button type="button" class="btn gold" data-i="${x.i}">이 카드로</button>` : ''}</div>`;
  };
}

/* 판 목표. 지도에서는 도장 자리 셋, 창에서는 핀으로 꽂은 쪽지 셋 */
const RN_GOAL = {typed:'r-calc', crit:'w-audit', streak:'e-burn', spec:'m-star', skill:'e-charge', wall:'e-def', heavy:'e-energy', fast:'u-clock', elite:'n-elite', trio:'a-badge', top:'e-over', sound:'u-heart', many:'e-all', redo:'u-book', fresh:'m-codex'};
const rnSeal = g => `<span class="rn-seal${g.got ? ' ok' : ''}" style="--k:${g.now / g.n}">${g.got ? '' : rnG(RN_GOAL[g.id] || 'u-flag')}</span>`;
const rnGoals = () => `<ul class="rn-goals">${E.goalView(S).map(g => `<li class="${g.got ? 'ok' : ''}">${rnG(RN_GOAL[g.id] || 'u-flag')}<span><b>${g.text}</b><small>${meter(g.now / g.n)}${g.now} / ${g.n}</small></span>${g.got ? '<i aria-label="달성"></i>' : `<em>${gi('m-ink')}${E.goalInk(S)}</em>`}</li>`).join('')}</ul>`;

/* 지도: 어두운 층 위에 펼친 양피지. 아래에서 위로 8칸, 맨 위가 우두머리 */
function map(){
  show('map'); const el = $('map'); el.style.setProperty('--bg', `url(img/${STAGES[S.stage].bg}.webp)`);
  el.innerHTML = `${rnTop()}<div class="rn-chart"></div><p class="rn-hint" id="mapHint">${S.pos ? '길이 이어진 칸을 고르세요.' : '맨 아래에서 첫 칸을 고르세요.'}</p>`; rnChart(); rnMoved(el); paintSound();
}
// a에서 b까지의 발자국. 왼발과 오른발을 번갈아 찍고, 길은 bend만큼 휨
function rnFeet(a, b, bend){
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy), gap = 9.4, from = a.r + 6, room = L - from - b.r - 6, n = Math.floor(room / gap) + 1, f = v => v.toFixed(1); let d = '';
  const at = u => { const k = u / L, w = Math.sin(k * Math.PI) * bend; return [a.x + dx * k - dy / L * w, a.y + dy * k + dx / L * w]; };
  for (let i = 0; i < n; i++){
    const u = from + (room - (n - 1) * gap) / 2 + i * gap, [x, y] = at(u), [p, q] = at(u + 1), t = Math.atan2(q - y, p - x), c = Math.cos(t), s = Math.sin(t), o = i % 2 ? 2.8 : -2.8, deg = f(t * 180 / Math.PI);
    for (const [m, rx, ry] of [[1.3, 3, 1.8], [-3.2, 1.3, 1.4]]){ const X = x - s * o + c * (m - rx), Y = y + c * o + s * (m - rx), ex = 2 * rx * c, ey = 2 * rx * s; d += `M${f(X)} ${f(Y)}a${rx} ${ry} ${deg} 1 0 ${f(ex)} ${f(ey)}a${rx} ${ry} ${deg} 1 0 ${f(-ex)} ${f(-ey)}z`; }
  }
  return d;
}
function rnChart(){
  const el = $('map').querySelector('.rn-chart'), W = el.clientWidth, H = el.clientHeight, low = H < 580, N = S.map.length, next = S.pos ? S.pos[0] + 1 : 0, R = E.reach(S), st = STAGES[S.stage], lords = chiefs(st);
  const top = low ? 92 : 124, by = H * .05 + top / 2 + (low ? 6 : 16), y0 = H * .93 - (low ? 34 : 44), y6 = by + top / 2 + (low ? 28 : 44), gap = Math.max(40, Math.min(62, (y0 - y6) / (N - 2) * .86));
  const size = (t, can) => t === 'boss' ? top : Math.max(can ? 48 : 0, gap * (t === 'elite' ? 1.18 : t === 'battle' ? .9 : 1) * (can ? 1.08 : 1));      // 갈 수 있는 칸은 조금 크게
  const P = S.map.map((row, r) => row.map((n, i) => ({r:size(n.t, r === next && R.includes(i)) / 2, x:W * (r === N - 1 ? 50 : (row.length === 1 ? 50 : row.length === 2 ? 27 + i * 46 : 19 + i * 31) + ((r * 7 + i * 13) % 5 - 2) * 1.5) / 100, y:r === N - 1 ? by : y0 - (y0 - y6) * r / (N - 2) + ((r * 3 + i * 7) % 3 - 1) * (low ? 1.5 : 5)})));
  const from = {x:W / 2, y:y0 + 8, r:26}, me = S.pos ? P[S.pos[0]][S.pos[1]] : from; el.classList.toggle('low', low); const sink = S.pos ? rnSink() : 0; let walk = '', way = '', far = '', rings = '';
  if (!S.pos) P[0].forEach((b, j) => way += rnFeet(from, b, j ? -8 : 8)); else P[0].forEach((b, j) => { if (S.map[0][j].done || S.pos[0] === 0 && S.pos[1] === j) walk += rnFeet(from, b, j ? -8 : 8); });
  S.map.forEach((row, r) => row.forEach((n, i) => { const here = S.pos && r === S.pos[0] && i === S.pos[1]; n.to.forEach(j => { const d = rnFeet(P[r][i], P[r + 1][j], ((r + i + j) % 2 ? 1 : -1) * 7); if (here) way += d; else if (n.done && (S.map[r + 1][j].done || S.pos && S.pos[0] === r + 1 && S.pos[1] === j)) walk += d; else far += d; });
    if (n.done && !here){ const p = P[r][i]; rings += `<ellipse cx="${p.x}" cy="${p.y}" rx="${p.r + 3}" ry="${p.r}" transform="rotate(${-16 + i * 9} ${p.x} ${p.y})"/>`; } }));
  const goals = E.goalView(S);
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="far" d="${far}"/><path class="way" d="${way}"/><path class="walk" d="${walk}"/><g>${rings}</g></svg>
    ${goals.length ? `<button type="button" class="rn-seals" data-a="goals" aria-label="판 목표 자세히 보기">${goals.map(rnSeal).join('')}</button>` : ''}
    ${S.map.map((row, r) => row.map((n, i) => { const can = r === next && R.includes(i), here = S.pos && S.pos[0] === r && S.pos[1] === i, p = P[r][i]; const el = can ? 'button' : 'span'; return `<${el} class="node n-${n.t}${can ? ' can' : ''}${n.done ? ' done' : ''}${here ? ' here' : ''}" style="left:${p.x}px;top:${p.y}px;--d:${p.r * 2}px;--w:${i * -.37}s" data-t="${n.t}" ${can ? `type="button" data-go="${i}"` : 'role="img"'} aria-label="${r + 1}칸 ${NODE[n.t]}${here ? ', 지금 위치' : ''}">${n.t === 'boss' ? `<span class="rn-lord${lords.length > 1 ? ' two' : ''}">${lords.map(k => img(FOES[k].art)).join('')}</span>` : gi('n-' + n.t)}${can ? `<span class="tag">${NODE[n.t]}</span>` : ''}</${el}>`; }).join('')).join('')}
    <div class="rn-men" style="left:${me.x}px;top:${me.y + sink}px" aria-hidden="true"><span>${S.party.map(h => `<span class="medal">${face(h)}</span>`).join('')}</span></div>`;
}
addEventListener('resize', () => { if (S?.phase === 'map' && !$('map').hidden && !rnBusy) rnChart(); });
// 칸에 들어갈 때 나오는 장면: 5번째 칸의 난로·서류함, 첫 매점, 우두머리 앞. 장면이 없는 난로에서는 동료끼리의 대화
function nodeTale(r, t){
  const id = t === 'boss' ? 'boss' + S.stage : t === 'shop' ? 'shop' + chOf(S.stage) : r === 4 && (t === 'rest' || t === 'chest') ? 'mid' + S.stage : '';
  if (id && canTell(id)) return story(id, route); if (id) return once(id, t === 'rest' ? () => camp(route) : route); t === 'rest' ? camp(route) : route();
}
const rnSink = () => $('map').querySelector('.rn-chart').classList.contains('low') ? 22 : 11;      // 말은 칸 가운데보다 아래에 섬(위 칸의 이름표를 가리지 않게)
// 말이 고른 칸까지 0.35초 걸어간 뒤 들어감
function rnWalk(b, then){
  const m = $('map').querySelector('.rn-men'); if (calm() || !m) return then();
  rnBusy = true; b.classList.add('hit'); m.classList.add('rn-go'); m.style.left = b.style.left; m.style.top = `calc(${b.style.top} + ${rnSink()}px)`; sfx.card(); setTimeout(() => { rnBusy = false; then(); }, 350);
}
$('map').onclick = e => {
  const b = e.target.closest('button'), far = !b && e.target.closest('.node'); if (far && !rnBusy) return toast(NODE[far.dataset.t]); if (!b || rnBusy) return; if (runBtn(b.dataset.a)) return; if (b.dataset.go === undefined) return;
  const i = +b.dataset.go, r = S.pos ? S.pos[0] + 1 : 0, t = S.map[r][i].t;
  const go = () => rnWalk(b, () => { E.enter(S, i); dealt = false; save(); sfx.stamp(); nodeTale(r, t); });
  has('n-' + t) || t === 'battle' ? go() : pop(NODE[t], `<div class="big-i">${gi('n-' + t)}</div><p>${NODE_TEXT[t]}</p>`, '들어가기', () => { M().seenStory.push('n-' + t); go(); }, '돌아가기');
};

/* 방 공통. rn은 S.offer(사건은 S.event)가 바뀌면 새로 시작 */
const rnGem = (g, kind) => `<span class="rn-gem r${g}">${GRADE[g]}${kind ? ' ' + kind : ''}</span>`;
const rnGear = u => { const it = G.find(u); return it && {pic:`<span class="cell r${it.g}">${gi(it.k)}</span>`, name:G.gearName(it), g:it.g, kind:'장비', text:G.gearText(it).join(', ')}; };
const rnUp = h => G.openSkill(h) >= 0 ? '이번 판이 끝나면 동료 화면에서 새 스킬을 고르세요.' : G.freeTrait(h) >= 0 ? '이번 판이 끝나면 동료 화면에서 특성을 고르세요.' : sagaNew(h) ? '이번 판이 끝나면 동료 화면에서 새 사연을 읽어 보세요.' : '최대 체력 1, 위력 2% 증가';
const rnRooms = {reward:rnReward, chest:rnChest, shop:rnShop, rest:rnRest, event:rnEvent};
function room(){
  const p = S.phase, key = p === 'event' ? S.event : S.offer, el = $('room'); if (rn.key !== key || rn.p !== p) rn = {key, p, i:0};
  show('room'); el.dataset.p = p; el.style.setProperty('--bg', `url(img/${STAGES[S.stage].bg}.webp)`);
  el.innerHTML = `${rnTop()}<div class="room-in rn-${p}">${rnRooms[p]()}</div>`; rn.in = 1; rnMoved(el); paintSound();
}
const rnIn = q => $('room').querySelector(q);
const rnGo = '<button type="button" class="btn gold rn-wide" data-leave>지도로</button>';
// 무언가가 화면 위쪽 단추(카드 묶음, 유물)로 날아가 들어간 뒤 다음으로
function rnFly(el, q, then){
  const to = rnIn(q); if (calm() || !el || !to) return then(); const a = el.getBoundingClientRect(), b = to.getBoundingClientRect(); rnBusy = true;
  el.animate([{transform:'none'}, {transform:`translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(${b.width / a.width})`, opacity:.55}], {duration:330, easing:'cubic-bezier(.55,0,.75,.45)', fill:'forwards'}); setTimeout(() => { rnBusy = false; then(); }, 320);
}

/* 보상: 얻은 것, 전리품 표를 한 장씩, 유물 받침대, 뒤집히는 카드 순서 */
function rnLoot(o){
  return [...(o.goals || []).map(id => ({pic:'<i class="rn-ok"></i>', name:'판 목표 달성', ink:E.goalInk(S), text:RUNGOALS[id].text})), o.goalGear && rnGear(o.goalGear), ...(o.ups || []).map(h => ({pic:`<span class="medal on">${face(h)}<b>${M().heroes[h].lv}</b></span>`, name:`${HEROES[h].name} ${M().heroes[h].lv}레벨`, text:rnUp(h)})), o.gear && rnGear(o.gear),
    o.item && {pic:`<span class="cell r${SUPPLY[o.item].g}">${gi('c-' + o.item)}</span>`, name:SUPPLY[o.item].name, g:SUPPLY[o.item].g, kind:'소모품', text:SUPPLY[o.item].text}, o.note >= 0 && o.note !== null && {pic:gi('m-note'), name:`쪽지 ${o.note + 1}`, text:NOTES[o.note], html:rnLines(NOTES[o.note])}].filter(Boolean);
}
const rnStep = o => rn.i < rn.loot.length ? 'loot' : o.relics?.length ? 'relic' : o.cards.length ? 'card' : 'end';
function rnReward(){
  const o = S.offer, foes = [].concat(o.foes || o.foe); rn.loot = rn.loot || rnLoot(o);
  const gain = [['m-coin', o.coin, '잔돈'], ['m-ink', o.ink, '잉크'], ['a-badge', o.xp, '경험치'], ['u-heart', o.heal, '회복']].filter(x => x[1]);
  return `<div class="rn-up${rn.in ? ' still' : ''}${o.cards.length > 3 ? ' four' : ''}"><div class="rn-fell rn-n${foes.length}" aria-hidden="true">${foes.map(rnDown).join('')}</div><h2 class="ribbon"><b>처리 완료</b><small>${names(foes)}</small></h2>
    <ul class="rn-gain">${gain.map(([k, n, t], i) => `<li style="--i:${i}">${rnG(k)}<b>${n}</b><small>${t}</small></li>`).join('')}</ul></div><div class="rn-low">${rnLow(o)}</div>`;
}
function rnLow(o){
  const step = rnStep(o); $('room').dataset.step = step;
  if (step === 'loot'){ const x = rn.loot[rn.i], n = rn.loot.length; return `<button type="button" class="rn-ticket" data-next aria-label="${x.name}. ${esc(x.text)}. 다음"><span class="sheet-p"><span class="rn-pic">${x.pic}</span><strong>${x.name}</strong>${x.g === undefined ? '' : rnGem(x.g, x.kind)}${x.ink ? `<em>${gi('m-ink')}${x.ink}</em>` : ''}<span class="t">${x.html || x.text}</span>${x.kind === '장비' ? '<small>판이 끝나면 동료에게 장착할 수 있어요.</small>' : ''}<span class="btn gold rn-take">${x.g === undefined && !x.html ? '확인' : '챙기기'}</span></span></button>${n > 1 ? `<span class="rn-dots" aria-hidden="true">${rn.loot.map((_, i) => `<i class="${i === rn.i ? 'on' : i < rn.i ? 'old' : ''}"></i>`).join('')}</span>` : ''}`; }
  if (step === 'relic') return rnStands(o.relics);
  if (step === 'card'){ const was = rn.dealt; rn.dealt = 1; return `<div class="rn-cards${was ? ' still' : ''}" style="--n:${o.cards.length}">${o.cards.map((c, i) => `<button type="button" class="rn-card r${CARDS[c].g}" data-peek="${c}" style="--i:${i}" aria-label="${slipSay({c})}"><span class="rn-flip"><span class="rn-back"></span><span class="${slipCls({c})}">${slipIn({c})}</span></span></button>`).join('')}</div><button type="button" class="btn rn-skip" data-skipcard>${gi('m-coin')}대신 잔돈 15 받기</button>`; }
  return rnGo;
}
// 받침대에 놓인 유물. 누르면 떠오르고 아래에 효과와 가져가기
function rnStands(l){
  const r = rn.r; return `<div class="rn-stands">${l.map(k => `<button type="button" class="rn-stand r${RELICS[k].g}${r && r !== k ? ' dim' : ''}" data-peek="${k}" aria-pressed="${r === k}" aria-label="${RELICS[k].name}, ${GRADE[RELICS[k].g]}">${gi('r-' + k)}<i></i><span class="tag">${RELICS[k].name}</span></button>`).join('')}</div>
    <div class="rn-tell" aria-live="polite">${r ? `<p>${RELICS[r].text}</p>${rnGem(RELICS[r].g)}` : '<p>가져갈 유물을 하나 고르세요.</p>'}</div><button type="button" class="btn gold rn-wide" ${r ? `data-relic="${r}"` : 'disabled'}>가져가기</button>`;
}
// 고른 카드를 크게
function rnPeek(c){
  const d = document.createElement('div'); d.className = 'rn-peek'; d.innerHTML = `<div class="rn-big r${CARDS[c].g}"><div class="${slipCls({c})}">${slipIn({c})}</div></div><p>${effLong({c})}</p><div class="rn-two"><button type="button" class="btn" data-unpeek>돌아가기</button><button type="button" class="btn gold" data-card="${c}">가져가기</button></div>`;
  rnIn('.rn-peek')?.remove(); rnIn('.room-in').append(d); sfx.card();
}

/* 서류함: 가죽 상자. 누르면 흔들리다 열리고 장비가 솟음. 그다음 유물 고르기 */
const rnTrunk = () => `<i class="t-in"></i><i class="t-ray"></i><i class="t-lid"></i><i class="t-body"></i><span class="t-lock">${gi('m-lock')}</span>`;
function rnChest(){
  const o = S.offer, x = rn.i ? null : rnGear(o.gear), rel = o.relics?.length, step = !rn.open ? 'shut' : x ? 'gear' : rel ? 'relic' : 'end'; $('room').dataset.step = step;
  return `<${rn.open ? 'div' : 'button type="button" data-open aria-label="서류함 열기"'} class="rn-trunk${rn.open ? ' open' : ''}${rn.in ? ' still' : ''}">${rnTrunk()}${step === 'gear' ? `<span class="rn-rise">${x.pic}</span>` : ''}</${rn.open ? 'div' : 'button'}>
    <div class="rn-low">${step === 'shut' ? '<p class="rn-line">자물쇠는 이미 부서져 있다.</p><button type="button" class="btn gold rn-wide" data-open>열기</button>' : step === 'gear' ? `<div class="rn-won"><strong>${x.name}</strong>${rnGem(x.g)}<p>${x.text}</p></div><button type="button" class="btn gold rn-wide" data-next>${rel ? '다음' : '챙기기'}</button>` : step === 'relic' ? rnStands(o.relics) : rnGo}</div>`;
}

/* 매점: 가판대 그림 위에 물건을 올림. 자리는 배경 그림(866×1080)의 좌표 */
function rnShop(){
  const o = S.offer, tag = (n, sale, off) => `<span class="tag${sale ? ' sale' : ''}${off ? ' off' : S.coin < n ? ' no' : ''}">${off ? '팔림' : `${gi('m-coin')}${n}`}</span>`;
  const good = i => { const x = o.l[i], c = x.k === 'card'; return `<button type="button" class="rn-good ${x.k}${x.sold ? ' sold' : ''}" data-pick="${i}" ${x.sold ? 'disabled' : ''} aria-label="${x.sold ? '팔린 자리' : `${(c ? CARDS : x.k === 'relic' ? RELICS : SUPPLY)[x.v].name}, 잔돈 ${x.p}${x.sale ? ', 할인' : ''}`}">${x.sold ? '<i class="gone"></i>' : c ? `<span class="${slipCls({c:x.v})}">${slipIn({c:x.v})}</span>` : `<span class="cell r${(x.k === 'relic' ? RELICS : SUPPLY)[x.v].g}">${gi((x.k === 'relic' ? 'r-' : 'c-') + x.v)}</span>`}${tag(x.p, x.sale && !x.sold, x.sold)}</button>`; };
  const serve = (k, pic, n, done, name) => `<button type="button" class="rn-serve ${k}${done ? ' sold' : ''}" data-pick="${k}" ${done ? 'disabled' : ''} aria-label="${name}, 잔돈 ${n}">${gi(pic)}${tag(n, 0, done)}</button>`, at = k => o.l.map((x, i) => (x.k === 'card') === k ? good(i) : '').join('');
  return `<div class="rn-stall"><img class="rn-keeper" src="img/npc-shop.webp" alt="" draggable="false">${serve('heal', 'w-cook', o.heal, o.healed, '체력 회복')}${serve('cut', 'r-shredder', o.cut, o.cutDone, '카드 없애기')}<div class="rn-shelf s1">${at(true)}</div><div class="rn-shelf s2">${at(false)}</div></div><div class="rn-desk rn-box" aria-live="polite">${rnSale()}</div>`;
}
function rnSale(){
  const o = S.offer, k = rn.pick, out = '<button type="button" class="btn" data-leave>지도로</button>', box = (name, g, text, n, act, why) => `<h2>${name}</h2>${g === null ? '' : rnGem(g)}<p>${text}</p><div class="rn-two">${out}<button type="button" class="btn gold" ${act} ${why ? 'disabled' : ''}>${why || `${gi('m-coin')}${n} 사기`}</button></div>`, poor = n => S.coin < n && `잔돈 ${n - S.coin} 부족`;
  if (k === undefined) return `<p class="rn-line">주인이 주판을 튕기며 값을 부른다.</p><div class="rn-two">${out}</div>`;
  if (k === 'heal') return box('국 한 그릇', null, `체력 ${Math.min(18, S.maxhp - S.hp)} 회복`, o.heal, 'data-sv="heal"', poor(o.heal) || S.hp >= S.maxhp && '체력이 가득함');
  if (k === 'cut') return box('문서 파쇄기', null, '카드 1장 제거', o.cut, 'data-sv="cut"', poor(o.cut) || S.deck.length <= 5 && '카드가 5장 남았어요.');
  const x = o.l[k], d = (x.k === 'card' ? CARDS : x.k === 'relic' ? RELICS : SUPPLY)[x.v]; return box(d.name, d.g, x.k === 'card' ? effLong({c:x.v}) : d.text, x.p, `data-buy="${k}"`, poor(x.p));
}

/* 난로: 일행이 불가에 서 있고, 할 일 셋이 그림 단추 */
function rnRest(){
  const o = S.offer, n = Math.min(S.maxhp - S.hp, Math.round(S.maxhp * .4)), top = S.deck.find(c => !c.up && !c.curse) || S.deck[0], low = S.deck.find(c => c.curse) || S.deck[S.deck.length - 1], mini = c => `<span class="${slipCls(c)}">${slipIn(c)}</span>`;
  return `<div class="rn-fire">${S.party.map((h, i) => `<span class="rn-sit s${i}" style="--r:${rnRatio(h)}">${img(h)}</span>`).join('')}</div>${rn.did ? `<div class="rn-did ${rn.did.k}">${rn.did.c ? mini(rn.did.c) : `${eu('e-heal')}<b>+${rn.did.n}</b>`}</div>` : ''}
    <div class="rn-low">${o.done ? rnGo : `<p class="rn-line">불씨가 남아 있다. 한 가지만 할 시간이 있다.</p><div class="rn-acts"><button type="button" class="rn-act" data-rest="heal"><span class="p"><img src="ui/h-bed.webp" alt=""></span><b>눈 붙이기</b><small>${eu('u-heart')}+${n}</small></button><button type="button" class="rn-act" data-rest="up"><span class="p">${mini(top)}${eu('u-hammer')}</span><b>카드 다듬기</b><small>${eu('e-atk')}+30%</small></button><button type="button" class="rn-act" data-rest="cut" ${S.deck.length <= 5 ? 'disabled' : ''}><span class="p">${mini(low)}${eu('e-burn')}</span><b>태우기</b><small>${eu('u-deck')}−1장</small></button></div>`}</div>`;
}

/* 사건: 어둠 속에 떠 있는 그림, 종이에 적힌 이야기, 결과가 그림으로 붙은 선택지 */
const RN_EV = {safe:() => gi('r-safe'), voice:() => gi('m-codex'), desk:() => gi('r-lamp') + gi('c-coffee'), copier:() => gi('r-shredder'), stairs:() => gi('n-chest'), trader:() => '<img src="img/shade-idle.webp" alt="">', window:() => '<span class="rn-flap"><b>1</b><b>0</b><b>7</b></span>', mirror:() => `<span class="medal on rn-glass">${face(S.party[0])}</span>`};
// 선택지마다 [하는 일의 그림, 결과 표…]. 표는 '맞힘 o·틀림 x|그림|글'
const RN_DO = {
  safe:[['w-pen','o|u-bag|장비','x|u-heart|−8'], ['u-door']], voice:[['w-pen','o|r-key|유물','x|i-curse|저주'], ['a-plug','|u-heart|+4']], desk:[['r-key','|m-note|쪽지'], ['c-coffee','|u-heart|+12'], ['a-purse','|m-coin|+35']],
  copier:[['r-bundle','|u-deck|복제','|u-heart|−5'], ['r-shredder','|u-deck|제거'], ['e-charge','|c-vita|소모품']], stairs:[['w-courier','|u-bag|장비','|u-heart|−7'], ['u-back','|u-hammer|강화']], trader:[['u-heart','|r-key|유물','|u-heart|최대 −5'], ['m-coin','|r-key|유물','|m-coin|−40'], ['u-close']],
  window:[['w-pen','o|m-coin|+60','x|m-coin|절반'], ['c-slip']], mirror:[['a-lens','|m-note|쪽지','|i-curse|저주'], ['a-sleeve','|u-heart|+6']]
};
const rnLines = t => `<span class="rn-ln">${t.replace(/([.?!]) (?=\S)/g, '$1</span> <span class="rn-ln">')}</span>`;      // 문장마다 줄을 바꿈
function rnGot(){                                                    // 사건에서 얻은 것의 그림(둘까지). 결과 글에서 읽음: 새로 고쳐도 같은 그림
  const t = S.event.out, end = a => a[a.length - 1], key = (set, n) => Object.keys(set).find(k => set[k].name === n), slip = c => `<span class="${slipCls(c)}">${slipIn(c)}</span>`, cell = (g, i) => `<span class="cell r${g}">${gi(i)}</span>`, l = [], [, sup, card, how] = /^(?:소모품 획득: (.+)|(.+) (강화|제거))$/.exec(t) || [], u = sup && key(SUPPLY, sup), c = card && key(CARDS, card);
  if (S.event.note >= 0) l.push(gi('m-note')); if (/잉크 \d+ 획득/.test(t)) l.push(gi('m-ink')); if (/잔돈 \d+ 획득/.test(t)) l.push(gi('m-coin')); if (/체력 \d+ 회복/.test(t)) l.push(eu('e-heal'));
  if (/유물 획득/.test(t)) l.push(cell(RELICS[end(S.relics)].g, 'r-' + end(S.relics))); if (/장비 획득/.test(t)) l.push(rnGear(end(S.stats.gear))?.pic || ''); if (u) l.push(cell(SUPPLY[u].g, 'c-' + u));
  if (/저주 카드 추가| 복제, /.test(t)) l.push(slip(end(S.deck))); if (c) l.push(slip({c, up:how === '강화' ? 1 : 0}));
  return l.length ? `<span class="rn-pop${how === '제거' ? ' cut' : ''}">${l.join('')}</span>` : '';
}
function rnEvent(){
  const v = S.event, ev = EVENTS[v.id], ask = v.stage === 'ask', got = ask ? '' : rnGot(); $('room').dataset.step = v.stage;
  const chip = s => { const [k, i, t] = s.split('|'); return `<span class="c${k}">${k ? eu(k === 'o' ? 'u-check' : 'u-close') : ''}${rnG(i)}${t}</span>`; };
  return `<div class="rn-dark e-${v.id}${rn.in ? ' still' : ''}">${got && !got.includes('rn-pop cut') ? got : `<span class="rn-float">${(RN_EV[v.id] || (() => gi('n-event')))()}</span>${got}`}</div>
    <div class="rn-tale sheet-p"><h2>${ev.name}</h2><p>${rnLines(ev.text)}</p>${ask ? '' : `<p class="rn-out">${esc(v.out).split(', ').map((x, i, l) => `<span>${x}${i < l.length - 1 ? ',' : ''}</span>`).join(' ')}</p>${v.note >= 0 ? `<blockquote>${rnLines(NOTES[v.note])}</blockquote>` : ''}`}</div>
    <div class="rn-low">${ask ? `<div class="rn-acts rn-n${ev.opts.length}">${ev.opts.map((x, i) => { const [pic, ...l] = RN_DO[v.id]?.[i] || ['n-event']; return `<button type="button" class="rn-act" data-opt="${i}" ${x.need && !x.need(S) ? 'disabled' : ''} aria-label="${x.t}. ${x.d}"><span class="p">${rnG(pic)}</span><b>${x.t}</b><small${l.length ? '' : ' class="no"'}>${l.length ? l.map(chip).join('') : x.d}</small></button>`; }).join('')}</div>` : rnGo}</div>`;
}
$('room').onclick = e => {
  const b = e.target.closest('button'); if (rnBusy) return; if (!b) return e.target.closest('.rn-peek') && !e.target.closest('.slip') ? rnIn('.rn-peek').remove() : 0;
  const d = b.dataset, o = S.offer, redo = () => { save(); route(); }, low = () => { rnIn('.rn-low').innerHTML = rnLow(o); }; if (runBtn(d.a)) return;
  if ('leave' in d){ E.leave(S); save(); sfx.card(); return route(); }
  if ('next' in d){ rn.i++; sfx.card(); return S.phase === 'reward' ? low() : room(); }
  if ('open' in d){ rn.open = 1; sfx.door(); rnIn('.rn-trunk').classList.add('shake'); rnBusy = !calm(); return setTimeout(() => { rnBusy = false; rn.in = 0; sfx.win(); room(); }, calm() ? 0 : 420); }
  if ('unpeek' in d) return rnIn('.rn-peek').remove();
  if (d.peek){ if (CARDS[d.peek] && S.phase === 'reward' && rnStep(o) === 'card') return rnPeek(d.peek); rn.r = d.peek; sfx.card(); rnIn('.rn-low').innerHTML = rnStands(o.relics); return; }
  if (d.relic){ const el = rnIn('.rn-stand[aria-pressed=true] .gi'), last = S.phase === 'chest'; if (last){ E.takeRelic(S, d.relic); o.relics = null; E.leave(S); } else E.reward(S, 'relic', d.relic); save(); sfx.stamp(); return rnFly(el, '.rn-rel', () => route()); }
  if (d.card || 'skipcard' in d){ const el = d.card && rnIn('.rn-big .slip'); E.reward(S, d.card ? 'card' : 'skip', d.card); sfx.stamp(); if (!o.relics?.length) E.leave(S); save(); return rnFly(el, '.rn-deck', () => route()); }
  if (d.pick){ rn.pick = d.pick; sfx.card(); $('room').querySelectorAll('[data-pick]').forEach(x => x.setAttribute('aria-pressed', x === b)); rnIn('.rn-desk').innerHTML = rnSale(); return; }
  if (d.buy){ const g = rnIn('[aria-pressed=true]>:first-child'), k = o.l[d.buy].k; if (!E.buy(S, +d.buy)) return toast('소모품 칸이 가득 찼음'); sfx.stamp(); delete rn.pick; save(); return rnFly(g, k === 'card' ? '.rn-deck' : '.rn-rel', () => route()); }
  if (d.sv === 'heal'){ E.service(S, 'heal'); sfx.block(); delete rn.pick; return redo(); } if (d.sv === 'cut') return deckDlg('제거할 카드', i => { E.service(S, 'cut', i); sfx.stamp(); delete rn.pick; redo(); });
  if (d.rest === 'heal'){ const n = E.rest(S, 'heal'); rn.did = {k:'heal', n}; sfx.block(); return redo(); }
  if (d.rest) return deckDlg(d.rest === 'up' ? '다듬을 카드' : '태울 카드', i => { const c = S.deck[i]; if (E.rest(S, d.rest, i)) rn.did = {k:d.rest, c}; sfx.stamp(); redo(); }, c => d.rest !== 'up' || (!c.up && !c.curse), c => d.rest === 'up' ? {...c, up:1} : c);
  if (d.opt){ const i = +d.opt, x = EVENTS[S.event.id].opts[i]; S.event.opt = i;
    if (x.quiz){ const id = E.eventQ(S); S.open = {at:'event', q:id, order:OPTS, stage:'ask', half:0, expr:'', tape:[]}; save(); return ask(); }
    if (x.do === 'remove') return deckDlg('파쇄할 카드', k => { E.eventDo(S, 'remove', k); redo(); }); E.eventDo(S, x.do); sfx.card(); return redo(); }
};

/* 판의 끝. 쓰러진 장면은 lose1~4를 차례로, 판마다 하나 */
const loseId = () => [1,2,3,4].map(i => 'lose' + i).find(canTell);
const rnRate = s => s.n ? Math.round(s.right / s.n * 100) : 0;
const rnFresh = nw => { const t = nw.traits.map(t => ({top:'새 특성', name:TRAITS[t].name, text:TRAITS[t].text, pic:traitPic(t), k:'t'})); return [...nw.heroes.map(h => ({top:'새 동료', name:HEROES[h].name, text:'사무실에서 대기 중', pic:img(h), k:'h'})), ...(t.length > 3 ? [{...t[0], l:t, k:'l'}] : t)]; };
function over(){
  const win = S.phase === 'clear', st = STAGES[S.stage];
  if (!S.told){ S.told = 1; save(); const id = win ? 'out' + S.stage : loseId(); if (id) return once(id, over); }
  const s = S.stats, o = S.offer = S.offer || {ups:[]}, nw = o.nw = o.nw || G.unlock(); save(); if (rn.key !== o) rn = {key:o, at:-1, fresh:rnFresh(nw)}; rnWas = null;
  show('over'); const el = $('over'); el.dataset.p = S.phase; el.style.setProperty('--bg', `url(img/${st.bg}.webp)`); if (rn.at >= 0) return rnShow(el);
  const up = CHAPTERS[st.ch].st[G.nth(S.stage) + 1], more = up !== undefined && G.isOpen(up) && M().st['b' + S.stage] === 1 ? `${iga(STAGES[up].name)} 열렸어요.` : S.diff < 2 ? '이제 더 높은 난이도에 도전해 보세요.' : '최고 난이도까지 통과했어요.', lords = win ? chiefs(st) : [S.lostTo].filter(k => FOES[k]), goals = E.goalView(S), done = goals.filter(g => g.got).length;
  const got = [...o.ups.map(h => `<span class="medal on">${face(h)}<b>${M().heroes[h].lv}</b></span>`), ...s.gear.map(u => rnGear(u)?.pic || ''), o.note >= 0 && o.note !== null ? `<span class="n">${gi('m-note')}</span>` : ''].filter(Boolean), room = got.length > 6 ? 5 : 6;
  el.innerHTML = `<div class="rn-bg"></div><div class="rn-end${rn.in ? ' still' : ''}"><div class="rn-lie rn-n${lords.length}" aria-hidden="true">${lords.map(rnDown).join('')}</div>
    <div class="rn-report"><h1 class="ribbon">${win ? '보고서 회수 완료' : '회수 실패'}</h1><div class="sheet-p">
      <div class="rn-marks"><span><b>${rnRate(s)}<i>%</i></b>정답률</span><span><b>${s.best}</b>최고 연속 정답</span></div><p class="rn-why">${rnLines(win ? `${eul(names([].concat(st.boss).filter(k => FOES[k].boss)))} 쓰러뜨렸어요. ${more}` : `${FOES[S.lostTo] ? `${FOES[S.lostTo].name}에게 졌어요. ` : ''}이번 판에서 얻은 경험치와 잉크, 장비는 남아요.`)}</p>
      <div class="rn-pay"><span>${gi('a-badge')}<b>${Math.round(s.xp)}</b><small>경험치</small></span><span>${gi('m-ink')}<b>${s.ink}</b><small>잉크</small></span>${goals.length ? `<span>${eu('u-flag')}<b>${done}<i> / ${goals.length}</i></b><small>판 목표</small></span>` : ''}</div>
      ${got.length ? `<div class="rn-loots">${got.slice(0, room).join('')}${got.length > room ? `<b>+${got.length - room}</b>` : ''}</div>` : ''}</div><i class="rn-stamp" aria-hidden="true"></i></div>
    <div class="rn-two"><button type="button" class="btn" data-more>자세히</button><button class="btn gold" type="button" data-home>사무실로</button></div></div>`;
  if (!rn.in){ rn.in = 1; calm() ? 0 : setTimeout(() => $('over').hidden || (win ? sfx.win() : sfx.no()), 520); }
}
// 새로 열린 동료와 특성을 한 장씩
function rnShow(el){
  const x = rn.fresh[rn.at], last = rn.at === rn.fresh.length - 1;
  el.innerHTML = `<div class="rn-bg"></div><div class="rn-new ${x.k}"><h1 class="ribbon">${x.top}</h1><div class="pic">${x.l ? `<div class="rn-many">${x.l.map((y, i) => `<button type="button" data-new="${i}" aria-label="${y.name}" aria-pressed="${!i}">${y.pic}</button>`).join('')}</div>` : x.pic}</div><h2>${x.name}</h2><p>${x.text}</p>${rn.fresh.length > 1 ? `<span class="rn-dots" aria-hidden="true">${rn.fresh.map((_, i) => `<i class="${i === rn.at ? 'on' : i < rn.at ? 'old' : ''}"></i>`).join('')}</span>` : ''}<button class="btn gold rn-wide" type="button" data-home>${last ? '사무실로' : '다음'}</button></div>`; sfx.win();
}
// 나머지 기록, 목표, 레벨, 장비, 틀린 문제
function rnMore(){
  const s = S.stats, o = S.offer, gear = s.gear.map(rnGear).filter(Boolean), goals = E.goalView(S), row = (pic, name, tag, text) => `<li>${pic}<span><b>${name}</b> ${tag}<br><small>${text}</small></span></li>`;
  const b = pop('이번 판 기록', `<div class="rn-book"><dl class="rn-sums">${[['맞힌 문제', `${s.right} / ${s.n} (${rnRate(s)}%)`], ['최고 연속 정답', s.best], ['치명타', s.crit], ['직접 입력 성공', s.typed], ['판정', s.rule ? `${s.ruleOk} / ${s.rule}` : 0], ['푼 저주', s.cleared], ['얻은 경험치', Math.round(s.xp)], ['얻은 잉크', s.ink]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    ${goals.length ? `<h3 class="h">판 목표</h3>${rnGoals()}${o.goalGear ? `<p class="rn-note">${rnG('u-bag')}셋 다 채워 장비 1개를 더 받았음</p>` : ''}` : ''}${o.ups.length ? `<h3 class="h">레벨이 오른 동료</h3><ul class="rows">${o.ups.map(h => row(`<span class="medal">${face(h)}</span>`, `${HEROES[h].name} ${M().heroes[h].lv}레벨`, '', rnUp(h))).join('')}</ul>` : ''}${gear.length ? `<h3 class="h">얻은 장비</h3><ul class="rows">${gear.map(x => row(x.pic, x.name, gtag(x.g), x.text)).join('')}</ul>` : ''}
    ${s.wrong.length ? `<h3 class="h">틀린 문제 ${s.wrong.length}개</h3><div class="rn-miss">${s.wrong.map(i => `<button type="button" class="sheet-p" data-q="${i}"><b>${eng(topic(QS[i]))}</b><small lang="en">${stem(QS[i])}</small></button>`).join('')}</div>` : ''}</div>`);
  b.onclick = e => { const q = e.target.closest('[data-q]'); if (!q) return; const y = b.scrollTop; retry(q.dataset.q); $('pop').addEventListener('close', () => { if (!$('over').hidden && S){ rnMore(); $('popB').scrollTop = y; } }, {once:true}); };
}
$('over').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; if ('more' in b.dataset) return rnMore(); if (b.dataset.new){ const x = rn.fresh[rn.at].l[b.dataset.new], w = b.closest('.rn-new'); w.querySelectorAll('[data-new]').forEach(y => y.setAttribute('aria-pressed', y === b)); w.querySelector('h2').textContent = x.name; w.querySelector('p').textContent = x.text; return sfx.card(); } if (!('home' in b.dataset)) return;
  if (++rn.at < rn.fresh.length) return over(); if (S.phase === 'clear') setPick(G.topOf(chOf(S.stage))); S = null; rn = {}; save(); hub('room');
};
