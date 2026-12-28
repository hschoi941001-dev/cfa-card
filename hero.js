// 동료(대기실에 선 한 사람)와 보관함(쇠 캐비닛)
/* 함께 쓰는 조각: 등급 보석, 물건 그림, 조건 막대 */
let heroSel = null, heroWay = 0, heroDx = 0;                                    // 보고 있는 동료. 쓸어 넘길 때 새 동료가 걸어 들어올 쪽(1 오른쪽, -1 왼쪽)과 손을 뗀 자리
const gemPic = g => `<img class="gs-gem" src="ui/gem${g}.webp" width="90" height="90" alt="${GRADE[g]}" draggable="false">`;
const anyIcon = n => /^[eu]-/.test(n) ? eu(n) : gi(n);
const needBar = n => { const v = G.needNow(n); return `<span class="bar gold"><i style="transform:scaleX(${v / n[1]})"></i><b>${v} / ${n[1]}</b></span>`; };
const pctTie = t => t.replace(/%(?=[가-힣])/g, '%\u2060');                           // '90%'와 '에서' 사이에서 줄이 갈리지 않게
const duoNames = l => G.combos(l).map(c => `<span class="nb">${COMBOS[c].name}</span>`).join(', ');
// 고르는 창을 열면 스크롤 상자가 아니라 첫 항목에 포커스를 둠
const first = b => { b.querySelector('button:not([disabled])')?.focus({preventScroll:true}); return b; };
// 창 속을 다시 그린 뒤 고른 자리로 포커스를 되돌림
const holdFocus = (b, q = '[aria-pressed=true]') => b.querySelector(q)?.focus({preventScroll:true});
// 열려 있는 아래 창의 속만 바꿈. 창을 다시 열면 올라오는 움직임이 되풀이됨
const lowSet = (title, html) => { const d = $('pop'); if (!d.open || !d.classList.contains('low')) return lowPop(title, html); $('popT').innerHTML = title; $('popB').innerHTML = html; return $('popB'); };

