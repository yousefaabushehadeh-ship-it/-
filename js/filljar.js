// ===================================================================
//  مرطبان بيي هاوس (لوقو النحلة) بصفحة الخلطات — معمول بهيقسفيلد
//  - صورة المرطبان فاضي، وصورته مليان، وغطاه الذهبي: كلها من هيقسفيلد
//  - لما تختار العسل: الغطا بينشال وبيشتغل فيديو هيقسفيلد للعسل وهو بيتعبّى
//  - لون العسل بيتغيّر حسب النوع (نفس الفيديو بنلوّنه بالمتصفح)
//  - الإضافات بتنزل جوّا المرطبان وبتختفي ورا الملصق زي الحقيقة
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
};
const FULL = 0.95;
const lum = c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];

export class FillJar extends PhotoJar {
  constructor(container, opts = {}) {
    super(container, opts);
    this.state = 'empty';
    this.cv.style.cursor = 'default';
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
    v.addEventListener('ended', () => { if (this.state === 'filling') this.state = 'full'; });

    this.container.appendChild(this.cv);
    this.resize();
    new ResizeObserver(() => this.resize()).observe(this.container);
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
  bindDrag() {}

  // ---------- العسل ----------
  setHoney(hex) {
    if (!hex) { this.honey = null; this.state = 'empty'; this.level = this.levelTarget = 0; this.video?.pause(); return; }
    const was = this.honey;
    this.honey = hex;
    const col = honeyRGB(hex);
    if (!was) {
      this.honeyCol = col;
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
  }

  // صورة المرطبان الحالية (فاضي / فيديو / مليان) بلون العسل المختار
  currentFrame() {
    let src = this.E, key = 'e';
    if (this.honey) {
      const v = this.video;
      if (this.state === 'filling' && v.readyState >= 2) { src = v; key = 'v' + v.currentTime.toFixed(3); }
      else if (this.state === 'full') { src = this.F; key = 'f'; }
    }
    const col = this.honeyCol || FILL_JAR.honey;
    const ck = key + col.join(',');
    if (this.frameKey === ck) return this.frame;
    this.frameKey = ck;
    const W = this.W, H = this.H, x = this.wx;
    x.globalCompositeOperation = 'source-over';
    x.clearRect(0, 0, W, H);
    x.drawImage(src, 0, 0, W, H);
    if (src !== this.E && lum(col) > 0) {
      // نلوّن العسل بس (الملصق والزجاج والخلفية بيضلوا زي ما هم)
      try {
        const id = x.getImageData(0, 0, W, H), d = id.data;
        const base = lum(FILL_JAR.honey), cr = col[0] / base, cg = col[1] / base, cb = col[2] / base;
        for (let i = 0; i < d.length; i += 4) {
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
    const items = this.items.filter(it => it.t >= 0 && it.sprite).map(it => ({ it, z: this.depth(it) })).sort((a, b) => a.z - b.z);
    if (items.length) {
      const surf = this.levelY(g);
      const ly0 = oy + FILL_JAR.label.y0 * this.H * s, ly1 = oy + FILL_JAR.label.y1 * this.H * s;
      const left = g.x0 - g.rx * 0.06, w = g.rx * 2.12;
      c.save();
      c.beginPath();
      c.rect(left, -ch, w, ly0 - (-ch));             // فوق الملصق (ومن فوق المرطبان وهي نازلة)
      c.rect(left, ly1, w, g.bottom + g.ry - ly1);  // تحت الملصق
      c.clip();
      for (const o of items) this.drawItem(o.it, g, o.z, surf);
      c.restore();
    }
    this.drawLid(g);
  }

  snapshot() { return this.cv.toDataURL('image/jpeg', 0.9); }
}
