// 게임 내용표: 등급, 카드, 특성, 아이템, 사건, 목표. 인물은 heroes.js, 적은 foes.js, 이야기는 story.js. 규칙은 engine.js, 저장은 meta.js.
const GRADE = ['일반','고급','희귀','영웅','전설'];

/* 카드 = 단원. g 등급, st 층(foes.js의 STAGES 번호). all 살아 있는 적 모두에게 */
const CARDS = {
  frame: {name:'FSA framework', st:0, g:0, slip:'skill', cost:1, draw:1, energy:1, block:4},
  disc:  {name:'Disclosures & audit', st:0, g:0, slip:'def', cost:1, block:6, cut:3},
  capex: {name:'Capitalize vs. expense', st:0, g:0, slip:'def', cost:1, block:9},
  eps:   {name:'EPS', st:0, g:0, slip:'atk', cost:1, dmg:9},
  cfo:   {name:'Operating cash flow', st:0, g:0, slip:'atk', cost:1, dmg:6, block:4},
  rev:   {name:'Revenue & expense', st:0, g:0, slip:'atk', cost:1, dmg:7, block:3},
  lifo:  {name:'FIFO vs. LIFO', st:0, g:0, slip:'atk', cost:1, dmg:8, grudge:6},
  cfi:   {name:'CFI & CFF', st:0, g:1, slip:'atk', cost:1, dmg:5, burn:3},
  lcm:   {name:'Inventory write-down', st:0, g:1, slip:'def', cost:1, block:7, draw:1},
  nonrec:{name:'Non-recurring items', st:0, g:1, slip:'atk', cost:2, dmg:15, all:1},
  liab:  {name:'Liquidity & solvency', st:0, g:2, slip:'def', cost:1, block:7, cut:5},
  intan: {name:'Goodwill & securities', st:0, g:3, slip:'atk', cost:2, dmg:19, pierce:1, cut:4},
  fcf:   {name:'Free cash flow', st:0, g:4, slip:'atk', cost:2, dmg:24, finish:12},
  // 2층 FSA
  asset: {name:'Intangible assets', st:1, g:0, slip:'atk', cost:1, dmg:9},
  impair:{name:'Impairment', st:1, g:1, slip:'atk', cost:1, dmg:5, burn:3},
  derec: {name:'Derecognition', st:1, g:1, slip:'skill', cost:1, draw:1, energy:1, block:5},
  lease: {name:'Leases', st:1, g:0, slip:'atk', cost:1, dmg:6, block:4},
  pens:  {name:'Pensions & stock comp', st:1, g:0, slip:'def', cost:1, block:9},
  dtax:  {name:'Deferred taxes', st:1, g:1, slip:'atk', cost:1, dmg:8, grudge:6},
  taxr:  {name:'Tax rates', st:1, g:1, slip:'def', cost:1, block:7, draw:1},
  qual:  {name:'Reporting quality', st:1, g:0, slip:'def', cost:1, block:6, cut:3},
  warn:  {name:'Warning signs', st:1, g:3, slip:'atk', cost:2, dmg:19, pierce:1, cut:4},
  ratio: {name:'Financial ratios', st:1, g:1, slip:'atk', cost:2, dmg:15, all:1},
  dupont:{name:'DuPont analysis', st:1, g:4, slip:'atk', cost:2, dmg:24, finish:12},
  model: {name:'Financial modeling', st:1, g:2, slip:'skill', cost:1, draw:2, charge:1},
  // 3층 QM
  rate:  {name:'Rates of return', st:2, g:0, slip:'atk', cost:1, dmg:9},
  bench: {name:'Benchmarks & TWR', st:2, g:0, slip:'atk', cost:1, dmg:7, block:3},
  tvm:   {name:'Time value of money', st:2, g:0, slip:'atk', cost:1, dmg:6, block:4},
  noarb: {name:'Cash flow additivity', st:2, g:1, slip:'def', cost:1, block:7, draw:1},
  stat:  {name:'Descriptive statistics', st:2, g:0, slip:'def', cost:1, block:9},
  skew:  {name:'Shape & correlation', st:2, g:1, slip:'atk', cost:1, dmg:5, burn:3},
  prob:  {name:'Bayes & expectations', st:2, g:1, slip:'atk', cost:1, dmg:5, times:2},
  pmath: {name:'Portfolio math', st:2, g:1, slip:'def', cost:1, block:5, heal:4},
  simul: {name:'Lognormal & simulation', st:2, g:2, slip:'skill', cost:1, draw:2, charge:1},
  samp:  {name:'Sampling & the CLT', st:2, g:0, slip:'skill', cost:1, draw:1, energy:1, block:4},
  hypo:  {name:'Hypothesis testing', st:2, g:3, slip:'atk', cost:2, dmg:19, pierce:1, cut:4},
  indep: {name:'Nonparametric tests', st:2, g:2, slip:'def', cost:1, block:7, cut:5},
  regr:  {name:'Linear regression', st:2, g:4, slip:'atk', cost:2, dmg:19, block:12},
  datas: {name:'Data science', st:2, g:0, slip:'def', cost:1, block:6, cut:3},
  // 4층 ECO
  firm:  {name:'Breakeven & shutdown', st:3, g:0, slip:'atk', cost:1, dmg:9},
  mkts:  {name:'Market structures', st:3, g:1, slip:'atk', cost:2, dmg:15, all:1},
  cycle: {name:'Business cycles', st:3, g:0, slip:'skill', cost:1, draw:1, energy:1, block:4},
  fisc:  {name:'Fiscal policy', st:3, g:0, slip:'atk', cost:1, dmg:7, block:3},
  mulp:  {name:'Fiscal multiplier', st:3, g:1, slip:'atk', cost:1, dmg:5, times:2},
  mone:  {name:'Monetary policy', st:3, g:0, slip:'def', cost:1, block:9},
  cbank: {name:'Central bank targets', st:3, g:0, slip:'def', cost:1, block:6, cut:3},
  geop:  {name:'Geopolitics', st:3, g:2, slip:'def', cost:1, block:7, cut:5},
  trade: {name:'International trade', st:3, g:1, slip:'def', cost:1, block:5, heal:4},
  fxr:   {name:'Exchange rates', st:3, g:1, slip:'atk', cost:1, dmg:5, burn:3},
  regime:{name:'Currency regimes', st:3, g:3, slip:'atk', cost:2, dmg:13, over:7, all:1},
  cross: {name:'Cross rates & forwards', st:3, g:4, slip:'atk', cost:2, dmg:24, finish:12},
  // 5층 CF
  orgf:  {name:'Organizational forms', st:4, g:0, slip:'def', cost:1, block:9},
  stake: {name:'Stakeholders & ESG', st:4, g:0, slip:'atk', cost:1, dmg:6, block:4},
  agency:{name:'Agency conflicts', st:4, g:1, slip:'atk', cost:1, dmg:8, grudge:6},
  board: {name:'Boards & mechanisms', st:4, g:0, slip:'def', cost:1, block:6, cut:3},
  ccc:   {name:'Cash conversion cycle', st:4, g:1, slip:'atk', cost:1, dmg:7, draw:1},
  liqm:  {name:'Liquidity management', st:4, g:1, slip:'def', cost:1, block:5, heal:4},
  npvr:  {name:'NPV & IRR', st:4, g:4, slip:'atk', cost:2, dmg:24, finish:12},
  capal: {name:'Capital allocation', st:4, g:1, slip:'skill', cost:1, draw:1, energy:1, block:5},
  wacc:  {name:'WACC', st:4, g:0, slip:'atk', cost:1, dmg:9},
  mmprop:{name:'MM propositions', st:4, g:3, slip:'atk', cost:2, dmg:19, pierce:1, cut:4},
  optcap:{name:'Capital structure', st:4, g:2, slip:'def', cost:2, block:17, heal:5},
  bizm:  {name:'Business models', st:4, g:0, slip:'atk', cost:1, dmg:7, block:3},
  // 6층 ETH
  ethos: {name:'Ethics & trust', st:5, g:0, slip:'skill', cost:1, draw:1, energy:1, block:4},
  code:  {name:'Code & enforcement', st:5, g:0, slip:'def', cost:1, block:9},
  pro1:  {name:'Law & objectivity', st:5, g:0, slip:'atk', cost:1, dmg:9},
  pro2:  {name:'Honesty & competence', st:5, g:0, slip:'atk', cost:1, dmg:6, block:4},
  mktin: {name:'Market integrity', st:5, g:1, slip:'atk', cost:1, dmg:5, burn:3},
  cli1:  {name:'Loyalty & fair dealing', st:5, g:0, slip:'def', cost:1, block:6, cut:3},
  cli2:  {name:'Performance & privacy', st:5, g:1, slip:'def', cost:1, block:7, draw:1},
  empl:  {name:'Duties to employers', st:5, g:0, slip:'atk', cost:1, dmg:7, block:3},
  anal:  {name:'Analysis & records', st:5, g:2, slip:'def', cost:1, block:7, cut:5},
  confl: {name:'Conflicts of interest', st:5, g:3, slip:'atk', cost:2, dmg:19, pierce:1, cut:4},
  resp:  {name:'CFA Program conduct', st:5, g:4, slip:'atk', cost:2, dmg:12, block:12, heal:4, all:1},
  // 7층 EQ
  share: {name:'Equity features', st:6, g:0, slip:'def', cost:1, block:9},
  proxy: {name:'Voting & share classes', st:6, g:0, slip:'skill', cost:1, draw:1, energy:1, block:4},
  issue: {name:'Issuance & trading', st:6, g:0, slip:'atk', cost:1, dmg:6, block:4},
  vbase: {name:'Valuation basics', st:6, g:0, slip:'def', cost:1, block:6, cut:3},
  divid: {name:'Dividends & returns', st:6, g:1, slip:'atk', cost:1, dmg:5, burn:3},
  ddmod: {name:'Dividend models', st:6, g:0, slip:'atk', cost:1, dmg:9},
  grow:  {name:'Multistage & FCFE', st:6, g:4, slip:'atk', cost:2, dmg:24, finish:12},
  peval: {name:'Price multiples & EV', st:6, g:3, slip:'atk', cost:2, dmg:19, pierce:1, cut:4},
  fcast: {name:'Revenue forecasts', st:6, g:1, slip:'atk', cost:1, dmg:7, draw:1},
  fcost: {name:'Cost forecasts', st:6, g:1, slip:'def', cost:1, block:5, heal:4},
  indus: {name:'Industry analysis', st:6, g:1, slip:'atk', cost:2, dmg:15, all:1},
  compa: {name:'Company analysis', st:6, g:2, slip:'skill', cost:1, draw:2, charge:1},
  // 8층 FI
  feat:  {name:'Bond features', st:7, g:0, slip:'atk', cost:1, dmg:9},
  coven: {name:'Indentures & covenants', st:7, g:2, slip:'def', cost:2, block:17, heal:5},
  amort: {name:'Cash flow structures', st:7, g:1, slip:'atk', cost:1, dmg:5, times:2},
  embed: {name:'Embedded options', st:7, g:3, slip:'atk', cost:2, dmg:13, over:7, all:1},
  fimkt: {name:'Bond markets', st:7, g:1, slip:'def', cost:1, block:5, heal:4},
  repo:  {name:'Corporate funding', st:7, g:0, slip:'atk', cost:1, dmg:7, block:3},
  govt:  {name:'Government debt', st:7, g:0, slip:'def', cost:1, block:6, cut:3},
  bprice:{name:'Bond pricing', st:7, g:0, slip:'atk', cost:1, dmg:6, block:4},
  yields:{name:'Yields & spreads', st:7, g:1, slip:'atk', cost:1, dmg:5, burn:3},
  frnmm: {name:'FRNs & money market', st:7, g:1, slip:'skill', cost:1, draw:1, energy:1, block:5},
  curve: {name:'Spot & forward curves', st:7, g:4, slip:'atk', cost:2, dmg:19, block:12},
  // 9층 FI
  horiz: {name:'Sources of bond return', st:8, g:0, slip:'atk', cost:1, dmg:7, block:3},
  macd:  {name:'Macaulay duration', st:8, g:0, slip:'atk', cost:1, dmg:9},
  modd:  {name:'Modified duration', st:8, g:0, slip:'atk', cost:1, dmg:6, block:4},
  convx: {name:'Convexity', st:8, g:3, slip:'atk', cost:2, dmg:19, pierce:1, cut:4},
  effd:  {name:'Effective duration', st:8, g:1, slip:'def', cost:1, block:7, draw:1},
  crisk: {name:'Credit risk', st:8, g:1, slip:'atk', cost:1, dmg:5, burn:3},
  cspr:  {name:'Credit spreads', st:8, g:0, slip:'def', cost:1, block:6, cut:3},
  sover: {name:'Government credit', st:8, g:0, slip:'def', cost:1, block:9},
  corpc: {name:'Corporate credit', st:8, g:0, slip:'skill', cost:1, draw:1, energy:1, block:4},
  secur: {name:'Securitization', st:8, g:2, slip:'skill', cost:1, block:7, draw:1, charge:1},
  absd:  {name:'ABS & CDOs', st:8, g:2, slip:'def', cost:1, block:7, cut:5},
  mbsr:  {name:'Prepayment & RMBS', st:8, g:1, slip:'atk', cost:2, dmg:15, all:1},
  cmos:  {name:'CMOs & CMBS', st:8, g:4, slip:'atk', cost:2, dmg:12, block:12, heal:4, all:1},
  // 10층 DER
  fwdc:  {name:'Forward contracts', st:9, g:0, slip:'atk', cost:1, dmg:9},
  otcm:  {name:'Exchange vs. OTC', st:9, g:0, slip:'def', cost:1, block:6, cut:3},
  swapc: {name:'Futures, swaps & CDS', st:9, g:0, slip:'atk', cost:1, dmg:7, block:3},
  optn:  {name:'Option payoffs', st:9, g:1, slip:'atk', cost:2, dmg:15, all:1},
  drisk: {name:'Derivative risks', st:9, g:0, slip:'def', cost:1, block:9},
  hedge: {name:'Hedging', st:9, g:1, slip:'def', cost:1, block:5, heal:4},
  carry: {name:'Cost of carry', st:9, g:0, slip:'atk', cost:1, dmg:6, block:4},
  fraf:  {name:'Forward value & FRAs', st:9, g:1, slip:'skill', cost:1, draw:1, energy:1, block:5},
  futs:  {name:'Futures pricing', st:9, g:1, slip:'atk', cost:1, dmg:7, draw:1},
  swapv: {name:'Swap pricing', st:9, g:2, slip:'def', cost:1, block:7, cut:5},
  optv:  {name:'Option value', st:9, g:3, slip:'atk', cost:2, dmg:13, over:7, all:1},
  pcpar: {name:'Put-call parity', st:9, g:2, slip:'skill', cost:1, draw:2, charge:1},
  binom: {name:'Binomial model', st:9, g:4, slip:'atk', cost:2, dmg:24, finish:12},
  // 11층 ALT
  altf:  {name:'Alternative features', st:10, g:0, slip:'def', cost:1, block:9},
  fees:  {name:'Fees & waterfalls', st:10, g:0, slip:'atk', cost:1, dmg:9},
  jcur:  {name:'J-curve & leverage', st:10, g:1, slip:'atk', cost:1, dmg:8, grudge:6},
  altr:  {name:'Alternative returns', st:10, g:0, slip:'atk', cost:1, dmg:6, block:4},
  peq:   {name:'Private equity', st:10, g:0, slip:'atk', cost:1, dmg:7, block:3},
  pdebt: {name:'Private debt', st:10, g:1, slip:'def', cost:1, block:7, draw:1},
  reala: {name:'Real assets', st:10, g:0, slip:'def', cost:1, block:6, cut:3},
  comdt: {name:'Natural resources', st:10, g:3, slip:'atk', cost:2, dmg:12, times:2},
  hedgf: {name:'Hedge funds', st:10, g:2, slip:'skill', cost:1, draw:2, charge:1},
  chain: {name:'Blockchain', st:10, g:0, slip:'skill', cost:1, draw:1, energy:1, block:4},
  crypt: {name:'Digital assets', st:10, g:4, slip:'atk', cost:2, dmg:19, block:12},
  // 12층 PC
  utils: {name:'Risk aversion', st:11, g:0, slip:'def', cost:1, block:9},
  pfvar: {name:'Portfolio risk', st:11, g:0, slip:'def', cost:1, block:6, cut:3},
  cmlal: {name:'CAL & CML', st:11, g:0, slip:'atk', cost:1, dmg:6, block:4},
  betac: {name:'Beta & the CAPM', st:11, g:0, slip:'atk', cost:1, dmg:9},
  sharpe:{name:'Performance ratios', st:11, g:3, slip:'atk', cost:2, dmg:19, pierce:1, cut:4},
  pproc: {name:'Portfolio process', st:11, g:0, slip:'skill', cost:1, draw:1, energy:1, block:4},
  pools: {name:'Pooled investments', st:11, g:1, slip:'atk', cost:1, dmg:7, draw:1},
  ipsc:  {name:'IPS & constraints', st:11, g:1, slip:'def', cost:1, block:5, heal:4},
  saa:   {name:'Asset allocation', st:11, g:0, slip:'atk', cost:1, dmg:7, block:3},
  cogn:  {name:'Cognitive errors', st:11, g:1, slip:'atk', cost:2, dmg:15, all:1},
  emot:  {name:'Emotional biases', st:11, g:1, slip:'atk', cost:1, dmg:5, burn:3},
  rmgt:  {name:'Risk management', st:11, g:2, slip:'def', cost:2, block:17, heal:5},
  varm:  {name:'VaR & risk measures', st:11, g:4, slip:'atk', cost:2, dmg:12, block:12, heal:4, all:1}
};

