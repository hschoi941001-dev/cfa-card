/* BA II Plus와 같은 순서로 움직이는 계산기. 화면과 떨어진 계산 부분이라 node에서도 돌림. TI 설명서의 동작을 따름
   press(단추 이름)을 부르고 view()로 화면에 띄울 것을 받음. 단추 이름은 키에 적힌 글자 그대로('2ND', 'CPT', 'I/Y') */
function BA2(saved = {}){
  const SET = {dec:4, calc:'Chn', py:1, cy:1, bgn:0}, num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;
  const set = {...SET, ang:'DEG', date:'US', sep:'US'};
  if (num(saved.dec, 0, 9)) set.dec = Math.trunc(saved.dec); if (saved.calc === 'AOS') set.calc = 'AOS'; if (saved.bgn) set.bgn = 1; for (const k of ['py', 'cy']) if (num(saved[k], .001, 9999)) set[k] = saved[k];
  const D0 = {y:1990, m:12, d:31};
  let x = 0, ent = null, stack = [], fresh = true, mod = '', wait = '', inv = 0, hyp = 0, err = 0, lab = '', star = 0, ws = null, at = 0, ans = 0, K = null;
  let tvm = {N:0, 'I/Y':0, PV:0, PMT:0, FV:0}, mem = Array(10).fill(0), am = {p1:1, p2:1}, cf = {c0:0, l:[], i:0, npv:0, irr:0}, st = {l:[], mode:'LIN', X:0, Y:0};
  let bond = {sdt:D0, cpn:0, rdt:D0, rv:100, day:'ACT', f:2, yld:0, pri:0}, dep = {mode:'SL', pc:200, lif:1, m01:1, cst:0, sal:0, yr:1}, pct = {o:0, n:0, c:0, p:1}, ic = {n:0, e:0, c:1}, dt = {a:D0, b:D0, n:0, day:'ACT', w:''}, pf = {c:0, s:0, m:0}, be = {f:0, v:0, p:0, r:0, q:0};
  class Bad extends Error { constructor(n){ super('Error ' + n); this.n = n; } }
  const fail = n => { throw new Bad(n); }, r13 = v => { if (Number.isNaN(v)) fail(2); if (!Number.isFinite(v) || Math.abs(v) >= 1e100) fail(1); return +v.toPrecision(13); };
  const rnd = (v, d = set.dec) => d > 8 ? v : (Math.sign(v) * Math.round(+`${Math.abs(v).toFixed(12)}e${d}`)) / 10 ** d || 0;

  /* 셈. stack은 괄호마다 한 층이고 층마다 [값, 연산자]가 쌓임. Chn은 누른 차례대로, AOS는 거듭제곱, 곱셈과 나눗셈, 덧셈과 뺄셈 차례 */
  const RANK = {'+':1, '−':1, '×':2, '÷':2, 'yx':3, nPr:4, nCr:4}, fact = n => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }, whole = n => Number.isInteger(n) && n >= 0;
  function pow(a, b){ if (a === 0 && b <= 0 && b !== 0) fail(1); if (a >= 0 || Number.isInteger(b)) return a ** b; const q = 1 / b; return Math.abs(q - Math.round(q)) < 1e-9 && Math.round(q) % 2 ? -((-a) ** b) : fail(2); }
  function calc(a, o, b){
    if (o === '÷' && b === 0) fail(1); if (o === 'nPr' || o === 'nCr') return whole(a) && whole(b) && b <= a ? r13(o === 'nPr' ? perm(a, b) : comb(a, Math.min(b, a - b))) : fail(2);
    return r13(o === '+' ? a + b : o === '−' ? a - b : o === '×' ? a * b : o === '÷' ? a / b : pow(a, b));
  }
  const perm = (n, r) => { let v = 1; for (let i = 0; i < r && v < Infinity; i++) v *= n - i; return v; };
  const comb = (n, r) => { let v = 1; for (let i = 1; i <= r && v < Infinity; i++) v = v * (n - r + i) / i; return Math.round(v); };
  const layer = () => { if (!stack.length) stack.push([]); return stack.at(-1); };
  function fold(rank = 0){ const l = layer(); while (l.length && (set.calc === 'Chn' || RANK[l.at(-1)[1]] >= rank)){ const [a, o] = l.pop(); x = calc(a, o, x); } }
  function take(){ if (ent !== null){ x = +ent.replace('−', '-') || 0; ent = null; } }
  function op(o){
    take(); const l = layer(); if (fresh === 'op' && l.length){ l.at(-1)[1] = o; return; }
    fold(RANK[o]); if (stack.reduce((n, s) => n + s.length, 0) >= 8) fail(3); layer().push([x, o]); fresh = 'op'; label('');
  }
  function equals(){
    take(); if (K && !stack.flat().length){ x = calc(x, K[0], K[1]); } else { while (stack.length > 1){ fold(); stack.pop(); } fold(); stack = []; }
    ans = x; fresh = true; label('');
  }
  const one = f => { take(); x = r13(f(x)); fresh = true; if (!ws) label(''); }, label = (s, c = 0) => { lab = s; star = c; };

  /* 날짜 */
  const day = ({y, m, d}) => Math.round(Date.UTC(y, m - 1, d) / 864e5), last = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(), from = n => { const t = new Date(n * 864e5); return {y:t.getUTCFullYear(), m:t.getUTCMonth() + 1, d:t.getUTCDate()}; };
  const read = v => { const s = Math.abs(v).toFixed(4).padStart(7, '0'), a = +s.slice(0, -5), b = +s.slice(-4, -2), yy = +s.slice(-2), y = yy < 50 ? 2000 + yy : 1900 + yy, [m, d] = set.date === 'US' ? [a, b] : [b, a]; return m >= 1 && m <= 12 && d >= 1 && d <= last(y, m) ? {y, m, d} : fail(6); };
  const showDate = ({y, m, d}) => { const p = n => String(n).padStart(2, '0'); return (set.date === 'US' ? [p(m), p(d)] : [p(d), p(m)]).join('-') + '-' + y; };
  const d360 = (a, b) => { const p = a.d === 31 ? 30 : a.d, q = b.d === 31 && p === 30 ? 30 : b.d; return (b.y - a.y) * 360 + (b.m - a.m) * 30 + q - p; };
  const back = (a, months) => { const t = a.y * 12 + a.m - 1 - months, y = Math.floor(t / 12), m = t % 12 + 1, end = a.d === last(a.y, a.m); return {y, m, d:end ? last(y, m) : Math.min(a.d, last(y, m))}; };

  /* 근 찾기. 0에서 가까운 구간부터 부호가 바뀌는 곳을 찾아 반으로 좁힘 */
  function root(f){
    const up = [0], dn = [0]; for (let i = 1e-4; i < 1e4; i *= 1.15) up.push(i); for (let i = 1e-4; i < .9999; i = i * 1.15 > .99 ? 1 - (1 - i) / 3 : i * 1.15) dn.push(-i);
    const seek = (l, k) => { const a = f(l[k - 1]), b = f(l[k]); return Number.isFinite(a) && Number.isFinite(b) && (a === 0 || a * b < 0) ? [l[k - 1], l[k]] : null; };
    for (let k = 1; k < Math.max(up.length, dn.length); k++) for (const l of [up, dn]) if (k < l.length){ const hit = seek(l, k); if (!hit) continue; let [a, b] = hit; if (f(a) === 0) return a; for (let i = 0; i < 200; i++){ const c = (a + b) / 2; if (f(a) * f(c) <= 0) b = c; else a = c; } return (a + b) / 2; }
    return fail(7);
  }
  const flips = l => { const s = l.map(Math.sign).filter(Boolean); return s.some((v, i) => i && v !== s[i - 1]); };

  /* 돈의 시간가치. 나간 돈은 음수, 들어온 돈은 양수 */
  const per = iy => set.cy === set.py ? iy / 100 / set.py : (1 + iy / 100 / set.cy) ** (set.cy / set.py) - 1;
  const bal = (i, t = tvm, n = t.N) => i === 0 ? t.PV + t.PMT * n + t.FV : t.PV + t.PMT * (set.bgn ? 1 + i : 1) * (1 - (1 + i) ** -n) / i + t.FV * (1 + i) ** -n;
  function solve(k){
    const {N, PV, PMT, FV} = tvm, i = per(tvm['I/Y']), G = set.bgn ? 1 + i : 1; let v;
    if (k === 'PV') v = -(bal(i) - PV); else if (k === 'FV') v = -(bal(i) - FV * (1 + i) ** -N) * (1 + i) ** N;
    else if (k === 'PMT'){ if (!N) fail(1); v = i === 0 ? -(PV + FV) / N : -(PV + FV * (1 + i) ** -N) / (G * (1 - (1 + i) ** -N) / i); }
    else if (k === 'N'){ if (i === 0) v = PMT ? -(PV + FV) / PMT : fail(5); else { const c = PMT * G / i, q = (c - FV) / (PV + c); v = q > 0 ? Math.log(q) / Math.log(1 + i) : fail(5); } if (!(v >= 0)) fail(5); }
    else { if (!N || !flips(set.bgn ? [PV + PMT, PMT, FV] : [PV, PMT, PMT + FV])) fail(5); const p = root(r => bal(r)); v = ((1 + p) ** (set.py / set.cy) - 1) * set.cy * 100; }
    return tvm[k] = r13(v);
  }
  function amort(){
    const pmt = rnd(tvm.PMT), i = per(tvm['I/Y']), {p1, p2} = am; if (!whole(p1) || !whole(p2) || !p1 || p2 < p1) fail(2); if (p2 > 9999) fail(4); let b = rnd(tvm.PV), b1 = b;
    for (let m = 1; m <= p2; m++){ const I = set.bgn && m === 1 ? 0 : rnd(+(-i * b).toFixed(12)); if (m === p1) b1 = b; b = rnd(b - I + pmt); }
    return {BAL:b, PRN:rnd(b - b1), INT:rnd((p2 - p1 + 1) * pmt - (b - b1))};
  }

  /* 현금흐름 */
  const flat = () => [cf.c0, ...cf.l.map(e => e.c)], npv = i => { let v = cf.c0, n = 0; for (const {c, f} of cf.l){ v += (i === 0 ? c * f : c * (1 - (1 + i) ** -f) / i) * (1 + i) ** -n; n += f; } return v; };

  /* 채권 */
  function price(yld){
    const {sdt, rdt, day:dc, f, rv, cpn} = bond; if (day(sdt) >= day(rdt)) fail(6); let n = 0; while (day(back(rdt, 12 / f * (n + 1))) > day(sdt)) n++;
    const a = back(rdt, 12 / f * (n + 1)), b = back(rdt, 12 / f * n), E = dc === '360' ? 360 / f : day(b) - day(a), A = dc === '360' ? d360(a, sdt) : day(sdt) - day(a), w = (E - A) / E, c = cpn / f, y = yld / 100 / f, ai = c * A / E;
    if (n === 0) return {pri:(rv + c) / (1 + w * y) - ai, ai}; let p = rv / (1 + y) ** (n + w); for (let k = 0; k <= n; k++) p += c / (1 + y) ** (k + w); return {pri:p - ai, ai};
  }

  /* 감가상각 */
  function depr(){
    const {mode, pc, lif, m01, cst, sal, yr} = dep, first = (13 - m01) / 12, end = Math.ceil(lif + 1 - first), base = cst - sal; if (sal > cst) fail(2); let left = base, book = cst, d = 0;
    for (let y = 1; y <= yr; y++){
      const part = y === 1 ? first : 1, rest = lif - (y === 1 ? 0 : first + y - 2);
      d = mode === 'SL' ? base / lif * part : mode === 'SYD' ? (y === 1 ? lif * first : lif + 2 - y - first) * base / (lif * (lif + 1) / 2) : book * pc / 100 / lif * part;
      if (mode === 'DBX') d = Math.max(d, left / rest * part); d = rnd(d); if (y >= end || d > left) d = left; left = rnd(left - d); book = rnd(book - d);
    }
    return {DEP:d, RBV:book, RDV:left};
  }

  /* 통계 */
  function stat(){
    const m = st.mode, L = st.l; if (!L.length) fail(4); const one = m === '1-V', lx = m === 'Ln' || m === 'PWR' ? Math.log : v => v, ly = m === 'EXP' || m === 'PWR' ? Math.log : v => v;
    let n = 0, X = 0, XX = 0, Y = 0, YY = 0, XY = 0; for (const {x:a, y:b} of L){ if (one){ n += b; X += a * b; XX += a * a * b; } else { const p = lx(a), q = ly(b); if (!Number.isFinite(p) || !Number.isFinite(q)) fail(2); n++; X += p; XX += p * p; Y += q; YY += q * q; XY += p * q; } }
    const mx = X / n, my = Y / n, sxx = L.reduce((t, e) => t + (one ? e.y : 1) * (lx(e.x) - mx) ** 2, 0), syy = one ? 0 : L.reduce((t, e) => t + (ly(e.y) - my) ** 2, 0), sxy = one ? 0 : L.reduce((t, e) => t + (lx(e.x) - mx) * (ly(e.y) - my), 0);
    const b = sxy / sxx, a = my - b * mx, un = m === 'EXP' || m === 'PWR' ? Math.exp : v => v;
    return {n, mx, Sx:Math.sqrt(sxx / (n - 1)), ox:Math.sqrt(sxx / n), my, Sy:Math.sqrt(syy / (n - 1)), oy:Math.sqrt(syy / n), a:un(a), b:m === 'EXP' ? Math.exp(b) : b, r:sxy / Math.sqrt(sxx * syy), X, XX, Y, YY, XY, toY:v => un(a + b * lx(v)), toX:v => { const t = (ly(v) - a) / b; return m === 'Ln' || m === 'PWR' ? Math.exp(t) : t; }};
  }

  /* 작업표. 한 줄에 {l:이름, g:읽기, s:넣기, c:계산, t:2ND SET으로 바꾸기, a:자동 계산, date} */
  const v = (l, o, k, more = {}) => ({l, g:() => o[k], s:n => { o[k] = n; }, ...more}), auto = (l, f) => ({l, g:f, a:1}), turn = (l, f) => ({l, t:f, g:() => null}), pos = (l, o, k, f = n => n > 0) => ({l, g:() => o[k], s:n => { if (!f(n)) fail(2); o[k] = n; }}), cyc = (o, k, a) => () => { o[k] = a[(a.indexOf(o[k]) + 1) % a.length]; };
  const dv = (l, o, k, more = {}) => ({l, date:1, g:() => o[k], s:n => { o[k] = read(n); }, ...more});
  const SHEET = {
    PY:() => [{l:'P/Y', g:() => set.py, s:n => { if (!(n > 0)) fail(2); set.py = set.cy = n; }}, pos('C/Y', set, 'cy')],
    BGN:() => [turn(set.bgn ? 'BGN' : 'END', () => { set.bgn = +!set.bgn; })],
    AMORT:() => { const next = () => { const n = am.p2 - am.p1 + 1; am.p1 += n; am.p2 += n; }; return [{...v('P1', am, 'p1'), c:next}, {...v('P2', am, 'p2'), c:next}, ...['BAL', 'PRN', 'INT'].map(k => auto(k, () => amort()[k]))]; },
    CF:() => { const l = [v('CFo', cf, 'c0')], n = Math.min(24, cf.l.length + 1), nn = i => String(i + 1).padStart(2, '0'); for (let i = 0; i < n; i++){ const e = () => cf.l[i] ||= {c:0, f:1}; l.push({l:'C' + nn(i), row:[cf.l, i, () => ({c:0, f:1})], g:() => cf.l[i]?.c ?? 0, s:v => { e().c = v; }}, {l:'F' + nn(i), row:[cf.l, i, () => ({c:0, f:1})], g:() => cf.l[i]?.f ?? 0, s:v => { if (!whole(v) || v > 9999) fail(4); e().f = v; }}); } return l; },
    NPV:() => [v('I', cf, 'i'), v('NPV', cf, 'npv', {s:null, c:() => { if (cf.i <= -100) fail(5); cf.npv = r13(npv(cf.i / 100)); }})],
    IRR:() => [v('IRR', cf, 'irr', {s:null, c:() => { if (!flips(flat())) fail(5); cf.irr = r13(root(npv) * 100); }})],
    DATA:() => { const l = [], n = Math.min(50, st.l.length + 1), nn = i => String(i + 1).padStart(2, '0'); for (let i = 0; i < n; i++){ const e = () => st.l[i] ||= {x:0, y:1}; l.push({l:'X' + nn(i), row:[st.l, i, () => ({x:0, y:1})], g:() => st.l[i]?.x ?? 0, s:v => { e().x = v; }}, {l:'Y' + nn(i), row:[st.l, i, () => ({x:0, y:1})], g:() => st.l[i]?.y ?? 0, s:v => { e().y = v; }}); } return l; },
    STAT:() => { const a = (l, k) => auto(l, () => r13(stat()[k])), t = turn(st.mode, cyc(st, 'mode', ['LIN', 'Ln', 'EXP', 'PWR', '1-V'])), x1 = [a('n', 'n'), a('x̄', 'mx'), a('Sx', 'Sx'), a('σx', 'ox')], sx = [a('ΣX', 'X'), a('ΣX²', 'XX')]; return st.mode === '1-V' ? [t, ...x1, ...sx] : [t, ...x1, a('ȳ', 'my'), a('Sy', 'Sy'), a('σy', 'oy'), a('a', 'a'), a('b', 'b'), a('r', 'r'), v("X'", st, 'X', {c:() => { st.X = r13(stat().toX(st.Y)); }}), v("Y'", st, 'Y', {c:() => { st.Y = r13(stat().toY(st.X)); }}), ...sx, a('ΣY', 'Y'), a('ΣY²', 'YY'), a('ΣXY', 'XY')]; },
    BOND:() => [dv('SDT', bond, 'sdt'), v('CPN', bond, 'cpn'), dv('RDT', bond, 'rdt'), v('RV', bond, 'rv'), turn(bond.day, cyc(bond, 'day', ['ACT', '360'])), turn(bond.f + '/Y', cyc(bond, 'f', [2, 1])), v('YLD', bond, 'yld', {c:() => { bond.yld = r13(root(y => price(y * 100).pri - bond.pri) * 100); }}), v('PRI', bond, 'pri', {c:() => { bond.pri = r13(price(bond.yld).pri); }}), auto('AI', () => r13(price(bond.yld).ai))],
    DEPR:() => { const full = dep.mode === 'SL' ? n => n > 0 : n => Number.isInteger(n) && n > 0; return [{...turn(dep.mode, cyc(dep, 'mode', ['SL', 'SYD', 'DB', 'DBX'])), ...(/^DB/.test(dep.mode) ? {g:() => dep.pc, s:n => { if (!(n > 0)) fail(2); dep.pc = n; }} : {})}, pos('LIF', dep, 'lif', full), pos('M01', dep, 'm01', n => n >= 1 && n < 13), v('CST', dep, 'cst'), v('SAL', dep, 'sal'), {...pos('YR', dep, 'yr', n => Number.isInteger(n) && n > 0 && n < 1000), c:() => { dep.yr++; }}, ...['DEP', 'RBV', 'RDV'].map(k => auto(k, () => depr()[k]))]; },
    PCT:() => { const g = () => 1 + pct.c / 100; return [v('OLD', pct, 'o', {c:() => { pct.o = r13(pct.n / g() ** pct.p); }}), v('NEW', pct, 'n', {c:() => { pct.n = r13(pct.o * g() ** pct.p); }}), v('%CH', pct, 'c', {c:() => { if (!pct.o || !pct.p) fail(1); pct.c = r13((pow(pct.n / pct.o, 1 / pct.p) - 1) * 100); }}), v('#PD', pct, 'p', {c:() => { pct.p = r13(Math.log(pct.n / pct.o) / Math.log(g())); }})]; },
    ICONV:() => [v('NOM', ic, 'n', {c:() => { ic.n = r13(((1 + ic.e / 100) ** (1 / ic.c) - 1) * ic.c * 100); }}), v('EFF', ic, 'e', {c:() => { ic.e = r13(((1 + ic.n / 100 / ic.c) ** ic.c - 1) * 100); }}), pos('C/Y', ic, 'c')],
    DATE:() => { const w = d => ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][new Date(day(d) * 864e5).getUTCDay()], c = (k, f) => () => { if (dt.day === '360') fail(2); dt[k] = from(f()); label(w(dt[k]), 1); return 1; }; return [dv('DT1', dt, 'a', {c:c('a', () => day(dt.b) - dt.n)}), dv('DT2', dt, 'b', {c:c('b', () => day(dt.a) + dt.n)}), v('DBD', dt, 'n', {c:() => { dt.n = dt.day === '360' ? d360(dt.a, dt.b) : day(dt.b) - day(dt.a); }}), turn(dt.day, cyc(dt, 'day', ['ACT', '360']))]; },
    PROFIT:() => [v('CST', pf, 'c', {c:() => { pf.c = r13(pf.s * (1 - pf.m / 100)); }}), v('SEL', pf, 's', {c:() => { if (pf.m === 100) fail(1); pf.s = r13(pf.c / (1 - pf.m / 100)); }}), v('MAR', pf, 'm', {c:() => { if (!pf.s) fail(1); pf.m = r13((pf.s - pf.c) / pf.s * 100); }})],
    BRKEVN:() => { const d = (a, b) => b ? r13(a / b) : fail(1); return [v('FC', be, 'f', {c:() => { be.f = r13(be.p * be.q - be.r - be.v * be.q); }}), v('VC', be, 'v', {c:() => { be.v = d(be.p * be.q - be.f - be.r, be.q); }}), v('P', be, 'p', {c:() => { be.p = d(be.f + be.r + be.v * be.q, be.q); }}), v('PFT', be, 'r', {c:() => { be.r = r13(be.p * be.q - be.f - be.v * be.q); }}), v('Q', be, 'q', {c:() => { be.q = d(be.f + be.r, be.p - be.v); }})]; },
    MEM:() => mem.map((_, i) => v('M' + i, mem, i)),
    FORMAT:() => [{l:'DEC', g:() => set.dec, s:n => { if (!whole(n) || n > 9) fail(4); set.dec = n; }}, turn(set.ang, cyc(set, 'ang', ['DEG', 'RAD'])), turn(set.date, cyc(set, 'date', ['US', 'EUR'])), turn(set.sep === 'US' ? 'US 1,000.' : 'EUR 1.000,', cyc(set, 'sep', ['US', 'EUR'])), turn(set.calc, cyc(set, 'calc', ['Chn', 'AOS']))],
    RESET:() => [{l:'RST ?', g:() => null, s:() => reset()}]};
  const CLEAR = {PY:() => { set.py = set.cy = 1; }, BGN:() => { set.bgn = 0; }, AMORT:() => { am = {p1:1, p2:1}; }, CF:() => { cf = {c0:0, l:[], i:0, npv:0, irr:0}; }, DATA:() => { st.l = []; st.X = st.Y = 0; }, STAT:() => { st.mode = 'LIN'; st.X = st.Y = 0; }, BOND:() => { Object.assign(bond, {rv:100, cpn:0, yld:0, pri:0}); }, DEPR:() => { Object.assign(dep, {lif:1, m01:1, yr:1, cst:0, sal:0}); }, PCT:() => { pct = {o:0, n:0, c:0, p:1}; }, ICONV:() => { ic.n = ic.e = 0; }, DATE:() => { Object.assign(dt, {a:D0, b:D0, n:0}); }, PROFIT:() => { pf = {c:0, s:0, m:0}; }, BRKEVN:() => { be = {f:0, v:0, p:0, r:0, q:0}; }, MEM:() => { mem.fill(0); }, FORMAT:() => { Object.assign(set, {dec:2, ang:'DEG', date:'US', sep:'US', calc:'Chn'}); }};
  CLEAR.NPV = CLEAR.IRR = CLEAR.CF;
  function reset(){ for (const k in CLEAR) CLEAR[k](); Object.assign(bond, {sdt:D0, rdt:D0, day:'ACT', f:2}); Object.assign(dep, {mode:'SL', pc:200}); ic.c = 1; dt.day = 'ACT'; for (const k in tvm) tvm[k] = 0; quit(); label('RST'); }
  const quit = () => { ws = null; at = 0; x = 0; ent = null; stack = []; fresh = true; err = 0; wait = ''; mod = ''; inv = hyp = 0; K = null; label(''); };
  const here = () => { const l = SHEET[ws](); at = (at + l.length) % l.length; return l[at]; };
  function show(calced = 0){ const h = here(), g = h.g(); label(h.l, calced || h.a ? 1 : 0); ent = null; stack = []; fresh = true; x = typeof g === 'number' ? g : 0; if (h.a) ans = x; }
  const open = id => { ws = id; at = 0; show(); };

  const SEC = {CPT:'QUIT', ENTER:'SET', '↑':'DEL', '↓':'INS', N:'xP/Y', 'I/Y':'P/Y', PV:'AMORT', PMT:'BGN', FV:'CLR TVM', '%':'K', '÷':'RAND', INV:'HYP', '(':'SIN', ')':'COS', yx:'TAN', '×':'x!', LN:'ex', 7:'DATA', 8:'STAT', 9:'BOND', '−':'nPr', STO:'ROUND', 4:'DEPR', 5:'Δ%', 6:'BRKEVN', '+':'nCr', 1:'DATE', 2:'ICONV', 3:'PROFIT', '=':'ANS', 'CE/C':'CLR WORK', 0:'MEM', '.':'FORMAT', '+/−':'RESET'};
  const GO = {'P/Y':'PY', AMORT:'AMORT', BGN:'BGN', DATA:'DATA', STAT:'STAT', BOND:'BOND', DEPR:'DEPR', 'Δ%':'PCT', BRKEVN:'BRKEVN', DATE:'DATE', ICONV:'ICONV', PROFIT:'PROFIT', MEM:'MEM', FORMAT:'FORMAT', RESET:'RESET', CF:'CF', NPV:'NPV', IRR:'IRR'};
  function digit(k){
    if (ent === null){ if (fresh === true && !ws) label(''); ent = ''; if (ws) star = 0; fresh = false; } if (k === '.'){ if (!ent.includes('.')) ent = (ent || '0') + '.'; }
    else if (ent.replace(/\D/g, '').length < 10) ent = (ent === '0' ? '' : ent) + k;
  }
  function memory(k){
    const w = wait; if (/^\d$/.test(k)){ take(); wait = ''; if (w === 'RCL'){ x = mem[k]; fresh = false; if (!ws) label(''); } else mem[k] = w === 'STO' ? x : calc(mem[k], w.slice(3), x); return; }
    if (w === 'STO' && k in RANK && RANK[k] < 4){ wait = 'STO' + k; return; } if (k in tvm){ wait = ''; if (w === 'RCL'){ take(); x = tvm[k]; fresh = !ws; if (!ws) label(k); return; } } wait = ''; return key(k);
  }
  const deg = () => set.ang === 'DEG' ? Math.PI / 180 : 1;
  function trig(k){ const f = k.toLowerCase(), i = inv, h = hyp; inv = hyp = 0; one(a => h ? Math[(i ? 'a' : '') + f + 'h'](a) : i ? Math['a' + f](a) / deg() : +Math[f](a * deg()).toFixed(13)); }
  function key(k){
    if (k in tvm){ if (mod === 'CPT' && !ws){ mod = ''; ent = null; stack = []; x = solve(k); ans = x; label(k, 1); fresh = true; return; } take(); if (stack.flat().length) equals(); tvm[k] = x; if (!ws) label(k); fresh = true; return; }
    if (k !== 'CPT') mod = ''; if (/^[\d.]$/.test(k)) return digit(k); if (GO[k]) return open(GO[k]);
    if (k in RANK){ if (!ws) label(''); return op(k); }
    switch (k){
      case '=': return equals();
      case 'CPT': if (!ws){ mod = 'CPT'; return; } { const h = here(); if (h.c){ const own = h.c(); const l = lab; show(1); if (own) label(l, 1); ans = x; } return; }
      case 'ENTER': if (ws){ const h = here(); if (!h.s) return; take(); if (stack.flat().length) equals(); const n = x; h.s(n); if (!ws) return; show(); ans = n; } return;
      case 'SET': if (ws){ const h = here(); if (h.t){ h.t(); show(); } } return;
      case '↑': case '↓': if (ws){ at += k === '↓' ? 1 : -1; show(); } return;
      case 'DEL': case 'INS': if (ws){ const r = here().row; if (r){ const [l, i, make] = r; if (k === 'DEL') l.splice(i, 1); else if (i < l.length){ if (l.length >= (ws === 'CF' ? 24 : 50)) fail(4); l.splice(i, 0, make()); } at = (ws === 'CF' ? 1 : 0) + i * 2; show(); } } return;
      case 'QUIT': return quit();
      case 'CLR WORK': if (ws && CLEAR[ws]){ CLEAR[ws](); at = 0; if (ws === 'NPV' || ws === 'IRR') ws = 'CF'; show(); } return;
      case 'CLR TVM': for (const t in tvm) tvm[t] = 0; if (!ws){ x = 0; ent = null; stack = []; fresh = true; label(''); } return;
      case 'CE/C': if (inv || hyp){ inv = hyp = 0; return; } if (ent !== null){ ent = null; if (ws) return show(); x = 0; fresh = stack.flat().length ? false : true; return; } if (ws && stack.flat().length) return show(); return quit();
      case '→': if (ent !== null){ ent = ent.slice(0, -1); if (!ent || ent === '−') ent = '0'; } return;
      case '+/−': if (ent !== null) ent = ent[0] === '−' ? ent.slice(1) : '−' + ent; else { x = -x || 0; if (fresh === 'op') fresh = false; if (!ws) label(''); } return;
      case '(': if (stack.length > 15) fail(3); layer(); if (ent !== null) take(); stack.push([]); x = 0; fresh = false; if (!ws) label(''); return;
      case ')': take(); if (stack.length > 1){ fold(); stack.pop(); } fresh = false; return;
      case '%': { take(); const l = stack.at(-1)?.at(-1); x = r13(l && RANK[l[1]] === 1 ? l[0] * x / 100 : x / 100); fresh = false; return; }
      case '√x': return one(a => a < 0 ? fail(2) : Math.sqrt(a)); case 'x2': return one(a => a * a); case '1/x': return one(a => a ? 1 / a : fail(1));
      case 'LN': return one(a => a > 0 ? Math.log(a) : fail(2)); case 'ex': return one(Math.exp); case 'x!': return one(a => whole(a) && a <= 69 ? fact(a) : fail(2));
      case 'ROUND': return one(a => rnd(a)); case 'RAND': take(); x = Math.random(); fresh = false; return;
      case 'xP/Y': return one(a => a * set.py);
      case 'ANS': ent = null; x = ans; fresh = false; return;
      case 'K': { take(); const l = stack.at(-1)?.at(-1); if (l){ K = [l[1], x]; stack = []; } return; }
      case 'INV': inv = +!inv; return; case 'HYP': hyp = +!hyp; return; case 'SIN': case 'COS': case 'TAN': return trig(k);
    }
  }
  function press(k){
    if (err){ if (k === 'CE/C' || k === '2ND'){ if (k === 'CE/C'){ err = 0; ent = null; stack = []; fresh = true; if (ws) try { show(); } catch(e){ at = 0; show(); } else { x = 0; label(''); } } } return; }
    if (k === '2ND'){ mod = mod === '2ND' ? '' : '2ND'; return; }
    const two = mod === '2ND'; if (two){ mod = ''; k = SEC[k] || k; } if (inv && !two && (k === '(' || k === ')' || k === 'yx')) k = SEC[k];
    if (K && !/^[\d.=→]$|^\+\/−$/.test(k) && k !== 'K') K = null;
    try { if (k === 'STO' || k === 'RCL') wait = k; else if (wait) memory(k); else key(k); }
    catch(e){ if (!(e instanceof Bad)) throw e; err = e.n; ent = null; stack = []; mod = wait = ''; inv = hyp = 0; }
  }

  /* 화면 */
  const group = s => { let [a, b] = s.split('.'); a = a.replace(/\B(?=(\d{3})+$)/g, set.sep === 'US' ? ',' : '.'); return b === undefined ? a : a + (set.sep === 'US' ? '.' : ',') + b; };
  function face(n, dec = set.dec){
    const a = Math.abs(n); if (a >= 1e10 || a && a < 1e-9){ const [m, e] = a.toExponential(6).split('e'); return (n < 0 ? '−' : '') + +m + ' ' + (+e < 0 ? '−' : '') + String(Math.abs(e)).padStart(2, '0'); }
    const big = Math.max(1, Math.floor(Math.log10(a || 1)) + 1), room = 10 - big; let s = dec > 8 ? String(+(+a.toPrecision(10)).toFixed(Math.min(9, room))) : a.toFixed(Math.max(0, Math.min(dec, room))); if (/e/.test(s)) s = a.toFixed(9).replace(/0+$/, ''); return (n < 0 && +s ? '−' : '') + group(s);
  }
  function view(){
    if (err) return {text:'Error ' + err, lab:'', eq:0, ind:[], err}; const h = ws && here(), g = h && h.g(), typing = ent !== null || stack.flat().length > 0 || stack.length > 1, still = h && !typing && x === (typeof g === 'number' ? g : x);
    const word = h && !typing && g === null, date = h && h.date && !typing, neg = ent?.[0] === '−', body = ent !== null ? (neg ? '−' : '') + group(ent.replace('−', '') || '0') : date ? showDate(g) : word ? '' : face(x);
    return {text:body, lab:wait || lab, eq:!!lab && !typing && !word && !wait && (!h || !!still), neg:+(x < 0), star, err:0, ws,
      ind:[mod === '2ND' && '2ND', mod === 'CPT' && 'CPT', inv && 'INV', hyp && 'HYP', h?.c && 'COMPUTE', h?.s && 'ENTER', h?.t && 'SET', ws && SHEET[ws]().length > 1 && '↑↓', h?.row && 'DEL INS', set.bgn && 'BGN', set.ang === 'RAD' && 'RAD', star && '✱'].filter(Boolean)};
  }
  return {press, view, SEC,
    get value(){ return err ? NaN : ent !== null ? +ent.replace('−', '-') || 0 : ws && (here().date || here().g() === null) ? NaN : x; },
    get pending(){ return stack.flat().length > 0 || stack.length > 1; }, get idle(){ return !err && ent === null && !stack.flat().length && x === 0 && !ws; }, get second(){ return mod === '2ND'; },
    get settings(){ const {dec, calc:c, py, cy, bgn} = set; return {dec, calc:c, py, cy, bgn}; }, put(n){ if (err) return; ent = null; x = n; fresh = false; if (!ws) label(''); }, clear(){ err = 0; quit(); }};
}
if (typeof module !== 'undefined') module.exports = {BA2};
