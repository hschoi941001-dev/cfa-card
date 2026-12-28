// 적과 층. 규칙은 engine.js.
/* 적. moves는 차례대로 되풀이. 숫자는 층·칸·난이도에 따라 커짐.
   행동: atk 공격, times 횟수, guard 방어, grow 공격력 증가, tire 기력 감소, jam 카드 감소, curse 저주, drain 준 피해만큼 회복, steal 잔돈 훔침, call 부하 부름(못 부르면 or)
   적의 성질: bond 짝이 쓰러지면 공격력 증가, rise 한 번 다시 일어남, std 우두머리 한 쌍의 왼쪽 I, 오른쪽 G(PAIRS) */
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
  gaap:   {name:'US GAAP', art:'credit', hp:40, boss:1, bond:1, std:'G', moves:[{guard:8},{atk:8},{guard:8,curse:1},{atk:4,times:2}], alone:'견줄 상대를 잃고 규칙을 덧붙인다', lore:'붉은 잉크를 뒤집어쓴 기준. 규칙을 빠짐없이 적는다. LIFO를 허락하고 PP&E revaluation은 허락하지 않는다.'},
  // 2층 FSA 2부
  centi:  {name:'리스 지네', art:'centi', hp:30, moves:[{atk:3,times:4},{grow:2,atk:4},{atk:4,times:3}], lore:'마디마다 lease payment가 하나씩 달렸다. Finance lease든 operating lease든 lessee의 balance sheet에 발자국을 남긴다.'},
  egg:    {name:'이연법인세 알', art:'egg', hp:40, moves:[{guard:9},{grow:3},{atk:17}], lore:'올해 덜 낸 tax가 안에서 자란다. Temporary difference가 풀리는 해에 껍데기가 깨진다.'},
  bones:  {name:'묵은 연금 해골', art:'bones', hp:22, rise:1, moves:[{atk:10},{guard:7},{atk:13}], lore:'일할 때 받은 약속을 퇴직하고 나서 찾으러 온다. 갚을 돈보다 plan assets가 적으면 그만큼이 liability다.'},
  inspector:{name:'비율 검사관', art:'inspector', hp:55, elite:1, moves:[{atk:13},{tire:1,guard:8},{atk:8,times:2},{atk:17}], lore:'ROE를 한 번에 재지 않는다. Margin, turnover, leverage 셋으로 잘라서 어디가 부었는지 짚는다.'},
  crate_blue:{name:'Conservative', art:'crate_blue', hp:40, boss:1, bond:1, std:'I', moves:[{guard:9},{atk:7},{guard:8,tire:1},{atk:4,times:2}], alone:'감춰 둔 이익이 쏟아져 나온다', lore:'좋은 소식은 서랍에 넣고 나쁜 소식부터 적는다. 감춰 둔 이익은 나중 해에 슬그머니 나온다.'},
  box_red:{name:'Aggressive', art:'box_red', hp:40, boss:1, bond:1, std:'G', moves:[{atk:8},{guard:7,grow:2},{atk:4,times:2},{guard:8}], alone:'당겨 쓴 내년이 텅 비었다', lore:'내년 revenue를 당겨 쓰고 올해 expense를 미룬다. 당겨 쓴 만큼 내년이 빈다.'},
  // 3층 QM
  signpost:{name:'확률나무', art:'signpost', hp:31, moves:[{atk:9},{jam:1,guard:7},{atk:13}], lore:'가지마다 probability가 적혀 있다. 끝까지 걸어 보고 전부 곱해서 더해야 expected value가 나온다.'},
  snake:  {name:'왜도 뱀', art:'snake', hp:30, moves:[{atk:6,times:2},{curse:1,atk:4},{atk:12}], lore:'꼬리가 한쪽으로만 길다. Positively skewed라면 mean이 꼬리 쪽으로 끌려가 median보다 커진다.'},
  mite:   {name:'복리 딱정벌레', art:'mite', hp:28, moves:[{atk:5,times:2},{grow:2,atk:4},{atk:6,times:2}], lore:'등에 붙은 동전이 동전을 낳는다. 자주 셀수록 effective annual rate가 조금씩 커진다.'},
  bee:    {name:'표본 벌', art:'bee', hp:26, moves:[{atk:4,times:2},{atk:10},{atk:4,times:3}], lore:'꽃밭 전체를 돌지 않고 몇 송이만 찍는다. 많이 찍을수록 standard error가 줄어든다.'},
  cog:    {name:'과적합 기계', art:'cog', hp:54, elite:1, moves:[{atk:5,times:3},{grow:3,guard:7},{atk:16},{curse:1,atk:9}], lore:'지난 시험지를 통째로 외웠다. Training data에서는 다 맞히고 처음 보는 data 앞에서는 무너진다.'},
  clerk:  {name:'Type I error', art:'clerk', hp:40, boss:1, bond:1, std:'I', moves:[{atk:4,times:2},{guard:8},{atk:7},{guard:8,jam:1}], alone:'울리지 않는 벨을 또 누른다', lore:'아무 일도 없는데 비상벨을 누른다. 참인 null hypothesis를 reject하는 쪽이다.'},
  shade_red:{name:'Type II error', art:'shade_red', hp:40, boss:1, bond:1, std:'G', moves:[{guard:8},{atk:8},{guard:8,grow:2},{atk:7}], alone:'연기 속에서도 괜찮다고 한다', lore:'연기가 차는데도 괜찮다고 한다. 거짓인 null hypothesis를 reject하지 못하는 쪽이다.'},
  // 4층 ECO
  crab:   {name:'독점 집게', art:'crab', hp:32, moves:[{guard:6,atk:5},{atk:12},{atk:9,guard:4}], lore:'들어올 틈을 집게로 막는다. Quantity는 덜 만들고 price는 demand curve까지 올려 부른다.'},
  bat:    {name:'환율 박쥐', art:'bat', hp:26, moves:[{atk:6,drain:1},{atk:4,times:3},{atk:11}], lore:'밤새 두 currency 사이를 오간다. 한쪽 값이 오르면 다른 쪽 값은 꼭 내려가 있다.'},
  jelly_inf:{name:'인플레이션 풍선', art:'jelly_inf', hp:29, moves:[{grow:2,atk:5},{atk:11},{steal:6,atk:6}], lore:'돈이 흔해질수록 부푼다. 자루는 커지는데 살 수 있는 빵은 줄어든다.'},
  belt:   {name:'과열된 경기', art:'belt', hp:56, elite:1, moves:[{atk:5,times:3},{grow:3,guard:7},{atk:17},{tire:1,atk:8}], lore:'Expansion이 끝나는 줄 모르고 벨트를 더 빨리 돌린다. Inventory가 쌓이기 시작하면 꺾일 때가 됐다.'},
  statue: {name:'Monetary policy', art:'statue', hp:40, boss:1, bond:1, std:'I', moves:[{guard:9},{atk:8},{guard:7,jam:1},{atk:4,times:2}], alone:'돌로 된 손이 금리를 놓친다', lore:'돌로 굳은 central bank. Interest rate와 money supply를 움직이고 정치인의 말은 듣지 않는다.'},
  bailiff:{name:'Fiscal policy', art:'bailiff', hp:40, boss:1, bond:1, std:'G', moves:[{atk:7},{guard:8},{atk:8},{guard:8,steal:10}], alone:'걷을 손과 쓸 손이 엉킨다', lore:'걷는 손과 쓰는 손이 따로 있다. Tax와 government spending을 정하는데, 의회를 지나느라 늘 늦는다.'},
  // 5층 CF
  leech:  {name:'운전자본 거머리', art:'leech', hp:30, moves:[{atk:6,drain:1},{atk:10},{atk:6,drain:1}], lore:'Receivables와 inventory에 붙어 cash를 빤다. 늦게 받고 일찍 낼수록 배가 부르다.'},
  doll:   {name:'대리인 인형', art:'doll', hp:29, moves:[{atk:10},{tire:1,atk:6},{atk:12}], lore:'맡긴 사람이 안 보면 제 주머니부터 꿰맨다. 그래서 실 끝을 monitoring에 묶어 둔다.'},
  stock_npv:{name:'투자안 더미', art:'stock_npv', hp:39, moves:[{atk:7,guard:5},{grow:2,atk:4},{atk:12}], lore:'상자마다 미래의 cash flow가 들었다. 오늘 값으로 줄여서 initial outlay보다 작은 상자는 열지 않는다.'},
  husk_board:{name:'허수아비 이사', art:'husk_board', hp:54, elite:1, moves:[{guard:10,jam:1},{atk:14},{atk:9,times:2},{curse:1,atk:10}], lore:'회의마다 찬성에 손을 든다. 양복은 입었는데 independence는 없다.'},
  hound_blue:{name:'Debtholders', art:'hound_blue', hp:40, boss:1, bond:1, std:'I', moves:[{atk:7},{guard:8},{atk:4,times:2},{guard:8,tire:1}], alone:'자물쇠를 물고 놓지 않는다', lore:'목에 covenant 자물쇠를 찼다. 먼저 받지만 약속한 interest와 principal보다 더는 받지 못한다.'},
  fox:    {name:'Shareholders', art:'fox', hp:40, boss:1, bond:1, std:'G', moves:[{guard:7},{atk:9},{guard:8,grow:2},{atk:7}], alone:'남은 것을 전부 걸고 덤빈다', lore:'모두 먹고 남은 것만 받는다. 얼마가 남든 전부 제 몫이라 위험한 내기를 좋아한다.'},
  // 6층 ETH
  crow:   {name:'내부정보 까마귀', art:'crow', hp:28, moves:[{atk:5,times:2},{steal:8,atk:6},{atk:12}], lore:'공시되기 전 소식을 물고 온다. Material nonpublic information이면 사고팔아도, 남에게 옮겨도 안 된다.'},
  rat:    {name:'선행매매 쥐', art:'rat', hp:28, moves:[{atk:8},{steal:8,atk:6},{atk:11}], lore:'고객의 order보다 한발 먼저 달린다. 순서는 client, employer, 그다음이 나다.'},
  tome_rec:{name:'찢긴 기록철', art:'tome_rec', hp:36, moves:[{atk:9},{guard:8},{atk:13}], lore:'추천은 남았는데 근거가 찢겨 나갔다. 따로 정한 규정이 없으면 기록은 7년을 둔다.'},
  broker: {name:'두 얼굴의 중개인', art:'broker', hp:53, elite:1, moves:[{steal:12,atk:9},{atk:16},{guard:8,curse:1},{atk:9,times:2}], lore:'한 얼굴로 추천하고 다른 얼굴로 fee를 받는다. Disclosure 앞에서는 얼굴이 하나만 남는다.'},
  letter_blue:{name:'No violation', art:'letter_blue', hp:40, boss:1, bond:1, std:'I', moves:[{guard:8},{atk:4,times:2},{guard:8},{atk:8}], alone:'결백한 봉투가 떨기 시작한다', lore:'열어 봐도 되는 봉투. 보기에는 수상해도 규정 어디에도 걸리지 않는다.'},
  notice_red:{name:'Violation', art:'notice_red', hp:40, boss:1, bond:1, std:'G', moves:[{atk:8},{guard:7,curse:1},{atk:7},{guard:8,grow:2}], alone:'핑계가 하나씩 떨어진다', lore:'봉투에서 선물 냄새가 난다. 남들도 다 그렇게 한다는 말이 속지에 적혀 있다.'},
  // 7층 EQ
  moth:   {name:'배당락 나방', art:'moth', hp:27, moves:[{jam:1,atk:5},{atk:9},{atk:5,times:2}], lore:'Ex-dividend date가 되면 날개 한 장이 떨어진다. 그날부터 사는 사람은 이번 dividend를 받지 못한다.'},
  lizard_grow:{name:'성장률 도마뱀', art:'lizard_grow', hp:32, moves:[{atk:9},{grow:2,atk:6},{atk:6,times:2}], lore:'꼬리가 해마다 g만큼 자란다. Required return보다 빨리 자란다고 적는 순간 공식이 깨진다.'},
  mite_pe:{name:'배수 딱정벌레', art:'mite_pe', hp:30, moves:[{guard:5,atk:6},{atk:5,times:2},{atk:12}], lore:'등에 P/E가 찍혀 있다. 옆자리 peer와 견주기 전에는 비싼지 싼지 모른다.'},
  gap:    {name:'가격과 가치', art:'gap', hp:54, elite:1, moves:[{atk:14},{guard:8,curse:1},{atk:8,times:2},{atk:16}], lore:'한쪽은 market price, 한쪽은 intrinsic value다. 둘 사이가 벌어진 만큼 입을 벌린다.'},
  knight_blue:{name:'Preferred shares', art:'knight_blue', hp:40, boss:1, bond:1, std:'I', moves:[{guard:9},{atk:7},{guard:8},{atk:4,times:2}], alone:'약속한 만큼만 받고도 물러서지 않는다', lore:'정해진 dividend를 common보다 먼저 받는다. 대신 대개 vote가 없고, 약속한 것보다 더 받지도 않는다.'},
  ball_red:{name:'Common shares', art:'ball_red', hp:40, boss:1, bond:1, std:'G', moves:[{atk:8},{guard:7,grow:2},{atk:4,times:2},{guard:8,tire:1}], alone:'남은 몫을 혼자 삼킨다', lore:'Voting rights와 residual claim을 쥔 덩어리. 회사를 청산할 때는 맨 뒤에 선다.'},
  // 8층 FI 1부
  snake_cpn:{name:'쿠폰 뱀', art:'snake_cpn', hp:30, moves:[{atk:6,times:2},{guard:6,atk:5},{atk:12}], lore:'반년마다 허물을 한 장씩 벗어 coupon으로 낸다. 마지막 허물에는 principal이 붙어 있다.'},
  centi_sink:{name:'감채기금 지네', art:'centi_sink', hp:30, moves:[{atk:3,times:4},{jam:1,atk:5},{atk:4,times:3}], lore:'해마다 다리를 몇 개씩 떼어 갚는다. 만기에 한꺼번에 갚을 부담은 줄고 reinvestment risk는 는다.'},
  bee_frn:{name:'변동금리 벌', art:'bee_frn', hp:27, moves:[{atk:4,times:2},{atk:10},{atk:4,times:3}], lore:'MRR을 따라 날갯짓을 바꾼다. 등에 붙은 quoted margin은 태어날 때 정해져 변하지 않는다.'},
  bloat_repo:{name:'레포 금고', art:'bloat_repo', hp:57, elite:1, moves:[{atk:13},{grow:2,guard:9},{atk:17},{steal:10,atk:8}], lore:'Bond를 삼키고 cash를 내준다. 다음 날 아침 조금 더 비싸게 되사 가야 입을 연다.'},
  spider_blue:{name:'Callable bond', art:'spider_blue', hp:40, boss:1, bond:1, std:'I', moves:[{atk:7},{guard:8},{atk:4,times:2},{guard:8,jam:1}], alone:'밸브를 닫고 빚을 거둬들인다', lore:'Issuer가 밸브를 쥐었다. Interest rate가 내려가면 일찍 갚아 버려 price가 어느 선 위로 오르지 못한다.'},
  spider_red:{name:'Putable bond', art:'spider_red', hp:40, boss:1, bond:1, std:'G', moves:[{guard:9},{atk:8},{guard:7,curse:1},{atk:4,times:2}], alone:'정한 값에 되팔겠다고 버틴다', lore:'Bondholder가 밸브를 쥐었다. Interest rate가 올라도 정한 값에 되팔 수 있어 price에 바닥이 있다.'},
  // 9층 FI 2부
  egg_prep:{name:'조기상환 알', art:'egg_prep', hp:36, moves:[{guard:7,atk:4},{atk:10},{atk:14}], lore:'Interest rate가 내려가면 서둘러 깨진다. 그때 돌려받은 돈은 낮은 rate로 다시 넣어야 한다.'},
  leech_cred:{name:'신용 거머리', art:'leech_cred', hp:30, moves:[{atk:6,drain:1},{curse:1,atk:6},{atk:11}], lore:'한 입은 probability of default, 한 입은 loss given default다. 둘을 곱한 만큼이 expected loss다.'},
  stock_tr:{name:'트랜치 더미', art:'stock_tr', hp:39, moves:[{atk:7,guard:5},{grow:2,atk:4},{atk:12}], lore:'손실은 맨 아래 상자부터 젖는다. 맨 위 senior tranche는 아래가 다 젖은 뒤에야 젖는다.'},
  belt_abs:{name:'폭포수 기계', art:'belt_abs', hp:56, elite:1, moves:[{atk:5,times:3},{guard:9,jam:1},{atk:17},{grow:2,atk:8}], lore:'Loan을 갈아 넣으면 위에서부터 cash flow가 흘러내린다. 겉에 AAA라고 찍혀도 속의 loan은 그대로다.'},
  deadline_blue:{name:'Price risk', art:'deadline_blue', hp:40, boss:1, bond:1, std:'I', moves:[{atk:8},{guard:8},{atk:7},{guard:8,tire:1}], alone:'바늘이 아래로만 떨어진다', lore:'팔 날이 Macaulay duration보다 빠르면 이쪽 종이 운다. Interest rate가 오르면 bond price가 떨어진다.'},
  deadline_red:{name:'Reinvestment risk', art:'deadline_red', hp:40, boss:1, bond:1, std:'G', moves:[{guard:8},{atk:4,times:2},{guard:8,grow:2},{atk:7}], alone:'받은 쿠폰을 넣을 곳이 없다', lore:'오래 들고 있을수록 커지는 시계. Interest rate가 내리면 받은 coupon을 낮은 rate로 다시 넣어야 한다.'},
  // 10층 DER
  bat_lev:{name:'레버리지 박쥐', art:'bat_lev', hp:27, moves:[{atk:4,times:3},{grow:2,atk:5},{atk:12}], lore:'Margin 한 방울로 몸을 열 배로 부풀린다. 맞아도 열 배, 빗나가도 열 배다.'},
  doll_syn:{name:'합성 인형', art:'doll_syn', hp:30, moves:[{atk:10},{guard:6,atk:6},{atk:12}], lore:'돈을 빌려 stock을 사서 꿰매면 long forward와 똑같이 움직인다. 겉만 봐서는 구별할 수 없다.'},
  signpost_bin:{name:'이항나무', art:'signpost_bin', hp:31, moves:[{atk:9},{jam:1,guard:7},{atk:13}], lore:'내일은 up 아니면 down, 두 갈래뿐이다. 실제 probability를 물으면 쓸 데가 없다고 한다.'},
  broker_mgn:{name:'마진콜 중개인', art:'broker_mgn', hp:54, elite:1, moves:[{steal:12,atk:9},{atk:16},{tire:1,guard:9},{atk:9,times:2}], lore:'해가 지면 그날의 gain과 loss를 정산한다. Maintenance margin 아래로 내려가면 새벽에도 전화를 건다.'},
  pivot_blue:{name:'Call option', art:'pivot_blue', hp:40, boss:1, bond:1, std:'I', moves:[{guard:7,grow:2},{atk:7},{guard:8},{atk:4,times:2}], alone:'위를 보며 날을 벌린다', lore:'살 right만 있고 obligation은 없다. Underlying price가 오를수록 날이 벌어진다.'},
  pivot_red:{name:'Put option', art:'pivot_red', hp:40, boss:1, bond:1, std:'G', moves:[{atk:8},{guard:8},{atk:4,times:2},{guard:8,curse:1}], alone:'아래를 보며 날을 벌린다', lore:'팔 right만 있고 obligation은 없다. Underlying price가 떨어질수록 날이 벌어진다.'},
  // 11층 ALT
  bones_mine:{name:'광산 해골', art:'bones_mine', hp:22, rise:1, moves:[{atk:10},{guard:7},{atk:13}], lore:'땅속 commodity를 캐 올린다. 당장 쥐고 있는 convenience yield가 크면 futures price가 spot price보다 낮아진다.'},
  crab_lock:{name:'락업 게', art:'crab_lock', hp:33, moves:[{guard:6,atk:5},{atk:12},{tire:1,atk:6}], lore:'넣을 때는 열려 있고 뺄 때는 닫힌다. Lockup이 끝나도 notice period만큼 더 기다리게 한다.'},
  moth_coin:{name:'코인 나방', art:'moth_coin', hp:27, moves:[{jam:1,atk:5},{atk:9},{atk:5,times:2}], lore:'블록마다 앞 블록의 hash를 물고 난다. 한 장을 고치면 뒤가 전부 어긋난다.'},
  inspector_fv:{name:'공정가치 감정사', art:'inspector_fv', hp:55, elite:1, moves:[{atk:13},{curse:1,guard:8},{atk:8,times:2},{atk:17}], lore:'시장 값이 없는 자산에 눈대중으로 값을 매긴다. Level 3라서 volatility가 실제보다 작아 보인다.'},
  sub_blue:{name:'Limited partners', art:'sub_blue', hp:40, boss:1, bond:1, std:'I', moves:[{guard:9},{atk:7},{guard:8},{atk:4,times:2}], alone:'묶인 손으로 문을 두드린다', lore:'돈을 맡기고 손은 묶인다. 잃어도 맡긴 돈까지만 잃는다.'},
  parent_red:{name:'General partner', art:'parent_red', hp:40, boss:1, bond:1, std:'G', moves:[{atk:8},{guard:7,steal:10},{atk:4,times:2},{guard:8,grow:2}], alone:'책임이 끝없이 쌓인다', lore:'맡은 돈을 굴리고 management fee와 carried interest를 받는다. 잘못되면 책임에 끝이 없다.'},
  // 12층 PC
  crow_loss:{name:'손실회피 까마귀', art:'crow_loss', hp:29, moves:[{atk:5,times:2},{curse:1,atk:6},{atk:12}], lore:'딴 것은 금방 팔고 잃은 것은 끝까지 품는다. 같은 금액이라도 loss가 훨씬 아프다고 운다.'},
  rat_herd:{name:'따라 사는 쥐', art:'rat_herd', hp:27, moves:[{atk:8},{atk:5,times:2},{steal:8,atk:7}], lore:'앞의 쥐가 사면 산다. 왜 사느냐고 물으면 옆을 가리킨다.'},
  mite_fee:{name:'보수 딱정벌레', art:'mite_fee', hp:29, moves:[{atk:5,times:2},{steal:6,atk:6},{atk:6,times:2}], lore:'해마다 expense ratio만큼 갉는다. 소리가 작아서 스무 해 뒤에야 눈치챈다.'},
  mask_bias:{name:'편향의 가면', art:'mask_bias', hp:53, elite:1, moves:[{grow:3,guard:8},{atk:15},{curse:1,atk:9},{atk:9,times:2}], lore:'믿고 싶은 자료만 골라 얼굴에 붙인다. 틀렸다는 자료를 내밀면 가면을 바꿔 쓴다.'},
  smog_blue:{name:'Systematic risk', art:'smog_blue', hp:40, boss:1, bond:1, std:'I', moves:[{atk:4,times:2},{guard:8},{atk:8},{guard:8,jam:1}], alone:'혼자서도 온 도시를 적신다', lore:'도시 전체에 내리는 비. 우산을 여러 개 들어도 젖고, beta가 클수록 더 젖는다.'},
  stake_red:{name:'Nonsystematic risk', art:'stake_red', hp:40, boss:1, bond:1, std:'G', moves:[{guard:9},{atk:8},{guard:7,grow:2},{atk:7}], alone:'마지막 한 채가 타오른다', lore:'한 회사에만 난 불. 여러 곳에 나눠 두면 한 곳이 타도 표가 나지 않는다. 그래서 보상도 없다.'}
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
const foeWords = id => { const f = FOES[id], a = []; if (f.bond) a.push(`짝이 쓰러지면 공격력 ${BOND} 증가`); if (f.std) a.push('판정을 틀리면 반격'); if (f.rise) a.push(`처음 쓰러지면 체력 ${RISE * 100}%로 한 번 다시 일어남`); if (f.moves.some(m => m.call)) a.push(`부하를 전투마다 ${CALLS}번까지 부름`); if (f.moves.some(m => m.steal)) a.push('쓰러뜨리면 훔친 잔돈을 돌려받음'); return a; };

