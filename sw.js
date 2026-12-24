// 카드 게임 전용 오프라인 저장. 파일을 고치면 sw.py로 VERSION과 저장 목록을 다시 씀(hub.js의 BUILD도 같은 번호로 맞춤)
// 같은 주소(github.io)를 쓰는 다른 게임의 저장소가 옆에 있으므로 이름이 cfacard-로 시작하는 것만 열고 지움
const VERSION = "cfacard-1";
const FILES = ["./", "sizes.js", "data.js", "heroes.js", "foes.js", "story.js", "questions.js", "meta.js", "engine.js", "fx.js", "scene.js", "office.js", "ui.js", "hub.js", "style.css", "icons.svg", "songmyung.woff", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-512-maskable.png", "apple-touch-icon.png", "img/abacus-act.webp", "img/abacus-idle.webp", "img/audit-act.webp", "img/audit-idle.webp", "img/bg-rest.webp", "img/bg-shop.webp", "img/bg-t1.webp", "img/bloat-act.webp", "img/bloat-idle.webp", "img/changer-act.webp", "img/changer-idle.webp", "img/collect-act.webp", "img/collect-idle.webp", "img/cook-act.webp", "img/cook-idle.webp", "img/courier-act.webp", "img/courier-idle.webp", "img/credit-act.webp", "img/credit-idle.webp", "img/debit-act.webp", "img/debit-idle.webp", "img/foreman-act.webp", "img/foreman-idle.webp", "img/guard-act.webp", "img/guard-idle.webp", "img/husk-act.webp", "img/husk-idle.webp", "img/jelly-act.webp", "img/jelly-idle.webp", "img/lizard-act.webp", "img/lizard-idle.webp", "img/mask-act.webp", "img/mask-idle.webp", "img/npc-lift.webp", "img/npc-me.webp", "img/npc-shop.webp", "img/o-bed.webp", "img/o-board.webp", "img/o-cabinet.webp", "img/o-lamp.webp", "img/o-machine.webp", "img/o-plant.webp", "img/o-shelf.webp", "img/office.webp", "img/pen-act.webp", "img/pen-idle.webp", "img/rookie-act.webp", "img/rookie-idle.webp", "img/scale-act.webp", "img/scale-idle.webp", "img/shield-act.webp", "img/shield-idle.webp", "img/stock-act.webp", "img/stock-idle.webp", "img/stoker-act.webp", "img/stoker-idle.webp", "img/sweeper-act.webp", "img/sweeper-idle.webp", "img/tailor-act.webp", "img/tailor-idle.webp", "img/tome-act.webp", "img/tome-idle.webp", "img/winder-act.webp", "img/winder-idle.webp", "img/wraith-act.webp", "img/wraith-idle.webp"];
// 잠깐 실패한 파일은 다시 받음. 그림은 끝내 못 받아도 설치를 막지 않고, 처음 쓸 때 저장
const nap = ms => new Promise(r => setTimeout(r, ms));
async function keep(c, f){
  for (let i = 0; i < 3; i++){ try { const r = await fetch(new Request(f, {cache:"no-cache"})); if (r.ok) return c.put(f, r); } catch (e) {} await nap(400 * (i + 1)); }
  if (!f.endsWith(".webp")) throw Error(f);
}
async function fill(){
  const c = await caches.open(VERSION), list = FILES.slice();
  await Promise.all(Array.from({length:8}, async () => { while (list.length) await keep(c, list.shift()); }));
}
self.addEventListener("install", e => e.waitUntil(fill().then(() => self.skipWaiting())));
// 옛 저장본을 지우고 열려 있는 화면을 넘겨받음. 새 판으로 다시 여는 일은 화면(hub.js)이 스스로 함
async function take(){
  const old = (await caches.keys()).filter(x => x.startsWith("cfacard-") && x !== VERSION);
  await Promise.all(old.map(x => caches.delete(x))); await self.clients.claim();
}
self.addEventListener("activate", e => e.waitUntil(take()));
// 새 파일을 먼저 받고, 연결이 끊기거나 서버 오류면 저장본을 씀
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const saved = () => caches.open(VERSION).then(c => c.match(e.request, {ignoreSearch:true}));
  e.respondWith(fetch(e.request, {cache:"no-cache"}).then(async r => {
    if (r.ok){ const c = r.clone(); e.waitUntil(caches.open(VERSION).then(x => x.put(e.request, c))); return r; }
    return r.status >= 500 ? await saved() || r : r;
  }, async () => await saved() || Response.error()));
});
