// ===================================================================
//  محرك المجسمات الثلاثية الأبعاد — نسخة واقعية
//  برطمان بيي هاوس الحقيقي: زجاج مستقيم، غطاء أبيض مسنن، ملصق أصفر
//  عسل شفاف بانكسار ضوء حقيقي، إضافات تغوص ببطء (لزوجة)، فقاعات، تموج
// ===================================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp01 = t => Math.min(1, Math.max(0, t));
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeIn = t => t * t;
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// مقاسات البرطمانات (الوحدة ≈ 4.2 سم)
export const JAR_SIZES = {
  l: { R: 1.0, H: 3.45 },   // 1 كغم
  m: { R: 0.8, H: 2.5 },    // 500 غم
};
const WALL = 0.035, BASE = 0.13;

function dims(R, H) {
  const Ri = R - WALL;
  const shoulder = H - 0.42 * R;
  const neckR = R * 0.9;
  const fillMax = shoulder - 0.06;
  return { R, H, Ri, shoulder, neckR, fillMax, fill: BASE + (fillMax - BASE) * 0.9,
    capR: neckR + 0.045, capH: 0.36 * R, labelH: 0.45 * H, labelY: 0.47 * H };
}

// ---------------------------------------------------------------
//  الملصق — نسخة من ملصق بيي هاوس الأصفر
// ---------------------------------------------------------------
function hexPath(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 3 * i + Math.PI / 6;
    i ? ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)) : ctx.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  ctx.closePath();
}

// صورة الملصق (للبرطمان المصوّر)
export function labelCanvas(pill, weight) { return makeLabelTexture(pill, weight).image; }

export function drawBeeLogo(ctx, cx, cy, s, ink = '#1d1408') {
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(d * 34, -18, 30, 18, d * -0.35, 0, Math.PI * 2); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(0, -44, 13, 0, Math.PI * 2); ctx.fill();
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * 5, -55); ctx.quadraticCurveTo(d * 10, -72, d * 20, -74); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(0, 6, 24, 40, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 6, 24, 40, 0, 0, Math.PI * 2); ctx.clip();
  for (let y = -22; y <= 34; y += 14) ctx.fillRect(-30, y, 60, 7);
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(-6, 44); ctx.lineTo(0, 58); ctx.lineTo(6, 44); ctx.fill();
  ctx.restore();
}

const labelCache = new Map();
function makeLabelTexture(pill = 'العسل الطبيعي', weight = '') {
  const key = pill + '|' + weight;
  if (labelCache.has(key)) return labelCache.get(key);
  const W = 2048, Hh = 512;
  const c = document.createElement('canvas'); c.width = W; c.height = Hh;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, Hh);
  g.addColorStop(0, '#fbc523'); g.addColorStop(1, '#f6b912');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
  // نقش الخلايا بالزاوية
  ctx.strokeStyle = 'rgba(160,100,0,.35)'; ctx.lineWidth = 4;
  const cells = [[0, 0], [1, 0], [0.5, 0.86], [1.5, 0.86], [0, 1.72], [2, 0], [1, 1.72]];
  for (const [i, j] of cells) { hexPath(ctx, 720 + i * 52, 70 + j * 52, 30); ctx.stroke(); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const cx = W / 2;
  // بيت [نحلة] النحل
  drawBeeLogo(ctx, cx, 128, 0.55);
  ctx.fillStyle = '#1d1408';
  ctx.font = '700 40px "Tajawal", sans-serif';
  ctx.fillText('بيت', cx + 95, 132);
  ctx.fillText('النحل', cx - 105, 132);
  // BEE HOUSE
  ctx.font = '900 100px "Tajawal", "Arial Black", sans-serif';
  ctx.fillText('BEE HOUSE', cx, 262);
  // الشريط الأسود
  ctx.direction = 'rtl';
  ctx.font = '700 50px "Tajawal", sans-serif';
  const tw = Math.max(320, ctx.measureText(pill).width + 90);
  ctx.fillStyle = '#16100a';
  ctx.beginPath(); ctx.roundRect(cx - tw / 2, 340, tw, 80, 40); ctx.fill();
  ctx.fillStyle = '#fbc523';
  ctx.fillText(pill, cx, 383);
  // الجوانب: معلومات المنتج
  ctx.fillStyle = 'rgba(29,20,8,.85)';
  ctx.font = '700 34px "Tajawal", sans-serif';
  for (const x of [cx - 720, cx + 720]) {
    ctx.fillText('عسل طبيعي 100%', x, 200);
    ctx.font = '500 28px "Tajawal", sans-serif';
    ctx.fillText('من منحل العائلة · بدون إضافات', x, 252);
    if (weight) ctx.fillText(`الوزن الصافي: ${weight}`, x, 300);
    ctx.font = '700 34px "Tajawal", sans-serif';
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  labelCache.set(key, tex);
  return tex;
}

// ---------------------------------------------------------------
//  المواد
// ---------------------------------------------------------------
// زجاج: شفاف بالنص، أوضح عالأطراف (فرينل) + انعكاسات
function makeGlassMaterial() {
  const m = new THREE.MeshPhysicalMaterial({
    color: '#f2faf4', metalness: 0, roughness: 0.02, transparent: true, depthWrite: false,
    side: THREE.DoubleSide, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.8, specularIntensity: 1,
  });
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      float fres = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);
      float spec = dot(totalSpecular, vec3(0.333));
      diffuseColor.a = clamp(0.035 + fres * 0.6 + spec * 1.4, 0.0, 0.92);
      outgoingLight += vec3(0.85, 0.95, 0.9) * fres * 0.08;
      #include <opaque_fragment>`);
  };
  return m;
}

function honeyLook(hex) {
  const c = new THREE.Color(hex);
  const hsl = {}; c.getHSL(hsl);
  // لون العسل الحقيقي: ذهبي شفاف، يغمق شوي مع السماكة بدون ما يحمرّ
  // (اللون اللي بيمر فيه الضو ذهبي-كهرماني، مش برتقالي محمر)
  const atten = new THREE.Color().setHSL(Math.min(0.13, hsl.h + 0.025), Math.min(1, hsl.s * 1.05), Math.min(0.62, hsl.l + 0.12));
  return {
    color: new THREE.Color('#fff4d6').lerp(c, 0.42),
    atten,
    dist: 1.25 + hsl.l * 1.8,
  };
}

// خيط العسل وبقعة العسل: طبقة رفيعة لونها ذهبي لامع
function makeThinHoneyMaterial(hex) {
  const c = new THREE.Color(hex);
  return new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.04, metalness: 0, transmission: 0.45, thickness: 0.3, ior: 1.47,
    attenuationColor: c, attenuationDistance: 0.25, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.4 });
}

function makeHoneyMaterial(hex, thickness = 1.8) {
  const h = honeyLook(hex);
  return new THREE.MeshPhysicalMaterial({
    color: h.color, metalness: 0, roughness: 0.015, transmission: 1, thickness, ior: 1.47,
    attenuationColor: h.atten, attenuationDistance: h.dist, specularIntensity: 1,
    clearcoat: 0.5, clearcoatRoughness: 0.08, envMapIntensity: 1.2,
  });
}

function woodTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d9b47e'; ctx.fillRect(0, 0, 64, 512);
  for (let i = 0; i < 70; i++) {
    ctx.strokeStyle = `rgba(${130 + Math.random() * 40},${90 + Math.random() * 30},50,${0.08 + Math.random() * 0.15})`;
    ctx.lineWidth = 1 + Math.random() * 2;
    const x = Math.random() * 64;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x + 6, 170, x - 6, 340, x + 3, 512); ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// ---------------------------------------------------------------
//  الإضافات (بأحجام حقيقية نسبةً للبرطمان)
// ---------------------------------------------------------------
function bumpy(geo, amount, f = 1) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 23 * f) * Math.cos(v.y * 19 * f) * Math.sin(v.z * 17 * f + v.x * 7);
    v.multiplyScalar(1 + n * amount);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

