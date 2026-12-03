// ===================================================================
//  برطمان مصوّر: صورة برطمان زجاج حقيقية، والعسل والإضافات بتنرسم جوّاها
//  - الغطا الحقيقي بينشال عن البرطمان قبل الصب ويرجع يتسكّر
//  - العسل بيتلوّن فوق الزجاج (multiply) فبتضل انعكاسات الزجاج الحقيقية ظاهرة
//  - الإضافات صور حقيقية مقصوصة (اللوز) أو صور من المجسم لباقي الإضافات
//  - اسحب يمين/شمال لتلف البرطمان وتشوفه من كل الجهات
// ===================================================================

// صورة برطمان زجاج (أصلها مجانية من Unsplash، محفوظة عنا عشان ما نعتمد على موقع ثاني)
export const JAR_PHOTO = {
  src: new URL('../assets/photos/jar-glass.jpg', import.meta.url).href,
  // كل القياسات نسبة من عرض/ارتفاع الصورة
  lid:   { x0: 0.228, x1: 0.800, y0: 0.125, y1: 0.300, topRy: 0.028 },
  neck:  { x0: 0.236, x1: 0.792, y: 0.300 },
  inner: { x0: 0.262, x1: 0.776, top: 0.330, bottom: 0.757, floor: 0.700 },
  silhouette: { x0: 0.203, x1: 0.806, y0: 0.268, y1: 0.858, r: 0.075, rTop: 0.03 },
  label: { y0: 0.43, y1: 0.585 },
  cx: 0.515,
};

// صور حقيقية للإضافات: بتنقص من الصورة بمتصفح الزائر (الخلفية بيضا)
export const PHOTO_CUTOUTS = {};

// حبات حقيقية مقصوصة جاهزة (معمولة بهيقسفيلد): كل ملف شريط فيه حبات بخلايا 160×160 وخلفية شفافة
export const PIECE_STRIPS = { almond: 6, walnut: 5, hazelnut: 6, pistachio: 8, cashew: 6, propolis: 6, royaljelly: 5, comb: 3, cinnamon: 3 };
const PIECE_CELL = 160;

export async function pieceSprites(type) {
  const img = await loadImage(new URL(`../assets/photos/pieces/${type}.webp`, import.meta.url).href);
  const n = Math.round(img.width / PIECE_CELL), out = [];
  for (let i = 0; i < n; i++) {
    const c = canvas(PIECE_CELL, PIECE_CELL), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, i * PIECE_CELL, 0, PIECE_CELL, PIECE_CELL, 0, 0, PIECE_CELL, PIECE_CELL);
    // نقص على حدود الحبة عشان الحجم بالبرطمان يضل مظبوط
    const d = x.getImageData(0, 0, PIECE_CELL, PIECE_CELL).data;
    let x0 = PIECE_CELL, y0 = PIECE_CELL, x1 = -1, y1 = -1;
    for (let p = 0; p < PIECE_CELL * PIECE_CELL; p++) if (d[p * 4 + 3] > 24) {
      const px = p % PIECE_CELL, py = (p / PIECE_CELL) | 0;
      if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
    }
    if (x1 < x0) continue;
    const o = canvas(x1 - x0 + 1, y1 - y0 + 1);
    o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    out.push(o);
  }
  return out;
}

export const clamp01 = t => Math.min(1, Math.max(0, t));
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const rand = (a, b) => a + Math.random() * (b - a);

export function loadImage(src) {
  return new Promise((res, rej) => {
    const i = new Image(); i.crossOrigin = 'anonymous'; i.decoding = 'async';
    i.onload = () => res(i); i.onerror = rej; i.src = src;
  });
}
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

// ---------------------------------------------------------------
//  قصّ حبات من صورة على خلفية بيضا (بدون أي خدمة خارجية)
// ---------------------------------------------------------------
export async function cutoutSprites(cfg) {
  const img = await loadImage(cfg.src);
  const W = cfg.W, h = Math.round(img.height * W / img.width), N = W * h;
  const c = canvas(W, h), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, W, h);
  const d = x.getImageData(0, 0, W, h).data;
  const fg = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    fg[i] = cfg.fg(r, g, b, mx ? (mx - mn) / mx : 0, mx) ? 1 : 0;
  }
  // تآكل لفصل الحبات اللي لازقة ببعض
  let er = fg;
  for (let it = 0; it < cfg.erode; it++) { const e2 = new Uint8Array(N); for (let i = W; i < N - W; i++) e2[i] = er[i] & er[i - 1] & er[i + 1] & er[i - W] & er[i + W]; er = e2; }
  const lab = new Int32Array(N), comps = [], st = []; let L = 0;
  for (let i = 0; i < N; i++) if (er[i] && !lab[i]) {
    L++; let area = 0, x0 = W, y0 = h, x1 = 0, y1 = 0; lab[i] = L; st.push(i);
    while (st.length) {
      const p = st.pop(); area++; const px = p % W, py = (p / W) | 0;
      if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
      for (const q of [p - 1, p + 1, p - W, p + W]) if (q >= 0 && q < N && er[q] && !lab[q]) { lab[q] = L; st.push(q); }
    }
    comps.push({ L, area, x0, y0, x1, y1, fill: area / ((x1 - x0 + 1) * (y1 - y0 + 1)) });
  }
  const R = cfg.erode + 1;
  let pick = comps.filter(k => k.area >= cfg.minA && k.area <= cfg.maxA && k.x0 > R + 3 && k.y0 > R + 3 && k.x1 < W - R - 3 && k.y1 < h - R - 3);
  pick.sort((a, b) => b.fill - a.fill); pick = pick.slice(0, cfg.n);
  return pick.map(k => {
    const pad = R + 2, x0 = k.x0 - pad, y0 = k.y0 - pad, w = k.x1 - k.x0 + 1 + 2 * pad, hh = k.y1 - k.y0 + 1 + 2 * pad;
    const t = canvas(w, hh), tx = t.getContext('2d');
    tx.drawImage(c, x0, y0, w, hh, 0, 0, w, hh);
    const td = tx.getImageData(0, 0, w, hh);
    // نرجّع الحبة لحجمها (عكس التآكل) بمسافة من المكوّن
    const dist = new Float32Array(w * hh).fill(99), q = [];
    for (let yy = 0; yy < hh; yy++) for (let xx = 0; xx < w; xx++) if (lab[(y0 + yy) * W + x0 + xx] === k.L) { dist[yy * w + xx] = 0; q.push(yy * w + xx); }
    for (let qi = 0; qi < q.length; qi++) {
      const p = q[qi], px = p % w, py = (p / w) | 0; if (dist[p] >= R + 1) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = px + dx, ny = py + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= hh) continue;
        const np = ny * w + nx; if (dist[np] > dist[p] + 1) { dist[np] = dist[p] + 1; q.push(np); }
      }
    }
    for (let i = 0; i < w * hh; i++) {
      const g = (y0 + ((i / w) | 0)) * W + x0 + (i % w);
      let a = dist[i] <= R ? 255 : dist[i] <= R + 1 ? 90 : 0;
      if (a && !fg[g] && dist[i] > 0) a = Math.min(a, 40);
      td.data[i * 4 + 3] = a;
    }
    tx.putImageData(td, 0, 0);
    // حواف ناعمة
    const m = canvas(w, hh), mx = m.getContext('2d'); mx.filter = 'blur(1.1px)'; mx.drawImage(t, 0, 0);
    const o = canvas(w, hh), ox = o.getContext('2d');
    ox.drawImage(t, 0, 0); ox.globalCompositeOperation = 'destination-in'; ox.drawImage(m, 0, 0); ox.drawImage(m, 0, 0);
    return o;
  });
}