/* 선택 특성. 인물마다 2칸(2레벨, 6레벨). k 갈래, need 얻는 법 [할 일, 목표, 값]. need가 없으면 처음부터 열림 */
const TRAIT_LV = [2,6], TRAIT_KIND = {atk:'공격', def:'방어', run:'운영'};
const TRAITS = {
  opener:  {name:'선수 치기', k:'atk', text:'턴마다 첫 카드를 맡으면 위력 60% 증가'},
  streak:  {name:'승부욕', k:'atk', text:'2문제 이상 연속으로 맞히는 동안 위력 50% 증가', need:['한 판에서 5문제 연속 정답',5,m => m.st.best]},
  closer:  {name:'뒷심', k:'atk', text:'적 체력이 절반 이하이면 위력 45% 증가', need:['전투 10번 승리',10,m => m.st.win]},
  heavy:   {name:'뚝심', k:'atk', text:'기력 2 카드 위력 60% 증가', need:['기력 2 카드 15번 발동',15,m => m.st.heavy]},
  handy:   {name:'손계산', k:'atk', text:'숫자를 직접 입력해 맞히면 위력 45% 증가', need:['숫자 직접 입력 10번 성공',10,m => m.st.typed]},
  sharp:   {name:'눈썰미', k:'atk', text:'치명타 배율 0.7 증가', need:['거짓인 부분 10번 찾기',10,m => m.st.crit]},
  grit:    {name:'오기', k:'atk', text:'우리 체력이 절반 이하이면 위력 50% 증가', need:['위층으로 3번 올라가기',3,m => m.st.runs]},
  payback: {name:'설욕', k:'atk', text:'틀렸던 문제 위력 60% 증가', need:['틀렸던 문제 8개 다시 맞히기',8,m => m.st.redo]},
  brawl:   {name:'난전 체질', k:'atk', text:'위력 15% 증가. 적이 둘 이상이면 40% 증가', need:['여러 적과 싸워 5번 승리',5,m => m.st.multi]},
  mopup:   {name:'마무리', k:'atk', text:'적이 쓰러질 때마다 위력 5% 증가, 최대 50%. 판이 끝날 때까지 유지', need:['적 30마리 처리',30,m => m.kills()]},
  tidy:    {name:'정리벽', k:'def', text:'전투를 시작할 때 방어 5'},
  tough:   {name:'강골', k:'def', text:'최대 체력 4 증가', need:['전투 5번 승리',5,m => m.st.win]},
  steady:  {name:'침착함', k:'def', text:'공격 카드를 맞히면 방어 2', need:['적의 공격 10번 완전히 막기',10,m => m.st.wall]},
  guardian:{name:'든든함', k:'def', text:'방어 카드 위력 50% 증가', need:['방어 카드 30번 발동',30,m => m.st.defs]},
  nurse:   {name:'회복력', k:'def', text:'전투에서 이기면 체력 14 추가 회복', need:['정예 3번 처리',3,m => m.kills(f => f.elite)]},
  careful: {name:'신중함', k:'def', text:'틀리면 방어 2', need:['저주 10장 풀기',10,m => m.st.lift]},
  calm:    {name:'무던함', k:'def', text:'적의 공격 피해 1 감소', need:['문제 150개 맞히기',150,m => m.st.right]},
  last:    {name:'버티기', k:'def', text:'우리 체력이 절반 이하이면 적의 공격 피해 3 감소', need:['우두머리 3번 처리',3,m => m.kills(f => f.boss) / 2]},
  thrift:  {name:'알뜰함', k:'run', text:'얻는 잔돈 30% 증가'},
  early:   {name:'아침형', k:'run', text:'전투 첫 턴에 기력 1 추가', need:['누적 3일 출근',3,m => m.days]},
  ready:   {name:'준비성', k:'run', text:'기술 충전 3칸을 채우고 전투 시작', need:['기술 20번 쓰기',20,m => m.st.skill]},
  stamina: {name:'끈기', k:'run', text:'위력 5% 증가. 지쳐도 위력이 줄지 않음', need:['동료 한 명 4레벨',4,m => m.topLv()]},
  refund:  {name:'재활용', k:'run', text:'틀리면 기력 1을 돌려받음, 전투마다 한 번', need:['서로 다른 문항 45개 맞히기',45,m => m.seen()]},
  helper:  {name:'챙겨 주기', k:'run', text:'맞히면 다른 두 사람의 기술 충전 1칸 추가, 턴마다 한 번', need:['판 목표 6개 달성',6,m => m.st.goal]},
  curious: {name:'호기심', k:'run', text:'처음 맞히는 문항마다 잔돈 5', need:['카드 별 5개',5,m => m.starSum()]},
  memo:    {name:'메모광', k:'run', text:'얻는 경험치 20% 증가', need:['쪽지 3장 모으기',3,m => m.notes.length]}
};

