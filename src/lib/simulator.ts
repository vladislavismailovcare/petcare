/**
 * Pet Owner Simulator: проверка готовности к питомцу.
 * Считает реальные деньги и время по образу жизни, и честно говорит, где риск.
 * Цены — средние по Алматы на 2026 год (демо-оценка, сверяется ветеринаром платформы).
 */

export type SimInput = {
  species: "dog" | "cat";
  size: "s" | "m" | "l";
  home: "flat" | "house" | "rent";
  hoursAway: number; // часов вне дома в будни
  budget: number; // сколько готовы тратить в месяц, ₸
  walkTime: number; // минут в день на прогулки и игры
  kids: boolean;
  allergy: "no" | "unknown" | "yes";
  experience: "none" | "had" | "has";
  vacation: "nobody" | "family" | "sitter";
};

export const DEFAULT_SIM: SimInput = {
  species: "dog", size: "m", home: "flat", hoursAway: 9, budget: 50000, walkTime: 90, kids: false, allergy: "no", experience: "none", vacation: "family",
};

const FOOD = { cat: { s: 12000, m: 12000, l: 14000 }, dog: { s: 14000, m: 22000, l: 35000 } };
const VET_YEAR = { cat: 60000, dog: 80000 };
const PARASITES = { cat: 3000, dog: 5000 };

export function simulate(i: SimInput) {
  const sz = i.species === "cat" ? "m" : i.size;
  const food = FOOD[i.species][sz];
  const vet = Math.round(VET_YEAR[i.species] / 12);
  const parasites = PARASITES[i.species];
  const grooming = i.species === "dog" ? (sz === "l" ? 6000 : 4000) : 1500;
  const litter = i.species === "cat" ? 5000 : 0;
  const toys = 3000;
  const monthly = food + vet + parasites + grooming + litter + toys;
  const start = i.species === "dog" ? 70000 : 45000; // лежанка, переноска, миски, амуниция, первый осмотр
  const reserve = 120000;
  const lifeYears = i.species === "cat" ? 15 : sz === "l" ? 11 : 13;
  const lifetime = monthly * 12 * lifeYears + start;

  const needMinutes = i.species === "cat" ? 30 : sz === "l" ? 120 : sz === "m" ? 90 : 60;
  const dailyCare = needMinutes + 20; // кормление, уборка

  const risks: { level: "ok" | "warn" | "stop"; text: string; tip: string }[] = [];
  let score = 100;

  const budgetGap = i.budget - monthly;
  if (budgetGap < 0) {
    const sev = budgetGap < -monthly * 0.3;
    score -= sev ? 30 : 15;
    risks.push({ level: sev ? "stop" : "warn", text: `Бюджет меньше расходов на ${Math.abs(budgetGap).toLocaleString("ru-RU")} ₸ в месяц`, tip: i.species === "dog" && sz !== "s" ? "Посмотрите на кошку или собаку поменьше: расходы ниже почти вдвое." : "Отложите резерв заранее и выбирайте корм вместе с ветеринаром." });
  }
  if (i.walkTime < needMinutes) {
    const sev = i.walkTime < needMinutes * 0.5;
    score -= sev ? 25 : 12;
    risks.push({ level: sev ? "stop" : "warn", text: `Нужно ${needMinutes} мин в день, у вас ${i.walkTime}`, tip: i.species === "dog" ? "Спокойная взрослая собака или кошка подойдут лучше активного молодого пса." : "Кошке тоже нужны игры: 2 раза по 15 минут." });
  }
  if (i.hoursAway >= 10 && i.species === "dog") {
    score -= 12;
    risks.push({ level: "warn", text: "Собака одна дома больше 10 часов", tip: "Договоритесь с догситтером или соседом о дневной прогулке." });
  }
  if (i.home === "rent") {
    score -= 8;
    risks.push({ level: "warn", text: "Съёмное жильё", tip: "Получите письменное согласие хозяина квартиры заранее — это частая причина возврата животных." });
  }
  if (i.allergy === "yes") {
    score -= 30;
    risks.push({ level: "stop", text: "Аллергия у члена семьи", tip: "Сначала консультация аллерголога и несколько часов рядом с животным в приюте." });
  } else if (i.allergy === "unknown") {
    score -= 6;
    risks.push({ level: "warn", text: "Аллергия не проверена", tip: "Проведите пару часов с животным в приюте перед решением." });
  }
  if (i.vacation === "nobody") {
    score -= 8;
    risks.push({ level: "warn", text: "Не с кем оставить на время отъезда", tip: "Найдите передержку заранее: в сообществе Pet Care есть проверенные." });
  }
  if (i.experience === "none" && i.species === "dog" && sz === "l") {
    score -= 6;
    risks.push({ level: "warn", text: "Первая собака — и сразу крупная", tip: "Запишитесь на 2–3 занятия с кинологом в первый месяц." });
  }
  if (i.size === "l" && i.home === "flat" && i.species === "dog" && i.walkTime < 120) {
    score -= 5;
  }
  if (risks.length === 0) risks.push({ level: "ok", text: "Серьёзных рисков нет", tip: "Вы готовы. Осталось найти того, кто подходит по характеру." });

  score = Math.max(5, Math.min(100, score));
  const verdict = score >= 80 ? "Вы готовы" : score >= 55 ? "Почти готовы" : "Пока лучше помочь иначе";
  const verdictText =
    score >= 80
      ? "Ваш образ жизни подходит. Посмотрите питомцев, которые совпадают по характеру и размеру."
      : score >= 55
        ? "Есть пара моментов, которые стоит решить заранее. Тогда переезд будет спокойным для всех."
        : "Сейчас взять животное рискованно. Но помочь можно уже сегодня: волонтёрство, передержка или адресная помощь.";

  // подходящие питомцы
  const match = {
    species: i.species,
    size: i.species === "dog" ? (score < 70 || i.walkTime < 90 ? "s" : i.size) : undefined,
    energy: i.walkTime >= 120 ? 3 : i.walkTime >= 60 ? 2 : 1,
    firstTime: i.experience === "none",
    kids: i.kids,
  };

  return {
    monthly,
    breakdown: [
      { label: "Корм", amount: food },
      { label: "Ветеринар (в среднем в месяц)", amount: vet },
      { label: "Обработка от паразитов", amount: parasites },
      { label: i.species === "cat" ? "Наполнитель" : "Груминг и амуниция", amount: i.species === "cat" ? litter : grooming },
      { label: "Игрушки и мелочи", amount: toys + (i.species === "cat" ? grooming : 0) },
    ],
    start,
    reserve,
    lifeYears,
    lifetime,
    dailyCare,
    needMinutes,
    risks,
    score,
    verdict,
    verdictText,
    match,
  };
}
