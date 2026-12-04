/**
 * Демо-данные Pet Care. Все приюты, животные и люди вымышлены.
 *   npm run setup            — загрузить в пустую базу
 *   tsx prisma/seed.ts --if-empty  — на хостинге: только если база пустая
 */
import { PrismaClient } from "@prisma/client";
import { createCipheriv, createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

// .env для запуска через tsx без Next
if (existsSync(".env")) {
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

import { CLINICS, CLINIC_REVIEWS } from "./clinics";
import { LOST, streetReports } from "./street";
import { ensureSections } from "./sections";

const db = new PrismaClient();
const hash = (pw: string) => {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64")}$${scryptSync(pw, salt, 32).toString("base64")}`;
};
const enc = (text: string) => {
  const key = createHash("sha256").update(process.env.DATA_ENCRYPTION_KEY ?? "dev").digest();
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key, iv);
  const e = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return `v1.${iv.toString("base64url")}.${c.getAuthTag().toString("base64url")}.${e.toString("base64url")}`;
};
const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000);
const inDays = (d: number) => new Date(Date.now() + d * 86_400_000);
const J = (v: unknown) => JSON.stringify(v);

const SHELTERS = [
  {
    slug: "teplyi-nos", name: "Тёплый нос", kind: "shelter", city: "almaty", district: "Алатауский район", address: "ул. Шаляпина, 120/4", mapX: 22, mapY: 58,
    phone: "+7 701 555 12 40", email: "hello@teplynos.kz", instagram: "teply.nos", founded: 2016, capacity: 180, animalsNow: 164,
    about: "Один из крупнейших приютов Алматы. Принимаем собак после ДТП и брошенных животных, лечим, социализируем и ищем семьи. Своя ветклиника на территории и карантинное отделение.",
    visitHours: "Вт–Вс, 11:00–17:00", visitRules: "Посещение по записи через платформу. Детям до 12 лет — со взрослыми. Кормить животных своей едой нельзя.",
    bin: "160940012345", accountNote: "Kaspi Pay и расчётный счёт ОФ «Тёплый нос» в Halyk Bank", hue: 18,
    flags: [1, 1, 1, 1], contact: "Алия Мусина",
  },
  {
    slug: "shans", name: "Фонд «Шанс»", kind: "fund", city: "astana", district: "Есильский район", address: "пр. Туран, 55/2", mapX: 64, mapY: 44,
    phone: "+7 702 410 80 80", email: "info@shans.kz", website: "shans.kz", instagram: "fond.shans", founded: 2014, capacity: 120, animalsNow: 97,
    about: "Фонд помощи бездомным животным Астаны. Программа стерилизации «Отлов — стерилизация — вакцинация — возврат», реабилитация после травм, кошачий дом.",
    visitHours: "Ежедневно, 10:00–18:00", visitRules: "Свободное посещение кошачьего дома. Вольеры собак — с куратором.",
    bin: "140340098765", accountNote: "Расчётный счёт ОФ «Шанс», Kaspi Bank", hue: 152,
    flags: [1, 1, 1, 0], contact: "Ержан Бекмухамедов",
  },
  {
    slug: "kotodom", name: "Котодом на Абая", kind: "foster", city: "almaty", district: "Бостандыкский район", address: "пр. Абая, 150 (передержка)", mapX: 52, mapY: 50,
    phone: "+7 705 300 22 11", instagram: "kotodom.almaty", founded: 2019, capacity: 40, animalsNow: 36,
    about: "Небольшая кошачья передержка в квартире-студии. Беремся за котят-отказников и пожилых кошек, которые хуже всего переносят приют.",
    visitHours: "Сб–Вс, 12:00–16:00", visitRules: "Только по записи, не больше 3 гостей одновременно.",
    accountNote: "Личный счёт куратора, отчёты с чеками публикуются ежемесячно", hue: 32,
    flags: [1, 1, 0, 1], contact: "Дана Ким",
  },
  {
    slug: "drug", name: "Приют «Друг»", kind: "shelter", city: "almaty", district: "Наурызбайский район", address: "мкр. Шугыла, ул. Жуалы, 8", mapX: 12, mapY: 72,
    phone: "+7 707 909 77 01", instagram: "priut.drug", founded: 2011, capacity: 250, animalsNow: 231,
    about: "Старейший частный приют города. Много крупных собак и пожилых животных. Нужны руки: выгул, ремонт вольеров, автоволонтёры.",
    visitHours: "Сб–Вс, 10:00–16:00", visitRules: "Закрытая обувь, подписать правила безопасности на входе.",
    bin: "110540011122", accountNote: "Расчётный счёт ОФ «Друг», Forte Bank", hue: 150,
    flags: [1, 1, 1, 0], contact: "Сергей Пак",
  },
  {
    slug: "zhan", name: "Муниципальный приют «Жан»", kind: "municipal", city: "shymkent", district: "Абайский район", address: "ул. Капал батыра, 2А", mapX: 40, mapY: 62,
    phone: "+7 725 250 10 10", founded: 2022, capacity: 300, animalsNow: 214,
    about: "Городской приют Шымкента, работает по закону об ответственном обращении с животными. Отлов, стерилизация, вакцинация и пристройство.",
    visitHours: "Пн–Пт, 10:00–17:00", visitRules: "Посещение с удостоверением личности.",
    bin: "220440055566", accountNote: "Пожертвования вещами; деньги — через партнёрский фонд", hue: 200,
    flags: [1, 1, 0, 0], contact: "Гульнара Ахметова",
  },
  {
    slug: "laskovyi-dom", name: "Ласковый дом", kind: "shelter", city: "astana", district: "Алматинский район", address: "ул. Шокана Валиханова, 31", mapX: 36, mapY: 66,
    phone: "+7 708 222 31 31", instagram: "laskovy.dom", founded: 2018, capacity: 90, animalsNow: 81,
    about: "Приют для собак мелких и средних пород, которые не выживают в больших вольерах. Каждая собака живёт в тёплом помещении.",
    visitHours: "Ср–Вс, 12:00–18:00", visitRules: "Запись через платформу, приезжайте за 10 минут.",
    bin: "180540033344", accountNote: "Расчётный счёт ОФ «Ласковый дом», Jusan Bank", hue: 40,
    flags: [1, 0, 1, 1], contact: "Ольга Рахимова",
  },
  {
    slug: "step-by-step", name: "Шаг за шагом", kind: "foster", city: "karaganda", district: "Октябрьский район", address: "ул. Ерубаева, 12", mapX: 50, mapY: 40,
    phone: "+7 701 888 45 45", founded: 2025, capacity: 25, animalsNow: 18,
    about: "Новая передержка для собак после травм позвоночника. Подали заявку на проверку.",
    visitHours: "По договорённости", visitRules: "Только после звонка куратору.",
    accountNote: "Счёт будет подтверждён после проверки документов", hue: 260,
    flags: [0, 0, 0, 0], contact: "Мария Ли", pending: true,
  },
];

