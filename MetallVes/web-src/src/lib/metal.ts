export type DimUnit = "mm" | "in";
export type LenUnit = "mm" | "m" | "in" | "ft";
export type MassUnit = "kg" | "g" | "t" | "lb";

export type ProfileField = { key: string; label: string; hint: string };

export type Profile = {
  id: string;
  name: string;
  sub: string;
  hint: string;
  tone: "a" | "b" | "c" | "d";
  fields: ProfileField[];
};

export type Material = { id: string; name: string; dens: number; group: string };

export const PROFILES: Profile[] = [
  {
    id: "round",
    name: "Круг",
    sub: "Пруток круглый",
    hint: "Вес считается по диаметру и длине.",
    tone: "a",
    fields: [{ key: "d", label: "Диаметр", hint: "Наружный диаметр прутка. Дюйм = 25,4 мм." }],
  },
  {
    id: "square",
    name: "Квадрат",
    sub: "Квадратный пруток",
    hint: "Сторона квадрата, не размер под ключ.",
    tone: "b",
    fields: [{ key: "a", label: "Сторона", hint: "Длина одной грани квадрата." }],
  },
  {
    id: "hex",
    name: "Шестигранник",
    sub: "Размер под ключ",
    hint: "S — расстояние между параллельными гранями.",
    tone: "d",
    fields: [{ key: "s", label: "Размер под ключ S", hint: "Как на штангенциркуле «под ключ», не по углам." }],
  },
  {
    id: "pipe",
    name: "Труба круглая",
    sub: "Бесшовная и электросварная",
    hint: "Нужны наружный диаметр и толщина стенки.",
    tone: "a",
    fields: [
      { key: "d", label: "Наружный диаметр", hint: "Диаметр снаружи, не внутренний." },
      { key: "t", label: "Толщина стенки", hint: "Если стенка больше радиуса — размер неверный." },
    ],
  },
  {
    id: "rect",
    name: "Труба профильная",
    sub: "Квадрат и прямоугольник",
    hint: "Стороны A и B и толщина стенки.",
    tone: "b",
    fields: [
      { key: "a", label: "Сторона A", hint: "Наружный размер." },
      { key: "b", label: "Сторона B", hint: "Для квадрата поставь то же, что и A." },
      { key: "t", label: "Толщина стенки", hint: "Стенка со всех сторон одинаковая." },
    ],
  },
  {
    id: "sheet",
    name: "Лист",
    sub: "Листовой прокат",
    hint: "Длина, ширина и толщина листа.",
    tone: "c",
    fields: [
      { key: "l", label: "Длина", hint: "Длинная сторона листа." },
      { key: "w", label: "Ширина", hint: "Короткая сторона листа." },
      { key: "t", label: "Толщина", hint: "Толщина листа, самое маленькое число." },
    ],
  },
  {
    id: "strip",
    name: "Полоса",
    sub: "Полоса и шина",
    hint: "Ширина и толщина. Длина — отдельным полем.",
    tone: "a",
    fields: [
      { key: "w", label: "Ширина", hint: "Ширина полосы." },
      { key: "t", label: "Толщина", hint: "Толщина полосы. Это не ширина." },
    ],
  },
  {
    id: "angle",
    name: "Уголок",
    sub: "Равнополочный и нет",
    hint: "Две полки и толщина.",
    tone: "d",
    fields: [
      { key: "a", label: "Полка", hint: "Ширина первой полки." },
      { key: "b", label: "Полка", hint: "Вторая полка. У равнополочного такая же." },
      { key: "t", label: "Толщина полки", hint: "Третье число в марке: 50×50×5." },
    ],
  },
  {
    id: "channel",
    name: "Швеллер",
    sub: "П-профиль, упрощённо",
    hint: "Высота, полка и средняя толщина. Для ГОСТ-веса сверь таблицу.",
    tone: "b",
    fields: [
      { key: "h", label: "Высота", hint: "Наружная высота. У марки из списка подставится сама." },
      { key: "b", label: "Полка", hint: "Ширина полки." },
      { key: "s", label: "Стенка", hint: "Толщина стенки." },
      { key: "tf", label: "Толщина полки", hint: "Толщина полки. У серии У полка с уклоном, здесь средняя." },
    ],
  },
  {
    id: "ibeam",
    name: "Двутавр",
    sub: "Балка, упрощённо",
    hint: "Высота, полка и средняя толщина.",
    tone: "c",
    fields: [
      { key: "h", label: "Высота", hint: "Наружная высота балки." },
      { key: "b", label: "Полка", hint: "Ширина полки." },
      { key: "s", label: "Стенка", hint: "Толщина стенки." },
      { key: "tf", label: "Толщина полки", hint: "Толщина полки." },
    ],
  },
  {
    id: "tee",
    name: "Тавр",
    sub: "Т-профиль",
    hint: "Высота стенки, ширина полки и толщина.",
    tone: "b",
    fields: [
      { key: "h", label: "Высота H", hint: "Полная высота тавра." },
      { key: "b", label: "Полка B", hint: "Ширина верхней полки." },
      { key: "t", label: "Толщина", hint: "Толщина стенки и полки." },
    ],
  },
  {
    id: "rebar",
    name: "Арматура",
    sub: "По номинальному диаметру",
    hint: "Считается как круг по номиналу.",
    tone: "d",
    fields: [{ key: "d", label: "Диаметр", hint: "Номинал: 8, 10, 12, 16… Фактический стержень чуть иначе, для заказа этого хватает." }],
  },
  {
    id: "wire",
    name: "Проволока",
    sub: "Катанка и проволока",
    hint: "Как круг малого диаметра.",
    tone: "a",
    fields: [{ key: "d", label: "Диаметр", hint: "Диаметр проволоки." }],
  },
];

