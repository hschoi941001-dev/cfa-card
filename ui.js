// 화면 공통, 전투, 문제 풀이. 판 밖의 화면은 hub.js
const $ = id => document.getElementById(id);
// 줄이 바뀌면 안 되는 자리를 묶음: "70%를"의 조사, "write-down"과 "풋-콜"의 붙임표 뒤, "US GAAP", "비경상·비빈번"의 가운뎃점 앞. 영어 낱말과 풀이말이 길게 붙은 덩어리("Crowdsourcing(크라우드소싱)에서는")만 괄호 앞에서 나눌 수 있게 함
const glue = s => String(s).replace(/([%)])(?=[가-힣])/g, '$1\u2060').replace(/([A-Za-z\d가-힣])-(?=[A-Za-z\d가-힣])/g, '$1-\u2060').replace(/US GAAP/g, 'US\u00a0GAAP').replace(/([가-힣])·/g, '$1\u2060·').replace(/([A-Za-z]{9,})(\([가-힣]\S*)/g, (m, w, t) => w.length / 2 + t.length > 10.5 ? w + '\u200b' + t : m);
const esc = s => glue(s).replace(/㈜/g, '㈜\u2060').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// 영어 문항에서 숫자와 단위("$92 million", "5 years", "$ thousands", "1 January"), 이름과 글자("Country A", "Year 2", "Standard III"), "(in $ thousands)"가 두 줄로 갈리지 않게 붙임
const en = s => esc(String(s).replace(/(\$|\d%?) (?=(?:thousand|million|billion|year|month|day|share|unit|January|February|March|April|May|June|July|August|September|October|November|December)s?\b)/g, '$1\u00a0').replace(/\b([A-Za-z]|\d+) ([−+]) (\d+)\b/g, '$1\u00a0$2\u00a0$3').replace(/\b([A-Z][a-z]+) (?=(?:[IVX]+|[A-Z]|\d{1,2})\b)/g, '$1\u00a0').replace(/\(in (?=\$|thousands|millions)/g, '(in\u00a0'));
const store = {
  get(k, d){ try { const v = localStorage.getItem('cfacard:' + k); return v ? JSON.parse(v) : d; } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem('cfacard:' + k, JSON.stringify(v)); return true; } catch(e){ return false; } }
};
let prog = store.get('prog', {}), G, E, S = store.get('run', null), sel = -1, who = null, dealt = false, busy = false;
function boot(meta){ G = makeMeta(fixMeta(meta), QS, prog); E = makeEngine(QS, prog, G); }
boot(store.get('meta', null));
// 이어 할 수 없는 판은 버림. 그 층의 문항 파일을 못 받아 못 여는 판이면 저장본을 지우지 않고 둠
let kept = null; { const was = S; if (S) S = E.fixRun(S); if (was && !S && STAGES[was.stage] && !G.made(was.stage)) kept = was; }
const save = () => { if (S) kept = null; store.set('run', S || kept); store.set('prog', prog); store.set('meta', G.M); };
const ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
// 글 끝의 짧은 낱말 두세 개가 마지막 줄에 따로 남지 않게 묶음
const knit = s => { const w = String(s).split(' '), wide = t => [...t].reduce((a, c) => a + (c > '\u1100' ? 1 : .55), 0); let n = 1; while (n < 3 && wide(w.slice(-n).join(' ')) < 6) n++; return w.length > 6 && wide(w.slice(-n).join(' ')) <= 12 ? w.slice(0, -n).join(' ') + ' ' + w.slice(-n).join('\u00a0') : String(s); };
// 안내 글을 문장 단위로 줄바꿈. 다음 문장이 남은 자리에 다 들어가지 않으면 통째로 아랫줄에서 시작함
const lines = t => t.replace(/([.?!]) +/g, '$1\n').split('\n').map(s => `<span class="ln">${s}</span>`).join(' ');
/* 아이콘은 그림 파일로 부름. 문서 안에 벡터로 그리면 삼성 인터넷이 어두운 화면을 강제할 때 색이 파스텔로 뒤바뀜. 그림 파일은 어두워지기만 함
   decoding="sync"와 icoPic은 다시 그릴 때 한순간 비어 보이지 않게 하려는 것 */
const gi = (n, c = '') => `<img class="gi ${c}" src="ui/i/${n}.webp" width="64" height="64" alt="" decoding="sync">`, eu = gi;   // eu: 효과와 화면 단추 그림
const icoPic = [], icoWarm = () => { icoPic.length = 0; for (const n of ICONS){ const i = new Image(); i.fetchPriority = 'low'; i.src = `ui/i/${n}.webp`; icoPic.push(i); } };
const fmt = n => Number(n).toLocaleString('ko-KR', {maximumFractionDigits:6});
const OPTS = ['1','2','3'], ABC = ['A','B','C'], SLIP = {atk:'공격', def:'방어', skill:'보조'};   // 보기 번호와 화면에 적는 글자
const gtag = g => `<span class="g g${g}">${GRADE[g]}</span>`;
const stars = n => `<span class="stars" aria-label="별 ${n}개">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
const starOf = c => G.M.stars[c]?.s || 0;
// 마지막 글자의 받침. 0이면 없음. 영어 이름은 받침 없는 말로 봄(요약노트처럼 "US GAAP는"). 카드 이름 가운데 "다운", "오딧"으로 끝나는 둘과 우두머리 이름의 "바이올레이션", "옵션"만 받침이 있음
const tail = w => { const c = w.charCodeAt(w.length - 1) - 44032; return c >= 0 && c < 11172 ? c % 28 : /(write-down|audit|violation|option)$/i.test(w) ? 4 : 0; };
const ro = w => w + (tail(w) && tail(w) !== 8 ? '으로' : '로'), wa = w => w + (tail(w) ? '과' : '와');
const iya = w => w + (tail(w) ? '이에요' : '예요');
const pct = n => Math.round(n * 100) + '%';

/* 소리: 기본 꺼짐 */
let snd = store.get('snd', false), ac;
function tone(f, t, type = 'triangle', v = .18, slide = .5, at = 0){
  if (!snd) return;
  ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
  const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), n + t);
  g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + t);
  o.connect(g).connect(ac.destination); o.start(n); o.stop(n + t);
}
function thud(t, v, freq, at = 0){                                    // 잡음을 걸러 만든 타격음
  if (!snd || !ac) return;
  const n = ac.sampleRate * t | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.4);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = v; s.connect(f).connect(g).connect(ac.destination); s.start(ac.currentTime + at);
}
const sfx = {
  stamp(){ tone(150, .16, 'square', .22, .3); buzz(35); }, no(){ tone(190, .3, 'sawtooth', .12, .45); buzz([25, 50, 25]); },
  hit(){ tone(150, .2, 'sine', .4, .3); thud(.2, .5, 2600); buzz(30); }, crit(){ tone(110, .45, 'sine', .55, .3); thud(.4, .8, 3800); tone(1250, .5, 'triangle', .1, .7, .03); buzz([40, 30, 90]); },
  block(){ tone(520, .22, 'triangle', .2, .6); thud(.12, .3, 5200); buzz(20); }, die(){ tone(90, .7, 'sawtooth', .2, .35); thud(.7, .6, 900, .05); buzz([60, 40, 120]); },
  hurt(){ tone(95, .3, 'sawtooth', .2, .5); thud(.25, .6, 1500); buzz(80); }, card(){ tone(620, .05, 'triangle', .07, .8); },
  door(){ thud(.34, .34, 700); tone(74, .32, 'sawtooth', .05, .7); thud(.1, .5, 1700, .27); buzz(14); }, ding(){ tone(1318, .7, 'sine', .12, 1); tone(1976, .5, 'sine', .05, 1, .01); },
  win(){ [523, 659, 784].forEach((f, i) => tone(f, .24, 'triangle', .16, 1, i * .11)); }
};
function buzz(p){ if (navigator.vibrate) try { navigator.vibrate(p); } catch(e){} }


/* 문항의 이름. 판정 문항은 단원 이름 대신 그 층에서 견주는 두 개념을 씀. unit은 카드 이름을 화면에 넣을 때 */
const topic = q => q.std ? PAIRS[q.st].name : CARDS[q.card].name, eng = s => `<span lang="en">${esc(s)}</span>`, unit = c => eng(CARDS[c].name);
const qtype = q => q.std ? '판정' : q.kind === 'num' ? '계산' : q.seg ? '거짓 찾기' : '고르기';
function effText(c){
  const d = CARDS[c.c], k = (c.up ? 1.3 : 1) * (1 + .1 * starOf(c.c)), r = n => Math.round(n * k), a = [];
  if (d.dmg || c.fix) a.push(`${d.all ? '모두 ' : ''}공격 ${r((d.dmg || 0) + (c.fix ? 6 : 0))}${d.times ? ` × ${d.times}` : ''}`); if (d.block) a.push(`방어 ${r(d.block)}`);
  if (d.burn) a.push(`상각 ${r(d.burn)}`); if (d.cut) a.push(`경감 ${r(d.cut)}`); if (d.heal) a.push(`회복 ${r(d.heal)}`);
  if (d.energy) a.push(`기력 ${d.energy}`); if (d.draw) a.push(`${d.draw}장 뽑기`); if (d.charge) a.push(`기술 충전 ${d.charge}`);
  return a;
}
function effLong(c){
  const d = CARDS[c.c], a = effText(c).filter(x => !/상각|경감/.test(x));
  if (d.over) a.push(`적 체력이 절반보다 많으면 공격 ${d.over} 추가`); if (d.finish) a.push(`적 체력이 절반 이하이면 공격 ${d.finish} 추가`);
  if (d.grudge) a.push(`저주가 있으면 공격 ${d.grudge} 추가`); if (d.pierce) a.push('적의 방어 무시'); if (d.all) a[0] = a[0].replace('모두', '모든 적');
  if (d.burn) a.push(`상각: 턴마다 피해를 주고 1씩 감소`); if (d.cut) a.push(`경감: 적의 다음 공격 감소`);
  return a.join(', ');
}
/* 카드 앞면의 효과는 그림과 숫자만. 뜻은 effText, effLong이 글로 알려 줌 */
function effIcons(c){
  const d = CARDS[c.c], k = (c.up ? 1.3 : 1) * (1 + .1 * starOf(c.c)), r = n => Math.round(n * k), a = [];
  if (d.dmg || c.fix) a.push([d.all ? 'e-all' : d.pierce ? 'e-pierce' : 'e-atk', r((d.dmg || 0) + (c.fix ? 6 : 0)) + (d.times ? `<small>×${d.times}</small>` : '')]);
  if (d.block) a.push(['e-def', r(d.block)]); if (d.burn) a.push(['e-burn', r(d.burn)]); if (d.cut) a.push(['e-cut', r(d.cut)]); if (d.heal) a.push(['e-heal', r(d.heal)]);
  if (d.energy) a.push(['e-energy', d.energy]); if (d.draw) a.push(['e-draw', d.draw]); if (d.charge) a.push(['e-charge', d.charge]);
  if (d.over) a.push(['e-over', '+' + d.over]); if (d.finish) a.push(['e-finish', '+' + d.finish]); if (d.grudge) a.push(['e-grudge', '+' + d.grudge]);
  return a;
}
// 카드 그림. 아직 그림이 없는 카드(sizes.js의 PICS에 없음)는 첫 효과 아이콘을 크게 놓음
const cardPic = (c, tag = 'span', cls = 's-art') => PICS.includes(c) ? `<${tag} class="${cls}" style="background-image:url(ui/cards/${c}.webp)"></${tag}>` : `<${tag} class="${cls} no-pic">${eu(effIcons({c})[0]?.[0] || 'c-slip')}</${tag}>`;
/* 카드 이름의 글자 크기. 단위는 카드 폭의 1/10이고 이름 칸은 폭 8.2, 높이 2.75. 낱말을 자르지 않고 한 줄, 두 줄, 세 줄로 놓아 볼 때 가장 큰 크기 */
const nameEm = (() => { const seen = new Map(); let c; return t => { if (seen.has(t)) return seen.get(t);
  c ??= document.createElement('canvas').getContext('2d'); c.font = '100px SM'; const l = t.split(' ').map(x => c.measureText(x).width / 100 - x.length * .04), gap = c.measureText(' ').width / 100 - .04, sum = l => l.reduce((a, b) => a + b, 0) + gap * (l.length - 1);
  const best = (l, n) => n < 2 || l.length < 2 ? sum(l) : Math.min(...l.slice(1).map((_, i) => Math.max(sum(l.slice(0, i + 1)), best(l.slice(i + 1), n - 1)))), f = Math.floor(Math.max(Math.min(1.78, 8 / best(l, 1)), Math.min(1.3, 8 / best(l, 2)), Math.min(.88, 8 / best(l, 3))) * 100) / 100;
  if (document.fonts.check('20px SM')) seen.set(t, f); return f; }; })();
function slipIn(c, rate = 0){
  const d = CARDS[c.c], q = c.q && QS[c.q], cost = c.curse ? 0 : S?.fight && c.q ? E.cost(S, c) : d.cost, name = q?.std ? S?.fight && E.ruled(S, c) ? q.t : topic(q) : d.name, e = c.curse ? [] : effIcons(c);
  return `${cardPic(c.c)}<span class="s-cost${cost < d.cost ? ' cut' : ''}">${cost}</span><span class="s-type">${q ? qtype(q).split(' ')[0] : c.curse ? '저주' : SLIP[d.slip]}</span>${c.fix ? '<span class="s-old">틀렸던 문제</span>' : ''}${rate ? `<span class="s-rate${rate > 1 ? ' up' : ''}">${pct(rate)}</span>` : ''}<span class="s-name" lang="en" style="font-size:${nameEm(name + (c.up ? '+' : ''))}em"><span>${esc(name)}${c.up ? '<em>+</em>' : ''}</span></span><span class="s-eff${e.length > 2 || e.length > 1 && e.map(x => x[1]).join('').replace(/<[^>]+>/g, '').length > 3 ? ' t' : ''}">${c.curse ? '<span>풀면 사라짐</span>' : e.slice(0, 4).map(([n, t]) => `<span>${eu(n)}${t}</span>`).join('')}</span>${!c.curse && starOf(c.c) ? `<span class="s-star">${'<i></i>'.repeat(starOf(c.c))}</span>` : ''}<i class="s-gem"></i>`;
}
const slipSay = c => c.curse ? `저주, ${CARDS[c.c].name}` : `${CARDS[c.c].name}, 기력 ${S?.fight && c.q ? E.cost(S, c) : CARDS[c.c].cost}, ${effText(c).join(', ')}, ${GRADE[CARDS[c.c].g]}`;
const slipCls = c => `slip ${c.curse ? 'curse' : CARDS[c.c].slip} r${c.curse ? 0 : CARDS[c.c].g}`;
const SCREENS = ['title','hub','map','battle','room','over'];
// 화면이 바뀌면 어둠에서 짧게 떠오름
const appear = el => calm() || el.animate([{opacity:0}, {opacity:1}], {duration:200, easing:'ease-out'});
function show(id){ const was = SCREENS.find(x => !$(x).hidden); SCREENS.forEach(x => $(x).hidden = x !== id); if (was && was !== id) appear($(id)); if (id !== 'title') $('title').innerHTML = ''; window.scrollTo(0, 0); }

/* 전투. V는 화면에 보이는 적들. 전투 상태의 사본이라 연출 도중에는 일어난 일을 하나씩 반영하고, 끝나면 battle()이 다시 맞춤 */
let V = [], vAt = 0;
const solo = () => V.length < 2, foeOf = i => FOES[V[i].id], stageMid = up => ({x:$('foe').clientWidth * .42, y:$('foe').clientHeight * (up || .52)});
function toBattle(){
  show('battle'); sel = -1; who = null; busy = false; Scene.quiet(); Scene.party(S.party); battle(); if (S.open) return ask();
  coachDue(opening) || opening();
}
/* 처음 겪는 것마다 한 번씩, 실제 화면을 비추며 알려 줌. 아무 데나 누르면 다음으로 */
const COACH = {
  tip:[['#hand', '카드를 고르면 문제가 나와요. 맞히면 카드가 발동하고, 틀리면 불발이에요.'], ['#team', '문제를 풀 동료예요. 특기에 맞는 동료가 자동으로 선택돼요. 얼굴을 누르면 바꿀 수 있어요.'], ['.foe-t[aria-pressed=true] .f-top', '적의 다음 행동이에요. 칼 옆 숫자는 받을 피해예요. 적이 공격하려 하면 방어 카드부터 쓰세요.'], ['#energy', '이번 턴에 쓸 수 있는 기력이에요. 다 쓰면 턴을 넘기세요.']],
  many:[['.foe-t:not(.out), .foe-t:not(.out) .f-top, #foeName', '적이 여럿이면 눌러서 고르세요. 금색 고리가 있는 적이 카드에 맞아요.']],
  curse:[['#hand .slip.curse', '틀리면 저주 카드가 생겨요. 들고 턴을 넘기면 체력이 2 줄어요. 같은 단원 문제를 맞히면 사라져요.']],
  tired:[['.mem.tired', '한 턴에 두 번 나서면 지쳐서 위력이 25% 줄어요. 다음 턴에 회복돼요.']],
  std:() => { const [a, b] = standing().map(id => FOES[id].name), own = COACH.own(); return [['.foe-t:not(.out), .foe-t:not(.out) .f-top, #foeName', `${wa(a)} ${b}의 싸움이에요. 공격 카드마다 문제 대신 짧은 영어 글이 적혀 있어요.`], ['#hand .slip.atk', own.length ? '공격 카드를 고르고 글에 적힌 행동을 해도 되는지 고르세요. 맞히면 바로 때려요.' : '공격 카드를 고르고 글에 맞는 쪽 얼굴을 누르세요. 맞히면 바로 때려요. 둘 다 맞는 글이면 가운데를 누르세요.'], ...own, ['#me', '틀리면 잘못 본 쪽이 반격해요. 방어가 있으면 막을 수 있어요.']]; },
  own:() => PAIRS[S.stage].how ? [['#hand .slip.atk', PAIRS[S.stage].how]] : []      // 답 셋의 뜻이 다른 층과 다른 곳. 다른 층의 판정을 먼저 겪은 사람에게도 한 번 알림
};
const tips = k => typeof COACH[k] === 'function' ? COACH[k]() : COACH[k];
function coachDue(then = () => {}){
  const l = G.M.seenStory, got = k => l.includes(k === 'tip' ? k : 'tip-' + k), all = Object.keys(COACH); if (!S?.fight || S.open || $('battle').hidden || !$('sheet').hidden) return false;
  if (got('tip') && !l.includes('tip-2')) all.forEach(k => got(k) || k === 'std' || k === 'own' || l.push('tip-' + k)); if (!l.includes('tip-2')) l.push('tip-2');      // 전에 하던 사람에게는 다시 알리지 않음. 판정(std, own)은 처음 만난 사람에게만
  const now = all.filter(k => !got(k) && (k === 'tip' || k === 'many' && !solo() || k === 'curse' && $('hand').querySelector('.slip.curse') || k === 'tired' && $('team').querySelector('.tired') || (k === 'std' || k === 'own' && got('std') && PAIRS[S.stage].how) && S.fight.std && !solo() && standing().length > 1)); if (!now.length) return false;
  if (now.includes('std') && PAIRS[S.stage].how) l.push('tip-own'); now.forEach(k => l.push(k === 'tip' ? k : 'tip-' + k)); save(); coach(now.flatMap(tips), then); return true;
}
async function coach(l, then){
  const d = $('coach'); let i = 0; $('app').inert = true; await Promise.race([wait(1200), Promise.all([...$('hand').children].flatMap(b => b.getAnimations()).map(a => a.finished.catch(() => {})))]); d.hidden = false;   // 날아오는 카드가 멈춘 뒤에 비춤
  d.innerHTML = `<i class="c-dim"></i><i class="c-hole"></i><div class="c-box"><span class="medal on"><span class="face f-npc"></span></span><p aria-live="polite"></p><small></small></div><button type="button" class="c-go" aria-label="다음"></button>${l.length > 1 ? '<button type="button" class="c-skip">건너뛰기</button>' : ''}`;
  const dim = d.querySelector('.c-dim'), hole = d.querySelector('.c-hole'), box = d.querySelector('.c-box'), end = () => { d.hidden = true; d.innerHTML = ''; $('app').inert = false; removeEventListener('resize', draw); then(); };
  function draw(){
    const R = [...document.querySelectorAll(l[i][0])].map(e => e.getBoundingClientRect()).filter(r => r.width), H = innerHeight, W = innerWidth, edge = (f, k) => Math.round(f(...R.map(r => r[k]))), x0 = Math.max(4, edge(Math.min, 'left') - 6), y0 = Math.max(4, edge(Math.min, 'top') - 6), x1 = Math.min(W - 4, edge(Math.max, 'right') + 6), y1 = Math.min(H - 4, edge(Math.max, 'bottom') + 6);
    if (!R.length) return next(); hole.style.cssText = `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`;
    dim.style.clipPath = `path(evenodd,"M-99 -99H${W + 99}V${H + 99}H-99ZM${x0 + 14} ${y0}H${x1 - 14}A14 14 0 0 1 ${x1} ${y0 + 14}V${y1 - 14}A14 14 0 0 1 ${x1 - 14} ${y1}H${x0 + 14}A14 14 0 0 1 ${x0} ${y1 - 14}V${y0 + 14}A14 14 0 0 1 ${x0 + 14} ${y0}Z")`;   // 비추는 자리만 뚫은 어두운 막. 그림자로 칠하면 삼성 인터넷이 회색으로 바꿈
    const up = y0 > H - y1; box.style.cssText = up ? `bottom:${H - y0 + 16}px` : `top:${y1 + 16}px`; box.classList.toggle('up', up); box.style.setProperty('--tail', Math.max(34, Math.min(box.offsetWidth - 34, (x0 + x1) / 2 - box.offsetLeft)) + 'px');
    box.querySelector('p').textContent = l[i][1]; box.querySelector('small').textContent = l.length > 1 ? `${i + 1} / ${l.length}` : ''; box.classList.remove('new'); void box.offsetWidth; box.classList.add('new');
  }
  const next = () => ++i < l.length ? draw() : end();
  addEventListener('resize', draw); d.querySelector('.c-go').onclick = () => { sfx.card(); next(); }; d.querySelector('.c-skip')?.addEventListener('click', end); draw(); d.querySelector('.c-go')?.focus({preventScroll:true});   // 비출 것이 그새 사라졌으면 draw가 이미 닫음
}
/* 말풍선과 소개 띠. 대사는 story.js의 BARK, FOE_LINE. 없으면 아무것도 하지 않음 */
const pickOne = l => l[Math.random() * l.length | 0];
function bark(h, k, p = .35){ const l = typeof BARK !== 'undefined' && BARK[h]?.[k]; if (!l?.length || Math.random() >= p) return false; Scene.say(h, pickOne(l)); return true; }
let introT = 0;
function introduce(){                                                       // 처음 만난 적. 하나씩 보여 주고, 카드를 고르면 사라짐
  clearTimeout(introT); const met = G.M.met = G.M.met || [], id = typeof FOE_LINE !== 'undefined' && S?.fight?.foes.map(f => f.id).find(x => FOE_LINE[x]?.length && !met.includes(x)); $('meet').hidden = !id; if (!id) return false;
  met.push(id); save(); $('meet').innerHTML = `<b>${FOES[id].name}</b> <span>${pickOne(FOE_LINE[id])}</span>`; introT = setTimeout(introduce, 2600); return true;
}
const introOff = () => { clearTimeout(introT); $('meet').hidden = true; };
function opening(){ const F = S?.fight; if (!F || $('battle').hidden || introduce()) return; if (F.turn === 1 && !F.tn.cards) bark(pickOne(S.party), 'start'); }

function battle(){
  const F = S.fight, st = STAGES[S.stage]; V = F.foes.map(f => ({...f})); vAt = F.at; V.forEach((f, i) => { f.mv = f.ehp > 0 ? E.intent(S, i) : null; });
  $('where').innerHTML = `<span>${st.short}</span>${F.kind === 'boss' ? '' : `<span class="pips" role="img" aria-label="8칸 가운데 ${S.pos[0] + 1}칸">${Array.from({length:8}, (_, i) => `<i class="${i < S.pos[0] ? 'on' : i === S.pos[0] ? 'now' : ''}"></i>`).join('')}</span>`}<span class="turn">${F.kind === 'battle' ? '' : NODE[F.kind] + ' '}${F.turn}턴</span>`; paintSound(); paint(F, S.hp); team(); tray(); hand();
  Scene.back(st.bg || 'bg'); Scene.foes(V.map(f => ({id:f.id, out:!(f.ehp > 0)})), vAt); foeRow(); info();                 // 아래쪽 높이가 정해진 뒤에 무대를 채움
}
/* 적마다 머리 위에 다음 행동, 발밑에 상태와 체력. 누르면 그 적을 고름 */
const redo = (e, h) => { if (e.shown !== h) e.innerHTML = e.shown = h; };      // 바뀐 것만 다시 그림. 누르고 있던 단추와 움직임이 끊기지 않게
function chips(e, l){
  l.forEach(([n, t = '', c = ''], i) => { let x = e.children[i]; if (x?.dataset.n !== n){ const y = document.createElement('span'); y.dataset.n = n; y.innerHTML = gi(n) + '<b></b>'; x ? x.replaceWith(y) : e.append(y); x = y; } x.className = c; x.lastChild.textContent = t; });
  while (e.children.length > l.length) e.lastElementChild.remove();
}
function nextTag(m){
  if (!m) return []; if (m.skip) return [['r-clock']];
  return [m.was && ['i-atk', m.times > 1 && m.total === m.atk * m.times ? `${m.atk}×${m.times}` : m.total], m.drain && ['i-drain'], m.steal && ['i-steal', m.steal], m.guard && ['i-guard', m.guard, 'soft'], m.grow && ['i-grow', m.grow], m.call && ['i-call'], m.tire && ['i-tire', m.tire, 'soft'], m.jam && ['i-jam', m.jam, 'soft'], m.curse && ['i-curse']].filter(Boolean);
}
const foeState = f => [f.eblock && ['i-guard', f.eblock, `방어 ${f.eblock}`], f.burn && ['n-rest', f.burn, `상각 ${f.burn}`], f.str && ['i-grow', f.str, `공격력 ${f.str} 증가`], f.mark && ['w-guard', pct(f.mark), `받는 피해 ${pct(f.mark)} 증가`]].filter(Boolean);
const foeTitle = i => { const n = V.filter(f => f.id === V[i].id).length; return foeOf(i).name + (n > 1 ? ` ${V.slice(0, i + 1).filter(f => f.id === V[i].id).length}` : ''); };   // 같은 적이 둘이면 번호를 붙임
function foeRow(){ if ($('foes').querySelectorAll('.foe-t').length !== V.length) $('foes').innerHTML = V.map((f, i) => `<button type="button" class="foe-t" data-foe="${i}"><span class="f-top"><span class="f-next"></span><span class="bar foe-bar"><i></i><b></b></span><span class="chips"></span></span></button>`).join('') + '<h1 class="foe-name" id="foeName"></h1>'; foeDraw(); foeSeat(); }
function foeSeat(){ const B = Scene.box(); [...$('foes').querySelectorAll('.foe-t')].forEach((b, i) => { if (B[i]) b.style.cssText = `left:${B[i].l}px;width:${B[i].w}px;--head:${B[i].head}px;--base:${B[i].base}px;--bw:${Math.round(solo() ? 128 : Math.max(60, Math.min(100, B[i].w - 5)))}px`; }); foeTags(); foeLabel(); }
// 머리 위 이름표 자리. 서로 4px 넘게 떨어지면서 제 머리 위에서 가장 덜 움직이는 자리를 찾음. 얼굴 쪽으로 내려오는 것은 두 배로 침
function foeTags(){
  const W = $('foe').clientWidth, H = $('foe').clientHeight, B = Scene.box(), G = 4; let best = 1e9, seat = [];
  const T = [...$('foes').querySelectorAll('.foe-t:not(.out)')].map(b => { const m = B[b.dataset.foe], e = b.firstElementChild, w = e.offsetWidth, h = e.offsetHeight, top = H - h - 3; return m && w && {b, w, h, top, c:m.l + m.w / 2, y0:Math.max(0, Math.min(m.head + 5, top))}; }).filter(Boolean);
  const put = (l, cost) => {
    const t = T[l.length]; if (!t){ best = cost; seat = l; return; }
    for (const y of new Set([t.y0, t.top, t.top - t.h - G, ...l.flatMap(d => [d.y + d.t.h + G, d.y - t.h - G])])) for (let k = 0; k < 17; k++){
      const x = Math.max(4 + t.w / 2, Math.min(W - 4 - t.w / 2, t.c + (k + 1 >> 1) * (k % 2 ? -4 : 4))), n = cost + Math.abs(x - t.c) * 1.2 + (y > t.y0 ? y - t.y0 : (t.y0 - y) * 2);
      if (n < best && y >= 0 && y <= t.top && !l.some(d => Math.abs(d.x - x) < (d.t.w + t.w) / 2 + G && y < d.y + d.t.h + G && y + t.h > d.y - G)) put([...l, {t, x, y}], n);
    }
  };
  put([], 0); seat.forEach(({t, x, y}) => { t.b.style.setProperty('--tag', y + 'px'); t.b.style.setProperty('--dx', x - t.c + 'px'); });
}
function foeDraw(){
  $('foe').classList.toggle('many', !solo());
  for (const b of $('foes').querySelectorAll('.foe-t')){
    const i = +b.dataset.foe, f = V[i], on = f.ehp > 0, st = foeState(f); b.disabled = !on; b.classList.toggle('out', !on); b.setAttribute('aria-pressed', i === vAt);
    b.setAttribute('aria-label', `${foeTitle(i)}, 체력 ${f.ehp} / ${f.emax}${st.map(x => ', ' + x[2]).join('')}${f.mv ? `, 다음 행동 ${moveWords(f.mv).join(', ')}` : ''}`);
    const t = b.querySelector('.f-next'); chips(t, nextTag(f.mv)); t.classList.toggle('calm', !!f.mv && !f.mv.was); chips(b.querySelector('.chips'), V.length > 2 && st.length > 2 ? st.map(x => x[0] === 'w-guard' ? [x[0]] : x) : st);   // 세 마리에 상태가 셋 이상이면 표식은 그림만. 두 줄을 넘으면 얼굴을 가림
    b.querySelector('.bar i').style.transform = `scaleX(${f.ehp / f.emax})`; b.querySelector('.bar b').textContent = solo() ? `${f.ehp} / ${f.emax}` : `${f.ehp}/${f.emax}`;
  }
  foeTags(); $('foeName').hidden = !(V[vAt]?.ehp > 0);
}
function foeLabel(){                                                     // 이름은 고른 적의 발밑에. 화면 밖으로 나가지 않게 당김
  const n = $('foeName'), f = V[vAt], x = f && FOES[f.id], b = Scene.box()[vAt]; if (!n || !b) return; n.innerHTML = `${x.name}${x.boss ? '<small>우두머리</small>' : x.elite ? '<small>정예</small>' : ''}`;
  const W = $('foe').clientWidth, w = n.offsetWidth; n.style.left = Math.max(6, Math.min(W - 6 - w, b.l + b.w / 2 - w / 2)) + 'px'; n.style.setProperty('--name', b.base + 'px');
}
$('foes').onclick = e => {
  const b = e.target.closest('[data-foe]'); if (!b || busy) return; const i = +b.dataset.foe; if (onRule()) return bump($('rule').querySelector(`[data-rule="${standing().length > 1 ? foeOf(i).std : 'Y'}"]`) || $('rule'), 'nudge'); if (i === S.fight.at){ if (sel < 0) foeTip(i); return; }
  E.aim(S, i); vAt = S.fight.at; save(); sfx.card(); introOff(); Scene.aim(vAt); foeDraw(); foeLabel(); team(); info();
};
function foeTip(i){
  const f = V[i], x = foeOf(i), st = foeState(f), row = (g, n, l) => l.length ? `<li>${anyIcon(g)}<span><b>${n}</b><br>${l.join(', ')}</span></li>` : '';
  lowPop(x.name, `<div class="ha-pic"><img src="img/${artOf(x.art || f.id)}-idle.webp" alt=""><span class="bar" role="img" aria-label="체력 ${f.ehp} / ${f.emax}"><i style="transform:scaleX(${f.ehp / f.emax})"></i><b>${f.ehp} / ${f.emax}</b></span></div><ul class="rows">${row(nextTag(f.mv)[0]?.[0] || 'n-battle', '다음 행동', moveWords(f.mv))}${row(st[0]?.[0], '상태', st.map(s => s[2]))}${row('u-info', '성질', foeWords(f.id))}</ul><p class="lore">${x.lore}</p>${S.fight.std ? '<button type="button" class="btn full" data-rules>판정 방법 다시 보기</button>' : ''}`).onclick = e => { if (!e.target.closest('[data-rules]')) return; $('pop').close(); coach(tips('std'), () => {}); };
}
function paint(F, hp, block = F.block){
  $('meFill').style.transform = `scaleX(${hp / S.maxhp})`; $('meHp').textContent = `${hp} / ${S.maxhp}`; $('me').setAttribute('aria-label', `체력 ${hp} / ${S.maxhp}`); $('battle').classList.toggle('dying', hp <= S.maxhp * .25);
  $('guard').classList.toggle('none', !block); if (block) $('guard').innerHTML = `${eu('e-def')}<b>${block}</b>`; $('guard').setAttribute('aria-label', `방어 ${block}`);
  $('energy').innerHTML = `<b>${F.energy}<small>/${ENERGY}</small></b>`; $('energy').classList.toggle('out', !F.energy); $('energy').setAttribute('aria-label', `기력 ${F.energy}`);
  $('streak').innerHTML = S.streak > 1 ? `${eu('e-burn')}${S.streak}연속` : '';
}
let logT = 0;
function logLine(t){ clearTimeout(logT); $('log').innerHTML = t.split(/(?<=[,.]) /).map(x => `<span>${esc(x)}</span>`).join(' '); $('log').classList.remove('old'); if (t) logT = setTimeout(() => $('log').classList.add('old'), 5200); }
const face = h => { const a = artOf(h); return `<span class="face f-${a}" style="background-image:url(img/${a}-idle.webp)"></span>`; };
// 얼굴 아래에 적는 말. 쌓이는 특성이 있으면 이름 대신 그 값
function memNote(h, F, q, tired){
  const k = q.kits[h]; if (tired) return '피로'; if (h === 'foreman' && F.psi >= 1) return `압력 ${Math.round(F.psi)}`; if (h === 'rookie' && S.grow) return `+${pct(E.growth(S, k))}`;
  if (h === 'changer' && F.fix) return `고정 ${F.fix}장`; if (h === 'guard' && F.tail?.at === F.at && F.tail.n){ const s = k.sk.includes('gua3a'); return `피해 +${Math.min(s ? 20 : 12, F.tail.n * (s ? 5 : 3))}`; }
  return HEROES[h].name.split(' ').pop();
}
function team(){
  const F = S.fight, q = E.squad(S), c = F.hand[sel], at = $('team').contains(document.activeElement) && document.activeElement.dataset;
  $('team').innerHTML = S.party.map(h => { const need = q.kits[h].need, n = F.ch[h] || 0, on = n >= need, tired = E.tired(S, h, q), fit = c && !c.curse && E.matches(S, h, c), p = c && Math.round(E.power(S, h, c, q) * 100), nm = HEROES[h].name;
    return `<div class="mem${who === h && c ? ' on' : ''}${tired ? ' tired' : ''}"><button type="button" class="m-pick" data-h="${h}" style="--p:${Math.min(1, n / need)}" aria-pressed="${who === h && !!c}" aria-label="${nm}${c ? `, ${fit ? '특기, ' : ''}위력 ${p}%` : ''}${tired ? ', 피로' : ''}, 기술 충전 ${n}/${need}">${face(h)}</button>${c ? `<span class="m-pct${fit ? ' fit' : ''}">${p}%</span>` : ''}<span class="m-t">${memNote(h, F, q, tired)}</span>
      <button type="button" class="m-skill${on ? ' ready' : ''}" data-s="${h}" ${on ? '' : 'disabled'} aria-label="${HEROES[h].act.name}, 충전 ${n}/${need}">${HEROES[h].act.name}</button></div>`; }).join('');
  if (at) $('team').querySelector(at.h ? `[data-h=${at.h}]` : `[data-s=${at.s}]`)?.focus({preventScroll:true});   // 다시 그려도 키보드 초점 유지
}
function tray(){
  redo($('tray'), `<div class="t-items">${S.items.map((i, k) => `<button type="button" data-item="${k}" aria-label="${SUPPLY[i].name}: ${SUPPLY[i].text}">${gi('c-' + i)}</button>`).join('')}</div><button type="button" class="t-relics" data-relics aria-label="유물 ${S.relics.length}개 보기">${S.relics.slice(-7).map(r => gi('r-' + r)).join('')}</button>`);
  $('tray').hidden = !S.items.length && !S.relics.length;
}
/* 손패. 카드마다 요소 하나를 계속 쓰고 자리만 옮김. 새로 뽑은 카드만 날아 들어옴 */
const held = new WeakMap();
function hand(){
  const H = S.fight.hand, box = $('hand'), q = S.party.includes('changer') && E.squad(S); let fresh = 0; box.classList.remove('away');
  const L = H.map((c, i) => {
    let b = held.get(c); const rate = q && !c.curse ? E.rate(S, c, q) : 0, cls = `${slipCls(c)}${E.canPlay(S, i) ? '' : ' no'}`;
    if (!b?.isConnected || b.classList.contains('gone')){ b = document.createElement('button'); b.type = 'button'; held.set(c, b); b.style.setProperty('--i', fresh++); b.fresh = 1; }
    redo(b, slipIn(c, rate)); b.className = cls + (b.fresh ? ' deal' : ''); b.dataset.i = i; b.setAttribute('aria-label', slipSay(c)); if (b.fresh){ b.fresh = 0; setTimeout(() => b.classList.remove('deal'), 900); } return b;
  });
  [...box.children].forEach(x => L.includes(x) || x.classList.contains('gone') || x.remove()); L.forEach((b, i) => { if (box.children[i] !== b) box.insertBefore(b, box.children[i] || null); }); dealt = true; fan(); info();
}
// 손패 놓기: 네 장까지는 효과 숫자가 가려지지 않게 폭을 맞추고, 더 많으면 조금씩 겹침
function fan(){
  const l = [...$('hand').querySelectorAll('.slip:not(.gone)')], n = l.length, cs = getComputedStyle($('battle')), cw = parseFloat(cs.getPropertyValue('--cw')) || 104, k = +cs.getPropertyValue('--pop') || 1.5, W = $('battle').clientWidth, turn = Math.min(3, 8 / n), lean = cw * 1.2 * Math.sin((n - 1) / 2 * turn * Math.PI / 180);
  const w = Math.max(Math.min(cw, 72), Math.min(cw, (W - 8 - lean * 2 + 5 * (n - 1)) / n)), side = W / 2 - w / 2 - lean - 4, gap = n > 1 ? Math.min(w * .97, side * 2 / (n - 1)) : 0, edge = W / 2 - cw * k / 2 - 5, push = (cw * k - w) * .45;
  l.forEach((b, i) => {
    const t = i - (n - 1) / 2, on = i === sel, put = {x:on ? Math.max(-edge, Math.min(edge, t * gap)) : Math.max(-side, Math.min(side, t * gap + (sel < 0 ? 0 : Math.sign(i - sel) * push))), y:on ? 0 : Math.abs(t) ** 1.7 * w * .021 + (sel < 0 ? 0 : cw * .1), r:on ? 0 : t * turn, k:on ? k : (w / cw).toFixed(3)};
    b.style.setProperty('--x', put.x.toFixed(1) + 'px'); b.style.setProperty('--y', put.y.toFixed(1) + 'px'); b.style.setProperty('--r', put.r.toFixed(2) + 'deg'); b.style.setProperty('--k', put.k); b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on);
  });
}
const stow = () => { ruleRow(null); const l = [...$('hand').children]; l.forEach(b => b.classList.add('gone')); $('hand').classList.add('away'); setTimeout(() => l.forEach(b => b.remove()), 260); $('solve').hidden = true; $('end').hidden = false; $('end').disabled = true; $('end').classList.remove('primary'); };   // 남은 카드를 거둠
function info(){
  const F = S.fight, c = F.hand[sel], any = F.hand.some((_, i) => E.canPlay(S, i)), w = E.weak(S), judge = onRule(); if (c) $('log').classList.add('old');
  $('solve').hidden = !c || !!judge; $('end').hidden = !!c && !judge; $('solve').disabled = !c || !E.canPlay(S, sel); $('solve').textContent = '풀기'; $('solve').setAttribute('aria-label', c && who ? `${ro(HEROES[who].name)} 풀기` : '풀기'); $('end').disabled = false;
  $('end').classList.toggle('primary', !any); Scene.aimAll(!!judge || !!c && !c.curse && !!CARDS[c.c].all); ruleRow(judge);
  const buff = [F.next && `다음 공격 카드 위력 ${F.next}배`, F.red && `다음 공격 카드 피해 ${F.red} 증가`, F.free && '다음 카드는 기력이 들지 않음', F.fit && `다음 카드의 기력 1 감소, 위력 ${pct(F.fit)} 증가`, F.tn?.share && `이번 턴 위력 ${pct(F.tn.share)} 증가`, F.tn?.soup && '이번 턴에 아무도 지치지 않음', F.hint && '다음 문제에 힌트', F.rush && '다음 정답의 위력 40% 증가', F.cut && `적의 다음 공격 ${F.cut} 감소`, w && `적의 다음 공격 ${pct(w)} 감소`].filter(Boolean).join(', ');
  redo($('info'), !c ? buff : c.curse ? `<b>저주</b> 맞히면 사라지고 체력 4 회복. 들고 턴을 넘기면 체력 2 감소.` : judge ? `<strong lang="en">${en(QS[c.q].full)}</strong><span>${E.canPlay(S, sel) ? '' : '<b>기력 부족</b> '}${ruleAsk()}</span>` : `${E.canPlay(S, sel) ? '' : '<b>기력 부족</b> '}${effLong(c)}`);
  $('battle').style.setProperty('--inf', ($('info').offsetHeight && $('info').offsetHeight + 15) + 'px');   // 설명이 두 줄이면 적 이름을 그 위로 올림
}
function banner(t, c = ''){ $('foe').querySelector('.banner')?.remove(); const p = document.createElement('p'); p.className = 'banner ' + c; p.setAttribute('aria-hidden', 'true'); p.textContent = t; $('foe').append(p); setTimeout(() => p.remove(), 1060); }
$('hand').onclick = e => {
  const b = e.target.closest('.slip'); if (!b || busy) return; const i = +b.dataset.i; introOff();
  if (i === sel && E.canPlay(S, i)) return onRule() ? bump($('rule'), 'nudge') : begin();
  sel = i; who = E.best(S, i); sfx.card();
  $('hand').querySelectorAll('.deal').forEach(x => x.classList.remove('deal')); fan(); team(); info();
};
$('battle').addEventListener('click', e => { if (sel < 0 || busy || !e.target.closest('.stage, .hand') || e.target.closest('.slip, .foe-t')) return; sel = -1; who = null; fan(); team(); info(); });   // 빈 곳을 누르면 고른 카드를 내려놓음
$('team').onclick = async e => {
  const b = e.target.closest('button'); if (!b || busy) return;
  if (b.dataset.h){ if (sel < 0) return heroTip(b.dataset.h); who = b.dataset.h; sfx.card(); team(); info(); }
  if (b.dataset.s){ const h = b.dataset.s, ev = E.skill(S, h); if (!ev) return; await cast(h, HEROES[h].act.name, ev); }
};
// 전투 중에 보는 동료: 기술과 지금 충전, 칸을 누르면 특성과 스킬 설명
function heroTip(h){
  const k = HEROES[h], q = E.squad(S), kit = q.kits[h], n = S.fight.ch[h] || 0, one = (g, kind, x) => ({i:g, kind, n:x.name, t:x.text}), mug = x => `<span class="medal">${face(x)}</span>`;
  gridPop(k.name, [{i:mug(h), kind:'', n:'고유 특성', t:k.trait}, ...kit.sk.map(id => k.skills.flat().find(x => x.id === id)).map(x => one(anyIcon(skillPic(x.text)), '스킬', x)), ...kit.tr.map(t => one(traitPic(t), '선택 특성', TRAITS[t])),
    ...q.combo.filter(c => COMBOS[c].of.includes(h)).map(c => one(mug(COMBOS[c].of.find(x => x !== h)), '조합 특성', COMBOS[c]))], '',
    `<div class="ha-pic"><img src="img/${artOf(h)}-act.webp" alt=""><h3>${k.act.name}</h3><span class="ha-pips" role="img" aria-label="충전 ${Math.min(n, kit.need)}/${kit.need}칸">${Array.from({length:kit.need}, (_, i) => `<i${i < n ? '' : ' class="no"'}></i>`).join('')}</span></div><p class="ha-t">${k.act.text}</p>`);
}
/* 물건을 칸에 늘어놓고, 누른 것만 아래에 설명. l은 [{i 그림, n 이름, g 등급이나 kind 갈래, t 글}]. head가 있으면 그 아래에 놓고 화면 밑에서 올라옴 */
function gridPop(title, l, none, head = ''){
  if (!l.length) return pop(title, `<p class="empty">${none}</p>`);
  const b = (head ? lowPop : pop)(title, `${head}<div class="cells">${l.map((x, i) => `<button type="button" class="cell${x.g ? ` r${x.g}` : ''}" data-cell="${i}" aria-label="${x.n}">${x.i}</button>`).join('')}</div><div class="cell-say" aria-live="polite"></div>`), all = [...b.querySelectorAll('.cell')];
  const say = k => { const x = l[k]; all.forEach((c, i) => c.setAttribute('aria-pressed', i === k)); b.querySelector('.cell-say').innerHTML = `<h3>${x.n}</h3>${x.kind === undefined ? gtag(x.g) : `<small>${x.kind}</small>`}<p>${x.t}</p>`; };
  b.querySelector('.cells').onclick = e => { const c = e.target.closest('[data-cell]'); if (c){ sfx.card(); say(+c.dataset.cell); } }; say(0);
}
const relicPop = () => gridPop('가진 유물', S.relics.map(r => ({i:gi('r-' + r), n:RELICS[r].name, g:RELICS[r].g, t:RELICS[r].text})), '아직 없어요. 정예, 서류함, 매점에서 얻어요.');
$('tray').onclick = e => {
  const b = e.target.closest('button'); if (!b || busy) return;
  if ('relics' in b.dataset) return relicPop();
  const i = +b.dataset.item, it = SUPPLY[S.items[i]];
  pop(it.name, `<div class="big-i">${gi('c-' + S.items[i])}</div><p>${it.text}</p>`, '쓰기', async () => { const ev = E.useItem(S, i); if (ev) await cast(null, it.name, ev); }, '닫기');
};
$('solve').onclick = () => begin();
/* 판정: 두 우두머리가 맞서는 두 개념의 싸움. 공격 카드에 문제 대신 짧은 영어 글이 적혀 있고, 어느 쪽 이야기인지 고르면 문제 종이 없이 바로 때림. 규칙은 engine.js의 judge, 낱말은 foes.js의 PAIRS */
const standing = () => S.fight.foes.filter(f => f.ehp > 0).map(f => f.id);
const onRule = () => { const c = S?.fight?.hand[sel]; return c && E.ruled(S, c) ? c : null; };        // 고른 카드가 판정 카드이면 그 카드
const ruleWord = k => { const p = PAIRS[S.stage]; return k === 'Y' ? p.yes : k === 'N' ? p.no : p[k]; };      // [단추, 뜻, 해설에 적는 답]
const ruleAsk = () => { const p = PAIRS[S.stage], l = standing(); return l.length > 1 ? p.ask : p.one[FOES[l[0]].std]; };
// 포스트잇이 지우는 틀린 답. 카드를 다시 골라도 같은 답이 지워져 있음
const barred = c => { const n = S.fight.hint?.n || 0, l = E.rulings(S).filter(k => k !== E.verdict(S, c.q)), i = hash(c.q) % l.length; return [...l.slice(i), ...l.slice(0, i)].slice(0, n); };
// 답 단추: 무대에 선 우두머리와 같은 순서로 왼쪽 얼굴, 둘 다, 오른쪽 얼굴. 하나만 남으면 그 얼굴과 가위표를 한 얼굴
function ruleRow(c){
  $('battle').classList.toggle('judge', !!c); $('rule').hidden = !c; if (!c) return;
  const l = standing(), cut = barred(c), can = E.canPlay(S, sel), mug = (id, cls = '') => `<span class="medal ${cls}">${face(FOES[id].art || id)}</span>`, who = {Y:() => mug(l[0]), N:() => mug(l[0], 'not'), B:() => l.map(id => mug(id)).join('')};
  redo($('rule'), E.rulings(S).map(k => { const [word, mean] = ruleWord(k), off = cut.includes(k); return `<button type="button" class="btn${off ? ' cut' : ''}" data-rule="${k}" ${can && !off ? '' : 'disabled'} aria-label="${word}, ${mean}${off ? ', 포스트잇이 지운 답' : ''}"><span class="mugs">${(who[k] || (() => mug(l.find(id => FOES[id].std === k))))()}</span><span lang="en">${esc(word)}</span>${PAIRS[S.stage].how && l.length > 1 ? `<small>${mean}</small>` : ""}</button>`; }).join(''));
}
$('rule').onclick = e => { const b = e.target.closest('[data-rule]'); if (b) rule(b.dataset.rule); };
async function rule(said){
  const c = onRule(); if (!c || busy || !E.canPlay(S, sel)) return; if (barred(c).includes(said)) return bump($('rule'), 'nudge');
  busy = true; introOff(); const q = QS[c.q], h = who || E.best(S, sel), card = held.get(c), one = standing().length < 2 && ruleAsk(), want = E.verdict(S, c.q), ok = said === want, hint = E.takeHint(S), n = S.stats, names = [want, said].map(k => ruleWord(k)[one ? 0 : 2]), p = {c:{...c}, h, card, res:{ok}, rule:1, hp:S.hp, block:S.fight.block};
  p.ev = E.judge(S, sel, h, said, {safe:hint?.safe || 0, sure:hint?.sure || 0}); n.rule = (n.rule || 0) + 1; n.ruleOk = (n.ruleOk || 0) + ok; save();
  if (ok){ const st = document.createElement('i'); st.className = 'seal-stamp seal-sm'; card?.append(st); sfx.stamp(); await wait(360); return after(p); }
  busy = false; pending = p; reveal(q, '불발', h, ruling(q, [[names[0], 'good', '정답'], [names[1], 'bad', '내가 고른 답']], one), false, '알겠어요');
}
// 판정을 틀림: 카드가 바스러지고, 잘못 본 쪽이 반격함
const NO_HIT = {safe:'재감사로 반격 없음', saved:'평가충당금이 반격을 막음', block0:'방패지기가 반격을 막아 카드를 돌려받음'};
async function rebuff({ev, c, h, hp, block, card}){
  const F = S.fight, was = hp, back = ev.filter(x => x.back), r = E.settle(S), log = [], none = ev.find(x => NO_HIT[x.t]), quick = back.length > 1, say = t => { if (t) log.push(t); logLine(log.slice(-2).join(', ').replace(/\.,/g, '.')); }, now = () => paint(F, hp, block);
  save(); busy = true; dealt = true; sel = -1; Scene.quiet(); introOff(); Scene.aimAll(false); $('team').querySelectorAll('.m-pct').forEach(x => x.remove()); toss(card, false); r ? stow() : hand(); now();
  say(line('miss')); if (none) say(NO_HIT[none.t]); fx(none ? '막아 냄' : '불발', 'miss'); await Scene.fizzle(h, {name:QS[c.q].t}); bark(h, 'wrong');
  for (const x of ev){
    const by = x.at !== undefined && foeOf(x.at).name;
    if (x.back) await Scene.foeHit(by, 1, x.n, p => { hp = x.me; block -= x.blocked; fx(x.n || '막음', x.n ? 'mine' : 'ok', p); x.n ? (sfx.hurt(), bump($('me'), 'hitme')) : sfx.block(); say(x.n ? `${by}의 반격 ${x.n}` : `${by}의 반격을 막음`); now(); }, {at:x.at, quick});
    else if (x.t === 'block'){ block += x.n; say(evText(x)); now(); } else if (x.t === 'energy') say(evText(x));
    else if (x.t === 'stand'){ hp = x.me; say(`체력 ${x.n}으로 버팀`); fx('버팀', 'ok', stageMid()); sfx.block(); now(); await wait(420); }
  }
  if (quick) await Scene.rest(); if (r){ await wait(700); return finish(r); }
  battle(); if (S.hp <= 15 && S.hp < was) bark(pickOne(S.party), 'low'); busy = false; coachDue();
}
function paintSound(){ document.querySelectorAll('[data-sound]').forEach(b => { b.innerHTML = eu(snd ? 'u-snd' : 'u-mute'); b.setAttribute('aria-label', snd ? '소리 끄기' : '소리 켜기'); }); }
document.addEventListener('click', e => { const b = e.target.closest('[data-sound]'); if (b){ snd = !snd; store.set('snd', snd); paintSound(); sfx.stamp(); } });
$('quit').onclick = () => { if (busy) return; introOff(); save(); hub(); };
function fx(txt, cls = '', p){ const d = document.createElement('div'); d.className = 'fx ' + cls; d.innerHTML = txt; d.setAttribute('aria-hidden', 'true'); if (p){ const s = cls.includes('sm') ? 34 : 60; d.style.setProperty('--fx', Math.max(s, Math.min($('foe').clientWidth - s, p.x)) + 'px'); d.style.setProperty('--fy', Math.max(cls.includes('big') ? 104 : s + 4, p.y - 22) + 'px'); } $('foe').append(d); setTimeout(() => d.remove(), 1300); }
function bump(el, c){ el.classList.remove(c); void el.offsetWidth; el.classList.add(c); setTimeout(() => el.classList.remove(c), 450); }
const wait = ms => new Promise(r => setTimeout(r, ms));
const LINE = {
  crit:['거짓의 급소를 꿰뚫었다.','한 획으로 끝장을 냈다.','고쳐 쓴 숫자가 드러났다.','지운 자국까지 보인다.'],
  kill:['또 하나가 종이로 돌아간다.','개장까지 한 걸음 더.','종이가 접히고 복도가 조용해진다.'],
  miss:['먹물만 번졌다.','메모가 손에서 바스러진다.','펜 끝이 헛돌았다.'],
  low:['형광등이 깜박인다. 물러설 곳은 없다.','손이 떨린다. 그래도 읽을 수는 있다.'],
  back:['묵은 빚 하나를 갚았다.','같은 자리에서 두 번 넘어지지 않는다.']
};
const line = k => pickOne(LINE[k]);
/* 일어난 일을 글로. 여러 적이 맞은 피해는 한 덩어리로 묶음 */
const hitSums = l => [...new Set(l.map(x => x.at))].map(i => l.filter(x => x.at === i).reduce((a, x) => a + x.n, 0)), oneOrAll = l => new Set(l).size < 2 ? l[0] : l.join('·');
const whose = x => `${FOES[V[x.at]?.id]?.name || '적'}`;
function evText(x){
  return {block:() => `방어 ${x.n}`, burn:() => `상각 ${x.n}`, mark:() => `받는 피해 ${x.n}% 증가`, cut:() => `적의 다음 공격 ${x.n} 감소`, heal:() => x.n ? `체력 ${x.n} 회복` : '', energy:() => `기력 ${x.n} 회복`, coin:() => x.back ? `잔돈 ${x.n} 되찾음` : `잔돈 ${x.n}`, down:() => `${whose(x)} 쓰러짐`, revive:() => `${whose(x)} 다시 일어남`,
    fizzle:() => line('miss'), saved:() => '평가충당금이 저주를 막음', safe:() => '재감사로 저주 없음', block0:() => '방패지기가 막아 카드를 돌려받음', curse:() => `저주 카드 추가: ${CARDS[x.c].name}`, lift:() => (x.n === 0 ? '해제할 저주 없음' : '저주 해제') + (x.heal ? `, 체력 ${x.heal} 회복` : ''), stay:() => '저주가 풀리지 않음', echo:() => '한 번 더 발동', draw:() => `카드 ${x.n}장 뽑음`, weak:() => `적의 다음 공격 ${x.n}% 감소`, buff:() => x.text, rage:() => x.text, grow:() => x.text || `공격력 ${x.n} 증가`, star:() => `${CARDS[x.c].name} 별 ${x.n}개`}[x.t]?.() || '';
}
function tale(ev){                                                   // 한 동작에서 일어난 일을 한 줄로
  const hit = ev.filter(x => x.t === 'hit'), again = hit.filter(x => x.echo), sp = ev.filter(x => x.t === 'splash'), out = [], burn = ev.filter(x => x.t === 'burn');
  if (hit.length) out.push(`${hit[0].crit ? line('crit') + ' ' : ''}피해 ${oneOrAll(hitSums(hit.filter(x => !x.echo)))}`); if (sp.length) out.push(`다른 적에게 피해 ${oneOrAll(hitSums(sp))}`); if (burn.length) out.push(`상각 ${oneOrAll(hitSums(burn))}`);
  const down = ev.filter(x => x.t === 'down').length; for (const x of ev) if (!['hit','splash','burn'].includes(x.t) && !(x.t === 'down' && down > 1)) out.push(x.t === 'echo' && again.length ? `한 번 더 발동해 피해 ${oneOrAll(hitSums(again))}` : evText(x)); if (down > 1) out.push(`적 ${down}마리 쓰러짐`); return out.filter(Boolean).join(', ').replace(/\.,/g, '.');
}
// 일어난 일 하나를 화면의 적 상태에 반영
function reflect(x, F){
  const f = V[x.at]; if (x.t === 'call'){ V[x.to] = {...F.foes[x.to], ehp:F.foes[x.to].emax, burn:0, str:0, mark:0, eblock:0, mv:null}; return; } if (!f) return;
  if (x.hp !== undefined) f.ehp = x.hp; if (x.raw > x.n) f.eblock = Math.max(0, f.eblock - x.raw + x.n);
  if (x.t === 'burn') f.burn += x.n; if (x.t === 'mark') f.mark = x.n / 100; if (x.t === 'guard') f.eblock = x.n; if (x.t === 'grow') f.str += x.n; if (x.t === 'rage'){ f.str += 3; f.eblock += 8; }
  if (x.t === 'down'){ f.ehp = f.burn = f.mark = f.eblock = 0; f.mv = null; }
}
const later = x => x.t === 'revive' || x.t === 'rage' || !!x.bond, small = n => solo() ? '' : ' sm', atsOf = l => [...new Set(l.map(x => x.at))], felled = l => atsOf(l.filter(x => x.t === 'down' || x.t === 'revive'));
// 다시 일어나기, 짝을 잃은 분노, 체력이 절반일 때의 분노
async function aftermath(l, F){
  for (const x of l){
    if (later(x)){ reflect(x, F); foeDraw(); }
    if (x.t === 'revive'){ logLine(evText(x)); sfx.block(); await Scene.rise(x.at); }
    else if (later(x)){ Scene.growl(x.at); fx('분노', 'mine' + small(), Scene.spot(x.at, .4)); logLine(`${x.text}, 공격력 ${x.n || 3} 증가`); await wait(solo() ? 620 : 460); }
  }
}
/* 기술·소모품 연출. 피해가 있으면 타격, 없으면 보조 */
const BLOW = {stoker:'furnace', scale:'weigh', sweeper:'wash'}, HITS = {sweeper:'broom', cook:'ladle', guard:'baton', changer:'toss', tailor:'snip', winder:'gear'};
async function cast(h, name, ev){
  busy = true; const F = S.fight, hp = S.hp, r = E.settle(S), won = r && r !== 'lose', hit = ev.filter(x => x.t === 'hit'), ats = atsOf(hit), n = Math.max(0, ...hit.map(x => x.n)), lit = ev.find(x => x.t === 'mark'), act = h || S.party[0], words = tale(ev); save(); sel = -1; dealt = true; Scene.quiet(); introOff(); Scene.aimAll(false); if ($('battle').classList.contains('judge')){ ruleRow(null); redo($('info'), ''); }
  const done = () => { ev.forEach(x => later(x) || reflect(x, F)); foeDraw(); paint(F, hp); }; logLine(words || name);
  if (n) await Scene.strike(act, BLOW[h] || 'fire', {crit:n > 24, name, at:ats[0], all:ats.length > 1 ? ats : null, down:won ? [] : felled(ev)}, (p, ps) => { ats.forEach((i, k) => { const m = hit.filter(x => x.at === i).reduce((a, x) => a + x.n, 0); fx(m || '막힘', (n > 24 && ats.length < 2 ? 'big' : '') + (ats.length > 1 ? ' sm' : ''), ps[k]); }); sfx.crit(); done(); });
  else if (lit) await Scene.lamp(act, lit.at, {name}, p => { fx(`피해 +${lit.n}%`, 'ok', p); sfx.block(); done(); });
  else {
    const of = t => ev.find(x => x.t === t && x.n > (t === 'block' ? 3 : 0)), b = of('block'), l = of('heal'), k = of('weak') || of('cut'), e = of('energy'), d = of('draw');
    await Scene.support(act, {name, guard:!!b, heal:!!l}, () => { fx(b ? `방어 ${b.n}` : l ? `회복 ${l.n}` : k ? `적 공격 −${k.n}${k.t === 'weak' ? '%' : ''}` : e ? `기력 +${e.n}` : d ? `카드 ${d.n}장` : '발동', 'ok', stageMid()); sfx.block(); done(); });
  }
  if (r) return finish(r); await aftermath(ev, F);
  battle(); busy = false;
}
const toss = (b, ok) => { if (!b?.isConnected) return; b.classList.add('gone', ok ? 'play' : 'fail'); setTimeout(() => b.remove(), ok ? 220 : 420); };   // 낸 카드가 적에게 날아가거나 바스러짐
async function after(p){
  if (p.rule && !p.res.ok) return rebuff(p);
  const {ev, c, res, h, old, card} = p, F = S.fight, hp = S.hp, r = E.settle(S), won = r && r !== 'lose', has = t => ev.find(x => x.t === t), d = CARDS[c.c], name = p.rule ? QS[c.q].t : d.name; save(); busy = true; dealt = true; sel = -1; Scene.quiet(); introOff(); Scene.aimAll(false); $('team').querySelectorAll('.m-pct').forEach(x => x.remove()); toss(card, res.ok); r ? stow() : hand();
  // 셈술사의 재발동은 앞뒤로 나눠 보여 줌. side는 카드 공격이 아닌 피해(유물, 전설 장비)
  const cut = ev.findIndex(x => x.t === 'echo'), A = cut < 0 ? ev : ev.slice(0, cut), B = cut < 0 ? [] : ev.slice(cut), hit = l => l.filter(x => x.t === 'hit' && !x.side), spl = l => l.filter(x => x.t === 'splash'), sum = (l, i) => l.filter(x => x.at === i).reduce((a, x) => a + x.n, 0);
  const put = l => { l.forEach(x => later(x) || reflect(x, F)); foeDraw(); paint(F, hp); }, words = p.rule ? /^.*?요\.|.+/.exec(QS[c.q].fix)[0] : (old && res.ok ? line('back') + ' ' : '') + tale(ev), say = () => logLine(words), dead = (l, i) => won ? [] : felled(l).filter(x => i.includes(x));
  // 곁들인 피해와 재발동처럼 제자리에서 맞는 적
  const near = async (l, hits, cls = '') => { const ats = atsOf(hits); if (ats.length) await Scene.splash(ats, dead(l, ats), (i, p) => { fx(sum(hits, i) || '막힘', 'sm ' + cls, p); if (i === ats[0]){ sfx.hit(); put(l); } }); else put(l); };
  if (c.curse){ say(); paint(F, hp); await Scene.lift(!!has('lift')); const s = ev.filter(x => x.t === 'hit'); if (s.length) await near(ev, s); }
  else if (has('fizzle')){ say(); paint(F, hp); fx(has('block0') ? '막아 냄' : '불발', 'miss'); await Scene.fizzle(h, {name, curse:!!has('curse')}); bark(h, 'wrong'); }
  else if (hit(A).length){
    const H = hit(A), ats = atsOf(H), crit = H[0].crit, all = ats.length > 1, mine = A.filter(x => !(spl(A).length && x.at !== undefined && !ats.includes(x.at))), rest = A.filter(x => !mine.includes(x)), H2 = hit(B), here = H2.length && !all && !felled(A).includes(ats[0]) && atsOf(H2).join() === ats.join() && !spl(B).length;
    await Scene.strike(h, d.pierce ? 'pierce' : HEROES[h].hit === 'fire' && d.over ? 'coins' : HITS[h] || HEROES[h].hit, {crit, weak:!!res.half, name, at:ats[0], all:all ? ats : null, echo:here, down:dead(here ? ev : A, ats)}, (p, ps) => {
      ats.forEach((i, k) => { const n = sum(H, i) || '막힘'; fx(crit && !all ? `<small>치명타</small>${n}` : n, crit ? all ? 'big sm' : 'big' : all ? 'sm' : '', ps[k]); }); crit ? sfx.crit() : sfx.hit(); put(mine); say();
      if (here) setTimeout(() => { FX.hit('fire', p, {weak:1}); fx(`<small>한 번 더</small>${sum(H2, ats[0])}`, '', {x:p.x - 40, y:p.y + 60}); sfx.hit(); put(B); }, 260);
    });
    if (spl(A).length) await near(rest, spl(A)); if (!won) await aftermath(A, F);
    if (B.length && !here){ const s = [...H2, ...spl(B)]; await near(B, s, 'echo'); if (!won) await aftermath(B, F); } else if (here && !won) await aftermath(B, F);
    if (!r && crit) bark(h, 'crit');
  } else { await Scene.support(h, {name, guard:!!has('block'), heal:!!has('heal')?.n}, () => { const b = has('block'); fx(b ? `방어 ${ev.filter(x => x.t === 'block').reduce((a, x) => a + x.n, 0)}` : '발동', 'ok', stageMid()); sfx.block(); put(ev); say(); }); if (!won) await aftermath(ev, F); }
  if (r) return finish(r);
  battle(); busy = false; coachDue();
}
/* 턴 넘기기. 적이 여럿이면 한 마리에 0.45초 안팎으로 짧게 이어 감 */
$('end').onclick = async () => {
  if (busy) return; busy = true; sel = -1; who = null; Scene.quiet(); introOff(); Scene.aimAll(false); team();      // 전투가 이 턴에 끝나면 S.fight가 사라지므로 먼저 그림
  const F = S.fight, hp0 = S.hp; let h = hp0, b = F.block; const ev = E.endTurn(S), r = E.settle(S), won = r && r !== 'lose', log = []; save();
  const say = x => { if (x) log.push(x); logLine(log.slice(-3).join(', ')); }, now = () => { foeDraw(); paint(F, h, b); }, W = () => $('foe').clientWidth, HH = () => $('foe').clientHeight, us = () => ({x:W() * .28, y:HH() * .62});
  stow(); redo($('info'), ''); now(); banner('적의 차례', 'foe');
  const own = /^(down|revive|coin|energy|block|heal|burn|rage)$/, last = ev.map(x => x.t).lastIndexOf('burnhit'); let i = 0;
  const side = x => { if (x.t === 'cursehit'){ h = x.me; if (!x.n) return 0; say(`저주 피해 ${x.n}`); fx(x.n, 'mine', us()); sfx.hurt(); now(); return Scene.lift(false); } if (x.t === 'block'){ b += x.n; say(`방어 ${x.n}`); now(); } if (x.t === 'carry') say(`남은 기력 ${x.n}을 다음 턴으로 넘김`); if (x.t === 'charge') say(`세 사람 기술 충전 ${x.n}칸`); if (x.t === 'stand'){ h = x.me; say(`체력 ${x.n}으로 버팀`); fx('버팀', 'ok', us()); sfx.block(); now(); return wait(420); } if (x.t === 'late'){ V.forEach(f => { if (f.ehp > 0) f.str += x.n; }); say(`개장이 가까워져 공격력 ${x.n} 증가`); now(); } if (x.t === 'skip'){ say('시계가 멈춰 적의 차례를 건너뜀'); return wait(500); } return 0; };
  for (; i < ev.length && ev[i].t !== 'burnhit' && !(ev[i].at >= 0); i++) await side(ev[i]);
  if (last >= i){                                                      // 상각: 모두 한꺼번에
    let j = last + 1; while (j < ev.length && (own.test(ev[j].t) || ev[j].bond)) j++; const l = ev.slice(i, j), hits = l.filter(x => x.t === 'burnhit'); i = j;
    await Scene.burn((p, k) => { fx(hits.filter(x => x.at === k).reduce((a, x) => a + x.n, 0), small().trim(), p); if (k === hits[0].at){ sfx.hit(); say(`상각 피해 ${oneOrAll(hitSums(hits))}`); l.forEach(x => { if (!later(x)) reflect(x, F); if (x.t === 'block') b += x.n; if (!['burnhit','burn'].includes(x.t) && !later(x)) say(evText(x)); }); now(); } }, 'fire', atsOf(hits));
    if (!won){ if (felled(l).length) await Scene.drop(felled(l)); await aftermath(l, F); }
  }
  const turns = []; for (; i < ev.length; i++){ const x = ev[i], t = turns[turns.length - 1], a = /^(foe|guard|grow|steal|call|tire|jam|curse)$/.test(x.t) && !x.bond ? x.at : -1; a >= 0 && t?.at !== a ? turns.push({at:a, l:[x]}) : t ? t.l.push(x) : turns.push({at:-1, l:[x]}); }
  const quick = V.filter(f => f.ehp > 0).length > 1;
  for (const t of turns){
    if (quick) $('foe').querySelectorAll('.fx').forEach(d => d.classList.add('bye'));
    const f = V[t.at], hit = t.l.find(x => x.t === 'foe'); if (f){ f.eblock = 0; f.mv = null; foeDraw(); }
    if (hit) await Scene.foeHit(foeOf(t.at).name, hit.times || 1, hit.n, p => { h = hit.me; b = Math.max(0, b - hit.blocked); fx(hit.n || '막음', hit.n ? 'mine' : 'ok', p); hit.n ? (sfx.hurt(), bump($('me'), 'hitme')) : sfx.block(); say(hit.n ? `피해 ${hit.n} 받음` : `피해 ${hit.blocked} 막음`); now(); }, {at:t.at, quick});
    else if (f && quick) Scene.nod(t.at, t.l.some(x => x.t === 'guard'));
    for (const x of t.l){
      const where = () => Scene.spot(x.at, .4), sm = small(), pause = quick ? 0 : 480;
      if (x.t === 'foe') continue;
      if (x.t === 'counter'){ await Scene.burn(p => { reflect(x, F); fx(x.n, sm.trim(), p); sfx.hit(); say(`적에게 돌려준 피해 ${x.n}`); now(); }, 'weigh', [x.at]); if (!won && felled(t.l).includes(x.at)) await Scene.drop([x.at]); }
      else if (x.t === 'drain'){ reflect(x, F); Scene.sip(x.at); fx(`+${x.n}`, 'heal' + sm, where()); say(`적이 체력 ${x.n} 회복`); now(); await wait(pause); }
      else if (x.t === 'steal'){ Scene.grab(x.at); fx(`잔돈 −${x.n}`, 'mine sm', us()); say(`잔돈 ${x.n}을 도둑맞음`); await wait(pause); }
      else if (x.t === 'guard'){ reflect(x, F); say(`${foeOf(x.at).name} 방어 ${x.n}`); now(); if (!quick){ Scene.nod(x.at, 1); await wait(420); } }
      else if (x.t === 'grow' && !x.bond){ reflect(x, F); if (!quick) Scene.growl(x.at); say(`공격력 ${x.n} 증가`); now(); await wait(pause); }
      else if (x.t === 'call'){ reflect(x, F); if (quick) await wait(260); say(`${FOES[x.id].name} 나타남`); await Scene.rest(); Scene.foes(V.map(v => ({id:v.id, out:!(v.ehp > 0)})), vAt); foeRow(); await Scene.join(x.to); }
      else if (x.t === 'tire' || x.t === 'jam'){ if (!quick) Scene.growl(x.at); say(x.t === 'tire' ? `자료 요구에 시달려 기력 ${x.n} 감소` : `서류가 밀려 뽑는 카드 ${x.n}장 감소`); await wait(pause); }
      else if (x.t === 'curse'){ quick ? FX.smoke(us().x, HH() * .62, W() * .16, 14, '#6d2b6b') : Scene.lift(false); say(`저주 카드 추가: ${CARDS[x.c].name}`); await wait(pause); }
      else if (x.at === undefined) await side(x); else if (!later(x) && x.t !== 'grow'){ reflect(x, F); say(evText(x)); now(); }
    }
    if (f && quick && !hit) await wait(430); if (!won) await aftermath(t.l, F);
  }
  if (quick) await Scene.rest();
  if (r){ if (r === 'lose') await wait(700); return finish(r); }
  if (S.hp <= 15 && S.hp < hp0){ logLine(line('low')); } dealt = false; battle(); banner('내 차례'); if (S.hp <= 15 && S.hp < hp0) bark(pickOne(S.party), 'low'); busy = false; setTimeout(coachDue, 700);
};
async function finish(r){
  if (r !== 'lose'){ logLine(line('kill')); sfx.die(); const said = bark(pickOne(S.party), 'win'); await Scene.die(r === 'clear', V.map((_, i) => i)); if (said) await wait(450); sfx.win(); }
  busy = false; logLine(''); Scene.quiet(); dealt = false; save(); route();
}

/* 문제. S.open.at 이 'event'이면 사건 문제 */
const isAns = (q, k) => k === q.a;
/* 푸는 데 걸린 시간. 앱이 뒤로 가 있던 동안은 세지 않음. 시간이 위력에 들어가는 사람이 풀면 남은 초를 보여 줌 */
let openAt = 0, ticking = 0;
const spent = () => ((S?.open?.ms || 0) + (openAt ? Date.now() - openAt : 0)) / 1000;
function clock(on){
  if (openAt && S?.open) S.open.ms = (S.open.ms || 0) + Date.now() - openAt; clearInterval(ticking); openAt = on && S?.open && !document.hidden ? Date.now() : 0;
  if (!openAt || S.open.at || S.open.fast !== undefined || S.fight.hand[S.open.i].curse || !(S.open.h === 'winder' || E.squad(S).combo.includes('ontime'))) return;
  const b = document.createElement('span'); b.className = 'left'; b.innerHTML = '<i></i><b></b>'; $('stake').querySelector('.left')?.remove(); $('stake').append(b); const fuse = b.firstChild, num = b.lastChild, from = QUICK - spent();
  const draw = () => { const n = Math.ceil(QUICK - spent()); num.textContent = n > 0 ? `${n}초` : `${QUICK}초 지남`; b.classList.toggle('late', n <= 0); if (n <= 0) clearInterval(ticking); }; draw(); if (from <= 0) return; ticking = setInterval(draw, 500);
  fuse.style.transform = `scaleX(${from / QUICK})`; void fuse.offsetWidth; fuse.style.transition = `transform ${from}s linear`; fuse.style.transform = 'scaleX(0)';
}
document.addEventListener('visibilitychange', () => { if (!S?.open || $('sheet').hidden) return; clock(!document.hidden); if (document.hidden) save(); });
function begin(){
  if (busy || !E.canPlay(S, sel) || onRule()) return; const c = S.fight.hand[sel], q = QS[c.q], h = E.takeHint(S), cut = h && q.kind !== 'num' ? E.shuffle(OPTS.filter(k => !isAns(q, k))).slice(0, h.n) : [];
  Scene.quiet(); introOff(); S.open = {i:sel, h:who || E.best(S, sel), order:q.kind === 'text' ? E.shuffle([...OPTS]) : OPTS, stage:'ask', half:0, expr:'', tape:[], cut, first:!!h && q.kind === 'num', safe:h?.safe || 0, sure:h?.sure || 0, ms:0}; save(); ask();
}
// 종이의 내용이 바뀐 때. 두 번 누른 손가락이 막 바뀐 화면의 보기나 단추를 누르지 않게 0.4초 동안 넘김
let turned = 0; const early = e => e.isTrusted && performance.now() - turned < 400;
const curQ = () => QS[S.open.at === 'event' ? S.open.q : S.fight.hand[S.open.i].q];
function head(q, stake, h){
  turned = performance.now(); $('sheet').hidden = false; $('app').inert = true; document.body.style.overflow = 'hidden'; $('sheetTitle').innerHTML = eng(topic(q)); $('stake').innerHTML = stake; document.querySelector('.seal-stamp')?.remove();
  $('sheetArt').innerHTML = cardPic(q.card, 'i', ''); $('sheetWho').innerHTML = h ? `<span class="medal on">${face(h)}</span>` : '';
}
/* 질문에 딸린 자료: 글과 표. 숫자가 절반 넘는 열은 머리글까지 오른쪽, 나머지 열은 왼쪽 */
const figure = s => /^[−–-]?[($]*[−–-]?[\d.,]+\)?\s*(%|x|days?)?\)?$/i.test(String(s).trim()), blank = s => /^(|[−–-]|n\/a)$/i.test(String(s).trim());
function sheetTab(t){
  const n = Math.max(...t.rows.map(r => r.length)), num = Array.from({length:n}, (_, k) => { const l = t.rows.map(r => r[k] ?? '').filter(x => !blank(x)); return l.length > 0 && l.filter(figure).length * 2 > l.length; }), c = k => num[k] ? ' class="n"' : '';
  const cut = x => en(x).replace(/([a-z])\/(?=[a-z])/gi, '$1/<wbr>'), top = x => x.length > 10 ? cut(x) : `<span class="nb">${esc(x)}</span>`;   // "Firm P"처럼 짧은 머리글은 두 줄로 가르지 않음. 긴 항목은 빗금 뒤에서 줄을 바꿀 수 있음
  return `<div class="tab" lang="en"><table><caption>${en(t.cap || '')}</caption>${t.head ? `<thead><tr>${t.head.map((x, k) => x ? `<th scope="col"${c(k)}>${top(x)}</th>` : '<td></td>').join('')}</tr></thead>` : ''}<tbody>${t.rows.map(r => `<tr>${r.map((x, k) => k || num[0] ? `<td${c(k)}>${cut(x)}</td>` : `<th scope="row">${cut(x)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const given = q => `${q.passage ? `<div class="pass" lang="en">${q.passage.map(p => `<p>${en(p)}</p>`).join('')}</div>` : ''}${q.tab ? sheetTab(q.tab) : ''}`;
const STDS = {pro1:'I: Professionalism', pro2:'I: Professionalism', mktin:'II: Integrity of Capital Markets', cli1:'III: Duties to Clients', cli2:'III: Duties to Clients', empl:'IV: Duties to Employers', anal:'V: Investment Analysis, Recommendations, and Actions', confl:'VI: Conflicts of Interest', resp:'VII: Responsibilities as a CFA Institute Member or CFA Candidate'};
const from = q => { const r = q.s.split('-')[0]; return r === '91' && STDS[q.card] ? 'Guidance for Standard ' + STDS[q.card] : READS[r] || ''; };      // 문항이 나온 Reading 이름. 2027년부터 Guidance for Standards는 Standard마다 Reading이 따로 있음
// 질문의 마지막 세 낱말("is closest to:")은 붙여 두어 끝줄에 한두 낱말만 남지 않게 함
const quest = q => { const w = en(q.q).split(' '), n = [3, 2].find(n => w.length > n * 2 && w.slice(-n).join(' ').replace(/&\w+;/g, '&').replace(/[\u200b\u2060]/g, '').length <= 24); return `<p class="q" lang="en">${(n ? w.slice(0, -n).join(' ') + ' ' + w.slice(-n).join('\u00a0') : w.join(' ')).replace(/\bleast[ \u00a0](?:accurate|likely|appropriate)\b/g, '<u>$&</u>')}</p>`; };
const noteUrl = k => SECS[k] && `${NOTE_URL}${k.split('-')[0]}/${SECS[k][0]}`;      // 요약노트의 해당 절. 노트에 없는 N- 절은 undefined
const body = (q, again) => `${!again && noteUrl(q.s) && !/^N-/.test(q.s) ? '<button type="button" class="to-note" data-note>개념 보기</button>' : ''}<p class="src"><span lang="en">${esc(from(q))}</span>${!again && prog[q.id]?.last === 'wrong' ? ' <b>틀렸던 문제</b>' : ''}</p>${quest(q)}${given(q)}`;
// 카드 머리의 위력. 보기를 보고 풀거나 개념을 먼저 보면 줄어든 값
const stakeOf = () => { const o = S.open, c = o.at ? null : S.fight.hand[o.i]; return !c ? EVENTS[S.event.id].name : c.curse ? '맞히면 저주 해제' : `${effIcons(c).map(([k, n]) => `<span>${eu(k)}${n}</span>`).join('')}<span>위력 ${pct(E.power(S, o.h, c, E.squad(S)) * (o.half || o.note ? E.halfMul(S, o.h) : 1))}</span>`; };
// 풀기 전에 요약노트를 엶. 카드로 싸우는 문제는 처음 한 번 위력이 줄어든다고 알리고, 저주와 사건 문제는 바로 엶
function openNote(){
  const o = S.open, q = curQ(), go = () => window.open(noteUrl(q.s), '_blank', 'noopener'); if (o.at || o.note || o.half || S.fight.hand[o.i].curse) return go();
  pop('개념 보기', `<p>${lines(`요약노트에서 이 문제의 개념을 읽고 와서 풀어요. 대신 이 카드의 위력이 원래의 ${pct(E.halfMul(S, o.h))}로 줄어요.`)}</p>`, '노트 열기', () => { o.note = 1; save(); $('stake').innerHTML = stakeOf(); go(); }, '그냥 풀기');
}
function ask(){
  const o = S.open, q = curQ(), c = o.at ? null : S.fight.hand[o.i]; if (o.stage === 'spot') return spot();
  head(q, stakeOf(), o.h); clock(true);
  const typed = q.kind === 'num' && !o.half;
  $('sheetBody').innerHTML = body(q) + (o.first || (q.kind === 'num' && o.half) ? `<div class="why"><h3>첫걸음</h3>${esc(q.hint)}</div>` : '') + (typed ? '' : `<div class="opts">${o.order.map((k, i) => `<button type="button" class="opt" data-k="${k}" ${o.cut?.includes(k) ? 'disabled' : ''}><span class="k">${ABC[i]}</span><span lang="en">${en(q.o[k])}</span></button>`).join('')}</div>`);
  $('sheetBody').scrollTop = 0; $('sheetFoot').hidden = !typed; $('sheetFoot').innerHTML = ''; ba.clear(); if (typed){ if (plainNum(o.expr)) ba.put(+o.expr.replace('−', '-')); else o.expr = ''; const b = $('sheetBody'); pad(true); if (b.scrollHeight > b.clientHeight + 1) pad(false); } peek(); $('sheetTitle').focus({preventScroll:true});
}
/* 보기가 화면 아래로 밀려난 긴 문제: 종이 끝에 보기로 내려가는 단추를 둠 */
function peek(){
  const b = $('sheetBody'), o = b.querySelector('button.opt, button.seg'), far = !!o && !$('sheet').hidden && o.getBoundingClientRect().top > b.getBoundingClientRect().bottom - 34; let t = b.parentNode.querySelector('.more-down');
  if (far && !t){ t = document.createElement('button'); t.type = 'button'; t.className = 'more-down'; t.innerHTML = `보기로 가기${eu('u-next')}`; t.onclick = () => { const v = b.querySelector('button.opt, button.seg'); b.scrollTo({top:b.scrollTop + v.getBoundingClientRect().top - b.getBoundingClientRect().top - Math.max(20, b.clientHeight - (b.lastElementChild.getBoundingClientRect().height + 34)), behavior:calm() ? 'auto' : 'smooth'}); }; b.after(t); } else if (!far) t?.remove();
}
$('sheetBody').addEventListener('scroll', peek, {passive:true});
/* 숫자를 다듬는 도움 함수. 값은 유효숫자 12자리까지 씀 */
function inPlain(v){ v = +v.toPrecision(12); return !isFinite(v) || Math.abs(v) >= 1e15 ? null : (/e/.test(v) ? v.toFixed(18).replace(/\.?0+$/, '') : String(v)).replace(/^-0?$/, '0').replace('-', '−'); }
/* 직접 입력 채점: 입력값을 문항이 정한 소수 자리(dp)로 반올림해 견줌. 글자에 자릿수를 붙여 반올림해야 1.005 같은 값이 어긋나지 않음 */
const roundTo = (x, d = 0) => +(Math.round(+`${x}e${d}`) + `e-${d}`), sameNum = (q, a, b) => roundTo(a, q.dp) === roundTo(b, q.dp);
const optNum = s => +String(s).replace(/[−–]/g, '-').replace(/[^\d.-]/g, '');      // 보기의 숫자만. "$147 million"은 147
// 중간 값을 반올림해 마지막 자리가 1만 어긋난 답(8.00에 7.99). 정답의 0.25% 안이고 어느 틀린 보기보다 정답에 가까울 때만
function nearNum(q, x){ const a = roundTo(x, q.dp), off = v => Math.abs(a - v), gap = off(q.num); return !sameNum(q, x, q.num) && gap <= Math.min(10 ** -(q.dp || 0), Math.abs(q.num) * .0025) + 1e-9 && OPTS.every(k => isAns(q, k) || off(optNum(q.o[k])) > gap); }
/* 답의 단위가 %인데 계산기에 나온 0.12를 그대로 냈으면 12%로 봄. bp도 같음. 단위를 바꾼 값이 세 보기 가운데 하나일 때만이고, 낸 값 그대로 보기에 있으면 바꾸지 않음 */
const inUnit = (q, x) => { const hit = v => nearNum(q, v) || OPTS.some(k => sameNum(q, v, isAns(q, k) ? q.num : optNum(q.o[k]))); return hit(+x) ? +x : ({'%':[100], bp:[100, 1e4]}[q.unit] || []).map(m => +(x * m).toPrecision(12)).find(hit) ?? +x; };
// 계산기의 PV, PMT는 나간 돈이면 음수로 나옴. 답은 모두 크기를 묻는 양수라 부호를 떼고 봄. 음수 보기에 있는 값이면 그대로 둠
const noSign = (q, x) => x < 0 && !OPTS.some(k => sameNum(q, x, optNum(q.o[k]))) ? -x : x;
const numText = q => Number(q.num).toLocaleString('ko-KR', {minimumFractionDigits:q.dp || 0, maximumFractionDigits:6}) + (q.unit || '');
const DIGIT = ['', '첫째', '둘째', '셋째', '넷째'];
/* 자판. 시험장에 들고 가는 BA II Plus와 단추 자리와 누르는 순서가 같음. 셈은 ba2.js가 함. 긴 질문은 자판을 접고 넓게 읽음
   설정(소수 자리, 셈 순서, P/Y, C/Y, BGN)은 기기에 남기고, 작업표에 넣은 값은 실제 계산기처럼 다음 문제에도 남으므로 2ND CLR TVM으로 지우고 씀 */
const ba = BA2(store.get('calc', {}) || {}), KEYS = 'CPT ENTER ↑ ↓ ON|OFF 2ND CF NPV IRR → N I/Y PV PMT FV % √x x2 1/x ÷ INV ( ) yx × LN 7 8 9 − STO 4 5 6 + RCL 1 2 3 = CE/C 0 . +/−'.split(' ');
const FACE2 = {x2:'<i>x</i><sup>2</sup>', yx:'<i>y</i><sup><i>x</i></sup>', ex:'e<sup><i>x</i></sup>', '√x':'√<i>x</i>', '1/x':'1/<i>x</i>', 'x!':'<i>x</i>!', 'ON|OFF':'ON/OFF'};
const KEY_SAY = {'↑':'위', '↓':'아래', '→':'한 글자 지우기', x2:'제곱', yx:'거듭제곱', '√x':'제곱근', '1/x':'역수', '+/−':'부호 바꾸기', 'ON|OFF':'자판 접기', '2ND':'둘째 기능', '(':'괄호 열기', ')':'괄호 닫기', 'CE/C':'지우기'};
// 누르는 순서를 단추 모양으로. 2ND 다음 단추는 둘째 기능 이름으로 보여 줌
const caps = s => { let two = false; return s.split(' ').map(k => { const n = two ? ba.SEC[k] : k, c = two ? 'two' : k === '2ND' ? 'sec' : ''; two = k === '2ND'; return /^[\d.]+$/.test(k) && !c ? `<span class="cn">${k}</span>` : `<kbd class="${c}">${FACE2[n] || n}</kbd>`; }).join(' '); };
const keysOf = q => CALC[q.id] ? `<h3>BA II Plus로 풀기</h3><ol class="caps">${CALC[q.id].map(s => `<li>${caps(s)}</li>`).join('')}</ol>` : '';
const HOW = [['새 문제를 풀기 전', '2ND FV', '앞 문제의 값을 지워요. CF와 DATA 안에서는 아래 순서로 지워요.', '2ND CE/C'], ['채권 가격, 대출, 연금', '6 N 3 I/Y 4 PMT 100 FV CPT PV', '숫자를 먼저 누르고 단추를 눌러 넣어요. 구할 값은 CPT 다음에 눌러요.'], ['나간 돈은 음수', '1000 +/− PV', '답이 음수로 나와도 그대로 제출하세요. 크기만 봐요.'], ['NPV와 IRR', 'CF 500 +/− ENTER ↓ 300 ENTER ↓ ↓ 400 ENTER', '첫 금액이 CFo예요. F는 같은 금액이 이어지는 횟수라 한 번이면 넘어가요.', 'NPV 8 ENTER ↓ CPT', 'IRR CPT'], ['평균과 표준편차', '2ND 7 12 ENTER ↓ ↓ 8 ENTER', '값을 다 넣은 뒤 STAT에서 아래로 내려가며 읽어요. Sx가 표본표준편차예요.', '2ND 8 ↓ ↓ ↓'], ['셈은 누른 차례대로', '2 + 3 × 4 =', '14가 아니라 20이 나와요. 곱셈을 먼저 하려면 괄호를 쓰세요.']];
const howTo = () => pop('BA II Plus 쓰는 법', `<div class="how">${HOW.map(([t, ...l]) => `<h3>${t}</h3>${l.map(s => /[가-힣]/.test(s) ? `<p>${esc(s)}</p>` : `<p class="caps">${caps(s)}</p>`).join('')}`).join('')}<h3>내 계산기를 쓸 때</h3><p>게임은 P/Y 1, 소수 4자리로 맞춰 뒀어요. P/Y가 12로 되어 있는 기기도 있으니 시험 전에 똑같이 바꿔 두세요.</p><p class="caps">${caps('2ND I/Y 1 ENTER')}</p><p class="caps">${caps('2ND . 4 ENTER')}</p></div>`);
let padOpen = false; const plainNum = x => /^−?\d+(\.\d+)?$/.test(x);
const keyCls = k => /^[\d.]$|^\+\/−$/.test(k) ? 'dg' : k === '2ND' ? 'sec' : k === '=' ? 'eq' : /^(N|I\/Y|PV|PMT|FV)$/.test(k) ? 'tv' : '';
function pad(open = padOpen){
  const o = S.open, f = $('sheetFoot'), v = ba.view(), sum = !v.err && ba.pending, ready = !sum && o.expr !== '', {unit:u = '', dp = 0} = curQ(); padOpen = open;
  if (!f.querySelector('.lcd')) f.innerHTML = `<button type="button" class="lcd" data-lcd aria-controls="keys"></button><p class="sr" aria-live="polite"></p>
    <div id="keys"><div class="keys" role="group" aria-label="BA II Plus 자판">${KEYS.map(k => { const s = ba.SEC[k]; return `<button type="button" data-p="${k}" class="${keyCls(k)}" aria-label="${KEY_SAY[k] || k}${s ? `, 둘째 기능 ${s}` : ''}"><small>${s ? FACE2[s] || s : ''}</small><b>${FACE2[k] || k}</b></button>`; }).join('')}</div></div>
    <div class="pad-act"><button type="button" class="btn how-b" data-how aria-label="BA II Plus 쓰는 법">?</button><button type="button" class="btn" data-half>보기 보고 풀기${o.at || S.fight.hand[o.i].curse ? '' : `<small>위력 ${pct(E.halfMul(S, o.h))}</small>`}</button><button type="button" class="btn primary" data-submit>제출</button></div>`;
  const lcd = f.querySelector('.lcd'), was = lcd.dataset.say, x = Math.abs(+o.expr.replace('−', '-')), mark = ready && u === '%' && x > 0 && x < 1 ? `= ${roundTo(x * 100, dp + 2)}%` : '';      // 0.12를 %로 읽으면 얼마인지. %가 단위인 답은 모두 1 이상
  const ask = `${dp ? `소수 ${DIGIT[dp]} 자리까지` : '답을 숫자로'} 적어요.${u ? ` 단위는 ${iya(u)}.` : ''}`, blank = !open && ba.idle, say = blank ? '눌러서 ' + ask : `${v.lab} ${v.text} ${mark || u}`.trim();
  lcd.innerHTML = `${blank ? `<span class="lcd-ask">${lines(say)}</span>` : `<span class="lcd-in"><span class="lcd-top"><span class="ind">${v.ind.map(t => `<i>${t}</i>`).join('')}</span><span class="to">${mark || (dp ? `소수 ${dp}자리` : '') + (u ? `${dp ? ', ' : '단위 '}${u}` : '')}</span></span><span class="lcd-main"><span class="lab">${esc(v.lab)}${v.eq ? ' =' : ''}</span><span class="num">${v.text}</span></span></span>`}${eu('u-next')}`; lcd.dataset.say = say;
  lcd.classList.toggle('empty', blank); lcd.setAttribute('aria-expanded', open); lcd.setAttribute('aria-label', `답 칸. ${say}. ${blank ? '' : ask} 누르면 자판을 ${open ? '접어요' : '펴요'}.`); $('keys').hidden = !open; $('keys').classList.toggle('two', ba.second); if (was && was !== say) f.querySelector('.sr').textContent = say;
  const go = f.querySelector('[data-submit]'); go.disabled = !ready && !sum; go.textContent = sum ? '계산' : '제출'; peek();
}
// 자판을 펼침. 표 아랫줄이 자판에 가려지면 머리글이 맨 위에 닿는 데까지만 글을 올려 줌
function openPad(){
  if (padOpen) return; pad(true); const b = $('sheetBody'), t = b.querySelector('.tab table'), v = b.getBoundingClientRect(); if (!t) return;
  const low = t.getBoundingClientRect().bottom - v.bottom, top = (t.tHead || t).getBoundingClientRect().top - v.top; if (low > 0) b.scrollTop += Math.max(0, Math.min(low + 10, top - 4));
}
function foldPad(){ const at = $('keys').contains(document.activeElement); pad(false); if (at) $('sheetFoot').querySelector('.lcd').focus({preventScroll:true}); }
function press(k){
  if (k === 'ON|OFF') return foldPad(); const was = JSON.stringify(ba.settings); ba.press(k); const now = JSON.stringify(ba.settings), v = ba.value; if (now !== was) store.set('calc', ba.settings);
  S.open.expr = ba.idle || ba.pending || !Number.isFinite(v) ? '' : inPlain(v) ?? ''; pad();
}
$('sheetFoot').onclick = e => {
  const b = e.target.closest('button'); if (!b || early(e)) return; if (b.dataset.p) return press(b.dataset.p); if ('lcd' in b.dataset) return padOpen ? foldPad() : openPad(); const o = S.open;
  if ('how' in b.dataset) return howTo(); if ('half' in b.dataset){ o.half = 1; save(); return ask(); }
  if ('submit' in b.dataset){ if (ba.pending) return press('='); if (!plainNum(o.expr)) return; const q = curQ(), raw = noSign(q, +o.expr.replace('−', '-')), x = inUnit(q, raw), unit = x !== raw, near = nearNum(q, x), ok = near || sameNum(q, x, q.num); o.expr = inPlain(x); return result({ok, typed:ok, near, unit}, null); }
  if ('go' in b.dataset){ closeSheet(); const p = pending; pending = null; if (p?.event) return route(); if (p) after(p); }
};
function closeSheet(){ $('sheet').hidden = true; $('app').inert = false; document.body.style.overflow = ''; }
// 고른 자리를 펜으로 칠하는 짧은 틈. 그동안은 다른 보기를 눌러도 넘김
let marking = 0;
function mark(b, then){ if (marking) return; b.classList.add('mark'); sfx.card(); if (calm()) return then(); marking = setTimeout(() => { marking = 0; if (S?.open && !$('sheet').hidden) then(); }, 190); }
$('sheetBody').onclick = e => {
  const b = e.target.closest('button'); if (!S?.open || b && early(e)) return; if (!b){ if (padOpen && $('keys')) foldPad(); return; } if ('note' in b.dataset) return openNote(); const q = curQ(), o = S.open;      // 문제 글을 누르면 자판을 접음
  if (b.dataset.k){ const k = b.dataset.k, ok = isAns(q, k), fast = +(spent() <= QUICK); return mark(b, () => { if (ok && q.seg && !o.at && !S.fight.hand[o.i].curse){ o.fast = fast; o.stage = 'spot'; save(); sfx.stamp(); return spot(); } if (o.fast === undefined) o.fast = fast; result({ok, half:!!o.half}, k); }); }
  if (b.dataset.s){ const s = +b.dataset.s, hit = q.seg[s][0] === '*'; mark(b, () => result({ok:true, crit:hit, miss:!hit, tried:s}, q.a)); }
};
// 거짓 찾기. 질문의 상황을 알아야 가려지는 문항이 있어 원래 문제를 조각 위에 작게 둠. 조각이 화면 밖으로 밀려나면 문제를 접음
const COND = /^\*(?:(?:only|even) )?(?:if|when)\b|^\*(?:in (?:every|both)|at any)\b/;      // 조건이나 때를 말하는 조각이 거짓인 문항
function spot(){
  const q = curQ(), b = $('sheetBody'), was = quest(q) + given(q); clock(false); head(q, `거짓을 찾으면 치명타\u00a0${Math.round(E.critMul(S, S.open.h) * 100) / 100}배`, S.open.h);
  b.innerHTML = `<div class="asked">${was}</div><p class="q">${lines('정답이에요. 이 문장에서 거짓인 부분은 어디일까요?')}</p><p class="spot-tip">${lines(`${q.seg.some(s => COND.test(s)) ? '주어는' : '주어와 조건은'} 맞는 말이에요. 나머지에서 찾아요.`)}</p><div class="segs" lang="en">${q.seg.map((s, i) => `<button type="button" class="seg" data-s="${i}">${en(s.replace('*', ''))}</button>`).join('')}</div>`;
  $('sheetFoot').hidden = true; if (b.scrollHeight > b.clientHeight + 1) b.firstElementChild.outerHTML = `<details class="asked"><summary>문제 다시 보기</summary>${was}</details>`;
  b.scrollTop = 0; $('sheetFoot').innerHTML = ''; peek(); $('sheetTitle').focus({preventScroll:true});
}
let pending = null;
const more = q => q.more ? `<h3>함께 알아 두기</h3><p>${esc(knit(q.more))}</p>` : '';
// 풀이 한 줄. "세후 이자: 10 × 6% = 0.6"에서 식이 남은 자리에 안 들어가면 식째로 아랫줄에서 시작함. 계산 문제는 마지막 줄이 답이라 굵게 씀
const stepsOf = q => q.steps ? `<ol class="steps${q.kind === 'num' ? ' sum-up' : ''}">${q.steps.map(s => { const [, k, v] = /^(.+?: )(.{9,})$/.exec(s) || ['', '', s]; return `<li>${k ? `<span class="ln">${esc(k.trim())}</span> ` : ''}${v.split(/, (?=\D)/).map((x, i, l) => `<span class="ln">${esc(x)}${l[i + 1] ? ',' : ''}</span>`).join(' ')}</li>`; }).join('')}</ol>` : '';
// CFA 요약노트로 가는 줄. l은 문항의 절(SECS의 열쇠) 목록. 하던 화면은 두고 새 창으로 엶
// "N-"으로 시작하는 절은 노트에 아직 없는 2027년 새 내용이라 링크 대신 한 줄만 적음
const noteTo = l => { const s = Object.keys(SECS).filter(k => l.includes(k)); return !s.length && l.some(k => /^N-/.test(k)) ? '<p class="note-to new"><span>2027년 시험에 새로 들어온 내용</span></p>' : s.length ? `<p class="note-to"><span>요약노트</span>${s.map(k => `<a href="${noteUrl(k)}" target="_blank" rel="noopener"><small>${SECS[k][0]}</small> ${esc(SECS[k][1])}</a>`).join('')}</p>` : ''; };
// 계산 문제의 틀린 보기: 어떻게 하면 나오는 값인지. 내가 낸 값이나 고른 보기와 같은 줄을 짚어 줌
function slipsOf(q, res, chosen, expr){
  const mine = k => !res.ok && (chosen ? k === chosen : expr !== '' && sameNum(q, optNum(expr), optNum(q.o[k])));
  return `<h3>자주 나오는 오답</h3><ul class="slips">${OPTS.filter(k => !isAns(q, k)).map(k => `<li${mine(k) ? ' class="mine"' : ''}><b lang="en">${en(q.o[k])}</b><span>${mine(k) ? `<small>${chosen ? '내가 고른 답' : '내가 낸 값'}</small>` : ''}<span>${esc(q.notes?.[k] || '')}</span></span></li>`).join('')}</ul>`;
}
// 판정 문항의 해설. l은 [답, 색, 설명], ask는 하나만 남았을 때의 물음. 오답 노트에서도 씀
const ruling = (q, l, ask) => `<p class="q full" lang="en">${en(q.full)}</p>${ask ? `<p class="ask">${ask}</p>` : ''}<div class="opts">${l.map(([t, c, s]) => `<div class="opt ${c}"><span>${eng(t)}<small>${s}</small></span></div>`).join('')}</div><div class="why even"><h3>왜 이것일까</h3><p>${esc(q.fix)}</p>${more(q)}${noteTo([q.s])}</div>`;
// 해설. 오답 노트에서도 씀
function explain(q, {res = {ok:true}, chosen = null, order = OPTS, expr = '', plain} = {}){
  const list = stepsOf(q); let h = '';
  if (res.tried !== undefined && !res.crit) h += `<p class="src">${lines('정답은 맞혔어요. 거짓인 부분은 아래 붉은 글자예요.')}</p>`;
  if (q.kind === 'num') return h + `<p class="q">${res.ok && !plain ? '정답' : '정답은'} <span class="nb">${numText(q)}</span>${!res.ok && chosen === null ? ` <span class="false nb">${fmt(expr)}${q.unit || ''}</span>` : !res.ok && chosen ? ` <span class="false nb" lang="en">${en(q.o[chosen])}</span>` : ''}</p>${res.near ? `<p class="round-ok">${lines(`반올림 차이라 맞은 것으로 봤어요. 정확한 값은 ${numText(q)}`)}</p>` : ''}${res.unit ? `<p class="round-ok">${lines(`단위를 ${q.unit}로 바꿔서 채점했어요.`)}</p>` : ''}<div class="why"><h3>푸는 법</h3><p>${esc(knit(q.hint))}</p>${list}${keysOf(q)}${slipsOf(q, res, chosen, expr)}${more(q)}${noteTo([q.s])}</div><div class="again">${body(q, 1)}</div>`;
  const ans = q.seg ? q.seg.map(s => s[0] === '*' ? `<span class="false">${en(s.slice(1))}</span>` : en(s)).join(' ') : en(q.o[q.a]);
  return h + `<p class="q ans" lang="en">${ans}</p><div class="why"><h3>${q.seg ? '왜 거짓일까' : '왜 이것일까'}</h3><p>${esc(knit(q.fix))}</p>${list}${more(q)}${noteTo([q.s])}</div>
    <div class="again">${body(q, 1)}<div class="opts">${order.map((k, i) => `<div class="opt ${isAns(q, k) ? 'good' : k === chosen ? 'bad' : ''}"><span class="k">${ABC[i]}</span><span><span lang="en">${en(q.o[k])}</span>${isAns(q, k) ? '<small>정답</small>' : k === chosen ? '<small>내가 고른 답</small>' : ''}${q.notes?.[k] ? `<small class="n">${esc(knit(q.notes[k]))}</small>` : ''}</span></div>`).join('')}</div></div>`;
}
function result(res, chosen){
  clock(false); const o = S.open, q = curQ(), order = o.order, expr = o.expr; res.half = !!(res.half || o.note); res.safe = o.safe; res.sure = o.sure; res.fast = o.fast ?? +(spent() <= QUICK); let go, stake;
  if (o.at === 'event'){ S.open = null; const out = E.eventAnswer(S, q.id, res); pending = {event:1}; go = '확인'; stake = out; }
  else { const c = {...S.fight.hand[o.i]}, card = held.get(S.fight.hand[o.i]), old = prog[q.id]?.last === 'wrong', ev = E.play(S, o.i, o.h, res); pending = {ev, c, res, h:o.h, old, card}; S.open = null; stake = res.ok ? (res.crit || res.sure && !c.curse ? '치명타' : res.half ? '위력 감소' : '발동') : '불발'; go = !res.ok ? '알겠어요' : c.curse ? '저주 풀기' : ev.some(x => x.t === 'hit') ? '때리기' : '카드 내기'; }
  save(); reveal(q, stake, o.h, explain(q, {res, chosen, order, expr}), res.ok, go);
}
// 채점한 뒤의 종이: 해설과 도장, 아래에 단추 하나. 판정을 틀렸을 때도 씀
function reveal(q, stake, h, html, ok, go){
  head(q, `<span class="${ok ? '' : 'no'}">${stake}</span>`, h); $('sheetBody').innerHTML = html; $('sheetBody').scrollTop = 0; peek(); $('sheetFoot').hidden = false;
  $('sheetFoot').innerHTML = `<button type="button" class="btn ${ok ? 'primary' : ''} full" data-go>${go}</button>`;
  const st = document.createElement('div'); st.className = 'seal-stamp' + (ok ? '' : ' no'); $('paper').append(st);
  setTimeout(() => { st.style.transition = 'opacity .5s'; st.style.opacity = .13; }, 1000);
  $('paper').classList.remove('thunk'); void $('paper').offsetWidth; $('paper').classList.add('thunk'); ok ? sfx.stamp() : sfx.no(); $('sheetFoot').querySelector('button').focus({preventScroll:true});
}
/* 알림 창 */
function pop(title, html, ok = '닫기', fn, no){
  const d = $('pop'); d.classList.remove('low'); $('popT').innerHTML = title; $('popB').innerHTML = html; $('popF').innerHTML = `${no ? `<button type="button" class="btn" data-no>${no}</button>` : ''}<button type="button" class="btn${fn ? ' primary' : ''}" data-ok>${ok}</button>`; $('popF').hidden = ok === null;
  $('popF').onclick = e => { const b = e.target.closest('button'); if (!b) return; d.close(); if ('ok' in b.dataset && fn) fn(); };
  $('popB').onclick = null; if (!d.open) d.showModal(); $('popB').scrollTop = 0; return $('popB');
}
// 아래에서 올라오는 고르기 창. 단추 줄 없이 오른쪽 위 가위표로 닫음
function lowPop(title, html){ const b = pop(title, html, null); $('pop').classList.add('low'); return b; }
$('popX').innerHTML = eu('u-close'); $('popX').onclick = () => $('pop').close();
$('pop').onclick = e => { if (e.target === $('pop')) $('pop').close(); };
let toastT; function toast(t){ $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, 2400); }

addEventListener('keydown', e => {
  if ($('pop').open || !$('coach').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
  if ($('sheet').hidden){ if (/^[123]$/.test(e.key) && !$('battle').hidden && onRule()) $('rule').children[e.key - 1]?.click(); return; }   // 판정 카드를 고른 동안 1, 2, 3으로 답
  if (S?.open?.stage === 'ask' && curQ().kind === 'num' && !S.open.half){
    const k = {'*':'×','/':'÷','-':'−','^':'yx','Backspace':'→','Escape':'CE/C','ArrowUp':'↑','ArrowDown':'↓'}[e.key] || e.key;
    if (/^([\d.+=%()×÷−→]|yx|CE\/C)$/.test(k) || padOpen && /^[↑↓]$/.test(k)){ e.preventDefault(); return press(k); }
    if (e.key === 'Enter' && (e.target.tagName !== 'BUTTON' || 'lcd' in e.target.dataset && S.open.expr)){ e.preventDefault(); const b = $('sheetFoot').querySelector('[data-submit]'); b.disabled ? press('=') : b.click(); }
  } else { const n = {KeyA:1, KeyB:2, KeyC:3}[e.code] || e.key; if (/^[1-5]$/.test(n)) $('sheetBody').querySelectorAll('button.opt,button.seg')[n - 1]?.click(); }   // 보기 셋, 거짓 찾기 조각은 다섯까지
});
addEventListener('resize', () => { if (S?.phase === 'battle' && !$('battle').hidden && !busy){ hand(); Scene.layout(); foeSeat(); } });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
Scene.mount($('foe'));