/* 동료 */
// 그림마다 [화면 가운데에 놓을 자리, 두 발의 왼쪽 끝, 오른쪽 끝]. 그림 폭에 대한 비율
const STANCE = {pen:[.45,.02,.73], abacus:[.53,.07,1], shield:[.52,.03,.99], audit:[.46,.02,.66], collect:[.52,.16,1], foreman:[.48,.02,.9], courier:[.47,.21,.79], rookie:[.5,.26,.8], stoker:[.48,.18,.85], scale:[.49,.23,.7], sweeper:[.48,.1,1], cook:[.51,.26,.69], guard:[.43,0,.53], changer:[.48,0,.87], tailor:[.5,.21,.85], winder:[.47,.21,.82]};
const stand = h => { const [c, a, b] = STANCE[h] || [.5, .2, .8]; return `--c:${c};--a:${a};--b:${b}`; };
// 얼굴 띠의 차례: 함께 가는 셋, 사무실에 있는 동료, 아직 합류하지 않은 동료
const crew = () => { const all = Object.keys(HEROES), p = M().party; return [...p, ...all.filter(h => G.open(h) && !p.includes(h)), ...all.filter(h => !G.open(h))]; };
const crewMedal = h => {
  const on = M().party.includes(h), off = !G.open(h), sel = h === heroSel;
  return `<button type="button" class="medal${on ? ' on' : ''}${off ? ' off' : ''}${sel ? ' sel' : ''}" data-hero="${h}" aria-pressed="${sel}" aria-label="${HEROES[h].name}${on ? ', 함께 가는 중' : off ? ', 합류 전' : ''}">${face(h)}${off ? '' : `<small>${M().heroes[h].lv}</small>`}${todo(h) ? '<i class="dot"></i>' : ''}</button>`;
};
function vHero(){
  const l = crew(), p = M().party; if (!l.includes(heroSel)) heroSel = p[0];
  const h = heroSel, k = HEROES[h], H = M().heroes[h], off = !G.open(h), at = l.indexOf(h), n = l.filter(G.open).length, old = document.querySelector('.hs'), was = old?.dataset.who;
  const way = was && was !== h ? heroWay || Math.sign(at - l.indexOf(was)) : 0, x0 = old?.querySelector('.hs-strip').scrollLeft, dx = heroDx; heroWay = heroDx = 0;
  queueMicrotask(() => crewAt(x0)); [1, l.length - 1].forEach(d => { new Image().src = `img/${artOf(l[(at + d) % l.length])}-idle.webp`; });
  const man = (x, c, s = '') => `<span class="hs-man ${c}${G.open(x) ? '' : ' off'}" style="${stand(x)};--way:${way}${s}">${img(x)}</span>`;
  const gear = s => { const it = H[s] && G.find(H[s]); return `<button type="button" class="cell ${it ? 'r' + it.g : 'x'}" data-slotgear="${s}" aria-label="${s === 'w' ? '무기' : '장신구'}, ${it ? `${GRADE[it.g]} ${G.gearName(it)}` : '비어 있음'}">${gi(it ? it.k : s === 'w' ? 'w-' + h : 'a-badge')}${bare(h, s) ? '<i class="dot"></i>' : ''}</button>`; };
  const trait = (lv, i) => { const t = TRAITS[H.tr[i]], lock = H.lv < lv; return `<button type="button" class="hs-tr${lock ? ' lock' : t ? ' on' : ''}" data-trait="${i}" ${lock ? 'disabled' : ''} aria-label="선택 특성, ${lock ? `${lv}레벨에 열림` : t ? t.name : '비어 있음'}"><span>${lock ? '' : t ? gi('t-' + t.k) : eu('u-plus')}</span><b>${lock ? `${lv}레벨` : t ? t.name : '특성'}</b>${G.freeTrait(h) === i ? '<i class="dot"></i>' : ''}</button>`; };
  const door = (id, icon, name, dot) => `<button type="button" class="hs-b" data-dlg="${id}"><span class="iconbtn">${icon}</span><b>${name}</b>${dot ? '<i class="dot"></i>' : ''}</button>`, pow = off ? 0 : Math.round((1 + G.kit(h).pow) * 100);
  return `<section class="hs${way ? ' hs-turn' : ''}" data-who="${h}" aria-label="${k.name}"><div class="hs-hall"></div><p class="hs-n" aria-label="동료 ${l.length}명 가운데 ${n}명 합류">${n} / ${l.length}</p>
    <div class="hs-floor">${way && !calm() ? man(was, 'out', `;--dx:${dx}px`) : ''}${man(h, way ? 'in' : '')}</div>
    ${off ? '' : `<div class="hs-side hs-l">${gear('w')}${gear('a')}</div><div class="hs-side hs-r">${TRAIT_LV.map(trait).join('')}</div>`}
    <div class="hs-low"><div class="hs-name"><div class="tag hs-plate"><span class="hs-lv" aria-label="${off ? '합류 전' : `${H.lv}레벨`}">${off ? gi('m-lock') : H.lv}</span><h2>${k.name}</h2><small>${k.role}</small>${off ? '' : gemPic(H.g)}</div>
      ${off ? '' : `<span class="bar blue"><i style="transform:scaleX(${H.lv < MAXLV ? H.xp / xpNeed(H.lv) : 1})"></i><b>${H.lv < MAXLV ? `경험치 ${H.xp} / ${xpNeed(H.lv)}` : '최고 레벨'}</b></span>`}
      <p class="hs-tags"><span class="tag"><b>특기</b>${k.good}</span>${off ? '' : `<span class="tag" aria-label="기본 위력 ${pow}%">${eu('e-atk')}${pow}%</span>`}</p></div>
      <div class="hs-deck">${door('act', eu('e-charge'), '기술')}${off ? `<div class="hs-need"><b>${k.need[0]}</b>${needBar(k.need)}</div>` : `${door('skill', eu('e-draw'), '스킬', G.openSkill(h) >= 0)}${p.includes(h) ? `<p class="hs-with">${eu('u-check')}함께 가는 중</p>` : `<button type="button" class="btn gold" data-join="${h}">함께 가기</button>`}${STORY[`saga_${h}_1`] ? door('saga', gi('m-story'), '사연', sagaNew(h)) : '<i></i>'}${door('up', eu('u-crown'), '승급', G.promoteInfo(h)?.ok)}`}</div>
      <div class="hs-tray"><div class="hs-strip" role="group" aria-label="동료 고르기">${l.map((x, i) => (i === p.length || i === n ? '<i class="hs-gap"></i>' : '') + crewMedal(x)).join('')}</div></div></div></section>`;
}
// 고른 얼굴을 띠 가운데로. x0은 다시 그리기 전의 자리
function crewAt(x0){
  const s = document.querySelector('.hs-strip'), b = s?.querySelector('.sel'); if (!b) return; document.querySelector('.hs-man.out')?.addEventListener('animationend', e => e.currentTarget.remove());
  const x = b.offsetLeft + b.offsetWidth / 2 - s.clientWidth / 2; s.scrollLeft = x0 ?? x; if (x0 !== undefined) s.scrollTo({left:x, behavior:calm() ? 'auto' : 'smooth'});
}
// 인물을 옆으로 쓸면 띠에서 옆에 있는 동료로
let swipe = null;
$('hubMain').addEventListener('pointerdown', e => { const f = e.target.closest('.hs-floor'); swipe = f && {x:e.clientX, id:e.pointerId, man:f.lastElementChild}; });
addEventListener('pointermove', e => { if (swipe?.id === e.pointerId) swipe.man.style.setProperty('--dx', (e.clientX - swipe.x) * .6 + 'px'); });
['pointerup','pointercancel'].forEach(t => addEventListener(t, e => {
  if (swipe?.id !== e.pointerId) return; const {x, man} = swipe, dx = e.clientX - x; swipe = null;
  if (t === 'pointerup' && Math.abs(dx) > 40 && tab === 'hero'){ const l = crew(); heroWay = dx < 0 ? 1 : -1; heroDx = dx * .6; heroSel = l[(l.indexOf(heroSel) + heroWay + l.length) % l.length]; sfx.card(); return hub(); }
  man.classList.add('hs-back'); man.style.removeProperty('--dx');
}));
$('hubMain').addEventListener('click', e => { const d = e.target.closest('button')?.dataset; if (d?.dlg){ sfx.card(); heroDlg[d.dlg](heroSel); } else if (d?.hero) sfx.card(); });