export const MATERIALS: Material[] = [
  { id: "steel", name: "Сталь", dens: 7850, group: "Чёрные" },
  { id: "ss", name: "Нержавеющая сталь", dens: 7900, group: "Чёрные" },
  { id: "al", name: "Алюминий", dens: 2700, group: "Цветные" },
  { id: "d16", name: "Дюраль Д16", dens: 2800, group: "Цветные" },
  { id: "brass", name: "Латунь", dens: 8500, group: "Цветные" },
  { id: "cu", name: "Медь", dens: 8960, group: "Цветные" },
  { id: "bronze", name: "Бронза", dens: 8800, group: "Цветные" },
  { id: "zn", name: "Цинк", dens: 7140, group: "Цветные" },
  { id: "cr", name: "Хром", dens: 7190, group: "Цветные" },
  { id: "pb", name: "Свинец", dens: 11340, group: "Цветные" },
  { id: "cast", name: "Чугун", dens: 7200, group: "Чёрные" },
  { id: "au", name: "Золото", dens: 19320, group: "Цветные" },
  { id: "mg", name: "Магний", dens: 1740, group: "Цветные" },
  { id: "ni", name: "Никель", dens: 8900, group: "Цветные" },
  { id: "ti", name: "Титан", dens: 4500, group: "Цветные" },
  { id: "sn", name: "Олово", dens: 7310, group: "Цветные" },
  { id: "ptfe", name: "Тефлон", dens: 2200, group: "Пластики" },
  { id: "ag", name: "Серебро", dens: 10490, group: "Цветные" },
  { id: "pt", name: "Платина", dens: 21450, group: "Цветные" },
  { id: "zr", name: "Цирконий", dens: 6510, group: "Цветные" },
  { id: "mo", name: "Молибден", dens: 10220, group: "Цветные" },
  { id: "pc", name: "Поликарбонат", dens: 1200, group: "Пластики" },
  { id: "cap", name: "Капролон ПА-6", dens: 1150, group: "Пластики" },
  { id: "pmma", name: "Оргстекло", dens: 1190, group: "Пластики" },
  { id: "tex", name: "Текстолит", dens: 1400, group: "Пластики" },
];

export function profileById(id: string): Profile {
  return PROFILES.find((p) => p.id === id) ?? PROFILES[0];
}

export function toMm(value: number, unit: DimUnit | LenUnit): number {
  if (!Number.isFinite(value)) return 0;
  if (unit === "in") return value * 25.4;
  if (unit === "ft") return value * 304.8;
  if (unit === "m") return value * 1000;
  return value;
}

export function fromMm(mm: number, unit: LenUnit): number {
  if (unit === "m") return mm / 1000;
  if (unit === "in") return mm / 25.4;
  if (unit === "ft") return mm / 304.8;
  return mm;
}

export function toKg(value: number, unit: MassUnit): number {
  if (!Number.isFinite(value)) return 0;
  if (unit === "g") return value / 1000;
  if (unit === "t") return value * 1000;
  if (unit === "lb") return value * 0.45359237;
  return value;
}

export function fromKg(kg: number, unit: MassUnit): number {
  if (unit === "g") return kg * 1000;
  if (unit === "t") return kg / 1000;
  if (unit === "lb") return kg / 0.45359237;
  return kg;
}