// ---------------------------------------------------------------
//  ملمس طبيعي للإضافات: لون متفاوت + مسام + عروق، مع خريطة نتوءات
//  (بدل الألوان المسطحة اللي بتخلي المكسرات تبين بلاستيك)
// ---------------------------------------------------------------
function organicTex({ base, dark, light, grain = 0, grainDir = 'v', pores = 0, blotch = 0, blotchColor, size = 256 }) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
  // تفاوت لون ناعم (بقع كبيرة شفافة)
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * size, y = Math.random() * size, r = rand(10, 50);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const col = Math.random() < 0.5 ? dark : light;
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = rand(0.08, 0.22); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // بقع قشرة (زي القشرة البنفسجية على الفستق)
  for (let i = 0; i < blotch; i++) {
    const x = Math.random() * size, y = Math.random() * size;
    ctx.globalAlpha = rand(0.35, 0.7); ctx.fillStyle = blotchColor;
    ctx.beginPath(); ctx.ellipse(x, y, rand(8, 30), rand(5, 18), rand(0, 3), 0, Math.PI * 2); ctx.fill();
  }
  // عروق/أخاديد طولية
  ctx.lineCap = 'round';
  for (let i = 0; i < grain; i++) {
    ctx.globalAlpha = rand(0.12, 0.4); ctx.strokeStyle = dark; ctx.lineWidth = rand(0.6, 2.4);
    const a = Math.random() * size, w = rand(-14, 14);
    ctx.beginPath();
    if (grainDir === 'v') { ctx.moveTo(a, 0); ctx.bezierCurveTo(a + w, size * 0.33, a - w, size * 0.66, a + w * 0.5, size); }
    else if (grainDir === 'h') { ctx.moveTo(0, a); ctx.bezierCurveTo(size * 0.33, a + w, size * 0.66, a - w, size, a + w * 0.5); }
    else { // تجاعيد متعرجة (الجوز)
      let x = Math.random() * size, y = Math.random() * size; ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += rand(-22, 22); y += rand(-22, 22); ctx.lineTo(x, y); }
    }
    ctx.stroke();
  }
  // مسام صغيرة
  for (let i = 0; i < pores; i++) {
    ctx.globalAlpha = rand(0.15, 0.45); ctx.fillStyle = Math.random() < 0.8 ? dark : light;
    ctx.beginPath(); ctx.ellipse(Math.random() * size, Math.random() * size, rand(0.5, 1.8), rand(0.5, 1.4), 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // خريطة النتوءات: نسخة رمادية (الغامق = محفور)
  const b = document.createElement('canvas'); b.width = b.height = size;
  const bx = b.getContext('2d'), img = ctx.getImageData(0, 0, size, size), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const l = Math.min(255, (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * 1.35); d[i] = d[i + 1] = d[i + 2] = l; }
  bx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(b);
  for (const t of [map, bump]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; }
  return { map, bumpMap: bump };
}

const GEO = {}, MAT = {};
const std = (color, rough = 0.6, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });

function initIngredientAssets() {
  if (GEO.almond) return;
  // لوز: بيضاوي مدبب مع خطوط قشرة
  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    pts.push(new THREE.Vector2(Math.pow(Math.sin(t * Math.PI), 0.75) * 0.13 * (1 - t * 0.3), (t - 0.5) * 0.5));
  }
  GEO.almond = new THREE.LatheGeometry(pts, 24); GEO.almond.scale(1, 1, 0.55); bumpy(GEO.almond, 0.025, 3);
  // نصف جوزة: فصوص متعرجة
  GEO.walnut = new THREE.SphereGeometry(0.22, 32, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  { const p = GEO.walnut.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i);
      const lobe = Math.abs(Math.sin(Math.atan2(v.z, v.x) * 2)) * 0.18 + Math.sin(v.x * 40) * Math.cos(v.z * 38) * 0.06;
      v.multiplyScalar(1 + lobe); v.y *= 0.7; p.setXYZ(i, v.x, v.y, v.z); }
    GEO.walnut.computeVertexNormals(); }
  GEO.hazelnut = new THREE.SphereGeometry(0.16, 28, 20); GEO.hazelnut.scale(1, 1.1, 1);
  { const p = GEO.hazelnut.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0.1) p.setY(i, y + (y - 0.1) * 0.6); } GEO.hazelnut.computeVertexNormals(); }
  GEO.hazelCap = new THREE.SphereGeometry(0.163, 28, 8, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38);
  GEO.pistachio = new THREE.SphereGeometry(0.1, 20, 14); GEO.pistachio.scale(0.75, 1.45, 0.7); bumpy(GEO.pistachio, 0.03, 2);
  GEO.cashew = new THREE.TorusGeometry(0.14, 0.075, 16, 28, Math.PI * 1.05); bumpy(GEO.cashew, 0.03, 2);
  GEO.pollen = new THREE.IcosahedronGeometry(0.028, 1); bumpy(GEO.pollen, 0.15, 8);
  GEO.royaljelly = bumpy(new THREE.SphereGeometry(0.15, 28, 20), 0.08, 1.2); GEO.royaljelly.scale(1, 0.6, 1);
  GEO.propolis = bumpy(new THREE.DodecahedronGeometry(0.11, 1), 0.28, 2);
  // عود قرفة: لفّة حلزونية
  { const shape = new THREE.Shape();
    for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 3.2, r = 0.06 + i / 60 * 0.055;
      i ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    for (let i = 60; i >= 0; i--) { const a = i / 60 * Math.PI * 3.2, r = 0.06 + i / 60 * 0.055 - 0.018;
      shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    GEO.cinnamon = new THREE.ExtrudeGeometry(shape, { depth: 1.5, bevelEnabled: false, curveSegments: 4 });
    GEO.cinnamon.translate(0, 0, -0.75); GEO.cinnamon.rotateX(Math.PI / 2); }
  GEO.sesame = new THREE.SphereGeometry(0.036, 10, 8); GEO.sesame.scale(1, 0.4, 0.62);
  // شمع الشهد
  GEO.combCell = new THREE.CylinderGeometry(0.085, 0.085, 0.36, 6, 1, true); GEO.combCell.rotateX(Math.PI / 2);
  GEO.combCap = new THREE.CircleGeometry(0.082, 6); GEO.combCap.rotateZ(Math.PI / 6);

  // ألوان وملمس مأخوذين من صور حقيقية للمكسرات
  const tex = (o, bs) => ({ ...organicTex(o), bumpScale: bs });
  MAT.almond = std('#ffffff', 0.68, tex({ base: '#9c5a2c', dark: '#5a2d12', light: '#c7864a', grain: 90, grainDir: 'v', pores: 500 }, 1.6));
  MAT.walnut = std('#ffffff', 0.85, tex({ base: '#b98650', dark: '#5c3416', light: '#e0b47a', grain: 120, grainDir: 'x', pores: 200 }, 3));
  MAT.hazelnut = std('#ffffff', 0.4, { ...tex({ base: '#7d4019', dark: '#3e1d08', light: '#a8642f', grain: 40, grainDir: 'v', pores: 120 }, 0.8), envMapIntensity: 0.9 });
  MAT.hazelCap = std('#ffffff', 0.92, tex({ base: '#c9a06a', dark: '#8a6338', light: '#e3c697', grain: 30, grainDir: 'h', pores: 600 }, 2));
  MAT.pistachio = std('#ffffff', 0.6, tex({ base: '#93ad3e', dark: '#5f7a22', light: '#c2d36a', blotch: 14, blotchColor: '#7a4757', pores: 300 }, 1));
  MAT.cashew = std('#ffffff', 0.55, tex({ base: '#ead2a0', dark: '#c49d61', light: '#f8ead0', pores: 350 }, 0.7));
  MAT.pollen = ['#f0a91a', '#e07d17', '#d9b92a', '#a9561a', '#c99a22', '#8f7a2a'].map(c => std(c, 0.95, { bumpMap: organicTex({ base: c, dark: '#5a3300', light: '#ffe08a', pores: 900 }).bumpMap, bumpScale: 3 }));
  MAT.royaljelly = new THREE.MeshPhysicalMaterial({ color: '#f5ecd5', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.6, sheenColor: '#fff6dd', transmission: 0.25, thickness: 0.2 });
  MAT.propolis = std('#ffffff', 0.5, tex({ base: '#4a2a12', dark: '#1e0f05', light: '#8a5a22', blotch: 10, blotchColor: '#6b4a1a', pores: 400 }, 3));
  MAT.cinnamon = std('#ffffff', 0.88, { ...tex({ base: '#93512a', dark: '#5a2b10', light: '#b8743f', grain: 140, grainDir: 'h', pores: 300 }, 2), side: THREE.DoubleSide });
  MAT.sesame = std('#ffffff', 0.6, tex({ base: '#e8cf9c', dark: '#b8915a', light: '#f8ecd0', pores: 200 }, 0.5));
  MAT.comb = new THREE.MeshPhysicalMaterial({ color: '#f0bf46', roughness: 0.38, side: THREE.DoubleSide, clearcoat: 0.6, sheen: 0.3 });
  MAT.combCap = new THREE.MeshPhysicalMaterial({ color: '#f5d685', roughness: 0.32, clearcoat: 0.8, side: THREE.DoubleSide });
  MAT.bubble = new THREE.MeshPhysicalMaterial({ color: '#fff3d2', roughness: 0, metalness: 0.1, clearcoat: 1, envMapIntensity: 2.5 });
}

// قطعة شهد: خلايا سداسية مغلقة بالشمع من الجهتين
function buildComb(cols, rows) {
  initIngredientAssets();
  const g = new THREE.Group();
  const n = cols * rows;
  const walls = new THREE.InstancedMesh(GEO.combCell, MAT.comb, n);
  const caps = new THREE.InstancedMesh(GEO.combCap, MAT.combCap, n * 2);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  let k = 0, kc = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    p.set((c - (cols - 1) / 2) * 0.148 + (r % 2) * 0.074, (r - (rows - 1) / 2) * 0.128, 0);
    walls.setMatrixAt(k++, m.compose(p, q, s));
    for (const z of [0.16, -0.16]) {
      const pc = p.clone(); pc.z = z + rand(-0.012, 0.012);
      const qc = new THREE.Quaternion().setFromEuler(new THREE.Euler(z < 0 ? Math.PI : 0, 0, 0));
      caps.setMatrixAt(kc++, m.compose(pc, qc, s));
    }
  }
  walls.castShadow = caps.castShadow = true;
  g.add(walls, caps);
  return g;
}