/* 장비. 무기는 인물 전용, 장신구는 공용 */
const ACCS = {
  badge: {name:'사원증', text:v => `최대 체력 ${v} 증가`, v:[2,4,6,9,13], k:'hp'},
  sleeve:{name:'토시', text:v => `전투를 시작할 때 방어 ${v}`, v:[2,3,5,7,10], k:'guard'},
  lens:  {name:'외알 안경', text:v => `치명타 배율 ${v} 증가`, v:[.05,.1,.15,.2,.3], k:'crit'},
  inkpad:{name:'인주통', text:v => `공격 카드 피해 ${v} 증가`, v:[1,1,2,3,4], k:'flat'},
  plug:  {name:'귀마개', text:v => `저주 피해 ${v} 감소`, v:[1,1,2,2,3], k:'curse'},
  watch: {name:'손목시계', text:v => `기술 충전 ${v}칸을 채우고 시작`, v:[1,1,2,2,3], k:'charge'},
  purse: {name:'동전지갑', text:v => `얻는 잔돈 ${v}% 증가`, v:[8,14,20,30,45], k:'coin'},
  memo:  {name:'낡은 수첩', text:v => `얻는 경험치 ${v}% 증가`, v:[6,10,15,22,35], k:'xp'}
};
const WPOW = [.04,.08,.12,.17,.24];
const AFFIX = {
  pow:  {text:'위력 5% 추가 증가', g:2}, crit:{text:'치명타 배율 0.1 추가 증가', g:2}, hp:{text:'최대 체력 4 추가 증가', g:2}, guard:{text:'전투를 시작할 때 방어 3 추가', g:2},
  leech:{text:'맞힐 때마다 체력 1 회복', g:3}, draw:{text:'첫 턴에 카드 1장 더 뽑기', g:3}, fresh:{text:'지치지 않음', g:4}
};
const SUPPLY = {
  coffee:  {name:'종이컵 커피', g:0, text:'기력 2 회복', price:22},
  postit:  {name:'포스트잇', g:0, text:'다음 문제에서 틀린 보기 1개 제거. 계산 문제는 첫걸음 공개', price:26},
  envelope:{name:'보안 봉투', g:0, text:'방어 12', price:20},
  vita:    {name:'비타민 음료', g:1, text:'체력 12 회복', price:30},
  tape:    {name:'수정테이프', g:1, text:'저주를 모두 제거', price:28},
  slip:    {name:'초과근무 신청서', g:1, text:'카드 3장 뽑기', price:30},
  lunch:   {name:'야근 도시락', g:2, text:'체력 24 회복', price:48}
};
const RELICS = {
  bundle: {name:'연차보고서 묶음', g:0, text:'전투를 시작할 때 방어 8'},
  stamp:  {name:'결재 도장', g:0, text:'치명타를 내면 체력 2 회복'},
  clip:   {name:'녹슨 클립', g:0, text:'전투마다 첫 공격 피해 8 증가'},
  mug:    {name:'이 빠진 머그잔', g:0, text:'전투에서 이기면 체력 5 추가 회복'},
  carry:  {name:'평가충당금', g:1, text:'전투마다 첫 오답에는 저주와 반격 없음'},
  calc:   {name:'손때 묻은 계산기', g:1, text:'숫자를 직접 입력해 맞히면 방어 6'},
  fan:    {name:'고장 난 선풍기', g:1, text:'적의 첫 공격 피해 8 감소'},
  safe:   {name:'작은 금고', g:1, text:'얻는 잔돈 30% 증가'},
  lamp:   {name:'꺼지지 않는 스탠드', g:2, text:'전투 첫 턴에 카드 2장 더 뽑기'},
  key:    {name:'자료실 열쇠', g:2, text:'카드 보상 선택지 1장 추가'},
  ribbon: {name:'붉은 리본', g:2, text:'3문제 연속으로 맞힐 때마다 기력 1 회복'},
  shredder:{name:'문서 세단기', g:3, text:'저주를 풀면 적에게 피해 14'},
  clock:  {name:'멈춘 시계', g:3, text:'전투마다 적의 첫 차례를 건너뜀'},
  seal:   {name:'대표 직인', g:4, text:'치명타 배율 0.5 증가'},
  ledger: {name:'백지 위임장', g:4, text:'턴마다 첫 카드에 드는 기력 1 감소'}
};

