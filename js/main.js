// ===================================================================
//  الأجزاء المشتركة: الهيدر، الفوتر، السلة، الطلب عبر واتساب، الحركات
// ===================================================================
import { CONFIG, TEXTS, IMAGES, PREVIEW, money, esc } from './data.js';
import { applyEdits } from './editable.js';

const CART_KEY = 'beehouse-cart-v1';
const $ = (s, el = document) => el.querySelector(s);

// ---------------------------------------------------------------
//  الهيدر والفوتر
// ---------------------------------------------------------------
const NAV = [
  ['index.html', 'الرئيسية'],
  ['story.html', 'قصتنا'],
  ['shop.html', 'المتجر'],
  ['mix.html', 'اصنع خلطتك'],
];

function header() {
  const page = location.pathname.split('/').pop() || 'index.html';
  return `
  <header class="site-header">
    <nav class="container nav" aria-label="القائمة الرئيسية">
      <a class="brand" href="index.html" aria-label="بيي هاوس - الرئيسية">
        <img src="assets/logo.svg" alt="">
        <span class="brand-text"><span class="en">BEE HOUSE</span><span class="ar">بيي هاوس · منحل العائلة</span></span>
      </a>
      <ul class="nav-links" id="navLinks">
        ${NAV.map(([href, t]) => `<li><a href="${href}" class="${page === href ? 'active' : ''}">${t}</a></li>`).join('')}
      </ul>
      <div class="nav-actions">
        <button class="cart-btn" id="cartBtn" aria-label="السلة">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>
          <span class="cart-count" id="cartCount">0</span>
        </button>
        <button class="menu-btn" id="menuBtn" aria-label="القائمة">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
        </button>
      </div>
    </nav>
  </header>`;
}

function footer() {
  return `
  <footer class="site-footer">
    <div class="container footer-grid">
      <div>
        <div class="footer-brand"><span class="logo-chip"><img src="assets/logo.svg" alt=""></span><b>BEE HOUSE</b></div>
        <p>منحل عائلي ينتج العسل الطبيعي ومنتجات النحل بحب وصبر، من الخلية إلى بيتك مباشرة.</p>
      </div>
      <div>
        <h4>تصفّح</h4>
        <ul>${NAV.map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join('')}</ul>
      </div>
      <div>
        <h4>المتجر</h4>
        <ul>
          <li><a href="shop.html#pure">عسل صافي</a></li>
          <li><a href="shop.html#mix">خلطات المنحل</a></li>
          <li><a href="shop.html#bee">منتجات النحل</a></li>
        </ul>
      </div>
      <div>
        <h4>تواصل معنا</h4>
        <ul>
          <li><a href="https://wa.me/${encodeURIComponent(CONFIG.whatsapp)}" target="_blank" rel="noopener">واتساب</a></li>
          <li><a href="#">إنستغرام</a></li>
          <li>التوصيل لكل المناطق</li>
        </ul>
      </div>
    </div>
    <div class="container copy">© ${new Date().getFullYear()} Bee House — بيي هاوس. جميع الحقوق محفوظة.</div>
  </footer>`;
}