/* 단추 줄에서 여는 창 넷 */
// 조합 특성: 두 얼굴을 맞대고, 둘이 함께 가는 중이면 금테
const duoHtml = h => Object.values(COMBOS).filter(c => c.of.includes(h)).map(c => { const p = c.of.find(x => x !== h), on = c.of.every(x => M().party.includes(x)) ? ' on' : ''; return `<li class="ha-duo${on}"><span class="ha-two"><span class="medal${on}">${face(h)}</span><span class="medal${on}${G.open(p) ? '' : ' off'}">${face(p)}</span></span><p><b>${c.name}</b><small>${on ? '켜짐' : `${wa(HEROES[p].name)} 함께`}</small><span>${pctTie(c.text)}</span></p></li>`; }).join('');
// 스킬 글에서 뜻에 맞는 그림을 고름. 위에서부터 먼저 맞는 것
const SKILL_PIC = [[/적의 방어/, 'e-pierce'], [/첫 공격/, 'e-def'], [/줄이는 적의 공격|적의.*공격.*감소/, 'e-cut'], [/다른 적|다음 적/, 'e-all'], [/상각/, 'e-burn'], [/뽑|되돌림/, 'e-draw'], [/충전/, 'e-charge'], [/(회복하는|넘기는) 기력|기력 \d+ 회복/, 'e-energy'], [/(회복하는|흡수하는) 체력|체력 \d+ 회복/, 'e-heal'], [/잔돈/, 'm-coin'], [/저주/, 'i-curse'], [/저장하는/, 'i-grow'], [/방출 피해/, 'e-atk'], [/방어/, 'e-def'], [/막는/, 'w-shield'], [/압력/, 'e-over'], [/돌려줌|틀리면 다음/, 'e-grudge'], [/지치지/, 'u-heart'], [/치명타/, 'u-info'], [/이하이면/, 'e-finish'], [/때마다|연속/, 'i-grow'], [/환율/, 'u-swap']];
const skillPic = t => (SKILL_PIC.find(x => x[0].test(t)) || [0, 'e-atk'])[1];
const heroDlg = {
  act(h){                                                                        // 싸우는 모습과 충전 칸, 고유 특성, 조합 특성
    const k = HEROES[h], need = G.open(h) ? G.kit(h).need : k.gauge;
    lowPop('기술', `<div class="ha-pic"><img src="img/${artOf(h)}-act.webp" alt=""><h3>${k.act.name}</h3><span class="ha-pips" role="img" aria-label="충전 ${need}칸">${'<i></i>'.repeat(need)}</span></div><p class="ha-t">${pctTie(k.act.text)}<small>문제를 맞혀 ${need}칸을 채우면 쓸 수 있어요</small></p><p class="ha-t"><b>고유 특성</b>${pctTie(k.trait)}</p><ul>${duoHtml(h)}</ul>`);
  },
  skill(h, at){                                                                  // 레벨마다 두 장 가운데 하나
    const H = M().heroes[h], k = HEROES[h], due = G.openSkill(h), i = at ?? (due >= 0 ? due : Math.max(0, SKILL_LV.filter(l => H.lv >= l).length - 1)), lock = H.lv < SKILL_LV[i];
    lowSet('스킬', `<div class="hk-way">${SKILL_LV.map((l, j) => { const shut = H.lv < l; return `<button type="button" class="hk-n${shut ? ' lock' : H.sk[j] ? ' got' : ''}${j === i ? ' on' : ''}" data-lv="${j}" aria-pressed="${j === i}" aria-label="${l}레벨 스킬${shut ? ', 잠김' : ''}"><span>${shut ? '' : l}</span><b>${l}레벨</b>${!shut && !H.sk[j] ? '<i class="dot"></i>' : ''}</button>`; }).join('')}</div>
      <div class="hk-pair">${k.skills[i].map(s => { const on = H.sk[i] === s.id; return `<button type="button" class="hk-card${on ? ' on' : H.sk[i] ? ' no' : ''}" data-skill="${i}:${s.id}" aria-pressed="${on}" ${lock ? 'disabled' : ''}>${anyIcon(skillPic(s.text))}<b>${s.name}</b><span>${pctTie(s.text).replace(/에서 (?=\d)/g, '에서 <wbr>')}</span></button>`; }).join('')}</div><p class="hp-say">${lock ? `${SKILL_LV[i]}레벨에 열려요` : '판이 끝나면 언제든 바꿀 수 있어요'}</p>`).onclick = e => {
      const d = e.target.closest('button')?.dataset; if (!d) return; if (d.lv){ sfx.card(); return heroDlg.skill(h, +d.lv); } if (!d.skill) return;
      const [j, id] = d.skill.split(':'); G.pickSkill(h, +j, id); sfx.stamp(); save(); hub(); heroDlg.skill(h, +j); $('popB').querySelector('.hk-card.on')?.classList.add('new');
    };
    holdFocus($('popB'), '.hk-n.on');
  },
  saga(h){                                                                       // 3·6·9레벨에 차례로 열리는 세 장면
    const n = M().saga[h] || 0, lv = M().heroes[h].lv;
    lowPop('사연', `<p class="hf-bio">${HEROES[h].bio}</p><div class="hf-film">${sagasOf(h).map((l, i) => { const can = lv >= l && i <= n; return `<button type="button" class="hf-cut c${i}" data-saga="${i}" style="--bg:url(img/${placeOf(`saga_${h}_${i + 1}`)}.webp)" ${can ? '' : 'disabled'}><span>${img(h)}${can ? '' : gi('m-lock')}</span><b>${['첫째','둘째','셋째'][i]}</b><small>${lv < l ? `${l}레벨에 열림` : i > n ? '앞 사연 먼저' : i < n ? '다시 보기' : '새 사연'}</small>${can && i === n ? '<i class="dot"></i>' : ''}</button>`; }).join('')}</div>`).onclick = e => {
      const b = e.target.closest('[data-saga]'); if (!b) return; const i = +b.dataset.saga; M().saga[h] = Math.max(n, i + 1); $('pop').close(); story(`saga_${h}_${i + 1}`, () => { save(); hub(); }, i < n);
    };
  },
  up(h){                                                                         // 지금 등급에서 다음 등급으로
    const H = M().heroes[h], k = HEROES[h], pr = G.promoteInfo(h), pic = g => `<span class="hu-pic"><span class="cell r${g}">${face(h)}</span>${gemPic(g)}<b>${GRADE[g]}</b></span>`;
    if (!pr) return lowPop('승급', `<div class="hu-way">${pic(H.g)}</div><p class="hu-t">최고 등급이에요</p>`);
    const need = (icon, v, goal, name) => `<li class="${v >= goal ? 'ok' : ''}"><span class="hu-cup" style="--k:${Math.min(1, v / goal)}">${anyIcon(icon)}</span><b>${v} / ${goal}</b><small>${name}</small></li>`;
    lowPop('승급', `<div class="hu-way">${pic(H.g)}${eu('u-next')}${pic(H.g + 1)}</div><p class="hu-t">${HGRADE_TEXT[H.g + 1]}</p><ul class="hu-need">${need('i-grow', H.lv, pr.lv, '레벨')}${need('m-star', H.spec.length, pr.sp, '특기 문제')}${need('m-ink', M().ink, pr.ink, '잉크')}</ul><p class="hp-say">특기 문제: ${k.spText}</p><button type="button" class="btn gold full" data-promote ${pr.ok ? '' : 'disabled'}>승급하기</button>`).onclick = e => {
      if (!e.target.closest('[data-promote]') || !G.promote(h)) return; sfx.win(); save(); hub();
      pop('승급', `<div class="hu-win">${img(h)}${gemPic(M().heroes[h].g)}</div><p class="hu-t"><b>${GRADE[M().heroes[h].g]} ${k.name}</b>${HGRADE_TEXT[M().heroes[h].g]}</p>`, '확인');
    };
  }
};

