// ===================================================================
//  مرطبان بيي هاوس (لوقو النحلة) بصفحة الخلطات — معمول بهيقسفيلد
//  - صورة المرطبان فاضي، وصورته مليان، وغطاه الذهبي: كلها من هيقسفيلد
//  - لما تختار العسل: الغطا بينشال وبيشتغل فيديو هيقسفيلد للعسل وهو بيتعبّى
//  - لون العسل بيتغيّر حسب النوع (نفس الفيديو بنلوّنه بالمتصفح)
//  - الإضافات بتنزل جوّا المرطبان وبتختفي ورا الملصق زي الحقيقة
//  - بعد ما يتعبّى بيتسكّر الغطا وبتقدر تلفّه 360 درجة بالسحب (فريمات من فيديو هيقسفيلد)
// ===================================================================
import { PhotoJar, PIECE_STRIPS, pieceSprites, loadImage, canvas, honeyRGB, mix, clamp01 } from './photojar.js';

const CDN = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3Msgs0Tx7dUC0RxgojNQhBXl7Ye/';
export const FILL_JAR = {
  empty: CDN + 'f19eca95-5550-4cc5-8ac0-6e896aab43eb.webp',
  full:  CDN + '304bbdee-26ba-4b4c-8ad9-ff9c304bdc81.webp',
  lid:   CDN + 'b335dc65-8fc8-43c3-8ef8-2fb09e9838d7.webp',
  video: CDN + 'a7fd1b01-4654-4415-b792-3b69f03d5f5d.mp4',
  // القياسات نسبة من عرض/ارتفاع الصورة (600×796)
  lidAt: { x: 101 / 600, y: 82 / 796 },
  jar:   { x0: 0.151, x1: 0.848, top: 0.103, bottom: 0.861 },
  inner: { x0: 0.18, x1: 0.82, top: 0.165, bottom: 0.835, floor: 0.79 },
  label: { y0: 0.365, y1: 0.725 },
  honey: [205, 112, 8],          // لون العسل بالفيديو الأصلي
  bg: [240, 223, 199],           // لون خلفية الصور
  pour: { start: 1.6, end: 5.5 }, // من وين لوين العسل بيطلع بالفيديو (ثواني)
  // 36 لقطة للمرطبان وهو بيلف (مسكّر)، نفس إطار الصور. فوق lidCut هو الغطا (ما بنلوّنه)
  fillArea: { top: 0.19, bottom: 0.875, sx0: 0.33, sx1: 0.70 },   // العسل بالصورة المليانة + عمود خيط العسل بالفيديو
  spin: { src: CDN + 'b3b01205-ab0b-4a71-ac59-b9aa25f88c61.webp', frames: 36, cols: 6, fw: 480, fh: 636, lidCut: 0.218 },
};
const TAU = Math.PI * 2;
const FULL = 0.95;
const lum = c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];

export class FillJar extends PhotoJar {
  constructor(container, opts = {}) {
    super(container, opts);
    this.state = 'empty';
    this.cv.style.cursor = 'default';
    this.idle = 0; this.pend = null; this.opening = false; this.spun = false;
    // السحب بيغيّر الزاوية بس لما المرطبان جاهز يلف
    this._rot = 0;
    Object.defineProperty(this, 'rot', { get: () => this._rot, set: v => { if (!this.dragging || this.canSpin()) this._rot = v; }, configurable: true });
  }

