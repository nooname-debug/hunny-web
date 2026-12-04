// ============================================================
//  Hunny — scroll-driven site
//  Hero: Three.js gingerbread · Scenes: scroll-scrubbed frame sequences
//  Menu: horizontal pinned scroll · Order: live total with tier discounts
// ============================================================

// ---- Thông tin liên hệ: điền link thật vào đây (để trống = ẩn nút) ----
const CONTACT = {
  instagram: 'hunny.bakee', // tên tài khoản Instagram (không có @)
  messenger: '', // ví dụ 'https://m.me/hunnybake'
  zalo: '',      // ví dụ 'https://zalo.me/0900000000'
  phone: '',     // ví dụ '0900000000'
};

const PRODUCTS = [
  { id: 'gingy-moc',   name: 'Gingy · Mộc',  tag: 'mộc mà không nhạt',     price: 11000, note: 'ít ngọt' },
  { id: 'gingy-ve',    name: 'Gingy · Vẽ',   tag: 'bạn của Shrek',         price: 11000 },
  { id: 'hinh-nhan',   name: 'Hình nhân',    tag: 'dang tay đòi ôm',       price: 11000 },
  { id: 'cay-thong',   name: 'Cây thông',    tag: 'giòn tới tận ngọn',     price: 11000 },
  { id: 'gang-tay',    name: 'Găng tay',     tag: 'vừa tay, vừa miệng',    price: 11000 },
  { id: 'bong-tuyet',  name: 'Bông tuyết',   tag: 'tuyết này không lạnh',  price: 12000 },
  { id: 'ngoi-sao',    name: 'Ngôi sao',     tag: 'ăn là cười theo',       price: 12000 },
  { id: 'chuong',      name: 'Chuông',       tag: 'gõ nhẹ giòn rụm',       price: 12000 },
  { id: 'keo-gay',     name: 'Kẹo gậy',      tag: 'gậy phép của Noel',     price: 11000 },
  { id: 'nguoi-tuyet', name: 'Người tuyết',  tag: 'tròn trịa, khó nỡ ăn',  price: 12000 },
];
const TIERS = [ { min: 100, pct: 15 }, { min: 50, pct: 10 }, { min: 20, pct: 8 } ];

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const vnd = n => n.toLocaleString('vi-VN') + 'đ';
const isMobile = () => matchMedia('(max-width: 860px), (max-aspect-ratio: 4/5)').matches;

// ------------------------------------------------------------
//  Frame sequences (scroll scrub)
// ------------------------------------------------------------
class FrameSeq {
  constructor(name, count) {
    this.name = name; this.count = count;
    this.frames = new Array(count).fill(null);
    this.loaded = 0;
  }
  src(i) { return `assets/frames/${this.name}/${String(i + 1).padStart(3, '0')}.webp`; }
  // coarse-to-fine order: every 8th frame first, then 4th, 2nd, rest
  order() {
    const seen = new Set(), out = [];
    for (const step of [8, 4, 2, 1])
      for (let i = 0; i < this.count; i += step) if (!seen.has(i)) { seen.add(i); out.push(i); }
    return out;
  }
  loadOne(i) {
    return new Promise(res => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { this.frames[i] = img; this.loaded++; res(); };
      img.onerror = res;
      img.src = this.src(i);
    });
  }
  async load(parallel = 6, onProgress) {
    const queue = this.order();
    const worker = async () => { while (queue.length) { await this.loadOne(queue.shift()); onProgress?.(); } };
    await Promise.all(Array.from({ length: parallel }, worker));
  }
  nearest(i) {
    for (let d = 0; d < this.count; d++) {
      if (this.frames[i - d]) return this.frames[i - d];
      if (this.frames[i + d]) return this.frames[i + d];
    }
    return null;
  }
}

function drawCover(ctx, img, w, h) {
  const r = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const iw = img.naturalWidth * r, ih = img.naturalHeight * r;
  ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
}

// ------------------------------------------------------------
//  Sections
// ------------------------------------------------------------
const scenes = $$('.scene').map(el => {
  const seq = new FrameSeq(el.dataset.seq, +el.dataset.count);
  return {
    el, seq,
    fg: $('.scene-fg', el), bg: $('.scene-bg', el), frame: $('.scene-frame', el),
    steps: $$('.step', el).map(s => ({ el: s, a: +s.dataset.in, b: +s.dataset.out })),
    p: 0, shown: -1, lastImg: null,
  };
});

