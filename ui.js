// 화면 공통, 전투, 문제 풀이. 판 밖의 화면은 hub.js
const $ = id => document.getElementById(id);
// 줄이 바뀌면 안 되는 자리를 묶음: "70%를"의 조사, "write-down", "US GAAP", "비경상·비빈번"의 가운뎃점 앞
const glue = s => String(s).replace(/([%)])(?=[가-힣])/g, '$1\u2060').replace(/([A-Za-z\d])-(?=[A-Za-z\d])/g, '$1-\u2060').replace(/US GAAP/g, 'US\u00a0GAAP').replace(/([가-힣])·/g, '$1\u2060·');
const esc = s => glue(s).replace(/㈜/g, '㈜\u2060').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// 영어 문항에서 숫자와 단위("$92 million", "5 years", "$ thousands", "1 January")가 두 줄로 갈리지 않게 붙임
const en = s => esc(String(s).replace(/(\$|\d%?) (?=(?:thousand|million|billion|year|month|day|share|unit|January|February|March|April|May|June|July|August|September|October|November|December)s?\b)/g, '$1\u00a0'));
const store = {
  get(k, d){ try { const v = localStorage.getItem('cfacard:' + k); return v ? JSON.parse(v) : d; } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem('cfacard:' + k, JSON.stringify(v)); return true; } catch(e){ return false; } }
};
let prog = store.get('prog', {}), G, E, S = store.get('run', null), sel = -1, who = null, dealt = false, busy = false;
function boot(meta){ G = makeMeta(fixMeta(meta), QS, prog); E = makeEngine(QS, prog, G); }
boot(store.get('meta', null));
if (S) S = E.fixRun(S);                                               // 이어 할 수 없는 판은 버림
const save = () => { store.set('run', S); store.set('prog', prog); store.set('meta', G.M); };
const ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
// 글 끝의 짧은 낱말 두세 개가 마지막 줄에 따로 남지 않게 묶음
const knit = s => { const w = String(s).split(' '), wide = t => [...t].reduce((a, c) => a + (c > '\u1100' ? 1 : .55), 0); let n = 1; while (n < 3 && wide(w.slice(-n).join(' ')) < 6) n++; return w.length > 6 && wide(w.slice(-n).join(' ')) <= 12 ? w.slice(0, -n).join(' ') + ' ' + w.slice(-n).join('\u00a0') : String(s); };
// 안내 글을 문장 단위로 줄바꿈. 다음 문장이 남은 자리에 다 들어가지 않으면 통째로 아랫줄에서 시작함
const lines = t => t.replace(/([.?!]) +/g, '$1\n').split('\n').map(s => `<span class="ln">${s}</span>`).join(' ');
const gi = (n, c = '') => `<svg class="gi ${c}" viewBox="0 0 64 64" aria-hidden="true"><use href="icons.svg#${n}"/></svg>`;
const fmt = n => Number(n).toLocaleString('ko-KR', {maximumFractionDigits:6});
const OPTS = ['1','2','3'], ABC = ['A','B','C'], SLIP = {atk:'공격', def:'방어', skill:'보조'};   // 보기 번호와 화면에 적는 글자
const gtag = g => `<span class="g g${g}">${GRADE[g]}</span>`;
const stars = n => `<span class="stars" aria-label="별 ${n}개">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
const starOf = c => G.M.stars[c]?.s || 0;
// 마지막 글자의 받침. 0이면 없음. 영어 이름은 받침 없는 말로 봄(요약노트처럼 "US GAAP는"). 카드 이름 가운데 "다운", "오딧"으로 끝나는 둘만 받침이 있음
const tail = w => { const c = w.charCodeAt(w.length - 1) - 44032; return c >= 0 && c < 11172 ? c % 28 : /(write-down|audit)$/.test(w) ? 4 : 0; };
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
  win(){ [523, 659, 784].forEach((f, i) => tone(f, .24, 'triangle', .16, 1, i * .11)); }
};
function buzz(p){ if (navigator.vibrate) try { navigator.vibrate(p); } catch(e){} }


/* 문항의 이름. 판정 문항은 단원 이름 대신 견주는 두 기준을 씀. unit은 카드 이름을 화면에 넣을 때 */
const STD = 'IFRS vs. US GAAP', topic = q => q.std ? STD : CARDS[q.card].name, eng = s => `<span lang="en">${esc(s)}</span>`, unit = c => eng(CARDS[c].name);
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
// 판정 카드에는 단원 이름 대신 회계처리의 짧은 이름. o.thin 좁은 카드, o.eff 적을 효과 수, o.rate 카드 안에 적는 환율
function slipIn(c, {thin, eff = 2, rate = ''} = {}){
  const d = CARDS[c.c], q = c.q && QS[c.q], judge = q && S?.fight && E.ruled(S, c), name = s => `<span class="s-name" lang="en">${esc(s)}${c.up ? '<em>+</em>' : ''}</span>`;
  if (c.curse) return `<span class="s-top"><span class="s-cost">0</span><span>저주${q && !thin ? ' · ' + qtype(q) : ''}</span></span>${name(d.name)}<span class="s-eff">풀면 사라짐</span>`;
  const cost = S?.fight && c.q ? E.cost(S, c) : d.cost;                // 할인된 기력은 금색 바탕
  return `<span class="s-top"><span class="s-cost${cost < d.cost ? ' cut' : ''}">${cost}</span>${rate || `<span>${q ? qtype(q) : SLIP[d.slip]}</span>`}</span>${name(judge ? q.t : q?.std ? STD : d.name)}${c.fix ? '<span class="s-old">틀렸던 문제</span>' : ''}<span class="s-eff">${effText(c).slice(0, eff).map(t => `<span>${eff < 2 ? t.replace('모두 ', '') : t}</span>`).join('')}</span><span class="s-g">${GRADE[d.g]}${starOf(c.c) ? ' ' + '★'.repeat(starOf(c.c)) : ''}</span>`;
}
// 함께 보이는 카드의 이름은 모두 같은 크기로. 가장 긴 낱말이 잘리지 않는 크기까지 줄이고, 그래도 칸을 넘으면 등급, 둘째 효과 순으로 뺌
function fitSlips(box){
  const l = [...box.querySelectorAll('.slip')].map(b => [b, b.querySelector('.s-name')]).filter(x => x[1].clientWidth), over = b => b.scrollHeight > b.clientHeight + 1, wide = b => b.scrollWidth > b.clientWidth + 1; if (!l.length) return;
  const full = parseFloat(getComputedStyle(l[0][1]).fontSize), put = z => l.forEach(x => x[1].style.fontSize = z + 'px'); let z = Math.floor(full * Math.min(1, ...l.map(([, t]) => t.clientWidth / t.scrollWidth)) * 10) / 10;
  if (z < full) put(z); for (const [b] of l){ for (const c of ['full', 'over']) if (over(b)) b.classList.add(c); if (wide(b)) b.classList.add('over'); }
  while (z > 10.5 && l.some(x => over(x[0]))) put(z -= .5);
}
const slipCls = c => `slip ${c.curse ? 'curse' : CARDS[c.c].slip} r${c.curse ? 0 : CARDS[c.c].g}`;
const SCREENS = ['title','hub','map','battle','room','over'];
function show(id){ SCREENS.forEach(x => $(x).hidden = x !== id); window.scrollTo(0, 0); }

/* 전투. V는 화면에 보이는 적들. 전투 상태의 사본이라 연출 도중에는 일어난 일을 하나씩 반영하고, 끝나면 battle()이 다시 맞춤 */
let V = [], vAt = 0;
const solo = () => V.length < 2, foeOf = i => FOES[V[i].id], stageMid = up => ({x:$('foe').clientWidth * .4, y:$('foe').clientHeight * (up || .5)});
function toBattle(){
  show('battle'); sel = -1; who = null; busy = false; Scene.quiet(); Scene.party(S.party); battle(); if (S.open) return ask();
  const l = ['tip', S.fight.std && 'tip-std'].filter(k => k && !G.M.seenStory.includes(k)), next = () => { const k = l.shift(); if (!k) return opening(); G.M.seenStory.push(k); save(); $('pop').addEventListener('close', next, {once:true}); pop(...TIPS[k], '시작하기', () => {}); }; next();
}
// 처음 한 번만 나오는 안내. 열쇠는 봤다는 표시로 M.seenStory에 남음
const TIPS = {
  tip:['첫 전투', `<ol class="tips"><li><b>카드를 고르면 문제가 나와요.</b> 맞히면 카드가 발동하고, 틀리면 불발이에요.</li><li><b>누가 풀지 고를 수 있어요.</b> 특기에 맞는 사람이 저절로 골라져요. 얼굴을 누르면 바꿀 수 있어요. 한 턴에 두 번 나서면 지쳐서 위력이 25% 줄어요.</li><li><b>적의 머리 위에 다음 행동이 보여요.</b> 칼 옆의 숫자가 받을 피해예요. 공격이 오면 방어 카드부터 쓰세요.</li><li><b>적이 여럿이면 눌러서 골라요.</b> 발밑에 금색 고리가 있는 적이 카드에 맞아요.</li><li><b>틀리면 저주 카드가 와요.</b> 쥐고 턴을 넘기면 체력이 2 줄어요. 같은 단원 문제를 맞히면 사라져요.</li></ol>`],
  'tip-std':['두 기준의 싸움', `<ol class="tips">${['공격 카드에 문제 대신 회계처리가 적혀 있어요. 허용하는 쪽을 고르면 바로 때려요.', '둘 다 허용하면 Both를 고르세요. 맞히면 둘 다 때려요.', '틀리면 잘못 본 쪽이 반격해요. 방어가 있으면 막을 수 있어요.', '한쪽이 쓰러지면 남은 쪽이 허용하면 Permitted, 금지하면 Prohibited를 골라요.', '방어 카드와 보조 카드는 전처럼 문제를 풀어요.'].map(t => `<li>${lines(t)}</li>`).join('')}</ol>`]
};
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
  $('battle').classList.toggle('std', !!F.std); $('where').textContent = `${st.short}${/boss|ghost/.test(F.kind) ? '' : ` ${S.pos[0] + 1}/8칸`} · ${NODE[F.kind]} · ${F.turn}턴`; paintSound(); paint(F, S.hp); team(); tray(); hand();
  Scene.back(st.bg); Scene.foes(V.map(f => ({id:f.id, out:!(f.ehp > 0)})), vAt); foeRow(); info();                 // 아래쪽 높이가 정해진 뒤에 무대를 채움
}
/* 적마다 머리 위에 다음 행동, 발밑에 상태와 체력. 누르면 그 적을 고름 */
const redo = (e, h) => { if (e.shown !== h) e.innerHTML = e.shown = h; };      // 바뀐 것만 다시 그림. 그림(icons.svg)을 새로 넣으면 한순간 비어 보임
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
function foeRow(){ if ($('foes').querySelectorAll('.foe-t').length !== V.length) $('foes').innerHTML = V.map((f, i) => `<button type="button" class="foe-t" data-foe="${i}"><span class="f-next"></span><span class="f-low"><span class="chips"></span><span class="bar foe-bar"><i></i><b></b></span></span><span class="f-name" lang="en">${foeOf(i).std ? foeOf(i).name : ''}</span></button>`).join('') + '<h1 class="foe-name" id="foeName"></h1>'; foeDraw(); foeSeat(); }
function foeSeat(){ const B = Scene.box(); [...$('foes').querySelectorAll('.foe-t')].forEach((b, i) => { if (B[i]) b.style.cssText = `left:${B[i].l}px;width:${B[i].w}px;--head:${B[i].head}px`; }); foeTags(); foeLabel(); }
// 머리 위 이름표 자리. 서로 4px 넘게 떨어지면서 제 머리 위에서 가장 덜 움직이는 자리를 찾음. 얼굴 쪽으로 내려오는 것은 두 배로 침
let tagH = 0;                                                        // 이름표를 놓을 때의 무대 높이
function foeTags(){
  const W = $('foe').clientWidth, H = tagH = $('foe').clientHeight, B = Scene.box(), G = 4; let best = 1e9, seat = [];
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
    const i = +b.dataset.foe, f = V[i], on = f.ehp > 0, st = foeState(f); b.disabled = !on; b.classList.toggle('out', !on);
    const t = b.querySelector('.f-next'); chips(t, nextTag(f.mv)); t.classList.toggle('calm', !!f.mv && !f.mv.was); chips(b.querySelector('.chips'), V.length > 2 && st.length > 2 ? st.map(x => x[0] === 'w-guard' ? [x[0]] : x) : st);   // 세 마리에 상태가 셋 이상이면 표식은 그림만. 두 줄을 넘으면 얼굴을 가림
    b.querySelector('.bar i').style.transform = `scaleX(${f.ehp / f.emax})`; b.querySelector('.bar b').textContent = solo() ? `${f.ehp} / ${f.emax}` : `${f.ehp}/${f.emax}`;
  }
  foeTags(); foeSay(); $('foeName').hidden = !(V[vAt]?.ehp > 0);
}
// 화면 읽기 프로그램용 이름. 판정 카드를 골랐을 때 우두머리를 누르면 그쪽을 고른 것과 같음
function foeSay(){
  const c = onRule(), two = c && standing().length > 1;
  for (const b of $('foes').querySelectorAll('.foe-t')){
    const i = +b.dataset.foe, f = V[i], act = !c || !(f?.ehp > 0) ? '' : two ? `${foeOf(i).name}만 허용한다고 고르기. ` : `${iga(foeOf(i).name)} 허용한다고 고르기. `; if (!f) continue; b.setAttribute('aria-pressed', !c && i === vAt);
    b.setAttribute('aria-label', `${act}${foeTitle(i)}, 체력 ${f.ehp} / ${f.emax}${foeState(f).map(x => ', ' + x[2]).join('')}${f.mv ? `, 다음 행동 ${moveWords(f.mv).join(', ')}` : ''}`);
  }
}
function foeLabel(){                                                     // 이름은 고른 적만. 화면 밖으로 나가지 않게 당기고, 왼쪽의 기록은 이름 앞까지만
  const n = $('foeName'), f = V[vAt], x = f && FOES[f.id], b = Scene.box()[vAt]; if (!n || !b) return; n.innerHTML = `${x.name}${x.boss ? '<small>우두머리</small>' : x.elite ? '<small>정예</small>' : ''}`;
  const W = $('foe').clientWidth, w = n.offsetWidth; const l = Math.max(6, Math.min(W - 6 - w, b.l + b.w / 2 - w / 2)); n.style.left = l + 'px'; $('foe').style.setProperty('--free', Math.min(Scene.box()[0].l, l) + 'px');
}
$('foes').onclick = e => {
  const b = e.target.closest('[data-foe]'); if (!b || busy) return; const i = +b.dataset.foe; if (onRule()) return rule(standing().length > 1 ? foeOf(i).std : 'Y'); if (i === S.fight.at){ if (sel < 0) foeTip(i); return; }
  E.aim(S, i); vAt = S.fight.at; save(); sfx.card(); introOff(); Scene.aim(vAt); foeDraw(); foeLabel(); team(); info();
};
function foeTip(i){
  const f = V[i], x = foeOf(i), st = foeState(f).map(s => s[2]), line = (n, l) => l.length ? `<li><b>${n}</b><br>${l.map((t, i) => `<span class="ln">${t}${l[i + 1] ? ',' : ''}</span>`).join(' ')}</li>` : '';
  pop(x.name, `<ul class="plain-l">${line('다음 행동', moveWords(f.mv))}${line('체력', [`${f.ehp} / ${f.emax}`])}${line('상태', st)}${line('성질', foeWords(f.id))}</ul><p class="lore">${esc(x.lore)}</p>${S.fight.std ? '<div class="acts"><button type="button" class="btn" data-rules>두 기준의 싸움 규칙</button></div>' : ''}`).onclick = e => e.target.closest('[data-rules]') && pop(...TIPS['tip-std']);
}
function paint(F, hp, block = F.block){
  $('meFill').style.transform = `scaleX(${hp / S.maxhp})`; $('meHp').textContent = `체력 ${hp} / ${S.maxhp}`;
  $('guard').innerHTML = `${ic('def')} ${block}`; $('guard').setAttribute('aria-label', `방어 ${block}`);
  $('energy').innerHTML = `기력 ${Array.from({length:Math.max(ENERGY, F.energy)}, (_, i) => `<i class="${i < F.energy ? 'on' : ''}"></i>`).join('')}`; $('energy').setAttribute('aria-label', `기력 ${F.energy}`);
  $('streak').textContent = S.streak > 1 ? `${S.streak}연속` : '';
}
let logT = 0;
function logLine(t, note){ clearTimeout(logT); $('log').classList.toggle('note', !!note); $('log').innerHTML = t.replace(/([,.]) /g, '$1\n').split('\n').map(x => `<span>${esc(x)}</span>`).join(' '); $('log').classList.remove('old'); if (t) logT = setTimeout(() => $('log').classList.add('old'), 5200); }
const face = h => { const a = artOf(h); return `<span class="face f-${a}" style="background-image:url(img/${a}-idle.webp)"></span>`; };
// 카드를 고르지 않았을 때 이름 아래에 적는 말
function memNote(h, F, q, tired){
  const k = q.kits[h]; if (tired) return '지침'; if (h === 'foreman' && F.psi >= 1) return `압력 ${Math.round(F.psi)}`; if (h === 'rookie' && S.grow) return `위력 +${pct(E.growth(S, k))}`;
  if (h === 'changer' && F.fix) return `고정 ${F.fix}장`; if (h === 'guard' && F.tail?.at === F.at && F.tail.n){ const s = k.sk.includes('gua3a'); return `피해 +${Math.min(s ? 20 : 12, F.tail.n * (s ? 5 : 3))}`; }
  const r = HEROES[h].role; return r.length > 5 ? r.split(' ').pop() : r;            // 긴 역할 이름은 끝 낱말만
}
function team(){
  const F = S.fight, q = E.squad(S), c = F.hand[sel], at = $('team').contains(document.activeElement) && document.activeElement.dataset;
  $('team').innerHTML = S.party.map(h => { const need = q.kits[h].need, n = F.ch[h] || 0, on = n >= need, tired = E.tired(S, h, q), fit = c && E.matches(S, h, c);
    return `<div class="mem${who === h && c ? ' on' : ''}${tired ? ' tired' : ''}"><button type="button" class="m-pick" data-h="${h}" aria-pressed="${who === h && !!c}">${face(h)}<span class="m-t"><b>${HEROES[h].name.split(' ').pop()}</b><small>${c ? `${fit ? '특기' : '위력'} ${Math.round(E.power(S, h, c, q) * 100)}%` : memNote(h, F, q, tired)}</small></span></button>
      <button type="button" class="m-skill${on ? ' ready' : ''}" data-s="${h}" ${on ? '' : 'disabled'} aria-label="${HEROES[h].act.name}, 충전 ${n}/${need}"><i style="--p:${n / need}"></i><span>${on ? HEROES[h].act.name : `기술 ${n}/${need}`}</span></button></div>`; }).join('');
  if (at) $('team').querySelector(at.h ? `[data-h=${at.h}]` : `[data-s=${at.s}]`)?.focus({preventScroll:true});   // 다시 그려도 키보드 초점 유지
}
function tray(){
  redo($('tray'), `<div class="t-items">${S.items.map((i, k) => `<button type="button" data-item="${k}" aria-label="${SUPPLY[i].name}: ${SUPPLY[i].text}">${gi('c-' + i)}</button>`).join('')}</div><button type="button" class="t-relics" data-relics aria-label="유물 ${S.relics.length}개 보기">${S.relics.slice(-7).map(r => gi('r-' + r)).join('')}</button>`);
  $('tray').hidden = !S.items.length && !S.relics.length;
}
// 손패. 카드 이름이 영어라 겹쳐 놓으면 낱말이 가려짐. 겹치지 않게 한 줄로 놓고, 한 장이 80px보다 좁아지면 두 줄로 나눔
function hand(){
  const H = S.fight.hand, n = H.length, w = Math.min(520, innerWidth) - 16, two = w / n < 80, per = two ? Math.ceil(n / 2) : n, step = Math.min(two ? 150 : 106, w / per), cw = Math.min(two ? 146 : 98, step - 2), q = S.party.includes('changer') && E.squad(S);
  const x = i => { const r = i >= per, m = r ? n - per : per; return `--r:${+r};--x:${(i - r * per - (m - 1) / 2) * step - cw / 2}px`; };
  const tag = c => { if (!q || c.curse) return ''; const r = E.rate(S, c, q); return `<span class="rate${r > 1 ? ' up' : ''}">${two ? '' : '환율 '}${pct(r)}</span>`; };   // 환전상이 있으면 카드마다 이번 환율. 두 줄일 때는 카드 안에 적음
  $('hand').classList.toggle('two', two); $('hand').style.setProperty('--cw', cw + 'px');
  $('hand').innerHTML = H.map((c, i) => `<button type="button" class="${slipCls(c)}${i === sel ? ' sel' : ''}${E.canPlay(S, i) ? '' : ' no'}${dealt ? '' : ' deal'}" style="--i:${i};${x(i)}" data-i="${i}" aria-pressed="${i === sel}">${slipIn(c, {thin:cw < 98, eff:two && cw < 140 ? 1 : 2, rate:two ? tag(c) : ''})}</button>${two ? '' : tag(c).replace('>', ` style="${x(i)}">`)}`).join('');
  fitSlips($('hand')); dealt = true; info();
}
function info(){
  const F = S.fight, c = F.hand[sel], any = F.hand.some((_, i) => E.canPlay(S, i)), f = V[vAt], w = E.weak(S), judge = onRule();
  $('solve').disabled = !c || !E.canPlay(S, sel); $('solve').textContent = c && who ? `${ro(HEROES[who].name)} 풀기` : '풀기'; $('hand').classList.toggle('rated', who === 'changer' && !!c);
  $('end').classList.toggle('primary', !any); $('solve').classList.toggle('primary', any); Scene.aimAll(!!judge || !!c && !c.curse && !!CARDS[c.c].all); ruleRow(judge); foeSay();
  const buff = [F.next && `다음 공격 카드 위력 ${F.next}배`, F.red && `다음 공격 카드 피해 ${F.red} 증가`, F.free && '다음 카드는 기력이 들지 않음', F.fit && `다음 카드의 기력 1 감소, 위력 ${pct(F.fit)} 증가`, F.tn?.share && `이번 턴 위력 ${pct(F.tn.share)} 증가`, F.tn?.soup && '이번 턴에 아무도 지치지 않음', F.hint && '다음 문제에 힌트', F.rush && '다음 정답의 위력 40% 증가', F.cut && `적의 다음 공격 ${F.cut} 감소`, w && `적의 다음 공격 ${pct(w)} 감소`].filter(Boolean).join(', ');
  const put = h => $('info').innerHTML = h.replace(/([가-힣]) (?=\d)/g, '$1\u00a0');                                   // "위력 2.5배"가 두 줄로 갈리지 않게
  if (!c) put((any ? '쓸 카드를 고르세요.' : '기력을 다 썼어요. 턴을 넘기세요.') + (buff ? ` <b>${buff}</b>` : '') + (f?.mv && !buff ? `<br>${foeOf(vAt).name}의 다음 행동: ${moveWords(f.mv).join(', ')}` : ''));
  else if (judge) put(`<b class="full" lang="en">${en(QS[c.q].full)}</b>${!E.canPlay(S, sel) ? '기력 부족' : standing().length > 1 ? '이 처리를 허용하는 쪽을 고르세요.' : `${iga(standing()[0].name)} 이 처리를 허용하나요?`}`);
  else if (c.curse) put(`<b>저주, ${unit(c.c)}</b><br>${lines('맞히면 사라지고 체력 4 회복. 쥐고 턴을 넘기면 체력 2 감소.')}`);
  else put(`<b>${unit(c.c)}</b> ${gtag(CARDS[c.c].g)}${E.canPlay(S, sel) ? '' : ' 기력 부족'}<br>${effLong(c)}${S.party.includes('changer') ? `, 환율 ${pct(E.rate(S, c))}` : ''}`);
  if (tagH && $('foe').clientHeight !== tagH){ foeTags(); Scene.quiet(); }                                       // 설명이 길어져 무대가 낮아지면 이름표를 무대 안으로 내림
}
$('hand').onclick = e => {
  const b = e.target.closest('.slip'); if (!b || busy) return; const i = +b.dataset.i; introOff();
  if (i === sel && E.canPlay(S, i)) return onRule() ? bump($('rule'), 'nudge') : begin();
  sel = i; who = E.best(S, i); sfx.card();
  $('hand').querySelectorAll('.slip').forEach((x, k) => { x.classList.remove('deal'); x.classList.toggle('sel', k === sel); x.setAttribute('aria-pressed', k === sel); }); team(); info();
};
$('team').onclick = async e => {
  const b = e.target.closest('button'); if (!b || busy) return;
  if (b.dataset.h){ if (sel < 0) return heroTip(b.dataset.h); who = b.dataset.h; sfx.card(); team(); info(); }
  if (b.dataset.s){ const h = b.dataset.s, ev = E.skill(S, h); if (!ev) return; await cast(h, HEROES[h].act.name, ev); }
};
function heroTip(h){
  const k = HEROES[h], q = E.squad(S), kit = q.kits[h], line = (n, t) => `<li><b>${n}</b><br>${t}</li>`, group = (t, l) => l.length ? `<h3 class="h">${t}</h3><ul class="plain-l">${l.join('')}</ul>` : '';
  pop(k.name, `<ul class="plain-l">${line('고유 특성', k.trait)}${line(`기술, ${k.act.name}`, k.act.text)}</ul>${group('스킬', kit.sk.map(id => k.skills.flat().find(x => x.id === id)).map(x => line(x.name, x.text)))}${group('선택 특성', kit.tr.map(t => line(TRAITS[t].name, TRAITS[t].text)))}${group('켜진 조합 특성', q.combo.filter(c => COMBOS[c].of.includes(h)).map(c => line(COMBOS[c].name, COMBOS[c].text)))}`);
}
$('tray').onclick = e => {
  const b = e.target.closest('button'); if (!b || busy) return;
  if ('relics' in b.dataset) return pop('가진 유물', S.relics.length ? `<ul class="rows">${S.relics.map(r => `<li>${gi('r-' + r)}<span><b>${RELICS[r].name}</b> ${gtag(RELICS[r].g)}<br>${RELICS[r].text}</span></li>`).join('')}</ul>` : '<p>아직 없어요.</p>');
  const i = +b.dataset.item, it = SUPPLY[S.items[i]];
  pop(it.name, `<div class="big-i">${gi('c-' + S.items[i])}</div><p>${it.text}</p>`, '쓰기', async () => { const ev = E.useItem(S, i); if (ev) await cast(null, it.name, ev); }, '닫기');
};
$('solve').onclick = () => begin();
function paintSound(){ document.querySelectorAll('[data-sound]').forEach(b => { b.innerHTML = ic(snd ? 'snd' : 'mute'); b.setAttribute('aria-label', snd ? '소리 끄기' : '소리 켜기'); }); }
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
/* 판정: IFRS와 US GAAP가 함께 나오는 싸움. 공격 카드에 문제 대신 회계처리가 적혀 있고, 허용하는 쪽을 고르면 문제 화면 없이 바로 때림. 규칙은 engine.js의 judge */
const RULE = {I:['IFRS', 'IFRS만 허용', 'IFRS only'], G:['US GAAP', 'US GAAP만 허용', 'US GAAP only'], B:['Both', '둘 다 허용', 'Both IFRS and US GAAP'], Y:['Permitted', '허용'], N:['Prohibited', '금지']};
const standing = () => S.fight.foes.filter(f => f.ehp > 0).map(f => FOES[f.id]);
const onRule = () => { const c = S?.fight?.hand[sel]; return c && E.ruled(S, c) ? c : null; };        // 고른 카드가 판정 카드이면 그 카드
const answers = () => { const l = standing(); return l.length > 1 ? [l[0].std, 'B', l[1].std] : ['Y', 'N']; };   // 화면에 선 우두머리의 좌우와 같은 순서
// 포스트잇이 지우는 틀린 답. 카드를 다시 골라도 같은 답이 지워져 있음
const barred = c => { const n = S.fight.hint?.n || 0, l = answers().filter(k => k !== E.verdict(S, c.q)), i = hash(c.q) % l.length; return [...l.slice(i), ...l.slice(0, i)].slice(0, n); };
// 풀기 단추 자리에 답 단추를 놓음. 색은 우두머리의 잉크 색
function ruleRow(c){
  $('solve').hidden = !!c; $('rule').hidden = !c; for (const k of ['foe', 'act']) $(k).classList.toggle('judge', !!c); if (!c) return;
  const l = standing(), one = l.length < 2 && l[0], cut = barred(c), can = E.canPlay(S, sel);
  redo($('rule'), answers().map(k => `<button type="button" class="btn k-${k === 'Y' ? one.std : k}${cut.includes(k) ? ' cut' : ''}" data-rule="${k}" ${can && !cut.includes(k) ? '' : 'disabled'} aria-label="${RULE[k][0]}, ${one ? `${iga(one.name)} ` : ''}${RULE[k][1]}${cut.includes(k) ? ', 포스트잇이 지운 답' : ''}">${RULE[k][0]}</button>`).join(''));
}
$('rule').onclick = e => { const b = e.target.closest('[data-rule]'); if (b) rule(b.dataset.rule); };
async function rule(said){
  const c = onRule(); if (!c || busy || !E.canPlay(S, sel)) return; if (barred(c).includes(said)) return bump($('rule'), 'nudge');
  busy = true; introOff(); const q = QS[c.q], h = who || E.best(S, sel), l = standing(), want = E.verdict(S, c.q), ok = said === want, hint = E.takeHint(S), p = {c:{...c}, h, res:{ok}, rule:1, hp:S.hp, block:S.fight.block}, n = S.stats;
  p.ev = E.judge(S, sel, h, said, {safe:hint?.safe || 0, sure:hint?.sure || 0}); n.rule = (n.rule || 0) + 1; n.ruleOk = (n.ruleOk || 0) + ok; save();
  if (ok){ const s = document.createElement('span'); s.className = 'seal-stamp seal-sm'; s.textContent = '승인'; $('hand').querySelector('.sel')?.append(s); sfx.stamp(); await wait(360); return after(p); }
  busy = false; pending = p; const as = k => RULE[k][2] || `${l[0].name}: ${RULE[k][0]}`;
  reveal(q, '불발', ruling(q, [[as(want), 'good', '정답'], [as(said), 'bad', '내가 고른 답']]), false, '알겠어요');
}
// 판정 문항의 해설. l은 [답, 색, 설명]. 오답 노트에서도 씀
const ruling = (q, l) => `<p class="q full" lang="en">${en(q.full)}</p><div class="opts">${l.map(([t, c, s]) => `<div class="opt ${c}"><span>${eng(t)}<small>${s}</small></span></div>`).join('')}</div><div class="why even"><h3>왜 이것일까</h3><p>${esc(q.fix)}</p>${more(q)}${noteTo([q.s])}</div>`;
// 판정을 틀린 뒤. 카드는 불발되고, 잘못 본 쪽이 차례로 달려들어 반격함. hp와 block은 판정하기 전의 값
const NO_HIT = {safe:'재감사로 반격 없음', saved:'평가충당금이 반격을 막음', block0:'방패지기가 반격을 막아 카드를 돌려받음'};
async function rebuff({ev, c, h, hp, block}){
  const F = S.fight, was = hp, back = ev.filter(x => x.back), r = E.settle(S), log = [], none = ev.find(x => NO_HIT[x.t]), quick = back.length > 1, say = t => { if (t) log.push(t); logLine(log.slice(-2).join(', ').replace(/\.,/g, '.')); }, now = () => paint(F, hp, block);
  save(); busy = true; dealt = true; sel = -1; Scene.quiet(); Scene.aimAll(false); r ? $('hand').innerHTML = '' : hand(); now();
  say(line('miss')); if (none) say(NO_HIT[none.t]); fx(none ? '막아 냄' : '불발', 'miss'); await Scene.fizzle(h, {name:QS[c.q].t}); bark(h, 'wrong');
  for (const x of ev){
    const by = x.at !== undefined && foeOf(x.at).name;
    if (x.back) await Scene.foeHit(by, 1, x.n, p => { hp = x.me; block -= x.blocked; fx(x.n || '막음', x.n ? 'mine' : 'ok', p); x.n ? (sfx.hurt(), bump($('me'), 'hitme')) : sfx.block(); say(x.n ? `${by}의 반격 ${x.n}` : `${by}의 반격을 막음`); now(); }, {at:x.at, quick});
    else if (x.t === 'block'){ block += x.n; say(evText(x)); now(); } else if (x.t === 'energy') say(evText(x));
    else if (x.t === 'stand'){ hp = x.me; say(`체력 ${x.n}으로 버팀`); fx('버팀', 'ok', stageMid()); sfx.block(); now(); await wait(420); }
  }
  if (quick) await Scene.rest(); if (r){ await wait(700); return finish(r); }
  battle(); if (S.hp <= 15 && S.hp < was) bark(pickOne(S.party), 'low'); busy = false;
}
/* 일어난 일을 글로. 여러 적이 맞은 피해는 한 덩어리로 묶음 */
const hitSums = l => [...new Set(l.map(x => x.at))].map(i => l.filter(x => x.at === i).reduce((a, x) => a + x.n, 0)), oneOrAll = l => new Set(l).size < 2 ? l[0] : l.join(', ');
const whose = x => `${FOES[V[x.at]?.id]?.name || '적'}`;
function evText(x){
  return {block:() => `방어 ${x.n}`, burn:() => `상각 ${x.n}`, mark:() => `받는 피해 ${x.n}% 증가`, cut:() => `적의 다음 공격 ${x.n} 감소`, heal:() => x.n ? `체력 ${x.n} 회복` : '', energy:() => `기력 ${x.n} 회복`, coin:() => x.back ? `잔돈 ${x.n} 되찾음` : `잔돈 ${x.n}`, down:() => `${whose(x)} 쓰러짐`, revive:() => `${whose(x)} 다시 일어남`,
    fizzle:() => line('miss'), saved:() => '평가충당금이 저주를 막음', safe:() => '재감사로 저주 없음', block0:() => '방패지기가 막아 카드를 돌려받음', curse:() => `저주 카드 추가: ${CARDS[x.c].name}`, lift:() => (x.n === 0 ? '해제할 저주 없음' : '저주 해제') + (x.heal ? `, 체력 ${x.heal} 회복` : ''), stay:() => '저주가 풀리지 않음', echo:() => '한 번 더 발동', draw:() => `카드 ${x.n}장 뽑음`, weak:() => `적의 다음 공격 ${x.n}% 감소`, buff:() => x.text, rage:() => x.text, grow:() => x.text || `공격력 ${x.n} 증가`, star:() => `${CARDS[x.c].name} 별 ${x.n}개`}[x.t]?.() || '';
}
function tale(ev){                                                   // 한 동작에서 일어난 일을 한 줄로
  const hit = ev.filter(x => x.t === 'hit'), sp = ev.filter(x => x.t === 'splash'), out = [], burn = ev.filter(x => x.t === 'burn');
  if (hit.length) out.push(`${hit[0].crit ? line('crit') + ' ' : ''}피해 ${oneOrAll(hitSums(hit.filter(x => !x.echo)))}`); if (sp.length) out.push(`다른 적에게 피해 ${oneOrAll(hitSums(sp))}`); if (burn.length) out.push(`상각 ${oneOrAll(burn.map(x => x.n))}`);
  const down = ev.filter(x => x.t === 'down').length; for (const x of ev) if (!['hit','splash','burn'].includes(x.t) && !(x.t === 'down' && down > 1)) out.push(evText(x)); if (down > 1) out.push(`적 ${down}마리 쓰러짐`); return out.filter(Boolean).join(', ').replace(/\.,/g, '.');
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
  busy = true; const F = S.fight, hp = S.hp, r = E.settle(S), won = r && r !== 'lose', hit = ev.filter(x => x.t === 'hit'), ats = atsOf(hit), n = Math.max(0, ...hit.map(x => x.n)), lit = ev.find(x => x.t === 'mark'), act = h || S.party[0], words = tale(ev); save(); sel = -1; dealt = true; Scene.quiet(); introOff(); Scene.aimAll(false);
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
async function after(p){
  if (p.rule && !p.res.ok) return rebuff(p);
  const {ev, c, res, h, old, rule} = p, F = S.fight, hp = S.hp, r = E.settle(S), won = r && r !== 'lose', has = t => ev.find(x => x.t === t), d = CARDS[c.c], name = rule ? QS[c.q].t : d.name; save(); busy = true; dealt = true; sel = -1; Scene.quiet(); introOff(); Scene.aimAll(false); r ? $('hand').innerHTML = '' : hand();
  // 셈술사의 재발동은 앞뒤로 나눠 보여 줌. side는 카드 공격이 아닌 피해(유물, 전설 장비)
  const cut = ev.findIndex(x => x.t === 'echo'), A = cut < 0 ? ev : ev.slice(0, cut), B = cut < 0 ? [] : ev.slice(cut), hit = l => l.filter(x => x.t === 'hit' && !x.side), spl = l => l.filter(x => x.t === 'splash'), sum = (l, i) => l.filter(x => x.at === i).reduce((a, x) => a + x.n, 0);
  const put = l => { l.forEach(x => later(x) || reflect(x, F)); foeDraw(); paint(F, hp); }, words = rule ? /^.*?요\.|.+/.exec(QS[c.q].fix)[0] : (old && res.ok ? line('back') + ' ' : '') + tale(ev), say = () => logLine(words, rule), dead = (l, i) => won ? [] : felled(l).filter(x => i.includes(x));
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
  battle(); busy = false;
}
/* 턴 넘기기. 적이 여럿이면 한 마리에 0.45초 안팎으로 짧게 이어 감 */
$('end').onclick = async () => {
  if (busy) return; busy = true; sel = -1; who = null; Scene.quiet(); introOff(); Scene.aimAll(false);
  const F = S.fight, hp0 = S.hp; let h = hp0, b = F.block; const ev = E.endTurn(S), r = E.settle(S), won = r && r !== 'lose', log = []; save();
  const say = x => { if (x) log.push(x); logLine(log.slice(-3).join(', ')); }, now = () => { foeDraw(); paint(F, h, b); }, W = () => $('foe').clientWidth, HH = () => $('foe').clientHeight, us = () => ({x:W() * .28, y:HH() * .5});
  $('hand').innerHTML = ''; $('info').textContent = '적의 차례예요.'; ruleRow(null); foeSay(); $('solve').disabled = true; $('hand').classList.remove('rated'); now();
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
  if (S.hp <= 15 && S.hp < hp0){ logLine(line('low')); } dealt = false; battle(); if (S.hp <= 15 && S.hp < hp0) bark(pickOne(S.party), 'low'); busy = false;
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
  const b = document.createElement('span'); b.className = 'left'; $('stake').querySelector('.left')?.remove(); $('stake').append(b);
  const draw = () => { const n = Math.ceil(QUICK - spent()); b.textContent = n > 0 ? `${n}초` : `${QUICK}초 지남`; b.classList.toggle('late', n <= 0); if (n <= 0) clearInterval(ticking); }; draw(); if (spent() < QUICK) ticking = setInterval(draw, 500);
}
document.addEventListener('visibilitychange', () => { if (!S?.open || $('sheet').hidden) return; clock(!document.hidden); if (document.hidden) save(); });
function begin(){
  if (busy || !E.canPlay(S, sel) || onRule()) return; const c = S.fight.hand[sel], q = QS[c.q], h = E.takeHint(S), cut = h && q.kind !== 'num' ? E.shuffle(OPTS.filter(k => !isAns(q, k))).slice(0, h.n) : [];
  Scene.quiet(); introOff(); S.open = {i:sel, h:who || E.best(S, sel), order:q.kind === 'text' ? E.shuffle([...OPTS]) : OPTS, stage:'ask', half:0, expr:'', tape:[], cut, first:!!h && q.kind === 'num', safe:h?.safe || 0, sure:h?.sure || 0, ms:0}; save(); ask();
}
const curQ = () => QS[S.open.at === 'event' ? S.open.q : S.fight.hand[S.open.i].q];
function head(q, stake){ $('sheet').hidden = false; $('app').inert = true; document.body.style.overflow = 'hidden'; $('sheetTitle').innerHTML = eng(topic(q)); $('stake').textContent = stake; document.querySelector('.seal-stamp')?.remove(); }
/* 질문에 딸린 자료: 글과 표. 숫자가 절반 넘는 열은 머리글까지 오른쪽, 나머지 열은 왼쪽 */
const figure = s => /^[−–-]?[($]*[−–-]?[\d.,]+\)?\s*(%|x|days?)?\)?$/i.test(String(s).trim()), blank = s => /^(|[−–-]|n\/a)$/i.test(String(s).trim());
function sheetTab(t){
  const n = Math.max(...t.rows.map(r => r.length)), num = Array.from({length:n}, (_, k) => { const l = t.rows.map(r => r[k] ?? '').filter(x => !blank(x)); return l.length > 0 && l.filter(figure).length * 2 > l.length; }), c = k => num[k] ? ' class="n"' : '';
  const top = x => x.length > 10 ? en(x) : `<span class="nb">${esc(x)}</span>`;   // "Firm P"처럼 짧은 머리글은 두 줄로 가르지 않음
  return `<div class="tab" lang="en"><table><caption>${en(t.cap || '')}</caption>${t.head ? `<thead><tr>${t.head.map((x, k) => x ? `<th scope="col"${c(k)}>${top(x)}</th>` : '<td></td>').join('')}</tr></thead>` : ''}<tbody>${t.rows.map(r => `<tr>${r.map((x, k) => k || num[0] ? `<td${c(k)}>${en(x)}</td>` : `<th scope="row">${en(x)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const given = q => `${q.passage ? `<div class="pass" lang="en">${q.passage.map(p => `<p>${en(p)}</p>`).join('')}</div>` : ''}${q.tab ? sheetTab(q.tab) : ''}`;
const from = q => READS[q.s.split('-')[0]] || '';                        // 문항이 나온 Reading 이름
// 질문의 마지막 세 낱말("is closest to:")은 붙여 두어 끝줄에 한두 낱말만 남지 않게 함
const quest = q => { const w = q.q.split(' '), t = w.slice(-3).join(' '); return `<p class="q" lang="en">${en(w.length > 6 && t.length <= 24 ? w.slice(0, -3).join(' ') + ' ' + t.replace(/ /g, '\u00a0') : q.q)}</p>`; };
const body = q => `<p class="src"><span lang="en">${esc(from(q))}</span>${prog[q.id]?.last === 'wrong' ? ' <b>틀렸던 문제</b>' : ''}</p>${quest(q)}${given(q)}`;
function ask(){
  const o = S.open, q = curQ(), c = o.at ? null : S.fight.hand[o.i]; if (o.stage === 'spot') return spot();
  head(q, !c ? EVENTS[S.event.id].name : c.curse ? '맞히면 저주 해제' : `${HEROES[o.h].name}, ${effText(c).slice(0, 2).map(x => x.replace(/ /g, '\u00a0')).join(', ')}`); clock(true);
  const typed = q.kind === 'num' && !o.half;
  $('sheetBody').innerHTML = body(q) + (o.first || (q.kind === 'num' && o.half) ? `<div class="why"><h3>첫걸음</h3>${esc(q.hint)}</div>` : '') + (typed ? '' : `<div class="opts">${o.order.map((k, i) => `<button type="button" class="opt" data-k="${k}" ${o.cut?.includes(k) ? 'disabled' : ''}><span class="k">${ABC[i]}</span><span lang="en">${en(q.o[k])}</span></button>`).join('')}</div>`);
  $('sheetBody').scrollTop = 0; $('sheetFoot').hidden = !typed; $('sheetFoot').innerHTML = ''; if (typed) pad(false); $('sheetTitle').focus({preventScroll:true});
}
function calc(x){
  const t = x.match(/\d+\.?\d*|\.\d+|[+−×÷]/g) || []; if (!t.length) return null;
  if (t[0] === '−') t.unshift('0');
  if (t.length % 2 === 0 || t.some((v, i) => (i % 2 === 1) !== /[+−×÷]/.test(v))) return null;
  let a = [+t[0]];
  for (let i = 1; i < t.length; i += 2){ const n = +t[i + 1]; if (t[i] === '×') a.push(a.pop() * n); else if (t[i] === '÷') a.push(a.pop() / n); else a.push(t[i] === '+' ? n : -n); }
  const v = a.reduce((p, c) => p + c, 0); return isFinite(v) ? Math.round(v * 1e6) / 1e6 : null;
}
/* 직접 입력 채점: 입력값을 문항이 정한 소수 자리(dp)로 반올림해 견줌. 글자에 자릿수를 붙여 반올림해야 1.005 같은 값이 어긋나지 않음 */
const roundTo = (x, d = 0) => +(Math.round(+`${x}e${d}`) + `e-${d}`), sameNum = (q, a, b) => roundTo(a, q.dp) === roundTo(b, q.dp);
const optNum = s => +String(s).replace(/[−–]/g, '-').replace(/[^\d.-]/g, '');      // 보기의 숫자만. "$147 million"은 147
const numText = q => Number(q.num).toLocaleString('ko-KR', {minimumFractionDigits:q.dp || 0, maximumFractionDigits:6}) + (q.unit || '');
const DIGIT = ['', '첫째', '둘째', '셋째', '넷째'];
const pretty = x => x.replace(/\d+(\.\d*)?/g, m => { const [a, b] = m.split('.'); return Number(a).toLocaleString('ko-KR') + (b !== undefined ? '.' + b : ''); }).replace(/([+−×÷])/g, ' $1 ');
/* 숫자 자판. 영어 질문과 표를 넓게 읽도록 처음에는 답 칸과 단추 둘만 두고, 답 칸을 누르면 펼침. 펼침 상태는 저장하지 않아 문제를 다시 열면 접혀 있음 */
const KEYS = ['7','8','9','÷','지움','4','5','6','×','⌫','1','2','3','−','%','0','000','.','+','=']; let padOpen = false;
function pad(open = padOpen){
  const o = S.open, f = $('sheetFoot'), plain = /^\d+(\.\d+)?$/.test(o.expr), {unit:u = '', dp = 0} = curQ(); padOpen = open;
  if (!f.querySelector('.lcd')) f.innerHTML = `<button type="button" class="lcd" data-lcd aria-controls="keys"></button><p class="sr" aria-live="polite"></p>
    <div id="keys"><div class="strip"><div class="tape"></div><button type="button" class="fold" data-fold>자판 접기</button></div>
    <div class="keys" role="group" aria-label="숫자 자판">${KEYS.map(k => `<button type="button" data-p="${k}" class="${/\d|\./.test(k) ? '' : 'op'}${/지움|⌫/.test(k) ? ' txt' : ''}"${k === '⌫' ? ' aria-label="한 글자 지우기"' : ''}>${k === '⌫' ? '한 칸' : k}</button>`).join('')}</div></div>
    <div class="pad-act"><button type="button" class="btn" data-half>보기 보고 풀기${o.at ? '' : ' (위력 60%)'}</button><button type="button" class="btn primary" data-submit>제출</button></div>`;
  const lcd = f.querySelector('.lcd'), tape = f.querySelector('.tape'), was = lcd.textContent;
  const say = o.expr ? pretty(o.expr) + (plain ? ' ' + u : '') : `${open ? '' : '눌러서 '}${dp ? `소수 ${DIGIT[dp]} 자리까지` : open ? '답을 숫자로' : '숫자를'} 입력하세요.${u ? ` 단위는 ${iya(u)}.` : ''}`;
  lcd.innerHTML = o.expr ? `<span>${pretty(o.expr)}${plain ? `<small>${u}</small>` : ''}</span>` : `<span>${lines(say)}</span>`;
  lcd.classList.toggle('empty', !o.expr); lcd.setAttribute('aria-expanded', open); lcd.setAttribute('aria-label', '답 칸. ' + say); $('keys').hidden = !open;
  if (was && o.expr && was !== lcd.textContent) f.querySelector('.sr').textContent = say;
  tape.innerHTML = o.tape.length ? o.tape.map(v => `<button type="button" data-t="${v}">${fmt(v)}</button>`).join('') : '계산 결과가 여기 남아요.'; f.querySelector('[data-submit]').disabled = !plain;
}
// 자판을 펼침. 표 아랫줄이 자판에 가려지면 머리글이 맨 위에 닿는 데까지만 글을 올려 줌
function openPad(){
  if (padOpen) return; pad(true); const b = $('sheetBody'), t = b.querySelector('.tab table'), v = b.getBoundingClientRect(); if (!t) return;
  const low = t.getBoundingClientRect().bottom - v.bottom, top = (t.tHead || t).getBoundingClientRect().top - v.top; if (low > 0) b.scrollTop += Math.max(0, Math.min(low + 10, top - 4));
}
function foldPad(){ const at = $('keys').contains(document.activeElement); pad(false); if (at) $('sheetFoot').querySelector('.lcd').focus({preventScroll:true}); }
function press(k){
  const o = S.open; let x = o.expr;
  if (k === '지움') x = ''; else if (k === '⌫') x = x.slice(0, -1);
  else if (k === '%') x = x.replace(/(\d+\.?\d*)$/, m => String(+(+m / 100).toFixed(8)));
  else if (k === '='){ const v = calc(x); if (v !== null && /[+−×÷]/.test(x) && v >= 0){ x = String(v); o.tape = [v, ...o.tape.filter(t => t !== v)].slice(0, 6); } }
  else if (/[+−×÷]/.test(k)){ if (x) x = x.replace(/[+−×÷]$/, '') + k; }
  else if (k === '.'){ if (!/\.\d*$/.test(x)) x += /\d$/.test(x) ? '.' : '0.'; }
  else if (x.length < 40) x = (x + k).replace(/(^|[+−×÷])0+(?=\d)/g, '$1');
  o.expr = x; pad();
}
$('sheetFoot').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; if (b.dataset.p) return press(b.dataset.p); if ('lcd' in b.dataset) return openPad(); if ('fold' in b.dataset) return foldPad(); const o = S.open;
  if (b.dataset.t){ o.expr = /[+−×÷]$/.test(o.expr) ? o.expr + b.dataset.t : b.dataset.t; return pad(); }
  if ('half' in b.dataset){ o.half = 1; save(); return ask(); }
  if ('submit' in b.dataset){ const q = curQ(), ok = sameNum(q, o.expr, q.num); return result({ok, typed:ok}, null); }
  if ('go' in b.dataset){ closeSheet(); const p = pending; pending = null; if (p?.event) return route(); if (p) after(p); }
};
function closeSheet(){ $('sheet').hidden = true; $('app').inert = false; document.body.style.overflow = ''; }
$('sheetBody').onclick = e => {
  const b = e.target.closest('button'); if (!S?.open) return; if (!b){ if (padOpen && $('keys')) foldPad(); return; } const q = curQ(), o = S.open;   // 문제 글을 누르면 자판을 접음
  if (b.dataset.k){ const ok = isAns(q, b.dataset.k); if (ok && q.seg && !o.at && !S.fight.hand[o.i].curse){ o.fast = +(spent() <= QUICK); o.stage = 'spot'; save(); sfx.stamp(); return spot(); } return result({ok, half:!!o.half}, b.dataset.k); }
  if (b.dataset.s){ const hit = q.seg[+b.dataset.s][0] === '*'; result({ok:true, crit:hit, miss:!hit, tried:+b.dataset.s}, q.a); }
};
// 거짓 찾기. 질문의 상황을 알아야 가려지는 문항이 있어 원래 문제를 조각 위에 작게 둠. 조각이 화면 밖으로 밀려나면 문제를 접음
function spot(){
  const q = curQ(), b = $('sheetBody'), was = quest(q) + given(q); clock(false); head(q, `거짓을 찾으면 치명타\u00a0${Math.round(E.critMul(S, S.open.h) * 100) / 100}배`);
  b.innerHTML = `<div class="asked">${was}</div><p class="q">${lines('정답이에요. 이 문장에서 거짓인 부분은 어디일까요?')}</p><div class="segs" lang="en">${q.seg.map((s, i) => `<button type="button" class="seg" data-s="${i}">${en(s.replace('*', ''))}</button>`).join('')}</div>`;
  $('sheetFoot').hidden = true; if (b.scrollHeight > b.clientHeight + 1) b.firstElementChild.outerHTML = `<details class="asked"><summary>문제 다시 보기</summary>${was}</details>`;
  b.scrollTop = 0; $('sheetFoot').innerHTML = ''; $('sheetTitle').focus({preventScroll:true});
}
let pending = null;
const more = q => q.more ? `<h3>함께 알아 두기</h3><p>${esc(knit(q.more))}</p>` : '';
// 풀이 한 줄. "세후 이자: 10 × 6% = 0.6"에서 식이 남은 자리에 안 들어가면 식째로 아랫줄에서 시작함. 계산 문제는 마지막 줄이 답이라 굵게 씀
const stepsOf = q => q.steps ? `<ol class="steps${q.kind === 'num' ? ' sum-up' : ''}">${q.steps.map(s => { const [, k, v] = /^(.+?: )(.+)$/.exec(s) || ['', '', s]; return `<li>${esc(k)}${v.split(/, (?=\D)/).map((x, i, l) => `<span class="ln">${esc(x)}${l[i + 1] ? ',' : ''}</span>`).join(' ')}</li>`; }).join('')}</ol>` : '';
// CFA 요약노트로 가는 줄. l은 문항의 절(SECS의 열쇠) 목록. 하던 화면은 두고 새 창으로 엶
const noteTo = l => { const s = Object.keys(SECS).filter(k => l.includes(k)); return s.length ? `<p class="note-to"><span>요약노트</span>${s.map(k => `<a href="${NOTE_URL}${k.split('-')[0]}/${SECS[k][0]}" target="_blank" rel="noopener"><small>${SECS[k][0]}</small> ${esc(SECS[k][1])}</a>`).join('')}</p>` : ''; };
// 계산 문제의 틀린 보기: 어떻게 하면 나오는 값인지. 내가 낸 값이나 고른 보기와 같은 줄을 짚어 줌
function slipsOf(q, res, chosen, expr){
  const mine = k => !res.ok && (chosen ? k === chosen : expr !== '' && sameNum(q, expr, optNum(q.o[k])));
  return `<h3>자주 나오는 오답</h3><ul class="slips">${OPTS.filter(k => !isAns(q, k)).map(k => `<li${mine(k) ? ' class="mine"' : ''}><b lang="en">${en(q.o[k])}</b><span>${mine(k) ? `<small>${chosen ? '내가 고른 답' : '내가 낸 값'}</small>` : ''}${esc(q.notes?.[k] || '')}</span></li>`).join('')}</ul>`;
}
// 해설. 오답 노트에서도 씀
function explain(q, {res = {ok:true}, chosen = null, order = OPTS, expr = '', plain} = {}){
  const list = stepsOf(q); let h = '';
  if (res.tried !== undefined && !res.crit) h += `<p class="src">${lines('정답은 맞혔어요. 거짓인 부분은 아래 붉은 글자예요.')}</p>`;
  if (q.kind === 'num') return h + `<p class="q">${res.ok && !plain ? '정답' : '정답은'} <span class="nb">${numText(q)}</span>${!res.ok && chosen === null ? ` <span class="false nb">${fmt(expr)}${q.unit || ''}</span>` : !res.ok && chosen ? ` <span class="false nb" lang="en">${en(q.o[chosen])}</span>` : ''}</p><div class="why"><h3>푸는 법</h3><p>${esc(knit(q.hint))}</p>${list}${slipsOf(q, res, chosen, expr)}${more(q)}${noteTo([q.s])}</div><div class="again">${body(q)}</div>`;
  const ans = q.seg ? q.seg.map(s => s[0] === '*' ? `<span class="false">${en(s.slice(1))}</span>` : en(s)).join(' ') : en(q.o[q.a]);
  return h + `<p class="q ans" lang="en">${ans}</p><div class="why"><h3>${q.seg ? '왜 거짓일까' : '왜 이것일까'}</h3><p>${esc(knit(q.fix))}</p>${list}${more(q)}${noteTo([q.s])}</div>
    <div class="again">${body(q)}<div class="opts">${order.map((k, i) => `<div class="opt ${isAns(q, k) ? 'good' : k === chosen ? 'bad' : ''}"><span class="k">${ABC[i]}</span><span><span lang="en">${en(q.o[k])}</span>${isAns(q, k) ? '<small>정답</small>' : k === chosen ? '<small>내가 고른 답</small>' : ''}${q.notes?.[k] ? `<small class="n">${esc(knit(q.notes[k]))}</small>` : ''}</span></div>`).join('')}</div></div>`;
}
function result(res, chosen){
  clock(false); const o = S.open, q = curQ(), order = o.order, expr = o.expr; res.safe = o.safe; res.sure = o.sure; res.fast = o.fast ?? +(spent() <= QUICK); let go, stake;
  if (o.at === 'event'){ S.open = null; const out = E.eventAnswer(S, q.id, res); pending = {event:1}; go = '확인'; stake = out; }
  else { const c = {...S.fight.hand[o.i]}, old = prog[q.id]?.last === 'wrong', ev = E.play(S, o.i, o.h, res); pending = {ev, c, res, h:o.h, old}; S.open = null; stake = res.ok ? (res.crit || res.sure && !c.curse ? '치명타' : res.half ? '위력 감소' : '발동') : '불발'; go = !res.ok ? '알겠어요' : c.curse ? '저주 풀기' : ev.some(x => x.t === 'hit') ? '때리기' : '카드 내기'; }
  save(); reveal(q, stake, explain(q, {res, chosen, order, expr}), res.ok, go);
}
// 채점한 뒤의 화면: 해설과 도장, 아래에 단추 하나
function reveal(q, stake, html, ok, go){
  head(q, stake); $('sheetBody').innerHTML = html; $('sheetBody').scrollTop = 0; $('sheetFoot').hidden = false; $('sheetFoot').innerHTML = `<button type="button" class="btn primary full" data-go>${go}</button>`;
  const st = document.createElement('div'); st.className = 'seal-stamp' + (ok ? '' : ' no'); st.textContent = ok ? '승인' : '반려'; $('paper').append(st);
  setTimeout(() => { st.style.transition = 'opacity .4s'; st.style.opacity = 0; }, 1100);
  $('paper').classList.remove('thunk'); void $('paper').offsetWidth; $('paper').classList.add('thunk'); ok ? sfx.stamp() : sfx.no(); $('sheetFoot').querySelector('button').focus({preventScroll:true});
}
/* 알림 창 */
function pop(title, html, ok = '닫기', fn, no){
  const d = $('pop'); $('popT').innerHTML = title; $('popB').innerHTML = html; $('popF').innerHTML = `${no ? `<button type="button" class="btn" data-no>${no}</button>` : ''}<button type="button" class="btn${fn ? ' primary' : ''}" data-ok>${ok}</button>`; $('popF').hidden = ok === null;
  $('popF').onclick = e => { const b = e.target.closest('button'); if (!b) return; d.close(); if ('ok' in b.dataset && fn) fn(); };
  $('popB').onclick = null; if (!d.open) d.showModal(); $('popB').scrollTop = 0; return $('popB');
}
$('pop').onclick = e => { if (e.target === $('pop')) $('pop').close(); };
let toastT; function toast(t){ $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, 2400); }

addEventListener('keydown', e => {
  if ($('pop').open || e.ctrlKey || e.metaKey || e.altKey) return;
  if ($('sheet').hidden){ if (/^[123]$/.test(e.key) && !$('battle').hidden && $('story').hidden && onRule()) $('rule').children[e.key - 1]?.click(); return; }   // 판정 카드를 고른 동안 1·2·3으로 답
  if (S?.open?.stage === 'ask' && curQ().kind === 'num' && !S.open.half){
    const k = {'*':'×','/':'÷','-':'−','Backspace':'⌫','Escape':'지움'}[e.key] || e.key;
    if (/^([\d.+=%]|×|÷|−|⌫|지움)$/.test(k)){ e.preventDefault(); return press(k); }
    if (e.key === 'Enter' && (e.target.tagName !== 'BUTTON' || 'lcd' in e.target.dataset && S.open.expr)){ e.preventDefault(); const b = $('sheetFoot').querySelector('[data-submit]'); b.disabled ? press('=') : b.click(); }
  } else { const n = {KeyA:1, KeyB:2, KeyC:3}[e.code] || e.key; if (/^[1-5]$/.test(n)) $('sheetBody').querySelectorAll('button.opt,button.seg')[n - 1]?.click(); }   // 보기 셋, 거짓 찾기 조각은 다섯까지
});
addEventListener('resize', () => { if (S?.phase === 'battle' && !$('battle').hidden && !busy){ hand(); Scene.layout(); foeSeat(); } });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
Scene.mount($('foe'));