/* 과목. st는 그 과목의 층 번호, w 시험 비중(%), ses 시험의 앞 절반과 뒤 절반, en 단추에 적는 이름. 순서를 바꾸면 저장된 진도가 어긋나므로 뒤에만 붙임 */
const CHAPTERS = [
  {id:0, sub:'Financial Statement Analysis', en:'FSA', name:'숫자가 걷는 층', place:'분석실', st:[0,1], w:'11~14', ses:1, bg:'bg-t1'},
  {id:1, sub:'Quantitative Methods', en:'QM', name:'우연을 세는 층', place:'계량분석실', st:[2], w:'11~14', ses:1, bg:'bg-t3'},
  {id:2, sub:'Economics', en:'ECO', name:'온도를 다투는 층', place:'경제조사실', st:[3], w:'6~9', ses:1, bg:'bg-t4'},
  {id:3, sub:'Corporate Finance', en:'CF', name:'먼저 먹는 사람의 층', place:'기업재무실', st:[4], w:'6~9', ses:1, bg:'bg-t5'},
  {id:4, sub:'Ethical and Professional Standards', en:'ETH', name:'봉투가 놓인 층', place:'준법감시실', st:[5], w:'10~15', ses:1, bg:'bg-t6'},
  {id:5, sub:'Equities', en:'EQ', name:'값을 부르는 층', place:'주식분석실', st:[6], w:'11~14', ses:2, bg:'bg-t7'},
  {id:6, sub:'Fixed Income', en:'FI', name:'약속이 쌓인 층', place:'채권실', st:[7,8], w:'11~14', ses:2, bg:'bg-t8'},
  {id:7, sub:'Derivatives and Risk Management', en:'DER', name:'권리만 있는 층', place:'파생상품실', st:[9], w:'6~9', ses:2, bg:'bg-t10'},
  {id:8, sub:'Alternative Investments', en:'ALT', name:'문이 늦게 열리는 층', place:'대체투자실', st:[10], w:'6~9', ses:2, bg:'bg-t11'},
  {id:9, sub:'Portfolio Construction', en:'PC', name:'비가 새는 층', place:'운용실', st:[11], w:'8~12', ses:2, bg:'bg-t12'}
];
/* 층. foes 혼자 나오는 적, enc 함께 나오는 편성(둘, 셋), scale 기본 세기. match는 동료 레벨에 맞춰 더 세짐. k 층마다 완주율을 맞추는 배율 */
const STAGES = [
  {id:0, ch:0, name:'1층 재무제표 분석실', short:'FSA 1부', foes:['tome','lizard','husk','jelly','stock'], enc:[['lizard','jelly'],['husk','jelly'],['tome','husk'],['stock','jelly'],['husk','lizard'],['tome','lizard'],['jelly','jelly'],['stock','husk'],['jelly','husk','jelly'],['husk','tome','husk'],['lizard','jelly','jelly'],['jelly','stock','husk']], elite:['mask','bloat'], boss:['ifrs','gaap'], scale:1, match:1, bg:'bg-t1'},
  {id:1, ch:0, name:'2층 재무제표 분석실', short:'FSA 2부', foes:['centi','egg','bones'], enc:[['centi','centi'],['egg','centi'],['bones','centi'],['egg','bones'],['bones','bones'],['centi','bones','centi'],['egg','centi','centi'],['bones','egg','centi']], elite:['inspector'], boss:['crate_blue','box_red'], scale:1, match:1, k:.92, bg:'bg-t2'},
  {id:2, ch:1, name:'3층 계량분석실', short:'QM', foes:['signpost','snake','mite','bee'], enc:[['mite','bee'],['snake','mite'],['signpost','bee'],['snake','bee'],['bee','bee'],['signpost','snake'],['bee','snake','bee'],['mite','bee','mite'],['signpost','mite','bee']], elite:['cog'], boss:['clerk','shade_red'], scale:1, match:1, k:.9, bg:'bg-t3'},
  {id:3, ch:2, name:'4층 경제조사실', short:'ECO', foes:['crab','bat','jelly_inf'], enc:[['bat','bat'],['crab','bat'],['jelly_inf','bat'],['crab','jelly_inf'],['jelly_inf','jelly_inf'],['bat','jelly_inf','bat'],['crab','bat','bat'],['jelly_inf','crab','bat']], elite:['belt'], boss:['statue','bailiff'], scale:1, match:1, k:.83, bg:'bg-t4'},
  {id:4, ch:3, name:'5층 기업재무실', short:'CF', foes:['leech','doll','stock_npv'], enc:[['leech','leech'],['doll','leech'],['stock_npv','leech'],['doll','doll'],['stock_npv','doll'],['leech','doll','leech'],['stock_npv','leech','leech'],['doll','stock_npv','leech']], elite:['husk_board'], boss:['hound_blue','fox'], scale:1, match:1, k:.92, bg:'bg-t5'},
  {id:5, ch:4, name:'6층 준법감시실', short:'ETH', foes:['crow','rat','tome_rec'], enc:[['crow','crow'],['rat','crow'],['tome_rec','rat'],['rat','rat'],['tome_rec','crow'],['crow','rat','crow'],['rat','tome_rec','rat'],['tome_rec','crow','rat']], elite:['broker'], boss:['letter_blue','notice_red'], scale:1, match:1, k:1.03, bg:'bg-t6'},
  {id:6, ch:5, name:'7층 주식분석실', short:'EQ', foes:['moth','lizard_grow','mite_pe'], enc:[['moth','moth'],['lizard_grow','moth'],['mite_pe','moth'],['lizard_grow','mite_pe'],['mite_pe','mite_pe'],['moth','lizard_grow','moth'],['mite_pe','moth','moth'],['lizard_grow','mite_pe','moth']], elite:['gap'], boss:['knight_blue','ball_red'], scale:1, match:1, k:.8, bg:'bg-t7'},
  {id:7, ch:6, name:'8층 채권 가격실', short:'FI 1부', foes:['snake_cpn','centi_sink','bee_frn'], enc:[['bee_frn','bee_frn'],['snake_cpn','bee_frn'],['centi_sink','bee_frn'],['snake_cpn','centi_sink'],['snake_cpn','snake_cpn'],['bee_frn','snake_cpn','bee_frn'],['centi_sink','bee_frn','bee_frn'],['snake_cpn','centi_sink','bee_frn']], elite:['bloat_repo'], boss:['spider_blue','spider_red'], scale:1, match:1, k:.9, bg:'bg-t8'},
  {id:8, ch:6, name:'9층 채권 위험실', short:'FI 2부', foes:['egg_prep','leech_cred','stock_tr'], enc:[['leech_cred','leech_cred'],['egg_prep','leech_cred'],['stock_tr','leech_cred'],['egg_prep','stock_tr'],['egg_prep','egg_prep'],['leech_cred','egg_prep','leech_cred'],['stock_tr','leech_cred','leech_cred'],['egg_prep','stock_tr','leech_cred']], elite:['belt_abs'], boss:['deadline_blue','deadline_red'], scale:1, match:1, k:.93, bg:'bg-t9'},
  {id:9, ch:7, name:'10층 파생상품실', short:'DER', foes:['bat_lev','doll_syn','signpost_bin'], enc:[['bat_lev','bat_lev'],['doll_syn','bat_lev'],['signpost_bin','bat_lev'],['doll_syn','signpost_bin'],['doll_syn','doll_syn'],['bat_lev','doll_syn','bat_lev'],['signpost_bin','bat_lev','bat_lev'],['doll_syn','signpost_bin','bat_lev']], elite:['broker_mgn'], boss:['pivot_blue','pivot_red'], scale:1, match:1, k:.83, bg:'bg-t10'},
  {id:10, ch:8, name:'11층 대체투자실', short:'ALT', foes:['bones_mine','crab_lock','moth_coin'], enc:[['moth_coin','moth_coin'],['bones_mine','moth_coin'],['crab_lock','moth_coin'],['bones_mine','crab_lock'],['bones_mine','bones_mine'],['moth_coin','bones_mine','moth_coin'],['crab_lock','moth_coin','moth_coin'],['bones_mine','crab_lock','moth_coin']], elite:['inspector_fv'], boss:['sub_blue','parent_red'], scale:1, match:1, k:1.01, bg:'bg-t11'},
  {id:11, ch:9, name:'12층 포트폴리오 운용실', short:'PC', foes:['crow_loss','rat_herd','mite_fee'], enc:[['rat_herd','rat_herd'],['crow_loss','rat_herd'],['mite_fee','rat_herd'],['crow_loss','mite_fee'],['mite_fee','mite_fee'],['rat_herd','crow_loss','rat_herd'],['mite_fee','rat_herd','mite_fee'],['crow_loss','mite_fee','rat_herd']], elite:['mask_bias'], boss:['smog_blue','stake_red'], scale:1, match:1, k:.84, bg:'bg-t12'}
];
/* 우두머리 한 쌍 = 그 층에서 가장 헷갈리는 두 개념. 공격 카드에 문제 대신 짧은 글(QS[id].full)이 적히고 맞는 쪽을 고름. 규칙은 engine.js의 judge.
   I 왼쪽, G 오른쪽, B 둘 다: [단추, 뜻, 보통 문제로 다시 풀 때의 보기]. ask 둘 다 서 있을 때, one 한쪽만 남았을 때 묻는 말. yes, no 그때의 단추. q 다시 풀 때의 질문. how 답 셋의 뜻이 "왼쪽, 둘 다, 오른쪽"이 아닌 층의 안내이고, 있으면 단추에 뜻도 적음 */