const PIECES = {
  //           عدد القطع لكل حصة، نصف القطر، طريقة الترتيب
  almond:     { n: 5,  r: 0.2,  mode: 'pack' },
  walnut:     { n: 3,  r: 0.25, mode: 'pack' },
  hazelnut:   { n: 5,  r: 0.17, mode: 'pack' },
  pistachio:  { n: 7,  r: 0.14, mode: 'pack' },
  cashew:     { n: 4,  r: 0.19, mode: 'pack' },
  propolis:   { n: 5,  r: 0.12, mode: 'pack' },
  royaljelly: { n: 3,  r: 0.15, mode: 'float' },
  pollen:     { n: 55, r: 0.03, mode: 'disperse' },
  sesame:     { n: 70, r: 0.03, mode: 'disperse' },
  comb:       { n: 1,  r: 0.5,  mode: 'comb' },
  cinnamon:   { n: 1,  r: 0.12, mode: 'stick' },
};

function buildPiece(type) {
  initIngredientAssets();
  let obj;
  switch (type) {
    case 'hazelnut':
      obj = new THREE.Group();
      obj.add(new THREE.Mesh(GEO.hazelnut, MAT.hazelnut), new THREE.Mesh(GEO.hazelCap, MAT.hazelCap));
      break;
    case 'pollen':
      obj = new THREE.Mesh(GEO.pollen, MAT.pollen[(Math.random() * MAT.pollen.length) | 0]);
      obj.scale.setScalar(rand(0.7, 1.35));
      break;
    case 'comb':
      obj = buildComb(6, 12);
      break;
    default:
      obj = new THREE.Mesh(GEO[type], MAT[type]);
      if (type !== 'sesame') obj.scale.setScalar(rand(0.88, 1.12));
  }
  obj.traverse(o => { if (o.isMesh) o.castShadow = true; });
  obj.userData.type = type;
  return obj;
}

// ---------------------------------------------------------------
//  سطح العسل: قرص قطبي يتموّج عند سقوط أي إضافة
// ---------------------------------------------------------------
function polarDisc(rings = 22, segs = 80) {
  const pos = [0, 0, 0], idx = [];
  for (let r = 1; r <= rings; r++) {
    const rr = r / rings;
    for (let s = 0; s < segs; s++) { const a = s / segs * Math.PI * 2; pos.push(Math.cos(a) * rr, 0, Math.sin(a) * rr); }
  }
  for (let s = 0; s < segs; s++) idx.push(0, 1 + ((s + 1) % segs), 1 + s);
  for (let r = 1; r < rings; r++) {
    const a0 = 1 + (r - 1) * segs, a1 = 1 + r * segs;
    for (let s = 0; s < segs; s++) { const s1 = (s + 1) % segs; idx.push(a0 + s, a0 + s1, a1 + s, a0 + s1, a1 + s1, a1 + s); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.userData.base = Float32Array.from(pos);
  g.userData.rings = rings; g.userData.segs = segs;
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------
//  البرطمان
// ---------------------------------------------------------------
// ---------------------------------------------------------------
//  مجسم المرطبان من هيقسفيلد (صورة → ثري دي): زجاج + ملصق + غطاء ذهبي
//  منقسم لجسم وغطاء عشان الغطاء ينفتح ويتسكّر، والزجاج بصير شفاف بالشيدر
// ---------------------------------------------------------------
export const JAR_MODEL_URL = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3Msgs0Tx7dUC0RxgojNQhBXl7Ye/a13b1480-0469-4f82-9310-1b9725d76d5a.glb';
let jarModelPromise;
export function loadJarModel(url = JAR_MODEL_URL) {
  return jarModelPromise ||= (async () => {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const gltf = await new GLTFLoader().loadAsync(url);
    let mesh; gltf.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
    if (!mesh) throw new Error('no mesh');
    const g = mesh.geometry, pos = g.attributes.position, idx = g.index;
    g.computeBoundingBox();
    const bb = g.boundingBox, top = bb.max.y, bottom = bb.min.y;
    // الغطاء الذهبي = آخر ~15% من الطول
    const split = bottom + (top - bottom) * 0.872;
    const body = [], lid = [];
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2);
      const y = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3;
      (y > split ? lid : body).push(a, b, c);
    }
    const part = list => {
      const pg = new THREE.BufferGeometry();
      for (const [k, v] of Object.entries(g.attributes)) pg.setAttribute(k, v);
      pg.setIndex(list); return pg;
    };
    let R = 0;
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (y < split) R = Math.max(R, Math.hypot(pos.getX(i), pos.getZ(i))); }
    const map = mesh.material.map;
    if (map) map.colorSpace = THREE.SRGBColorSpace;
    return { body: part(body), lid: part(lid), map, bottom, split, top, R };
  })().catch(e => { jarModelPromise = null; throw e; });
}

function makeModelGlass(map, side) {
  const m = new THREE.MeshPhysicalMaterial({
    map, metalness: 0, roughness: 0.06, transparent: true, depthWrite: false, side,
    clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6, specularIntensity: 1,
  });
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        float mx = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
        float mn = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
        float sat = (mx - mn) / (mx + 0.004);
        // الزجاج بالتكستشر أبيض/رمادي بدون لون، الملصق كريمي/ذهبي
        float glassK = (1.0 - smoothstep(0.07, 0.16, sat)) * smoothstep(0.55, 0.8, mx);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.98, 0.96), glassK);`)
      .replace('#include <opaque_fragment>', `
        float fres = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);
        float spec = dot(totalSpecular, vec3(0.333));
        float glassA = clamp(0.04 + fres * 0.55 + spec * 1.3, 0.0, 0.9);
        diffuseColor.a = mix(1.0, glassA, glassK);
        outgoingLight += vec3(0.85, 0.95, 0.9) * fres * 0.08 * glassK;
        #include <opaque_fragment>`);
  };
  return m;
}