  async init() {
    const [E, F, lid] = await Promise.all([FILL_JAR.empty, FILL_JAR.full, FILL_JAR.lid].map(loadImage));
    this.E = E; this.F = F; this.lidImg = lid;
    this.W = E.width; this.H = E.height;
    this.base = E;
    this.lidPos = { x: FILL_JAR.lidAt.x * this.W, y: FILL_JAR.lidAt.y * this.H };
    // أطراف ناعمة للصورة عشان تذوب بالخلفية
    const M = this.mask = canvas(this.W, this.H), mx = M.getContext('2d');
    const gh = mx.createLinearGradient(0, 0, this.W, 0);
    gh.addColorStop(0, 'rgba(0,0,0,0)'); gh.addColorStop(0.08, '#000'); gh.addColorStop(0.92, '#000'); gh.addColorStop(1, 'rgba(0,0,0,0)');
    mx.fillStyle = gh; mx.fillRect(0, 0, this.W, this.H);
    mx.globalCompositeOperation = 'destination-in';
    const gv = mx.createLinearGradient(0, 0, 0, this.H);
    gv.addColorStop(0, 'rgba(0,0,0,0)'); gv.addColorStop(0.06, '#000'); gv.addColorStop(0.94, '#000'); gv.addColorStop(1, 'rgba(0,0,0,0)');
    mx.fillStyle = gv; mx.fillRect(0, 0, this.W, this.H);
    this.work = canvas(this.W, this.H);
    this.wx = this.work.getContext('2d', { willReadFrequently: true });
    this.frame = canvas(this.W, this.H);

    // فيديو التعبئة (بيتحمّل من بدري عشان يشتغل فوراً)
    const v = this.video = document.createElement('video');
    v.crossOrigin = 'anonymous'; v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    v.src = FILL_JAR.video; v.load();
    v.addEventListener('ended', () => { if (this.state === 'filling') this.state = 'full'; this.idle = 0; });

    this.container.appendChild(this.cv);
    this.resize();
    new ResizeObserver(() => this.resize()).observe(this.container);
    this.bindDrag();
    this.cv.addEventListener('pointerdown', () => { this.spun = true; if (this.state === 'full' && this.lidOpen && !this.lidAnim && !this.pend) this.setOpen(false); });
    for (const type of Object.keys(PIECE_STRIPS)) {
      pieceSprites(type).then(list => { if (list.length) { this.sprites[type] = list; this.items.forEach(it => { if (it.type === type) it.sprite = list[it.k % list.length]; }); } }).catch(() => {});
    }
    let last = performance.now();
    const loop = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (this.container.isConnected) { this.update(dt); this.draw(); }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
    return this;
  }

  get fit() {
    const J = FILL_JAR.jar, free = this.ch - 130;
    const s = Math.min(free * 0.84 / ((J.bottom - J.top) * this.H), this.cw * 0.82 / ((J.x1 - J.x0) * this.W)) * this.scaleK;
    const ox = this.cw / 2 - 0.5 * this.W * s;
    const oy = free - 0.02 * this.ch - J.bottom * this.H * s;
    return { s, ox, oy };
  }
  geo() {
    const { s, ox, oy } = this.fit, I = FILL_JAR.inner, W = this.W, H = this.H;
    const x0 = ox + I.x0 * W * s, x1 = ox + I.x1 * W * s;
    return { s, ox, oy, x0, x1, cx: (x0 + x1) / 2, rx: (x1 - x0) / 2, top: oy + I.top * H * s, bottom: oy + I.bottom * H * s, floor: oy + I.floor * H * s, ry: (x1 - x0) / 2 * 0.085 };
  }
  homeRot(dt) {
    const home = Math.round(this._rot / TAU) * TAU;
    this._rot += (home - this._rot) * Math.min(1, dt * 9); this.rotV = 0;
    if (Math.abs(home - this._rot) < 0.01) this._rot = 0;
  }
  // المرطبان بيلف بس وهو مليان ومسكّر وصور اللفّة جاهزة
  canSpin() { return this.state === 'full' && !this.lidOpen && this.lidT < 0.001 && !!this.spinImg; }
  loadSpin() {
    if (this.spinLoad) return;
    this.spinLoad = loadImage(FILL_JAR.spin.src).then(img => { this.spinImg = img; this.frameKey = null; }).catch(() => {});
  }

  // الإضافات: لو الغطا مسكّر بنرجّع المرطبان لقدّام ونفتح الغطا وبعدين بتنزل
  setPortions(type, n) {
    if (this.lidOpen && !this.lidAnim && !this.pend) { this.idle = 0; return super.setPortions(type, n); }
    (this.pend ||= {})[type] = n; this.opening = true;
  }
  flush() {
    const p = this.pend; this.pend = null; this.idle = 0;
    if (p) for (const t in p) super.setPortions(t, p[t]);
  }
  setOpen(open, o) { this.idle = 0; super.setOpen(open, o); }

