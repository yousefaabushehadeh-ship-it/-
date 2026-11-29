// ===================================================================
//  النصوص والصور القابلة للتعديل من صفحة التحكم
//  كل عنوان/فقرة/زر/صورة داخل <main> بياخذ مفتاح ثابت حسب ترتيبه بالصفحة
//  (مثلاً index.html#3)، وصفحة التحكم بتقرأ نفس الترتيب من ملف الـ HTML
// ===================================================================

const TEXT_SEL = 'h1, h2, h3, h4, p, li, .eyebrow, a.btn, small, figcaption, .year';
const SIMPLE = c => c.tagName === 'BR' || (c.tagName === 'SPAN' && !c.children.length);

export const pageName = (path = location.pathname) => path.split('/').pop() || 'index.html';

export function editableTexts(doc, page) {
  const main = doc.querySelector('main');
  if (!main) return [];
  return [...main.querySelectorAll(TEXT_SEL)]
    .filter(el => !el.closest('[data-no-edit]') && [...el.children].every(SIMPLE) && el.textContent.trim())
    .map((el, i) => ({ key: `${page}#${i}`, el, text: readText(el) }));
}

export function editableImages(doc, page) {
  const main = doc.querySelector('main');
  if (!main) return [];
  return [...main.querySelectorAll('img')]
    .filter(el => !el.closest('[data-no-edit]') && !/\.svg$/.test(el.getAttribute('src') || ''))
    .map((el, i) => ({ key: `${page}@${i}`, el, src: el.getAttribute('src') }));
}

function readText(el) {
  return el.innerHTML.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .split('\n').map(l => l.replace(/\s+/g, ' ').trim()).join('\n').trim();
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// تطبيق التعديلات المحفوظة على الصفحة الحالية
export function applyEdits(texts = {}, images = {}) {
  const page = pageName();
  for (const { key, el } of editableTexts(document, page)) {
    if (texts[key] != null && texts[key] !== '') el.innerHTML = esc(texts[key]).replace(/\n/g, '<br>');
  }
  for (const { key, el } of editableImages(document, page)) {
    if (images[key]) el.src = images[key];
  }
}
