// ===================================================================
//  محرك المجسمات الثلاثية الأبعاد — برطمان العسل، الإضافات، النحل
// ===================================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const FILL = 1.95;          // ارتفاع العسل داخل البرطمان
const INNER_R = 0.9;        // نصف قطر العسل
const rand = (a, b) => a + Math.random() * (b - a);

// ---------------------------------------------------------------
//  ملصق البرطمان (Canvas)
// ---------------------------------------------------------------
function hexPath(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 3 * i + Math.PI / 6;
    const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}

// نحلة اللوغو (نفس ستايل شعار Bee House: خطوط بنية على أصفر)
export function drawBeeLogo(ctx, cx, cy, s, ink = '#3a2618') {
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // أجنحة
  for (const d of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(d * 34, -18, 30, 18, d * -0.35, 0, Math.PI * 2); ctx.stroke();
  }
  // رأس وقرون استشعار
  ctx.beginPath(); ctx.arc(0, -44, 13, 0, Math.PI * 2); ctx.fill();
  for (const d of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(d * 5, -55); ctx.quadraticCurveTo(d * 10, -72, d * 20, -74); ctx.stroke();
  }
  // جسم مخطط
  ctx.beginPath(); ctx.ellipse(0, 6, 24, 40, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 6, 24, 40, 0, 0, Math.PI * 2); ctx.clip();
  for (let y = -22; y <= 34; y += 14) ctx.fillRect(-30, y, 60, 7);
  ctx.restore();
  // إبرة
  ctx.beginPath(); ctx.moveTo(-6, 44); ctx.lineTo(0, 58); ctx.lineTo(6, 44); ctx.fill();
  ctx.restore();
}

