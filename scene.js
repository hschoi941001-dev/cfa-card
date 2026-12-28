// 전투 무대: 우리 편 셋과 적 1~3마리의 자리, 타격 연출. 규칙(engine.js)은 건드리지 않음.
// 그림 크기는 sizes.js(SPR). 우리 편은 ORDER의 앞쪽 인물이 뒤에 섬
const ORDER = ['winder','courier','stoker','scale','sweeper','abacus','changer','collect','pen','tailor','audit','cook','foreman','guard','rookie','shield'];
const BULKY = ['winder','courier','stoker','scale','rookie'];                 // 등짐이 큰 인물. 왼쪽 사람보다 뒤에 그려 얼굴을 가리지 않게 함
// 크기를 모르는 그림이 표에 적혀 있으면 이름의 앞부분이 같은 그림으로, 그것도 없으면 두꺼운 책으로 대신함(stock_npv가 없으면 stock)
const artOf = n => { const base = String(n).split('_')[0]; return SPR[n] ? n : SPR[base] ? base : 'tome'; };
/* 그림에 곱하는 크기. 1이면 우리 편과 같은 비율. 열쇠는 그림 이름(foes.js의 art)이고, 없으면 _ 앞의 이름, 그것도 없으면 1 */
const FS = {
  wraith:1.02, tome:1.06, stock:1.1, husk:1.02, bloat:1.18, lizard:1.02, debit:1.14, credit:1.14, jelly:1.04, mask:1.04, centi:1.08, egg:1.04, inspector:1.04, crate:1.12, box:1.16, signpost:1.08, snake:1.06, mite:.95, bee:.96, cog:.98, clerk:1.02,
  crab:1.06, belt:1.18, statue:1.06, bailiff:1.04, leech:1.04, doll:1.08, hound:1.04, fox:1.02, crow:1.04, broker:1.04, letter:1.14, notice:1.2, moth:1.04, gap:1.04, knight:1.04, ball:1.2, spider:1.08, deadline:1.22, pivot:1.18, parent:1.12, smog:1.06, stake:1.02
};
const scaleOf = n => FS[n] ?? FS[String(n).split('_')[0]] ?? 1;
const Scene = (() => {
  /* 우리 편은 왼쪽 앞, 적은 오른쪽 안쪽에 비스듬히 마주 섬. us 우리 편 가운데(폭 비율), k 우리 편 크기, from 적 구역이 시작되는 곳, foe 적 크기 */
  const LANE = {1:{us:[.13,.29,.455], k:1, from:.5, foe:1}, 2:{us:[.12,.265,.415], k:.94, from:.45, foe:.86}, 3:{us:[.11,.24,.375], k:.88, from:.41, foe:.7}};
  const RISE = .19, NEAR = .1;                                                // 적이 선 자리의 높이, 맞붙을 때 둘이 함께 서는 높이(무대 높이 비율)
  const BACK = [{up:0, k:1}, {up:.05, k:.95}, {up:.018, k:.96}];              // 여럿이면 앞뒤로 어긋나게 섬
  const RUSH = 'cubic-bezier(.6,0,1,.7)', zz = ms => new Promise(r => setTimeout(r, ms));
  const el = {}, pos = {}, size = {}, lone = {}, high = {};                             // 배우마다 요소, 가운데 x, 지금 배율, 혼자 설 때와의 비
  let st, W = 0, H = 0, foot = 60, team = [], front = '', list = [], at = 0, boxes = [];

  const pic = (a, k) => `<img class="${k}" src="img/${a}-${k}.webp" width="${SPR[a][k][0]}" height="${SPR[a][k][1]}" alt="" draggable="false">`;
  function actor(k, n, foe){
    const a = artOf(n), d = document.createElement('div'); d.className = 'actor ' + (foe ? 'enemy' : 'hero'); d.dataset.k = k; d.dataset.art = a;
    d.innerHTML = `<i class="shade"></i>${foe ? '<i class="ring"></i>' : ''}<div class="bob">${pic(a, 'idle') + pic(a, 'act')}</div>`; st.querySelector('#scene').append(d); return d;
  }
  function mount(stage){ st = stage; FX.mount(st.querySelector('canvas')); }
  function party(ids){
    const l = ids.slice().sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)); if (l.join() === team.join()) return;
    team.forEach(k => { el[k].remove(); delete el[k]; }); team = l; front = l[2];
    const z = [0]; for (let i = 1; i < l.length; i++) z[i] = z[i - 1] + (BULKY.includes(l[i]) ? -1 : 1); const low = Math.min(...z);
    l.forEach((k, i) => { el[k] = actor(k, k); el[k].style.setProperty('--z', 3 + z[i] - low); el[k].style.setProperty('--lag', -i * 1.1 + 's'); }); layout();
  }
  /* 적 세우기. l = [{id, out}], out은 이미 쓰러진 적. 부하가 오면 자리를 다시 나눔 */
  function foes(l, now = 0){
    const grow = list.length && l.length > list.length && l.slice(0, list.length).every((f, i) => f.id === list[i].id), sc = st.querySelector('#scene');
    if (grow){ sc.classList.add('flow'); setTimeout(() => sc.classList.remove('flow'), 340); }
    l.forEach((f, i) => {
      const k = 'f' + i; if (!el[k] || list[i]?.id !== f.id){ el[k]?.remove(); el[k] = actor(k, FOES[f.id]?.art || f.id, 1); el[k].classList.add('new'); el[k].style.setProperty('--z', 4 - i); el[k].style.setProperty('--lag', -i * .8 + 's'); }
      el[k].classList.remove('dead'); el[k].classList.toggle('gone', !!f.out); if (f.out) go(k, null, 1, 0);
    });
    for (let i = l.length; el['f' + i]; i++){ el['f' + i].remove(); delete el['f' + i]; }
    list = l.map(f => ({...f})); aim(now); layout(); for (const k in el){ void el[k].offsetWidth; el[k].classList.remove('new'); }
  }
  function aim(i){ at = i; const many = list.filter(f => !f.out).length > 1; list.forEach((f, k) => el['f' + k].classList.toggle('aim', many && k === i)); }
  const aimAll = on => list.forEach((f, k) => el['f' + k].classList.toggle('all', on && !f.out));   // 전체 공격 카드를 고른 동안 모두 표시
  function place(k, x, s, s1, up){
    const e = el[k], q = SPR[e.dataset.art]; pos[k] = x; size[k] = s; lone[k] = s1 / s; high[k] = up; e.style.left = x + 'px'; e.style.setProperty('--up', up + 'px');
    for (const p of ['idle','act']){ const i = e.querySelector('.' + p); i.style.width = q[p][0] * s + 'px'; i.style.height = q[p][1] * s + 'px'; i.style.marginLeft = -q[p][0] * s / 2 + 'px'; }
    e.style.setProperty('--w', Math.round(q.idle[0] * s) + 'px');
  }
  function layout(){
    const r = st.getBoundingClientRect(); if (!r.width) return;
    W = r.width; H = r.height; FX.size(); const n = Math.max(1, list.length), L = LANE[n] || LANE[3], low = H < 400, base = Math.round(H * RISE); foot = low ? 20 : 26; st.style.setProperty('--foot', foot + 'px'); st.classList.toggle('low', low);
    const crown = (low ? 84 : 100) + (n > 1 ? 44 : 50), room = H - foot - base - crown;                  // 위쪽 단추와 머리 위 이름표가 차지하는 높이를 뺀 나머지가 적의 키
    const wide = W * .56 / 512, tall = (H - foot) * .54 / 512, us = Math.min(wide, tall), x0 = L.from * W, lord = list.map(f => n > 1 && !!FOES[f.id]?.boss && list.some(o => !FOES[o.id]?.boss)), part = (W - 5 - x0) / Math.max(1, lord.reduce((a, b) => a + (b ? 1.4 : 1), 0)); let l = x0;   // 부하를 거느린 우두머리는 자리와 몸을 크게
    team.forEach((k, i) => place(k, L.us[i] * W, us * L.k * (FS[k] || 1), us * (FS[k] || 1), 0));
    boxes = list.map((f, i) => {
      const k = 'f' + i, q = SPR[el[k].dataset.art].idle, b = BACK[i] || BACK[2], up = base + (n > 1 ? b.up * H : 0), w = part * (lord[i] ? 1.4 : 1), big = lord[i] ? n > 2 ? 1.3 : 1.14 : 1, fs = scaleOf(el[k].dataset.art);
      const fit = (u, more, max) => Math.min(u * fs, (room - more) / q[1], max / q[0]), one = W * .7 / 512, s1 = fit(one, 0, W * .66), s = n === 1 ? s1 : fit(one * L.foe * big * b.k, b.up * H, w * (n < 3 ? 1.6 : lord[i] ? 1.7 : 1.5));
      place(k, l + w / 2, s, s1, up); const o = {l, w, base:foot + up, head:foot + up + q[1] * s}; l += w; return o;
    });
  }
  // 과목마다 다른 배경. 새 그림을 다 받은 뒤에 바꿔 빈 화면이 보이지 않게 함
  const HOME = 'bg-t1'; let scenery = HOME;
  function back(n){
    if (n === scenery) return; scenery = n; const b = st.querySelector('.bg'), put = v => { b.style.backgroundImage = v; b.parentElement.dataset.bg = v ? n : HOME; }; put(''); if (n === HOME) return;
    const i = new Image(); i.onload = () => { if (scenery === n) put(`url(${i.src})`); }; i.src = `img/${n}.webp`;
  }
  const half = (k, p) => SPR[el[k].dataset.art][p][0] * size[k] / 2, pose = (k, p) => el[k].classList.toggle('acting', p === 'act'), bob = k => el[k].querySelector('.bob');
  // g는 설 자리의 높이. 주지 않으면 제자리 높이 그대로
  const near = () => H * NEAR;
  function go(k, x, s, ms, ease = 'cubic-bezier(.16,1,.3,1)', g){ const e = el[k]; e.style.transition = ms ? `transform ${ms}ms ${ease}` : 'none'; e.style.transform = x === null ? '' : `translate(${x - pos[k]}px,${high[k] - (g ?? high[k])}px) scale(${s})`; if (!ms) void e.offsetWidth; }
  function mid(k, up = .5){ const e = el[k].querySelector(el[k].classList.contains('acting') ? '.act' : '.idle').getBoundingClientRect(), r = st.getBoundingClientRect(); return {x:e.left - r.left + e.width / 2, y:e.top - r.top + e.height * up}; }
  function replay(e, c, ms){ e.classList.remove(c); void e.offsetWidth; e.classList.add(c); setTimeout(() => e.classList.remove(c), ms); }
  function shake(big){ replay(st.querySelector('#scene'), big ? 'quake' : 'jolt', big ? 520 : 320); }
  function cine(ks, name){ st.classList.add('cine'); for (const k in el) el[k].classList.toggle('off', !ks.includes(k)); const t = st.querySelector('#skill'); t.textContent = name || ''; t.style.fontSize = ''; const k = t.clientWidth / t.scrollWidth; if (k < 1) t.style.fontSize = Math.floor(24 * k * 10) / 10 + 'px'; }   // 긴 이름은 한 줄에 들어가게 줄임
  async function release(){
    st.classList.remove('cine');
    for (const k in el){ el[k].classList.remove('off'); if (el[k].classList.contains('dead')) continue; pose(k, 'idle'); go(k, null, 1, 260); }
    await zz(200);
  }
  const fall = k => { const p = mid(k, .5), u = Math.min(1, size[k] * 3.4); el[k].classList.add('dead'); FX.shreds(p.x, p.y, 20, 1.1 * u + .2, 80); FX.ink(p.x, p.y, 16, '#0d0b0a', 1.2 * u); };

  // 우리 편 공격. o.at 맞는 적, o.all 함께 맞는 적들, o.down 이번에 쓰러지는 적들
  async function strike(who, kind, o, impact){
    const ks = (o.all?.length ? o.all : [o.at ?? at]).map(i => 'f' + i).filter(k => el[k]); if (ks.length > 1) return sweep(who, kind, o, ks, impact);
    const k = ks[0], m = Math.min(o.crit ? 1.56 : 1.38, (H * .88 - 44) / (size[who] * lone[who] * 512)), s = m * lone[who], sf = m * .9 * lone[k], fx = W * .72, cx = Math.max(W * .2, fx - half(who, 'act') * s * .92);
    cine([who, k], o.name); pose(who, 'act');
    go(who, cx - W * .3, s * .86, 0, '', near()); go(who, cx, s, 130, RUSH, near()); go(k, fx, sf, 130, undefined, near());
    el[who].style.zIndex = 6; await zz(135);
    const p = mid(k, .48); p.x -= half(k, 'idle') * lone[k] * .2;
    FX.hit(kind, p, o); replay(bob(k), o.crit ? 'struck2' : 'struck', 520); shake(o.crit); impact(p, [p]);
    await zz(o.crit ? 240 : 150); if (o.down?.length) fall(k);
    go(who, cx + W * .035, s * 1.02, 700, undefined, near()); if (!o.down?.length) go(k, fx + W * .05, sf * 1.02, 700, undefined, near());
    await zz(o.crit ? 820 : 560);
    el[who].style.zIndex = ''; await release();
  }
  // 전체 공격: 적을 모두 남기고 한꺼번에 때림
  async function sweep(who, kind, o, ks, impact){
    const s = Math.min(o.crit ? 1.3 : 1.18, (H * .88 - 44) / (size[who] * lone[who] * 512)) * lone[who], edge = Math.min(...ks.map(k => pos[k] - half(k, 'idle'))), cx = Math.max(W * .15, edge + W * .06 - half(who, 'act') * s);
    cine([who, ...ks], o.name); pose(who, 'act'); el[who].style.zIndex = 6;
    const g = H * RISE * .8; go(who, cx - W * .3, s * .86, 0, '', g); go(who, cx, s, 130, RUSH, g); ks.forEach(k => go(k, pos[k], 1.08, 130)); await zz(135);
    const ps = ks.map(k => mid(k, .5)); FX.sweep(kind, ps, o); ks.forEach((k, i) => setTimeout(() => replay(bob(k), o.crit ? 'struck2' : 'struck', 520), i * 45)); shake(true); impact(ps[0], ps);
    await zz(o.crit ? 240 : 170); (o.down || []).forEach(i => fall('f' + i));
    go(who, cx + W * .03, s * 1.02, 650, undefined, g); ks.forEach(k => { if (!el[k].classList.contains('dead')) go(k, pos[k] + W * .012, 1.08, 650); });
    await zz(o.crit ? 760 : 540); el[who].style.zIndex = ''; await release();
  }
  // 곁들인 피해: 제자리에 있는 다른 적들이 함께 맞음
  async function splash(ats, down, impact){
    ats.forEach(i => { const k = 'f' + i, p = mid(k, .5); FX.graze(p); replay(bob(k), 'struck', 520); impact(i, p); }); await zz(190); down.forEach(i => fall('f' + i)); await zz(down.length ? 420 : 170);
  }
  // 방어·보조
  async function support(who, o, impact){
    cine([who, ...team], o.name); pose(who, 'act'); el[who].style.zIndex = 6; go(who, o.guard ? W * .46 : W * .36, 1.16 * lone[who], 170, undefined, near());
    await zz(150);
    const x = W * .33, y = H * .62, r = Math.min(H * .36, W * .3);
    if (o.guard){ FX.ward(x + W * .12, y, r, '#8fc7e8'); FX.ring(x + W * .12, H * .88, r * 1.5, '#8fc7e8', {flat:.28}); FX.sparks(x + W * .12, y, 14, '#cfeaff', .7); if (!FX.calm()) shake(false); }
    else if (who === 'courier'){ FX.mails(x, y, 16, .9); FX.ring(x, y, r * 1.2, '#e8b23c'); FX.motes(x, H * .85, W * .2, 18, '#ffcf6a'); }
    else if (who === 'cook'){ FX.smoke(x, H * .8, W * .2, 14, '#e9d8c0'); FX.ring(x, H * .84, r * 1.3, '#e8a15c', {flat:.3}); FX.motes(x, H * .85, W * .2, 16, '#ffcf9a'); }
    else if (who === 'changer'){ FX.coins(x, y, 26, .8); FX.ring(x, y, r * 1.2, '#e8b23c'); FX.motes(x, H * .85, W * .2, 18, '#ffcf6a'); }
    else if (who === 'tailor'){ FX.tape(x, y, r * 1.5); FX.motes(x, H * .85, W * .2, 16, '#ffcf6a'); }
    else { FX.clock(x, y - 6, r, '#e8b23c'); FX.motes(x, H * .85, W * .2, 22, '#ffcf6a'); }
    if (o.heal) FX.motes(W * .28, H * .88, W * .24, 34, '#8fe0a4');
    impact(); await zz(640); el[who].style.zIndex = ''; await release();
  }
  // 손전등: 고른 적을 비춤
  async function lamp(who, i, o, impact){
    const k = 'f' + i, s = 1.16 * lone[who], cx = W * .3; cine([who, k], o.name); pose(who, 'act'); go(who, cx, s, 170, undefined, near()); await zz(160);
    const p = mid(k, .46), a = mid(who, .4); FX.beam(a.x + half(who, 'act') * s * .5, a.y, p.x, p.y, half(k, 'idle') * 1.1); replay(bob(k), 'struck', 520); impact(p); await zz(620); await release();
  }
  // 맞은 자국. n번째 타격
  function wound(sh, taken){
    const p = mid(sh, .42);
    if (taken){ for (let j = -1; j < 2; j++) FX.slash(p.x + j * 20, p.y + j * 6, 150, 2.2, '#b3171a', {delay:j * 34 + 34, thick:13, bend:.12}); FX.ink(p.x, p.y, 30, '#8d1410', 1.2, Math.PI, 2.4); FX.sparks(p.x, p.y, 10, '#ff9a7a'); replay(bob(sh), 'struck', 520); st.classList.add('bled'); }
    else { FX.ward(p.x + 26, p.y, 82, '#8fc7e8', {life:480}); FX.sparks(p.x + 50, p.y, 28, '#dff2ff', 1.2, 0, 2.4); FX.burst(p.x + 54, p.y, 48, '#8fc7e8'); }
    FX.stop(70); shake(taken > 11); return p;
  }
  // 적 공격. o.at 때리는 적, o.quick 여럿이 이어서 때릴 때의 짧은 동작(마지막에 rest를 부름)
  async function foeHit(name, times, taken, impact, o = {}){
    const k = 'f' + (o.at ?? at), sh = front; if (o.quick) return rush(k, sh, name, times, taken, impact);
    const hx = W * .25, s = Math.min(1.3 * lone[k], (H * .88 - 50) / (size[k] * 512)), cx = hx + half(k, 'act') * s * .74;
    cine([k, sh], name); pose(k, 'act'); el[k].style.zIndex = 6;
    go(k, cx + W * .34, s * .9, 0, '', near()); go(sh, hx, 1.2 * lone[sh], 150, undefined, near()); if (!taken) pose(sh, 'act');
    go(k, cx, s, 160, RUSH, near()); await zz(165);
    for (let i = 0; i < times; i++){
      if (i){ go(k, cx + W * .1, s, 110, undefined, near()); await zz(120); go(k, cx, s, 110, RUSH, near()); await zz(110); }
      const p = wound(sh, taken); if (!i) impact(p);
      await zz(150);
    }
    await zz(430); st.classList.remove('bled'); el[k].style.zIndex = ''; await release();
  }
  async function rush(k, sh, name, times, taken, impact){
    const hx = W * .24, s = Math.min(1.14 * lone[k], 1.7, (H * .88 - 50) / (size[k] * 512)), cx = hx + half(k, 'act') * s * .78, n = Math.min(3, times);
    for (const x in el) if (x !== k && x !== sh && !el[x].classList.contains('dead')){ el[x].style.zIndex = ''; pose(x, 'idle'); go(x, null, 1, 120); }
    cine([k, sh], name); st.classList.remove('bled'); pose(k, 'act'); el[k].style.zIndex = 6; go(k, cx + W * .3, s * .92, 0, '', near()); go(sh, hx, 1.12 * lone[sh], 110, undefined, near()); pose(sh, taken ? 'idle' : 'act');
    go(k, cx, s, 110, RUSH, near()); await zz(115);
    for (let i = 0; i < n; i++){ const p = wound(sh, taken); if (!i) impact(p); if (i < n - 1){ go(k, cx + W * .05, s, 40, undefined, near()); await zz(45); go(k, cx, s, 40, RUSH, near()); await zz(45); } }
    await zz(230);
  }
  async function rest(){ st.classList.remove('bled'); for (const k in el) el[k].style.zIndex = ''; await release(); }
  // 때리지 않는 행동: 제자리에서 몸짓
  async function nod(i, guard, ms = 420){
    const k = 'f' + i; if (!el[k]) return; const p = mid(k, .5), r = half(k, 'idle'); go(k, pos[k] - W * .03, 1.08, 110);
    if (guard){ FX.ward(p.x, p.y, Math.max(34, Math.min(80, r)), '#9fb2c4', {life:520}); FX.sparks(p.x, p.y, 10, '#dfe9f1', .6); } else growl(i);
    await zz(ms); go(k, null, 1, 180);
  }
  async function burn(impact, kind = 'fire', ats = [at]){ ats.forEach(i => { const p = mid('f' + i, .6); ats.length > 1 ? FX.ember(p) : FX.hit(kind, p, {weak:1}); replay(bob('f' + i), 'struck', 520); impact(p, i); }); await zz(ats.length > 1 ? 340 : 430); }
  async function fizzle(who, o){
    cine([who, ...team, ...list.map((f, i) => 'f' + i)], o.name); pose(who, 'act'); el[who].style.zIndex = 6; go(who, W * .33, 1.12 * lone[who], 160, undefined, near()); await zz(190);
    const p = mid(who, .4); FX.smoke(p.x + half(who, 'act') * .8, p.y, 26, 12, '#55505c'); FX.ink(p.x + half(who, 'act') * .8, p.y, 9, '#0d0b0a', .5);
    if (o.curse) FX.smoke(p.x, p.y, 60, 22, '#6d2b6b'); await zz(560); el[who].style.zIndex = ''; await release();
  }
  async function lift(ok){ const p = {x:W * .28, y:H * .7}; if (ok){ FX.motes(p.x, H * .9, W * .24, 40, '#d79be0'); FX.ring(p.x, H * .86, W * .32, '#d79be0', {flat:.28}); } else FX.smoke(p.x, p.y, W * .22, 26, '#6d2b6b'); await zz(520); }
  function growl(i = at){ const k = 'f' + i, p = mid(k, .5), n = list.length > 1 ? .55 : 1; FX.ring(p.x, p.y, W * .4 * n, '#c22b12', {w:22 * n}); FX.flame(p.x, p.y + 60 * n, half(k, 'idle') * .7, n < 1 ? 14 : 26, ['#c22b12', '#5a0f0a'], {big:n < 1 ? .7 : 1}); shake(false); }
  async function die(boss, ats = [at]){
    ats.forEach((i, n) => { const k = 'f' + i; if (!el[k]) return; const p = mid(k, .5); el[k].classList.add('dead'); FX.burst(p.x, p.y, W * (n ? .2 : .34), '#e9dfc8', {n:16}); FX.shreds(p.x, p.y, boss ? 46 : 34, 1.5, 90); FX.ink(p.x, p.y, 30, '#0d0b0a', 1.4); if (boss && !n) FX.hit('coins', p, {crit:1}); }); FX.stop(110); shake(true);
    await zz(boss ? 1250 : 900);
  }
  // 제자리에서 쓰러짐(상각이나 되돌려준 피해). 부하가 옴. 다시 일어남
  async function drop(ats){ ats.forEach(i => fall('f' + i)); await zz(460); }
  async function join(i){ const k = 'f' + i; go(k, W + half(k, 'idle') + 20, 1, 0); go(k, null, 1, 320); await zz(200); const p = mid(k, .9); FX.smoke(p.x, p.y, half(k, 'idle'), 10, '#55505c'); await zz(200); }
  async function rise(i){ const k = 'f' + i, p0 = pos[k]; el[k].classList.remove('dead', 'gone'); pose(k, 'idle'); go(k, null, 1, 0); replay(bob(k), 'rise', 620); const y0 = H - foot - high[k]; FX.motes(p0, y0, half(k, 'idle'), 26, '#8fc7e8'); FX.ring(p0, y0, half(k, 'idle') * 1.8, '#8fc7e8', {flat:.3}); await zz(560); }
  // 빨아들인 체력: 우리 편에서 적으로 붉은 알갱이가 흘러감
  function sip(i){ const a = mid(front, .45), b = mid('f' + i, .5); FX.stream(a.x, a.y, b.x, b.y, 16, '#d8402f'); }
  function grab(i){ const a = mid(front, .5), b = mid('f' + i, .5); FX.stream(a.x, a.y, b.x, b.y, 9, '#e8b23c', 1); }
  /* 말풍선. 말하는 사람 머리 위, 저절로 사라짐 */
  let hush = 0;
  function say(who, text, ms = 1600){
    quiet(); if (!el[who] || !text) return; const d = document.createElement('p'); d.className = 'bark'; d.setAttribute('aria-hidden', 'true'); d.textContent = text; st.append(d);
    const r = st.getBoundingClientRect(), head = foot + SPR[el[who].dataset.art].idle[1] * size[who] - 2; let w, up, end;
    for (let n = 0; n < 2; n++){   // 적의 다음 행동을 가리지 않게 왼쪽으로 당기고, 그래도 모자라면 두 줄로
      w = d.offsetWidth; up = Math.min(head, H - d.offsetHeight - 5); end = W - 2; const y = r.bottom - up, h = d.offsetHeight;
      st.querySelectorAll('.foe-t:not(.out) .f-next').forEach(t => { const b = t.getBoundingClientRect(); if (b.width && b.top < y + 3 && b.bottom > y - h - 3) end = Math.min(end, b.left - r.left); });
      if (n || end - 10 >= w) break; d.style.maxWidth = end - 10 + 'px'; const g = document.createRange(); g.selectNodeContents(d); d.style.width = Math.ceil(g.getBoundingClientRect().width) + 23 + 'px';
    }
    const l = Math.max(6, Math.min(end - 4 - w, pos[who] - w * .36)); d.style.left = l + 'px'; d.style.bottom = up + 'px'; d.style.setProperty('--tail', Math.max(12, Math.min(w - 12, pos[who] - l)) + 'px'); hush = setTimeout(quiet, ms);
  }
  function quiet(){ clearTimeout(hush); st.querySelector('.bark')?.remove(); }
  return {mount, back, party, foes, aim, aimAll, layout, box:() => boxes, strike, splash, support, lamp, foeHit, rest, nod, burn, fizzle, lift, growl, die, drop, join, rise, sip, grab, say, quiet, spot:(i, up) => mid('f' + i, up)};
})();