function sizeCanvases() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  for (const s of scenes) {
    const r = s.frame.getBoundingClientRect();
    s.fg.width = Math.round(r.width * dpr); s.fg.height = Math.round(r.height * dpr);
    s.bg.width = 48; s.bg.height = 48;
    s.shown = -1; s.lastImg = null;
  }
}

function progressOf(el) {
  const r = el.getBoundingClientRect();
  const dist = el.offsetHeight - innerHeight;
  return dist > 0 ? clamp(-r.top / dist) : 0;
}

function renderScene(s) {
  const r = s.el.getBoundingClientRect();
  if (r.bottom < -50 || r.top > innerHeight + 50) return;
  const target = progressOf(s.el);
  s.p += (target - s.p) * 0.35;
  if (Math.abs(target - s.p) < 0.0005) s.p = target;
  const p = s.p;

  const idx = Math.round(p * (s.seq.count - 1));
  const img = s.seq.nearest(idx);
  if (img && img !== s.lastImg) {
    const c = s.fg.getContext('2d');
    drawCover(c, img, s.fg.width, s.fg.height);
    drawCover(s.bg.getContext('2d'), img, s.bg.width, s.bg.height);
    s.lastImg = img;
  }
  // frame zooms in as the scene enters, eases out as it leaves
  const enter = smooth(0, 0.14, p), leave = smooth(0.9, 1, p);
  s.frame.style.setProperty('--s', (0.96 + 0.04 * enter - 0.03 * leave).toFixed(4));
  s.frame.style.setProperty('--ci', `${((1 - enter) * 9 + leave * 4).toFixed(2)}%`);

  for (const st of s.steps) {
    const f = 0.06;
    const o = smooth(st.a, st.a + f, p) * (1 - smooth(st.b - f, st.b, p));
    const dir = p < st.a + f ? 1 : -1;
    st.el.style.opacity = o.toFixed(3);
    const base = isMobile() ? '' : 'translateY(-50%) ';
    st.el.style.transform = `${base}translateY(${((1 - o) * 26 * dir).toFixed(1)}px)`;
    st.el.style.filter = o > 0.99 ? 'none' : `blur(${((1 - o) * 10).toFixed(1)}px)`;
  }
}

// ---- hero: layered product images, depth parallax ----
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hero = $('#hero');
const heroTitle = $('.hero-title'), heroCopy = $('.hero-copy'), heroQuote = $('.hero-quote'),
      heroFade = $('.hero-fade'), hint = $('.scroll-hint'), heroCookie = $('.hero-cookie');
