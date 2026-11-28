/** Демо-данные: отметки бездомных животных (ОСВВ) и объявления «Потерялся / Нашёл». Всё вымышлено. */

const PLACES: Record<string, { district: string; spots: string[] }[]> = {
  almaty: [
    { district: "Бостандыкский", spots: ["двор ЖК у Весновки", "у остановки на Тимирязева", "за рынком на Розыбакиева", "парковка у ТРЦ", "у школы на Жандосова"] },
    { district: "Алмалинский", spots: ["двор на Толе би", "у гаражей на Байзакова", "сквер у Абылай хана", "задний двор кафе на Жибек Жолы"] },
    { district: "Ауэзовский", spots: ["пустырь у Саина", "рынок «Алтын Орда»", "двор в мкр. Жетысу", "у остановки на Абая"] },
    { district: "Турксибский", spots: ["у вокзала Алматы-1", "промзона на Суюнбая", "двор на Майлина"] },
    { district: "Медеуский", spots: ["у Зелёного базара", "двор на Пушкина", "парк 28 панфиловцев"] },
    { district: "Наурызбайский", spots: ["стройка в Калкамане", "у арыка на Шаляпина"] },
  ],
  astana: [
    { district: "Есиль", spots: ["у ЭКСПО", "двор ЖК на Кабанбай батыра", "парковка у Mega Silk Way"] },
    { district: "Сарыарка", spots: ["у старого вокзала", "двор на Сейфуллина", "рынок на Абая"] },
    { district: "Алматы", spots: ["промзона на Алаша", "двор на Республики"] },
  ],
};

// детерминированный «случайный» генератор: одинаковые данные при каждом запуске
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];

const PLAN: [string, number][] = [["returned", 20], ["neutered", 9], ["adopted", 5], ["inwork", 5], ["confirmed", 11], ["new", 6], ["rejected", 2]];
const CLINICS = ["aibolit-24", "dostar-vet", "astana-vet-center", "lapa-astana"];

export function streetReports() {
  const out: {
    code: string; city: string; district: string; landmark: string; x: number; y: number; species: string; count: number; condition: string;
    status: string; neutered: boolean; vaccinated: boolean; tag: string | null; clinic: string | null; days: number; note: string | null; reply: string | null;
  }[] = [];
  let n = 0;
  for (const [status, k] of PLAN) {
    for (let i = 0; i < k; i++) {
      n++;
      const city = n % 4 === 0 ? "astana" : "almaty";
      const zones = PLACES[city];
      const zi = Math.floor(rnd() * zones.length);
      const z = zones[zi];
      const done = ["neutered", "returned", "adopted"].includes(status);
      const species = rnd() < 0.68 ? "dog" : "cat";
      const count = species === "dog" ? (rnd() < 0.3 ? 2 + Math.floor(rnd() * 3) : 1) : 1 + Math.floor(rnd() * 2);
      out.push({
        code: `ST-DEMO-${String(n).padStart(2, "0")}`,
        city, district: z.district, landmark: pick(z.spots),
        // районы раскладываем по схеме полосами, чтобы точки группировались
        x: Math.round((8 + (zi / zones.length) * 80 + rnd() * 14) * 10) / 10,
        y: Math.round((10 + rnd() * 80) * 10) / 10,
        species, count,
        condition: status === "new" && i < 2 ? (i ? "puppies" : "injured") : rnd() < 0.15 ? "thin" : "ok",
        status, neutered: done, vaccinated: done,
        tag: done ? `${city === "almaty" ? "ALA" : "AST"}-${2600 + n}` : null,
        clinic: done || status === "inwork" ? CLINICS[(n + (city === "astana" ? 1 : 0)) % 2 + (city === "astana" ? 2 : 0)] : null,
        days: status === "new" ? i : status === "confirmed" ? 2 + i : status === "inwork" ? 6 + i : 14 + Math.floor(rnd() * 120),
        note: species === "dog" && count > 1 ? "Держатся стаей, к людям не подходят, но и не нападают" : null,
        reply: status === "rejected" ? "Повторная отметка: эта стая уже в списке" : status === "returned" ? "Вернули на место, бирка на левом ухе" : null,
      });
    }
  }
  return out;
}

export const LOST = [
  { code: "LF-DEMO-01", kind: "lost", species: "cat", petName: "Персик", color: "ginger", features: "Рыжий кот, белая грудка, на левом ухе маленький надрыв, очень пугливый", chip: true, collar: false, days: 5, city: "almaty", district: "Бостандыкский", landmark: "ЖК у Весновки, выпал с балкона 3 этажа", x: 22, y: 40, name: "Айгерим", hue: "#c97a3a" },
  { code: "LF-DEMO-02", kind: "found", species: "cat", petName: null, color: "ginger", features: "Рыжий кот с белой грудкой, ухо надорвано, ухоженный, прячется под машинами", chip: false, collar: false, days: 2, city: "almaty", district: "Бостандыкский", landmark: "парковка у ТРЦ на Тимирязева", x: 27, y: 46, name: "Нурлан", hue: "#c97a3a" },
  { code: "LF-DEMO-03", kind: "lost", species: "dog", petName: "Джек", color: "tricolor", features: "Джек-рассел, кобель, 3 года, красный ошейник с адресником, откликается на имя", chip: true, collar: true, days: 1, city: "almaty", district: "Медеуский", landmark: "убежал в парке 28 панфиловцев, испугался салюта", x: 64, y: 30, name: "Мария", hue: "#d6a35c" },
  { code: "LF-DEMO-04", kind: "found", species: "dog", petName: null, color: "black", features: "Чёрный крупный пёс, метис лабрадора, синий ошейник без адресника, очень добрый", chip: false, collar: true, days: 3, city: "almaty", district: "Ауэзовский", landmark: "бегал у рынка «Алтын Орда», сейчас на передержке", x: 40, y: 70, name: "Ерлан", hue: "#2a2623" },
  { code: "LF-DEMO-05", kind: "lost", species: "dog", petName: "Буся", color: "cream", features: "Палевая чихуахуа, девочка, розовая шлейка, боится чужих", chip: false, collar: true, days: 9, city: "astana", district: "Есиль", landmark: "двор ЖК на Кабанбай батыра", x: 55, y: 45, name: "Динара", hue: "#e1c497" },
  { code: "LF-DEMO-06", kind: "found", species: "cat", petName: null, color: "grey", features: "Серая кошка, британская, явно домашняя, голубые глаза", chip: false, collar: false, days: 6, city: "astana", district: "Сарыарка", landmark: "подъезд на Сейфуллина", x: 30, y: 52, name: "Асхат", hue: "#8a8a86" },
  { code: "LF-DEMO-07", kind: "lost", species: "cat", petName: "Снежок", color: "white", features: "Белый кот, разные глаза: голубой и жёлтый, кастрирован", chip: true, collar: false, days: 14, city: "almaty", district: "Алмалинский", landmark: "двор на Толе би", x: 38, y: 35, name: "Ольга", hue: "#f4efe6", resolved: true },
  { code: "LF-DEMO-08", kind: "found", species: "dog", petName: null, color: "brown", features: "Коричневый щенок 4 месяца, мальчик, худой, без ошейника", chip: false, collar: false, days: 4, city: "almaty", district: "Турксибский", landmark: "у вокзала Алматы-1", x: 52, y: 15, name: "Самал", hue: "#6b4a32" },
];