/* 동료 고르기. 카드 한 장(누구와 바꿀까)과 얼굴 격자(누구와 갈까) */
function heroRow(h, at, {off = '', duo = '', dot = 0} = {}){
  const H = M().heroes[h];
  return `<button type="button" class="hm-card" ${at} ${off ? 'disabled' : ''}><span class="hm-pic" style="${stand(h)}">${img(h)}</span><b>${HEROES[h].name}</b><small>${gemPic(H.g)}${H.lv}레벨</small>${duo ? `<small class="hm-duo">${duo}</small>` : ''}${off ? `<small>${off}</small>` : ''}${dot ? '<i class="dot"></i>' : ''}</button>`;
}
function partyDlg(i){
  const l = M().party, now = l[i], list = [now, ...Object.keys(HEROES).filter(h => G.open(h) && !l.includes(h)), ...l.filter(h => h !== now)];
  const b = lowPop('누구와 갈까', `<div class="hp"><div class="hp-who"></div><div class="hp-faces">${list.map(h => { const by = l.includes(h) && h !== now; return `<button type="button" class="medal${l.includes(h) ? ' on' : ''}" data-who="${h}" ${by ? 'disabled' : ''} aria-label="${HEROES[h].name}${by ? ', 함께 감' : ''}">${face(h)}<small>${M().heroes[h].lv}</small></button>`; }).join('')}</div><button type="button" class="btn gold full">이 동료와 가기</button></div>`);
  const see = h => {
    const k = HEROES[h], H = M().heroes[h], duo = duoNames(l.map((x, j) => j === i ? h : x)); b.querySelectorAll('.medal').forEach(m => m.setAttribute('aria-pressed', m.dataset.who === h)); b.querySelector('.gold').dataset.h = h;
    b.querySelector('.hp-who').innerHTML = `<span class="hm-pic" style="${stand(h)}">${img(h)}</span><div><h3>${k.name}</h3><p class="hp-lv">${gemPic(H.g)}<span>${H.lv}레벨</span><span>${k.role}</span></p><p class="hp-good"><b>특기</b>${k.good}</p><p class="hp-duo${duo ? '' : ' no'}">${duo ? `조합 ${duo}` : '활성화된 조합 없음'}</p></div>`;
  };
  see(now); holdFocus(b);
  b.onclick = e => { const d = e.target.closest('button')?.dataset; if (d?.who){ sfx.card(); return see(d.who); } if (!d?.h) return; $('pop').close(); meetFirst(d.h, () => { l[i] = d.h; sfx.stamp(); save(); hub(); }); };
}