/* 사건. do는 engine.js의 eventDo가 처리. need는 고를 수 있는 조건 */
const EVENTS = {
  safe:   {name:'잠긴 금고', text:'먼지 쌓인 금고에 문제가 새겨져 있다. 맞히면 열리고, 틀리면 바늘이 튀어나온다.', opts:[{t:'문제를 풀어 본다', d:'맞히면 장비, 틀리면 체력 8 감소', quiz:1, ok:'gear', no:'hurt8'},{t:'그냥 지나간다', d:'아무 일도 없음', do:'none'}]},
  voice:  {name:'서가 사이의 목소리', text:'누군가 footnotes를 거꾸로 읽고 있다. 바로잡아 달라는 것 같다.', opts:[{t:'바로잡아 준다', d:'맞히면 유물, 틀리면 저주 카드 1장', quiz:1, ok:'relic', no:'curse'},{t:'귀를 막는다', d:'체력 4 회복', do:'heal4'}]},
  desk:   {name:'주인 없는 책상', text:'식은 커피와 켜진 스탠드. 의자는 아직 따뜻하다.', opts:[{t:'서랍을 연다', d:'쪽지 1장', do:'note'},{t:'커피를 마신다', d:'체력 12 회복', do:'heal12'},{t:'잔돈을 챙긴다', d:'잔돈 35', do:'coin35'}]},
  copier: {name:'혼자 도는 복사기', text:'종이가 없는데 계속 무언가를 뱉어 낸다.', opts:[{t:'카드를 복사한다', d:'무작위 카드 1장 복제, 체력 5 감소', do:'copy'},{t:'카드를 파쇄한다', d:'고른 카드 1장 제거', do:'remove'},{t:'전원 코드를 뽑는다', d:'소모품 1개', do:'supply'}]},
  stairs: {name:'무너진 계단', text:'건너편에 상자가 보인다. 발밑이 비어 있다.', opts:[{t:'뛰어넘는다', d:'체력 7 감소, 장비 1개', do:'jump'},{t:'돌아간다', d:'카드 1장 강화', do:'up'}]},
  trader: {name:'거래하는 그림자', text:'그림자가 손을 내민다. 체온을 조금 달라고 한다.', opts:[{t:'건네준다', d:'최대 체력 5 감소, 유물 1개', do:'deal'},{t:'잔돈으로 흥정한다', d:'잔돈 40 감소, 유물 1개', do:'buyrelic', need:s => s.coin >= 40},{t:'거절한다', d:'아무 일도 없음', do:'none'}]},
  window: {name:'닫힌 객장 창구', text:'번호판이 저절로 넘어간다. 내 번호가 불렸다.', opts:[{t:'질문에 답한다', d:'맞히면 잔돈 60, 틀리면 잔돈 절반', quiz:1, ok:'coin60', no:'halfcoin'},{t:'번호표를 버린다', d:'아무 일도 없음', do:'none'}]},
  mirror: {name:'결재란의 거울', text:'결재란에 내 얼굴이 비친다. 서명은 이미 되어 있다.', opts:[{t:'서명을 들여다본다', d:'쪽지 1장, 저주 카드 1장', do:'mirror'},{t:'거울을 덮는다', d:'체력 6 회복', do:'heal6'}]}
};