function cartShell() {
  return `
  <div class="overlay" id="overlay"></div>
  <aside class="drawer" id="drawer" aria-label="سلة المشتريات" aria-hidden="true">
    <div class="drawer-head"><h3>سلتك 🍯</h3><button class="icon-btn" data-close aria-label="إغلاق">×</button></div>
    <div class="drawer-body" id="cartBody"></div>
    <div class="drawer-foot" id="cartFoot"></div>
  </aside>
  <div class="modal" id="checkout" role="dialog" aria-modal="true" aria-labelledby="coTitle">
    <div class="modal-card">
      <div class="drawer-head"><h3 id="coTitle">إتمام الطلب</h3><button class="icon-btn" data-close-modal aria-label="إغلاق">×</button></div>
      <form id="coForm">
        <label class="gift-toggle"><input type="checkbox" id="coGift"><span>🎁 أرسلها هدية لشخص ثاني</span></label>
        <div class="field"><label for="coName" data-l="الاسم" data-g="اسمك (المُرسِل)">الاسم</label><input class="input" id="coName" required autocomplete="name"></div>
        <div class="field"><label for="coPhone" data-l="رقم الهاتف" data-g="رقم هاتفك">رقم الهاتف</label><input class="input" id="coPhone" required inputmode="tel" autocomplete="tel"></div>
        <div class="gift-box" id="giftWho" hidden>
          <h4>🎁 لمين الهدية؟</h4>
          <div class="field"><label for="gName">اسم المستلم</label><input class="input" id="gName"></div>
          <div class="field"><label for="gPhone">رقم هاتف المستلم</label><input class="input" id="gPhone" inputmode="tel"></div>
        </div>
        <div class="field"><label for="coCity" data-l="المدينة" data-g="مدينة المستلم">المدينة</label><input class="input" id="coCity" required></div>
        <div class="field"><label for="coAddr" data-l="العنوان بالتفصيل" data-g="عنوان المستلم بالتفصيل">العنوان بالتفصيل</label><input class="input" id="coAddr" required autocomplete="street-address"></div>
        <div class="gift-box" id="giftMore" hidden>
          <div class="field"><label for="gDate">يوم التوصيل</label><input class="input" id="gDate" type="date"></div>
          <div class="field"><label for="gMsg">رسالة على كرت الهدية (اختياري)</label><textarea class="input" id="gMsg" rows="3" maxlength="200" placeholder="مثلاً: كل عام وإنت بخير يا أمي ❤️"></textarea></div>
          <label class="gift-check"><input type="checkbox" id="gWrap" checked><span>تغليف هدية فاخر <b id="gWrapFee"></b></span></label>
          <label class="gift-check"><input type="checkbox" id="gAnon"><span>من شخص مجهول (ما منكتب اسمك)</span></label>
          <p class="note" style="margin:6px 0 0">ما بنحط الفاتورة ولا الأسعار مع الهدية، والمستلم ما بيدفع إشي.</p>
          <div class="pay-box"><b>💳 الدفع مسبقاً بالتحويل</b><span id="gPay"></span><small>بعد ما ترسل الطلب، حوّل المبلغ وابعتلنا صورة التحويل على واتساب، وبنجهّز الهدية.</small></div>
        </div>
        <div class="field"><label for="coNotes">ملاحظات (اختياري)</label><textarea class="input" id="coNotes" rows="2"></textarea></div>
        <ul class="summary-list" id="coSummary"></ul>
        <button class="btn btn-yellow btn-block" type="submit">إرسال الطلب عبر واتساب</button>
        <p class="note center" style="margin-top:10px">الدفع عند الاستلام · سنؤكد طلبك برسالة</p>
      </form>
    </div>
  </div>
  <div class="toast" id="toast" role="status"></div>`;
}

// ---------------------------------------------------------------
//  السلة
// ---------------------------------------------------------------
export const cart = {
  items: load(),
  save() { try { localStorage.setItem(CART_KEY, JSON.stringify(this.items)); } catch {} render(); },
  count() { return this.items.reduce((s, i) => s + i.qty, 0); },
  subtotal() { return this.items.reduce((s, i) => s + i.qty * i.price, 0); },
  delivery() { const s = this.subtotal(); return !s || s >= CONFIG.freeDeliveryOver ? 0 : CONFIG.deliveryFee; },
  async add(item, fromEl) {
    const thumb = item.img ? await shrink(item.img) : null;
    const key = item.key || item.id;
    const found = this.items.find(i => i.key === key);
    if (found) found.qty += 1;
    else this.items.push({ key, name: item.name, price: item.price, details: item.details || '', img: thumb, qty: 1 });
    this.save();
    if (fromEl && item.img) flyToCart(item.img, fromEl);
    bumpCount();
    toast(`✓ أضيف «${item.name}» إلى السلة`);
  },
  setQty(key, q) {
    const it = this.items.find(i => i.key === key);
    if (!it) return;
    it.qty = q;
    if (q <= 0) this.items = this.items.filter(i => i.key !== key);
    this.save();
  },
  clear() { this.items = []; this.save(); },
};

function load() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; }
}

// صورة مصغرة خفيفة للسلة
function shrink(src) {
  return new Promise(res => {
    const img = new Image();
    img.crossOrigin = 'anonymous';   // صور المنتجات ممكن تكون من موقع ثاني
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = 120; c.height = 136;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffd34d'; ctx.fillRect(0, 0, c.width, c.height);
      const r = Math.min(c.width / img.width, c.height / img.height);
      ctx.drawImage(img, (c.width - img.width * r) / 2, (c.height - img.height * r) / 2, img.width * r, img.height * r);
      try { res(c.toDataURL('image/jpeg', 0.8)); } catch { res(src.startsWith('data:') ? null : src); }
    };
    img.onerror = () => res(src.startsWith('data:') ? null : src);
    img.src = src;
  });
}