/* 선택 특성 고르기: 갈래마다 책갈피 하나, 이름표를 누르면 아래에 설명 */
const TRAIT_PIC = {opener:'e-atk', streak:'i-grow', closer:'e-finish', heavy:'e-over', handy:'r-calc', sharp:'u-info', grit:'u-heart', payback:'e-grudge', brawl:'e-all', mopup:'n-elite', tidy:'e-def', tough:'u-heart', steady:'i-guard', guardian:'w-shield', nurse:'e-heal', careful:'u-help', calm:'e-cut', last:'r-safe', thrift:'m-coin', early:'e-energy', ready:'e-charge', stamina:'c-coffee', refund:'u-swap', helper:'n-camp', curious:'m-codex', memo:'a-memo'};
function pickTrait(h, i){
  const l = M().heroes[h].tr, of = k => Object.keys(TRAITS).filter(t => TRAITS[t].k === k).sort((a, b) => G.openTrait(b) - G.openTrait(a));
  let t = l[i] || Object.keys(TRAITS).find(x => G.openTrait(x) && !l.includes(x)) || 'opener', kind = TRAITS[t].k; const b = lowPop('선택 특성', '<div class="hp"></div>');
  const draw = () => {
    const x = TRAITS[t], at = l.indexOf(t), open = G.openTrait(t);
    b.firstChild.innerHTML = `<div class="hp-tabs">${Object.entries(TRAIT_KIND).map(([k, n]) => `<button type="button" class="${k === kind ? 'on' : ''}" data-kind="${k}" aria-pressed="${k === kind}">${gi('t-' + k)}<span>${n}<small>${of(k).filter(G.openTrait).length} / ${of(k).length}</small></span></button>`).join('')}</div>
      <div class="hp-plates">${of(kind).map(q => { const can = G.openTrait(q); return `<button type="button" class="hp-pl${can ? '' : ' lock'}" data-see="${q}" aria-pressed="${q === t}">${can ? anyIcon(TRAIT_PIC[q] || 't-' + kind) : gi('m-lock')}<b>${TRAITS[q].name}</b>${l.includes(q) ? eu('u-check', 'set') : ''}</button>`; }).join('')}</div>
      <div class="hp-spec"><h3>${x.name}${at >= 0 && at !== i ? '<small>다른 칸에 달려 있음</small>' : ''}</h3><p>${pctTie(x.text)}</p></div>${open ? at === i ? '<button type="button" class="btn full" data-t="">떼기</button>' : `<button type="button" class="btn gold full" data-t="${t}">달기</button>` : `<div class="hs-need"><b>${x.need[0]}</b>${needBar(x.need)}</div>`}`;
  };
  draw(); holdFocus(b, '.hp-pl[aria-pressed=true]'); b.onclick = e => {
    const d = e.target.closest('button')?.dataset; if (!d) return;
    if (d.kind){ kind = d.kind; t = l[i] && TRAITS[l[i]].k === kind ? l[i] : of(kind)[0]; sfx.card(); draw(); return holdFocus(b, '.hp-tabs .on'); } if (d.see){ t = d.see; sfx.card(); draw(); return holdFocus(b, '.hp-pl[aria-pressed=true]'); }
    if ('t' in d){ G.setTrait(h, i, d.t || null); sfx.stamp(); $('pop').close(); save(); hub(); }
  };
}