const YES = ['Yes','해당'], NO = ['No','해당 없음'], BOTH = ['Both','둘 다','Both'];
const PAIRS = {
  0:{name:'IFRS vs. US GAAP', I:['IFRS','IFRS만 허용','IFRS only'], G:['US GAAP','US GAAP만 허용','US GAAP only'], B:['Both','둘 다 허용','Both IFRS and US GAAP'], ask:'이 처리를 허용하는 쪽을 고르세요.', one:{I:'IFRS가 이 처리를 허용하나요?', G:'US GAAP가 이 처리를 허용하나요?'}, yes:['Permitted','허용'], no:['Prohibited','금지'], q:'Which reporting standards permit the following treatment?'},
  1:{name:'Conservative vs. aggressive', I:['Conservative','보수적','Conservative choices'], G:['Aggressive','공격적','Aggressive choices'], B:BOTH, ask:'어느 쪽 회계 선택인지 고르세요.', one:{I:'Conservative 쪽인가요?', G:'Aggressive 쪽인가요?'}, yes:YES, no:NO, q:'Which type of accounting choice does the following describe?'},
  2:{name:'Type I vs. Type II error', I:['Type I','1종 오류','Type I error'], G:['Type II','2종 오류','Type II error'], B:BOTH, ask:'어느 오류 이야기인지 고르세요.', one:{I:'Type I error에 맞는 말인가요?', G:'Type II error에 맞는 말인가요?'}, yes:YES, no:NO, q:'Which type of error does the following describe?'},
  3:{name:'Monetary vs. fiscal policy', I:['Monetary','통화정책','Monetary policy'], G:['Fiscal','재정정책','Fiscal policy'], B:BOTH, ask:'어느 정책 이야기인지 고르세요.', one:{I:'Monetary policy에 맞는 말인가요?', G:'Fiscal policy에 맞는 말인가요?'}, yes:YES, no:NO, q:'Which type of policy does the following describe?'},
  4:{name:'Debtholders vs. shareholders', I:['Debtholders','채권자','Debtholders'], G:['Shareholders','주주','Shareholders'], B:BOTH, ask:'누구 이야기인지 고르세요.', one:{I:'Debtholders에게 맞는 말인가요?', G:'Shareholders에게 맞는 말인가요?'}, yes:YES, no:NO, q:'Which capital providers does the following describe?'},
  5:{name:'Violation or not', how:'No\u00a0violation: 그대로\u00a0해도\u00a0돼요.\nIf\u00a0disclosed: 공개나\u00a0동의가\u00a0필요해요.\nViolation: 공개해도\u00a0안\u00a0돼요.', I:['No violation','그대로 허용','No violation'], G:['Violation','공개해도 위반','Violation even if disclosed'], B:['If disclosed','공개나 동의 필요','Permitted only with disclosure or consent'], ask:'이 행동을 해도 되는지 고르세요.', one:{I:'공개나 동의를 갖추면 해도 되나요?', G:'공개나 동의가 없으면 violation인가요?'}, yes:YES, no:NO, q:'Under the CFA Institute Standards of Professional Conduct, how should the following conduct be judged?'},
  6:{name:'Preferred vs. common shares', I:['Preferred','우선주','Preferred shares'], G:['Common','보통주','Common shares'], B:BOTH, ask:'어느 주식 이야기인지 고르세요.', one:{I:'Preferred shares에 맞는 말인가요?', G:'Common shares에 맞는 말인가요?'}, yes:YES, no:NO, q:'Which class of shares does the following describe?'},
  7:{name:'Callable vs. putable bonds', I:['Callable','발행자가 일찍 갚을 수 있는 채권','Callable bonds'], G:['Putable','투자자가 되팔 수 있는 채권','Putable bonds'], B:BOTH, ask:'어느 bond 이야기인지 고르세요.', one:{I:'Callable bond에 맞는 말인가요?', G:'Putable bond에 맞는 말인가요?'}, yes:YES, no:NO, q:'Compared with an otherwise identical option-free bond, which type of bond does the following describe?'},
  8:{name:'Price vs. reinvestment risk', I:['Price risk','가격 위험','Price risk'], G:['Reinvestment','재투자 위험','Reinvestment risk'], B:BOTH, ask:'어느 risk 이야기인지 고르세요.', one:{I:'Price risk에 맞는 말인가요?', G:'Reinvestment risk에 맞는 말인가요?'}, yes:YES, no:NO, q:'Which component of interest rate risk does the following describe?'},
  9:{name:'Call vs. put options', I:['Call','살 권리','Call options'], G:['Put','팔 권리','Put options'], B:BOTH, ask:'어느 option 이야기인지 고르세요.', one:{I:'Call option에 맞는 말인가요?', G:'Put option에 맞는 말인가요?'}, yes:YES, no:NO, q:'Which type of option does the following describe?'},
  10:{name:'Limited vs. general partners', I:['LP','돈을 맡긴 쪽','Limited partners'], G:['GP','돈을 굴리는 쪽','General partner'], B:BOTH, ask:'누구 이야기인지 고르세요.', one:{I:'Limited partners에게 맞는 말인가요?', G:'General partner에게 맞는 말인가요?'}, yes:YES, no:NO, q:'Which party in a private fund does the following describe?'},
  11:{name:'Systematic vs. nonsystematic', I:['Systematic','시장 전체의 위험','Systematic risk'], G:['Nonsystematic','한 회사만의 위험','Nonsystematic risk'], B:BOTH, ask:'어느 risk 이야기인지 고르세요.', one:{I:'Systematic risk에 맞는 말인가요?', G:'Nonsystematic risk에 맞는 말인가요?'}, yes:YES, no:NO, q:'Which type of risk does the following describe?'}
};
const chOf = st => STAGES[st].ch;
// 과목에 나오는 적 모두(부하 포함). 되살아난 오답(wraith)도 넣음
const foesOf = ch => [...new Set([...STAGES.filter(s => s.ch === ch).flatMap(s => [...s.foes, ...s.enc.flat(), ...s.elite, ...[].concat(s.boss)]).flatMap(f => [f, ...FOES[f].moves.flatMap(m => m.call || [])]), 'wraith'])];
/* 함께 나올 때 한 마리의 체력·공격 배율. [혼자, 둘, 셋] */
const MANY = {hp:[1,.5,.36], atk:[1,.6,.44]};
/* match가 있는 층: 세 사람의 레벨·등급·장비에 맞춘 세기. 평균 레벨 몫 [레벨, 세기](사이 값은 이어서 계산)에 등급 몫과 장비 몫을 더함.
   층 기본값보다 낮아지지 않고, 판을 시작할 때 정해짐. 등급·장비 몫은 실제로 강해지는 폭보다 작게 두어 키울수록 쉬워짐 */