type P = {
  name: string; species: "dog" | "cat"; sex: "f" | "m"; age: number; size: "s" | "m" | "l"; breed?: string; coat: object; story: string;
  character: string[]; energy: 1 | 2 | 3; shelter: string; curator: string; status?: string; kids?: boolean; cats?: boolean; dogs?: boolean;
  first?: boolean; special?: string; arrived: number;
};

const PETS: P[] = [
  { name: "Бублик", species: "dog", sex: "m", age: 26, size: "m", coat: { base: "#b98a5a", light: "#efdcc0", pattern: "blaze", ears: "flop" }, story: "Бублика нашли зимой у остановки в Алатауском районе: худой, но удивительно доверчивый. За полгода в приюте он научился ходить на поводке и выучил «сидеть» и «рядом». Обожает детей и долгие прогулки по парку.", character: ["ласковый", "любит детей", "знает команды"], energy: 2, shelter: "teplyi-nos", curator: "Алия", arrived: 190, cats: true },
  { name: "Луна", species: "dog", sex: "f", age: 14, size: "l", coat: { base: "#2a2623", light: "#c58a5a", accent: "#c58a5a", pattern: "points", ears: "up" }, story: "Луна — молодая, умная и очень спортивная. Ей нужен активный хозяин, который готов бегать, ходить в горы и заниматься с кинологом. С собаками дружит, кошек гоняет.", character: ["активная", "умная", "для опытных"], energy: 3, shelter: "teplyi-nos", curator: "Алия", arrived: 80, first: false, cats: false },
  { name: "Пятнышко", species: "dog", sex: "f", age: 48, size: "s", coat: { base: "#e9dcc6", accent: "#7a4e32", pattern: "mask", ears: "semi" }, story: "Маленькая и спокойная, идеально подойдёт для квартиры. Пятнышко жила у пожилой хозяйки, которая переехала к детям. Привыкла к дому, к лотку-пелёнке и к размеренному режиму.", character: ["спокойная", "для квартиры", "приучена к дому"], energy: 1, shelter: "laskovyi-dom", curator: "Ольга", arrived: 45, cats: true },
  { name: "Граф", species: "dog", sex: "m", age: 84, size: "l", coat: { base: "#8a8c8e", light: "#f2ede4", pattern: "tuxedo", ears: "up" }, story: "Граф — благородный пёс с седой мордой. Семь лет он охранял дачу, пока хозяева не продали участок вместе с ним. Новые владельцы привезли его в приют. Он спокоен, послушен и ждёт тихой семьи с двором.", character: ["взрослый", "спокойный", "охранник"], energy: 1, shelter: "drug", curator: "Сергей", arrived: 410, kids: true },
  { name: "Ириска", species: "cat", sex: "f", age: 8, size: "s", coat: { base: "#c9783f", accent: "#a4592a", pattern: "tabby", eyes: "#9fb04a" }, story: "Рыжая хулиганка из коробки у подъезда. Любит прятаться в пакетах и охотиться на шнурки. Привита, приучена к лотку и когтеточке.", character: ["игривая", "котёнок", "ладит с детьми"], energy: 3, shelter: "kotodom", curator: "Дана", arrived: 35, cats: true },
  { name: "Маркиз", species: "cat", sex: "m", age: 60, size: "m", coat: { base: "#2a2623", light: "#f4efe6", pattern: "tuxedo", eyes: "#d2a83a" }, story: "Кот в смокинге и с манерами. Маркиз пять лет прожил в семье, которая уехала за границу. Любит сидеть на подоконнике и мурчать на коленях по вечерам.", character: ["спокойный", "любит руки", "взрослый"], energy: 1, shelter: "kotodom", curator: "Дана", arrived: 120, cats: true },
  { name: "Сапфира", species: "cat", sex: "f", age: 30, size: "s", coat: { base: "#f1e7d8", accent: "#6b5243", pattern: "points", eyes: "#6fa3c8" }, story: "Голубоглазая метиска тайской кошки. Разговорчивая, ходит хвостиком и встречает у двери. Нужна семья без других кошек: ревнует.", character: ["разговорчивая", "единственная кошка"], energy: 2, shelter: "shans", curator: "Айым", arrived: 60, cats: false },
  { name: "Тыковка", species: "cat", sex: "f", age: 18, size: "s", coat: { base: "#f4efe6", accent: "#c9783f", pattern: "patch", eyes: "#c9a43a" }, story: "Трёхцветная красавица, которую подобрали волонтёры с промзоны. Немного стесняется незнакомцев, но через пару дней спит рядом на подушке.", character: ["нежная", "стеснительная"], energy: 2, shelter: "shans", curator: "Айым", arrived: 75, status: "reserved", cats: true },
  { name: "Шерхан", species: "cat", sex: "m", age: 36, size: "m", coat: { base: "#8a7a6a", accent: "#4f4339", pattern: "tabby", eyes: "#b9c35a" }, story: "Полосатый кот с травмой лапы, которую вылечили в фонде. Хромает чуть-чуть и совсем не грустит. Подходит для спокойного дома.", character: ["спокойный", "особый уход"], energy: 1, shelter: "shans", curator: "Айым", arrived: 140, special: "Хромота задней лапы, не мешает жить. Без прыжков с высоты." },
  { name: "Барни", species: "dog", sex: "m", age: 10, size: "m", coat: { base: "#e1c08f", light: "#f6ead6", pattern: "solid", ears: "flop" }, story: "Щенок-подросток, весёлый и неуклюжий. Прошёл карантин, привит, учит команды. Вырастет в средний размер, около 18 кг.", character: ["щенок", "весёлый", "учится быстро"], energy: 3, shelter: "drug", curator: "Сергей", arrived: 40 },
  { name: "Зефир", species: "dog", sex: "m", age: 38, size: "m", coat: { base: "#f2ede4", accent: "#d6b48a", pattern: "patch", ears: "semi" }, story: "Белый пушистый метис ретривера. Зефир любит людей, мяч и поездки на машине, а дома ведёт себя тихо. Отлично подходит для первой собаки.", character: ["первая собака", "для квартиры", "дружелюбный"], energy: 2, shelter: "laskovyi-dom", curator: "Ольга", arrived: 30, cats: true },
  { name: "Найда", species: "dog", sex: "f", age: 72, size: "m", coat: { base: "#7a4e32", light: "#d9a877", pattern: "blaze", ears: "semi" }, story: "Найда прожила жизнь на цепи у строительного вагончика. Сейчас учится доверять людям и уже приносит мячик. Нужна семья с частным домом и терпением.", character: ["взрослая", "в частный дом", "учится доверию"], energy: 2, shelter: "teplyi-nos", curator: "Ринат", arrived: 260, kids: false },
  { name: "Мята", species: "cat", sex: "f", age: 4, size: "s", coat: { base: "#9a9b9d", accent: "#6d6e70", pattern: "tabby", eyes: "#8fb66b" }, story: "Серый котёнок из «кошачьего декабря». Мурчит, как трактор, ест всё и требует внимания.", character: ["котёнок", "ласковая"], energy: 3, shelter: "kotodom", curator: "Дана", arrived: 14, cats: true },
  { name: "Рыжик", species: "dog", sex: "m", age: 50, size: "m", coat: { base: "#c9783f", light: "#f2dcc0", pattern: "tuxedo", ears: "up" }, story: "Рыжик — приветливый пёс, который был талисманом автомойки, пока её не закрыли. Ладит со всеми собаками и кошками, любит машины и поездки.", character: ["ладит с кошками", "любит поездки"], energy: 2, shelter: "zhan", curator: "Гульнара", arrived: 95, cats: true },
  { name: "Буран", species: "dog", sex: "m", age: 30, size: "l", coat: { base: "#ece4d8", accent: "#b8a48a", pattern: "solid", ears: "up" }, story: "Крупный белый пёс, похожий на алабая. Спокойный, но серьёзный, нужен опытный хозяин и вольер в частном доме.", character: ["крупный", "для опытных", "охранник"], energy: 2, shelter: "zhan", curator: "Гульнара", arrived: 180, first: false, kids: false },
  { name: "Соня", species: "cat", sex: "f", age: 120, size: "m", coat: { base: "#f4efe6", accent: "#2a2623", pattern: "patch", eyes: "#c9a43a" }, story: "Соне 10 лет, и она ищет тихий дом, чтобы встретить старость в тепле. Спит на батарее, мурлычет и совсем не доставляет хлопот.", character: ["пожилая", "спокойная", "для пожилых людей"], energy: 1, shelter: "kotodom", curator: "Дана", arrived: 220 },
  { name: "Чара", species: "dog", sex: "f", age: 20, size: "m", coat: { base: "#2a2623", light: "#e6ddd0", pattern: "tuxedo", ears: "flop" }, story: "Чёрная с белым грудкой, умница и отличница послушания. Прошла курс у кинолога, знает 8 команд. Готова к жизни в квартире.", character: ["знает команды", "для квартиры", "ладит с детьми"], energy: 2, shelter: "drug", curator: "Сергей", arrived: 100 },
  { name: "Кекс", species: "dog", sex: "m", age: 96, size: "s", coat: { base: "#b5a28a", accent: "#6a5a4a", pattern: "mask", ears: "flop" }, story: "Старичок Кекс плохо видит одним глазом, но прекрасно чувствует людей. Ищет спокойную семью, где не бывает громко.", character: ["пожилой", "особый уход", "очень нежный"], energy: 1, shelter: "laskovyi-dom", curator: "Ольга", arrived: 300, special: "Катаракта на левом глазу, капли раз в день." },
  { name: "Ветер", species: "dog", sex: "m", age: 22, size: "l", coat: { base: "#a07850", light: "#e8d2b0", accent: "#4a3a2a", pattern: "points", ears: "up" }, story: "Метис овчарки, быстрый и смышлёный. Ветер прошёл реабилитацию после перелома и снова бегает. Подойдёт спортивной семье.", character: ["активный", "умный", "спорт"], energy: 3, shelter: "shans", curator: "Ерлан", arrived: 150 },
  { name: "Фиалка", species: "cat", sex: "f", age: 40, size: "s", coat: { base: "#4a4240", accent: "#2a2623", pattern: "solid", eyes: "#d2a83a" }, story: "Чёрная кошка, которую долго не брали из-за суеверий. Очень ласковая, любит спать под одеялом.", character: ["ласковая", "домашняя"], energy: 1, shelter: "shans", curator: "Айым", arrived: 330, cats: true },
  { name: "Тоша", species: "dog", sex: "m", age: 16, size: "s", coat: { base: "#d9b88a", light: "#f6ead6", accent: "#a07850", pattern: "blaze", ears: "semi" }, story: "Маленький, рыжеватый и очень весёлый. Тоша нашёлся в коробке у ветклиники. Обожает игрушки-пищалки.", character: ["игривый", "для квартиры", "первая собака"], energy: 2, shelter: "teplyi-nos", curator: "Ринат", arrived: 25, status: "reserved", cats: true },
  { name: "Альма", species: "dog", sex: "f", age: 60, size: "l", coat: { base: "#6b4a32", light: "#c89a6a", accent: "#2a2623", pattern: "points", ears: "flop" }, story: "Альма — бывшая домашняя собака, хозяин умер. Спокойная, хорошо воспитана и ходит без поводка рядом. Скучает по дому.", character: ["воспитанная", "взрослая", "ладит с детьми"], energy: 2, shelter: "drug", curator: "Сергей", arrived: 200, status: "adopted" },
];