  // ---------- العسل ----------
  setHoney(hex) {
    if (!hex) { this.honey = null; this.state = 'empty'; this.level = this.levelTarget = 0; this.video?.pause(); return; }
    const was = this.honey;
    this.honey = hex;
    const col = honeyRGB(hex);
    this.idle = 0;
    if (!was) {
      this.honeyCol = col;
      this.loadSpin();
      const go = () => this.playFill();
      if (!this.lidOpen) this.setOpen(true, { onDone: go }); else go();
    } else this.toCol = { from: this.honeyCol, to: col, t: 0 };
  }

  playFill() {
    if (!this.honey) return;
    const v = this.video;
    const done = () => { this.state = 'full'; };
    try { v.currentTime = 0; } catch (e) {}
    const p = v.play();
    this.state = 'filling';
    if (p?.catch) p.catch(done);
    // لو الفيديو علّق لأي سبب، ما نخلي البرطمان فاضي
    clearTimeout(this.fillGuard);
    this.fillGuard = setTimeout(() => { if (this.state === 'filling' && (v.paused || v.readyState < 2)) done(); }, 9000);
  }

  fillLevel() {
    if (!this.honey) return 0;
    if (this.state === 'full') return FULL;
    if (this.state !== 'filling') return 0;
    const P = FILL_JAR.pour;
    return FULL * clamp01((this.video.currentTime - P.start) / (P.end - P.start));
  }
  targetLevel() { return this.fillLevel(); }

  update(dt) {
    this.pourT = -1;
    this.levelTarget = this.fillLevel();
    super.update(dt);
    this.level = this.levelTarget;
    const spin = this.canSpin();
    // لو ما بنقدر نلف (فاتح/بيتعبّى) بنرجّعه بهدوء لقدّام
    if (!spin || this.opening) this.homeRot(dt);
    // طلب فتح الغطا لإضافات جديدة: بنستنى لما يرجع لقدّام
    if (this.opening && this._rot === 0) {
      this.opening = false;
      if (this.lidOpen && this.lidAnim) { const prev = this.lidAnim.onDone; this.lidAnim.onDone = () => { prev?.(); this.flush(); }; }
      else if (this.lidOpen) this.flush();
      else this.setOpen(true, { onDone: () => this.flush() });
    }
    // بعد ما تهدا الإضافات بثانيتين ونص بنسكّر الغطا عشان يصير يلف
    this.idle += dt;
    if (this.state === 'full' && this.lidOpen && !this.lidAnim && !this.pend && !this.opening && this.items.every(it => it.inHoney || it.leaving) && this.idle > (this.items.length ? 1.2 : 0.6)) this.setOpen(false);
    const cur = spin ? (this.dragging ? 'grabbing' : 'grab') : 'default';
    if (this.cv.style.cursor !== cur) this.cv.style.cursor = cur;
  }