// مكان الحبات: كل إضافة كم حبة بالحصة وقديش حجمها نسبة لعرض البرطمان
const KIND = {
  almond:     { n: 5,  size: 0.22, mode: 'pack' },
  walnut:     { n: 3,  size: 0.25, mode: 'pack' },
  hazelnut:   { n: 5,  size: 0.17, mode: 'pack' },
  pistachio:  { n: 6,  size: 0.15, mode: 'pack' },
  cashew:     { n: 4,  size: 0.2, mode: 'pack' },
  propolis:   { n: 4,  size: 0.14, mode: 'pack' },
  royaljelly: { n: 3,  size: 0.14, mode: 'float' },
  pollen:     { n: 26, size: 0.035, mode: 'disperse' },
  sesame:     { n: 34, size: 0.03, mode: 'disperse' },
  comb:       { n: 1,  size: 0.34, mode: 'comb' },
  cinnamon:   { n: 1,  size: 0.62, mode: 'stick' },
};

export function honeyRGB(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
export const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

export class PhotoJar {
  constructor(container, { size = 'm', spriteFor, labelSrc } = {}) {
    this.labelSrc = labelSrc;            // (pill, weight) => canvas الملصق
    this.container = container;
    this.cv = canvas(10, 10);
    this.cv.className = 'photo-jar';
    this.cv.style.cssText = 'width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab';
    this.ctx = this.cv.getContext('2d');
    this.spriteFor = spriteFor;            // (type) => [canvas…] احتياط للإضافات اللي ما إلها صورة مقصوصة
    this.sprites = {};
    this.items = [];
    this.ripples = [];
    this.honey = null; this.honeyCol = [221, 146, 27]; this.toCol = null;
    this.level = 0; this.levelTarget = 0;    // 0..1 من ارتفاع الجوّا
    this.rot = 0; this.rotV = 0;
    this.lidT = 0;                           // 0 مسكّر، 1 مشال
    this.lidOpen = false;
    this.pourT = -1;
    this.scaleK = size === 'l' ? 1 : 0.74; this.scaleTo = this.scaleK;
    this.labelText = ['خلطتي الخاصة', ''];
    this.time = 0;
  }

  async init() {
    const img = this.img = await loadImage(JAR_PHOTO.src);
    this.prepare(img);
    loadImage(new URL('../assets/textures/wood_diffuse.jpg', import.meta.url).href).then(w => { this.wood = w; this.sceneKey = null; }).catch(() => {});
    this.container.appendChild(this.cv);
    this.resize();
    new ResizeObserver(() => this.resize()).observe(this.container);
    this.bindDrag();
    // صور الحبات الحقيقية (لو ما زبطت بنضل على صور المجسم)
    for (const type of Object.keys(PIECE_STRIPS)) {
      pieceSprites(type).then(list => { if (list.length) { this.sprites[type] = list; this.items.forEach(it => { if (it.type === type) it.sprite = list[it.k % list.length]; }); } }).catch(() => {});
    }
    for (const [type, cfg] of Object.entries(PHOTO_CUTOUTS)) {
      cutoutSprites(cfg).then(list => { if (list.length >= 2) { this.sprites[type] = list; this.items.forEach(it => { if (it.type === type) it.sprite = list[it.k % list.length]; }); } }).catch(() => {});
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

  // تجهيز: نسخة من الصورة بدون غطا + صورة الغطا لحالها + لمعات الزجاج
  prepare(img) {
    const W = img.width, H = img.height, L = JAR_PHOTO.lid;
    this.W = W; this.H = H;
    const base = canvas(W, H), bx = base.getContext('2d', { willReadFrequently: true });
    bx.drawImage(img, 0, 0);
    // الغطا: مستطيل الشريط + بيضاوي فوق
    const lx0 = L.x0 * W, lx1 = L.x1 * W, ly0 = L.y0 * H, ly1 = L.y1 * H;
    const lid = canvas(lx1 - lx0 + 8, ly1 - ly0 + 8), lx = lid.getContext('2d');
    lx.drawImage(img, lx0 - 4, ly0 - 4, lid.width, lid.height, 0, 0, lid.width, lid.height);
    lx.globalCompositeOperation = 'destination-in';
    const ry = L.topRy * H, cxL = lid.width / 2, rxL = (lx1 - lx0) / 2;
    lx.beginPath();
    lx.ellipse(cxL, 4 + ry, rxL, ry, 0, Math.PI, 0);
    lx.lineTo(cxL + rxL, lid.height - 4 - ry * 0.4);
    lx.ellipse(cxL, lid.height - 4 - ry * 0.4, rxL, ry * 0.6, 0, 0, Math.PI);
    lx.closePath(); lx.fill();
    this.lidImg = lid; this.lidPos = { x: lx0 - 4, y: ly0 - 4 };
    // نمسح الغطا من الصورة: كل سطر بنكمّله بين لون يساره ولون يمينه (الخلفية مموّهة)
    const y0 = Math.max(0, Math.floor(ly0 - 6)), y1 = Math.ceil(JAR_PHOTO.neck.y * H + 2);
    const ax = Math.floor(lx0 - 10), bxp = Math.ceil(lx1 + 10);
    const data = bx.getImageData(0, y0, W, y1 - y0);
    const px = (x, y) => { const i = (y * W + x) * 4; return [data.data[i], data.data[i + 1], data.data[i + 2]]; };
    const avg = (x, y) => { let s = [0, 0, 0]; for (let k = -3; k <= 3; k++) { const p = px(Math.min(W - 1, Math.max(0, x + k)), y); s = s.map((v, j) => v + p[j]); } return s.map(v => v / 7); };
    for (let y = 0; y < y1 - y0; y++) {
      const a = avg(ax, y), b = avg(bxp, y);
      for (let x = ax; x <= bxp; x++) {
        const t = (x - ax) / (bxp - ax), i = (y * W + x) * 4;
        data.data[i] = a[0] + (b[0] - a[0]) * t; data.data[i + 1] = a[1] + (b[1] - a[1]) * t; data.data[i + 2] = a[2] + (b[2] - a[2]) * t;
      }
    }
    bx.putImageData(data, 0, y0);
    // تمويه خفيف للمنطقة اللي انمسحت عشان تندمج
    const blurSrc = canvas(bxp - ax, y1 - y0); blurSrc.getContext('2d').drawImage(base, ax, y0, bxp - ax, y1 - y0, 0, 0, bxp - ax, y1 - y0);
    bx.save(); bx.filter = 'blur(6px)'; bx.drawImage(blurSrc, ax, y0); bx.restore();
    // فوهة البرطمان المفتوحة (حافة زجاج)
    const nk = JAR_PHOTO.neck, ncx = (nk.x0 + nk.x1) / 2 * W, nrx = (nk.x1 - nk.x0) / 2 * W, ny = nk.y * H, nry = L.topRy * H * 0.9;
    bx.save();
    bx.lineWidth = Math.max(2, W * 0.004);
    bx.strokeStyle = 'rgba(120,120,115,.55)'; bx.beginPath(); bx.ellipse(ncx, ny, nrx, nry, 0, 0, Math.PI * 2); bx.stroke();
    bx.strokeStyle = 'rgba(255,255,255,.9)'; bx.lineWidth = Math.max(1, W * 0.0022);
    bx.beginPath(); bx.ellipse(ncx, ny + 1.5, nrx - 3, nry - 1, 0, 0.15, Math.PI - 0.15); bx.stroke();
    bx.strokeStyle = 'rgba(90,90,85,.35)'; bx.beginPath(); bx.ellipse(ncx, ny + nry * 1.4, nrx, nry, 0, 0.1, Math.PI - 0.1); bx.stroke();
    // جدار العنق
    bx.strokeStyle = 'rgba(110,110,105,.35)'; bx.lineWidth = Math.max(1.5, W * 0.003);
    bx.beginPath(); bx.moveTo(ncx - nrx, ny); bx.lineTo(ncx - nrx + W * 0.004, (JAR_PHOTO.neck.y + 0.03) * H); bx.stroke();
    bx.beginPath(); bx.moveTo(ncx + nrx, ny); bx.lineTo(ncx + nrx - W * 0.004, (JAR_PHOTO.neck.y + 0.03) * H); bx.stroke();
    bx.restore();
    // نسخة بأطراف ناعمة عشان تندمج مع الخلفية
    const soft = canvas(W, H), sx = soft.getContext('2d');
    sx.drawImage(base, 0, 0);
    sx.globalCompositeOperation = 'destination-in';
    // أطراف ناعمة عريضة (الزوايا بتطلع مدوّرة لأنها حاصل ضرب التدرجين)
    const gh = sx.createLinearGradient(0, 0, W, 0);
    gh.addColorStop(0, 'rgba(0,0,0,0)'); gh.addColorStop(0.17, '#000'); gh.addColorStop(0.85, '#000'); gh.addColorStop(1, 'rgba(0,0,0,0)');
    sx.fillStyle = gh; sx.fillRect(0, 0, W, H);
    const gv = sx.createLinearGradient(0, 0, 0, H);
    gv.addColorStop(0, 'rgba(0,0,0,0)'); gv.addColorStop(0.17, '#000'); gv.addColorStop(0.88, '#000'); gv.addColorStop(1, 'rgba(0,0,0,0)');
    sx.fillStyle = gv; sx.fillRect(0, 0, W, H);
    this.base = base; this.soft = soft;
    // لمعات الزجاج: الفرق بين الصورة ونسخة مموّهة منها (بس الفاتح)
    const bl = canvas(W, H), blx = bl.getContext('2d', { willReadFrequently: true });
    blx.filter = `blur(${Math.round(W * 0.012)}px)`; blx.drawImage(base, 0, 0);
    const A = bx.getImageData(0, 0, W, H), B = blx.getImageData(0, 0, W, H);
    const hl = canvas(W, H), hx = hl.getContext('2d'), HD = hx.createImageData(W, H);
    for (let i = 0; i < A.data.length; i += 4) {
      const la = (A.data[i] + A.data[i + 1] + A.data[i + 2]) / 3, lb = (B.data[i] + B.data[i + 1] + B.data[i + 2]) / 3;
      const v = Math.max(0, la - lb) * 3.2 + Math.max(0, la - 200) * 0.9;
      HD.data[i] = HD.data[i + 1] = HD.data[i + 2] = Math.min(255, v); HD.data[i + 3] = 255;
    }
    hx.putImageData(HD, 0, 0);
    this.hl = hl;
    // خلفية: الصورة مموّهة كبيرة (بتعبي أطراف الشاشة)
    const bg = canvas(W / 4, H / 4), bgx = bg.getContext('2d');
    // خلفية بلون أطراف الصورة نفسها، عشان الصورة تذوب فيها وما يبين مربع
    const tiny = canvas(16, 16), tx = tiny.getContext('2d', { willReadFrequently: true }); tx.drawImage(base, 0, 0, 16, 16);
    const td = tx.getImageData(0, 0, 16, 16).data; let er = 0, eg = 0, eb = 0, en = 0;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      if (x > 1 && x < 14 && y > 1 && y < 14) continue;
      const i = (y * 16 + x) * 4; er += td[i]; eg += td[i + 1]; eb += td[i + 2]; en++;
    }
    const edge = [er / en, eg / en, eb / en];
    const rgr = bgx.createRadialGradient(bg.width / 2, bg.height * 0.45, 0, bg.width / 2, bg.height * 0.45, bg.width * 0.8);
    rgr.addColorStop(0, rgba(mix(edge, [255, 255, 255], 0.62))); rgr.addColorStop(0.55, rgba(mix(edge, [255, 255, 255], 0.3))); rgr.addColorStop(1, rgba(mix(edge, [90, 70, 50], 0.06)));
    bgx.fillStyle = rgr; bgx.fillRect(0, 0, bg.width, bg.height);
    this.bg = bg;
    // الزجاج لحاله: خلفية الصورة بتصير أبيض (بتختفي مع multiply) ومقصوص على شكل البرطمان
    const ref = [0.12, 0.88].map(fx => { const d = bx.getImageData(Math.round(fx * W) - 4, Math.round(0.55 * H) - 4, 8, 8).data; let r = 0, g2 = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g2 += d[i + 1]; b += d[i + 2]; } const n = d.length / 4; return [r / n, g2 / n, b / n]; });
    const rf = [0, 1, 2].map(i => Math.max(150, (ref[0][i] + ref[1][i]) / 2 * 0.985));
    const glass = canvas(W, H), gx = glass.getContext('2d', { willReadFrequently: true });
    const GD = bx.getImageData(0, 0, W, H);
    for (let i = 0; i < GD.data.length; i += 4) for (let k = 0; k < 3; k++) GD.data[i + k] = Math.min(255, GD.data[i + k] * 255 / rf[k]);
    gx.putImageData(GD, 0, 0);
    const S = JAR_PHOTO.silhouette, mk = canvas(W, H), mx = mk.getContext('2d');
    mx.filter = `blur(${Math.max(2, Math.round(W * 0.004))}px)`; mx.fillStyle = '#000';
    mx.beginPath(); mx.roundRect(S.x0 * W, S.y0 * H, (S.x1 - S.x0) * W, (S.y1 - S.y0) * H, [S.rTop * W, S.rTop * W, S.r * W, S.r * W]); mx.fill();
    gx.globalCompositeOperation = 'destination-in'; gx.drawImage(mk, 0, 0);
    { const hx2 = this.hl.getContext('2d'); hx2.globalCompositeOperation = 'destination-in'; hx2.drawImage(mk, 0, 0); hx2.globalCompositeOperation = 'source-over'; }
    // اللي برا الشكل يصير أبيض (شفاف مع multiply)
    gx.globalCompositeOperation = 'destination-over'; gx.fillStyle = '#fff'; gx.fillRect(0, 0, W, H);
    this.glass = glass;
  }

  // المشهد: حيط دافي مع أضواء ناعمة + طاولة خشب، البرطمان قاعد عليها
  buildScene() {
    const cw = this.cw, ch = this.ch, dpr = this.dpr;
    const key = cw + 'x' + ch + 'x' + dpr;
    if (this.sceneKey === key) return this.scene;
    const sc = canvas(Math.round(cw * dpr), Math.round(ch * dpr)), x = sc.getContext('2d');
    x.scale(dpr, dpr);
    const free = ch - 130, yb = free - 0.02 * ch;           // تحت البرطمان (ثابت لكل الأحجام)
    const yh = yb - Math.min(70, ch * 0.13);                 // خط آخر الطاولة
    // الحيط
    const wall = x.createLinearGradient(0, 0, 0, yh);
    wall.addColorStop(0, '#f3e2c0'); wall.addColorStop(1, '#e6c48c');
    x.fillStyle = wall; x.fillRect(0, 0, cw, yh + 2);
    // ضو شباك من فوق اليمين
    const win = x.createRadialGradient(cw * 0.78, ch * 0.05, 0, cw * 0.78, ch * 0.05, Math.max(cw, ch) * 0.7);
    win.addColorStop(0, 'rgba(255,250,235,.85)'); win.addColorStop(1, 'rgba(255,250,235,0)');
    x.fillStyle = win; x.fillRect(0, 0, cw, yh + 2);
    // أضواء مموّهة (بوكيه)
    let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    x.save(); x.filter = `blur(${Math.round(Math.min(cw, ch) * 0.012)}px)`;
    for (let i = 0; i < 16; i++) {
      const r = (0.025 + rnd() * 0.06) * Math.min(cw, ch) * 1.4, px = rnd() * cw, py = rnd() * yh * 0.85;
      x.fillStyle = `rgba(255,${200 + Math.round(rnd() * 40)},${110 + Math.round(rnd() * 60)},${0.12 + rnd() * 0.22})`;
      x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
    }
    x.restore();
    // الطاولة
    const tg = x.createLinearGradient(0, yh, 0, ch);
    tg.addColorStop(0, '#b07a44'); tg.addColorStop(0.5, '#8f5a2c'); tg.addColorStop(1, '#6e4220');
    x.fillStyle = tg; x.fillRect(0, yh, cw, ch - yh);
    if (this.wood) {
      x.save(); x.globalAlpha = 0.85; x.globalCompositeOperation = 'multiply';
      const ww = cw * 1.2, wh = (ch - yh) * 1.0;
      x.drawImage(this.wood, 0, 0, this.wood.width, this.wood.height * 0.35, -cw * 0.1, yh, ww, wh);
      x.restore();
    }
    const edge = x.createLinearGradient(0, yh - 6, 0, yh + 26);
    edge.addColorStop(0, 'rgba(60,30,10,0)'); edge.addColorStop(0.25, 'rgba(60,30,10,.35)'); edge.addColorStop(0.4, 'rgba(255,230,190,.25)'); edge.addColorStop(1, 'rgba(255,230,190,0)');
    x.fillStyle = edge; x.fillRect(0, yh - 6, cw, 32);
    // ضو الشباك على الطاولة
    const tl = x.createRadialGradient(cw * 0.6, yb, 0, cw * 0.6, yb, cw * 0.6);
    tl.addColorStop(0, 'rgba(255,235,200,.28)'); tl.addColorStop(1, 'rgba(255,235,200,0)');
    x.fillStyle = tl; x.fillRect(0, yh, cw, ch - yh);
    this.scene = sc; this.sceneKey = key; this.sceneYb = yb;
    return sc;
  }

  resize() {
    const r = this.container.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cw = r.width; this.ch = r.height; this.dpr = dpr;
    this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
  }

  // تحويل من إحداثيات الصورة لإحداثيات الشاشة
  get fit() {
    // البرطمان (من الغطا للقاع ≈ 70% من ارتفاع الصورة) بياخد معظم المساحة فوق شريط السعر
    const free = this.ch - 130;
    const s = Math.min(free * 0.78 / (0.71 * this.H), this.cw * 0.8 / (0.58 * this.W)) * this.scaleK;
    const ox = this.cw / 2 - JAR_PHOTO.cx * this.W * s;
    const oy = free - 0.02 * this.ch - 0.835 * this.H * s;
    return { s, ox, oy };
  }
  geo() {
    const { s, ox, oy } = this.fit, I = JAR_PHOTO.inner, W = this.W, H = this.H;
    const x0 = ox + I.x0 * W * s, x1 = ox + I.x1 * W * s;
    return { s, ox, oy, x0, x1, cx: (x0 + x1) / 2, rx: (x1 - x0) / 2, top: oy + I.top * H * s, bottom: oy + I.bottom * H * s, floor: oy + I.floor * H * s, ry: (x1 - x0) / 2 * 0.085 };
  }

  bindDrag() {
    let down = null;
    this.cv.addEventListener('pointerdown', e => { down = { x: e.clientX, r: this.rot }; this.dragging = true; this.cv.setPointerCapture(e.pointerId); this.cv.style.cursor = 'grabbing'; });
    this.cv.addEventListener('pointermove', e => { if (!down) return; const nr = down.r + (e.clientX - down.x) * 0.012; this.rotV = (nr - this.rot) * 30; this.rot = nr; });
    const up = () => { down = null; this.dragging = false; this.cv.style.cursor = 'grab'; };
    this.cv.addEventListener('pointerup', up); this.cv.addEventListener('pointercancel', up);
  }

  // ---------- واجهة زي البرطمان الثلاثي الأبعاد ----------
  setLabel(pill, weight) { this.labelText = [pill, weight]; this.labelImg = null; }
  setSize(id) { this.scaleTo = id === 'l' ? 1 : 0.74; }

  setOpen(open, { onDone } = {}) {
    if (this.lidOpen === open && !this.lidAnim) { onDone?.(); return; }
    this.lidOpen = open;
    this.lidAnim = { from: this.lidT, to: open ? 1 : 0, t: 0, dur: open ? 1.1 : 1.3, onDone };
  }

  setHoney(hex) {
    if (!hex) { this.honey = null; this.levelTarget = 0; return; }
    const was = this.honey;
    this.honey = hex;
    const col = honeyRGB(hex);
    if (!was) {
      this.honeyCol = col;
      const go = () => { this.pourT = 0; this.pourDur = 2.6; this.fillFrom = this.level; };
      if (!this.lidOpen) this.setOpen(true, { onDone: go }); else go();
    } else { this.toCol = { from: this.honeyCol, to: col, t: 0 }; this.pourT = 0; this.pourDur = 1.4; this.fillFrom = this.level; }
  }

  baseFill() { return this.honey ? 0.8 : 0; }

  setPortions(type, portions) {
    const kind = KIND[type]; if (!kind) return;
    const want = portions * kind.n;
    const live = this.items.filter(i => i.type === type && !i.leaving);
    let k = 0;
    for (let i = live.length; i < want; i++) this.addItem(type, kind, k++);
    for (let i = live.length - 1; i >= want; i--) { live[i].leaving = true; live[i].t = 0; }
    this.levelTarget = this.targetLevel();
  }
  clearAll() { this.items.forEach(i => { i.leaving = true; i.t = 0; }); this.levelTarget = this.targetLevel(); }

  targetLevel() {
    if (!this.honey) return 0;
    let v = 0; for (const it of this.items) if (!it.leaving) v += it.kind.size * it.kind.size * (it.kind.mode === 'disperse' ? 0.05 : it.kind.mode === 'comb' ? 0.4 : 0.25);
    return Math.min(0.93, this.baseFill() + v * 0.35);
  }

  sprite(type, k) {
    if (this.sprites[type]?.length) return this.sprites[type][k % this.sprites[type].length];
    if (!this.fallback?.[type]) { (this.fallback ||= {})[type] = this.spriteFor ? this.spriteFor(type) : []; }
    const l = this.fallback[type]; return l.length ? l[k % l.length] : null;
  }

  addItem(type, kind, delay) {
    const idx = this.items.filter(i => i.type === type).length;
    // مكان داخل البرطمان: زاوية ونصف قطر (عشان لما يلف البرطمان تلف معه)
    const ang = rand(0, Math.PI * 2), r = Math.sqrt(Math.random()) * 0.78;
    let h;   // ارتفاع من القاع (0..1 من ارتفاع الجوّا)
    if (kind.mode === 'pack') {
      const packed = this.items.filter(i => i.kind.mode === 'pack' && !i.leaving).length;
      h = 0.03 + Math.min(0.55, packed * 0.012) + rand(0, 0.06);
    } else if (kind.mode === 'disperse') h = rand(0.05, 0.75);
    else if (kind.mode === 'float') h = rand(0.3, 0.65);
    else if (kind.mode === 'comb') h = 0.42;
    else h = 0.5;
    const item = {
      type, kind, k: idx, ang, r: kind.mode === 'comb' || kind.mode === 'stick' ? 0.25 : r, h, sprite: null,
      spin: rand(-1, 1) * Math.PI, rot: rand(0, Math.PI * 2), y: -0.6, vy: 0, inHoney: false, t: -delay * 0.12, leaving: false,
      flip: Math.random() < 0.5 ? -1 : 1, sc: rand(0.85, 1.15),
    };
    if (kind.mode === 'stick') { item.rot = rand(-0.25, 0.25); }
    if (kind.mode === 'comb') { item.rot = rand(-0.08, 0.08); }
    this.items.push(item);
  }

  ripple(x, y, a) { this.ripples.push({ x, y, a, t: 0 }); }

  // ---------- الحركة ----------
  update(dt) {
    this.time += dt;
    this.scaleK += (this.scaleTo - this.scaleK) * Math.min(1, dt * 6);
    if (Math.abs(this.rotV) > 0.01 && !this.dragging) { this.rot += this.rotV * dt; this.rotV *= Math.pow(0.04, dt); }
    // الغطا
    const la = this.lidAnim;
    if (la) {
      la.t += dt / la.dur; const k = easeInOut(clamp01(la.t));
      this.lidT = la.from + (la.to - la.from) * k;
      if (la.t >= 1) { this.lidAnim = null; la.onDone?.(); }
    }
    // اللون
    if (this.toCol) { this.toCol.t += dt / 1.2; this.honeyCol = mix(this.toCol.from, this.toCol.to, easeInOut(clamp01(this.toCol.t))); if (this.toCol.t >= 1) this.toCol = null; }
    // الصب
    if (this.pourT >= 0) {
      this.pourT += dt;
      const land = 0.55;                                  // الخيط بيوصل القاع بعد نص ثانية تقريباً
      if (this.pourT > land) {
        const k = clamp01((this.pourT - land) / this.pourDur);
        this.levelTarget = this.targetLevel();
        this.level = Math.max(this.level, this.fillFrom + (this.levelTarget - this.fillFrom) * (0.2 * k + 0.8 * easeInOut(k)));
        if (Math.random() < dt * 8) { const g = this.geo(); this.ripple(this.pourX(), this.levelY(g), 0.6); }
      }
      if (this.pourT > land + this.pourDur + 0.6) this.pourT = -1;
    } else this.level += (this.levelTarget - this.level) * Math.min(1, dt * 2);
    // الإضافات
    const g = this.geo();
    const surf = this.levelY(g);
    for (const it of this.items) {
      it.t += dt;
      if (it.t < 0) continue;
      if (!it.sprite) it.sprite = this.sprite(it.type, it.k);
      const targetY = g.bottom - it.h * (g.bottom - g.top) * (it.kind.mode === 'pack' ? 1 : Math.min(1, this.level / 0.8));
      if (it.leaving) { it.lift = (it.lift || 0) + dt * 1.4; continue; }
      if (it.y === -0.6) it.y = g.top - (g.bottom - g.top) * rand(0.5, 0.9);
      if (!it.inHoney) {
        it.vy += 2600 * g.s * dt * 0.6; it.y += it.vy * dt; it.rot += it.spin * dt;
        if (this.honey && it.y >= surf) { it.inHoney = true; it.vy = Math.min(it.vy, 140 * g.s); this.ripple(this.screenX(it, g), surf, it.kind.mode === 'disperse' ? 0.25 : 1); }
        if (!this.honey && it.y >= targetY) { it.y = targetY; it.vy = -it.vy * 0.25; if (Math.abs(it.vy) < 20) { it.vy = 0; it.inHoney = true; } }
      } else {
        // غوص بطيء بالعسل اللزج
        it.vy += (targetY - it.y) * dt * 3; it.vy *= Math.pow(0.02, dt); it.y += it.vy * dt;
        if (Math.abs(targetY - it.y) < 0.5) it.y = targetY;
        it.spin *= Math.pow(0.05, dt); it.rot += it.spin * dt;
      }
      if (it.kind.mode === 'float' || it.kind.mode === 'disperse') it.y += Math.sin(this.time * 0.6 + it.ang * 3) * 0.02;
    }
    this.items = this.items.filter(it => !(it.leaving && it.lift > 1));
    for (const r of this.ripples) r.t += dt;
    this.ripples = this.ripples.filter(r => r.t < 1.6);
  }

  levelY(g) { return g.bottom - this.level * (g.bottom - g.top); }
  pourX() { const g = this.geo(); return g.cx + g.rx * 0.12 + Math.sin(this.time * 1.7) * g.rx * 0.02; }
  screenX(it, g) { return g.cx + Math.sin(it.ang + this.rot) * it.r * g.rx; }
  depth(it) { return Math.cos(it.ang + this.rot) * it.r; }

  // ---------- الرسم ----------
  draw() {
    const c = this.ctx, dpr = this.dpr, cw = this.cw, ch = this.ch;
    if (!this.base || !cw) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    // خلفية
    c.drawImage(this.buildScene(), 0, 0, cw, ch);
    const g = this.geo(), { s, ox, oy } = g;
    // ظل البرطمان على الطاولة
    const sy = oy + JAR_PHOTO.silhouette.y1 * this.H * s - 2, srx = g.rx * 1.35;
    c.save(); c.translate(g.cx, sy); c.scale(1, 0.16);
    const sh = c.createRadialGradient(0, 0, 0, 0, 0, srx);
    sh.addColorStop(0, 'rgba(40,20,5,.55)'); sh.addColorStop(0.6, 'rgba(40,20,5,.2)'); sh.addColorStop(1, 'rgba(40,20,5,0)');
    c.fillStyle = sh; c.beginPath(); c.arc(0, 0, srx, 0, Math.PI * 2); c.fill(); c.restore();
    // الزجاج: multiply عشان المشهد يبين من ورا البرطمان
    c.save(); c.globalCompositeOperation = 'multiply';
    c.drawImage(this.glass, ox, oy, this.W * s, this.H * s); c.restore();
    // ظهر الملصق (بيبين من ورا الزجاج لما البرطمان يلف)
    this.drawLabel(g, true);

    const surf = this.levelY(g);
    const items = this.items.filter(it => it.t >= 0 && it.sprite).map(it => ({ it, z: this.depth(it) })).sort((a, b) => a.z - b.z);
    const back = items.filter(o => o.z < 0), front = items.filter(o => o.z >= 0);

    // الإضافات اللي ورا
    for (const o of back) this.drawItem(o.it, g, o.z);
    // العسل
    if (this.honey && this.level > 0.002) this.drawHoney(g, surf);
    // الإضافات اللي قدام (بتبين أوضح، بس ملوّنة بالعسل)
    for (const o of front) this.drawItem(o.it, g, o.z, surf);
    // خيط العسل
    if (this.pourT >= 0) this.drawStream(g, surf);
    // لمعات الزجاج الحقيقية فوق كل إشي
    c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.85;
    c.beginPath(); c.rect(g.x0 - g.rx * 0.12, g.top - g.ry * 4, g.rx * 2.24, g.bottom - g.top + g.ry * 8); c.clip();
    c.drawImage(this.hl, ox, oy, this.W * s, this.H * s); c.restore();
    // الملصق
    this.drawLabel(g);
    // الغطا
    this.drawLid(g);
  }

  interiorPath(c, g, topY) {
    // قاع البرطمان الحقيقي على شكل U (الزجاج سميك تحت)، مش مستطيل
    const f = Math.max(topY, g.floor);
    c.beginPath();
    c.moveTo(g.x0, topY);
    c.lineTo(g.x0, f);
    c.ellipse(g.cx, f, g.rx, Math.max(1, g.bottom - f), 0, Math.PI, 0, true);
    c.lineTo(g.x1, topY);
    c.closePath();
  }

  drawHoney(g, surf) {
    const c = this.ctx, col = this.honeyCol;
    const light = mix(col, [255, 246, 205], 0.55), dark = mix(col, [120, 50, 0], 0.15);
    const mid = mix(col, [255, 236, 170], 0.22);
    c.save();
    this.interiorPath(c, g, surf);
    c.clip();
    // لون العسل فوق الزجاج: multiply بيخلي انعكاسات الصورة ظاهرة
    c.globalCompositeOperation = 'multiply';
    const hg = c.createLinearGradient(g.x0, 0, g.x1, 0);
    hg.addColorStop(0, rgba(dark)); hg.addColorStop(0.2, rgba(mid)); hg.addColorStop(0.5, rgba(light)); hg.addColorStop(0.8, rgba(mid)); hg.addColorStop(1, rgba(dark));
    c.fillStyle = hg; c.fillRect(g.x0 - 2, surf - 2, g.rx * 2 + 4, g.bottom - surf + g.ry * 3);
    const vg = c.createLinearGradient(0, surf, 0, g.bottom + g.ry);
    vg.addColorStop(0, 'rgba(255,255,255,0)'); vg.addColorStop(1, rgba(mix(col, [110, 45, 0], 0.3), 0.3));
    c.fillStyle = vg; c.fillRect(g.x0 - 2, surf - 2, g.rx * 2 + 4, g.bottom - surf + g.ry * 3);
    // توهج العسل من جوّا (الضو اللي بيمر فيه)
    c.globalCompositeOperation = 'screen';
    const glow = c.createRadialGradient(g.cx - g.rx * 0.15, g.bottom - (g.bottom - surf) * 0.35, 0, g.cx, g.bottom - (g.bottom - surf) * 0.35, g.rx * 0.9);
    glow.addColorStop(0, rgba(mix(col, [255, 220, 120], 0.6), 0.45)); glow.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = glow; c.fillRect(g.x0, surf, g.rx * 2, g.bottom - surf + g.ry * 2);
    c.restore();
    // سطح العسل
    c.save();
    const ry = g.ry;
    this.interiorPath(c, g, surf - ry * 2); c.clip();
    c.beginPath(); c.ellipse(g.cx, surf, g.rx, ry, 0, 0, Math.PI * 2); c.clip();
    c.globalCompositeOperation = 'multiply';
    const sg = c.createLinearGradient(0, surf - ry, 0, surf + ry);
    sg.addColorStop(0, rgba(mix(col, [255, 240, 190], 0.25))); sg.addColorStop(1, rgba(light));
    c.fillStyle = sg; c.fillRect(g.x0, surf - ry, g.rx * 2, ry * 2);
    c.globalCompositeOperation = 'screen';
    // تموجات
    for (const r of this.ripples) {
      const k = r.t / 1.6; c.strokeStyle = `rgba(255,245,215,${0.45 * (1 - k) * r.a})`; c.lineWidth = 1.5;
      c.beginPath(); c.ellipse(r.x, r.y, 4 + k * g.rx * 0.5 * r.a, (4 + k * g.rx * 0.5 * r.a) * (ry / g.rx), 0, 0, Math.PI * 2); c.stroke();
    }
    // لمعة الحافة اللي ورا (التصاق العسل بالزجاج)
    c.strokeStyle = 'rgba(255,250,230,.55)'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(g.cx, surf, g.rx - 1, ry - 1, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    c.restore();
    // الحافة الأمامية للسطح (منحنى ذهبي)
    c.save(); c.globalCompositeOperation = 'multiply'; c.strokeStyle = rgba(mix(col, [120, 50, 0], 0.3), 0.6); c.lineWidth = 1.5;
    c.beginPath(); c.ellipse(g.cx, surf, g.rx, ry, 0, 0.05, Math.PI - 0.05); c.stroke(); c.restore();
  }

  drawItem(it, g, z, surf) {
    const c = this.ctx, sp = it.sprite; if (!sp) return;
    const x = this.screenX(it, g);
    const depthK = 1 + z * 0.08;                          // اللي قدام أكبر شوي
    const w = g.rx * 2 * it.kind.size * it.sc * depthK;
    const hgt = w * sp.height / sp.width;
    let y = it.y + (it.inHoney ? z * g.ry * 0.9 : 0);    // منظور: اللي قدام أنزل
    if (it.leaving) y -= it.lift * (g.bottom - g.top) * 1.2;
    c.save();
    c.globalAlpha = it.leaving ? clamp01(1 - it.lift) : 1;
    c.translate(x, y); c.rotate(it.rot); c.scale(it.flip, 1);
    if (it.kind.mode === 'stick') c.rotate(Math.PI / 2 * 0.1);
    c.drawImage(sp, -w / 2, -hgt / 2, w, hgt);
    c.restore();
    // صبغة عسل خفيفة على اللي قدام وهي جوّا العسل
    if (surf != null && this.honey && it.inHoney && y > surf) {
      c.save();
      c.translate(x, y); c.rotate(it.rot); c.scale(it.flip, 1);
      c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.2;
      const t2 = this.tint || (this.tint = canvas(64, 64));
      const tx = t2.getContext('2d'); t2.width = sp.width; t2.height = sp.height;
      tx.drawImage(sp, 0, 0); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = rgba(this.honeyCol); tx.fillRect(0, 0, sp.width, sp.height);
      c.drawImage(t2, -w / 2, -hgt / 2, w, hgt);
      c.restore();
    }
  }

  drawStream(g, surf) {
    const c = this.ctx, col = this.honeyCol, k = this.pourT;
    const x = this.pourX();
    const land = 0.55, endAt = land + this.pourDur;
    const top = 0, front = Math.min(surf, (k / land) * (k / land) * surf);
    const back = k > endAt ? Math.min(surf, ((k - endAt) / 0.5) * surf) : top;
    if (front - back < 2) return;
    const wTop = Math.max(2, g.rx * 0.07), wBot = Math.max(1.5, g.rx * 0.028);
    const thin = k > endAt ? clamp01(1 - (k - endAt) * 2) : 1;
    c.save();
    const steps = 30;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const y = back + (front - back) * i / steps, t = y / Math.max(1, surf);
      const sway = Math.sin(this.time * 2.1 - t * 3) * g.rx * 0.012 * t;
      const w = (wTop + (wBot - wTop) * Math.pow(t, 0.5)) * (0.5 + 0.5 * thin);
      pts.push([x + sway, y, w]);
    }
    c.beginPath();
    pts.forEach(([px, py, w], i) => (i ? c.lineTo(px - w / 2, py) : c.moveTo(px - w / 2, py)));
    for (let i = pts.length - 1; i >= 0; i--) c.lineTo(pts[i][0] + pts[i][2] / 2, pts[i][1]);
    c.closePath();
    const sg = c.createLinearGradient(x - wTop, 0, x + wTop, 0);
    sg.addColorStop(0, rgba(mix(col, [90, 30, 0], 0.4), 0.95)); sg.addColorStop(0.35, rgba(mix(col, [255, 230, 150], 0.35), 0.95));
    sg.addColorStop(0.55, rgba(mix(col, [255, 250, 220], 0.6), 0.95)); sg.addColorStop(1, rgba(mix(col, [90, 30, 0], 0.35), 0.95));
    c.fillStyle = sg; c.fill();
    // لفّة العسل على السطح
    if (front >= surf - 1 && thin > 0.2) {
      c.fillStyle = rgba(mix(col, [255, 230, 160], 0.3), 0.9);
      for (let i = 0; i < 3; i++) {
        const a = this.time * 6 + i * 2.1;
        c.beginPath(); c.ellipse(x + Math.cos(a) * wBot * 1.4, surf - 1 - i * 1.2, wBot * 1.6, wBot * 0.7, 0, 0, Math.PI * 2); c.fill();
      }
    }
    c.restore();
  }

  drawLabel(g, back = false) {
    if (!this.labelSrc) return;
    if (!this.labelImg) {
      const src = this.labelSrc(this.labelText[0], this.labelText[1]);
      this.labelImg = src;
    }
    const L = this.labelImg, c = this.ctx, { s, oy } = g;
    const y0 = oy + JAR_PHOTO.label.y0 * this.H * s, y1 = oy + JAR_PHOTO.label.y1 * this.H * s;
    const R = g.rx * 1.035, ry = g.ry * 1.1;
    const strips = Math.round(R * 2 / 2);
    for (let i = 0; i < strips; i++) {
      const u0 = -1 + (2 * i) / strips, u1 = -1 + (2 * (i + 1)) / strips, u = (u0 + u1) / 2;
      const th0 = Math.asin(u), cosT = Math.cos(th0);
      const th = back ? Math.PI - th0 : th0;
      // الملصق ملفوف على نص البرطمان (180°)، والباقي زجاج شفاف
      let ang = th - this.rot; ang = Math.atan2(Math.sin(ang), Math.cos(ang));
      const a = ang / Math.PI + 0.5;
      if (a < 0 || a > 1) continue;
      const sx = Math.min(L.width - 1, Math.floor(a * L.width));
      const sw = Math.max(1, Math.ceil(((Math.asin(Math.min(1, u1)) - Math.asin(Math.max(-1, u0))) / Math.PI) * L.width));
      const dx = g.cx + u0 * R, dw = (u1 - u0) * R + 0.6;
      const dy = y0 + (back ? -cosT : cosT) * ry, dh = y1 - y0;
      if (back) {
        // من ورا بنشوف ضهر الورقة: باهت ومقلوب
        c.globalAlpha = 0.5; c.drawImage(L, sx, 0, Math.min(sw, L.width - sx), L.height, dx, dy, dw, dh);
        c.globalAlpha = 0.45; c.fillStyle = '#f4ead2'; c.fillRect(dx, dy, dw, dh);
        continue;
      }
      c.globalAlpha = 0.97;
      c.drawImage(L, sx, 0, Math.min(sw, L.width - sx), L.height, dx, dy, dw, dh);
      // تظليل الأطراف (الملصق ملفوف)
      c.globalAlpha = 1;
      c.fillStyle = `rgba(60,35,0,${(1 - cosT) * 0.45})`; c.fillRect(dx, dy, dw, dh);
      c.fillStyle = `rgba(255,255,240,${Math.max(0, 0.18 - Math.abs(u + 0.35) * 0.5)})`; c.fillRect(dx, dy, dw, dh);
    }
    c.globalAlpha = 1;
  }

  drawLid(g) {
    const c = this.ctx, { s, ox, oy } = g, t = this.lidT;
    const w = this.lidImg.width * s, h = this.lidImg.height * s;
    const x0 = ox + this.lidPos.x * s, y0 = oy + this.lidPos.y * s;
    // بينشال لفوق ويطلع برا الصورة، وبيلف شوي وهو طالع
    const up = easeOut(clamp01(t * 1.4)) * (y0 + h + 20);
    const side = Math.max(0, t - 0.35) / 0.65 * g.rx * 1.6;
    const turn = Math.sin(t * Math.PI * 3) * 0.02 * (1 - t);
    if (t >= 0.999) return;
    c.save();
    c.translate(x0 + w / 2 + side, y0 + h / 2 - up);
    c.rotate(turn + t * 0.25);
    c.drawImage(this.lidImg, -w / 2, -h / 2, w, h);
    c.restore();
  }

  snapshot() { return this.cv.toDataURL('image/jpeg', 0.9); }
}