function makeLabelTexture(title = 'عسل طبيعي', subtitle = '') {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 420;
  const ctx = c.getContext('2d');
  // أصفر الهوية
  const g = ctx.createLinearGradient(0, 0, 0, c.height);
  g.addColorStop(0, '#ffcb2f'); g.addColorStop(1, '#f7b91a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, c.width, c.height);
  // خلايا سداسية خفيفة
  ctx.strokeStyle = 'rgba(58,38,24,.08)'; ctx.lineWidth = 3;
  for (let y = 0; y < c.height + 60; y += 52) for (let x = 0; x < c.width + 60; x += 60) {
    hexPath(ctx, x + ((y / 52) % 2 ? 30 : 0), y, 30); ctx.stroke();
  }
  // إطار
  ctx.strokeStyle = '#3a2618'; ctx.lineWidth = 8; ctx.strokeRect(22, 22, c.width - 44, c.height - 44);
  // شعار
  drawBeeLogo(ctx, c.width / 2, 112, 1.05);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#3a2618';
  ctx.font = '800 64px "Tajawal", "Arial Black", sans-serif';
  ctx.fillText('BEE HOUSE', c.width / 2, 222);
  ctx.direction = 'rtl';
  ctx.font = '700 46px "Tajawal", sans-serif';
  ctx.fillText(title, c.width / 2, 298);
  if (subtitle) {
    ctx.font = '500 32px "Tajawal", sans-serif'; ctx.fillStyle = '#5a3a20';
    ctx.fillText(subtitle, c.width / 2, 352);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// قماش الغطاء التقليدي (مربعات)
function makeClothTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f3e6c8'; ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = 'rgba(196,60,40,.55)';
  for (let i = 0; i < 256; i += 32) { ctx.fillRect(i, 0, 14, 256); ctx.fillRect(0, i, 256, 14); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------------
//  هندسة الإضافات
// ---------------------------------------------------------------
function bumpy(geo, amount) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 13.1) * Math.cos(v.y * 11.7) * Math.sin(v.z * 9.3 + v.x * 4.0);
    v.multiplyScalar(1 + n * amount);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

const GEO = {};
const MAT = {};
function std(color, rough = 0.6, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
}

function initIngredientAssets() {
  if (GEO.almond) return;
  // لوز: شكل بيضاوي مدبب
  const almondPts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16, y = (t - 0.5) * 0.36;
    almondPts.push(new THREE.Vector2(Math.sin(t * Math.PI) ** 0.8 * 0.11 * (1 - t * 0.35), y));
  }
  GEO.almond = new THREE.LatheGeometry(almondPts, 18); GEO.almond.scale(1, 1, 0.55);
  GEO.walnut = bumpy(new THREE.IcosahedronGeometry(0.15, 3), 0.18);
  GEO.hazelnut = new THREE.SphereGeometry(0.11, 20, 16); GEO.hazelnut.scale(1, 1.12, 1);
  GEO.hazelCap = new THREE.SphereGeometry(0.112, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.32);
  GEO.pistachio = new THREE.SphereGeometry(0.075, 16, 12); GEO.pistachio.scale(0.8, 1.35, 0.8);
  GEO.cashew = new THREE.TorusGeometry(0.09, 0.05, 12, 20, Math.PI * 1.1);
  GEO.pollen = new THREE.IcosahedronGeometry(0.038, 1);
  GEO.royaljelly = bumpy(new THREE.SphereGeometry(0.12, 24, 18), 0.12); GEO.royaljelly.scale(1, 0.75, 1);
  GEO.propolis = bumpy(new THREE.DodecahedronGeometry(0.1, 1), 0.25);
  GEO.cinnamon = new THREE.CylinderGeometry(0.045, 0.045, 0.62, 14, 1, true, 0, Math.PI * 1.7);
  GEO.sesame = new THREE.SphereGeometry(0.03, 8, 6); GEO.sesame.scale(1, 0.45, 0.65);
  // قطعة شهد: مجموعة خلايا سداسية
  const cells = [];
  const hex = new THREE.CylinderGeometry(0.075, 0.075, 0.16, 6, 1, true);
  hex.rotateX(Math.PI / 2);
  const cap = new THREE.CircleGeometry(0.072, 6); cap.rotateZ(Math.PI / 6);
  GEO.combCell = hex; GEO.combCap = cap;

  MAT.almond = std('#b8743a', 0.55);
  MAT.walnut = std('#8b5a2b', 0.75);
  MAT.hazelnut = std('#9c5a26', 0.4);
  MAT.hazelCap = std('#d9b27a', 0.8);
  MAT.pistachio = std('#8fae3c', 0.5);
  MAT.cashew = std('#ecd3a0', 0.55);
  MAT.pollen = [std('#f2b31b', 0.7), std('#e88a14', 0.7), std('#d9c22a', 0.7), std('#b9651a', 0.7)];
  MAT.royaljelly = new THREE.MeshPhysicalMaterial({ color: '#f6eedb', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.2, sheen: 0.4 });
  MAT.propolis = std('#4a2812', 0.5);
  MAT.cinnamon = std('#8a4a1e', 0.85, { side: THREE.DoubleSide });
  MAT.sesame = std('#f0e0bc', 0.6);
  MAT.comb = new THREE.MeshPhysicalMaterial({ color: '#f1b93a', roughness: 0.35, side: THREE.DoubleSide, clearcoat: 0.6 });
  MAT.combCap = new THREE.MeshPhysicalMaterial({ color: '#f6d27a', roughness: 0.3, clearcoat: 0.8 });
}

// كم قطعة تظهر لكل "حصة"
const PIECES_PER_PORTION = {
  almond: 4, walnut: 3, hazelnut: 4, pistachio: 6, cashew: 4,
  pollen: 34, royaljelly: 3, propolis: 4, comb: 1, cinnamon: 1, sesame: 40,
};

function buildPiece(type) {
  initIngredientAssets();
  let obj;
  switch (type) {
    case 'hazelnut': {
      obj = new THREE.Group();
      obj.add(new THREE.Mesh(GEO.hazelnut, MAT.hazelnut));
      const c = new THREE.Mesh(GEO.hazelCap, MAT.hazelCap); c.position.y = 0.012; obj.add(c);
      break;
    }
    case 'pollen':
      obj = new THREE.Mesh(GEO.pollen, MAT.pollen[(Math.random() * 4) | 0]);
      obj.scale.setScalar(rand(0.7, 1.3));
      break;
    case 'comb': {
      obj = new THREE.Group();
      const offs = [[0, 0], [0.13, 0], [-0.13, 0], [0.065, 0.113], [-0.065, 0.113], [0.065, -0.113], [-0.065, -0.113], [0.195, 0.113], [-0.195, -0.113]];
      for (const [x, y] of offs) {
        const m = new THREE.Mesh(GEO.combCell, MAT.comb); m.position.set(x, y, 0); obj.add(m);
        const cp = new THREE.Mesh(GEO.combCap, MAT.combCap); cp.position.set(x, y, 0.06 + Math.random() * 0.015); obj.add(cp);
      }
      obj.scale.setScalar(1.1);
      break;
    }
    default:
      obj = new THREE.Mesh(GEO[type], MAT[type]);
  }
  obj.traverse(o => { if (o.isMesh) o.castShadow = true; });
  obj.userData.type = type;
  return obj;
}

// ---------------------------------------------------------------
//  البرطمان
// ---------------------------------------------------------------
export class HoneyJar extends THREE.Group {
  constructor({ honey = '#dc8d1c', label = 'عسل طبيعي', labelSub = '', lid = 'cloth', showLid = true } = {}) {
    super();
    this.anims = [];
    this.pieces = {};          // type -> [objects]
    this.splashes = [];
    this.time = 0;
    this.fill = FILL;

    // زجاج البرطمان (مقطع جانبي ملفوف)
    const pts = [
      [0.0, 0.0], [0.86, 0.0], [0.96, 0.05], [1.0, 0.16], [1.0, 2.05],
      [0.97, 2.25], [0.86, 2.42], [0.80, 2.5], [0.80, 2.72], [0.82, 2.74],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const glassGeo = new THREE.LatheGeometry(pts, 64);
    this.glassMat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.12,
      clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide, depthWrite: false,
      envMapIntensity: 1.4,
    });
    this.glass = new THREE.Mesh(glassGeo, this.glassMat);
    this.glass.renderOrder = 10;
    this.add(this.glass);

    // العسل
    const hGeo = new THREE.CylinderGeometry(INNER_R, INNER_R * 0.95, 1, 64, 1);
    hGeo.translate(0, 0.5, 0);
    this.honeyMat = new THREE.MeshPhysicalMaterial({
      color: honey || '#dc8d1c', roughness: 0.08, metalness: 0,
      transparent: true, opacity: 0.8, depthWrite: false,
      emissive: new THREE.Color(honey || '#dc8d1c'), emissiveIntensity: 0.16,
      clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide,
    });
    if (honey) { this.honeyMat.color.copy(deepen(honey)); this.honeyMat.emissive.copy(this.honeyMat.color); }
    this.honey = new THREE.Mesh(hGeo, this.honeyMat);
    this.honey.position.y = 0.04;
    this.honey.scale.y = FILL;
    this.honey.renderOrder = 5;
    this.honey.visible = !!honey;
    this.add(this.honey);

    // تيار الصب
    const sGeo = new THREE.CylinderGeometry(0.06, 0.09, 1, 16, 1, true);
    sGeo.translate(0, -0.5, 0);
    this.stream = new THREE.Mesh(sGeo, this.honeyMat);
    this.stream.visible = false;
    this.add(this.stream);

    // الملصق
    this.labelMat = new THREE.MeshStandardMaterial({ map: makeLabelTexture(label, labelSub), roughness: 0.7, side: THREE.FrontSide });
    const lGeo = new THREE.CylinderGeometry(1.008, 1.008, 0.95, 64, 1, true, -Math.PI * 0.42, Math.PI * 0.84);
    this.label = new THREE.Mesh(lGeo, this.labelMat);
    this.label.position.y = 1.05;
    this.label.renderOrder = 11;
    this.add(this.label);

    // الغطاء
    this.lid = new THREE.Group();
    if (lid === 'cloth') {
      const metal = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.26, 48), new THREE.MeshStandardMaterial({ color: '#c8901c', metalness: 0.85, roughness: 0.3 }));
      metal.position.y = 0.13; this.lid.add(metal);
      // قماش مكشكش
      const cloth = new THREE.CylinderGeometry(0.9, 1.1, 0.32, 48, 3, true);
      const p = cloth.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
        const a = Math.atan2(z, x);
        const w = 1 + (y < 0 ? Math.sin(a * 14) * 0.06 : 0);
        p.setXYZ(i, x * w, y, z * w);
      }
      cloth.computeVertexNormals();
      const clothMat = new THREE.MeshStandardMaterial({ map: makeClothTexture(), roughness: 0.95, side: THREE.DoubleSide });
      const clothMesh = new THREE.Mesh(cloth, clothMat); clothMesh.position.y = 0.12; this.lid.add(clothMesh);
      const top = new THREE.Mesh(new THREE.CircleGeometry(0.9, 48), clothMat); top.rotation.x = -Math.PI / 2; top.position.y = 0.28; this.lid.add(top);
      const string = new THREE.Mesh(new THREE.TorusGeometry(0.87, 0.025, 8, 64), std('#6b3d1a', 0.9));
      string.rotation.x = Math.PI / 2; string.position.y = 0.2; this.lid.add(string);
    }
    this.lid.position.y = 2.6;
    this.lidHome = new THREE.Vector3(0, 2.6, 0);
    this.lidOpen = new THREE.Vector3(1.7, 0.02, -1.3);
    this.lidOpenRot = new THREE.Euler(0, 0.4, 0);
    this.lidTarget = { pos: this.lidHome.clone(), rot: new THREE.Euler() };
    this.lid.visible = showLid;
    this.add(this.lid);

    this.glass.castShadow = false;
    this.honey.castShadow = true;
  }

  // ---------- العسل ----------
  setHoney(color, { animate = true, pour = true } = {}) {
    if (!color) { this.honey.visible = false; return; }
    this.honey.visible = true;
    const target = deepen(color);
    if (!animate) {
      this.honeyMat.color.copy(target); this.honeyMat.emissive.copy(target); return;
    }
    const from = this.honeyMat.color.clone();
    this.tween(0.9, t => {
      this.honeyMat.color.copy(from).lerp(target, t);
      this.honeyMat.emissive.copy(this.honeyMat.color);
    });
    if (pour) this.pour(1.1);
  }

  // صب العسل من الأعلى
  pour(duration = 1.2) {
    const s = this.stream;
    s.visible = true;
    s.position.set(0, 4.4, 0);
    this.tween(duration, t => {
      const grow = Math.min(1, t * 4), shrink = t > 0.75 ? (t - 0.75) / 0.25 : 0;
      const top = 4.4 - shrink * (4.4 - this.fill);
      s.position.y = top;
      s.scale.y = Math.max(0.001, (top - this.fill) * grow);
      s.scale.x = s.scale.z = 1 + Math.sin(this.time * 30) * 0.08;
    }, () => { s.visible = false; });
    // تموج بسيط على السطح
    this.splash(new THREE.Vector3(0, 0, 0), 1.2);
  }

  // تعبئة كاملة من الصفر (للبداية)
  fillFromEmpty(duration = 1.8, onDone) {
    this.honey.scale.y = 0.01;
    this.pour(duration);
    this.tween(duration, t => { this.honey.scale.y = Math.max(0.01, FILL * easeOut(t)); }, () => setTimeout(() => onDone?.(), 150));
  }

  // ---------- الغطاء ----------
  openLid(open = true) {
    const fromP = this.lid.position.clone(), fromR = this.lid.rotation.clone();
    const toP = open ? this.lidOpen : this.lidHome;
    const toR = open ? this.lidOpenRot : new THREE.Euler();
    this.tween(0.8, t => {
      const e = easeInOut(t);
      this.lid.position.lerpVectors(fromP, toP, e);
      this.lid.position.y += Math.sin(e * Math.PI) * 1.2;
      this.lid.rotation.set(
        THREE.MathUtils.lerp(fromR.x, toR.x, e),
        THREE.MathUtils.lerp(fromR.y, toR.y, e) + (open ? 0 : e * Math.PI * 2),
        THREE.MathUtils.lerp(fromR.z, toR.z, e));
    });
  }

  // ---------- الإضافات ----------
  randomInside(type) {
    const r = Math.sqrt(Math.random()) * (INNER_R - 0.2);
    const a = Math.random() * Math.PI * 2;
    let y = rand(0.3, this.fill - 0.25);
    if (type === 'comb') y = rand(this.fill - 0.55, this.fill - 0.3);
    if (type === 'sesame') y = rand(this.fill - 0.5, this.fill - 0.08);
    if (type === 'pollen' && Math.random() < 0.35) y = rand(0.12, 0.35);
    if (!this.honey.visible) y = rand(0.12, 2.1);
    return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
  }

  // تعيين كمية إضافة (عدد الحصص)
  setPortions(type, portions, { animate = true } = {}) {
    const want = portions * PIECES_PER_PORTION[type];
    const list = (this.pieces[type] ||= []);
    while (list.length < want) {
      const p = buildPiece(type);
      const target = this.randomInside(type);
      const finalRot = new THREE.Euler(rand(0, 6.28), rand(0, 6.28), rand(0, 6.28));
      if (type === 'comb') finalRot.set(rand(-0.3, 0.3), rand(0, 6.28), rand(-0.2, 0.2));
      if (type === 'cinnamon') finalRot.set(rand(0.1, 0.5), rand(0, 6.28), rand(-0.2, 0.2));
      p.userData.home = target; p.userData.phase = Math.random() * 6.28;
      this.add(p);
      list.push(p);
      if (animate) this.dropIn(p, target, finalRot, (list.length - (want - PIECES_PER_PORTION[type])) * 0.05);
      else { p.position.copy(target); p.rotation.copy(finalRot); p.userData.settled = true; }
    }
    while (list.length > want) {
      const p = list.pop();
      if (animate) this.liftOut(p); else this.remove(p);
    }
  }

  clearAll(animate = true) {
    for (const t of Object.keys(this.pieces)) this.setPortions(t, 0, { animate });
  }

  dropIn(p, target, finalRot, delay = 0) {
    const start = new THREE.Vector3(rand(-0.45, 0.45), rand(4.0, 4.6), rand(-0.45, 0.45));
    p.position.copy(start);
    p.scale.multiplyScalar(1);
    const spin = new THREE.Vector3(rand(-8, 8), rand(-8, 8), rand(-8, 8));
    p.userData.settled = false;
    p.visible = false;
    const surface = this.honey.visible ? this.fill : -1;
    const fallTime = 0.55;
    let splashed = false;
    this.tween(fallTime + 1.3, (t, el) => {
      p.visible = true;
      if (el < fallTime) {
        const k = el / fallTime;
        const k2 = k * k;
        p.position.set(
          THREE.MathUtils.lerp(start.x, target.x * 0.6, k),
          THREE.MathUtils.lerp(start.y, surface > 0 ? surface : target.y, k2),
          THREE.MathUtils.lerp(start.z, target.z * 0.6, k));
        p.rotation.x += spin.x * 0.016; p.rotation.y += spin.y * 0.016; p.rotation.z += spin.z * 0.016;
      } else {
        if (!splashed && surface > 0) { splashed = true; this.splash(p.position.clone().setY(0), 0.5); }
        // حركة بطيئة داخل العسل (لزوجة)
        const k = easeOut((el - fallTime) / 1.3);
        const from = p.userData.entry ||= p.position.clone();
        p.position.lerpVectors(from, target, k);
        p.rotation.x = THREE.MathUtils.lerp(p.rotation.x, finalRot.x, 0.05);
        p.rotation.y = THREE.MathUtils.lerp(p.rotation.y, finalRot.y, 0.05);
        p.rotation.z = THREE.MathUtils.lerp(p.rotation.z, finalRot.z, 0.05);
      }
    }, () => { p.userData.settled = true; delete p.userData.entry; }, delay);
  }

  liftOut(p) {
    p.userData.settled = false;
    const from = p.position.clone();
    const s0 = p.scale.clone();
    this.tween(0.6, t => {
      p.position.set(from.x, from.y + t * 1.6, from.z);
      p.scale.copy(s0).multiplyScalar(Math.max(0.001, 1 - t));
    }, () => this.remove(p), Math.random() * 0.15);
  }

  // موجة دائرية على سطح العسل + قطرات
  splash(pos, size = 0.6) {
    if (!this.honey.visible) return;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.05, 0.1, 40),
      new THREE.MeshBasicMaterial({ color: this.honeyMat.color.clone().offsetHSL(0, 0, 0.2), transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, this.fill + 0.05, pos.z);
    this.add(ring);
    this.tween(0.9, t => {
      const s = 1 + t * 8 * size;
      ring.scale.set(s, s, s);
      ring.material.opacity = 0.8 * (1 - t);
    }, () => { this.remove(ring); ring.geometry.dispose(); ring.material.dispose(); });
    for (let i = 0; i < 4; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), this.honeyMat);
      const v = new THREE.Vector3(rand(-1, 1), rand(2.5, 4), rand(-1, 1));
      const o = new THREE.Vector3(pos.x, this.fill + 0.05, pos.z);
      this.add(d);
      this.tween(0.55, (t, el) => {
        d.position.set(o.x + v.x * el * 0.6, o.y + v.y * el - 9 * el * el, o.z + v.z * el * 0.6);
        d.scale.setScalar(1 - t * 0.5);
      }, () => { this.remove(d); d.geometry.dispose(); });
    }
  }

  // ---------- أدوات الحركة ----------
  tween(duration, fn, done, delay = 0) {
    this.anims.push({ duration, fn, done, el: -delay });
  }

  update(dt) {
    this.time += dt;
    for (let i = this.anims.length - 1; i >= 0; i--) {
      const a = this.anims[i];
      a.el += dt;
      if (a.el < 0) continue;
      const t = Math.min(1, a.el / a.duration);
      a.fn(t, a.el);
      if (t >= 1) { this.anims.splice(i, 1); a.done && a.done(); }
    }
    // طفو خفيف للإضافات داخل العسل
    for (const list of Object.values(this.pieces)) for (const p of list) {
      if (!p.userData.settled) continue;
      const h = p.userData.home, ph = p.userData.phase;
      p.position.y = h.y + Math.sin(this.time * 0.8 + ph) * 0.02;
      p.rotation.y += dt * 0.08;
    }
  }
}