/* 사무실 가구. 3단계까지 */
const OFFICE = {
  machine:{name:'커피머신', cost:[60,160,360], text:l => `판을 시작할 때 종이컵 커피 ${l}개`},
  plant:  {name:'화분', cost:[60,160,360], text:l => `최대 체력 ${l * 3} 증가`},
  lamp:   {name:'스탠드', cost:[50,140,320], text:l => `얻는 경험치 ${l * 8}% 증가`},
  cabinet:{name:'철제 캐비닛', cost:[90,240,480], text:l => `소모품 칸 ${3 + l}개`},
  board:  {name:'게시판', cost:[80,200,420], text:l => `오늘의 의뢰 보상 ${l * 25}% 증가`},
  shelf:  {name:'책장', cost:[80,200,420], text:l => `판을 시작할 때 잔돈 ${l * 20}`},
  bed:    {name:'간이침대', cost:[70,180,380], text:l => `전투에서 이기면 체력 ${l * 2} 추가 회복`}
};

/* 업적: [이름, 설명, 목표, 값, 잉크]. 값의 m은 meta.js의 view */
const ACHV = {
  first: ['첫 승인','문제 1개 맞히기',1,m => m.st.right,10],
  r100:  ['손에 익은 도장','문제 100개 맞히기',100,m => m.st.right,40],
  r300:  ['새벽형 인간','문제 300개 맞히기',300,m => m.st.right,120],
  r1000: ['닳아 버린 도장','문제 1,000개 맞히기',1000,m => m.st.right,250],
  r2500: ['도장 대신 지문','문제 2,500개 맞히기',2500,m => m.st.right,500],
  q20:   ['첫 보고서','서로 다른 문항 20개 맞히기',20,m => m.seen(),40],
  q40:   ['두 번째 보고서','서로 다른 문항 40개 맞히기',40,m => m.seen(),80],
  q60:   ['세 번째 보고서','서로 다른 문항 60개 맞히기',60,m => m.seen(),120],
  q200:  ['책상 위의 탑','서로 다른 문항 200개 맞히기',200,m => m.seen(),200],
  q420:  ['절반을 넘긴 밤','서로 다른 문항 420개 맞히기',420,m => m.seen(),300],
  q840:  ['완독','문항 851개 모두 한 번씩 맞히기',851,m => m.seen(),800],
  crit30:['거짓 사냥꾼','치명타 30번',30,m => m.st.crit,50],
  crit100:['거짓의 천적','치명타 100번',100,m => m.st.crit,120],
  typed20:['맨손 계산','숫자 직접 입력 20번 성공',20,m => m.st.typed,50],
  typed80:['인간 계산기','숫자 직접 입력 80번 성공',80,m => m.st.typed,150],
  redo15:['빚 갚기','틀렸던 문제 15개 다시 맞히기',15,m => m.st.redo,50],
  redo40:['빚 없는 사람','틀렸던 문제 40개 다시 맞히기',40,m => m.st.redo,120],
  curse20:['해주사','저주 20장 풀기',20,m => m.st.lift,60],
  streak8:['막힘없이','한 판에서 8문제 연속 정답',8,m => m.st.best,60],
  s1:    ['두 기준의 화해','1층 우두머리 처리',1,m => m.st.b0 || 0,60],
  b1:    ['이익을 제자리에','2층 우두머리 처리',1,m => m.st.b1 || 0,60],
  b2:    ['울릴 때와 아닐 때','3층 우두머리 처리',1,m => m.st.b2 || 0,60],
  b3:    ['온도를 맞춘 손','4층 우두머리 처리',1,m => m.st.b3 || 0,60],
  b4:    ['순서대로 먹는 식탁','5층 우두머리 처리',1,m => m.st.b4 || 0,60],
  b5:    ['돌려보낸 봉투','6층 우두머리 처리',1,m => m.st.b5 || 0,60],
  b6:    ['표가 있는 자리','7층 우두머리 처리',1,m => m.st.b6 || 0,60],
  b7:    ['밸브를 쥔 손','8층 우두머리 처리',1,m => m.st.b7 || 0,60],
  b8:    ['가운데에 선 추','9층 우두머리 처리',1,m => m.st.b8 || 0,60],
  b9:    ['의무 없는 문','10층 우두머리 처리',1,m => m.st.b9 || 0,60],
  b10:   ['선장과 승객','11층 우두머리 처리',1,m => m.st.b10 || 0,60],
  b11:   ['우산 아래','12층 우두머리 처리',1,m => m.st.b11 || 0,60],
  all12: ['개장','열두 층 우두머리 모두 처리',12,m => m.floors(),400],
  s1x5:  ['단골손님','층 우두머리 10번 처리',10,m => m.chief(),120],
  pass1: ['한 과목은 됐다','한 과목 문항의 70% 맞히기',1,m => m.passed(),150],
  pass5: ['반은 왔다','다섯 과목 문항의 70% 맞히기',5,m => m.passed(),300],
  pass10:['열 과목 모두','열 과목 문항의 70% 맞히기',10,m => m.passed(),600],
  jud60: ['가르는 눈','우두머리전 판정 60종 맞히기',60,m => m.judged(),100],
  jud200:['두 개념의 심판','우두머리전 판정 200종 맞히기',200,m => m.judged(),300],
  hard:  ['실적 시즌을 넘긴 새벽','실적 시즌 난이도 1번 완주',1,m => m.st.hard || 0,120],
  hell:  ['폭락장의 생존자','폭락장 난이도 1번 완주',1,m => m.st.hell || 0,250],
  star10:['되새김','카드 별 10개',10,m => m.starSum(),60],
  star39:['몸에 밴 교재','카드 별 39개',39,m => m.starSum(),200],
  star150:['별이 뜬 복도','카드 별 150개',150,m => m.starSum(),400],
  epic:  ['보랏빛 수집품','영웅 등급 이상 장비 1개',1,m => m.st.epic || 0,60],
  legend:['전설을 쥔 손','전설 등급 장비 1개',1,m => m.st.legend || 0,150],
  hero5: ['믿을 만한 동료','동료 한 명 5레벨',5,m => m.topLv(),50],
  hero10:['분석실의 전설','동료 한 명 10레벨',10,m => m.topLv(),200],
  note12:['여백까지 읽는 사람','쪽지 12장 모으기',12,m => m.notes.length,150],
  note60:['남의 책상 서랍','쪽지 60장 모으기',60,m => m.notes.length,250],
  note120:['끝까지 읽은 사람','쪽지 120장 모으기',120,m => m.notes.length,500],
  day7:  ['일주일의 발자국','누적 7일 출근',7,m => m.days,80],
  multi20:['한꺼번에 덤벼도','여러 적과 싸워 20번 승리',20,m => m.st.multi,60],
  kill100:['새벽 대청소','적 100마리 처리',100,m => m.kills(),80]
};
/* 단계 목표. 앞에서부터 하나씩. [이름, 할 일, 목표, 값, 보상]. 보상은 잉크나 장비 등급. 순서를 바꾸면 저장된 진도가 어긋남.
   FIRST는 과목과 상관없이 게임을 익혀 가는 목표(M.first), 과목마다의 목표(M.goals)는 topicGoals가 문항 수에 맞춰 만듦 */