export class HoneyJar extends THREE.Group {
  constructor({ honey = '#d98d1a', size = 'l', pill = 'العسل الطبيعي', weight, open = false } = {}) {
    super();
    this.anims = [];
    this.pieces = {};
    this.waves = [];
    this.bubbles = [];
    this.time = 0;
    this.sizeId = size;
    const S = JAR_SIZES[size];
    this.d = dims(S.R, S.H);
    this.level = this.levelTarget = honey ? this.d.fill : BASE + 0.001;   // بدون عسل = برطمان فاضي
    this.hm = new Float32Array(12 * 12);   // خريطة ارتفاعات لترتيب المكسرات من القاع

    this.glassMat = makeGlassMaterial();
    this.glass = new THREE.Mesh(new THREE.BufferGeometry(), this.glassMat);
    this.glass.renderOrder = 10;
    this.threads = new THREE.Mesh(new THREE.BufferGeometry(), this.glassMat);
    this.threads.renderOrder = 10;

    this.honeyMat = makeHoneyMaterial(honey || '#d98d1a');
    this.honeySide = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 96, 1, true).translate(0, 0.5, 0), this.honeyMat);
    this.surface = new THREE.Mesh(polarDisc(), this.honeyMat);
    this.honeySide.castShadow = true;
    this.hasHoney = !!honey;
    this.honeySide.visible = this.surface.visible = this.hasHoney;

    this.labelMat = new THREE.MeshStandardMaterial({ map: makeLabelTexture(pill, weight), roughness: 0.55 });
    this.label = new THREE.Mesh(new THREE.BufferGeometry(), this.labelMat);
    this.labelBack = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#f1dfa6', roughness: 0.8, side: THREE.BackSide }));

    // تيار الصب: خيط عسل نازل من ملعقة عسل خشبية، بيرفع وبيتمايل وبيلتف لما يوصل السطح
    this.streamMat = makeThinHoneyMaterial(honey || '#d98d1a');
    const sg = new THREE.CylinderGeometry(1, 1, 1, 18, 60, true).translate(0, -0.5, 0);
    sg.userData.base = Float32Array.from(sg.attributes.position.array);
    this.stream = new THREE.Mesh(sg, this.streamMat);
    this.stream.frustumCulled = false;
    this.stream.visible = false;
    this.dipper = makeHoneyDipper(this.streamMat);
    this.dipper.visible = false;
    this.coil = makeHoneyCoil(this.streamMat);
    this.coil.visible = false;

    // الغطاء
    this.capMat = new THREE.MeshPhysicalMaterial({ color: '#fbfbf8', roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.4, sheen: 0.2 });
    this.cap = new THREE.Mesh(new THREE.BufferGeometry(), this.capMat);
    this.cap.castShadow = true;

    this.add(this.glass, this.threads, this.honeySide, this.surface, this.label, this.labelBack, this.stream, this.dipper, this.coil, this.cap);
    this.open = open;
    this.applyDims(this.d);
    this.placeCap(open ? 1 : 0);
  }

  // ---------- بناء الأشكال حسب المقاس ----------
  applyDims(d) {
    const { R, H, Ri, shoulder, neckR } = d;
    const W = WALL;
    const pts = [
      [0, 0], [R - 0.07, 0], [R - 0.015, 0.02], [R, 0.08], [R, shoulder],
      [R - 0.02, shoulder + 0.12 * R], [neckR + 0.03, H - 0.24 * R], [neckR, H - 0.16 * R], [neckR, H - 0.01], [neckR - 0.012, H],
      [neckR - W, H], [neckR - W, H - 0.16 * R], [neckR + 0.03 - W, H - 0.24 * R], [R - 0.02 - W, shoulder + 0.12 * R],
      [Ri, shoulder], [Ri, BASE + 0.05], [Ri - 0.05, BASE], [0, BASE],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    this.glass.geometry.dispose();
    this.glass.geometry = new THREE.LatheGeometry(pts, 96);
    // أسنان القلاووز على العنق
    const t1 = new THREE.TorusGeometry(neckR + 0.006, 0.014, 8, 96).rotateX(Math.PI / 2).rotateZ(0.025).translate(0, H - 0.07 * R, 0);
    const t2 = new THREE.TorusGeometry(neckR + 0.006, 0.014, 8, 96).rotateX(Math.PI / 2).rotateZ(-0.02).translate(0, H - 0.13 * R, 0);
    const merged = mergeGeos([t1, t2]);
    this.threads.geometry.dispose(); this.threads.geometry = merged;

    this.honeySide.scale.set(Ri - 0.004, 1, Ri - 0.004);
    this.honeySide.position.y = BASE;
    this.surface.scale.set(Ri - 0.004, 1, Ri - 0.004);

    const lg = new THREE.CylinderGeometry(R + 0.004, R + 0.004, d.labelH, 128, 1, true, -Math.PI, Math.PI * 2);
    this.label.geometry.dispose(); this.label.geometry = lg;
    this.label.position.y = d.labelY;
    this.labelBack.geometry.dispose();
    this.labelBack.geometry = new THREE.CylinderGeometry(R + 0.002, R + 0.002, d.labelH * 0.995, 96, 1, true);
    this.labelBack.position.y = d.labelY;

    // غطاء بلاستيك أبيض مسنن
    const { capR, capH } = d;
    const cp = [
      [0, capH], [capR - 0.07, capH], [capR - 0.02, capH - 0.015], [capR, capH - 0.06], [capR, 0.03], [capR - 0.012, 0],
      [capR - 0.03, 0], [capR - 0.03, capH - 0.04], [0, capH - 0.04],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const capGeo = new THREE.LatheGeometry(cp, 240);
    const p = capGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = p.getY(i), r = Math.hypot(x, z);
      if (r > capR - 0.004 && y > 0.04 && y < capH - 0.07) {
        const a = Math.atan2(z, x), k = 1 + (Math.sin(a * 110) > 0 ? 0.006 : -0.004);
        p.setXYZ(i, x * k, y, z * k);
      }
    }
    capGeo.computeVertexNormals();
    this.cap.geometry.dispose(); this.cap.geometry = capGeo;
    this.d = d;
    if (this.model) this.fitModel(d);
  }

  // نلبّس البرطمان مجسم هيقسفيلد بدل الزجاج والملصق والغطاء المرسومين
  useModel(model) {
    this.model = model;
    this.glass.visible = this.threads.visible = this.label.visible = this.labelBack.visible = false;
    this.capMat.visible = false;
    this.mBack = new THREE.Mesh(model.body, makeModelGlass(model.map, THREE.BackSide));
    this.mFront = new THREE.Mesh(model.body, makeModelGlass(model.map, THREE.FrontSide));
    this.mBack.renderOrder = 9; this.mFront.renderOrder = 10;
    this.mLid = new THREE.Mesh(model.lid, new THREE.MeshStandardMaterial({ map: model.map, metalness: 0.45, roughness: 0.32, envMapIntensity: 1.3 }));
    this.mLid.castShadow = true;
    this.add(this.mBack, this.mFront);
    this.cap.add(this.mLid);
    this.fitModel(this.d);
    this.placeCap(this.open ? 1 : 0);
    return this;
  }

  fitModel(d) {
    const m = this.model;
    const sx = (d.R + 0.012) / m.R, sy = d.H / (m.split - m.bottom);
    for (const o of [this.mBack, this.mFront]) { o.scale.set(sx, sy, sx); o.position.y = -m.bottom * sy; }
    this.mLid.scale.set(sx, sy, sx);
    this.mLid.position.y = -m.split * sy;
  }

  setLabel(pill, weight) {
    this.labelMat.map = makeLabelTexture(pill, weight);
    this.labelMat.needsUpdate = true;
  }

  // 0 = مسكّر على البرطمان، 1 = مفتوح وموضوع جنبه على الطاولة
  capPose(t) {
    const d = this.d;
    return {
      closed: new THREE.Vector3(0, this.model ? d.H : d.H - d.capH * 0.62, 0),
      open: new THREE.Vector3(d.R + d.capR * 0.55, 0, -d.R * 1.25),
    };
  }
  placeCap(t) {
    const { closed, open } = this.capPose();
    this.cap.position.copy(t ? open : closed);
    this.cap.rotation.set(0, t ? 0.7 : 0, 0);
  }

  // فتح/تسكير بحركة لفّ حقيقية
  setOpen(open, { animate = true, onDone } = {}) {
    if (this.open === open) { onDone?.(); return; }
    this.open = open;
    if (!animate) { this.placeCap(open ? 1 : 0); onDone?.(); return; }
    const { closed, open: onTable } = this.capPose();
    const above = closed.clone().setY(this.d.H + 0.55);
    const from = this.cap.position.clone(), fromRy = this.cap.rotation.y;
    const turns = Math.PI * 4;
    this.tween(1.6, t => {
      if (!open) {
        if (t < 0.55) {   // يطير من الطاولة لفوق البرطمان
          const k = easeInOut(t / 0.55);
          this.cap.position.lerpVectors(from, above, k);
          this.cap.position.y += Math.sin(k * Math.PI) * 0.6;
          this.cap.rotation.y = THREE.MathUtils.lerp(fromRy, 0, k);
        } else {          // ينزل وهو يلف
          const k = easeOut((t - 0.55) / 0.45);
          this.cap.position.lerpVectors(above, closed, k);
          this.cap.rotation.y = -turns * k;
        }
      } else {
        if (t < 0.45) {
          const k = easeInOut(t / 0.45);
          this.cap.position.lerpVectors(closed, above, k);
          this.cap.rotation.y = turns * k;
        } else {
          const k = easeInOut((t - 0.45) / 0.55);
          this.cap.position.lerpVectors(above, onTable, k);
          this.cap.position.y += Math.sin(k * Math.PI) * 0.6;
          this.cap.rotation.y = turns + k * 0.7;
        }
      }
    }, () => { this.cap.rotation.y %= Math.PI * 2; onDone?.(); });
  }

  // ---------- تغيير الحجم (500 غم ↔ 1 كغم) ----------
  setSize(id, { animate = true } = {}) {
    if (id === this.sizeId) return;
    const from = this.d, to = dims(JAR_SIZES[id].R, JAR_SIZES[id].H);
    this.sizeId = id;
    const capWasOpen = this.open;
    const all = Object.values(this.pieces).flat();
    const homes = all.map(p => p.userData.home.clone());
    const run = k => {
      const d = dims(THREE.MathUtils.lerp(from.R, to.R, k), THREE.MathUtils.lerp(from.H, to.H, k));
      const sx = (d.Ri) / from.Ri, sy = (d.fill - BASE) / (from.fill - BASE);
      all.forEach((p, i) => {
        const h = homes[i];
        p.userData.home.set(h.x * sx, BASE + (h.y - BASE) * sy, h.z * sx);
        if (p.userData.settled) p.position.copy(p.userData.home);
      });
      this.applyDims(d);
      this.level = this.levelTarget = this.targetLevel(d);
      this.placeCap(capWasOpen ? 1 : 0);
    };
    if (!animate) { run(1); this.rebuildHeightmap(); return; }
    this.tween(0.7, t => run(easeInOut(t)), () => this.rebuildHeightmap());
  }

  // مستوى العسل المطلوب: فاضي لو ما في عسل، وإلا مليان + إزاحة الإضافات
  targetLevel(d = this.d) { return this.hasHoney ? d.fill + this.extraLevel(d) : BASE + 0.001; }

  extraLevel(d = this.d) {
    // ارتفاع العسل يزيد شوي مع حجم الإضافات (إزاحة حقيقية)
    let v = 0;
    for (const [type, list] of Object.entries(this.pieces)) {
      const r = PIECES[type].r;
      v += list.filter(p => !p.userData.leaving).length * (4 / 3) * Math.PI * r * r * r * (type === 'comb' ? 0.25 : 0.55);
    }
    return Math.min(d.fillMax - d.fill, v / (Math.PI * d.Ri * d.Ri));
  }

  // ---------- العسل ----------
  setHoney(hex, { animate = true } = {}) {
    if (!hex) { this.hasHoney = false; this.honeySide.visible = this.surface.visible = false; this.level = this.levelTarget = BASE + 0.001; return; }
    const wasEmpty = !this.hasHoney;
    this.hasHoney = true; this.honeySide.visible = this.surface.visible = true;
    const to = honeyLook(hex);
    if (wasEmpty && animate) {
      // برطمان فاضي: نلوّن العسل ونصبّه من فوق لحد ما يتعبّى
      this.setHoney(hex, { animate: false });
      this.fillFromEmpty(2.4);
      return;
    }
    if (!animate) {
      this.honeyMat.color.copy(to.color); this.honeyMat.attenuationColor.copy(to.atten); this.honeyMat.attenuationDistance = to.dist;
      this.streamMat.color.set(hex); this.streamMat.attenuationColor.set(hex);
      return;
    }
    const c0 = this.honeyMat.color.clone(), a0 = this.honeyMat.attenuationColor.clone(), d0 = this.honeyMat.attenuationDistance;
    // خيط العسل الجديد بلونه الجديد مباشرة
    this.streamMat.color.set(hex); this.streamMat.attenuationColor.set(hex);
    this.pour(1.6);
    this.tween(1.4, t => {
      const k = easeInOut(t);
      this.honeyMat.color.copy(c0).lerp(to.color, k);
      this.honeyMat.attenuationColor.copy(a0).lerp(to.atten, k);
      this.honeyMat.attenuationDistance = THREE.MathUtils.lerp(d0, to.dist, k);
    }, null, 0.2);
  }

  // صب العسل: ملعقة العسل بتنزل فوق البرطمان وبتلف ببطء، والعسل بينزل منها خيط رفيع
  // (بيرفع كل ما نزل بسبب الجاذبية)، وبيعمل لفّة صغيرة على السطح قبل ما يذوب فيه
  pour(duration = 1.5, { x = 0.1, z = 0.06, forever = false } = {}) {
    const s = this.stream, dip = this.dipper, coil = this.coil;
    const tipY = () => this.d.H + 0.42;
    const away = new THREE.Vector3(x + 1.6, this.d.H + 2.6, z - 0.4);
    const cont = !!this.pourAt;                             // صب شغّال → نكمل من غير ما الملعقة تطلع وترجع
    const inT = cont ? 0.0001 : 0.45, outT = 0.5;            // ثواني دخول وطلوع الملعقة
    if (forever) duration = Infinity;
    const total = duration + inT + outT;
    const id = this.pourId = (this.pourId || 0) + 1;
    s.visible = dip.visible = true;
    this.pourAt = { x, z, on: false };
    this.tween(total, (t, el) => {
      if (id !== this.pourId) return true;                 // صب أحدث أخذ مكانه
      const flow = el - inT + (cont ? 5 : 0);               // وقت سيلان العسل
      const tip = new THREE.Vector3(x, tipY(), z);
      // حركة الملعقة
      const kin = easeOut(clamp01(el / inT)), kout = easeIn(clamp01((el - inT - duration) / outT));
      dip.position.lerpVectors(away, tip, kin).lerp(away, kout);
      dip.rotation.z = 0.32 + (1 - kin) * 0.5 + kout * 0.5;
      dip.children[0].rotation.y = this.time * 1.6;        // لفّ بطيء زي ما بنعمل بالإيد
      dip.visible = el < total - 0.02;
      // الخيط: الطرف السفلي بينزل بتسارع، والعلوي بيلحقه آخر الصب
      const fall = Math.max(0, flow), endK = Math.max(0, flow - (cont ? 5 : 0) - duration);
      const span = tip.y - this.level;
      const front = Math.min(span, 0.5 * 9 * fall * fall + 0.6 * fall);
      const back = Math.min(span, 0.5 * 9 * endK * endK);
      const len = front - back;
      s.visible = flow > 0 && len > 0.005;
      if (s.visible) this.shapeStream(dip.position, len, back, span, clamp01(1 - endK * 3));
      const touching = front >= span - 0.001 && back < span - 0.02;
      this.pourAt.on = touching;
      coil.visible = touching;
      if (touching) {
        coil.position.set(x, this.level + 0.004, z);
        coil.rotation.y -= 0.12;
        const w = clamp01(1 - endK * 4);
        coil.scale.set(w, 0.6 + Math.sin(this.time * 7) * 0.15, w);
        if (Math.random() < 0.06) this.wave(x, z, 0.008);
      }
    }, () => { if (id === this.pourId) { s.visible = dip.visible = coil.visible = false; this.pourAt = null; } });
  }

  // شكل خيط العسل: أعرض فوق ورفيع تحت، بيتمايل شوي، وبيتمدد عند السطح
  shapeStream(top, len, gap, span, thick) {
    const g = this.stream.geometry, pos = g.attributes.position, base = g.userData.base;
    const r0 = 0.03 * (0.35 + 0.65 * thick);
    const t = this.time;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3], by = base[i * 3 + 1], bz = base[i * 3 + 2];
      const s = -by;                                        // 0 فوق → 1 تحت
      const dist = gap + s * len;                           // المسافة من طرف الملعقة
      let r = r0 * Math.pow(1 + dist * 5, -0.28);
      if (dist < 0.06) r *= 1 + (0.06 - dist) * 14;         // بداية الخيط ملزقة بالملعقة
      const nearSurf = span - dist;
      if (nearSurf < 0.05) r *= 1 + (0.05 - nearSurf) * 30; // بيفرش عند السطح
      const sway = Math.min(1, dist / 1.2);
      const ox = Math.sin(t * 1.9 - dist * 3.2) * 0.022 * sway * (1 - Math.max(0, 1 - nearSurf * 6));
      const oz = Math.cos(t * 1.4 - dist * 2.6) * 0.016 * sway * (1 - Math.max(0, 1 - nearSurf * 6));
      pos.setXYZ(i, bx * r + ox, -dist, bz * r + oz);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    this.stream.position.copy(top);
  }

  fillFromEmpty(duration = 2.2, onDone) {
    const target = this.targetLevel();
    this.level = this.levelTarget = BASE + 0.02;
    this.pour(duration + 0.3);
    // العسل بيبلش يعلى لما يوصل الخيط للقاع، وبيعلى بشكل منتظم (زي الصب الحقيقي)
    this.tween(duration, t => { this.level = this.levelTarget = BASE + 0.02 + (target - BASE - 0.02) * (0.15 * t + 0.85 * easeInOut(t)); },
      () => setTimeout(() => onDone?.(), 400), 0.85);
  }

  wave(x, z, a) { this.waves.push({ x, z, a, t: 0 }); }

  // ---------- الإضافات ----------
  rebuildHeightmap() {
    this.hm.fill(0);
    for (const [type, list] of Object.entries(this.pieces)) {
      if (PIECES[type].mode !== 'pack') continue;
      for (const p of list) if (!p.userData.leaving) this.raise(p.userData.home.x, p.userData.home.z, PIECES[type].r, p.userData.home.y - BASE + PIECES[type].r * 0.55);
    }
  }
  cell(i, j) { const n = 12, Ri = this.d.Ri; return [((i + 0.5) / n * 2 - 1) * Ri, ((j + 0.5) / n * 2 - 1) * Ri]; }
  hAt(x, z, r) {
    let h = 0;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) {
      const [cx, cz] = this.cell(i, j);
      if (Math.hypot(cx - x, cz - z) < r * 0.9) h = Math.max(h, this.hm[i * 12 + j]);
    }
    return h;
  }
  raise(x, z, r, top) {
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) {
      const [cx, cz] = this.cell(i, j);
      if (Math.hypot(cx - x, cz - z) < r * 1.05) this.hm[i * 12 + j] = Math.max(this.hm[i * 12 + j], top);
    }
  }

  targetFor(type) {
    const { r, mode } = PIECES[type];
    const d = this.d, maxR = d.Ri - r * 0.85;
    const rot = new THREE.Euler(rand(0, 6.28), rand(0, 6.28), rand(0, 6.28));
    let pos;
    if (mode === 'pack') {
      let best = null;
      for (let k = 0; k < 10; k++) {
        const a = rand(0, Math.PI * 2), dd = Math.sqrt(Math.random()) * maxR;
        const x = Math.cos(a) * dd, z = Math.sin(a) * dd, h = this.hAt(x, z, r);
        if (!best || h < best.h) best = { x, z, h };
      }
      const y = Math.min(best.h + r * 0.6, d.fillMax - BASE - r);
      this.raise(best.x, best.z, r, y + r * 0.55);
      pos = new THREE.Vector3(best.x, BASE + y, best.z);
      if (type === 'walnut') rot.set(rand(-0.6, 0.6) + (Math.random() < 0.5 ? Math.PI : 0), rand(0, 6.28), rand(-0.5, 0.5));
    } else if (mode === 'disperse') {
      const a = rand(0, Math.PI * 2), dd = Math.sqrt(Math.random()) * maxR;
      const low = type === 'pollen' && Math.random() < 0.3;
      pos = new THREE.Vector3(Math.cos(a) * dd, low ? BASE + rand(0.02, 0.2) : rand(BASE + 0.1, this.level - 0.05), Math.sin(a) * dd);
    } else if (mode === 'float') {
      const a = rand(0, Math.PI * 2), dd = Math.sqrt(Math.random()) * maxR * 0.8;
      pos = new THREE.Vector3(Math.cos(a) * dd, rand(BASE + (d.fill - BASE) * 0.35, d.fill - 0.25), Math.sin(a) * dd);
      rot.set(rand(-0.3, 0.3), rand(0, 6.28), rand(-0.3, 0.3));
    } else if (mode === 'comb') {
      const n = (this.pieces.comb?.length || 0);
      pos = new THREE.Vector3((n % 2 ? 0.25 : -0.2) * d.Ri, BASE + (d.fill - BASE) * 0.52, -0.25 * d.Ri + n * 0.12);
      rot.set(rand(-0.06, 0.06), rand(-0.35, 0.35), rand(-0.05, 0.05));
    } else { // stick
      const a = rand(0, Math.PI * 2);
      pos = new THREE.Vector3(Math.cos(a) * d.Ri * 0.35, BASE + 0.62, Math.sin(a) * d.Ri * 0.35);
      rot.set(Math.sin(a) * 0.32, rand(0, 6.28), -Math.cos(a) * 0.32);
    }
    return { pos, rot };
  }

  setPortions(type, portions, { animate = true } = {}) {
    const want = portions * PIECES[type].n;
    const list = (this.pieces[type] ||= []);
    const live = () => list.filter(p => !p.userData.leaving);
    let added = 0;
    while (live().length < want) {
      const p = buildPiece(type);
      const { pos, rot } = this.targetFor(type);
      if (type === 'comb') p.scale.setScalar(Math.min(1, (this.d.fill - BASE) * 0.85 / 1.54));
      if (type === 'cinnamon') p.scale.y = Math.min(1, (this.d.fill - BASE + 0.25) / 1.5);
      p.userData.home = pos; p.userData.rot = rot; p.userData.phase = Math.random() * 6.28;
      this.add(p); list.push(p);
      if (animate) this.dropIn(p, added++ * (PIECES[type].n > 20 ? 0.025 : 0.14));
      else { p.position.copy(pos); p.rotation.copy(rot); p.userData.settled = true; }
    }
    let removed = 0;
    while (live().length > want) {
      const p = live().pop();
      p.userData.leaving = true;
      if (animate) this.liftOut(p, removed++ * 0.03); else { this.remove(p); list.splice(list.indexOf(p), 1); }
    }
    if (removed) this.rebuildHeightmap();
    if (!animate) this.level = this.levelTarget = this.targetLevel();
  }

  // برطمان مليان حبوب لقاح (بدون عسل)
  fillGranules() {
    initIngredientAssets();
    const d = this.d, top = d.fill + 0.05, step = 0.056, pts = [];
    for (let y = BASE + 0.03; y < top; y += step * 0.86) {
      const ring = d.Ri - 0.03;
      const n = Math.floor(2 * Math.PI * ring / step);
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + y * 7; pts.push([Math.cos(a) * ring, y, Math.sin(a) * ring]); }
    }
    for (let r = 0; r < d.Ri - 0.06; r += step) {
      const n = Math.max(1, Math.floor(2 * Math.PI * r / step));
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; pts.push([Math.cos(a) * r, top - rand(0, 0.03), Math.sin(a) * r]); }
    }
    const mats = MAT.pollen, groups = mats.map(() => []);
    pts.forEach(p => groups[(Math.random() * mats.length) | 0].push(p));
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    groups.forEach((list, gi) => {
      const im = new THREE.InstancedMesh(GEO.pollen, mats[gi], list.length);
      list.forEach(([x, y, z], i) => {
        q.setFromEuler(new THREE.Euler(rand(0, 6), rand(0, 6), rand(0, 6)));
        sc.setScalar(rand(0.8, 1.35));
        im.setMatrixAt(i, m.compose(v.set(x + rand(-0.01, 0.01), y + rand(-0.01, 0.01), z + rand(-0.01, 0.01)), q, sc));
      });
      this.add(im);
    });
    const core = new THREE.Mesh(new THREE.CylinderGeometry(d.Ri - 0.06, d.Ri - 0.06, top - BASE - 0.04, 48), std('#c98b22', 0.9));
    core.position.y = BASE + (top - BASE) / 2 - 0.02;
    this.add(core);
  }

  clearAll(animate = true) { for (const t of Object.keys(this.pieces)) this.setPortions(t, 0, { animate }); }

  dropIn(p, delay = 0) {
    const d = this.d, home = p.userData.home, rot = p.userData.rot;
    const { r } = PIECES[p.userData.type];
    const start = new THREE.Vector3(rand(-0.4, 0.4) * d.neckR, d.H + rand(1.2, 2.0), rand(-0.4, 0.4) * d.neckR);
    const spin = new THREE.Vector3(rand(-6, 6), rand(-6, 6), rand(-6, 6));
    const qEnd = new THREE.Quaternion().setFromEuler(rot);
    p.position.copy(start); p.visible = false; p.userData.settled = false;
    const g = 14;
    let entry = null, entryT = 0, sinkDur = 1, lastEl = 0;
    const isSmall = r < 0.05;
    this.tween(12, (t, el) => {
      p.visible = true;
      const dt = el - lastEl; lastEl = el;
      if (!entry) {
        // سقوط حر
        const y = start.y - 0.5 * g * el * el;
        const k = clamp01(el / 0.5);
        p.position.set(THREE.MathUtils.lerp(start.x, home.x * 0.5, k), y, THREE.MathUtils.lerp(start.z, home.z * 0.5, k));
        p.rotation.x += spin.x * dt; p.rotation.y += spin.y * dt; p.rotation.z += spin.z * dt;
        if (y <= this.level) {
          entry = p.position.clone(); entryT = el;
          sinkDur = (isSmall ? 2.2 : 1.6) + Math.max(0, entry.y - home.y) * (isSmall ? 1.4 : 0.9);
          if (this.hasHoney) {
            this.wave(entry.x, entry.z, isSmall ? 0.006 : Math.min(0.05, r * 0.22));
            if (!isSmall) this.spawnBubbles(entry, r);
          }
          this.levelTarget = this.targetLevel();
        }
      } else {
        // غوص بطيء داخل العسل اللزج
        const k = clamp01((el - entryT) / sinkDur);
        const e = 1 - Math.pow(1 - k, 2.2);
        p.position.lerpVectors(entry, home, e);
        p.position.x += Math.sin(k * Math.PI) * 0.03 * Math.sin(p.userData.phase);
        const damp = Math.exp(-(el - entryT) * 6);
        p.rotation.x += spin.x * dt * damp; p.rotation.y += spin.y * dt * damp; p.rotation.z += spin.z * dt * damp;
        p.quaternion.slerp(qEnd, clamp01(k * k) * 0.08);
        if (k >= 1) { p.quaternion.copy(qEnd); p.userData.settled = true; return true; }
      }
    }, null, delay);
  }

  spawnBubbles(at, r) {
    const n = 2 + ((Math.random() * 3) | 0);
    for (let i = 0; i < n; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(rand(0.012, 0.028), 10, 8), MAT.bubble);
      b.position.set(at.x + rand(-r, r) * 0.5, at.y - rand(0.05, 0.25), at.z + rand(-r, r) * 0.5);
      b.userData.v = rand(0.05, 0.12);
      b.userData.life = 0;
      this.add(b); this.bubbles.push(b);
    }
  }

  liftOut(p, delay = 0) {
    p.userData.settled = false;
    const from = p.position.clone(), s0 = p.scale.clone();
    const up = this.d.H + 1.4;
    this.tween(0.9, t => {
      const k = easeInOut(t);
      p.position.set(from.x * (1 - k), THREE.MathUtils.lerp(from.y, up, k), from.z * (1 - k));
      p.scale.copy(s0).multiplyScalar(Math.max(0.001, 1 - Math.max(0, t - 0.6) / 0.4));
      if (t > 0.3 && !p.userData.exited && this.hasHoney && p.position.y > this.level) {
        p.userData.exited = true; this.wave(p.position.x, p.position.z, 0.02);
        this.levelTarget = this.targetLevel();
      }
    }, () => {
      this.remove(p);
      const list = this.pieces[p.userData.type];
      list.splice(list.indexOf(p), 1);
      this.levelTarget = this.targetLevel();
    }, delay);
  }

  // ---------- الحلقة ----------
  tween(duration, fn, done, delay = 0) { this.anims.push({ duration, fn, done, el: -delay }); }

  updateSurface(dt) {
    const g = this.surface.geometry, pos = g.attributes.position, base = g.userData.base;
    const rings = g.userData.rings, segs = g.userData.segs, Ri = this.d.Ri;
    for (const w of this.waves) w.t += dt;
    this.waves = this.waves.filter(w => w.t < 2.6);
    const pour = this.pourAt;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3], bz = base[i * 3 + 2];
      const x = bx * Ri, z = bz * Ri;
      const ring = i === 0 ? 0 : Math.floor((i - 1) / segs) + 1;
      let y = ring === rings ? 0.035 : ring === rings - 1 ? 0.012 : 0;   // التصاق العسل بالزجاج
      for (const w of this.waves) {
        const dd = Math.hypot(x - w.x, z - w.z), decay = Math.exp(-w.t * 2.2);
        y += w.a * decay * (-1.4 * Math.exp(-dd * dd / 0.03) * Math.exp(-w.t * 5)
          + 0.55 * Math.sin(16 * (dd - 0.55 * w.t)) * Math.exp(-Math.pow(dd - 0.55 * w.t, 2) / 0.05));
      }
      if (pour) { const dd = Math.hypot(x - pour.x, z - pour.z); y += 0.03 * Math.exp(-dd * dd / 0.006); }
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
  }

  update(dt) {
    this.time += dt;
    for (let i = this.anims.length - 1; i >= 0; i--) {
      const a = this.anims[i];
      a.el += dt;
      if (a.el < 0) continue;
      const t = Math.min(1, a.el / a.duration);
      const stop = a.fn(t, a.el);
      if (t >= 1 || stop === true) { this.anims.splice(i, 1); a.done && a.done(); }
    }
    // مستوى العسل يتحرك بنعومة
    this.level += (this.levelTarget - this.level) * Math.min(1, dt * 2.5);
    this.honeySide.scale.y = Math.max(0.001, this.level - BASE);
    this.surface.position.y = this.level;
    if (this.waves.length || this.pourAt || this.surfaceDirty !== this.d.Ri) { this.updateSurface(dt); this.surfaceDirty = this.d.Ri; }
    // فقاعات تطلع ببطء
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.userData.life += dt;
      b.position.y += b.userData.v * dt * Math.min(1, b.userData.life);
      if (b.position.y > this.level - 0.02 || b.userData.life > 14) {
        this.wave(b.position.x, b.position.z, 0.004);
        this.remove(b); b.geometry.dispose(); this.bubbles.splice(i, 1);
      }
    }
    // حركة خفيفة جداً للإضافات (العسل ثقيل)
    for (const list of Object.values(this.pieces)) for (const p of list) {
      if (!p.userData.settled || PIECES[p.userData.type].mode === 'pack') continue;
      p.position.y = p.userData.home.y + Math.sin(this.time * 0.5 + p.userData.phase) * 0.006;
    }
  }
}