/* 장비 명세: 큰 칸, 이름, 등급, 효과와 할 수 있는 일. 보관함 아래 판, 장비 창, 장비 고르기가 함께 씀 */
const ripe = it => it.g < 4 && G.mates(it).length >= 2;                          // 같은 것 셋이 모여 합성할 수 있음
const gearCell = (it, on) => { const w = G.wornBy(it.u); return `<button type="button" class="cell r${it.g}${ripe(it) ? ' ripe' : ''}" data-gear="${it.u}" aria-pressed="${!!on}" aria-label="${GRADE[it.g]} ${G.gearName(it)}${w ? `, ${HEROES[w].name} 착용 중` : ''}">${gi(it.k)}${w ? face(w) : ''}${it.n ? '<i class="dot"></i>' : ''}</button>`; };
const wordy = it => G.gearText(it).length > 2;                                    // 효과가 셋(전설 무기)이면 그림 아래로 넓게 폄
function gearSpec(it, h){
  const w = G.wornBy(it.u), own = G.isW(it.k) ? it.k.slice(2) : h, n = Math.min(3, G.mates(it).length + 1);
  return `<div class="gs-top${wordy(it) ? ' gs-long' : ''}"><span class="cell r${it.g} gs-pic">${gi(it.k)}</span><div><h3>${G.gearName(it)}</h3><p class="gs-g">${gemPic(it.g)}${GRADE[it.g]}${w ? `<span>${face(w)}${HEROES[w].name} 착용 중</span>` : ''}</p></div><div class="gs-t">${G.gearText(it).map(t => `<p>${pctTie(t)}</p>`).join('')}</div></div>
    <div class="gs-act">${w && (!h || w === h) ? '<button type="button" class="btn" data-g="off">벗기</button>' : own ? `<button type="button" class="btn gold" data-g="on:${own}">${face(own)}착용</button>` : `<div class="gs-wear" role="group" aria-label="착용할 동료"><b>착용할 동료</b>${M().party.map(x => `<button type="button" class="medal on" data-g="on:${x}" aria-label="${HEROES[x].name} 착용">${face(x)}</button>`).join('')}</div>`}
    ${it.g < 4 ? `<button type="button" class="btn gs-two ${n < 3 ? 'gs-dim' : 'ripe'}" data-g="fuse" aria-disabled="${n < 3}"><b>합성</b><small>${n} / 3</small></button>` : ''}${w ? '' : `<button type="button" class="btn gs-two" data-g="sell"><b>팔기</b><small>${gi('m-ink')}${G.SELL[it.g]}</small></button>`}</div>`;
}
// 할 수 있는 일 넷. to는 명세의 큰 칸, done(새 장비)은 끝난 뒤 다시 그리기, back은 팔기를 그만두었을 때 돌아갈 곳
function gearAct(it, a, to, done, back){
  if (a === 'fuse' && !ripe(it)){ const b = to.closest('.gs').querySelector('[data-g=fuse]'); sfx.no(); b.classList.remove('gs-nope'); void b.offsetWidth; b.classList.add('gs-nope'); return $('pop').open ? 0 : toast('등급까지 같은 장비 3개가 필요해요'); }
  if (a === 'fuse') return gather(it, to, () => { const n = G.fuse(it.u); sfx.win(); save(); done(n); });
  if (a === 'sell'){ const go = () => { const ink = G.sell(it.u); sfx.stamp(); save(); done(); toast(`잉크 ${ink} 획득`); }; return it.g ? sellAsk(it, go, back) : go(); }
  a === 'off' ? G.unequip(G.wornBy(it.u), G.isW(it.k) ? 'w' : 'a') : G.equip(a.slice(3), it.u); sfx.stamp(); save(); done();
}
function sellAsk(it, yes, back){
  pop('장비 팔기', `<div class="big-i r${it.g}">${gi(it.k)}</div><p>${GRADE[it.g]} ${eul(G.gearName(it))} 팔까요?<br>팔면 되돌릴 수 없어요.</p>`, `팔기, 잉크 ${G.SELL[it.g]}`, yes, '그만두기'); $('popF').querySelector('[data-ok]').classList.replace('primary', 'red');
  if (back) $('popF').querySelector('[data-no]').addEventListener('click', () => setTimeout(back));
}
// 합성 연출 0.4초: 같은 장비 셋이 큰 칸으로 모임
function gather(it, to, then){
  if (calm()) return then();
  const host = to.closest('dialog') || $('hubMain'), T = to.getBoundingClientRect(), box = host.querySelector('.bx-grid,.hp-cells'), clip = box?.getBoundingClientRect(), fly = [it, ...G.mates(it).slice(0, 2)].map((x, i) => {
    const at = box?.querySelector(`[data-gear="${x.u}"]`), r = at?.getBoundingClientRect(), w = r ? r.width : T.width * .7, X = r ? r.left : T.left + T.width / 2 - w / 2 + (i - 1) * T.width, Y = r ? Math.max(clip.top - w / 2, Math.min(clip.bottom - w / 2, r.top)) : T.top - T.height * (i === 1 ? .9 : .5);
    const c = document.createElement('span'); c.className = `cell r${x.g} gs-fly`; c.innerHTML = gi(x.k); c.style.cssText = `left:${X}px;top:${Y}px;width:${w}px`; host.append(c); at?.classList.add('gs-gone');
    c.animate([{transform:'none'}, {transform:'translateY(-14px) scale(1.12)', offset:.3}, {transform:`translate(${T.left + T.width / 2 - X - w / 2}px,${T.top + T.height / 2 - Y - w / 2}px) scale(.5)`}], {duration:400, easing:'cubic-bezier(.4,0,.7,.4)', fill:'forwards'}); return c;
  });
  host.inert = true; sfx.card(); setTimeout(() => { host.inert = false; fly.forEach(c => c.remove()); then(); }, 400);
}
const born = b => b.querySelector('.gs-pic')?.classList.add('gs-born');              // 합성으로 생긴 장비가 큰 칸에 찍힘
function gearDlg(it, h){
  const b = pop(it.n ? '새 장비' : '장비', `<div class="gs">${gearSpec(it, h)}</div>`);
  b.onclick = e => { const a = e.target.closest('[data-g]')?.dataset.g; if (a) gearAct(it, a, b.querySelector('.gs-pic'), n => { $('pop').close(); hub(); if (n){ gearDlg(n, h); born(b); } }, () => gearDlg(it, h)); };
}
function pickGear(h, s, u = M().heroes[h][s]){
  const list = () => M().inv.filter(x => s === 'w' ? x.k === 'w-' + h : !G.isW(x.k)).sort((a, b) => (b.u === M().heroes[h][s]) - (a.u === M().heroes[h][s]) || b.g - a.g || (a.k < b.k ? -1 : 1)), title = s === 'w' ? '무기 고르기' : '장신구 고르기';
  u ??= list()[0]?.u; if (!u) return lowPop(title, `<div class="hp-none"><span class="cell x">${gi(s === 'w' ? 'w-' + h : 'a-badge')}</span><p>아직 없어요. 정예, 우두머리, 서류함에서 얻어요.</p></div>`);
  const b = lowPop(title, '<div class="hp"></div>'), draw = () => { const l = list(), top = b.querySelector('.hp-cells')?.scrollTop || 0; b.firstChild.innerHTML = `<div class="hp-cells">${l.map(x => gearCell(x, x.u === u)).join('')}${'<span class="cell x"></span>'.repeat(Math.ceil(l.length / 4) * 4 - l.length)}</div><div class="gs">${gearSpec(G.find(u), h)}</div>`; b.querySelector('.hp-cells').scrollTop = top; };
  draw(); holdFocus(b); b.onclick = e => {
    const d = e.target.closest('button')?.dataset; if (!d) return; if (d.gear){ u = +d.gear; const it = G.find(u); if (it.n){ it.n = 0; save(); } sfx.card(); draw(); return holdFocus(b); }
    if (d.g) gearAct(G.find(u), d.g, b.querySelector('.gs-pic'), n => { hub(); if (n){ u = n.u; draw(); return born(b); } $('pop').close(); if (d.g === 'sell' && list().length) pickGear(h, s); }, () => pickGear(h, s, u));
  };
}

