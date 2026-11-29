// بطاقات المنتجات: صورة حقيقية لكل منتج، أو برطمان ثلاثي الأبعاد لو ما في صورة
import { PRODUCTS, money } from './data.js';
import { renderJarImage, webglAvailable } from './jar3d.js';
import { cart, initReveal } from './main.js';

const images = {};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function productCard(p, i = 0) {
  return `
  <article class="product reveal d${i % 4}" data-id="${p.id}" data-cat="${p.cat}">
    <div class="media">
      ${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ''}
      <div class="skeleton"></div>
    </div>
    <div class="body">
      <h3>${esc(p.name)}</h3>
      <p class="desc">${esc(p.desc)}</p>
      <div class="meta">
        <span class="price">${money(p.price)}<small>/ ${esc(p.size)}</small></span>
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
  // صور حقيقية للمنتجات (من content.json / صفحة التحكم)
  for (const p of list) {
    if (!p.image) continue;
    images[p.id] = p.image;
    const media = grid.querySelector(`[data-id="${p.id}"] .media`);
    media.querySelector('.skeleton')?.remove();
    const img = new Image(); img.src = p.image; img.alt = p.name; img.loading = 'lazy';
    media.appendChild(img);
  }
  // المنتجات اللي ما إلها صورة: نرسم برطمان ثلاثي الأبعاد
  const rest = list.filter(p => !p.image);
  if (!rest.length || !webglAvailable()) return;
  try { await document.fonts.ready; } catch {}
  // نرسم الصور واحدة واحدة حتى لا تتجمد الصفحة
  for (const p of rest) {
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