function mergeGeos(geos) {
  let total = 0; for (const g of geos) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), idx = [];
  let off = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array, off * 3); nor.set(g.attributes.normal.array, off * 3);
    const gi = g.index.array; for (let i = 0; i < gi.length; i++) idx.push(gi[i] + off);
    off += g.attributes.position.count; g.dispose();
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  m.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  m.setIndex(idx);
  return m;
}

// ---------------------------------------------------------------
//  إكسسوارات المشهد: ملعقة عسل خشبية، قطعة شهد، بركة عسل
// ---------------------------------------------------------------
// ملعقة عسل مغطاية عسل (للصب داخل البرطمان)
function makeHoneyDipper(honeyMat) {
  const group = new THREE.Group();
  const spin = new THREE.Group();
  const wood = makeDipper();
  spin.add(wood);
  const head = 0.62, pts = [];
  for (let i = 0; i <= 40; i++) {
    const y = i / 40 * head;
    const groove = 0.13 + 0.035 * Math.pow(Math.abs(Math.sin(y / head * Math.PI * 5)), 0.6);
    // طبقة العسل أسمك تحت (بتنزل بالجاذبية)
    const coat = 0.02 + 0.03 * (1 - y / head);
    pts.push(new THREE.Vector2(Math.max(0.001, groove * Math.sin(Math.min(1, i / 6) * Math.PI / 2) + coat), y));
  }
  pts.unshift(new THREE.Vector2(0.001, -0.07), new THREE.Vector2(0.05, -0.05));
  const coatMesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), honeyMat);
  spin.add(coatMesh);
  group.add(spin);
  group.scale.setScalar(0.6);
  return group;
}

