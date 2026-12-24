// 적과 층. 규칙은 engine.js.
/* 적. moves는 차례대로 되풀이. 숫자는 층·칸·난이도에 따라 커짐.
   행동: atk 공격, times 횟수, guard 방어, grow 공격력 증가, tire 기력 감소, jam 카드 감소, curse 저주, drain 준 피해만큼 회복, steal 잔돈 훔침, call 부하 부름(못 부르면 or)
   적의 성질: bond 짝이 쓰러지면 공격력 증가, rise 한 번 다시 일어남, std 판정에서 맡은 기준(I IFRS, G US GAAP) */
const FOES = {
  wraith: {name:'되살아난 오답', art:'wraith', hp:28, moves:[{atk:8},{curse:1,atk:4},{atk:11}], ghost:1, lore:'틀린 채로 넘어간 문제는 사라지지 않는다. 이름표에 내 글씨가 적혀 있다.'},
  tome:   {name:'각주 미믹', art:'tome', hp:36, moves:[{atk:9},{guard:8},{atk:13}], lore:'Footnotes를 읽지 않고 덮은 사람만 문다. 중요한 말은 늘 뒤쪽 작은 글씨에 있다.'},
  lizard: {name:'희석 도마뱀', art:'lizard', hp:32, moves:[{atk:10},{atk:7,guard:6},{atk:6,times:2}], lore:'빚으로 태어나 때가 되면 common stock으로 허물을 벗는다. 벗을 때마다 한 주의 몫, EPS가 얇아진다.'},
  husk:   {name:'영업권 껍데기', art:'husk', hp:28, moves:[{atk:11},{curse:1,atk:4},{atk:8}], lore:'회사를 사며 net assets보다 더 얹어 준 값, goodwill이다. Amortize하지 않고 해마다 속이 비었는지 두드려 본다.'},
  jelly:  {name:'현금 해파리', art:'jelly', hp:28, moves:[{steal:6,atk:5},{atk:11},{jam:1,atk:5}], lore:'Net income은 났다는데 자루에는 cash가 없다. Receivables가 늘어날수록 몸이 투명해진다.'},
  stock:  {name:'묵은 재고', art:'stock', hp:43, moves:[{atk:7,guard:5},{grow:2},{atk:12}], lore:'가장 오래된 상자가 맨 아래에 깔려 있다. 바닥이 드러나는 해, LIFO liquidation이 오면 이익이 갑자기 부푼다.'},
  mask:   {name:'실적 분장사', art:'mask', hp:54, elite:1, moves:[{grow:3,guard:8},{atk:15},{curse:1,atk:9},{atk:9,times:2}], lore:'Non-recurring gain을 본업처럼 칠한다. 물감이 마르기 전에 실적 발표를 끝낸다.'},
  bloat:  {name:'비용을 삼킨 자산', art:'bloat', hp:58, elite:1, moves:[{atk:13},{grow:2,guard:9},{atk:17},{tire:1,atk:8}], lore:'그해 expense여야 할 돈까지 삼켜 asset이라고 우긴다. 삼킨 만큼 해마다 조금씩 토해 낸다.'},
  ifrs:   {name:'IFRS', art:'debit', hp:40, boss:1, bond:1, std:'I', moves:[{atk:7},{guard:8},{atk:4,times:2},{guard:8,grow:2}], alone:'견줄 상대를 잃고 판단이 흔들린다', lore:'푸른 잉크를 뒤집어쓴 기준. 원칙을 적고 판단은 맡긴다. Revaluation을 허락하고 LIFO는 허락하지 않는다.'},
  gaap:   {name:'US GAAP', art:'credit', hp:40, boss:1, bond:1, std:'G', moves:[{guard:8},{atk:8},{guard:8,curse:1},{atk:4,times:2}], alone:'견줄 상대를 잃고 규칙을 덧붙인다', lore:'붉은 잉크를 뒤집어쓴 기준. 규칙을 빠짐없이 적는다. LIFO를 허락하고 PP&E revaluation은 허락하지 않는다.'}
};
const BOND = 5, RISE = .4, CALLS = 2, RIPOSTE = 2.5, RULED = .4;         // RIPOSTE 판정을 틀렸을 때 잘못 본 쪽이 반격하는 힘, RULED 판정 카드가 특기 대신 받는 위력                                  // 짝을 잃었을 때 오르는 공격력, 다시 일어날 때 체력 비율, 전투마다 부하를 부르는 횟수
/* 적의 다음 행동을 낱말로. m은 E.intent가 준 값. total은 줄어들 것을 다 뺀 실제 피해(내 방어를 빼기 전) */
const hitWord = m => m.times > 1 && m.total === m.atk * m.times ? `${m.atk} × ${m.times}` : `${m.total}`;
function moveWords(m){
  if (!m) return []; if (m.skip) return ['멈춤']; const a = [];
  if (m.was) a.push(`공격 ${hitWord(m)}`); if (m.drain) a.push('준 피해만큼 회복'); if (m.steal) a.push(`잔돈 ${m.steal} 훔침`);
  if (m.guard) a.push(`방어 ${m.guard}`); if (m.grow) a.push(`공격력 ${m.grow} 증가`); if (m.call) a.push(`${FOES[m.call].name} 1마리 부름`);
  if (m.tire) a.push(`내 기력 ${m.tire} 감소`); if (m.jam) a.push(`내 카드 ${m.jam}장 감소`); if (m.curse) a.push(`저주 ${m.curse}장`); return a;
}
const foeWords = id => { const f = FOES[id], a = []; if (f.bond) a.push(`짝이 쓰러지면 공격력 ${BOND} 증가`); if (f.std) a.push('회계처리를 잘못 보면 반격'); if (f.rise) a.push(`처음 쓰러지면 체력 ${RISE * 100}%로 한 번 다시 일어남`); if (f.moves.some(m => m.call)) a.push(`부하를 전투마다 ${CALLS}번까지 부름`); if (f.moves.some(m => m.steal)) a.push('쓰러뜨리면 훔친 잔돈을 돌려받음'); return a; };

