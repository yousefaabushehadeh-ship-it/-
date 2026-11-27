// بطاقات المنتجات مع صور ثلاثية الأبعاد مولّدة + ميلان عند التمرير بالماوس
import { PRODUCTS, money } from './data.js';
import { renderJarImage, webglAvailable } from './jar3d.js';
import { cart, initReveal } from './main.js';

const images = {};

export function productCard(p, i = 0) {
  return `
  <article class="product reveal d${i % 4}" data-id="${p.id}" data-cat="${p.cat}">
    <div class="media">
      ${p.badge ? `<span class="badge">${p.badge}</span>` : ''}
      <div class="skeleton"></div>
    </div>
    <div class="body">
      <h3>${p.name}</h3>
      <p class="desc">${p.desc}</p>
      <div class="meta">
        <span class="price">${money(p.price)}<small>/ ${p.size}</small></span>
        <button class="btn btn-sm btn-yellow" data-add="${p.id}">أضف للسلة</button>
      </div>
    </div>
  </article>`;
}

export async function mountProducts(grid, list = PRODUCTS) {
  grid.innerHTML = list.map(productCard).join('');
  initReveal(grid);
  grid.addEventListener('click', e => {
    const b = e.target.closest('[data-add]');
    if (!b) return;
    const p = PRODUCTS.find(x => x.id === b.dataset.add);
    cart.add({ id: p.id, name: p.name, price: p.price, details: p.size, img: images[p.id] }, b.closest('.product').querySelector('.media'));
  });
  // ميلان ثلاثي الأبعاد للصورة مع حركة الماوس
  grid.addEventListener('pointermove', e => {
    const m = e.target.closest('.media'); if (!m) return;
    const r = m.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    const img = m.querySelector('img');
    if (img) img.style.transform = `rotateY(${x * 22}deg) rotateX(${-y * 14}deg) scale(1.06)`;
  });
  grid.addEventListener('pointerout', e => {
    const m = e.target.closest('.media'); if (!m || m.contains(e.relatedTarget)) return;
    const img = m.querySelector('img'); if (img) img.style.transform = '';
  });

  if (!webglAvailable()) return;
  try { await document.fonts.ready; } catch {}
  // نرسم الصور واحدة واحدة حتى لا تتجمد الصفحة
  for (const p of list) {
    if (!images[p.id]) {
      await new Promise(r => requestAnimationFrame(r));
      images[p.id] = await renderJarImage({ ...p.jar, size: p.size }, p.name);
    }
    const media = grid.querySelector(`[data-id="${p.id}"] .media`);
    if (!media) continue;
    media.querySelector('.skeleton')?.remove();
    const img = new Image(); img.src = images[p.id]; img.alt = p.name;
    media.appendChild(img);
  }
}