// لفّة العسل اللي بتتكوّم على السطح مكان ما الخيط بيوقع
function makeHoneyCoil(mat) {
  const pts = [];
  for (let k = 0; k <= 80; k++) {
    const f = k / 80, a = f * Math.PI * 2 * 2.3;
    const r = 0.028 + 0.012 * Math.sin(f * Math.PI);
    pts.push(new THREE.Vector3(Math.cos(a) * r, f * 0.035, Math.sin(a) * r));
  }
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.011, 8), mat);
}

export function makeDipper() {
  const pts = [];
  const head = 0.62;
  for (let i = 0; i <= 60; i++) {
    const y = i / 60 * head;
    const groove = 0.13 + 0.035 * Math.pow(Math.abs(Math.sin(y / head * Math.PI * 5)), 0.6);
    pts.push(new THREE.Vector2(i === 0 ? 0.0 : groove * Math.sin(Math.min(1, i / 6) * Math.PI / 2), y));
  }
  pts.push(new THREE.Vector2(0.06, head + 0.06), new THREE.Vector2(0.045, head + 0.25), new THREE.Vector2(0.05, 2.4),
    new THREE.Vector2(0.065, 2.5), new THREE.Vector2(0.05, 2.62), new THREE.Vector2(0, 2.64));
  const tex = woodTexture();
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, color: '#f0d3a2' }));
  m.castShadow = true;
  return m;
}