  // صورة المرطبان الحالية (فاضي / فيديو / مليان) بلون العسل المختار
  currentFrame() {
    let src = this.E, key = 'e', cell = null;
    if (this.honey) {
      const v = this.video;
      if (this.state === 'filling' && v.readyState >= 2) { src = v; key = 'v' + v.currentTime.toFixed(3); cell = 'fill'; }
      else if (this.canSpin()) {
        const S = FILL_JAR.spin, n = S.frames;
        const i = ((Math.round(-this.rot / TAU * n) % n) + n) % n;
        src = this.spinImg; key = 's' + i; cell = [(i % S.cols) * S.fw, Math.floor(i / S.cols) * S.fh, S.fw, S.fh];
      }
      else if (this.state === 'full') { src = this.F; key = 'f'; }
    }
    const col = this.honeyCol || FILL_JAR.honey;
    const ck = key + col.join(',');
    if (this.frameKey === ck) return this.frame;
    this.frameKey = ck;
    const W = this.W, H = this.H, x = this.wx;
    x.globalCompositeOperation = 'source-over';
    x.clearRect(0, 0, W, H);
    if (cell === 'fill') {
      // الفيديو الأصلي فيه العسل بيطلع عن حيطان المرطبان، فبناخد منه بس خيط العسل اللي نازل،
      // ومستوى العسل بنطلّعه من صورة المرطبان المليان من تحت لفوق
      const F = FILL_JAR.fillArea, k = this.fillLevel() / FULL;
      const sy = (F.bottom - (F.bottom - F.top) * k) * H;
      x.drawImage(this.E, 0, 0, W, H);
      x.save(); x.beginPath(); x.rect(F.sx0 * W, 0, (F.sx1 - F.sx0) * W, sy); x.clip(); x.drawImage(src, 0, 0, W, H); x.restore();
      x.save(); x.beginPath(); x.rect(0, sy, W, H - sy); x.clip(); x.drawImage(this.F, 0, 0, W, H); x.restore();
      cell = null;
    }
    else if (cell) x.drawImage(src, cell[0], cell[1], cell[2], cell[3], 0, 0, W, H); else x.drawImage(src, 0, 0, W, H);
    if (src !== this.E && lum(col) > 0) {
      // نلوّن العسل بس (الملصق والزجاج والخلفية بيضلوا زي ما هم)
      try {
        const id = x.getImageData(0, 0, W, H), d = id.data;
        const base = lum(FILL_JAR.honey), cr = col[0] / base, cg = col[1] / base, cb = col[2] / base;
        for (let i = cell ? Math.floor(FILL_JAR.spin.lidCut * H) * W * 4 : 0; i < d.length; i += 4) {
          const r = d[i], g = d[i + 1], b = d[i + 2];
          const mxv = r > g ? (r > b ? r : b) : (g > b ? g : b), mnv = r < g ? (r < b ? r : b) : (g < b ? g : b);
          if (mxv < 50) continue;
          const sat = (mxv - mnv) / mxv;
          if (sat < 0.42 || r < g) continue;
          const m = Math.min(1, (sat - 0.42) / 0.25);
          const L = 0.3 * r + 0.59 * g + 0.11 * b;
          d[i]     = r + (Math.min(255, L * cr) - r) * m;
          d[i + 1] = g + (Math.min(255, L * cg) - g) * m;
          d[i + 2] = b + (Math.min(255, L * cb) - b) * m;
        }
        x.putImageData(id, 0, 0);
        this.buildOcc(d, W, H);
      } catch (e) { /* لو المتصفح منع قراءة الصورة بنضل على اللون الأصلي */ }
    }
    const f = this.frame.getContext('2d');
    f.globalCompositeOperation = 'source-over';
    f.clearRect(0, 0, W, H);
    f.drawImage(this.work, 0, 0);
    f.globalCompositeOperation = 'destination-in';
    f.drawImage(this.mask, 0, 0);
    return this.frame;
  }

  // قناع الملصق: بكل سطر بمنطقة الملصق بنلاقي البكسلات الكريمية (ملصق) ونعبّي من أولها لآخرها
  buildOcc(d, W, H) {
    const O = this.occ ||= canvas(W, H), o = O.getContext('2d');
    o.clearRect(0, 0, W, H); o.fillStyle = '#000';
    const y0 = Math.floor(0.33 * H), y1 = Math.ceil(0.77 * H), xa = Math.floor(0.14 * W), xb = Math.ceil(0.86 * W);
    let rows = 0;
    for (let y = y0; y < y1; y++) {
      // قطع الملصق بهالسطر؛ الفراغات الصغيرة (حروف ولوقو) بنعبّيها، والبعيدة (ملصق على الطرفين) لأ
      const gap = 0.3 * W; let a = -1, b = -1, n = 0;
      const flush = () => { if (a >= 0 && n > 0.03 * W) { o.fillRect(a - 1, y, b - a + 3, 1); rows++; } a = -1; n = 0; };
      for (let x = xa; x < xb; x++) {
        const i = (y * W + x) * 4, r = d[i], g = d[i + 1], bl = d[i + 2];
        const mx = r > g ? (r > bl ? r : bl) : (g > bl ? g : bl), mn = r < g ? (r < bl ? r : bl) : (g < bl ? g : bl);
        if (mx > 190 && (mx - mn) < 0.26 * mx) { if (a >= 0 && x - b > gap) flush(); if (a < 0) a = x; b = x; n++; }
      }
      flush();
    }
    this.occOn = rows > 0;
  }

