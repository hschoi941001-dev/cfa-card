// 판과 판 사이에 남는 것: 성장, 특성, 장비, 별, 목표, 업적, 의뢰, 기록 옮기기. 화면은 건드리지 않음.
if (typeof require !== "undefined" && typeof window === "undefined") Object.assign(globalThis, require("./data.js"));
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const daysTo = (a, b = dayKey()) => Math.round((new Date(a + 'T00:00') - new Date(b + 'T00:00')) / 864e5);   // b에서 a까지 남은 날
const xpNeed = lv => 60 + lv * 45;                                   // lv에서 다음 레벨까지
const subjOf = q => CARDS[q.card] ? chOf(CARDS[q.card].st) : -1;     // 문항의 과목 번호
const GOALS = {}, goalsOf = ch => ch < 0 ? FIRST : GOALS[ch] ??= topicGoals(ch);   // 단계 목표. -1은 과목과 상관없는 첫걸음 목표
// 시험일 기본값과 시험일 창의 단추. 다음 응시 기간으로 넘어갈 때 여기만 고침
const EXAM = {day:'2027-05-11', name:"'27년 5월 응시 기간", note:'5월 11일(화)~17일(월). 접수 마감은 미국 동부 시각 2월 10일'};
const zeros = (n, l) => Array.from({length:n}, (_, i) => Number.isFinite(l?.[i]) ? l[i] : 0);   // 과목이나 층이 늘어나도 있던 값은 그대로 두고 새 칸만 0

