// ===================================================================
//  بيانات متجر بيي هاوس — عدّل الأسعار والمنتجات من هنا
// ===================================================================

export const CONFIG = {
  storeName: 'بيي هاوس',
  storeNameEn: 'Bee House',
  currency: '₪',              // غيّرها لعملتك: 'د.أ' أو 'ر.س' أو '$'
  whatsapp: '970599000000',   // رقم واتساب المتجر بالصيغة الدولية بدون + (استبدله برقمك)
  deliveryFee: 20,
  freeDeliveryOver: 250,
};

// أنواع العسل (تُستخدم في المنتجات وفي "اصنع خلطتك")
// color = لون العسل في المجسم الثلاثي الأبعاد
export const HONEY_TYPES = [
  { id: 'sidr',    name: 'عسل السدر',          note: 'قوي، كراميلي، من أشجار السدر الجبلية', color: '#a4560f', price: 120 },
  { id: 'thyme',   name: 'عسل الزعتر البري',   note: 'عطري بنكهة الأعشاب ودافئ',             color: '#c97a16', price: 95  },
  { id: 'citrus',  name: 'عسل زهر الحمضيات',   note: 'فاتح، زهري، بنفحة برتقال',              color: '#eaa823', price: 75  },
  { id: 'wild',    name: 'عسل الزهور البرية',  note: 'متوازن، من مراعي الربيع',               color: '#dd921b', price: 70  },
  { id: 'thorn',   name: 'عسل الشوكيات',       note: 'ذهبي غامق، كثيف وغني',                  color: '#b9681a', price: 90  },
  { id: 'acacia',  name: 'عسل السمر',          note: 'رقيق جداً وبطيء التبلور',               color: '#efbf3c', price: 85  },
];

// أحجام البرطمانات: factor = مضاعف السعر، scale = حجم المجسم
// نفس مقاسات برطمانات المنحل الحقيقية
export const SIZES = [
  { id: 'm', name: '500 غم', factor: 0.55 },
  { id: 'l', name: '1 كغم',  factor: 1 },
];

// الإضافات — price = سعر الحصة الواحدة (لبرطمان 1 كغم، ويتناسب مع الحجم)
export const INGREDIENT_GROUPS = [
  {
    id: 'nuts', name: 'المكسرات', items: [
      { id: 'almond',    name: 'لوز',          price: 12, emoji: '🌰' },
      { id: 'walnut',    name: 'جوز',          price: 14, emoji: '🥜' },
      { id: 'hazelnut',  name: 'بندق',         price: 14, emoji: '🌰' },
      { id: 'pistachio', name: 'فستق حلبي',    price: 20, emoji: '🟢' },
      { id: 'cashew',    name: 'كاجو',         price: 16, emoji: '🥜' },
    ],
  },
  {
    id: 'bee', name: 'منتجات النحل', items: [
      { id: 'pollen',     name: 'حبوب اللقاح',  price: 15, emoji: '🟡' },
      { id: 'royaljelly', name: 'غذاء ملكي',    price: 30, emoji: '⚪' },
      { id: 'propolis',   name: 'عكبر (بروبوليس)', price: 22, emoji: '🟤' },
      { id: 'comb',       name: 'قطعة شهد',     price: 25, emoji: '🍯' },
    ],
  },
  {
    id: 'spice', name: 'نكهات طبيعية', items: [
      { id: 'cinnamon', name: 'عيدان قرفة', price: 8,  emoji: '🪵' },
      { id: 'sesame',   name: 'سمسم محمص', price: 6,  emoji: '⚪' },
    ],
  },
];

export const INGREDIENTS = Object.fromEntries(
  INGREDIENT_GROUPS.flatMap(g => g.items.map(i => [i.id, { ...i, group: g.id }]))
);

export const MAX_PORTIONS = 3; // أقصى عدد حصص لكل إضافة

// منتجات المنحل الأساسية
// jar = إعدادات صورة المجسم الثلاثي الأبعاد للمنتج
export const PRODUCTS = [
  { id: 'p-sidr',   cat: 'pure',  name: 'عسل السدر الجبلي',     desc: 'من خلايانا في الجبال، يُقطف مرة واحدة في الخريف.', price: 120, size: '1 كغم', badge: 'الأكثر طلباً',
    jar: { honey: '#a4560f' } },
  { id: 'p-thyme',  cat: 'pure',  name: 'عسل الزعتر البري',     desc: 'نكهة عطرية دافئة من مراعي الزعتر في أوائل الصيف.', price: 95, size: '1 كغم',
    jar: { honey: '#c97a16' } },
  { id: 'p-citrus', cat: 'pure',  name: 'عسل زهر الحمضيات',     desc: 'عسل فاتح وزهري من بيارات البرتقال والليمون.', price: 75, size: '1 كغم',
    jar: { honey: '#eaa823' } },
  { id: 'p-wild',   cat: 'pure',  name: 'عسل الزهور البرية',    desc: 'خلاصة ربيع كامل من عشرات الأزهار البرية.', price: 70, size: '1 كغم',
    jar: { honey: '#dd921b' } },
  { id: 'p-nuts',   cat: 'mix',   name: 'خلطة البيت بالمكسرات', desc: 'عسل الزهور البرية مع لوز وجوز وبندق محمّص.', price: 110, size: '1 كغم', badge: 'خلطة العائلة',
    jar: { honey: '#dd921b', items: { almond: 2, walnut: 2, hazelnut: 2 } } },
  { id: 'p-energy', cat: 'mix',   name: 'خلطة الطاقة',          desc: 'عسل السدر مع غذاء ملكي وحبوب لقاح — لبداية يوم قوية.', price: 165, size: '500 غم',
    jar: { honey: '#a4560f', items: { royaljelly: 2, pollen: 2 } } },
  { id: 'p-pist',   cat: 'mix',   name: 'عسل بالفستق الحلبي',   desc: 'عسل السمر الفاتح مع فستق حلبي كامل.', price: 130, size: '500 غم',
    jar: { honey: '#efbf3c', items: { pistachio: 3 } } },
  { id: 'p-comb',   cat: 'bee',   name: 'عسل بقطع الشهد',        desc: 'شهد طبيعي كما هو من الإطار، مغمور بعسل الزهور.', price: 140, size: '1 كغم',
    jar: { honey: '#e29a26', items: { comb: 2 } } },
  { id: 'p-pollen', cat: 'bee',   name: 'حبوب لقاح صافية',       desc: 'حبوب لقاح مجففة بلطف، غنية بالبروتين.', price: 110, size: '500 غم',
    jar: { honey: null, pollenFill: true } },
  { id: 'p-prop',   cat: 'bee',   name: 'عسل بالعكبر',           desc: 'عسل الزعتر مع قطع العكبر الطبيعي — داعم للمناعة.', price: 115, size: '500 غم',
    jar: { honey: '#c97a16', items: { propolis: 3 } } },
];

export const CATEGORIES = [
  { id: 'all',  name: 'الكل' },
  { id: 'pure', name: 'عسل صافي' },
  { id: 'mix',  name: 'خلطات المنحل' },
  { id: 'bee',  name: 'منتجات النحل' },
];

export function money(n) {
  return `${Math.round(n)} ${CONFIG.currency}`;
}