  // ---------- الرسم ----------
  draw() {
    const c = this.ctx, dpr = this.dpr, cw = this.cw, ch = this.ch;
    if (!this.E || !cw) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    // خلفية بنفس لون صور هيقسفيلد مع ضو ناعم
    const bgc = FILL_JAR.bg;
    c.fillStyle = `rgb(${bgc})`; c.fillRect(0, 0, cw, ch);
    const glow = c.createRadialGradient(cw / 2, ch * 0.35, 0, cw / 2, ch * 0.35, Math.max(cw, ch) * 0.75);
    glow.addColorStop(0, 'rgba(255,250,240,.55)'); glow.addColorStop(1, `rgba(${mix(bgc, [150, 110, 60], 0.25)},.35)`);
    c.fillStyle = glow; c.fillRect(0, 0, cw, ch);

    const g = this.geo(), { s, ox, oy } = g;
    c.drawImage(this.currentFrame(), ox, oy, this.W * s, this.H * s);

    // الإضافات: جوّا المرطبان، وبتختفي ورا الملصق
    // الملصق بيتغيّر مكانه وهو بيلف، فبنخبّي الإضافات بس ورا بكسلات الملصق الظاهرة بهاللقطة
    const items = this.items.filter(it => it.t >= 0 && it.sprite).map(it => ({ it, z: this.depth(it) })).sort((a, b) => a.z - b.z);
    if (items.length) {
      const surf = this.levelY(g);
      const L = this.layer ||= canvas(1, 1);
      if (L.width !== this.cv.width || L.height !== this.cv.height) { L.width = this.cv.width; L.height = this.cv.height; }
      const lc = L.getContext('2d');
      lc.setTransform(1, 0, 0, 1, 0, 0); lc.globalCompositeOperation = 'source-over'; lc.clearRect(0, 0, L.width, L.height);
      lc.setTransform(dpr, 0, 0, dpr, 0, 0);
      lc.save(); lc.beginPath(); lc.rect(g.x0 - g.rx * 0.06, -ch, g.rx * 2.12, g.bottom + g.ry + ch); lc.clip();
      const main = this.ctx; this.ctx = lc;
      try { for (const o of items) this.drawItem(o.it, g, o.z, surf); } finally { this.ctx = main; }
      lc.restore();
      if (this.occ && this.occOn) { lc.globalCompositeOperation = 'destination-out'; lc.drawImage(this.occ, ox, oy, this.W * s, this.H * s); lc.globalCompositeOperation = 'source-over'; }
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(L, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (this.lidT > 0.001 || !this.canSpin()) this.drawLid(g);   // بوضع اللف الغطا جزء من الصورة
    // تلميح صغير أول مرة
    if (this.canSpin() && !this.spun) this.hintT = (this.hintT || 0) + 1 / 60;
    const ha = this.spun ? 0 : Math.max(0, Math.min(1, 7 - (this.hintT || 0)));   // بيختفي لحاله بعد كم ثانية
    if (this.canSpin() && ha > 0) {
      c.globalAlpha = ha;
      const y = Math.min(g.bottom + g.ry + 26, this.ch - 150);
      c.font = '600 14px "Tajawal", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const t = '⟷  اسحب ولفّ المرطبان', w = c.measureText(t).width + 28;
      c.fillStyle = 'rgba(60,35,10,.72)'; c.beginPath(); c.roundRect?.(cw / 2 - w / 2, y - 15, w, 30, 15); c.fill();
      c.fillStyle = '#fff'; c.fillText(t, cw / 2, y + 1);
      c.globalAlpha = 1;
    }
  }

  snapshot() { return this.cv.toDataURL('image/jpeg', 0.9); }
}