/* 과목. st는 그 과목의 층 번호, w 시험 비중(%), bg는 전투 배경 */
const CHAPTERS = [
  {id:0, sub:'Financial Statement Analysis', en:'FSA', name:'1장 숫자가 걷는 층', place:'분석실', st:[0,1], w:'11~14', bg:'bg-t1'}
];
/* 층. foes 혼자 나오는 적, enc 함께 나오는 편성(둘, 셋), scale 기본 세기. match는 동료 레벨에 맞춰 더 세짐. soon은 문항이 아직 없는 층 */
const STAGES = [
  {id:0, ch:0, name:'1층 재무제표 분석실', short:'FSA 1부', foes:['tome','lizard','husk','jelly','stock'], enc:[['lizard','jelly'],['husk','jelly'],['tome','husk'],['stock','jelly'],['husk','lizard'],['tome','lizard'],['jelly','jelly'],['stock','husk'],['jelly','husk','jelly'],['husk','tome','husk'],['lizard','jelly','jelly'],['jelly','stock','husk']], elite:['mask','bloat'], boss:['ifrs','gaap'], scale:1, match:1, bg:'bg-t1'},
  {id:1, ch:0, name:'2층 재무제표 분석실', short:'FSA 2부', soon:1, foes:[], enc:[], elite:[], boss:[], scale:1.36, match:1, bg:'bg-t1'}
];
const chOf = st => STAGES[st].ch;
// 과목에 나오는 적 모두(부하 포함). 되살아난 오답(wraith)도 넣음
const foesOf = ch => [...new Set([...STAGES.filter(s => s.ch === ch).flatMap(s => [...s.foes, ...s.enc.flat(), ...s.elite, ...[].concat(s.boss)]).flatMap(f => [f, ...FOES[f].moves.flatMap(m => m.call || [])]), 'wraith'])];
/* 함께 나올 때 한 마리의 체력·공격 배율. [혼자, 둘, 셋] */
const MANY = {hp:[1,.5,.36], atk:[1,.6,.44]};
/* match가 있는 층: 세 사람의 레벨·등급·장비에 맞춘 세기. 평균 레벨 몫 [레벨, 세기](사이 값은 이어서 계산)에 등급 몫과 장비 몫을 더함.
   층 기본값보다 낮아지지 않고, 판을 시작할 때 정해짐. 등급·장비 몫은 실제로 강해지는 폭보다 작게 두어 키울수록 쉬워짐 */
const LEVEL_SCALE = [[1,1.27],[3,1.6],[5,2],[7,2.6],[8,2.74],[10,2.85]], GRADE_SCALE = [0,.05,.35,.5,.9], GEAR_SCALE = [.1,.2,.45,.6,.8];
function levelScale(st, team){
  const s = STAGES[st]; if (!s.match) return s.scale; const avg = f => team.reduce((a, k) => a + f(k), 0) / team.length, lv = avg(k => k.lv), L = LEVEL_SCALE, i = Math.max(1, L.findIndex(x => x[0] >= lv)), [a, x] = L[i - 1], [b, y] = L[i];
  return Math.max(s.scale, Math.round((x + (y - x) * (Math.min(b, lv) - a) / (b - a) + avg(k => GRADE_SCALE[k.g] + k.gear)) * 100) / 100);
}
/* 난이도. match가 있는 층은 적이 이미 동료 레벨에 맞춰져 있어 더해지는 몫이 작음. 화면은 diffOf로 읽기 */
const DIFF = [
  {name:'평일', text:'처음 올라가는 새벽', hp:1, atk:1, ink:1, luck:0},
  {name:'실적 시즌', text:'적 체력 70%, 공격 45% 증가. 잉크 1.5배, 높은 등급 확률 증가', hp:1.7, atk:1.45, ink:1.5, luck:1, match:{text:'적 체력 8%, 공격 4% 증가. 잉크 1.5배, 높은 등급 확률 증가', hp:1.08, atk:1.04}},
  {name:'폭락장', text:'적 체력 115%, 공격 75% 증가. 잉크 2배, 높은 등급 확률 크게 증가', hp:2.15, atk:1.75, ink:2, luck:2, match:{text:'적 체력 15%, 공격 8% 증가. 잉크 2배, 높은 등급 확률 크게 증가', hp:1.15, atk:1.08}}
];
const diffOf = (st, i) => STAGES[st].match ? {...DIFF[i], ...DIFF[i].match} : DIFF[i];
const NODE = {battle:'전투', elite:'정예', boss:'우두머리', shop:'새벽 매점', rest:'난로', event:'사건', chest:'서류함', ghost:'되살아난 오답'};
if (typeof module !== 'undefined') module.exports = {FOES, BOND, RISE, CALLS, RIPOSTE, RULED, hitWord, moveWords, foeWords, CHAPTERS, chOf, STAGES, foesOf, MANY, LEVEL_SCALE, GRADE_SCALE, GEAR_SCALE, levelScale, DIFF, diffOf, NODE};