function deepen(c) { return new THREE.Color(c).offsetHSL(0, 0.08, -0.07); }
function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

// ---------------------------------------------------------------
//  النحلة
// ---------------------------------------------------------------
function makeStripeTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f5b415'; ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#1c130b';
  for (let i = 0; i < 4; i++) ctx.fillRect(16 + i * 30, 0, 13, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
let stripeTex;
export class Bee extends THREE.Group {
  constructor() {
    super();
    stripeTex ||= makeStripeTexture();
    const bodyGeo = new THREE.SphereGeometry(0.16, 24, 16); bodyGeo.scale(1.45, 1, 1);
    // نجعل الخطوط تلتف عرضياً
    bodyGeo.rotateZ(Math.PI / 2); bodyGeo.rotateZ(-Math.PI / 2);
    const uv = bodyGeo.attributes.uv, pos = bodyGeo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) / 0.46) + 0.5, uv.getY(i));
    const body = new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.5 }));
    this.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), std('#1c130b', 0.4));
    head.position.x = 0.25; this.add(head);
    const eyeM = std('#000', 0.1);
    for (const z of [-0.06, 0.06]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), eyeM); e.position.set(0.32, 0.03, z); this.add(e); }
    const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 8), std('#1c130b'));
    stinger.rotation.z = Math.PI / 2; stinger.position.x = -0.26; this.add(stinger);
    const wingGeo = new THREE.SphereGeometry(0.16, 16, 8); wingGeo.scale(1, 0.08, 0.55); wingGeo.translate(0, 0, 0.16);
    const wingMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false });
    this.wings = [];
    for (const s of [1, -1]) {
      const w = new THREE.Mesh(wingGeo, wingMat);
      w.position.set(0.02, 0.13, 0);
      w.scale.z = s;
      this.add(w); this.wings.push(w);
    }
    this.phase = Math.random() * 10;
    this.speed = rand(0.35, 0.6);
    this.radius = rand(2.3, 3.0);
    this.height = rand(1.2, 3.4);
    this.dir = Math.random() < 0.5 ? 1 : -1;
  }
  update(t) {
    const a = (t * this.speed + this.phase) * this.dir;
    const p = new THREE.Vector3(
      Math.cos(a) * this.radius,
      this.height + Math.sin(t * 1.7 + this.phase) * 0.35,
      Math.sin(a) * this.radius * 0.8);
    this.lookAt(p.clone().add(new THREE.Vector3(-Math.sin(a) * this.dir, 0, Math.cos(a) * this.dir)));
    this.position.copy(p);
    // lookAt يوجه المحور z — النحلة مبنية على المحور x
    this.rotateY(-Math.PI / 2);
    const flap = Math.sin(t * 60 + this.phase) * 0.7;
    this.wings[0].rotation.x = flap; this.wings[1].rotation.x = -flap;
  }
}