async function main() {
  const ifEmpty = process.argv.includes("--if-empty");
  if (ifEmpty && (await db.shelter.count()) > 0) {
    console.log("База уже с данными — демо-данные не загружаются");
    await ensureClinics();
    await ensureStreet();
    await ensureDemoMember();
    await ensureUrgent();
    await ensureDemoFlags();
    await ensureSections(db, enc);
    await ensureOwnerSafe();
    await ensureStockPhotos();
    return;
  }
  // очищаем в порядке зависимостей
  await db.auditLog.deleteMany();
  await db.notification.deleteMany();
  await db.supplierPay.deleteMany();
  await db.story.deleteMany();
  await db.wish.deleteMany();
  await db.showVote.deleteMany();
  await db.lostResponse.deleteMany();
  await db.lostPost.deleteMany();
  await db.streetReport.deleteMany();
  await db.booking.deleteMany();
  await db.clinic.deleteMany();
  await db.session.deleteMany();
  await db.user.deleteMany();
  await db.complaint.deleteMany();
  await db.shelter.deleteMany();

  const shelterIds: Record<string, string> = {};
  for (const s of SHELTERS) {
    const { flags, contact, pending, ...data } = s;
    const created = await db.shelter.create({
      data: {
        ...data,
        checkDocs: !!flags[0], checkVisit: !!flags[1], checkReports: !!flags[2], checkCommunity: !!flags[3],
        verifiedAt: pending ? null : daysAgo(30 + data.founded % 200),
        status: pending ? "pending" : "published",
        contactName: contact,
        contactEnc: enc(data.phone),
        createdAt: pending ? daysAgo(2) : daysAgo(400),
      },
    });
    shelterIds[s.slug] = created.id;
  }

  const petIds: Record<string, string> = {};
  let n = 1;
  for (const p of PETS) {
    const slug = `${translit(p.name)}-${n}`;
    const pet = await db.pet.create({
      data: {
        slug, number: n, name: p.name, species: p.species, sex: p.sex, ageMonths: p.age, size: p.size, breed: p.breed ?? "Метис",
        coat: J(p.coat), story: p.story, character: J(p.character), energy: p.energy,
        vaccinated: true, sterilized: p.age >= 6, chipped: p.age >= 4,
        specialNeeds: p.special, goodKids: p.kids ?? true, goodCats: p.cats ?? false, goodDogs: p.dogs ?? true, firstTimeOk: p.first ?? p.energy < 3,
        status: p.status ?? "available", arrivedAt: daysAgo(p.arrived), curator: p.curator, shelterId: shelterIds[p.shelter],
      },
    });
    petIds[p.name] = pet.id;
    n++;
  }

  // Запросы помощи
  const REQ = [
    { s: "teplyi-nos", title: "Сухой корм для крупных собак", category: "food", urgency: "urgent", unit: "кг", needed: 400, covered: 260, details: "Корм заканчивается через 5 дней. Подойдёт любой корм для взрослых собак крупных пород, мешки по 15–20 кг.", dropoff: "Приют, ул. Шаляпина 120/4, ежедневно 10–18", deadline: 5, status: "progress", updates: [["received", "Получили 120 кг от Дмитрия и магазина «Зоомир»"], ["received", "Ещё 140 кг привезли автоволонтёры «Лапы помощи»"]] },
    { s: "teplyi-nos", title: "Антибиотик для Найды после операции", category: "meds", urgency: "urgent", unit: "уп", needed: 6, covered: 2, details: "Синулокс 250 мг, курс 3 недели. Назначение ветеринара приложено к запросу и проверено модератором.", dropoff: "Ветклиника приюта", deadline: 3, status: "open", pet: "Найда" },
    { s: "drug", title: "Доски и сетка-рабица для 6 вольеров", category: "equipment", urgency: "soon", unit: "вольеров", needed: 6, covered: 1, details: "Зимой ветер ломает старые вольеры. Нужны материалы: доска 50×150, сетка, саморезы. Или деньги на материалы — смета в сборе.", dropoff: "Приют «Друг», мкр. Шугыла", deadline: 12, status: "open" },
    { s: "drug", title: "Отвезти 4 собак на стерилизацию", category: "transport", urgency: "soon", unit: "поездки", needed: 2, covered: 0, details: "В субботу утром: приют → клиника «Айболит» (Абая/Розыбакиева) и обратно вечером. Нужна машина с багажником или кроссовер, переноски даём.", dropoff: "Выезд из приюта в 9:00", deadline: 4, status: "open" },
    { s: "kotodom", title: "Наполнитель и пелёнки для котят", category: "food", urgency: "normal", unit: "уп", needed: 40, covered: 31, details: "Комкующийся наполнитель 10 л и одноразовые пелёнки 60×60.", dropoff: "Пр. Абая 150, по договорённости", deadline: 14, status: "progress", updates: [["received", "Пришли 20 упаковок наполнителя из «Зоомаркета»"]] },
    { s: "shans", title: "Утеплённые будки к зиме", category: "equipment", urgency: "urgent", unit: "шт", needed: 15, covered: 15, details: "Будки с утеплителем для вольеров реабилитации.", dropoff: "Фонд «Шанс», пр. Туран 55/2", deadline: -2, status: "done", updates: [["received", "Собрали 15 будок на субботнике"], ["done", "Все будки стоят в вольерах. Спасибо 23 людям, которые откликнулись!"]] },
    { s: "shans", title: "Корм для кошек с почечной недостаточностью", category: "food", urgency: "soon", unit: "кг", needed: 30, covered: 8, details: "Лечебная диета Renal для 6 пожилых кошек. Покупка по назначению ветеринара фонда.", dropoff: "Кошачий дом фонда", deadline: 10, status: "open" },
    { s: "laskovyi-dom", title: "Капли для Кекса на 3 месяца", category: "meds", urgency: "normal", unit: "фл", needed: 6, covered: 3, details: "Глазные капли по назначению ветеринара (рецепт проверен).", dropoff: "Ласковый дом, ул. Валиханова 31", deadline: 20, status: "open", pet: "Кекс" },
    { s: "zhan", title: "Миски из нержавейки", category: "equipment", urgency: "normal", unit: "шт", needed: 80, covered: 20, details: "Пластиковые миски грызут и бьют. Нужны металлические миски 1–2 л.", dropoff: "Приют «Жан», ул. Капал батыра 2А", deadline: 25, status: "open" },
    { s: "teplyi-nos", title: "Фотограф для 20 новых собак", category: "other", urgency: "normal", unit: "съёмка", needed: 1, covered: 0, details: "Хорошее фото удваивает шанс пристройства. Нужен фотограф на 3 часа в выходной.", dropoff: "Приют «Тёплый нос»", deadline: 15, status: "open" },
    { s: "drug", title: "Оплатить анализы для 3 собак", category: "vet", urgency: "soon", unit: "собак", needed: 3, covered: 0, details: "Биохимия крови перед операциями. Счёт клиники приложен.", dropoff: "Оплата напрямую клинике «Айболит»", deadline: 7, status: "moderation" },
  ] as const;
  for (const r of REQ) {
    const req = await db.helpRequest.create({
      data: {
        shelterId: shelterIds[r.s], title: r.title, category: r.category, urgency: r.urgency, unit: r.unit, needed: r.needed, covered: r.covered,
        details: r.details, dropoff: r.dropoff, deadline: inDays(r.deadline), status: r.status, verifiedBy: r.status === "moderation" ? null : "Модератор Асель",
        petId: "pet" in r && r.pet ? petIds[r.pet] : null, createdAt: daysAgo(6),
      },
    });
    await db.helpUpdate.create({ data: { requestId: req.id, text: "Запрос проверен модератором: документы и потребность подтверждены", kind: "info", createdAt: daysAgo(5) } });
    if ("updates" in r)
      for (const [i, [kind, text]] of r.updates.entries())
        await db.helpUpdate.create({ data: { requestId: req.id, kind, text, createdAt: daysAgo(4 - i * 2) } });
    if (r.covered > 0)
      await db.pledge.create({ data: { code: `PL-DEMO-${req.id.slice(-4).toUpperCase()}`, requestId: req.id, name: "Дмитрий", contactEnc: enc("+7 777 123 45 67"), amount: Math.min(r.covered, Math.ceil(r.needed / 4)), way: "bring", status: "received" } });
  }

  // Сборы
  const FUND = [
    { slug: "operation-nayda", s: "teplyi-nos", pet: "Найда", title: "Операция на суставе для Найды", purpose: "Операция и 3 недели реабилитации", story: "У Найды после жизни на цепи разрушен тазобедренный сустав. Без операции она перестанет ходить через полгода. Клиника выставила счёт — он приложен к сбору и проверен модератором.", goal: 420000, raised: 318500, donors: 87, breakdown: [["Операция (счёт клиники № 1187)", 280000], ["Стационар 5 дней", 75000], ["Реабилитация и лекарства", 65000]], deadline: 12, status: "active" },
    { slug: "winter-feed-drug", s: "drug", title: "Корм на зиму для 231 собаки", purpose: "Три месяца сухого корма", story: "Зимой собаки едят на треть больше. Мы закупаем корм оптом у производителя по договору: накладные будут в отчёте.", goal: 1800000, raised: 742000, donors: 214, breakdown: [["Корм 3 т (договор с поставщиком)", 1620000], ["Доставка", 180000]], deadline: 30, status: "active" },
    { slug: "sterilization-shans", s: "shans", title: "Стерилизация 50 уличных кошек", purpose: "Программа ОСВВ в Есильском районе", story: "Одна кошка за 5 лет — это сотни котят на улице. Стерилизуем, вакцинируем и возвращаем в колонии под присмотр опекунов.", goal: 750000, raised: 750000, donors: 301, breakdown: [["Стерилизация 50 × 12 000 ₸", 600000], ["Вакцинация", 100000], ["Отлов и транспорт", 50000]], deadline: -5, status: "reported" },
    { slug: "kittens-december", s: "kotodom", title: "Котята декабря", purpose: "Вакцинация и первые месяцы 14 котят", story: "За ноябрь к нам попали 14 котят-отказников. Нужно привить, обработать и выкормить до пристройства.", goal: 210000, raised: 96000, donors: 41, breakdown: [["Вакцины 14 × 2 дозы", 112000], ["Корм для котят", 63000], ["Обработка от паразитов", 35000]], deadline: 20, status: "active" },
    { slug: "warm-rooms-laskovyi", s: "laskovyi-dom", title: "Тёплый пол для щенячьей", purpose: "Ремонт пола в помещении для щенков", story: "Щенки до 4 месяцев болеют от холодного бетонного пола. Нужен тёплый пол на 24 м².", goal: 380000, raised: 380000, donors: 129, breakdown: [["Материалы", 240000], ["Работа мастеров", 140000]], deadline: -20, status: "reported" },
  ];
  for (const f of FUND) {
    const fr = await db.fundraiser.create({
      data: {
        slug: f.slug, shelterId: shelterIds[f.s], petId: f.pet ? petIds[f.pet] : null, title: f.title, purpose: f.purpose, story: f.story,
        goal: f.goal, raised: f.raised, donors: f.donors, breakdown: J(f.breakdown.map(([label, amount]) => ({ label, amount }))),
        deadline: inDays(f.deadline), status: f.status, createdAt: daysAgo(25),
      },
    });
    const names = ["Асель", null, "Тимур", "Жанна", null, "Команда Aureon", "Алина", null, "Нурлан"];
    for (let i = 0; i < 6; i++)
      await db.donation.create({ data: { code: `DN-${fr.id.slice(-4).toUpperCase()}-${i}`, fundraiserId: fr.id, amount: [5000, 2000, 10000, 3000, 25000, 1000][i], name: names[(i + f.slug.length) % names.length], message: i === 0 ? "Держись!" : i === 2 ? "Пусть найдёт дом" : null, createdAt: daysAgo(i * 2 + 1) } });
    if (f.status === "reported" || f.raised > f.goal / 2) {
      const items = (f.status === "reported" ? f.breakdown : f.breakdown.slice(0, 1)) as [string, number][];
      for (const [label, amount] of items)
        await db.fundReport.create({ data: { fundraiserId: fr.id, label, amount: f.status === "reported" ? amount : Math.round(amount * 0.5), receipt: `Чек/счёт № ${1000 + Math.round(amount / 1000)}`, checked: true } });
    }
  }

  // Волонтёрские задачи
  const OPP = [
    { s: "teplyi-nos", title: "Выгул собак в выходные", kind: "walk", skills: ["animals"], when: "weekend", hours: 3, spots: 12, taken: 7, details: "Гуляем с собаками по тропе у приюта. Инструктаж на месте, первая прогулка с куратором." },
    { s: "teplyi-nos", title: "Фотосессия новых собак", kind: "photo", skills: ["photo"], when: "weekend", hours: 3, spots: 2, taken: 0, details: "20 новых собак без фото. Хорошие снимки удваивают шанс пристройства." },
    { s: "drug", title: "Ремонт вольеров", kind: "repair", skills: ["hands"], when: "weekend", hours: 5, spots: 6, taken: 2, details: "Меняем доски и сетку. Инструменты есть, нужны руки и опыт работы с шуруповёртом." },
    { s: "drug", title: "Автоволонтёр: поездки в клинику", kind: "transport", skills: ["car"], when: "flexible", hours: 3, spots: 4, taken: 1, details: "Отвезти собак на операции и обратно. Переноски и сопровождающий — от приюта." },
    { s: "kotodom", title: "Временная передержка котят", kind: "foster", skills: ["animals"], when: "flexible", hours: 1, spots: 5, taken: 2, details: "Взять 1–2 котят домой на 2–4 недели до пристройства. Корм и лоток даём, ветеринар на связи." },
    { s: "kotodom", title: "Тексты для анкет котов", kind: "smm", skills: ["texts"], when: "flexible", hours: 2, spots: 3, taken: 1, details: "Помочь написать живые истории для 15 котов. Можно удалённо.", remote: true },
    { s: "shans", title: "Уборка кошачьего дома", kind: "clean", skills: [], when: "weekday", hours: 2, spots: 8, taken: 3, details: "Уборка, мытьё мисок, смена наполнителя. Без опыта, всему научим." },
    { s: "shans", title: "Ветврач на день стерилизации", kind: "vet", skills: ["vet"], when: "weekend", hours: 6, spots: 2, taken: 1, details: "Нужен ассистент хирурга с ветобразованием в день массовой стерилизации." },
    { s: "laskovyi-dom", title: "Вечерний выгул малышей", kind: "walk", skills: ["animals"], when: "evening", hours: 2, spots: 6, taken: 4, details: "Выгул маленьких собак после работы, с 18:00 до 20:00." },
    { s: "zhan", title: "Урок доброты в школе", kind: "event", skills: ["kids", "events"], when: "weekday", hours: 2, spots: 3, taken: 0, details: "Провести урок в школе по готовому сценарию: как понимать животных и почему нельзя бросать питомцев." },
    { s: "teplyi-nos", title: "Ведение Instagram приюта", kind: "smm", skills: ["texts", "photo"], when: "flexible", hours: 3, spots: 1, taken: 0, details: "3 публикации в неделю, удалённо. Фото и истории даём.", remote: true },
    { s: "drug", title: "День знакомств в ТРЦ", kind: "event", skills: ["events", "animals"], when: "weekend", hours: 6, spots: 10, taken: 6, details: "Помочь провести выездной день знакомств: собаки, анкеты, разговоры с гостями.", date: 9 },
  ];
  for (const o of OPP)
    await db.opportunity.create({
      data: { shelterId: shelterIds[o.s], title: o.title, kind: o.kind, skills: J(o.skills), when: o.when, hours: o.hours, spots: o.spots, taken: o.taken, details: o.details, remote: !!o.remote, date: "date" in o ? inDays(o.date as number) : null },
    });

  // Анкеты усыновления (для кабинета приюта)
  const tn = await db.pet.findMany({ where: { shelterId: shelterIds["teplyi-nos"] } });
  const APPS = [
    { pet: "Бублик", name: "Айгерим", contact: "+7 701 234 56 78", channel: "whatsapp", housing: "flat", experience: "had", family: "Муж и сын 8 лет", readiness: 86, status: "call", message: "Сын давно мечтает о собаке, у нас рядом парк." },
    { pet: "Тоша", name: "Виктор", contact: "+7 777 765 43 21", channel: "call", housing: "flat", experience: "none", family: "Живу один, работаю из дома", readiness: 78, status: "meeting", message: null },
    { pet: "Луна", name: "Марат", contact: "@marat_run", channel: "telegram", housing: "house", experience: "has", family: "Жена, есть вторая собака", readiness: 92, status: "new", message: "Бегаю марафоны, ищу напарника." },
  ];
  for (const [i, a] of APPS.entries()) {
    const pet = tn.find((p) => p.name === a.pet);
    if (!pet) continue;
    await db.application.create({ data: { code: `AD-DEMO-0${i + 1}`, petId: pet.id, name: a.name, contactEnc: enc(a.contact), channel: a.channel, city: "almaty", housing: a.housing, experience: a.experience, family: a.family, readiness: a.readiness, status: a.status, message: a.message, createdAt: daysAgo(3) } });
  }

  // Команда
  const ownerEmail = (process.env.OWNER_EMAIL ?? "owner@petcare.kz").toLowerCase();
  const demo = process.env.DEMO_PASSWORD ?? "PetCare-Demo-2026";
  // без ADMIN_PASSWORD владелец получает случайный пароль, а не публичный демо-пароль
  const ownerPw = process.env.ADMIN_PASSWORD || randomBytes(12).toString("base64url");
  if (!process.env.ADMIN_PASSWORD) console.log(`⚠ ADMIN_PASSWORD не задан. Пароль владельца ${ownerEmail}: ${ownerPw}`);
  await db.user.create({ data: { email: ownerEmail, name: "Владелец Pet Care", role: "owner", passwordHash: hash(ownerPw) } });
  await db.user.create({ data: { email: "moderator@petcare.kz", name: "Модератор Асель", role: "moderator", passwordHash: hash(demo) } });
  await db.user.create({ data: { email: "shelter@petcare.kz", name: "Алия Мусина · Тёплый нос", role: "shelter", shelterId: shelterIds["teplyi-nos"], passwordHash: hash(demo) } });

  await db.complaint.create({ data: { target: "request:demo", reason: "Подозрение на повторный сбор", details: "Похожий сбор видел в Instagram месяц назад", status: "new" } });
  await db.auditLog.create({ data: { userName: "Модератор Асель", action: "Проверила выезд в приют", target: "Тёплый нос" } });

  await ensureClinics();
  await ensureStreet();
  await ensureDemoMember();
  await ensureUrgent();
  await ensureDemoFlags();
  await ensureSections(db, enc);
  await ensureOwnerSafe();
  await ensureStockPhotos();
  console.log(`✓ ${SHELTERS.length} приютов, ${PETS.length} животных, ${REQ.length} запросов, ${FUND.length} сборов, ${OPP.length} волонтёрских задач`);
}

