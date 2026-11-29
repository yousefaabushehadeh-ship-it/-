// ===================================================================
//  بيانات متجر بيي هاوس
//  كل المحتوى (المنتجات، الأسعار، النصوص، الصور) محفوظ في content.json
//  وبيتعدّل من صفحة التحكم: admin.html
// ===================================================================

export const DRAFT_KEY = 'beehouse-draft-v1';

// ?preview=1 → نعرض المسودة المحفوظة من صفحة التحكم (بنفس المتصفح فقط)
export const PREVIEW = (() => {
  try {
    if (new URLSearchParams(location.search).has('preview')) sessionStorage.setItem('beehouse-preview', '1');
    return sessionStorage.getItem('beehouse-preview') === '1' && !!localStorage.getItem(DRAFT_KEY);
  } catch { return false; }
})();
function loadDraft() {
  try { return PREVIEW ? JSON.parse(localStorage.getItem(DRAFT_KEY)) : null; } catch { return null; }
}

export const CONTENT = loadDraft() || await fetch('content.json', { cache: 'no-cache' }).then(r => r.json());

export const CONFIG = CONTENT.config;
export const HONEY_TYPES = CONTENT.honeyTypes;
export const INGREDIENT_GROUPS = CONTENT.ingredientGroups;
export const TEXTS = CONTENT.texts || {};
export const IMAGES = CONTENT.images || {};
// منتج جديد بدون إعدادات مجسم → برطمان عسل عادي
export const PRODUCTS = CONTENT.products.map(p => ({ ...p, jar: p.jar || { honey: '#dd921b' } }));

// أحجام البرطمانات: factor = مضاعف السعر (نفس مقاسات برطمانات المنحل الحقيقية)
export const SIZES = [
  { id: 'm', name: '500 غم', factor: 0.55 },
  { id: 'l', name: '1 كغم',  factor: 1 },
];

export const INGREDIENTS = Object.fromEntries(
  INGREDIENT_GROUPS.flatMap(g => g.items.map(i => [i.id, { ...i, group: g.id }]))
);

export const MAX_PORTIONS = 3; // أقصى عدد حصص لكل إضافة

export const CATEGORIES = [
  { id: 'all',  name: 'الكل' },
  { id: 'pure', name: 'عسل صافي' },
  { id: 'mix',  name: 'خلطات المنحل' },
  { id: 'bee',  name: 'منتجات النحل' },
];

export function money(n) {
  return `${Math.round(n)} ${CONFIG.currency}`;
}