const l1 = $('.hero-title .l1');
const floaters = $$('.fl').map(el => ({ el, depth: +el.dataset.depth, rot: +el.dataset.rot }));
// split the title into characters for the intro
$$('.hero-title .l1, .hero-title .l2 em').forEach(el => {
  let i = el.closest('.l2') ? 6 : 0;
  el.innerHTML = [...el.textContent].map(c => c === ' ' ? ' ' : `<span class="ch" style="--i:${i++}">${c}</span>`).join('');
});
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5;
});
let hp = 0;
function renderHero() {
  if (hero.getBoundingClientRect().bottom < 0) return;
  hp += (progressOf(hero) - hp) * 0.18;
  const p = hp;
  mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;

  const out = smooth(0.04, 0.42, p);
  heroTitle.style.transform = `translate3d(${(mouse.x * -10).toFixed(1)}px, ${(-out * 8 + mouse.y * -0.6).toFixed(2)}vh, 0)`;
  heroTitle.style.opacity = (1 - out * 0.95).toFixed(3);
  l1.style.setProperty('--ls', `${(-0.045 + out * 0.06).toFixed(4)}em`);

  // the cookie rises gently, turns a few degrees and comes closer
  const near = smooth(0, 0.75, p);
  const sc = 1 + near * 0.22 + smooth(0.75, 1, p) * 0.35;
  const side = innerWidth > 700 ? smooth(0.28, 0.6, p) * (1 - smooth(0.8, 1, p)) * -13 : 0;
  heroCookie.style.transform = `translate(-50%, -48%) translate3d(calc(${side.toFixed(2)}vw + ${(mouse.x * 14).toFixed(1)}px), ${(-near * 4 + mouse.y * 1).toFixed(2)}vh, 0) rotate(${(-near * 9).toFixed(2)}deg) scale(${sc.toFixed(4)})`;
  heroCookie.style.opacity = (1 - smooth(0.82, 1, p)).toFixed(3);

  for (const f of floaters) {
    const y = -p * f.depth * 70, x = mouse.x * f.depth * 26, my = mouse.y * f.depth * 18;
    f.el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, calc(${y.toFixed(2)}vh + ${my.toFixed(1)}px), 0) rotate(${(f.rot + p * f.depth * 50).toFixed(2)}deg)`;
  }

  heroCopy.style.opacity = (1 - smooth(0.02, 0.2, p)).toFixed(3);
  heroCopy.style.transform = `translateY(${(smooth(0.02, 0.2, p) * -24).toFixed(1)}px)`;
  hint.style.opacity = (0.7 * (1 - smooth(0, 0.06, p))).toFixed(3);
  const q = smooth(0.4, 0.56, p) * (1 - smooth(0.74, 0.86, p));
  heroQuote.style.opacity = q.toFixed(3);
  heroQuote.style.filter = q > 0.99 ? 'none' : `blur(${((1 - q) * 8).toFixed(1)}px)`;
  heroFade.style.opacity = smooth(0.84, 1, p).toFixed(3);
}

// ---- hero snow: few, tiny, slow ----
const snow = $('#snow'), sctx = snow.getContext('2d');
const flakes = Array.from({ length: 90 }, () => ({
  x: Math.random(), y: Math.random(), r: 0.5 + Math.random() * 1.6,
  v: 0.00004 + Math.random() * 0.00011, w: Math.random() * 6, a: 0.2 + Math.random() * 0.45,
}));
function sizeSnow() {
  const d = Math.min(devicePixelRatio || 1, 2);
  snow.width = snow.clientWidth * d; snow.height = snow.clientHeight * d;
}
let lastT = performance.now();
function renderSnow(t) {
  const dt = Math.min(50, t - lastT); lastT = t;
  if (hero.getBoundingClientRect().bottom < 0) return;
  const W = snow.width, H = snow.height, d = W / (snow.clientWidth || 1);
  sctx.clearRect(0, 0, W, H);
  sctx.fillStyle = '#FBEBD8';
  for (const f of flakes) {
    if (!reduceMotion) { f.y += f.v * dt; f.x += Math.sin(t * 0.0004 + f.w) * 0.00002 * dt; }
    if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
    sctx.globalAlpha = f.a;
    const y = ((f.y - hp * 0.3) % 1 + 1) % 1;
    sctx.beginPath(); sctx.arc(f.x * W, y * H, f.r * d, 0, 6.283); sctx.fill();
  }
  sctx.globalAlpha = 1;
}

// ---- horizontal menu ----
const hsec = $('#menu'), track = $('#track'), hbar = $('.hprogress i');
let cards = [];
function layoutMenu() {
  const dist = Math.max(0, track.scrollWidth - innerWidth);
  hsec.style.height = `${dist + innerHeight * 1.4}px`;
}
function renderMenu() {
  const r = hsec.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const p = progressOf(hsec);
  const e = smooth(0.1, 0.9, p);
  const dist = Math.max(0, track.scrollWidth - innerWidth);
  track.style.transform = `translate3d(${(-e * dist).toFixed(1)}px,0,0)`;
  hbar.style.transform = `scaleX(${e.toFixed(4)})`;
  const cx = innerWidth / 2;
  for (const c of cards) {
    const b = c.getBoundingClientRect();
    const d = (b.left + b.width / 2 - cx) / innerWidth; // -1..1
    c.style.setProperty('--y', `${(d * d * 28).toFixed(1)}px`);
    c.style.setProperty('--r', `${(d * 2).toFixed(2)}deg`);
  }
}

// ---- lookbook parallax ----
const look = $('#lookbook'), cols = $$('.col');
function renderLook() {
  const r = look.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const p = (innerHeight - r.top) / (innerHeight + r.height); // 0..1 while visible
  for (const c of cols) c.style.transform = `translate3d(0, ${((p - 0.5) * +c.dataset.speed * 100).toFixed(2)}vh, 0)`;
}

// ------------------------------------------------------------
//  Menu cards + cart
// ------------------------------------------------------------
const cart = Object.fromEntries(PRODUCTS.map(p => [p.id, 0]));
track.innerHTML = PRODUCTS.map((p, i) => `
  <article class="card" data-id="${p.id}">
    <span class="num">${String(i + 1).padStart(2, '0')}${p.note ? ' · ' + p.note : ''}</span>
    <div class="img"><img src="assets/cookies/${p.id}.webp" alt="Bánh ${p.name}" loading="lazy" width="640" height="640"></div>
    <h3>${p.name.toUpperCase()}</h3>
    <p class="tag">${p.tag}</p>
    <p class="price">${p.price / 1000}k</p>
    <div class="stepper">
      <button type="button" data-d="-1" aria-label="Bớt ${p.name}">−</button>
      <output aria-live="polite">0</output>
      <button type="button" data-d="1" aria-label="Thêm ${p.name}">+</button>
    </div>
  </article>`).join('');
cards = $$('.card', track);

track.addEventListener('click', e => {
  const btn = e.target.closest('button[data-d]');
  if (!btn) return;
  const id = btn.closest('.card').dataset.id;
  cart[id] = Math.max(0, cart[id] + +btn.dataset.d);
  updateCart();
});

function totals() {
  const qty = Object.values(cart).reduce((a, b) => a + b, 0);
  const sub = PRODUCTS.reduce((s, p) => s + cart[p.id] * p.price, 0);
  const tier = TIERS.find(t => qty >= t.min);
  const disc = tier ? Math.round(sub * tier.pct / 100) : 0;
  return { qty, sub, tier, disc, total: sub - disc };
}

function updateCart() {
  const t = totals();
  for (const c of cards) {
    const n = cart[c.dataset.id];
    $('output', c).textContent = n;
    c.classList.toggle('has', n > 0);
  }
  const items = PRODUCTS.filter(p => cart[p.id] > 0);
  $('#cart-list').innerHTML = items.length
    ? items.map(p => `<li><img src="assets/cookies/${p.id}.webp" alt=""><span>${p.name}<small>${cart[p.id]} × ${vnd(p.price)}</small></span><b>${vnd(cart[p.id] * p.price)}</b></li>`).join('')
    : '<li class="empty">Chưa có bánh nào.</li>';
  $('#t-qty').textContent = `${t.qty} chiếc`;
  $('#t-sub').textContent = vnd(t.sub);
  $('#t-disc').textContent = t.tier ? `−${vnd(t.disc)} (${t.tier.pct}%)` : '—';
  $('#t-total').textContent = vnd(t.total);
  $('#copy-order').disabled = t.qty === 0;
  $$('.tier').forEach(el => el.classList.toggle('on', t.tier && +el.dataset.min === t.tier.min));
  $('.meter i').style.width = `${Math.min(100, t.qty)}%`;
  const next = [...TIERS].reverse().find(x => t.qty < x.min);
  $('#hint').textContent = t.qty === 0
    ? 'Chọn bánh ở menu phía trên để bắt đầu.'
    : next ? `Thêm ${next.min - t.qty} chiếc nữa để được giảm ${next.pct}%.` : 'Bạn đã đạt mức giảm cao nhất 15% 🎉';
  $('#pill-qty').textContent = t.qty;
  $('#pill-total').textContent = vnd(t.total);
  $('#cart-pill').classList.toggle('show', t.qty > 0 && !nearOrder && pastMenu);
}

function orderText() {
  const t = totals();
  const lines = PRODUCTS.filter(p => cart[p.id]).map(p => `• ${p.name} × ${cart[p.id]} = ${vnd(cart[p.id] * p.price)}`);
  return [
    'Đơn bánh Hunny 🎄', ...lines, '',
    `Số lượng: ${t.qty} chiếc`, `Tạm tính: ${vnd(t.sub)}`,
    t.tier ? `Giảm ${t.tier.pct}%: −${vnd(t.disc)}` : null,
    `Thành tiền: ${vnd(t.total)}`,
  ].filter(l => l !== null).join('\n');
}

const toast = msg => { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2400); };
const igDM = CONTACT.instagram && `https://ig.me/m/${CONTACT.instagram}`;
if (igDM) $('#copy-order').textContent = 'Sao chép đơn & nhắn Instagram';
$('#copy-order').addEventListener('click', async () => {
  // open the DM window first (still inside the click gesture), then copy the order
  const win = igDM ? window.open(igDM, '_blank') : null;
  if (win) win.opener = null;
  try {
    await navigator.clipboard.writeText(orderText());
    toast(igDM ? 'Đã sao chép đơn — dán vào tin nhắn Instagram gửi @' + CONTACT.instagram : 'Đã sao chép đơn — dán vào tin nhắn gửi Hunny nhé!');
  } catch { prompt('Sao chép đơn hàng rồi dán vào tin nhắn:', orderText()); }
  if (igDM && !win) location.href = igDM;
});

const links = [
  CONTACT.instagram && `<a href="https://www.instagram.com/${CONTACT.instagram}/" target="_blank" rel="noopener">Instagram @${CONTACT.instagram}</a>`,
  CONTACT.messenger && `<a href="${CONTACT.messenger}" target="_blank" rel="noopener">Messenger</a>`,
  CONTACT.zalo && `<a href="${CONTACT.zalo}" target="_blank" rel="noopener">Zalo</a>`,
  CONTACT.phone && `<a href="tel:${CONTACT.phone}">Gọi ${CONTACT.phone}</a>`,
].filter(Boolean);
$('#contacts').innerHTML = links.join('');
if (igDM) $('#contact-note').textContent = 'Bấm nút trên: đơn được sao chép và Instagram @' + CONTACT.instagram + ' mở ra — dán đơn vào tin nhắn rồi gửi. Hunny sẽ xác nhận lịch giao & phí ship.';
else if (links.length) $('#contact-note').textContent = 'Bấm "Sao chép đơn hàng", rồi dán vào tin nhắn gửi Hunny. Hunny sẽ xác nhận lịch giao & phí ship.';

// hide pill while the order section is on screen
let nearOrder = false, pastMenu = false;
new IntersectionObserver(([e]) => { nearOrder = e.isIntersecting; updateCart(); }, { threshold: 0.15 }).observe($('#order'));

// ------------------------------------------------------------
//  Word reveal
// ------------------------------------------------------------
$$('.reveal').forEach(el => {
  let i = 0;
  const wrap = node => {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.append(w); return; }
          const o = document.createElement('span'); o.className = 'w';
          const s = document.createElement('span'); s.textContent = w; s.style.setProperty('--i', i++);
          o.append(s); frag.append(o);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') wrap(n);
    }
  };
  wrap(el);
});
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.3 });
$$('.reveal').forEach(el => io.observe(el));

