// 한 판의 규칙: 지도, 전투, 보상, 상점, 사건. 화면과 분리해서 node로 균형을 시험할 수 있게 함.
if (typeof require !== 'undefined' && typeof window === 'undefined') Object.assign(globalThis, require('./data.js'), require('./meta.js'));
const HAND = 4, ENERGY = 3, ROWS = 8;

function makeEngine(QS, prog, G, rnd = Math.random){
  const M = G.M, byCard = G.byCard;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const chance = p => rnd() < p, rel = (S, r) => S.relics.includes(r), squad = S => G.squad(S.party);
  const inCh = (c, st) => !!byCard[c] && chOf(CARDS[c].st) === chOf(st);                     // 같은 과목이고 문항이 있는 카드
  const wrongs = st => Object.keys(prog).filter(i => QS[i] && prog[i].last === 'wrong' && (st == null || inCh(QS[i].card, st)));   // 층 번호를 주면 그 과목만

  /* 문제 뽑기: 틀렸던 문항, 안 본 문항, 덜 맞힌 문항 순서. 방금 나온 문항은 피함 */
  function nextQ(S, c, avoid = []){
    if (c.fix && prog[c.fix]?.last === 'wrong' && !S.fight?.hand.some(x => x.q === c.fix) && !avoid.includes(c.fix)) return c.fix;
    const ids = byCard[c.c], held = S.fight ? S.fight.hand.map(x => x.q) : [], ok = id => !avoid.includes(id) && !held.includes(id);
    let use = ids.filter(id => ok(id) && !S.recent.includes(id)); if (!use.length) use = ids.filter(ok); if (!use.length) use = ids;
    const today = dayKey(), rank = id => { const p = prog[id]; return !p ? 1 : p.last === 'wrong' ? 0 : (p.day === today ? 6 : 2) + (p.right || 0); };
    const best = Math.min(...use.map(rank)); return pick(use.filter(id => rank(id) === best));
  }

  /* 우두머리전 판정: 우두머리 한 쌍이 그 층에서 헷갈리는 두 개념(foes.js의 PAIRS)이고, 공격 카드에 문제 대신 짧은 글(QS[id].std)이 붙음. 맞는 쪽을 고르면 그쪽을 때리고, 틀리면 잘못 본 쪽이 반격함.
     둘 다 서 있으면 I(왼쪽), G(오른쪽), B(둘 다) 중에서, 하나만 남으면 그쪽에 해당하는지 Y, 아닌지 N 중에서 고름 */
  const ruled = (S, c) => !!S.fight?.std && !c.curse && !!QS[c.q]?.std;
  const sides = S => live(S.fight).map(i => FOES[S.fight.foes[i].id].std), rulings = S => sides(S).length > 1 ? ['I','B','G'] : ['Y','N'];
  const verdict = (S, id) => { const a = QS[id].std, l = sides(S); return l.length > 1 ? a : a === 'B' || a === l[0] ? 'Y' : 'N'; };
  const allows = (a, x) => a === 'B' || a === 'Y' || a === x;                              // 답 a가 쪽 x에 해당한다고 본 것인지
  const dry = st => !G.ids[chOf(st)].some(i => QS[i].kind === 'num');                      // 계산 문제가 없는 과목(윤리)
  // 그 층의 판정 문항에서 셋(남은 쪽이 하나면 둘)이 고르게 나오게 뽑음. 이 전투에서 안 나온 것, 틀렸던 것, 처음 보는 것 순서
  function nextStd(S, avoid = []){
    const F = S.fight, l = sides(S), want = l.length > 1 ? pick(['I','G','B']) : pick(['N','N',l[0],'B']), held = F.hand.map(x => x.q), fits = a => want === 'N' ? a !== 'B' && a !== l[0] : a === want;
    const all = QS.std.filter(id => QS[id].st === S.stage && fits(QS[id].std)), open = all.filter(id => !held.includes(id) && !avoid.includes(id)), left = open.filter(id => !F.seen.includes(id)), use = left.length ? left : open.length ? open : all;
    const rank = id => { const p = prog[id]; return !p ? 1 : p.last === 'wrong' ? 0 : 2 + (p.right || 0); }, best = Math.min(...use.map(rank)), id = pick(use.filter(x => rank(x) === best)); F.seen.push(id); return id;
  }

  /* 판 시작 */
  function startDeck(st){
    const need = c => { const l = byCard[c]; return (M.stars[c]?.s || 0) * 2 + l.filter(i => prog[i]?.last === 'right').length / l.length + rnd() * .8; };
    const low = Object.keys(CARDS).filter(c => CARDS[c].g < 2 && inCh(c, st) && (byCard[c].length > 3 || chance(.4))), here = low.filter(c => CARDS[c].st === st).sort((a, b) => need(a) - need(b)), old = low.filter(c => CARDS[c].st < st).sort((a, b) => need(a) - need(b));
    const deck = [], put = l => { for (const c of l) if (deck.length < 8 && !deck.includes(c)) deck.push(c); }, cnt = s => deck.filter(c => CARDS[c].slip === s).length;
    put(here.filter(c => CARDS[c].slip === 'atk').slice(0, 4)); put(here.filter(c => CARDS[c].slip === 'def').slice(0, 2)); put(here.filter(c => CARDS[c].slip === 'skill').slice(0, 1));
    const from = (s, n) => put(old.filter(c => CARDS[c].slip === s).slice(0, n));
    if (STAGES[st].match && cnt('def') > 1){ from('def', 1); from(cnt('skill') ? 'atk' : 'skill', 1); } else from(cnt('def') < 2 ? 'def' : 'atk', 2);   // 앞 층이 있으면 그 카드에서 방어와 보조를 한 장씩 먼저 채움
    put(here); put(old);
    for (const c of here.slice().sort((a, b) => byCard[b].length - byCard[a].length)) if (deck.length < 8) deck.push(c);   // 단원이 적은 층은 문항이 많은 카드를 한 장씩 더
    return deck.map(c => ({c, up:0}));
  }
  function newRun(o){
    const q = G.squad(o.party), S = {v:3, stage:o.stage, diff:o.diff || 0, scale:levelScale(o.stage, o.party.map(h => q.kits[h])), party:o.party.slice(), maxhp:q.hp, hp:q.hp, coin:30 + q.shelf, relics:[], items:[], deck:startDeck(o.stage), recent:[], streak:0,
      phase:'map', pos:null, map:makeMap(o.stage), fight:null, offer:null, log:[], grow:q.kits.rookie?.legend ? .15 : 0, stats:{n:0, right:0, crit:0, typed:0, cursed:0, cleared:0, best:0, wins:0, wrong:[], ink:0, gear:[], xp:0, by:{}}};
    S.goals = pickGoals(o.stage);
    for (let i = 0; i < q.machine && S.items.length < q.slots; i++) S.items.push('coffee');
    for (const k in M.supply) while (M.supply[k] > 0 && S.items.length < q.slots){ M.supply[k]--; S.items.push(k); }
    M.st.runs++; return S;
  }
  /* 판 목표 3개. 전투가 끝날 때마다 확인하고, 셋을 다 채우면 장비 1개 */
  const cnt = (S, k, n = 1) => { S.stats[k] = (S.stats[k] || 0) + n; };
  function pickGoals(st){ const c = {wrong:wrongs(st).length, left:Object.keys(QS).filter(i => inCh(QS[i].card, st) && !prog[i]?.right).length, num:G.ids[chOf(st)].filter(i => QS[i].kind === 'num').length}; return shuffle(Object.keys(RUNGOALS).filter(g => !RUNGOALS[g].when || RUNGOALS[g].when(c))).slice(0, 3).map(id => ({id, got:0})); }
  const goalView = S => (S.goals || []).map(g => { const x = RUNGOALS[g.id]; return {...g, s:x.s, text:x.text, n:x.n, now:Math.min(x.n, x.v(S))}; });
  const goalInk = S => Math.round(10 * DIFF[S.diff].ink);
  function checkGoals(S, o){
    o.goals = []; const l = S.goals || [];
    for (const g of goalView(S)) if (!g.got && g.now >= g.n){ l.find(x => x.id === g.id).got = 1; o.goals.push(g.id); M.st.goal++; pay(S, goalInk(S)); }
    if (o.goals.length && l.every(x => x.got)) o.goalGear = give(S, 2 + S.diff);
  }
  /* 지도: 8줄. 줄마다 갈 수 있는 칸이 이어짐 */
  function makeMap(st){
    const ghost = wrongs(st).length >= 4, W = [2,3,3,2,2,3,2,1], T = [['battle'],['battle','event','battle'],['shop','event','battle'],['elite','battle'],['rest','chest'],['battle','event','shop'],['rest','rest'],['boss']];
    const rows = W.map((n, r) => { const t = shuffle(T[r]); return Array.from({length:n}, (_, i) => ({t:t[i % t.length], to:[]})); });
    if (ghost){ const c = rows[2].findIndex(x => x.t === 'battle'); rows[2][c].t = 'ghost'; if (wrongs(st).length >= 10){ const d = rows[5].find(x => x.t === 'battle'); d.t = 'ghost'; } }
    if (chance(.4)) rows[6][1].t = 'shop';
    for (let r = 0; r < W.length - 1; r++){
      const a = rows[r], b = rows[r + 1], x = (i, n) => n === 1 ? .5 : i / (n - 1);
      a.forEach((n, i) => { b.forEach((_, j) => { if (Math.abs(x(i, a.length) - x(j, b.length)) <= .5) n.to.push(j); }); });
    }
    return rows;
  }
  const reach = S => S.phase !== 'map' ? [] : !S.pos ? S.map[0].map((_, i) => i) : (S.map[S.pos[0]][S.pos[1]].to);
  const row = S => S.pos ? S.pos[0] : 0;
  function enter(S, i){
    if (!reach(S).includes(i)) return null;
    S.pos = [S.pos ? S.pos[0] + 1 : 0, i]; const n = S.map[S.pos[0]][i]; n.done = 1;
    if (['battle','elite','boss','ghost'].includes(n.t)){ startFight(S, n.t); return n.t; }
    S.phase = n.t; if (n.t === 'shop') stock(S); if (n.t === 'event') S.event = {id:pick(Object.keys(EVENTS).filter(e => !S.log.includes(e))) || 'desk', stage:'ask'};
    if (n.t === 'event') S.log.push(S.event.id);
    if (n.t === 'chest') S.offer = {gear:give(S, 2), relics:relicPick(S, 2, 1)};
    if (n.t === 'rest') S.offer = {done:0};
    return n.t;
  }
  const leave = S => { S.phase = 'map'; S.offer = null; S.event = null; S.fight = null; };

  /* 전투. 적은 F.foes에 1~3마리, F.at이 고른 적. 쓰러진 적은 ehp 0으로 남음 */
  const live = F => F.foes.flatMap((f, i) => f.ehp > 0 ? [i] : []), alive = S => S.fight ? live(S.fight) : [], foe = F => F.foes[F.at];
  const aim = (S, i) => { const F = S.fight; if (F?.foes[i]?.ehp > 0) F.at = i; return F?.at; };
  // 편성: 첫 칸은 한 마리. 그 뒤로 절반은 두 마리, 4번째 칸부터는 세 마리도. 같은 편성은 연달아 나오지 않음
  function lineup(S, kind){
    const st = STAGES[S.stage], r = row(S); if (kind === 'ghost') return ['wraith']; if (kind === 'boss') return [].concat(st.boss); if (kind === 'elite') return [pick(st.elite)];
    const n = !r || chance(r < 3 ? .5 : .3) ? 1 : r >= 3 && chance(.5) ? 3 : 2, l = n === 1 ? st.foes.map(f => [f]) : st.enc.filter(e => e.length === n); return pick(l.filter(e => e.join() !== S.lastEnc));
  }
  function newFoe(S, id, many = 1){
    const f = FOES[id], d = diffOf(S.stage, S.diff), r = row(S), hp = Math.round(f.hp * TUNE.hp * S.scale * d.hp * MANY.hp[many - 1] * (f.boss || f.aide ? 1 : 1 + r * .07));
    return {id, ehp:hp, emax:hp, pow:TUNE.atk * S.scale ** .7 * d.atk * MANY.atk[many - 1] * (1 + r * .03), eblock:0, burn:0, str:0, move:0, rage:0, mark:0};
  }
  function startFight(S, kind, ids = lineup(S, kind)){
    const q = squad(S), n = kind === 'boss' ? 1 : ids.length; S.lastEnc = ids.join();
    const up = q.hp - (S.lostMax || 0) - S.maxhp; if (up > 0){ S.maxhp += up; S.hp += up; }
    S.phase = 'battle';
    const F = S.fight = {kind, foes:ids.map(id => newFoe(S, id, n)), at:0, weak:0, slow:0, cut:rel(S, 'fan') ? 8 : 0, block:q.guard + (rel(S, 'bundle') ? 8 : 0), energy:ENERGY, tired:0, jam:0, turn:0,
      draw:[], hand:[], discard:[], shield:rel(S, 'carry') ? 1 : 0, saves:0, ch:{}, used:{}, psi:0, next:0, rush:0, aba:0, critUp:0, hint:null, free:0, red:0, fit:0, fix:0, quick:0, carry:0, calls:0, prev:'', once:{}, tn:{}, std:+(kind === 'boss' && ids.length > 1 && ids.every(id => FOES[id].std)), seen:[]};
    ids.forEach((id, i) => { F.foes[i].move = ids.slice(0, i).filter(x => x === id).length; }); F.foes[0].burn = S.emb || 0; S.emb = 0;   // 같은 적은 서로 다른 행동부터
    for (const h of S.party){
      const k = q.kits[h], has = s => k.sk.includes(s); F.ch[h] = k.g >= 4 ? k.need : Math.min(k.need, k.charge);
      if (h === 'shield'){ F.saves = has('shi7b') ? 3 : 1; if (has('shi3a')) F.block += 8; if (k.legend) F.block += 12; }
      if (h === 'foreman' && has('for3a')) F.psi = 16;
      if (h === 'scale' && has('sca3b')) F.weak = .3;
      if (h === 'cook' && has('coo7b')) heal(S, 5);
    }
    let deck = S.deck;
    if (kind === 'ghost'){ const w = shuffle(wrongs(S.stage)).slice(0, 7); deck = [...w.map(i => ({c:QS[i].card, up:0, fix:i})), ...shuffle(S.deck).slice(0, Math.max(2, 9 - w.length))]; }
    F.draw = shuffle(deck.map(c => ({...c}))); beginTurn(S, true);
  }
  const toHand = (S, c, avoid) => { c = {...c}; c.q = S.fight.std && !c.curse && CARDS[c.c].slip === 'atk' ? nextStd(S, avoid) : nextQ(S, c, avoid); if (S.party.includes('changer')) c.fx ??= rnd(); S.fight.hand.push(c); };   // fx는 환전상의 환율 자리(0~1)
  const drawCards = (S, n) => {
    const F = S.fight; let k = 0;
    for (let i = 0; i < n && F.hand.length < 6; i++){
      if (!F.draw.length){ F.draw = shuffle(F.discard); F.discard = []; } if (!F.draw.length) break;
      const c = F.draw.pop(); toHand(S, c, c.curse && byCard[c.c].length > 1 ? [c.from] : []); k++;
    } return k;
  };
  function beginTurn(S, first, ev = []){
    const F = S.fight, q = squad(S); F.turn++; F.used = {}; F.tn = {};
    if (!first) F.block = S.party.includes('shield') && q.kits.shield.sk.includes('shi7a') ? Math.floor(F.block / 2) : 0;
    F.energy = Math.max(1, ENERGY - F.tired) + (first ? q.dawn : 0) + (F.carry || 0); F.tired = F.carry = 0;
    if (F.turn % 4 === 0 && q.kits.winder?.sk.includes('win7a')){ for (const x of S.party) charge(S, x, 3, q); ev.push({t:'charge', n:3}); }
    drawCards(S, Math.max(2, HAND - F.jam) + (first ? (rel(S, 'lamp') ? 2 : 0) + q.draw : 0)); F.jam = 0;
  }
  const strip = c => { const {q, fx, ...rest} = c; return rest; };
  const cost = (S, c) => c.curse || S.fight.free ? 0 : Math.max(0, CARDS[c.c].cost - (rel(S, 'ledger') && !S.fight.tn.paid ? 1 : 0) - (S.fight.fit ? 1 : 0));
  const canPlay = (S, i) => { const c = S.fight.hand[i]; return !!c && cost(S, c) <= S.fight.energy; };
  const again = id => prog[id]?.last === 'wrong';
  const old3 = id => { const p = prog[id]; return !p || (p.last !== 'wrong' && !(p.day && daysTo(dayKey(), p.day) < 3)); };   // 처음 보거나 사흘 넘게 안 본 문항
  const SPEC = {
    pen:(S, q) => q.kind !== 'num', abacus:(S, q) => q.kind === (dry(S.stage) ? 'pick' : 'num'), shield:(S, q, d) => d.slip === 'def', audit:(S, q) => !!q.seg, collect:(S, q) => again(q.id), foreman:S => S.fight.turn >= 3,
    courier:(S, q) => G.paper(q), rookie:(S, q) => old3(q.id), stoker:(S, q, d) => d.slip === 'atk', scale:(S, q) => q.kind !== 'num' && !q.seg,
    sweeper:(S, q) => G.long(q), cook:(S, q) => prog[q.id]?.right > 0, guard:S => S.fight.tn.cards >= 2, changer:(S, q, d) => !!S.fight.prev && S.fight.prev !== d.slip, tailor:(S, q, d) => d.cost > 1, winder:(S, q, d, res) => !res || !!res.fast   // 풀기 전에는 빨리 푼다고 봄
  };
  // 특기 문제를 만났을 때 더해지는 위력. 1층에서 맞춘 값이고, 다른 층은 특기 문제가 나오는 비율만큼 나누어 어느 층에서나 비슷하게 도움이 되게 함(1층보다 두 배 자주 나오면 절반)
  const BONUS = {pen:.16, abacus:.65, shield:.08, audit:.44, collect:.78, foreman:0, courier:.28, rookie:.28, stoker:.18, scale:.36, sweeper:.62, cook:.12, guard:1.5, changer:.38, tailor:.28, winder:1.4}, MIX = {};
  const mix = st => MIX[st] ??= (l => { const p = f => l.filter(f).length / l.length; return {pen:p(q => q.kind !== 'num'), abacus:p(q => q.kind === (dry(st) ? 'pick' : 'num')), audit:p(q => q.seg), scale:p(q => q.kind !== 'num' && !q.seg), courier:p(G.paper), sweeper:p(G.long)}; })(G.ids[chOf(st)].map(i => QS[i]).filter(q => CARDS[q.card].st === st));
  const bonus = (st, h) => BONUS[h] * Math.min(2.5, Math.max(.4, mix(0)[h] / mix(st)[h] || 1));
  const matches = (S, h, c, res) => !ruled(S, c) && SPEC[h](S, QS[c.q], CARDS[c.c], res);
  const growth = (S, k) => Math.min(k.sk.includes('roo3a') ? .65 : .45, S.grow || 0);
  // 환전상의 환율. 카드를 뽑을 때 정해진 자리(fx)를 지금 범위에 맞춤. 5% 단위
  function rate(S, c, q = squad(S)){ const k = q.kits.changer; if (!k) return 1; const top = k.legend ? 1.8 : 1.5, lo = k.sk.includes('cha3a') ? 1.15 : .9, r = S.fight.fix ? top : lo + (top - lo) * (c.fx ?? .5); return Math.round((q.combo.includes('quote') && QS[c.q].kind === 'num' ? Math.max(1.3, r) : r) * 20) / 20; }
  // 이 인물이 이 카드를 낼 때의 위력 배율(정답·치명타 전). 적 체력을 보는 조건은 고른 적 기준
  function power(S, h, c, q = squad(S), res){
    const F = S.fight, f = foe(F), n = live(F).length, k = q.kits[h], d = CARDS[c.c], has = s => k.sk.includes(s), T = t => k.tr.includes(t), low = S.hp <= S.maxhp / 2; let p = 1 + k.pow;
    if (matches(S, h, c, res)) p += bonus(S.stage, h) + (k.g >= 3 ? .1 : 0);
    if (ruled(S, c)) p += RULED;
    if (h === 'foreman') p += has('for7a') ? Math.min(.9, F.turn * .18) : Math.min(.4, F.turn * .08);
    if (h === 'abacus') p += F.aba;
    if (h === 'rookie') p += growth(S, k); if (h === 'courier' && has('cou7a')) p += F.hand.length * .06; if (h === 'scale' && has('sca7b') && S.hp / S.maxhp < f.ehp / f.emax) p += .3;
    if (h === 'sweeper' && has('swe7b') && n === 1) p += .35; if (h === 'cook' && has('coo3b') && S.hp >= S.maxhp) p += .3; if (h === 'tailor' && has('tai7a') && c.up) p += .3; if (h === 'winder' && has('win7b')) p += Math.min(.4, F.quick * .1);
    if (h === 'guard'){ if (has('gua7a') && ['elite','boss'].includes(F.kind)) p += .3; if (has('gua7b') && low) p += .35; }
    p += (F.tn.share || 0) + (F.fit || 0); if (q.combo.includes('table') && QS[c.q].kind === 'num' && G.paper(QS[c.q])) p += .35; if (F.turn >= 3 && ['guard','winder'].includes(h) && q.combo.includes('night')) p += .25;
    if (T('opener') && !F.tn.cards) p += .6; if (T('streak') && S.streak >= 2) p += .5; if (T('closer') && f.ehp <= f.emax / 2) p += .45; if (T('heavy') && d.cost > 1) p += .6;
    if (T('grit') && low) p += .5; if (T('payback') && again(c.q)) p += .6; if (T('guardian') && d.slip === 'def') p += .5; if (T('brawl')) p += n > 1 ? .4 : .15; if (T('mopup')) p += Math.min(.5, (S.downs || 0) * .05); if (T('stamina')) p += .05;
    if (h === 'changer') p *= rate(S, c, q);
    if (tired(S, h, q) && !T('stamina')) p *= .75;
    return p;
  }
  const tired = (S, h, q = squad(S)) => !!S.fight.used[h] && !S.fight.tn.soup && !q.kits[h].fresh && !(h === 'pen' && q.kits.pen.sk.includes('pen7a') && S.streak >= 3) && !(h === 'rookie' && q.kits.rookie.sk.includes('roo7a') && growth(S, q.kits.rookie) >= .3);
  // 같은 적을 이어서 친 횟수로 오르는 경비원의 피해
  const tail3 = (F, k) => F.tail?.at === F.at ? Math.min(k.sk.includes('gua3a') ? 20 : 12, F.tail.n * (k.sk.includes('gua3a') ? 5 : 3)) : 0;
  // 카드마다 저절로 고르는 사람
  function best(S, i){
    const F = S.fight, c = F.hand[i], q = squad(S); if (!c) return S.party[0]; const d = CARDS[c.c], x = QS[c.q], atk = d.slip === 'atk', n = live(F).length;
    const more = {abacus:() => x.kind === 'num' ? .25 : 0, audit:() => x.seg ? .15 : 0, courier:() => !F.tn.cou && G.paper(x) ? .2 : 0, stoker:() => atk ? .2 : 0, scale:() => live(F).some(j => intent(S, j).was) ? .08 : 0, rookie:() => growth(S, q.kits.rookie) < .45 ? .05 : 0,
      sweeper:() => atk && !d.all ? .4 * (n - 1) : 0, cook:() => S.hp < S.maxhp ? .15 : 0, guard:() => atk ? tail3(F, q.kits.guard) / 12 : 0, tailor:() => d.cost > 1 && !F.tn.tai ? .3 : 0};
    const v = h => power(S, h, c, q) + (more[h]?.() || 0); return S.party.slice().sort((a, b) => v(b) - v(a))[0];
  }
  const critMul = (S, h, q = squad(S)) => (h === 'audit' ? 2.2 : 1.5) + q.kits[h].crit + (rel(S, 'seal') ? .5 : 0) + (h === 'audit' ? S.fight.critUp : 0);
  const halfMul = (S, h) => h === 'abacus' && squad(S).kits[h]?.sk.includes('aba7b') ? .85 : .6;      // 보기를 보고 푼 계산 문제의 위력. 화면의 위력 표시도 이것을 씀
  const TUNE = {hp:+(globalThis.T_HP || 1.25), atk:+(globalThis.T_ATK || 1.7)};
  // 적 하나에게 피해. 받는 피해 증가를 얹고 방어를 깎음. 돌려주는 값은 방어를 뚫은 피해
  function strike(S, i, n, ev, {t = 'hit', pierce, ...o} = {}){
    const f = S.fight.foes[i], raw = Math.round(n * (1 + (f.mark || 0))), b = pierce ? 0 : Math.min(f.eblock, raw); f.eblock -= b; f.ehp = Math.max(0, f.ehp - (raw - b));
    ev.push({t, at:i, n:raw - b, raw, hp:f.ehp, ...o}); if (!f.ehp) fell(S, i, ev); return raw - b;
  }
  // 적이 쓰러진 순간: 다시 일어나기, 다음 적 고르기, 훔친 잔돈, 짝의 분노, 우리 편 효과
  function fell(S, i, ev){
    const F = S.fight, f = F.foes[i], q = squad(S), has = s => S.party.some(h => q.kits[h].sk.includes(s)), duo = x => q.combo.includes(x);
    if (FOES[f.id].rise && !f.risen){ f.risen = 1; f.ehp = Math.max(1, Math.round(f.emax * RISE)); f.eblock = 0; ev.push({t:'revive', at:i, n:f.ehp, hp:f.ehp}); return; }
    ev.push({t:'down', at:i}); M.foes[f.id] = (M.foes[f.id] || 0) + 1; const rest = live(F), next = rest.find(j => j > i) ?? rest[0], burn = f.burn; if (F.at === i && rest.length) F.at = next; if (F.tail?.at === i) F.tail = null; f.burn = f.mark = f.lit = f.eblock = 0;
    if (f.loot){ S.coin += f.loot; ev.push({t:'coin', n:f.loot, back:1, at:i}); f.loot = 0; }
    if (FOES[f.id].bond) for (const j of rest) if (FOES[F.foes[j].id].bond){ F.foes[j].str += BOND; ev.push({t:'grow', at:j, n:BOND, bond:1, text:FOES[F.foes[j].id].alone}); }
    if (has('swe7a')){ F.ending ? F.carry = (F.carry || 0) + 1 : F.energy++; ev.push({t:'energy', n:1}); }   // 턴을 넘기는 중에 얻은 기력은 다음 턴에
    S.downs = (S.downs || 0) + 1;
    if (duo('tidyup')) for (const j of rest) ignite(S, 3, ev, j);
    if (has('sto7b') && burn > 1){ const n = Math.min(8, Math.floor(burn / 2)); if (rest.length) ignite(S, n, ev, next); else S.emb = n; }
  }
  const ignite = (S, n, ev, i = S.fight.at) => { const f = S.fight.foes[i]; if (f.ehp > 0){ f.burn += n; ev.push({t:'burn', at:i, n}); } };
  const spot = (S, i, n, ev) => { const f = S.fight.foes[i]; f.mark = Math.round(((f.mark || 0) + n) * 100) / 100; ev.push({t:'mark', at:i, n:Math.round(f.mark * 100)}); };
  // 체력 회복. 보온병은 전투 중에 넘친 몫을 방어로 바꿈
  const heal = (S, n, ev) => { const h = Math.min(n, S.maxhp - S.hp), F = S.fight; S.hp += h; if (h < n && ev && F && squad(S).kits.cook?.sk.includes('coo7a')){ F.block += n - h; ev.push({t:'block', n:n - h}); } return h; };
  const mend = (S, n, ev) => { const h = heal(S, n, ev); if (h) ev.push({t:'heal', n:h}); return h; };
  const deckHas = (F, fn) => [...F.draw, ...F.discard, ...F.hand].some(fn);
  function addCurse(S, c, from){ const F = S.fight; if (deckHas(F, x => x.curse && x.c === c)) return false; F.draw.push({c, curse:1, from}); S.stats.cursed++; return true; }
  const charge = (S, h, n, q) => { const F = S.fight; F.ch[h] = Math.min(q.kits[h].need, (F.ch[h] || 0) + n); };

  // 판정 카드 쓰기. said는 고른 답
  function judge(S, i, h, said, res = {}){ const want = verdict(S, S.fight.hand[i].q); return play(S, i, h, {fast:1, ...res, ok:said === want, said, want}); }
  /* 카드 한 장 쓰기. res: {ok, crit, half, typed, safe, sure, miss, fast, 판정이면 said와 want}. 공격은 고른 적(F.at)에게, all 카드는 살아 있는 적 모두에게, 판정 카드는 허용하는 쪽에게 */
  function play(S, i, h, res){
    const hits = !res.want ? null : live(S.fight).filter(j => res.want === 'N' || CARDS[S.fight.hand[i].c].all || allows(res.want, FOES[S.fight.foes[j].id].std)); if (hits && res.ok && !hits.includes(S.fight.at)) S.fight.at = hits[0];
    const F = S.fight, c = F.hand[i], d = CARDS[c.c], ev = [], q = squad(S), k = q.kits[h], has = s => k.sk.includes(s), id = c.q, was = prog[id], old = again(id), spec = matches(S, h, c, res);
    const pw = power(S, h, c, q, res), team = s => S.party.some(x => q.kits[x].sk.includes(s)), T = t => k.tr.includes(t), duo = x => q.combo.includes(x), paid = cost(S, c), {free, fit, fix, at} = F, fx = h === 'changer' ? rate(S, c, q) : 1;
    if (res.ok && res.sure) res = {...res, crit:1};
    F.energy -= paid; if (!c.curse){ F.tn.paid = 1; F.tn.cards = (F.tn.cards || 0) + 1; F.free = F.fit = 0; if (h === 'changer' && F.fix) F.fix--; }
    F.hand.splice(i, 1); S.recent.push(id); if (S.recent.length > 14) S.recent.shift();
    const day = dayKey(), same = was?.last === 'right' && was.day === day, fresh = !was?.right;
    const p = prog[id] = {right:0, wrong:0, ...was}; p[res.ok ? 'right' : 'wrong']++; p.last = res.ok ? 'right' : 'wrong'; p.day = day;
    S.stats.n++; const before = S.streak; F.quick = res.ok && res.fast ? (F.quick || 0) + 1 : 0;
    if (res.ok){ S.streak++; S.stats.right++; S.stats.best = Math.max(S.stats.best, S.streak); } else { S.streak = 0; if (!S.stats.wrong.includes(id)) S.stats.wrong.push(id); }
    const info = G.onAnswer(id, res, {h, spec, again:old, fresh, streak:S.streak});
    if (info.star) ev.push({t:'star', c:c.c, n:info.star});
    if (res.ok) S.stats.xp += (same ? 2 : old ? 12 : fresh ? 10 : 7) * (1 + q.xp / 100);
    F.used[h] = (F.used[h] || 0) + 1;
    if (res.ok) for (const x of S.party) charge(S, x, x === h ? 2 : 1, q);
    if (res.ok) learned(S, h, c, ev, {k, has, T, duo, q, spec, old, fresh, res});
    if (res.ok && k.leech) mend(S, 1, ev);
    if (res.ok && rel(S, 'ribbon') && S.streak % 3 === 0){ F.energy++; ev.push({t:'energy', n:1}); }
    if (res.ok && old && h === 'collect') mend(S, has('col3b') ? 7 : 4, ev);
    if (res.ok && (old || c.curse) && team('col3a')){ S.coin += 8; ev.push({t:'coin', n:8}); }
    if (c.curse){
      if (res.ok){ const di = S.deck.findIndex(x => x.curse && x.c === c.c); if (di >= 0) S.deck.splice(di, 1); S.stats.cleared++; M.st.lift++; G.bump('lift'); ev.push({t:'lift', heal:heal(S, 4, ev)});
        const n = (rel(S, 'shredder') ? 14 : 0) + (S.party.includes('collect') && q.kits.collect.legend ? 15 : 0); if (n) strike(S, F.at, n, ev, {side:1}); }
      else { F.discard.push(strip(c)); ev.push({t:'stay'}); }
      return rage(S, ev);
    }
    if (!res.ok){
      if (F.saves){ F.saves--; toHand(S, c, [id]); F.energy += paid; Object.assign(F, {free, fit, fix}); ev.push({t:'fizzle'}, {t:'block0'}); return ev; }
      F.discard.push(strip(c)); F.prev = d.slip; ev.push({t:'fizzle'});
      if (S.party.includes('collect') && q.kits.collect.sk.includes('col7b')) F.rush = 1;
      if (h === 'rookie' && has('roo3b')) charge(S, h, 2, q);
      if (T('careful')){ F.block += 2; ev.push({t:'block', n:2}); } if (h === 'changer' && has('cha7b')){ F.block += 5; ev.push({t:'block', n:5}); }
      if (T('refund') && !F.once.refund){ F.once.refund = 1; F.energy++; ev.push({t:'energy', n:1}); }
      if (res.safe) ev.push({t:'safe'}); else if (F.shield){ F.shield = 0; ev.push({t:'saved'}); }
      else if (hits){ for (const j of live(F)) if (S.hp && (res.want === 'Y' || res.want === 'N' || allows(res.said, FOES[F.foes[j].id].std) !== allows(res.want, FOES[F.foes[j].id].std))) riposte(S, j, ev); }
      else if (addCurse(S, c.c, id)) ev.push({t:'curse', c:c.c});
      return ev;
    }
    F.discard.push(strip(c)); F.prev = d.slip;
    let m = pw * (1 + (c.up ? .3 : 0)) * (1 + .1 * (q.stars[c.c] || 0)) * (res.half ? halfMul(S, h) : 1);
    if (res.crit) m *= critMul(S, h, q); else if (res.miss && h === 'audit' && has('aud7b')) m *= 1.4;
    if (F.rush){ m *= 1.4; F.rush = 0; } if (res.typed && T('handy')) m *= 1.45;
    if (d.cost > 1){ cnt(S, 'heavy'); M.st.heavy++; } if (d.slip === 'def') M.st.defs++;
    if (res.crit){ S.stats.crit++; if (has('aud7a')) F.critUp += .15; }
    if (res.typed) S.stats.typed++;
    const atk = !!d.dmg || !!c.fix, big = h === 'changer' && has('cha7a') && fx >= 1.3, pierce = d.pierce || big || (h === 'tailor' && has('tai3b')); let am = m * (big ? 1.3 : 1);
    if (atk && F.next){ am *= F.next; F.next = 0; }
    if (atk && h === 'pen' && k.legend && !F.once.pen){ F.once.pen = 1; am *= 2; }
    const press = n => { if (S.party.includes('foreman')) F.psi += n * (q.kits.foreman.sk.includes('for3b') ? .6 : .4) * (q.kits.foreman.legend ? 2 : 1); };
    const run = (x, ax, echo) => {
      const v = n => Math.max(1, Math.round(n * x));
      if (atk && live(F).length){
        let b = (d.dmg || 0) + (c.fix ? 6 : 0) + k.flat + (h === 'pen' ? Math.min(has('pen3a') ? 9 : 5, before) : h === 'rookie' && duo('mentor') ? Math.min(5, before) : 0), sum = 0;
        if (F.red && !echo){ b += F.red; F.red = 0; }
        if (d.grudge && deckHas(F, y => y.curse)) b += d.grudge;
        if (rel(S, 'clip') && !F.once.clip){ F.once.clip = 1; b += 8; }
        const to = F.at, more = h === 'guard' ? tail3(F, k) : 0, aims = hits ? hits.filter(j => F.foes[j].ehp > 0) : d.all ? live(F) : [to];
        for (const j of aims){
          const f = F.foes[j], r = f.ehp / f.emax, n = Math.max(1, Math.round((b + (d.over && r > .5 ? d.over : 0) + (d.finish && r <= .5 ? d.finish : 0) + (j === to ? more : 0)) * ax * (h === 'pen' && has('pen7b') && r <= .4 ? 1.5 : 1)));
          for (let t = 0; t < (d.times || 1) && f.ehp; t++){ press(strike(S, j, n, ev, {pierce, crit:!!res.crit && !echo, echo, all:d.all})); sum += n; }
        }
        if (h === 'guard' && F.foes[to].ehp) F.tail = {at:to, n:(F.tail?.at === to ? F.tail.n : 0) + 1};
        if (h === 'sweeper' && !d.all) for (const j of live(F)) if (j !== to && !aims.includes(j)) press(strike(S, j, Math.max(1, Math.round(sum * (has('swe3a') ? .65 : .4))), ev, {t:'splash', pierce:k.legend}));
      }
      if (d.block){ F.block += v(d.block); ev.push({t:'block', n:v(d.block)}); }
      if (d.burn) for (const j of hits?.length > 1 ? hits : [F.at]) ignite(S, v(d.burn), ev, j);
      if (d.cut){ F.cut += v(d.cut); ev.push({t:'cut', n:v(d.cut)}); }
      if (d.heal) mend(S, v(d.heal), ev);
    };
    run(m, am); const top = ev.filter(x => x.t === 'hit' && !x.side).reduce((a, x) => a + x.n, 0);
    if (top > (S.stats.top || 0)) S.stats.top = top;
    if (d.energy) F.energy += d.energy; if (d.draw) drawCards(S, d.draw); if (d.charge){ for (const x of S.party) charge(S, x, d.charge, q); }
    if (h === 'pen' && atk && has('pen3b')) ignite(S, 2, ev);
    if (h === 'stoker' && atk) ignite(S, has('sto3a') ? 4 : 2, ev);
    if (h === 'sweeper' && atk && has('swe3b')){ F.block += 3; ev.push({t:'block', n:3}); }
    if (res.typed && duo('costing')) F.psi += 6;
    if (h === 'abacus' && res.typed){
      const e = has('aba3b') ? .8 : .5; ev.push({t:'echo'}); run(m * e, am * e, 1); if (has('aba7a')) F.aba += .1; if (k.legend) drawCards(S, 1);
      if (has('aba3a') && !F.tn.aba){ F.tn.aba = 1; F.energy++; ev.push({t:'energy', n:1}); }
    }
    if (res.crit){
      if (duo('redpen')) F.red = 4; if (duo('strict')) weaken(S, .1, q, ev); if (duo('patrol')){ F.block += 4; ev.push({t:'block', n:4}); if (F.foes[at].ehp) spot(S, at, .2, ev); }
      if (h === 'audit'){ if (has('aud3a')){ F.cut += 4; ev.push({t:'cut', n:4}); } if (has('aud3b') && !F.tn.aud){ F.tn.aud = 1; for (const x of S.party) charge(S, x, 1, q); } if (k.legend && !F.tn.audE){ F.tn.audE = 1; F.energy++; ev.push({t:'energy', n:1}); } }
      if (rel(S, 'stamp')) mend(S, 2, ev);
    }
    if (res.typed && rel(S, 'calc')){ F.block += 6; ev.push({t:'block', n:6}); }
    return rage(S, ev);
  }
  // 맞힌 순간의 특기·특성·조합 효과. 저주 카드를 풀 때도 적용
  function learned(S, h, c, ev, {k, has, T, duo, q, spec, old, fresh, res}){
    const F = S.fight, d = CARDS[c.c], two = !c.curse && d.cost > 1, coin = n => { S.coin += n; ev.push({t:'coin', n}); }, block = n => { F.block += n; ev.push({t:'block', n}); }, drawn = n => { if (drawCards(S, n)) ev.push({t:'draw', n}); };
    F.tn.right = (F.tn.right || 0) + 1; S.stats.by = S.stats.by || {}; S.stats.by[h] = (S.stats.by[h] || 0) + 1; if (spec) cnt(S, 'spec'); if (old) cnt(S, 'redo'); if (fresh) cnt(S, 'fresh');
    if (h === 'courier' && spec){ if (!F.tn.cou){ F.tn.cou = 1; drawn(has('cou3a') ? 2 : 1); } if (has('cou3b')) block(3); }
    if (h === 'rookie'){ S.grow = (S.grow || 0) + (has('roo3a') ? .045 : .03); if (spec && has('roo7b')) mend(S, 2, ev); if (duo('homemeal')) mend(S, 1, ev); }
    if (h === 'collect' && has('col7a') && S.hp <= S.maxhp / 2) mend(S, 10, ev);
    if (h === 'scale') weaken(S, has('sca3a') ? .11 : .07, q, ev);
    if (h === 'cook') mend(S, has('coo3a') ? 4 : 2, ev); if (h === 'changer' && has('cha3b')) coin(5); if (h === 'tailor' && has('tai3a')) block(2); if (h === 'winder' && res.fast && has('win3a')) charge(S, h, 1, q);
    if (h === 'tailor' && two && (F.tn.tai || 0) < (k.legend ? 2 : 1)){ F.tn.tai = (F.tn.tai || 0) + 1; F.energy++; ev.push({t:'energy', n:1}); }
    if (duo('quote') && QS[c.q].kind === 'num') block(3); if (h === 'rookie' && duo('mentor')) block(2); if (two && duo('saving')) F.psi += 10; if (res.fast && duo('ontime')) charge(S, 'courier', 1, q);
    if (S.party.includes('courier') && q.kits.courier.sk.includes('cou7b') && F.tn.right === 3){ F.energy++; ev.push({t:'energy', n:1}); }
    if (T('steady') && !c.curse && d.slip === 'atk') block(2); if (T('curious') && fresh) coin(5);
    if (T('helper') && !F.tn.help){ F.tn.help = 1; for (const x of S.party) if (x !== h) charge(S, x, 1, q); }
    if (duo('balance') && d.slip === 'def'){ block(2); charge(S, 'scale', 1, q); }
    if ((old || c.curse) && duo('ash') && !F.tn.ash){ F.tn.ash = 1; ignite(S, 2, ev); } if (old && duo('notebook') && !F.tn.note){ F.tn.note = 1; for (const x of S.party) charge(S, x, 1, q); }
  }
  function weaken(S, n, q, ev){ const F = S.fight, top = q.kits.scale?.sk.includes('sca3a') ? .6 : .4, was = F.weak || 0; F.weak = Math.min(top, was + n); if (F.weak > was) ev.push({t:'weak', n:Math.round(weak(S) * 100)}); }
  const burnHit = (S, n, q) => Math.round(n * (q.kits.stoker?.legend ? 1.4 : 1));
  // 저울지기의 약화(weak)와 기술로 거는 감속(slow)은 따로 쌓이고 곱해짐
  const slowed = (S, n, ev) => { const F = S.fight; F.slow = 1 - (1 - (F.slow || 0)) * (1 - n); ev.push({t:'weak', n:Math.round(weak(S) * 100)}); };
  const weak = S => 1 - (1 - (S.fight.weak || 0)) * (1 - (S.fight.slow || 0));
  function rage(S, ev){ const F = S.fight; for (const i of live(F)){ const f = F.foes[i], x = FOES[f.id]; if (x.rage && !f.rage && f.ehp <= f.emax / 2){ f.rage = 1; f.str += 3; f.eblock += 8; ev.push({t:'rage', at:i, text:x.rage}); } } return ev; }

  /* 인물 기술. 문제를 맞혀 채운 충전으로만 씀 */
  const ready = (S, h) => S.fight.ch[h] >= squad(S).kits[h].need;
  function skill(S, h){
    if (!ready(S, h)) return null; const F = S.fight, ev = [], q = squad(S), k = q.kits[h], has = s => k.sk.includes(s), guard = n => { F.block += n; ev.push({t:'block', n}); }, blow = (n, i = F.at, all) => strike(S, i, n, ev, {side:1, burst:1, all}); F.ch[h] = 0; G.bump('skill'); M.st.skill++; cnt(S, 'skill');
    if (h === 'pen'){ F.next = has('pen5b') ? 4 : 2.5; if (has('pen5a')) drawCards(S, 1); ev.push({t:'buff', text:`다음 공격 위력 ${F.next}배`}); }
    if (h === 'abacus'){ drawCards(S, has('aba5a') ? 2 : 1); const n = has('aba5b') ? 2 : 1; F.energy += n; ev.push({t:'energy', n}); }
    if (h === 'shield'){ guard(has('shi5a') ? 10 : 6); if (has('shi5b')) mend(S, 6, ev); }
    if (h === 'audit'){ F.hint = {n:1, safe:has('aud5b') ? 1 : 0, sure:has('aud5a') ? 1 : 0}; ev.push({t:'buff', text:'다음 문제에 돋보기'}); if (has('aud5b')) guard(5); }
    if (h === 'collect'){ const n = dropCurse(F, has('col5a')); ev.push({t:'lift', heal:heal(S, 5, ev), n}); if (has('col5a')) guard(15); if (has('col5b')){ foe(F).eblock = 0; F.cut += 4; ev.push({t:'cut', n:4}); } }
    if (h === 'foreman'){ const n = Math.round(F.psi * (has('for5a') ? 1.5 : 1)); F.psi = has('for7b') ? F.psi * .25 : 0; blow(n); const b = Math.round(has('for5b') ? n : n / 2); if (b) guard(b); }
    if (h === 'courier'){ const n = has('cou5a') ? 1 : 0; F.free = 1; ev.push({t:'buff', text:'다음 카드 기력 0'}); if (n){ drawCards(S, n); ev.push({t:'draw', n}); } if (has('cou5b')) mend(S, 7, ev); if (q.combo.includes('insured')) guard(5); }
    if (h === 'rookie'){ const n = has('roo5a') ? 1.2 : .3; F.tn.share = n; F.energy++; ev.push({t:'energy', n:1}, {t:'buff', text:`이번 턴 위력 ${n * 100}% 증가`}); if (has('roo5b')) drawCards(S, 1); }
    if (h === 'stoker'){ ignite(S, has('sto5a') ? 8 : 3, ev); if (has('sto5b')) mend(S, 6, ev); blow(burnHit(S, foe(F).burn * 1.5, q)); }
    if (h === 'scale'){ if (has('sca5b')) guard(8); if (k.legend) F.ch.scale = 2; blow(Math.round(F.block * (has('sca5a') ? 1.5 : 1))); }
    if (h === 'sweeper'){ const n = dropCurse(F); for (const j of live(F)) blow(has('swe5a') ? 24 : 12, j, 1); if (n) ev.push({t:'lift', heal:0, n}); slowed(S, has('swe5b') ? .22 : .15, ev); if (q.combo.includes('tidyup')) for (const j of live(F)) ignite(S, 3, ev, j); if (q.combo.includes('lunch')) mend(S, 3, ev); }
    if (h === 'cook'){ F.tn.soup = 1; mend(S, has('coo5a') ? 14 : 8, ev); ev.push({t:'buff', text:'이번 턴 지치지 않음'}); if (has('coo5b') && drawCards(S, 1)) ev.push({t:'draw', n:1}); }
    if (h === 'guard'){ const f = foe(F), n = has('gua5a') ? .8 : .4; if (n > (f.lit || 0)){ spot(S, F.at, n - (f.lit || 0), ev); f.lit = n; } if (has('gua5b')) slowed(S, .08, ev); }
    if (h === 'changer'){ F.fix = has('cha5a') ? 5 : 3; ev.push({t:'buff', text:`환전상 카드 ${F.fix}장 환율 고정`}); F.energy++; ev.push({t:'energy', n:1}); if (has('cha5b')) guard(4); }
    if (h === 'tailor'){ F.fit = has('tai5a') ? 1 : .5; ev.push({t:'buff', text:`다음 카드 기력 1 감소, 위력 ${F.fit * 100}% 증가`}); if (has('tai5b')) guard(5); }
    if (['tailor','changer'].includes(h) && q.combo.includes('discount')){ S.coin += 5; ev.push({t:'coin', n:5}); guard(1); }
    if (h === 'winder'){ slowed(S, has('win5a') ? .3 : .2, ev); const j = has('win5b') && F.hand.length < 6 ? F.discard.map(c => !c.curse).lastIndexOf(true) : -1; if (j >= 0){ toHand(S, F.discard.splice(j, 1)[0], []); ev.push({t:'draw', n:1}); } }
    return rage(S, ev);
  }
  function dropCurse(F, all){ let n = 0; for (const p of ['hand','draw','discard']) F[p] = F[p].filter(c => !(c.curse && (all || !n) && ++n)); return n; }
  function useItem(S, i){
    const id = S.items[i], F = S.fight; if (!id || (!F && !['vita','lunch'].includes(id))) return null; S.items.splice(i, 1); const ev = [];
    if (id === 'coffee'){ F.energy += 2; ev.push({t:'energy', n:2}); } if (id === 'postit'){ F.hint = {n:1, safe:0}; ev.push({t:'buff', text:'다음 문제에 포스트잇'}); }
    if (id === 'envelope'){ F.block += 12; ev.push({t:'block', n:12}); } if (id === 'vita') mend(S, 12, ev); if (id === 'lunch') mend(S, 24, ev);
    if (id === 'tape') ev.push({t:'lift', heal:0, n:dropCurse(F, 1)}); if (id === 'slip'){ drawCards(S, 3); ev.push({t:'buff', text:'카드 3장'}); }
    return ev;
  }
  const takeHint = S => { const h = S.fight?.hint; if (h) S.fight.hint = null; return h || null; };

  /* 적들의 다음 행동. atk 한 번의 피해, total 줄어들 것을 다 뺀 피해(내 방어를 빼기 전). 공격 감소(cut)는 앞 적부터 차례로 씀. off는 이미 움직인 적 */
  function plans(S, off = []){
    const F = S.fight, q = squad(S), out = {}, less = q.calm + (S.hp <= S.maxhp / 2 ? q.last : 0), wet = q.kits.stoker?.sk.includes('sto3b') ? F.ending || q.kits.stoker.sk.includes('sto7a') ? 1 : 2 : 99, skip = rel(S, 'clock') && F.turn === 1; let cut = F.cut, room = 3 - live(F).length, calls = CALLS - (F.calls || 0);
    for (const i of live(F)) if (!off.includes(i)){
      const f = F.foes[i], x = FOES[f.id]; let mv = x.moves[f.move % x.moves.length]; if (mv.call){ if (room > 0 && calls > 0){ room--; calls--; } else mv = mv.or; }
      const times = mv.times || 1, atk = mv.atk ? Math.max(0, Math.round((Math.round(mv.atk * f.pow) + f.str) * (1 - weak(S)))) : 0, sum = mv.atk ? Math.max(0, atk * times - less - (f.burn >= wet ? 3 : 0)) : 0, used = Math.min(cut, sum); cut -= used;
      out[i] = {...mv, atk, times, total:sum - used, used, guard:mv.guard ? Math.round(mv.guard * f.pow) : 0, was:!!mv.atk, skip};
    } return out;
  }
  const intent = (S, i = S.fight.at) => plans(S)[i] || null;
  // 우리 체력이 깎임. 전설 조리장이 있으면 한 번 버팀
  function wound(S, x, e, ev){ S.hp = Math.max(0, S.hp - x); if (x) S.fight.by = e.at; ev.push({...e, me:S.hp}); if (!S.hp && squad(S).kits.cook?.legend && !S.stood){ S.stood = 1; S.hp = 20; ev.push({t:'stand', n:20, me:20}); } }
  // 판정을 틀렸을 때 잘못 본 쪽의 반격. 방어로 막을 수 있음
  function riposte(S, i, ev){ const F = S.fight, f = F.foes[i], total = Math.round((RIPOSTE * f.pow + f.str * .5) * (1 - weak(S))), b = Math.min(F.block, total); F.block -= b; wound(S, total - b, {t:'foe', at:i, n:total - b, blocked:b, times:1, total, back:1}, ev); }
  function endTurn(S){
    const F = S.fight, ev = [], q = squad(S), n = F.hand.filter(c => c.curse).length, sk = (h, s) => !!q.kits[h]?.sk.includes(s), left = Math.max(0, F.energy); F.ending = 1;
    const hurt = (x, e) => wound(S, x, e, ev);
    const next = () => { F.ending = 0; if (S.hp && live(F).length) beginTurn(S, false, ev); return ev; };
    if (n){ const x = Math.max(0, 2 * n - q.curse); hurt(x, {t:'cursehit', n:x}); }
    const g = (sk('guard', 'gua3b') ? 4 : 0) + (sk('tailor', 'tai7b') ? left * 5 : 0); if (g){ F.block += g; ev.push({t:'block', n:g}); }
    if (S.party.includes('winder') && left){ F.carry = Math.min(sk('winder', 'win3b') ? 2 : 1, left); ev.push({t:'carry', n:F.carry}); }
    F.hand.forEach(c => F.discard.push(strip(c))); F.hand = [];
    for (const i of live(F)){ const f = F.foes[i]; if (!f.burn || !f.ehp) continue; const b = burnHit(S, f.burn, q); strike(S, i, b, ev, {t:'burnhit', pierce:1}); if (q.combo.includes('boiler')) F.psi += b * .3; if (f.burn) f.burn += sk('stoker', 'sto7a') ? 1 : -1; }
    rage(S, ev); for (const f of F.foes){ if (!q.kits.guard?.legend) f.lit = 0; f.mark = f.lit || 0; }
    if (!live(F).length || !S.hp) return next();
    if (rel(S, 'clock') && F.turn === 1){ ev.push({t:'skip'}); F.foes.forEach(f => { f.eblock = 0; }); return next(); }
    const off = []; let hit = 0;
    for (const i of live(F)){
      const f = F.foes[i]; if (!f.ehp || !S.hp) continue; const mv = plans(S, off)[i]; off.push(i); f.eblock = 0; f.move++;
      if (mv.was){
        const b = Math.min(F.block, mv.total), n = mv.total - b, all = mv.total && !n; hit = 1; F.block -= b; F.cut -= mv.used; hurt(n, {t:'foe', at:i, n, blocked:b, times:mv.times, total:mv.total});
        if (all){ cnt(S, 'wall'); M.st.wall++; }
        if (b && sk('scale', 'sca7a')) strike(S, i, Math.round(b * .3), ev, {t:'counter'});
        if (all && sk('shield', 'shi3b')) ignite(S, 4, ev, i);
        if (f.ehp && mv.drain && n){ const x = Math.min(n, f.emax - f.ehp); f.ehp += x; if (x) ev.push({t:'drain', at:i, n:x, hp:f.ehp}); }
      }
      if (!f.ehp) continue;
      if (mv.steal && S.coin){ const x = Math.min(mv.steal, S.coin); S.coin -= x; f.loot = (f.loot || 0) + x; ev.push({t:'steal', at:i, n:x}); }
      if (mv.guard){ f.eblock += mv.guard; ev.push({t:'guard', at:i, n:mv.guard}); } if (mv.grow){ f.str += mv.grow; ev.push({t:'grow', at:i, n:mv.grow}); }
      if (mv.call){ const slot = F.foes.findIndex(x => !x.ehp), to = slot < 0 ? F.foes.length : slot; F.foes[to] = newFoe(S, mv.call, FOES[mv.call].aide ? 1 : 2); F.calls = (F.calls || 0) + 1; off.push(to); ev.push({t:'call', at:i, to, id:mv.call}); }
      if (mv.tire){ F.tired += mv.tire; ev.push({t:'tire', at:i, n:mv.tire}); } if (mv.jam){ F.jam += mv.jam; ev.push({t:'jam', at:i, n:mv.jam}); }
      if (mv.curse){ const w = wrongs(S.stage).map(i => QS[i].card), l = shuffle(S.deck.map(x => x.c)), c = [...w.filter(x => l.includes(x)), ...l].find(x => !deckHas(F, y => y.curse && y.c === x)); if (c && addCurse(S, c)) ev.push({t:'curse', at:i, c}); }
    }
    if (hit) F.cut = F.weak = F.slow = 0; rage(S, ev);
    if (F.turn >= 7 && S.hp){ const l = live(F), n = l.length > 1 ? 1 : 2; l.forEach(i => { F.foes[i].str += n; }); if (l.length) ev.push({t:'late', n}); }
    return next();
  }
  /* 전투가 끝났으면 다음 단계로. 'win' | 'clear' | 'lose' | null */
  function settle(S){
    if (S.phase !== 'battle') return null; const F = S.fight;
    if (!live(F).length){
      const q = squad(S), big = F.kind === 'boss' ? 2 : F.kind === 'elite' ? 1 : 0, d = DIFF[S.diff]; S.stats.wins++; M.st.win++; G.bump('win'); if (big) G.bump('big');
      const o = {foe:F.foes[0].id, foes:F.foes.map(f => f.id), kind:F.kind, coin:Math.round((14 + row(S) * 2 + big * 14 + rnd() * 8) * (1 + (q.coin + (rel(S, 'safe') ? 30 : 0)) / 100)), ink:Math.round([5,14,60][big] * d.ink * (F.kind === 'ghost' ? 2 : 1)), heal:heal(S, 6 + q.bed + q.nurse + (rel(S, 'mug') ? 5 : 0)), ups:[], gear:null, note:null, relics:null, cards:[]};
      if (F.turn <= 4) cnt(S, 'fast'); if (big === 1) cnt(S, 'elite'); if (big === 2 && S.hp >= S.maxhp / 2) cnt(S, 'sound'); if (F.foes.length > 1){ cnt(S, 'many'); M.st.multi++; } if (S.party.some(h => HEROES[h].need)) M.st.newbie++; if (big === 2 && q.combo.length) M.st.combo++;
      S.coin += o.coin; pay(S, o.ink); xpOut(S, o); checkGoals(S, o);
      if (big || chance(F.kind === 'ghost' ? .5 : .3)) o.gear = give(S, big + S.diff + (big === 2 ? 1 : 0));
      if (!big && chance(.35)) o.item = gain(S, pick(Object.keys(SUPPLY).filter(k => SUPPLY[k].g < 2)));
      if (big === 2){ S.fight = null; S.phase = 'clear'; M.st['b' + S.stage] = (M.st['b' + S.stage] || 0) + 1; const ch = chOf(S.stage); M.floor[ch] = Math.max(M.floor[ch], Math.min(CHAPTERS[ch].st.length - 1, G.nth(S.stage) + 1)); M.diffs[S.stage] = Math.max(M.diffs[S.stage], Math.min(DIFF.length - 1, S.diff + 1)); if (S.diff === 1) M.st.hard = 1; if (S.diff === 2) M.st.hell = 1; o.note = G.addNote(ch); const left = Math.round(S.coin * .3); o.left = left; pay(S, left); back(S); S.offer = o; return 'clear'; }
      if (big === 1){ o.relics = relicPick(S, 2, 1); if (chance(.6)) o.note = G.addNote(chOf(S.stage)); }
      o.cards = cardPick(S, 3 + (rel(S, 'key') ? 1 : 0), big); S.fight = null; S.phase = 'reward'; S.offer = o; return 'win';
    }
    if (S.hp <= 0){ S.phase = 'lose'; S.lostTo = (F.foes[F.by] || F.foes[live(F)[0]]).id; M.lose = (M.lose || 0) + 1; S.fight = null; const o = {ups:[]}; xpOut(S, o); checkGoals(S, o); back(S); S.offer = o; return 'lose'; }
    return null;
  }
  const pay = (S, n) => { M.ink += n; S.stats.ink += n; };
  const back = S => { for (const i of S.items) M.supply[i] = (M.supply[i] || 0) + 1; S.items = []; };   // 남은 소모품은 다음 판으로
  function xpOut(S, o){ const x = Math.round(S.stats.xp - (S.stats.paid || 0)); S.stats.paid = S.stats.xp; o.xp = x; for (const h of S.party){ const n = G.addXp(h, x); if (n) o.ups.push(h); } }
  function give(S, luck){ const it = G.addGear(luck); S.stats.gear.push(it.u); return it.u; }
  function gain(S, id){ if (S.items.length >= squad(S).slots){ M.supply[id] = (M.supply[id] || 0) + 1; return id; } S.items.push(id); return id; }
  const byG = (S, w, l) => { const s = l.map(x => w[x.g]); let r = rnd() * s.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) if ((r -= s[i]) < 0) return l[i]; return l[0]; };
  function relicPick(S, n, luck = 0){ let l = Object.keys(RELICS).filter(r => !S.relics.includes(r)).map(id => ({id, g:RELICS[id].g})), o = []; const w = luck ? [22,34,26,13,5] : [40,34,18,7,1]; while (o.length < n && l.length){ const x = byG(S, w, l); o.push(x.id); l = l.filter(y => y !== x); } return o; }
  function takeRelic(S, r){ S.relics.push(r); if (!M.relics.includes(r)) M.relics.push(r); }
  function cardPick(S, n, luck = 0){
    let l = Object.keys(CARDS).filter(c => CARDS[c].st <= S.stage && inCh(c, S.stage) && S.deck.filter(x => x.c === c).length < (byCard[c].length > 4 ? 2 : 1)).map(c => ({c, g:CARDS[c].g})), o = []; const w = luck ? [20,32,28,15,8] : [40,32,18,8,3];
    const mine = l.filter(x => CARDS[x.c].st === S.stage && !S.deck.some(y => y.c === x.c));
    while (o.length < n && l.length){ const src = o.length < 2 && mine.some(x => !o.includes(x.c)) ? mine.filter(x => !o.includes(x.c)) : l, x = byG(S, w, src); o.push(x.c); l = l.filter(y => y.c !== x.c); } return o;
  }
  const addCard = (S, c) => S.deck.push({c, up:0});

  /* 보상·상점·휴식·사건 */
  function reward(S, a, v){ const o = S.offer; if (a === 'card' && o.cards.includes(v)){ addCard(S, v); o.cards = []; } if (a === 'skip' && o.cards.length){ S.coin += 15; o.cards = []; } if (a === 'relic' && o.relics?.includes(v)){ takeRelic(S, v); o.relics = null; } }
  function stock(S){
    const cp = [32,46,66,92,130], rp = [60,84,115,150,200], off = pick([0,1,2]);
    S.offer = {l:[...cardPick(S, 3, 1).map(c => ({k:'card', v:c, p:cp[CARDS[c].g]})), ...relicPick(S, 2, 1).map(r => ({k:'relic', v:r, p:rp[RELICS[r].g]})), ...shuffle(Object.keys(SUPPLY)).slice(0, 2).map(i => ({k:'item', v:i, p:SUPPLY[i].price}))], cut:45, heal:28};
    const s = S.offer.l[off]; s.p = Math.round(s.p * .6); s.sale = 1;
  }
  function buy(S, i){ const x = S.offer.l[i]; if (!x || x.sold || S.coin < x.p) return false; if (x.k === 'item' && S.items.length >= squad(S).slots) return false; S.coin -= x.p; x.sold = 1; x.k === 'card' ? addCard(S, x.v) : x.k === 'relic' ? takeRelic(S, x.v) : S.items.push(x.v); return true; }
  function service(S, a, i){ const o = S.offer; if (a === 'heal' && !o.healed && S.coin >= o.heal){ S.coin -= o.heal; o.healed = 1; return heal(S, 18); } if (a === 'cut' && !o.cutDone && S.coin >= o.cut && S.deck.length > 5){ S.coin -= o.cut; o.cutDone = 1; S.deck.splice(i, 1); return 1; } return 0; }
  function rest(S, a, i){ if (S.offer.done) return 0; let r = 1; if (a === 'heal') r = heal(S, Math.round(S.maxhp * .4)); if (a === 'up'){ if (!S.deck[i] || S.deck[i].up) return 0; S.deck[i].up = 1; } if (a === 'cut'){ if (S.deck.length <= 5) return 0; S.deck.splice(i, 1); } S.offer.done = 1; return r; }
  function eventDo(S, a, i){
    const hurt = n => { const d = Math.min(n, S.hp - 1); S.hp -= d; return `체력 ${d} 감소`; }, gear = l => { const u = give(S, l), it = G.find(u); return `${GRADE[it.g]} 장비 획득: ${G.gearName(it)}`; };
    const relic = () => { const r = relicPick(S, 1, 1)[0]; if (!r){ S.coin += 40; return '잔돈 40 획득'; } takeRelic(S, r); return `유물 획득: ${RELICS[r].name}`; }, cur = () => { const c = pick(S.deck).c; S.deck.push({c, curse:1}); return `저주 카드 추가: ${CARDS[c].name}`; };
    const note = () => { const n = G.addNote(chOf(S.stage)); S.event.note = n; return n < 0 ? '새 쪽지가 없어 잉크 15 획득' : '쪽지 1장 획득'; };
    const m = {none:() => '아무 일도 일어나지 않았다', heal4:() => `체력 ${heal(S, 4)} 회복`, heal6:() => `체력 ${heal(S, 6)} 회복`, heal12:() => `체력 ${heal(S, 12)} 회복`, coin35:() => { S.coin += 35; return '잔돈 35 획득'; }, coin60:() => { S.coin += 60; return '잔돈 60 획득'; }, halfcoin:() => { const n = Math.ceil(S.coin / 2); S.coin -= n; return `잔돈 ${n} 잃음`; },
      hurt8:() => hurt(8), gear:() => gear(2), relic, curse:cur, note, copy:() => { const c = pick(S.deck.filter(x => !x.curse)); S.deck.push({...c}); return `${CARDS[c.c].name} 복제, ${hurt(5)}`; }, remove:() => { const c = S.deck.splice(i, 1)[0]; return `${CARDS[c.c].name} 제거`; },
      supply:() => { const k = pick(Object.keys(SUPPLY)); gain(S, k); return `소모품 획득: ${SUPPLY[k].name}`; }, jump:() => `${hurt(7)}, ${gear(1)}`, up:() => { const l = S.deck.filter(x => !x.up && !x.curse); if (!l.length) return '강화할 카드가 없었다'; const c = pick(l); c.up = 1; return `${CARDS[c.c].name} 강화`; },
      deal:() => { S.maxhp -= 5; S.lostMax = (S.lostMax || 0) + 5; S.hp = Math.min(S.hp, S.maxhp); return `최대 체력 5 감소, ${relic()}`; }, buyrelic:() => { S.coin -= 40; return `잔돈 40 지불, ${relic()}`; }, mirror:() => `${note()}, ${cur()}`};
    S.event.stage = 'done'; S.event.out = m[a](); return S.event.out;
  }
  // 사건 문제: 이 구역에서 약한 문항
  function eventQ(S){ const w = Object.keys(CARDS).filter(c => CARDS[c].st === S.stage && byCard[c]); return nextQ(S, {c:pick(w)}); }
  function eventAnswer(S, id, res){
    const was = prog[id], old = again(id), day = dayKey(), p = prog[id] = {right:0, wrong:0, ...was}; p[res.ok ? 'right' : 'wrong']++; p.last = res.ok ? 'right' : 'wrong'; p.day = day; S.recent.push(id); S.stats.n++; if (res.ok) S.stats.right++; else if (!S.stats.wrong.includes(id)) S.stats.wrong.push(id);
    G.onAnswer(id, res, {again:old, fresh:!was?.right}); if (res.ok) S.stats.xp += 10; const o = EVENTS[S.event.id].opts[S.event.opt]; return eventDo(S, res.ok ? o.ok : o.no);
  }
  /* 저장된 판 이어 하기. 없어진 문항·카드는 갈아 끼우고, 쓸 수 없는 판이면 null */
  function fixRun(S){
    const n = (o, l) => l.split(' ').every(k => Number.isFinite(o?.[k])), all = (l, ok) => Array.isArray(l) && l.every(x => ok(x)), good = c => isObj(c) && own(CARDS, c.c) && byCard[c.c], F = S?.fight, o = S?.offer;
    if (S?.v !== 3 || !Number.isInteger(S.stage) || !G.made(S.stage) || !Number.isInteger(S.diff) || !DIFF[S.diff] || !n(S, 'hp maxhp coin scale streak') || !n(S.stats, 'n right crit typed cleared best wins ink xp') || S.party?.length !== 3 || !all(S.party, h => own(HEROES, h))) return null;
    if (![S.deck, S.recent, S.log, S.relics, S.items, S.goals, S.stats.wrong, S.stats.gear].every(Array.isArray) || !all(S.map, r => all(r, x => own(NODE, x?.t) && Array.isArray(x.to))) || !S.map.length || !S.map.every((r, i) => r.every(x => x.to.every(k => S.map[i + 1]?.[k]))) || (S.pos ? !S.map[S.pos[0]]?.[S.pos[1]] : S.phase !== 'map')) return null;
    const relics = l => l == null || all(l, r => own(RELICS, r)), won = o => all(o.ups, h => own(HEROES, h)) && (!o.goals || all(o.goals, g => own(RUNGOALS, g))) && (!o.nw || all(o.nw.heroes, h => own(HEROES, h)) && all(o.nw.traits, t => own(TRAITS, t)));
    const place = {map:() => 1, clear:() => !o || won(o), lose:() => !o || won(o), rest:() => o, event:() => own(EVENTS, S.event?.id) && (S.event.stage === 'ask' || typeof S.event.out === 'string'), chest:() => o && relics(o.relics), reward:() => o && relics(o.relics) && all(o.cards, c => own(CARDS, c)) && won(o) && all([].concat(o.foes || o.foe), f => own(FOES, f)) && (!o.item || own(SUPPLY, o.item)),
      shop:() => o && all(o.l, x => own({card:CARDS, relic:RELICS, item:SUPPLY}[x?.k] || {}, x?.v) && n(x, 'p')), battle:() => F && own(NODE, F.kind) && n(F, 'energy block turn') && F.energy >= 0 && F.energy < 100 && n(F.ch, S.party.join(' ')) && [F.tn, F.used, F.once].every(isObj) && F.foes?.length && Number.isInteger(F.at) && F.foes[F.at] && all(F.foes, f => own(FOES, f?.id) && Number.isInteger(f.move) && n(f, 'ehp emax eblock burn str pow mark')) && [F.draw, F.discard, F.hand].every(Array.isArray)};
    if (!own(place, S.phase) || !place[S.phase]()) return null;
    S.relics = S.relics.filter(r => own(RELICS, r)); S.items = S.items.filter(i => own(SUPPLY, i)); S.goals = S.goals.filter(g => own(RUNGOALS, g?.id)); S.stats.wrong = S.stats.wrong.filter(id => own(QS, id)); S.deck = S.deck.filter(good); if (S.deck.length < 5) S.deck.push(...startDeck(S.stage).slice(0, 5));
    if (F){ for (const k of ['draw','discard','hand']) F[k] = F[k].filter(good); for (const c of F.hand) if (!QS[c.q]) c.q = nextQ(S, c); if (!F.hand.length && !F.draw.length && !F.discard.length) F.draw = shuffle(S.deck.map(c => ({...c}))); }
    const a = S.open, aq = a && (a.at === 'event' ? a.q : F?.hand[a.i]?.q); if (a && !(own(QS, aq) && (a.stage !== 'spot' || QS[aq].seg) && (a.at === 'event' ? EVENTS[S.event?.id]?.opts[S.event.opt] : S.party.includes(a.h)) && all(a.order, k => '123'.includes(k)) && typeof a.expr === 'string' && (a.cut == null || Array.isArray(a.cut)) && all(a.tape, Number.isFinite))) S.open = null;   // 풀던 문제를 이을 수 없으면 창만 닫음
    return S;
  }
  return {newRun, fixRun, aim, alive, rate, weak, reach, enter, leave, startFight, play, judge, ruled, rulings, verdict, skill, ready, useItem, takeHint, endTurn, intent, canPlay, cost, settle, shuffle, best, power, tired, matches, again, critMul, halfMul, squad, wrongs, reward, buy, service, rest, eventDo, eventQ, eventAnswer, takeRelic, drawCards, row, goalView, goalInk, growth};
}
if (typeof module !== 'undefined') module.exports = {makeEngine, HAND, ENERGY, ROWS};