/** Владелец не должен жить с публичным демо-паролем (так было в ранних версиях, если не задать ADMIN_PASSWORD).
 *  Задан ADMIN_PASSWORD — ставим его при деплое. Не задан — предупреждаем: вход владельца с демо-паролем закрыт в коде. */
async function ensureOwnerSafe() {
  const PUBLIC = "PetCare-Demo-2026";
  const matches = (pw: string, stored: string) => {
    const [alg, salt, h] = stored.split("$");
    if (alg !== "scrypt" || !salt || !h) return false;
    const want = Buffer.from(h, "base64");
    const got = scryptSync(pw, Buffer.from(salt, "base64"), want.length);
    return got.length === want.length && timingSafeEqual(got, want);
  };
  const pw = process.env.ADMIN_PASSWORD;
  for (const o of await db.user.findMany({ where: { role: "owner" } })) {
    if (!matches(PUBLIC, o.passwordHash)) continue;
    if (pw && pw !== PUBLIC && pw.length >= 10) {
      await db.user.update({ where: { id: o.id }, data: { passwordHash: hash(pw), passwordAt: new Date(), failedLogins: 0, lockedUntil: null } });
      await db.session.deleteMany({ where: { userId: o.id } });
      console.log(`✓ Пароль владельца ${o.email} заменён на ADMIN_PASSWORD (был публичный демо-пароль)`);
    } else {
      console.warn(`⚠ У владельца ${o.email} публичный демо-пароль. Задайте ADMIN_PASSWORD (10+ символов) в настройках хостинга и перезапустите деплой.`);
    }
  }
}