function render() {
  const count = cart.count();
  const cEl = $('#cartCount'); if (cEl) cEl.textContent = count;
  const body = $('#cartBody'), foot = $('#cartFoot');
  if (!body) return;
  if (!cart.items.length) {
    body.innerHTML = `<div class="empty"><img src="assets/logo.svg" alt=""><p>سلتك فارغة… النحل ما زال يعمل! 🐝</p><a class="btn btn-sm" href="shop.html">تسوق الآن</a></div>`;
    foot.innerHTML = '';
    return;
  }
  body.innerHTML = cart.items.map(i => `
    <div class="cart-item">
      ${i.img ? `<img src="${esc(i.img)}" alt="">` : `<div class="ph"></div>`}
      <div>
        <h4>${esc(i.name)}</h4>
        ${i.details ? `<div class="details">${esc(i.details)}</div>` : ''}
        <div class="ctrl">
          <div class="qty"><button data-q="${esc(i.key)}" data-d="1" aria-label="زيادة">+</button><span>${i.qty}</span><button data-q="${esc(i.key)}" data-d="-1" aria-label="إنقاص">−</button></div>
          <b>${money(i.price * i.qty)}</b>
        </div>
        <button class="link-btn" data-rm="${esc(i.key)}">إزالة</button>
      </div>
    </div>`).join('');
  const sub = cart.subtotal(), del = cart.delivery();
  const left = Math.max(0, CONFIG.freeDeliveryOver - sub);
  foot.innerHTML = `
    <div class="note">${left ? `أضف ${money(left)} للحصول على توصيل مجاني` : '🎉 مبروك! التوصيل مجاني'}</div>
    <div class="free-bar"><i style="width:${Math.min(100, sub / CONFIG.freeDeliveryOver * 100)}%"></i></div>
    <div class="row"><span>المجموع</span><span>${money(sub)}</span></div>
    <div class="row"><span>التوصيل</span><span>${del ? money(del) : 'مجاني'}</span></div>
    <div class="row total"><span>الإجمالي</span><span>${money(sub + del)}</span></div>
    <button class="btn btn-yellow btn-block" id="toCheckout">إتمام الطلب</button>
    <button class="btn btn-ghost btn-block" id="toGift" style="margin-top:8px">🎁 أرسلها هدية لشخص ثاني</button>`;
}


export function openCart() {
  $('#drawer').classList.add('open'); $('#drawer').setAttribute('aria-hidden', 'false');
  $('#overlay').classList.add('show');
}
function closeAll() {
  $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true');
  $('#overlay').classList.remove('show'); $('#checkout').classList.remove('show');
}

// ---------------------------------------------------------------
//  الهدية
// ---------------------------------------------------------------
const isGift = () => $('#coGift').checked;
const wrapFee = () => (isGift() && $('#gWrap').checked ? +CONFIG.giftWrapFee || 0 : 0);

function renderSummary() {
  const sub = cart.subtotal(), del = cart.delivery(), wrap = wrapFee();
  $('#coSummary').innerHTML = cart.items.map(i => `<li><span>${esc(i.name)} × ${i.qty}</span><span>${money(i.price * i.qty)}</span></li>`).join('')
    + (wrap ? `<li><span>تغليف هدية</span><span>${money(wrap)}</span></li>` : '')
    + `<li><span>التوصيل</span><span>${del ? money(del) : 'مجاني'}</span></li><li><span>الإجمالي</span><span>${money(sub + del + wrap)}</span></li>`;
}

function toggleGift() {
  const g = isGift();
  $('#giftWho').hidden = $('#giftMore').hidden = !g;
  $('#gName').required = $('#gPhone').required = $('#gDate').required = g;
  document.querySelectorAll('#coForm label[data-g]').forEach(l => { l.textContent = g ? l.dataset.g : l.dataset.l; });
  // أقرب يوم توصيل: بكرة
  const t = new Date(Date.now() + 864e5), d = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  $('#gDate').min = d; if (!$('#gDate').value) $('#gDate').value = d;
  $('#gPay').textContent = CONFIG.transferInfo || '';
  $('#coForm .note.center').textContent = g ? 'الدفع مسبقاً بالتحويل · سنؤكد طلبك برسالة' : 'الدفع عند الاستلام · سنؤكد طلبك برسالة';
  $('#gWrapFee').textContent = +CONFIG.giftWrapFee ? `(+${money(CONFIG.giftWrapFee)})` : '(مجاناً)';
  renderSummary();
}

function openCheckout() {
  renderSummary();
  $('#drawer').classList.remove('open');
  $('#checkout').classList.add('show');
  $('#overlay').classList.add('show');
  setTimeout(() => $('#coName').focus(), 200);
}