const LEVEL_SCALE = [[1,1.27],[3,1.6],[5,2],[7,2.6],[8,2.74],[10,2.85]], GRADE_SCALE = [0,.05,.35,.5,.9], GEAR_SCALE = [.1,.2,.45,.6,.8];
function levelScale(st, team){
  const s = STAGES[st], k = s.k || 1; if (!s.match) return s.scale; const avg = f => team.reduce((a, k) => a + f(k), 0) / team.length, lv = avg(k => k.lv), L = LEVEL_SCALE, i = Math.max(1, L.findIndex(x => x[0] >= lv)), [a, x] = L[i - 1], [b, y] = L[i];
  return Math.round(Math.max(s.scale, x + (y - x) * (Math.min(b, lv) - a) / (b - a) + avg(k => GRADE_SCALE[k.g] + k.gear)) * k * 100) / 100;
}
/* 난이도. match가 있는 층은 적이 이미 동료 레벨에 맞춰져 있어 더해지는 몫이 작음. 화면은 diffOf로 읽기 */
const DIFF = [
  {name:'평일', text:'처음 올라가는 새벽', hp:1, atk:1, ink:1, luck:0},
  {name:'실적 시즌', text:'적 체력 70%, 공격 45% 증가. 잉크 1.5배, 높은 등급 확률 증가', hp:1.7, atk:1.45, ink:1.5, luck:1, match:{text:'적 체력 8%, 공격 4% 증가. 잉크 1.5배, 높은 등급 확률 증가', hp:1.08, atk:1.04}},
  {name:'폭락장', text:'적 체력 115%, 공격 75% 증가. 잉크 2배, 높은 등급 확률 크게 증가', hp:2.15, atk:1.75, ink:2, luck:2, match:{text:'적 체력 15%, 공격 8% 증가. 잉크 2배, 높은 등급 확률 크게 증가', hp:1.15, atk:1.08}}
];
const diffOf = (st, i) => STAGES[st].match ? {...DIFF[i], ...DIFF[i].match} : DIFF[i];
const NODE = {battle:'전투', elite:'정예', boss:'우두머리', shop:'새벽 매점', rest:'난로', event:'사건', chest:'서류함', ghost:'되살아난 오답'};
if (typeof module !== 'undefined') module.exports = {FOES, BOND, RISE, CALLS, RIPOSTE, RULED, hitWord, moveWords, foeWords, CHAPTERS, chOf, STAGES, PAIRS, foesOf, MANY, LEVEL_SCALE, GRADE_SCALE, GEAR_SCALE, levelScale, DIFF, diffOf, NODE};
