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
  fcf:   {name:'Free cash flow', st:0, g:4, slip:'atk', cost:2, dmg:24, finish:12}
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
  board:  {name:'게시판', cost:[80,200,420], text:l => `일일 의뢰 보상 ${l * 25}% 증가`},
  shelf:  {name:'책장', cost:[80,200,420], text:l => `판을 시작할 때 잔돈 ${l * 20}`},
  bed:    {name:'간이침대', cost:[70,180,380], text:l => `전투에서 이기면 체력 ${l * 2} 추가 회복`}
};

/* 업적: [이름, 설명, 목표, 값, 잉크, 과목]. 과목을 적으면 그 과목 문항이 있을 때만 보임 */
const ACHV = {
  first: ['첫 승인','문제 1개 맞히기',1,m => m.st.right,10],
  r100:  ['손에 익은 도장','문제 100개 맞히기',100,m => m.st.right,40],
  r300:  ['새벽형 인간','문제 300개 맞히기',300,m => m.st.right,120],
  q20:   ['첫 보고서','서로 다른 문항 20개 맞히기',20,m => m.seen(0),40],
  q40:   ['두 번째 보고서','서로 다른 문항 40개 맞히기',40,m => m.seen(0),80],
  q60:   ['1층 완독','서로 다른 문항 60개 맞히기',60,m => m.seen(0),200],
  crit30:['거짓 사냥꾼','치명타 30번',30,m => m.st.crit,50],
  crit100:['거짓의 천적','치명타 100번',100,m => m.st.crit,120],
  typed20:['맨손 계산','숫자 직접 입력 20번 성공',20,m => m.st.typed,50],
  typed80:['인간 계산기','숫자 직접 입력 80번 성공',80,m => m.st.typed,150],
  redo15:['빚 갚기','틀렸던 문제 15개 다시 맞히기',15,m => m.st.redo,50],
  redo40:['빚 없는 사람','틀렸던 문제 40개 다시 맞히기',40,m => m.st.redo,120],
  curse20:['해주사','저주 20장 풀기',20,m => m.st.lift,60],
  streak8:['막힘없이','한 판에서 8문제 연속 정답',8,m => m.st.best,60],
  s1:    ['두 기준의 화해','1층 우두머리 처리',1,m => m.st.b0 || 0,60],
  s1x5:  ['1층 단골','1층 우두머리 5번 처리',5,m => m.st.b0 || 0,120],
  hard:  ['실적 시즌을 넘긴 새벽','실적 시즌 난이도 1번 완주',1,m => m.st.hard || 0,120],
  hell:  ['폭락장의 생존자','폭락장 난이도 1번 완주',1,m => m.st.hell || 0,250],
  star10:['되새김','카드 별 10개',10,m => m.starSum(),60],
  star39:['몸에 밴 기준서','카드 별 39개',39,m => m.starSum(),200],
  epic:  ['보랏빛 수집품','영웅 등급 이상 장비 1개',1,m => m.st.epic || 0,60],
  legend:['전설을 쥔 손','전설 등급 장비 1개',1,m => m.st.legend || 0,150],
  hero5: ['믿을 만한 동료','동료 한 명 5레벨',5,m => m.topLv(),50],
  hero10:['분석실의 전설','동료 한 명 10레벨',10,m => m.topLv(),200],
  note12:['여백까지 읽는 사람','쪽지 12장 모으기',12,m => m.notes.length,150],
  day7:  ['일주일의 발자국','누적 7일 출근',7,m => m.days,80],
  multi20:['한꺼번에 덤벼도','여러 적과 싸워 20번 승리',20,m => m.st.multi,60],
  kill100:['새벽 대청소','적 100마리 처리',100,m => m.kills(),80]
};
/* 단계 목표. 과목(CHAPTERS 번호)마다 앞에서부터 하나씩. [이름, 할 일, 목표, 값, 보상]. 보상은 잉크나 장비 등급. 순서를 바꾸면 저장된 진도가 어긋남 */
const PASS = .7;                                                     // CFA는 합격 점수를 공개하지 않음. 스스로 정한 목표 70%
const GOALS = [[
  ['첫 도장','문제 10개 맞히기',10,m => m.st.right,{ink:20}],
  ['몸풀기','전투 3번 승리',3,m => m.st.win,{ink:20}],
  ['나만의 색','동료에게 선택 특성 달기',1,m => m.worn(),{ink:30}],
  ['1층 정상','1층 우두머리 처리',1,m => m.st.b0 || 0,{gear:1}],
  ['새 얼굴','새로 합류한 동료와 전투 3번 승리',3,m => m.st.newbie,{ink:40}],
  ['목표의 절반','21문항 맞히기',21,m => m.ok(0),{gear:2}],
  ['되새김','카드 별 6개 모으기',6,m => m.starSum(),{ink:50}],
  ['손발이 맞는 팀','조합 특성을 켜고 우두머리 처리',1,m => m.st.combo,{ink:80}],
  ['한 판 한 판','판 목표 8개 달성',8,m => m.st.goal,{ink:80}],
  ['실적 시즌','실적 시즌 난이도 완주',1,m => m.st.hard || 0,{ink:150}],
  ['목표 점수','42문항 맞히기(전체의 70%)',42,m => m.ok(0),{gear:3}],
  ['폭락장','폭락장 난이도 완주',1,m => m.st.hell || 0,{gear:3}],
  ['1층 만점','60문항 모두 맞히기',60,m => m.ok(0),{gear:4}]
]];
/* 판 목표. 판마다 3개. s 짧은 이름, v 지금 값, when 뽑을 조건(남은 오답 wrong, 아직 못 맞힌 문항 left) */
const RUNGOALS = {
  typed: {s:'직접 입력', text:'숫자 직접 입력 4번 성공', n:4, v:S => S.stats.typed},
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
/* 일일 의뢰: [설명, 목표, 집계 이름] */
const DAILY = [['문제 15개 맞히기',15,'right'],['거짓인 부분 5번 찾기',5,'crit'],['숫자 직접 입력 3번 성공',3,'typed'],['틀렸던 문제 2개 다시 맞히기',2,'redo'],['전투 3번 승리',3,'win'],['정예나 우두머리 1번 처리',1,'big'],['저주 2장 풀기',2,'lift'],['기술 4번 쓰기',4,'skill']];
/* 문항마다 이어지는 CFA 사이트 요약노트. 문항의 s가 SECS의 열쇠. [LOS, 노트 절 제목]. 주소는 NOTE_URL + Reading 번호 + / + LOS */
const NOTE_URL = 'https://itxbp123-stack.github.io/Cloud-connect/#/note/';
const READS = {27:'Introduction to Financial Statement Analysis', 28:'Analyzing Income Statements', 29:'Analyzing Balance Sheets', 30:'Analyzing Statements of Cash Flows I', 31:'Analyzing Statements of Cash Flows II', 32:'Analysis of Inventories'};
const SECS = {
  '27-0':['27.a','재무제표 분석 틀의 6단계'],
  '27-1':['27.b','재무보고와 재무제표 분석의 역할'],
  '27-2':['27.c','회계기준 제정 기구와 규제 당국'],
  '27-3':['27.c','SEC 필수 공시'],
  '27-4':['27.c','재무제표 주석과 부문 공시'],
  '27-5':['27.c','경영진 논평(MD&A)'],
  '27-6':['27.c','감사와 감사의견'],
  '27-7':['27.d','IFRS와 U.S. GAAP의 차이, 기준 변화 모니터링'],
  '27-8':['27.e','재무제표 밖의 정보원'],
  '28-0':['28.a','수익 인식의 기본 원칙과 5단계 모델'],
  '28-1':['28.a','기간에 걸친 수익 인식과 진행률'],
  '28-2':['28.a','본인과 대리인, 프랜차이즈, 소프트웨어, 선청구 보관'],
  '28-3':['28.b','비용 인식 원칙: 대응, 발생 시 비용, 자본화'],
  '28-4':['28.b','자본화와 비용처리 구분'],
  '28-5':['28.b','자본화 vs 비용처리가 재무제표와 비율에 미치는 영향'],
  '28-6':['28.b','자본화 이자, 연구개발비, 추정 변경의 시사점'],
  '28-7':['28.c','비반복 항목: 비경상·비빈번 항목과 중단영업'],
  '28-8':['28.c','회계정책 변경, 추정 변경, 오류 수정'],
  '28-9':['28.d','기본 EPS와 가중평균주식수'],
  '28-10':['28.d','희석 EPS: 전환우선주와 전환사채'],
  '28-11':['28.d','희석 EPS: 스톡옵션과 워런트(자기주식법)'],
  '28-12':['28.e','공통형 손익계산서와 손익계산서 비율'],
  '29-0':['29.a','무형자산의 분류와 측정'],
  '29-1':['29.a','내부창출 무형자산과 연구개발비'],
  '29-2':['29.b','영업권(goodwill)'],
  '29-3':['29.c','금융상품의 측정 기준과 US GAAP 분류'],
  '29-4':['29.c','IFRS의 금융자산 분류'],
  '29-5':['29.d','비유동부채와 이연법인세부채'],
  '29-6':['29.e','공통형 재무상태표'],
  '29-7':['29.e','유동성 비율과 지급능력 비율'],
  '30-0':['30.a','현금흐름표가 필요한 이유와 다른 재무제표와의 연결'],
  '30-1':['30.b','직접법으로 영업활동현금흐름 구하기'],
  '30-2':['30.b','간접법으로 영업활동현금흐름 구하기'],
  '30-3':['30.b','활동 분류와 US GAAP 기준 항목'],
  '30-4':['30.b','투자활동현금흐름(CFI) 계산'],
  '30-5':['30.b','재무활동현금흐름(CFF) 계산과 비현금 거래'],
  '30-6':['30.c','간접법 현금흐름표를 직접법으로 바꾸기'],
  '30-7':['30.d','IFRS와 US GAAP의 현금흐름표 차이'],
  '31-0':['31.a','현금의 원천과 사용으로 읽는 기업의 성장 단계'],
  '31-1':['31.a','이익의 질과 투자·재무 현금흐름 해석'],
  '31-2':['31.a','공통형 현금흐름표'],
  '31-3':['31.b','기업잉여현금흐름(FCFF)'],
  '31-4':['31.b','주주잉여현금흐름(FCFE)과 계산 예제'],
  '31-5':['31.b','현금흐름 성과 비율'],
  '31-6':['31.b','현금흐름 커버리지 비율'],
  '32-0':['32.a','IFRS의 저가법과 평가손실 환입'],
  '32-1':['32.a','US GAAP의 저가법: 저가-NRV와 저가-시가'],
  '32-2':['32.a','평가손실이 재무제표와 비율에 주는 영향'],
  '32-3':['32.b','인플레이션과 디플레이션에서의 FIFO·LIFO'],
  '32-4':['32.b','재고평가방법에 따른 비율 차이'],
  '32-5':['32.b','LIFO 청산'],
  '32-6':['32.c','재고 공시 항목과 재고 구성으로 읽는 수요'],
  '32-7':['32.c','재고회전율 해석과 Hyzer 사례']
};
if (typeof module !== 'undefined') module.exports = {GRADE, CARDS, NOTE_URL, READS, SECS, TRAIT_LV, TRAIT_KIND, TRAITS, ACCS, WPOW, AFFIX, SUPPLY, RELICS, EVENTS, OFFICE, ACHV, PASS, GOALS, RUNGOALS, DAILY, ...require('./heroes.js'), ...require('./foes.js'), ...require('./story.js')};