function newMeta(){
  const heroes = {}; for (const h in HEROES) heroes[h] = {lv:1, xp:0, g:0, sk:[null,null,null], tr:[null,null], w:null, a:null, spec:[]};
  return {v:1, ink:40, heroes, inv:[], uid:1, supply:{coffee:1}, stars:{}, notes:[], ach:[], office:{}, floor:zeros(CHAPTERS.length), diffs:zeros(STAGES.length), days:0, lastDay:'', daily:null,
    seenStory:[], foes:{}, relics:[], got:[], first:0, goals:zeros(CHAPTERS.length), exam:EXAM.day, trig:[], camp:[], saga:{}, lose:0, st:{right:0, n:0, crit:0, typed:0, redo:0, lift:0, best:0, win:0, runs:0, heavy:0, defs:0, wall:0, skill:0, goal:0, newbie:0, combo:0, multi:0}, party:['pen','shield','abacus']};
}
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v), own = (t, k) => Object.prototype.hasOwnProperty.call(t, k);
// 저장본을 읽을 때 빠진 칸을 채움. 버전이 올라가도 기록을 버리지 않음. 종류가 다른 값은 처음 값으로 되돌리고, 표에 없는 번호는 뺌
function fixMeta(m){
  const d = newMeta(); if (!isObj(m)) return d;
  const kind = v => Array.isArray(v) ? 'list' : v === null ? 'none' : typeof v, n = v => Number.isFinite(v), some = (o, ok) => Object.fromEntries(Object.entries(isObj(o) ? o : {}).filter(([k, v]) => ok(v, k)));
  const num = (v, lo, hi) => n(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : lo, o = {...d, ...m}; for (const k in d) if (d[k] !== null && kind(m[k]) !== kind(d[k])) o[k] = d[k];
  o.st = {...d.st, ...some(m.st, n)}; o.foes = some(o.foes, n); o.saga = some(o.saga, n); o.supply = some(o.supply, (v, k) => own(SUPPLY, k) && n(v)); o.office = some(o.office, (v, k) => own(OFFICE, k) && Number.isInteger(v) && v >= 0 && v <= OFFICE[k].cost.length);
  o.stars = some(o.stars, v => isObj(v) && [0,1,2,3].includes(v.s) && Array.isArray(v.got)); o.relics = o.relics.filter(r => own(RELICS, r)); o.notes = o.notes.filter(i => Number.isInteger(i) && NOTES[i]); o.camp = o.camp.filter(n);
  for (const k of ['got','ach','seenStory','trig','met']) if (k in o) o[k] = Array.isArray(o[k]) ? o[k].filter(x => typeof x === 'string') : [];
  if (!isObj(o.daily) || !Array.isArray(o.daily.q) || !o.daily.q.every(x => isObj(x) && DAILY[x.i])) o.daily = null; if (!/^(\d{4}-\d\d-\d\d)?$/.test(o.exam)) o.exam = d.exam;
  o.inv = o.inv.filter(x => isObj(x) && n(x.u) && /^[wa]-/.test(x.k) && own(x.k[0] === 'w' ? HEROES : ACCS, x.k.slice(2)) && Number.isInteger(x.g) && GRADE[x.g] && (x.x == null || own(AFFIX, x.x)));
  const worn = u => o.inv.some(x => x.u === u) ? u : null; o.heroes = {};
  for (const h in d.heroes){
    const H = o.heroes[h] = {...d.heroes[h], ...(isObj(m.heroes?.[h]) && m.heroes[h])}; H.lv = num(H.lv, 1, MAXLV); H.g = num(H.g, 0, 4); if (!n(H.xp)) H.xp = 0; if (!Array.isArray(H.spec)) H.spec = [];
    H.w = worn(H.w); H.a = worn(H.a); H.sk = HEROES[h].skills.map((l, i) => l.some(s => s.id === H.sk?.[i]) ? H.sk[i] : null); H.tr = TRAIT_LV.map((_, i) => own(TRAITS, H.tr?.[i]) ? H.tr[i] : null);
  }
  o.floor = zeros(CHAPTERS.length, m.floor).map((v, i) => num(v, 0, CHAPTERS[i].st.length)); o.goals = zeros(CHAPTERS.length, m.goals).map((v, i) => num(v, 0, goalsOf(i).length)); if (!own(m, 'first')){ o.first = Array.isArray(m.goals) ? m.goals[0] : 0; o.goals[0] = 0; } o.first = num(o.first, 0, FIRST.length);   // 1층만 있던 때의 목표 번호는 첫걸음 목표로 옮김
  o.diffs = zeros(STAGES.length, m.diffs).map(v => num(v, 0, DIFF.length - 1));
  o.party = [...new Set(o.party.filter(h => own(HEROES, h) && (!HEROES[h].need || o.got.includes('h-' + h))))]; if (o.party.length !== 3) o.party = d.party;
  return o;
}
function makeMeta(M, QS, prog, rnd = Math.random){
  const byCard = {}; Object.values(QS).forEach(q => (byCard[q.card] = byCard[q.card] || []).push(q.id));
  // 과목 번호 ch를 주면 그 과목만, 안 주면 전체
  const all = Object.keys(QS), ids = CHAPTERS.map((_, k) => all.filter(i => subjOf(QS[i]) === k)), of = ch => ch == null ? all : ids[ch], seen = ch => of(ch).filter(i => prog[i]?.right).length, ok = ch => of(ch).filter(i => prog[i]?.last === 'right').length;
  const HL = Object.values(M.heroes), paper = q => !!(q.tab || q.passage), len = {}, size = q => len[q.id] ??= (q.q + Object.values(q.o).join('') + (q.passage || []).join('')).length, cut = {}, long = q => { const st = CARDS[q.card].st; return size(q) >= (cut[st] ??= Math.min(LONG, Object.values(QS).filter(x => CARDS[x.card]?.st === st).map(size).sort((a, b) => a - b).at(-Math.ceil(COUNT[st] * .38)) ?? LONG)); };   // 글이 긴 문제: 그 층에서 긴 쪽 38%
  // 층은 그 층 카드에 문항이 있고(made) 앞 층 우두머리를 처리했을 때 열림. floor는 과목 안에서 몇 번째 층까지 올라갔는지
  const made = st => !!STAGES[st] && !STAGES[st].soon && Object.keys(CARDS).some(c => CARDS[c].st === st && byCard[c]), nth = st => CHAPTERS[chOf(st)].st.indexOf(st);
  const ready = ch => !!ids[ch]?.length, isOpen = st => made(st) && nth(st) <= M.floor[chOf(st)], topOf = ch => CHAPTERS[ch].st.filter(isOpen).at(-1) ?? CHAPTERS[ch].st[0];
  const view = () => ({st:M.st, seen, ok, hard:ch => Math.max(...CHAPTERS[ch].st.map(s => M.diffs[s])) > 1 ? 1 : 0, kills:f => Object.keys(M.foes).reduce((a, k) => a + (FOES[k] && (!f || f(FOES[k])) ? M.foes[k] : 0), 0), notes:M.notes, days:M.days, foes:M.foes, chief:() => STAGES.reduce((a, s) => a + (M.st['b' + s.id] || 0), 0), floors:() => STAGES.filter(s => M.st['b' + s.id]).length, passed:() => CHAPTERS.filter(c => ids[c.id].length && ok(c.id) >= Math.ceil(ids[c.id].length * PASS)).length, judged:() => QS.std.filter(i => prog[i]?.right).length, figs:() => all.filter(i => paper(QS[i]) && prog[i]?.right).length, starSum:() => Object.values(M.stars).reduce((a, s) => a + s.s, 0),
    topLv:() => Math.max(...HL.map(h => h.lv)), topG:() => Math.max(...HL.map(h => h.g)), worn:() => HL.reduce((a, h) => a + h.tr.filter(Boolean).length, 0)});
  const find = u => M.inv.find(x => x.u === u);

  /* 장비 */
  const isW = k => k.startsWith('w-');
  const gearName = it => isW(it.k) ? HEROES[it.k.slice(2)].wp[it.g] : ACCS[it.k.slice(2)].name;
  function gearText(it){
    const a = [isW(it.k) ? `${HEROES[it.k.slice(2)].name} 위력 ${Math.round(WPOW[it.g] * 100)}% 증가` : ACCS[it.k.slice(2)].text(ACCS[it.k.slice(2)].v[it.g])];
    if (it.x) a.push(AFFIX[it.x].text);
    if (isW(it.k) && it.g === 4) a.push(HEROES[it.k.slice(2)].legend);
    return a;
  }
  function rollGrade(luck){                                          // luck 0 일반 전투 … 5 이상 우두머리 상위 난이도
    const w = [[58,30,10,2,0],[42,36,16,5,1],[26,38,25,9,2],[10,38,33,15,4],[0,34,38,21,7],[0,20,40,29,11]][Math.min(5, luck)];
    let r = rnd() * 100; for (let i = 0; i < 5; i++){ if ((r -= w[i]) < 0) return i; } return 1;
  }
  function addGear(luck, o = {}){
    const g = o.g ?? rollGrade(luck), wh = [...M.party, ...Object.keys(HEROES).filter(open)], ac = Object.keys(ACCS);
    const k = o.k || (rnd() < .5 ? 'w-' + wh[Math.floor(rnd() * wh.length)] : 'a-' + ac[Math.floor(rnd() * ac.length)]);
    const pool = Object.keys(AFFIX).filter(x => AFFIX[x].g <= g), it = {u:M.uid++, k, g, x:g >= 2 ? pool[Math.floor(rnd() * pool.length)] : null, n:1};
    M.inv.push(it); if (g >= 3) M.st.epic = 1; if (g === 4) M.st.legend = 1;
    return it;
  }
  const wornBy = u => Object.keys(M.heroes).find(h => M.heroes[h].w === u || M.heroes[h].a === u);
  function equip(h, u){
    const it = find(u); if (!it) return false; const slot = isW(it.k) ? 'w' : 'a';
    if (slot === 'w' && it.k.slice(2) !== h) return false;
    const was = wornBy(u); if (was) M.heroes[was][slot] = null;
    M.heroes[h][slot] = u; it.n = 0; return true;
  }
  const unequip = (h, slot) => { M.heroes[h][slot] = null; };
  const SELL = [6,14,34,90,220];
  function sell(u){ const it = find(u); if (!it || wornBy(u)) return 0; M.inv = M.inv.filter(x => x !== it); M.ink += SELL[it.g]; return SELL[it.g]; }
  // 같은 종류·같은 등급 3개를 다음 등급 1개로
  const mates = it => M.inv.filter(x => x !== it && x.k === it.k && x.g === it.g && !wornBy(x.u));
  function fuse(u){
    const it = find(u); if (!it || it.g > 3) return null; const m = mates(it); if (m.length < 2) return null;
    const h = wornBy(u); M.inv = M.inv.filter(x => x !== it && x !== m[0] && x !== m[1]);
    const n = addGear(0, {k:it.k, g:it.g + 1}); if (h) equip(h, n.u); return n;
  }

  /* 합류와 선택 특성. 조건을 채우면 M.got에 남고 다시 잠기지 않음 */
  const open = h => !HEROES[h].need || M.got.includes('h-' + h), openTrait = t => !TRAITS[t].need || M.got.includes('t-' + t);
  const needNow = n => Math.min(n[1], n[2](view()) || 0);
  function unlock(){                                                   // 새로 채운 것만 돌려줌
    const v = view(), o = {heroes:[], traits:[]}, add = (k, id, n, l) => { if (n && !M.got.includes(k + id) && (n[2](v) || 0) >= n[1]){ M.got.push(k + id); l.push(id); } };
    for (const h in HEROES) add('h-', h, HEROES[h].need, o.heroes); for (const t in TRAITS) add('t-', t, TRAITS[t].need, o.traits); return o;
  }
  const traitSlots = h => TRAIT_LV.filter(l => M.heroes[h].lv >= l).length;
  function setTrait(h, i, t){ if (i >= traitSlots(h) || (t && !openTrait(t))) return false; const l = M.heroes[h].tr, j = l.indexOf(t); if (t && j >= 0 && j !== i) l[j] = null; l[i] = t || null; return true; }
  const freeTrait = h => { const l = M.heroes[h].tr, i = l.findIndex((t, k) => !t && k < traitSlots(h)); return i >= 0 && Object.keys(TRAITS).some(t => openTrait(t) && !l.includes(t)) ? i : -1; };
  const combos = party => Object.keys(COMBOS).filter(c => COMBOS[c].of.every(h => party.includes(h)));

  /* 인물 능력 합계 */
  function kit(h){
    const H = M.heroes[h], o = {pow:0, crit:0, hp:0, guard:0, flat:0, curse:0, charge:0, coin:0, xp:0, draw:0, leech:0, fresh:0, legend:0, gear:0};
    for (const u of [H.w, H.a]){
      const it = u && find(u); if (!it) continue; o.gear += GEAR_SCALE[it.g] / 2;
      if (isW(it.k)){ o.pow += WPOW[it.g]; if (it.g === 4) o.legend = 1; } else { const a = ACCS[it.k.slice(2)]; o[a.k] += a.v[it.g]; }
      if (it.x === 'pow') o.pow += .05; if (it.x === 'crit') o.crit += .1; if (it.x === 'hp') o.hp += 4; if (it.x === 'guard') o.guard += 3;
      if (it.x === 'leech') o.leech = 1; if (it.x === 'draw') o.draw = 1; if (it.x === 'fresh') o.fresh = 1;
    }
    o.pow += (H.lv - 1) * .02 + H.g * .06; o.hp += H.lv - 1; o.g = H.g; o.lv = H.lv; o.sk = H.sk.filter(Boolean);
    o.need = HEROES[h].gauge - (H.g >= 2 ? 1 : 0) - (H.g >= 4 ? 1 : 0);
    o.tr = H.tr.filter((t, i) => TRAITS[t] && i < traitSlots(h)); const T = t => o.tr.includes(t);
    if (T('tidy')) o.guard += 5; if (T('tough')) o.hp += 4;  if (T('ready')) o.charge += 3; if (T('sharp')) o.crit += .7; if (T('thrift')) o.coin += 30; if (T('memo')) o.xp += 20;
    if (h === 'courier' && o.legend) o.draw += 2; if (h === 'winder' && o.legend) o.dawn = 1;
    return o;
  }
  // 판에 들고 들어갈 능력치. 전투마다 새로 읽어서 도중에 오른 레벨도 바로 반영
  function squad(party){
    const kits = {}; let hp = 50 + (M.office.plant || 0) * 3, guard = 0, coin = 0, xp = (M.office.lamp || 0) * 8, draw = 0, curse = 0;
    for (const h of party){ const k = kits[h] = kit(h); hp += k.hp; guard += k.guard; coin += k.coin; xp += k.xp; draw += k.draw; curse += k.curse; }
    const stars = {}; for (const c in M.stars) stars[c] = M.stars[c].s;
    const n = t => party.filter(h => kits[h].tr.includes(t)).length;
    return {kits, hp, guard, coin, xp, draw, curse, stars, combo:combos(party), dawn:n('early') + (kits.winder?.dawn || 0), nurse:n('nurse') * 14, calm:n('calm'), last:n('last') * 3, bed:(M.office.bed || 0) * 2, slots:3 + (M.office.cabinet || 0), shelf:(M.office.shelf || 0) * 20, machine:M.office.machine || 0};
  }
  /* 문제 하나를 맞히거나 틀린 뒤. info: {h, spec, again, fresh, sameDay, xp} */
  function onAnswer(id, res, info){
    const out = {star:0}, t = M.st, day = dayKey(); t.n++;
    if (!res.ok) return out;
    t.right++; bump('right');
    if (res.crit){ t.crit++; bump('crit'); }
    if (res.typed){ t.typed++; bump('typed'); }
    if (info.again){ t.redo++; bump('redo'); }
    if (info.fresh) bump('fresh');
    t.best = Math.max(t.best, info.streak || 0);
    const H = info.h && M.heroes[info.h]; if (H && info.spec && !H.spec.includes(id)) H.spec.push(id);
    if (QS[id].std) return out;                                      // 판정 문항은 단원의 별에 넣지 않음. 기록의 비교표에서 따로 셈
    // 별: 한 단원에서 서로 다른 문항 3개를 맞히면 1개. 다음 별은 다른 날에만
    const c = QS[id].card, s = M.stars[c] = M.stars[c] || {s:0, day:'', got:[]};
    if (s.s < 3 && s.day !== day){
      if (s.on !== day){ s.on = day; s.got = []; }
      if (!s.got.includes(id)) s.got.push(id);
      if (s.got.length >= Math.min(3, byCard[c].length)){ s.s++; s.day = day; s.got = []; out.star = s.s; }
    }
    return out;
  }
  const starLeft = c => { const s = M.stars[c]; if (!s) return 3; if (s.s >= 3) return 0; if (s.day === dayKey()) return -1; return 3 - (s.on === dayKey() ? s.got.length : 0); };
  function addXp(h, n){
    const H = M.heroes[h]; let up = 0; if (H.lv >= MAXLV) return 0; H.xp += Math.round(n);
    while (H.lv < MAXLV && H.xp >= xpNeed(H.lv)){ H.xp -= xpNeed(H.lv); H.lv++; up++; } if (H.lv >= MAXLV) H.xp = 0; return up;
  }
  const openSkill = h => { const H = M.heroes[h], i = SKILL_LV.findIndex((l, k) => H.lv >= l && !H.sk[k]); return i; };
  const pickSkill = (h, i, id) => { if (HEROES[h].skills[i].some(s => s.id === id) && M.heroes[h].lv >= SKILL_LV[i]) M.heroes[h].sk[i] = id; };
  function promoteInfo(h){ const H = M.heroes[h]; if (H.g >= 4) return null; const lv = HGRADE_LV[H.g], sp = HEROES[h].sp[H.g], ink = [40,100,220,480][H.g]; return {lv, sp, ink, ok:H.lv >= lv && H.spec.length >= sp && M.ink >= ink}; }
  function promote(h){ const p = promoteInfo(h); if (!p || !p.ok) return false; M.ink -= p.ink; M.heroes[h].g++; return true; }

  /* 오늘의 의뢰와 출근 */
  function today(){
    const d = dayKey(); if (M.lastDay !== d){ M.lastDay = d; M.days++; }
    if (!M.daily || M.daily.d !== d){ const idx = DAILY.map((_, i) => i).sort((a, b) => hash(d + a) - hash(d + b)).slice(0, 3); M.daily = {d, q:idx.map(i => ({i, n:0, got:0})), all:0}; }
    return M.daily;
  }
  function bump(k, n = 1){ today().q.forEach(x => { if (DAILY[x.i][2] === k) x.n = Math.min(DAILY[x.i][1], x.n + n); }); }
  const boardK = () => 1 + (M.office.board || 0) * .25;
  function claimDaily(i){ const x = today().q[i]; if (x.got || x.n < DAILY[x.i][1]) return null; x.got = 1; const ink = Math.round(30 * boardK()); M.ink += ink; return {ink}; }
  function claimAll(){ const d = today(); if (d.all || d.q.some(x => !x.got)) return null; d.all = 1; return addGear(2, {g:Math.max(1, rollGrade(2))}); }
  /* 단계 목표: 과목마다(ch -1은 첫걸음) 지금 것 하나만 보여 주고, 받으면 다음으로 */
  const goalAt = (i, ch = -1) => { const l = goalsOf(ch), g = l[i]; if (!g) return null; const now = Math.min(g[2], g[3](view()) || 0); return {i, ch, of:l.length, name:g[0], text:g[1], goal:g[2], now, reward:g[4], done:now >= g[2]}; };
  const goalOf = (ch = -1) => goalAt(ch < 0 ? M.first : M.goals[ch], ch);
  function claimGoal(ch = -1){ const g = goalOf(ch); if (!g || !g.done) return null; ch < 0 ? M.first++ : M.goals[ch]++; const r = g.reward; if (r.ink) M.ink += r.ink; return {ink:r.ink || 0, gear:r.gear ? addGear(0, {g:r.gear}) : null}; }
  // 과목별 합격선까지: 마지막으로 풀었을 때 맞힌 문항 수 기준
  function passInfo(ch = 0){ const total = ids[ch].length, right = ok(ch), line = Math.ceil(total * PASS), left = Math.max(0, line - right), days = M.exam ? daysTo(M.exam) : null; return {ch, right, line, total, pct:total ? Math.floor(right / total * 100) : 0, ready:total > 0, left, days, per:days > 0 ? Math.ceil(left / days) : null}; }
  /* 업적 */
  const achState = () => { const v = view(); return Object.entries(ACHV).map(([id, a]) => ({id, name:a[0], text:a[1], goal:a[2], now:Math.min(a[2], a[3](v)), ink:a[4], got:M.ach.includes(id)})); };
  function claimAch(id){ const a = achState().find(x => x.id === id); if (!a || a.got || a.now < a.goal) return 0; M.ach.push(id); M.ink += a.ink; return a.ink; }
  const readyCount = () => achState().filter(a => !a.got && a.now >= a.goal).length + today().q.filter(x => !x.got && x.n >= DAILY[x.i][1]).length + (!today().all && today().q.every(x => x.got) ? 1 : 0) + [-1, ...CHAPTERS.map(c => c.id)].filter(c => goalOf(c)?.done).length;
  function buyOffice(k){ const l = M.office[k] || 0, c = OFFICE[k].cost[l]; if (c === undefined || M.ink < c) return false; M.ink -= c; M.office[k] = l + 1; return true; }
  // 쪽지는 과목마다 12장씩. 그 과목 것을 앞에서부터
  function addNote(ch = 0){ const i = NOTES.findIndex((_, k) => Math.floor(k / 12) === ch && !M.notes.includes(k)); if (i < 0){ M.ink += 15; return -1; } M.notes.push(i); return i; }
  return {M, byCard, view, seen, open, openTrait, needNow, unlock, traitSlots, setTrait, freeTrait, combos, paper, long, ready, made, isOpen, nth, topOf, ids, goalAt, goalOf, claimGoal, passInfo, find, isW, gearName, gearText, rollGrade, addGear, wornBy, equip, unequip, sell, SELL, mates, fuse, kit, squad, onAnswer, starLeft, addXp, openSkill, pickSkill, promoteInfo, promote, today, bump, claimDaily, claimAll, achState, claimAch, readyCount, buyOffice, addNote};
}

/* 기록 옮기기: 압축한 글자 코드.
   코드는 남에게서 받을 수도 있고 화면은 innerHTML로 그리므로, 저장본에 나올 수 없는 것이 하나라도 있으면 통째로 받지 않음.
   글이 올 수 있는 칸은 TEXT에 적힌 것만이고 나머지는 숫자. 글자도 이름, 날짜, 안내 글에 쓰는 것만. 글이 들어가는 칸을 새로 만들면 TEXT에 더할 것 */
const PLAIN = /^(?:[\w가-힣 .,:%+−×÷^-]|& )*$/, TEXT = new Set('ach at c cards cut d day exam expr fix foe foes from goals got h heroes id item items k kind last lastDay lastEnc log lostTo met on order out party phase prev q recent relics seen seenStory sk spec stage t tr traits trig ups v wrong x'.split(' '));
const plain = (v, key = '', deep = 0) => v === null || typeof v === 'boolean' || (typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' ? TEXT.has(key) && v.length <= 200 && PLAIN.test(v) : deep < 12 && Object.entries(v).every(([k, x]) => k !== '__proto__' && PLAIN.test(k) && plain(x, Array.isArray(v) ? key : k, deep + 1)));
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const pipe = async (u, t) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(t)).arrayBuffer());
async function packCode(o){ const raw = new TextEncoder().encode(JSON.stringify(o)); if (typeof CompressionStream === 'undefined') return 'CF0' + b64(raw); return 'CF1' + b64(await pipe(raw, new CompressionStream('deflate-raw'))); }
async function unpackCode(s){
  s = s.replace(/\s+/g, ''); if (s.length > 2e5) throw new Error('code'); const k = s.slice(0, 3), u = unb64(s.slice(3)); if (k !== 'CF0' && k !== 'CF1') throw new Error('code');
  const o = JSON.parse(new TextDecoder().decode(k === 'CF1' ? await pipe(u, new DecompressionStream('deflate-raw')) : u)); if (!isObj(o?.meta) || !isObj(o.prog) || !plain(o)) throw new Error('code'); return o;
}
if (typeof module !== 'undefined') module.exports = {isObj, own, plain, newMeta, fixMeta, makeMeta, xpNeed, dayKey, daysTo, subjOf, goalsOf, packCode, unpackCode};