export function sectionMm2(profileId: string, mm: Record<string, number>): number {
  const g = (k: string) => Math.max(0, mm[k] ?? 0);
  if (profileId === "round" || profileId === "rebar" || profileId === "wire") {
    const d = g("d");
    return (Math.PI * d * d) / 4;
  }
  if (profileId === "square") return g("a") * g("a");
  if (profileId === "hex") return 0.866025403784 * g("s") * g("s");
  if (profileId === "pipe") {
    const d = g("d");
    const t = g("t");
    const inner = d - 2 * t;
    if (inner <= 0) return 0;
    return (Math.PI / 4) * (d * d - inner * inner);
  }
  if (profileId === "rect") {
    const a = g("a");
    const b = g("b");
    const t = g("t");
    const ai = a - 2 * t;
    const bi = b - 2 * t;
    if (ai <= 0 || bi <= 0) return 0;
    return a * b - ai * bi;
  }
  if (profileId === "sheet" || profileId === "strip") return g("t") * g("w");
  if (profileId === "angle") {
    const a = g("a");
    const b = g("b");
    const t = g("t");
    if (!(a > 0 && b > 0 && t > 0) || t >= a || t >= b) return 0;
    return t * (a + b - t);
  }
  if (profileId === "channel" || profileId === "ibeam") {
    const h = g("h");
    const b = g("b");
    const s = g("s") || g("t");
    const tf = g("tf") || s;
    if (!(h > 0 && b > 0 && s > 0 && tf > 0) || 2 * tf >= h || s >= b) return 0;
    return s * (h - 2 * tf) + 2 * b * tf;
  }
  if (profileId === "tee") {
    const h = g("h");
    const b = g("b");
    const t = g("t");
    if (!(h > 0 && b > 0 && t > 0) || t >= h || t >= b) return 0;
    return t * (h + b - t);
  }
  return 0;
}

export function paintAreaM2(profileId: string, mm: Record<string, number>, lengthM: number): number {
  if (!(lengthM > 0)) return 0;
  const m = (k: string) => Math.max(0, (mm[k] ?? 0) / 1000);
  if (profileId === "round" || profileId === "rebar" || profileId === "wire" || profileId === "pipe") {
    return Math.PI * m("d") * lengthM;
  }
  if (profileId === "square") return 4 * m("a") * lengthM;
  if (profileId === "hex") return (6 * m("s")) / Math.sqrt(3) * lengthM;
  if (profileId === "rect") return 2 * (m("a") + m("b")) * lengthM;
  if (profileId === "sheet" || profileId === "strip") return 2 * m("w") * lengthM;
  if (profileId === "angle") return 2 * (m("a") + m("b")) * lengthM;
  if (profileId === "channel" || profileId === "ibeam") return (2 * m("h") + 4 * m("b")) * lengthM;
  if (profileId === "tee") return 2 * (m("h") + m("b")) * lengthM;
  return 0;
}

export function kgPerMeter(areaMm2: number, density: number): number {
  if (areaMm2 <= 0 || density <= 0) return 0;
  return (areaMm2 / 1_000_000) * density;
}

export function stockKey(profileId: string, matId: string, dims: Record<string, number>): string {
  const dimsKey = Object.keys(dims)
    .sort()
    .map((k) => `${k}:${Math.round((dims[k] ?? 0) * 100) / 100}`)
    .join(",");
  return `${profileId}|${matId}|${dimsKey}`;
}

export function trimNum(n: number): string {
  if (!Number.isFinite(n) || n === 0) return "";
  return n.toFixed(4).replace(/\.?0+$/, "");
}

export const CURRENCIES = [
  { id: "RUB", name: "Российский рубль", symbol: "₽" },
  { id: "BYN", name: "Белорусский рубль", symbol: "Br" },
  { id: "KZT", name: "Казахстанский тенге", symbol: "₸" },
  { id: "UZS", name: "Узбекский сум", symbol: "сум" },
  { id: "KGS", name: "Кыргызский сом", symbol: "с" },
  { id: "TJS", name: "Таджикский сомони", symbol: "смн" },
  { id: "AMD", name: "Армянский драм", symbol: "֏" },
  { id: "AZN", name: "Азербайджанский манат", symbol: "₼" },
  { id: "MDL", name: "Молдавский лей", symbol: "L" },
  { id: "TMT", name: "Туркменский манат", symbol: "m" },
  { id: "USD", name: "Доллар США", symbol: "$" },
  { id: "EUR", name: "Евро", symbol: "€" },
  { id: "CNY", name: "Китайский юань", symbol: "¥" },
] as const;

export function currencyById(id: string) {
  return CURRENCIES.find((item) => item.id === id) ?? CURRENCIES[0];
}

export function money(n: number, symbol = "₽"): string {
  return `${Math.round(n).toLocaleString("ru-RU")} ${symbol}`;
}

export function num(n: number, digits = 3): string {
  return n.toLocaleString("ru-RU", { maximumFractionDigits: digits });
}