/** Всё, что пришло из стартовых данных, помечается «Пример». Настоящие приюты и клиники, добавленные позже, не затрагиваются. */
async function ensureDemoFlags() {
  await db.shelter.updateMany({ where: { slug: { in: SHELTERS.map((s) => s.slug) }, demo: false }, data: { demo: true } });
  await db.clinic.updateMany({ where: { slug: { in: CLINICS.map((c) => c.slug) }, demo: false }, data: { demo: true } });
}

/** Ветклиники с отзывами. Добавляются и в уже заполненную базу, если клиник там ещё нет. */
async function ensureClinics() {
  if ((await db.clinic.count()) > 0) return;
  for (const c of CLINICS) {
    const { flags, services, species, equipment, doctors, hours, payment, languages, pending, ...data } = c as (typeof CLINICS)[number] & { pending?: boolean };
    const clinic = await db.clinic.create({
      data: {
        ...data,
        hours: J(hours), species: J(species), equipment: J(equipment), doctors: J(doctors), payment: J(payment), languages: J(languages),
        services: J(Object.entries(services).map(([key, price]) => ({ key, price }))),
        checkLicense: !!flags[0], checkVisit: !!flags[1], checkPrices: !!flags[2], checkReviews: !!flags[3],
        verifiedAt: pending ? null : daysAgo(20 + (data.founded % 40)),
        status: pending ? "pending" : "published",
        createdAt: daysAgo(pending ? 2 : 200),
      },
    });
    for (const r of CLINIC_REVIEWS[c.slug] ?? []) {
      await db.clinicReview.create({ data: { clinicId: clinic.id, name: r.name, rating: r.rating, care: r.care, clarity: r.clarity, text: r.text, visited: r.visited, reply: r.reply, status: "published", createdAt: daysAgo(r.days) } });
    }
  }
  const a = await db.clinic.findUnique({ where: { slug: "zhanuar-med" } });
  if (a) {
    await db.clinicReview.create({ data: { clinicId: a.id, name: "Гость", rating: 2, text: "Долго ждали в коридоре, хотя были записаны.", status: "moderation", createdAt: daysAgo(0) } });
    await db.booking.createMany({
      data: [
        { code: "VT-DEMO-01", kind: "vet", target: "zhanuar-med", name: "Дана", contactEnc: enc("+7 701 000 00 01"), channel: "whatsapp", petName: "Бублик", species: "dog", service: "vaccine", date: inDays(2), slot: "11:00", status: "confirmed", reply: "Ждём вас, возьмите ветпаспорт.", createdAt: daysAgo(1) },
        { code: "VT-DEMO-02", kind: "vet", target: "aibolit-24", name: "Олег", contactEnc: enc("+7 702 000 00 02"), petName: "Муся", species: "cat", service: "sterCat", date: inDays(4), slot: "10:00", status: "new", createdAt: daysAgo(0) },
      ],
    });
  }
  console.log(`✓ ${CLINICS.length} ветклиник с отзывами`);
}