// ---------------------------------------------------------------
//  العارض: يربط المشهد بعنصر في الصفحة
// ---------------------------------------------------------------
export class JarViewer {
  constructor(container, { controls = true, autoRotate = false, bees = 0, hexes = false, camera = [0, 2.6, 7.2], target = [0, 1.35, 0] } = {}) {
    this.container = container;
    const renderer = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    this.camera.position.set(...camera);

    const key = new THREE.DirectionalLight('#fff2d6', 2.2);
    key.position.set(-4, 7, 5); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = key.shadow.camera.bottom = -4;
    key.shadow.camera.right = key.shadow.camera.top = 4;
    key.shadow.radius = 6;
    scene.add(key);
    const rim = new THREE.DirectionalLight('#ffb347', 1.6); rim.position.set(5, 3, -4); scene.add(rim);
    scene.add(new THREE.HemisphereLight('#fff7e6', '#7a4a1a', 0.5));

    // ظل على الأرض
    const ground = new THREE.Mesh(new THREE.CircleGeometry(4, 48), new THREE.ShadowMaterial({ opacity: 0.22 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
    scene.add(ground);

    this.jar = null;
    this.bees = [];
    for (let i = 0; i < bees; i++) { const b = new Bee(); scene.add(b); this.bees.push(b); }

    this.hexes = [];
    if (hexes) {
      const hexMat = new THREE.MeshPhysicalMaterial({ color: '#f2b12e', roughness: 0.3, clearcoat: 1, transmission: 0.3, thickness: 0.5 });
      const hexGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.12, 6);
      for (let i = 0; i < 9; i++) {
        const h = new THREE.Mesh(hexGeo, hexMat);
        h.position.set(rand(-2.8, 2.8), rand(0.4, 4), rand(-4, -1.8));
        h.rotation.set(Math.PI / 2 + rand(-0.4, 0.4), rand(0, 6), 0);
        h.scale.setScalar(rand(0.6, 1.6));
        h.userData.ph = Math.random() * 6;
        scene.add(h); this.hexes.push(h);
      }
    }

    if (controls) {
      const c = this.controls = new OrbitControls(this.camera, renderer.domElement);
      c.target.set(...target);
      c.enableDamping = true; c.enablePan = false;
      c.minDistance = 4.5; c.maxDistance = 11;
      c.minPolarAngle = 0.35; c.maxPolarAngle = Math.PI / 2 - 0.02;
      c.autoRotate = autoRotate; c.autoRotateSpeed = 1.2;
      c.update();
    } else {
      this.camera.lookAt(...target);
    }
    this.autoSpin = !controls && autoRotate;

    this.clock = new THREE.Clock();
    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.visible = true;
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; }).observe(container);
    renderer.setAnimationLoop(() => this.frame());
  }