// ------------------------------------------------------------
//  Loop, resize, loading
// ------------------------------------------------------------
let lenis = null;
function frame(t) {
  lenis?.raf(t);
  renderHero();
  renderSnow(t);
  scenes.forEach(renderScene);
  renderMenu();
  renderLook();
  const pm = hsec.getBoundingClientRect().top < innerHeight * 0.4;
  if (pm !== pastMenu) { pastMenu = pm; updateCart(); }
  requestAnimationFrame(frame);
}

function onResize() { sizeCanvases(); layoutMenu(); sizeSnow(); }
addEventListener('resize', onResize);

// in-page links glide with the smooth scroller
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || !lenis) return;
  const el = document.querySelector(a.getAttribute('href'));
  if (!el) return;
  e.preventDefault();
  lenis.scrollTo(el, { duration: 1.8 });
});

(async function boot() {
  onResize();
  updateCart();
  requestAnimationFrame(frame);

  // inertial smooth scrolling (the page still works without it)
  if (!reduceMotion) {
    import('https://cdn.jsdelivr.net/npm/lenis@1.1.18/dist/lenis.mjs')
      .then(({ default: Lenis }) => { lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true, autoRaf: false }); })
      .catch(err => console.warn('smooth scroll off:', err));
  }

  const bar = $('#loader .bar i');
  const first = scenes[0].seq;
  const heroImg = $('.hero-cookie img');
  const heroReady = heroImg.decode ? heroImg.decode().catch(() => {}) : Promise.resolve();
  const tick = () => { bar.style.width = `${Math.min(100, (first.loaded / 24) * 100)}%`; };
  const firstBatch = first.load(6, tick);
  await Promise.race([
    Promise.all([heroReady, new Promise(r => { const t = setInterval(() => { if (first.loaded >= 24) { clearInterval(t); r(); } }, 50); })]),
    new Promise(r => setTimeout(r, 5000)),
  ]);
  document.body.classList.add('ready');
  layoutMenu();
  await firstBatch;
  for (const s of scenes.slice(1)) await s.seq.load(4);
})();