/** Улица (ОСВВ) и «Потерялся / Нашёл». Добавляются и в уже заполненную базу, если их там нет. */
async function ensureStreet() {
  if ((await db.streetReport.count()) === 0) {
    for (const r of streetReports()) {
      const { days, ...data } = r;
      await db.streetReport.create({ data: { ...data, createdAt: daysAgo(days) } });
    }
  }
  if ((await db.lostPost.count()) === 0) {
    for (const l of LOST) {
      const { days, resolved, ...data } = l as (typeof LOST)[number] & { resolved?: boolean };
      const post = await db.lostPost.create({ data: { ...data, contactEnc: enc("+7 700 000 00 00"), date: daysAgo(days), status: resolved ? "resolved" : "active", createdAt: daysAgo(Math.max(0, days - 1)) } });
      if (l.code === "LF-DEMO-01") await db.lostResponse.create({ data: { postId: post.id, name: "Нурлан", contactEnc: enc("+7 705 111 22 33"), text: "Похоже, ваш кот на парковке у ТРЦ на Тимирязева. Подкармливаю его второй день, надрыв на ухе есть.", createdAt: daysAgo(1) } });
    }
  }
  console.log("✓ Улица и «Потерялся / Нашёл»");
}

/** Демо-участник с историей помощи. Добавляется и в уже заполненную базу, если его там нет (для обновления онлайн-версии). */
async function ensureDemoMember() {
  if (process.env.DEMO_MODE !== "1" && process.env.DEMO_MODE !== undefined) return;
  const email = "member@petcare.kz";
  if (await db.user.findUnique({ where: { email } })) return;
  const demo = process.env.DEMO_PASSWORD ?? "PetCare-Demo-2026";
  const m = await db.user.create({ data: { email, name: "Дана Сейткали", role: "member", city: "almaty", passwordHash: hash(demo), createdAt: daysAgo(40), lastLoginAt: daysAgo(1) } });
  // её история: анкета, обещание помощи, пожертвование, запись волонтёром
  await db.application.updateMany({ where: { code: "AD-DEMO-02", userId: null }, data: { userId: m.id } });
  const pl = await db.pledge.findFirst({ where: { userId: null, status: "received" }, orderBy: { createdAt: "asc" } });
  if (pl) await db.pledge.update({ where: { id: pl.id }, data: { userId: m.id } });
  const dn = await db.donation.findFirst({ where: { userId: null, amount: { gte: 5000 } }, orderBy: { createdAt: "asc" } });
  if (dn) await db.donation.update({ where: { id: dn.id }, data: { userId: m.id, name: "Дана" } });
  const op = await db.opportunity.findFirst({ where: { status: "open" }, orderBy: { createdAt: "asc" } });
  if (op) {
    await db.signup.create({ data: { code: "VL-DEMO-01", userId: m.id, opportunityId: op.id, name: "Дана", contactEnc: enc("@dana_helps"), skills: "[\"photo\"]", status: "confirmed", createdAt: daysAgo(6) } });
    await db.opportunity.update({ where: { id: op.id }, data: { taken: { increment: 1 } } });
  }
  await db.booking.updateMany({ where: { code: { in: ["VT-DEMO-01", "EV-DEMO-01"] }, userId: null }, data: { userId: m.id } });
  // оплата напрямую поставщику (Пример): одна доставлена с чеком ОФД, одна оплачена и едет
  const food = await db.helpRequest.findFirst({ where: { category: "food", unit: "кг", status: { in: ["open", "progress"] } }, orderBy: { createdAt: "asc" } });
  if (food) {
    await db.supplierPay.create({ data: { code: "PS-DEMO-01", requestId: food.id, supplier: "sytyi-hvost", qty: 20, amount: 23000, name: "Дана", contactEnc: enc("+7 701 000 00 01"), userId: m.id, status: "delivered", ofd: "ФП 2841073516 · Пример", receiptSum: 23000, paidAt: daysAgo(3), deliveredAt: daysAgo(2), createdAt: daysAgo(3) } });
    await db.supplierPay.create({ data: { code: "PS-DEMO-02", requestId: food.id, supplier: "hvost-i-ko", qty: 10, amount: 13000, name: "Дана", contactEnc: enc("+7 701 000 00 01"), userId: m.id, status: "paid", paidAt: daysAgo(0), createdAt: daysAgo(0) } });
  }
  await db.notification.createMany({ data: [
    { userId: m.id, kind: "supplier", title: "Приют получил заказ", text: "20 кг доставлены в приют. Чек ОФД: ФП 2841073516 · Пример. Его можно проверить на сайте ОФД.", href: "/track?code=PS-DEMO-01", createdAt: daysAgo(2) },
    { userId: m.id, kind: "booking", title: "Запись VT-DEMO-01: подтверждено", text: "Время закреплено за вами. Ответ: Ждём вас, возьмите ветпаспорт.", href: "/track?code=VT-DEMO-01", createdAt: daysAgo(1) },
    { userId: m.id, kind: "application", title: "Приют позвонит вам", text: "Статус анкеты AD-DEMO-02 изменился. Держите телефон рядом.", href: "/track?code=AD-DEMO-02", createdAt: daysAgo(0) },
  ] });
  const pets = await db.pet.findMany({ where: { status: { not: "adopted" } }, take: 3, orderBy: { arrivedAt: "asc" } });
  for (const p of pets) await db.favorite.create({ data: { userId: m.id, petId: p.id } });
  await db.auditLog.createMany({
    data: [
      { kind: "account", userId: m.id, userName: m.name, action: "Регистрация участника", ipMask: "95.56.12.•", createdAt: daysAgo(40) },
      { kind: "auth", userId: m.id, userName: m.name, action: "Вход в аккаунт", target: "Safari · iOS", ipMask: "95.56.12.•", createdAt: daysAgo(1) },
      { kind: "auth", userName: "an•••@mail.ru", action: "Попытка входа: такого e-mail нет", ipMask: "185.22.64.•", createdAt: daysAgo(1) },
    ],
  });
  console.log("✓ Демо-участник member@petcare.kz");
}