const PASS = .7;                                                     // CFA는 합격 점수를 공개하지 않음. 스스로 정한 목표 70%
const COUNT = [60,65,86,67,60,86,78,64,74,74,55,71];                 // 층마다 문항 수. 실제 문항과 같은지는 _work/tools/lintq.js가 확인
const FIRST = [
  ['첫 도장','문제 10개 맞히기',10,m => m.st.right,{ink:20}],
  ['몸풀기','전투 3번 승리',3,m => m.st.win,{ink:20}],
  ['나만의 색','동료에게 선택 특성 달기',1,m => m.worn(),{ink:30}],
  ['첫 정상','아무 층이나 우두머리 처리',1,m => m.chief(),{gear:1}],
  ['새 얼굴','새로 합류한 동료와 전투 3번 승리',3,m => m.st.newbie,{ink:40}],
  ['세 층의 불','서로 다른 층 3곳의 우두머리 처리',3,m => m.floors(),{gear:2}],
  ['되새김','카드 별 6개 모으기',6,m => m.starSum(),{ink:50}],
  ['손발이 맞는 팀','조합 특성을 켜고 우두머리 처리',1,m => m.st.combo,{ink:80}],
  ['한 판 한 판','판 목표 8개 달성',8,m => m.st.goal,{ink:80}],
  ['실적 시즌','실적 시즌 난이도 완주',1,m => m.st.hard || 0,{ink:150}],
  ['여섯 층의 불','서로 다른 층 6곳의 우두머리 처리',6,m => m.floors(),{gear:3}],
  ['폭락장','폭락장 난이도 완주',1,m => m.st.hell || 0,{gear:3}],
  ['열두 층의 불','열두 층 우두머리 모두 처리',12,m => m.floors(),{gear:4}]
];
const topicGoals = ch => {
  const l = CHAPTERS[ch].st, n = l.reduce((a, s) => a + COUNT[s], 0), line = Math.ceil(n * PASS), half = Math.ceil(line / 2), ok = m => m.ok(ch);
  return [['첫걸음','10문항 맞히기',10,ok,{ink:30}], ...l.map(s => [`${s + 1}층 정상`,`${s + 1}층 우두머리 처리`,1,m => m.st['b' + s] || 0,{gear:2}]), ['목표의 절반',`${half}문항 맞히기`,half,ok,{ink:80}],
    ['실적 시즌','실적 시즌 난이도로 완주',1,m => m.hard(ch),{ink:120}], ['목표 점수',`${line}문항 맞히기(전체의 70%)`,line,ok,{gear:3}], ['만점',`${n}문항 모두 맞히기`,n,ok,{gear:4}]];
};
/* 판 목표. 판마다 3개. s 짧은 이름, v 지금 값, when 뽑을 조건(그 과목에 남은 오답 wrong, 아직 못 맞힌 문항 left, 계산 문제 num) */
const RUNGOALS = {
  typed: {s:'직접 입력', text:'숫자 직접 입력 4번 성공', n:4, v:S => S.stats.typed, when:c => c.num >= 10},
  crit:  {s:'거짓 찾기', text:'거짓인 부분 5번 찾기', n:5, v:S => S.stats.crit},
  streak:{s:'연속 정답', text:'6문제 연속 정답', n:6, v:S => S.stats.best},
  spec:  {s:'특기', text:'특기에 맞는 문제 16개 맞히기', n:16, v:S => S.stats.spec || 0},
  skill: {s:'기술', text:'기술 12번 쓰기', n:12, v:S => S.stats.skill || 0},
  wall:  {s:'전부 막기', text:'적의 공격 2번 완전히 막기', n:2, v:S => S.stats.wall || 0},
  heavy: {s:'기력 2 카드', text:'기력 2 카드 3번 발동', n:3, v:S => S.stats.heavy || 0},
  fast:  {s:'빠른 승리', text:'4턴 안에 전투 승리 2번', n:2, v:S => S.stats.fast || 0},
  elite: {s:'정예', text:'정예 1번 처리', n:1, v:S => S.stats.elite || 0},
  trio:  {s:'고른 활약', text:'세 사람 모두 7문제 이상 맞히기', n:7, v:S => Math.min(...S.party.map(h => S.stats.by?.[h] || 0))},
  top:   {s:'큰 한 방', text:'한 번에 피해 40 이상', n:40, v:S => S.stats.top || 0},
  sound: {s:'여유 있는 승리', text:'체력 절반 이상으로 우두머리 처리', n:1, v:S => S.stats.sound || 0},
  many:  {s:'여럿 상대', text:'둘 이상의 적과 싸워 승리', n:1, v:S => S.stats.many || 0},
  redo:  {s:'설욕', text:'틀렸던 문제 5개 맞히기', n:5, v:S => S.stats.redo || 0, when:c => c.wrong >= 7},
  fresh: {s:'새 문항', text:'처음 맞히는 문항 12개', n:12, v:S => S.stats.fresh || 0, when:c => c.left >= 25}
};
/* 오늘의 의뢰: [설명, 목표, 집계 이름]. 저장본이 번호로 가리키므로 순서를 바꾸거나 빼지 않음 */
const DAILY = [['문제 15개 맞히기',15,'right'],['거짓인 부분 5번 찾기',5,'crit'],['숫자 직접 입력 3번 성공',3,'typed'],['틀렸던 문제 2개 다시 맞히기',2,'redo'],['전투 3번 승리',3,'win'],['정예나 우두머리 1번 처리',1,'big'],['처음 보는 문제 8개 맞히기',8,'fresh'],['기술 4번 쓰기',4,'skill']];
if (typeof module !== 'undefined') module.exports = {GRADE, CARDS, TRAIT_LV, TRAIT_KIND, TRAITS, ACCS, WPOW, AFFIX, SUPPLY, RELICS, EVENTS, OFFICE, ACHV, PASS, COUNT, FIRST, topicGoals, RUNGOALS, DAILY, ...require('./heroes.js'), ...require('./foes.js'), ...require('./story.js'), ...require('./secs.js')};