function submitOrder(e) {
  e.preventDefault();
  const v = id => $(id).value.trim();
  const sub = cart.subtotal(), del = cart.delivery(), wrap = wrapFee(), gift = isGift();
  const lines = [
    gift ? `🎁 طلب هدية جديد من متجر ${CONFIG.storeName} 🐝` : `طلب جديد من متجر ${CONFIG.storeName} 🐝`, '',
    ...cart.items.map(i => `• ${i.name} × ${i.qty} = ${money(i.price * i.qty)}${i.details ? `\n   (${i.details})` : ''}`),
    '', `المجموع: ${money(sub)}`, ...(wrap ? [`تغليف هدية: ${money(wrap)}`] : []), `التوصيل: ${del ? money(del) : 'مجاني'}`, `الإجمالي: ${money(sub + del + wrap)}`, '',
    ...(gift ? [
      '— المُرسِل —', `الاسم: ${v('#coName')}`, `الهاتف: ${v('#coPhone')}`, '',
      '— المستلم —', `الاسم: ${v('#gName')}`, `الهاتف: ${v('#gPhone')}`, `المدينة: ${v('#coCity')}`, `العنوان: ${v('#coAddr')}`,
      `يوم التوصيل: ${v('#gDate')}`, `تغليف هدية: ${$('#gWrap').checked ? 'نعم' : 'لا'}`,
      $('#gAnon').checked ? 'الهدية من شخص مجهول (لا تذكروا اسم المرسل)' : `الهدية من: ${v('#coName')}`,
      v('#gMsg') ? `رسالة الكرت: «${v('#gMsg')}»` : 'بدون رسالة كرت',
      'بدون فاتورة أو أسعار مع الهدية',
      '', `💳 الدفع: مسبقاً بالتحويل (${money(sub + del + wrap)})${CONFIG.transferInfo ? ` إلى: ${CONFIG.transferInfo}` : ''}`, 'رح أبعت صورة التحويل هون.',
    ] : [`الاسم: ${v('#coName')}`, `الهاتف: ${v('#coPhone')}`, `المدينة: ${v('#coCity')}`, `العنوان: ${v('#coAddr')}`]),
    v('#coNotes') ? `ملاحظات: ${v('#coNotes')}` : '',
  ];
  window.open(`https://wa.me/${encodeURIComponent(CONFIG.whatsapp)}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
  cart.clear();
  closeAll();
  e.target.reset();
  toggleGift();
  toast(gift ? 'شكراً لك! هديتك جاهزة على واتساب 🎁' : 'شكراً لك! تم تجهيز طلبك على واتساب 🍯');
}

// ---------------------------------------------------------------
//  تأثيرات
// ---------------------------------------------------------------
let toastT;
export function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
}
function bumpCount() { const c = $('#cartCount'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
function flyToCart(src, fromEl) {
  const a = fromEl.getBoundingClientRect(), b = $('#cartBtn').getBoundingClientRect();
  const img = document.createElement('img'); img.src = src; img.className = 'fly';
  img.style.left = `${a.left + a.width / 2 - 35}px`; img.style.top = `${a.top + a.height / 2 - 40}px`;
  document.body.appendChild(img);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    img.style.left = `${b.left + b.width / 2 - 35}px`; img.style.top = `${b.top - 20}px`;
    img.style.transform = 'scale(.25) rotate(-25deg)'; img.style.opacity = '.4';
  }));
  setTimeout(() => img.remove(), 850);
}

export function initReveal(root = document) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.12 });
  root.querySelectorAll('.reveal:not(.in)').forEach(el => io.observe(el));
}

// ---------------------------------------------------------------
//  تشغيل
// ---------------------------------------------------------------
export function initLayout() {
  applyEdits(TEXTS, IMAGES);   // النصوص والصور المعدّلة من صفحة التحكم
  if (PREVIEW) document.body.insertAdjacentHTML('beforeend', `<div style="position:fixed;bottom:14px;left:14px;z-index:999;background:#3a2618;color:#ffc21a;padding:8px 16px;border-radius:99px;font-weight:800;font-size:14px">👁️ معاينة التعديلات (لسا مش منشورة)</div>`);
  document.body.insertAdjacentHTML('afterbegin', header());
  document.body.insertAdjacentHTML('beforeend', footer() + cartShell());
  render();
  $('#cartBtn').addEventListener('click', openCart);
  $('#menuBtn').addEventListener('click', () => $('#navLinks').classList.toggle('open'));
  $('#overlay').addEventListener('click', closeAll);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-q],[data-rm],[data-close],[data-close-modal],#toCheckout,#toGift');
    if (!t) return;
    if (t.dataset.q) { const it = cart.items.find(i => i.key === t.dataset.q); cart.setQty(t.dataset.q, it.qty + +t.dataset.d); }
    else if (t.dataset.rm) cart.setQty(t.dataset.rm, 0);
    else if (t.id === 'toCheckout' || t.id === 'toGift') { $('#coGift').checked = t.id === 'toGift'; toggleGift(); openCheckout(); }
    else closeAll();
  });
  $('#coForm').addEventListener('submit', submitOrder);
  $('#coGift').addEventListener('change', toggleGift);
  $('#gWrap').addEventListener('change', renderSummary);
  toggleGift();
  initReveal();
}