/**
 * Срочный сбор «Щенки на морозе» и отметки на карте с фото. Добавляются и в уже заполненную базу
 * (онлайн-версия получает их при следующем деплое), повторный запуск ничего не дублирует.
 */
const photo = (file: string) => {
  const f = join(process.cwd(), "prisma", "demo-photos", file);
  return existsSync(f) ? `data:image/jpeg;base64,${readFileSync(f).toString("base64")}` : null;
};
async function ensureUrgent() {
  const shelter = await db.shelter.findUnique({ where: { slug: "teplyi-nos" } });
  if (!shelter) return;
  const pups = photo("puppies.jpg");
  // 1. отметка жительницы: пятеро щенков под теплотрассой, фото подтверждено модератором
  const member = await db.user.findUnique({ where: { email: "member@petcare.kz" } });
  const marks = [
    { code: "ST-DEMO-PUP", city: "almaty", district: "Алмалинский", landmark: "двор на Толе би, 98 — под трубой теплотрассы", x: 34, y: 38, species: "dog", count: 5, condition: "puppies", status: "inwork",
      note: "Пятеро щенков около 6 недель, мамы рядом нет. Ночью до −18, греются у трубы.", reply: "Фото подтверждено. «Тёплый нос» забирает щенков, открыт срочный сбор «Щенки на морозе».", photo: pups, userId: member?.id ?? null, name: "Дана", days: 1 },
    { code: "ST-DEMO-INJ", city: "almaty", district: "Ауэзовский", landmark: "остановка на Абая у рынка", x: 46, y: 64, species: "dog", count: 1, condition: "injured", status: "new",
      note: "Хромает на заднюю лапу, к людям подходит.", reply: null, photo: photo("injured.jpg"), userId: null, name: null, days: 0 },
  ];
  for (const m of marks) {
    const { days, ...data } = m;
    if (await db.streetReport.findUnique({ where: { code: m.code } })) continue;
    await db.streetReport.create({ data: { ...data, contactEnc: enc("+7 700 000 00 00"), createdAt: new Date(Date.now() - days * 86_400_000 - 3 * 3_600_000) } });
  }
  // 2. срочный сбор, открыт по этой отметке
  if (!(await db.fundraiser.findUnique({ where: { slug: "puppies-frost" } }))) {
    const plan = [["Утеплённый вольер и подстилки", 90000], ["Прививки 5 щенков × 2 дозы", 70000], ["Корм для щенков на 2 месяца", 60000], ["Осмотр врача и обработка от паразитов", 40000]] as const;
    const fr = await db.fundraiser.create({
      data: {
        slug: "puppies-frost", shelterId: shelter.id, title: "Щенки на морозе", purpose: "Тепло, прививки и корм для 5 щенков из-под теплотрассы", urgent: true, photo: pups,
        story: "Вчера жительница отметила на карте помощи пятерых щенков под трубой теплотрассы на Толе би и приложила фото. Модератор подтвердил отметку, ночью обещают до −18. Мы забираем щенков в приют: нужен утеплённый вольер, прививки и корм, пока им не найдутся семьи. Смета проверена модератором, отчёт с чеками будет здесь же.",
        goal: 260000, raised: 87500, donors: 34, breakdown: J(plan.map(([label, amount]) => ({ label, amount }))), deadline: inDays(5), status: "active", createdAt: daysAgo(1),
      },
    });
    const gifts: [number, string | null, string | null][] = [[5000, "Дана", "Держитесь, малыши!"], [10000, "Асель", null], [2000, null, null], [15000, "Команда Aureon", "Тепла вам"], [3000, "Тимур", null], [1000, null, null]];
    for (const [i, [amount, name, message]] of gifts.entries())
      await db.donation.create({ data: { code: `DN-FROST-${i}`, fundraiserId: fr.id, userId: i === 0 ? member?.id ?? null : null, amount, name, message, createdAt: new Date(Date.now() - (i + 1) * 3 * 3_600_000) } });
  }
  console.log("✓ Срочный сбор «Щенки на морозе» и отметки с фото");
}

