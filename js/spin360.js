// مرطبان بيلف 360 درجة: صور من فيديو هيقسفيلد مرتبة بشيت وحدة، بتلفّه بإصبعك أو بالماوس
export function spin360(el, { src, frames, cols, fw, fh, autoSpeed = 10 } = {}) {
  const c = document.createElement('canvas');
  c.width = fw; c.height = fh;
  c.setAttribute('role', 'img');
  c.setAttribute('aria-label', el.dataset.label || '');
  el.appendChild(c);
  const ctx = c.getContext('2d');
  const sheet = new Image();
  let angle = 0, last = -1, drag = null, idleAt = 0, ready = false;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const draw = () => {
    const i = ((Math.round(angle / 360 * frames) % frames) + frames) % frames;
    if (i === last || !ready) return;
    last = i;
    ctx.drawImage(sheet, (i % cols) * fw, Math.floor(i / cols) * fh, fw, fh, 0, 0, fw, fh);
  };
  let prev = performance.now(), visible = false;
  const tick = now => {
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    if (!drag && !calm && now > idleAt) angle += autoSpeed * dt;
    draw();
    if (visible) requestAnimationFrame(tick);
  };

  el.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, a: angle };
    el.setPointerCapture(e.pointerId);
    el.classList.add('grabbing');
  });
  el.addEventListener('pointermove', e => {
    if (!drag) return;
    angle = drag.a - (e.clientX - drag.x) * (360 / Math.max(240, el.clientWidth * 1.2));
  });
  const up = () => { if (!drag) return; drag = null; idleAt = performance.now() + 2500; el.classList.remove('grabbing'); };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);

  // نحمّل الصور بس لما القسم يبين عالشاشة
  new IntersectionObserver(([e]) => {
    const was = visible; visible = e.isIntersecting;
    if (visible && !sheet.src) {
      sheet.onload = () => { ready = true; el.classList.add('ready'); };
      sheet.src = src;
    }
    if (visible && !was) { prev = performance.now(); requestAnimationFrame(tick); }
  }, { rootMargin: '200px' }).observe(el);
}