/* 보관함: 책갈피 둘, 칸 격자, 아래 명세판 */
let bagTab = 'gear', bagSel = null, supSel = null;
const bagList = () => M().inv.slice().sort((a, b) => b.g - a.g || (a.k < b.k ? -1 : 1)), supList = () => Object.keys(SUPPLY).filter(k => M().supply[k] > 0);
const bagSpec = () => {
  if (bagTab === 'gear'){ const it = G.find(bagSel); return it ? gearSpec(it).replace(/(<\/?)h3/g, '$1h2') : '<p class="bx-none">전투에서 이기거나 서류함을 열면 장비를 얻을 수 있어요</p>'; }
  const c = SUPPLY[supSel]; return c ? `<div class="gs-top"><span class="cell r${c.g} gs-pic">${gi('c-' + supSel)}</span><div><h2>${c.name}</h2><p class="gs-g">${gemPic(c.g)}${GRADE[c.g]}<span>${M().supply[supSel]}개</span></p></div><div class="gs-t"><p>${c.text}</p></div></div><p class="bx-none">올라갈 때 ${G.squad(M().party).slots}개까지 자동으로 챙겨요</p>` : '<p class="bx-none">남은 소모품이 없어요</p>';
};
function vBag(){
  const l = bagList(), s = supList(), old = document.querySelector('.bx-grid'), top = old?.dataset.of === bagTab ? old.scrollTop : 0;
  if (!l.some(x => x.u === bagSel)) bagSel = l[0]?.u ?? null; if (!s.includes(supSel)) supSel = s[0] ?? null; queueMicrotask(() => bagFit(top));
  return `<section class="bx${l.some(wordy) ? ' bx-tall' : ''}"><div class="bx-tabs">${[['gear','장비',l.length],['sup','소모품',s.reduce((a, k) => a + M().supply[k], 0)]].map(([k, n, c]) => `<button type="button" class="${bagTab === k ? 'on' : ''}" data-bag="${k}" aria-pressed="${bagTab === k}">${n} <b>${c}</b></button>`).join('')}</div>
    <div class="bx-box"><div class="bx-grid" data-of="${bagTab}">${bagTab === 'gear' ? l.map(x => gearCell(x, x.u === bagSel)).join('') : s.map(k => `<button type="button" class="cell r${SUPPLY[k].g}" data-sup="${k}" aria-pressed="${k === supSel}" aria-label="${SUPPLY[k].name} ${M().supply[k]}개">${gi('c-' + k)}<small>${M().supply[k]}</small></button>`).join('')}<span class="cell x"></span></div></div>
    <div class="panel gs bx-spec" aria-live="polite">${bagSpec()}</div></section>`;
}
// 남는 자리를 빈 칸으로 채움. 물건이 다 보이면 줄을 높이에 맞춰 고르게 벌림
function bagFit(top){
  const g = document.querySelector('.bx-grid'); if (!g) return; const n = g.querySelectorAll('button').length, w = g.firstElementChild.offsetWidth, rows = Math.max(1, Math.floor((g.clientHeight + 13) / (w + 13))), all = Math.max(rows, Math.ceil(n / 4)), fit = all === rows;
  g.querySelectorAll('.x').forEach(c => c.remove()); g.insertAdjacentHTML('beforeend', '<span class="cell x"></span>'.repeat(all * 4 - n)); g.classList.toggle('bx-fit', fit); g.style.cssText = `--cell:${w}px;--pitch:${fit && rows > 1 ? (g.clientHeight - w) / (rows - 1) : w + 15}px`; if (top !== undefined) g.scrollTop = top;
  const b = g.querySelector('[aria-pressed=true]'); if (b && (b.offsetTop < g.scrollTop || b.offsetTop + w > g.scrollTop + g.clientHeight)) g.scrollTop = b.offsetTop - g.clientHeight / 2 + w / 2;
}
addEventListener('resize', () => { if (tab === 'bag') bagFit(); });
// 칸을 누르면 창 대신 아래 명세판이 바뀜. hub.js의 data-gear 처리보다 먼저 받음
$('hubMain').addEventListener('click', e => {
  const b = tab === 'bag' && e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.bag){ e.stopPropagation(); if (d.bag === bagTab) return; bagTab = d.bag; sfx.card(); return hub(); }
  if (d.gear || d.sup){ e.stopPropagation(); sfx.card(); if (d.gear){ bagSel = +d.gear; const it = G.find(bagSel); if (it.n){ it.n = 0; b.querySelector('.dot')?.remove(); save(); } } else supSel = d.sup; document.querySelectorAll('.bx-grid button').forEach(c => c.setAttribute('aria-pressed', c === b)); document.querySelector('.bx-spec').innerHTML = bagSpec(); return; }
  if (d.g){ e.stopPropagation(); const it = G.find(bagSel), at = bagList().indexOf(it); gearAct(it, d.g, document.querySelector('.bx-spec .gs-pic'), n => { if (n){ n.n = 0; bagSel = n.u; } else if (d.g === 'sell') bagSel = (bagList()[at] || bagList()[at - 1])?.u ?? null; hub(); if (n) born($('hubMain')); }); }
}, true);