function translit(s: string) {
  const map: Record<string, string> = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch", ы: "y", э: "e", ю: "yu", я: "ya", ь: "", ъ: "" };
  return s.toLowerCase().split("").map((c) => map[c] ?? (/[a-z0-9]/.test(c) ? c : "-")).join("").replace(/-+/g, "-");
}

main().then(() => db.$disconnect()).catch(async (e) => {
  console.error(e);
  await db.$disconnect();
  process.exit(1);
});

/**
 * Фото-примеры с Unsplash для демо-карточек (public/photos, авторы — src/lib/stock-photos.ts).
 * Ставятся только там, где фото ещё нет: настоящие фото, загруженные приютом, не трогаем.
 */
const ZEFIR = "Белый пушистый метис ретривера. Зефир любит людей, мяч и поездки на машине, а дома ведёт себя тихо. Отлично подходит для первой собаки.";
async function ensureStockPhotos() {
  const pets: Record<string, string> = {
    "Бублик": "sai-kamal", "Луна": "richard-callupe", "Граф": "anatoly-maltsev-2", "Барни": "celine-druguet", "Найда": "anatoly-maltsev-1",
    "Рыжик": "priyansh-patidar", "Чара": "jane-thomson", "Кекс": "ranjit-mirdha", "Ветер": "acidfern", "Тоша": "vadim-kaipov", "Альма": "shashwat-narkhede",
    "Ириска": "alexander-andrews", "Маркиз": "jonathan-ikemura", "Тыковка": "christian-lendl", "Шерхан": "zane-lee", "Мята": "tuqa-nabi", "Соня": "kari-shea",
    "Пятнышко": "yan-rosentsveyg", "Зефир": "barnabas-davoti-1", "Буран": "siddharth-singh",
  };
  for (const [name, f] of Object.entries(pets)) await db.pet.updateMany({ where: { name, photoUrl: null }, data: { photoUrl: `/photos/${f}.jpg` } });
  const stories: Record<string, string> = {
    "keks-snova-vidit": "ranjit-mirdha", "baron-i-pustaya-dacha": "anatoly-maltsev-3", "rizhik-vernulsya": "stefan-szankowski",
    "subbota-v-druge": "shashwat-narkhede", "pismo-alma-polgoda": "shashwat-narkhede", "pismo-pugovka": "sajad-nori", "pismo-bonya": "rui-wang", "demo-moderation": "barnabas-davoti-2",
  };
  for (const [slug, f] of Object.entries(stories)) await db.story.updateMany({ where: { slug, photo: null }, data: { photo: `/photos/${f}.jpg` } });
  const funds: Record<string, string> = { "kittens-december": "anton-darius", "sterilization-shans": "marco-biondi", "winter-feed-drug": "grace-anne-bobadilla" };
  for (const [slug, f] of Object.entries(funds)) await db.fundraiser.updateMany({ where: { slug, photo: null }, data: { photo: `/photos/${f}.jpg` } });
  // у Зефира на фото ретривер, а не шпиц: в уже заполненной базе поправляем описание
  await db.pet.updateMany({ where: { name: "Зефир", story: { startsWith: "Белый пушистый метис шпица" } }, data: { size: "m", story: ZEFIR } });
  console.log("✓ Фото-примеры Unsplash");
}