  snapshot() {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  setJar(jar) {
    if (this.jar) this.scene.remove(this.jar);
    this.jar = jar;
    this.scene.add(jar);
  }

  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // ابتعد قليلاً على الشاشات الضيقة
    this.camera.zoom = Math.min(1, (w / h) / 0.75);
    this.camera.updateProjectionMatrix();
  }

  frame() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (!this.visible) return;
    const t = this.clock.elapsedTime;
    if (this.jar) {
      this.jar.update(dt);
      if (this.autoSpin) this.jar.rotation.y += dt * 0.35;
    }
    for (const b of this.bees) b.update(t);
    for (const h of this.hexes) { h.position.y += Math.sin(t + h.userData.ph) * 0.002; h.rotation.z += dt * 0.15; }
    this.controls?.update();
    this.renderer.render(this.scene, this.camera);
  }
}

// ---------------------------------------------------------------
//  صور المنتجات: نرسم كل برطمان مرة واحدة بعارض مخفي ونحفظه كصورة
// ---------------------------------------------------------------
let studio;
export async function renderJarImage(cfg, name) {
  if (!studio) {
    const holder = document.createElement('div');
    holder.style.cssText = 'position:fixed;left:-9999px;top:0;width:480px;height:600px;';
    document.body.appendChild(holder);
    studio = new JarViewer(holder, { controls: false, camera: [1.9, 2.7, 6.5], target: [0, 1.35, 0] });
    studio.renderer.setAnimationLoop(null);
    studio.renderer.setPixelRatio(1.5);
    studio.renderer.setSize(480, 600, false);
    studio.camera.aspect = 480 / 600; studio.camera.zoom = 1; studio.camera.updateProjectionMatrix();
  }
  const jar = new HoneyJar({ honey: cfg.honey, label: name, labelSub: cfg.size || '' });
  if (cfg.pollenFill) for (const _ of [1, 2, 3, 4, 5, 6, 7, 8]) jar.setPortions('pollen', _ * 5, { animate: false });
  for (const [k, v] of Object.entries(cfg.items || {})) jar.setPortions(k, v, { animate: false });
  jar.rotation.y = -0.45;
  studio.setJar(jar);
  studio.renderer.render(studio.scene, studio.camera);
  const url = studio.renderer.domElement.toDataURL('image/png');
  studio.scene.remove(jar);
  return url;
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

// ---------------------------------------------------------------
//  صور الإضافات ثلاثية الأبعاد (كومة صغيرة من كل إضافة)
// ---------------------------------------------------------------
let mini;
export function renderIngredientImage(type) {
  if (!mini) {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setPixelRatio(1); r.setSize(160, 160, false);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene();
    scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    const l = new THREE.DirectionalLight('#fff2d6', 2.4); l.position.set(-2, 4, 3); scene.add(l);
    scene.add(new THREE.HemisphereLight('#fff7e6', '#7a4a1a', 0.6));
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    mini = { r, scene, cam };
  }
  const { r, scene, cam } = mini;
  const g = new THREE.Group();
  const n = { pollen: 26, sesame: 30, comb: 1, cinnamon: 2, royaljelly: 2 }[type] ?? 4;
  for (let i = 0; i < n; i++) {
    const p = buildPiece(type);
    const a = i / n * Math.PI * 2 + Math.random();
    const rad = n > 8 ? Math.sqrt(Math.random()) * 0.22 : (n === 1 ? 0 : 0.13);
    p.position.set(Math.cos(a) * rad, n > 8 ? Math.random() * 0.08 : (i % 2) * 0.06, Math.sin(a) * rad);
    p.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
    if (type === 'comb') p.rotation.set(-0.9, 0, 0.3);
    if (type === 'cinnamon') { p.rotation.set(0.2, i * 1.2, Math.PI / 2 + i * 0.3); p.position.set(0, i * 0.09, 0); }
    g.add(p);
  }
  scene.add(g);
  const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3()).length();
  cam.position.set(c.x, c.y + size * 0.8, c.z + size * 1.05);
  cam.lookAt(c);
  r.render(scene, cam);
  const url = r.domElement.toDataURL('image/png');
  scene.remove(g);
  return url;
}