export function makeCombSlab() {
  const g = buildComb(9, 7);
  g.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  return g;
}

export function makePuddle(hex, w = 0.7, l = 0.45) {
  const geo = new THREE.SphereGeometry(1, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const k = 1 + Math.sin(a * 3) * 0.12 + Math.cos(a * 5) * 0.07;
    p.setXYZ(i, p.getX(i) * w * k, p.getY(i) * 0.03, p.getZ(i) * l * k);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, makeThinHoneyMaterial(hex));
}

// ---------------------------------------------------------------
//  النحلة (ألوان وحجم أقرب للحقيقة)
// ---------------------------------------------------------------
function makeStripeTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, '#2a1a0c'); g.addColorStop(0.3, '#d99a22'); g.addColorStop(1, '#c9871a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#21150a';
  for (let i = 0; i < 4; i++) ctx.fillRect(34 + i * 52, 0, 22, 64);
  for (let i = 0; i < 900; i++) { ctx.fillStyle = `rgba(255,230,170,${Math.random() * 0.12})`; ctx.fillRect(Math.random() * 256, Math.random() * 64, 1, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
let stripeTex;
export class Bee extends THREE.Group {
  constructor(opts = {}) {
    super();
    stripeTex ||= makeStripeTexture();
    const abd = new THREE.SphereGeometry(0.16, 24, 16); abd.scale(1.5, 1, 1);
    const uv = abd.attributes.uv, pos = abd.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - (pos.getX(i) / 0.48 + 0.5), uv.getY(i));
    const abdomen = new THREE.Mesh(abd, new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.75 }));
    abdomen.position.x = -0.12;
    const fuzz = new THREE.MeshStandardMaterial({ color: '#a8701e', roughness: 1 });
    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), fuzz); thorax.position.x = 0.14;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), std('#1d1209', 0.5)); head.position.x = 0.29;
    this.add(abdomen, thorax, head);
    const eye = std('#0b0705', 0.15);
    for (const z of [-0.055, 0.055]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), eye); e.scale.set(0.7, 1.2, 0.6); e.position.set(0.31, 0.02, z); this.add(e); }
    const legM = std('#1d1209', 0.7);
    for (const z of [-0.06, 0.06]) for (const x of [0.06, 0.14, 0.22]) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.2, 5), legM);
      l.position.set(x, -0.12, z * 1.4); l.rotation.set(z > 0 ? 0.5 : -0.5, 0, 0.3); this.add(l);
    }
    const wingGeo = new THREE.CircleGeometry(0.22, 24); wingGeo.scale(1, 0.45, 1); wingGeo.rotateX(-Math.PI / 2); wingGeo.translate(-0.05, 0, 0.2);
    const wingMat = new THREE.MeshPhysicalMaterial({ color: '#fdfbf2', transparent: true, opacity: 0.32, roughness: 0.15, iridescence: 0.6, side: THREE.DoubleSide, depthWrite: false });
    this.wings = [];
    for (const s of [1, -1]) { const w = new THREE.Mesh(wingGeo, wingMat); w.position.set(0.12, 0.1, 0); w.scale.z = s; this.add(w); this.wings.push(w); }
    this.traverse(o => { if (o.isMesh && o.material !== wingMat) o.castShadow = true; });
    this.scale.setScalar(opts.scale || 0.6);
    this.phase = Math.random() * 10;
    this.speed = rand(0.25, 0.45);
    this.center = opts.center || new THREE.Vector3(0, 0, 0);
    this.radius = opts.radius || rand(2.3, 3.0);
    this.height = rand(1.0, 3.6);
    this.dir = Math.random() < 0.5 ? 1 : -1;
    this._p = new THREE.Vector3(); this._n = new THREE.Vector3();
  }
  pathAt(t, out) {
    const a = (t * this.speed + this.phase) * this.dir;
    return out.set(
      this.center.x + Math.cos(a) * this.radius + Math.sin(t * 1.9 + this.phase) * 0.25,
      this.height + Math.sin(t * 1.3 + this.phase) * 0.4 + Math.sin(t * 5.1) * 0.05,
      this.center.z + Math.sin(a) * this.radius * 0.7 + Math.cos(t * 1.7) * 0.2);
  }
  update(t) {
    this.pathAt(t, this._p); this.pathAt(t + 0.05, this._n);
    this.position.copy(this._p);
    this.lookAt(this._n);
    this.rotateY(-Math.PI / 2);
    const flap = Math.sin(t * 90 + this.phase) * 0.6;
    this.wings[0].rotation.x = flap; this.wings[1].rotation.x = -flap;
  }
}

// ---------------------------------------------------------------
//  استوديو تصوير: خلفية منحنية + إضاءة ناعمة (زي صور المنتجات)
// ---------------------------------------------------------------
function makeCyclorama(color) {
  const geo = new THREE.PlaneGeometry(40, 1, 1, 60);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const s = p.getY(i) + 0.5;               // 0..1 على طول الخلفية
    const L = s * 22;                        // طول المسار
    let y, z;
    const front = 9, curveR = 3.5;
    if (L < front) { y = 0; z = 9 - L; }
    else if (L < front + curveR * Math.PI / 2) { const a = (L - front) / curveR; y = curveR - Math.cos(a) * curveR; z = -Math.sin(a) * curveR; }
    else { y = curveR + (L - front - curveR * Math.PI / 2); z = -curveR; }
    p.setXYZ(i, p.getX(i), y, z - 1.5);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  return m;
}

// لوح تقديم خشبي حقيقي (صورة خشب حقيقية) تحت البرطمان
let woodMaps;
function makeBoard(w = 4.4, d = 3.0, t = 0.14) {
  if (!woodMaps) {
    const L = new THREE.TextureLoader();
    woodMaps = ['diffuse', 'bump', 'roughness'].map(n => {
      const tx = L.load(`assets/textures/wood_${n}.jpg`);
      tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(0.22, 0.44); tx.anisotropy = 8;
      if (n === 'diffuse') tx.colorSpace = THREE.SRGBColorSpace;
      return tx;
    });
  }
  const shape = new THREE.Shape(), r = 0.35;
  shape.moveTo(-w / 2 + r, -d / 2);
  shape.lineTo(w / 2 - r, -d / 2); shape.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
  shape.lineTo(w / 2, d / 2 - r); shape.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);
  shape.lineTo(-w / 2 + r, d / 2); shape.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);
  shape.lineTo(-w / 2, -d / 2 + r); shape.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: t - 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.03, bevelSegments: 4, curveSegments: 10 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, -t + 0.02, 0);
  const [map, bumpMap, roughnessMap] = woodMaps;
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 1.5, roughnessMap, roughness: 0.85, color: '#e8d2b4' }));
  m.receiveShadow = true; m.castShadow = true;
  return m;
}

// إضاءة محيطة من صورة HDR حقيقية (انعكاسات طبيعية على الزجاج والعسل)
let hdrPromise;
function loadStudioHDR() {
  return (hdrPromise ||= new RGBELoader().loadAsync('assets/textures/studio.hdr').catch(() => null));
}

export class JarViewer {
  constructor(container, {
    controls = true, autoRotate = false, bees = 0, camera = [0, 2.6, 8.5], target = [0, 1.55, 0],
    backdrop = '#ecd3a8', fov = 30, beeCenter, beeRadius, board = false, hdri = false,
  } = {}) {
    this.container = container;
    const renderer = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.VSMShadowMap;
    container.appendChild(renderer.domElement);

    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color(backdrop);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.02).texture;
    scene.environmentIntensity = 0.9;
    const cyc = makeCyclorama(backdrop);
    scene.add(cyc);
    if (board) {
      // لوح خشب تحته، والخلفية تنزل بسماكته
      const b = makeBoard(); b.position.set(0.45, 0, -0.25); scene.add(b);
      cyc.position.y = -0.14;
    }
    if (hdri) loadStudioHDR().then(hdr => {
      if (!hdr) return;
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      scene.environment = pmrem.fromEquirectangular(hdr).texture;
      scene.environmentIntensity = 0.75;
      scene.environmentRotation.y = 2.2;
    });

    this.camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
    this.camera.position.set(...camera);

    // إضاءة استوديو: ضوء رئيسي ناعم + ضوء خلفي يخلي العسل يلمع
    const key = new THREE.DirectionalLight('#fff1db', 2.4);
    key.position.set(-5, 8, 6); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -3, near: 1, far: 30 });
    key.shadow.radius = 14; key.shadow.blurSamples = 20; key.shadow.bias = -0.0004;
    scene.add(key);
    const back = new THREE.SpotLight('#ffd58a', 60, 20, 0.6, 0.9, 1.6);
    back.position.set(1.5, 5, -6); back.target.position.set(0, 1.4, 0);
    scene.add(back, back.target);
    const wallGlow = new THREE.SpotLight('#fff0cf', 40, 18, 0.45, 1, 1.5);
    wallGlow.position.set(0, 4, 4); wallGlow.target.position.set(0, 2.2, -5);
    scene.add(wallGlow, wallGlow.target);
    scene.add(new THREE.HemisphereLight('#fff6e6', '#b98a4a', 0.55));

    this.jars = [];
    this.bees = [];
    for (let i = 0; i < bees; i++) {
      const b = new Bee({ center: beeCenter, radius: beeRadius ? rand(beeRadius[0], beeRadius[1]) : undefined });
      scene.add(b); this.bees.push(b);
    }

    if (controls) {
      const c = this.controls = new OrbitControls(this.camera, renderer.domElement);
      c.target.set(...target);
      c.enableDamping = true; c.enablePan = false;
      c.minDistance = 4.5; c.maxDistance = 12;
      c.minPolarAngle = 0.5; c.maxPolarAngle = Math.PI / 2 - 0.06;
      c.minAzimuthAngle = -1.2; c.maxAzimuthAngle = 1.2;
      c.autoRotate = autoRotate; c.autoRotateSpeed = 0.8;
      c.update();
    } else this.camera.lookAt(...target);

    this.clock = new THREE.Clock();
    this.resize();
    new ResizeObserver(() => this.resize()).observe(container);
    this.visible = true;
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; }).observe(container);
    renderer.setAnimationLoop(() => this.frame());
  }

  addJar(jar) { this.jars.push(jar); this.scene.add(jar); return jar; }
  get jar() { return this.jars[0]; }

  snapshot() {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/jpeg', 0.9);
  }

  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.zoom = Math.min(1, (w / h) / 0.8);
    this.camera.updateProjectionMatrix();
  }

  frame() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (!this.visible) return;
    const t = this.clock.elapsedTime;
    for (const j of this.jars) j.update(dt);
    for (const b of this.bees) b.update(t);
    this.onFrame?.(dt, t);
    this.controls?.update();
    this.renderer.render(this.scene, this.camera);
  }
}

// ---------------------------------------------------------------
//  صور المنتجات: "تصوير" كل برطمان بالاستوديو
// ---------------------------------------------------------------
let studio;
export async function renderJarImage(cfg, pill) {
  if (!studio) {
    const holder = document.createElement('div');
    holder.style.cssText = 'position:fixed;left:-9999px;top:0;width:500px;height:550px;';
    document.body.appendChild(holder);
    studio = new JarViewer(holder, { controls: false, camera: [1.1, 2.4, 8.2] });
    studio.renderer.setAnimationLoop(null);
    studio.renderer.setPixelRatio(1.4);
    studio.renderer.setSize(500, 550, false);
    studio.camera.aspect = 500 / 550; studio.camera.zoom = 1; studio.camera.updateProjectionMatrix();
  }
  const size = cfg.size === '1 كغم' ? 'l' : 'm';
  const jar = new HoneyJar({ honey: cfg.honey, size, pill, weight: cfg.size });
  if (cfg.pollenFill) jar.fillGranules();
  for (const [k, v] of Object.entries(cfg.items || {})) jar.setPortions(k, v, { animate: false });
  jar.update(0.016);
  // الكاميرا تتبع حجم البرطمان، والملصق مواجه للكاميرا
  const H = JAR_SIZES[size].H;
  const cx = 0.9 * H / 3.45, cz = 9.6 * (0.55 + 0.45 * H / 3.45);
  jar.rotation.y = Math.atan2(cx, cz);
  studio.camera.position.set(cx, 0.72 * H, cz);
  studio.camera.lookAt(0, H * 0.52, 0);
  studio.addJar(jar);
  studio.renderer.render(studio.scene, studio.camera);
  const url = studio.renderer.domElement.toDataURL('image/jpeg', 0.88);
  studio.scene.remove(jar); studio.jars.length = 0;
  return url;
}

export function webglAvailable() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

// ---------------------------------------------------------------
//  صور الإضافات (كومة صغيرة من كل إضافة)
// ---------------------------------------------------------------
let mini;
export function renderIngredientImage(type, single = false) {
  if (!mini) {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setPixelRatio(1); r.setSize(160, 160, false);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene();
    scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    const l = new THREE.DirectionalLight('#fff2d6', 2.6); l.position.set(-2, 4, 3); scene.add(l);
    scene.add(new THREE.HemisphereLight('#fff7e6', '#7a4a1a', 0.7));
    mini = { r, scene, cam: new THREE.PerspectiveCamera(30, 1, 0.05, 30) };
  }
  const { r, scene, cam } = mini;
  const g = new THREE.Group();
  const n = single ? 1 : ({ pollen: 30, sesame: 34, comb: 1, cinnamon: 2, royaljelly: 2, walnut: 3 }[type] ?? 4);
  for (let i = 0; i < n; i++) {
    const p = buildPiece(type);
    const a = i / n * Math.PI * 2 + Math.random();
    const rad = n > 8 ? Math.sqrt(Math.random()) * 0.22 : (n === 1 ? 0 : PIECES[type].r * 0.9);
    p.position.set(Math.cos(a) * rad, n > 8 ? Math.random() * 0.06 : (i % 2) * 0.06, Math.sin(a) * rad);
    p.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
    if (type === 'comb') { p.rotation.set(-0.7, 0.3, 0); p.scale.setScalar(0.6); }
    if (type === 'cinnamon') { p.rotation.set(0, i * 1.1, Math.PI / 2 + i * 0.4); p.position.set(0, i * 0.12, 0); p.scale.setScalar(0.7); }
    g.add(p);
  }
  scene.add(g);
  const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3()).length();
  cam.position.set(c.x, c.y + size * 0.75, c.z + size * 1.05);
  cam.lookAt(c);
  r.render(scene, cam);
  const url = r.domElement.toDataURL('image/png');
  scene.remove(g);
  return url;
}
