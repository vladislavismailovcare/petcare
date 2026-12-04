/**
 * Поставщики для оплаты напрямую: даритель платит магазину или ветаптеке, поставщик везёт в приют.
 * Деньги не проходят ни через приют, ни через Pet Care, а приют подтверждает получение чеком ОФД.
 * В демо — примеры; настоящий поставщик появляется после проверки БИН и договора модератором.
 */
export type Supplier = {
  slug: string;
  name: string;
  kind: string;
  bin: string;
  categories: string[]; // категории запросов приюта: food | meds | equipment | vet | other
  cities: string[];
  price: Record<string, number>; // ориентировочная цена за единицу по единице измерения запроса
  pay: string; // как приходит счёт
  delivery: string;
  demo: boolean;
};

export const SUPPLIERS: Supplier[] = [
  {
    slug: "sytyi-hvost", name: "Кормовой склад «Сытый хвост»", kind: "Корм оптом для приютов", bin: "190840011223",
    categories: ["food"], cities: ["almaty", "astana", "shymkent", "karaganda"], price: { кг: 1150, мешок: 17500, шт: 900 },
    pay: "Счёт Kaspi Pay на ваш номер в течение 15 минут", delivery: "В приют за 1–2 дня, бесплатно от 50 кг", demo: true,
  },
  {
    slug: "zdorovaya-lapa", name: "Ветаптека «Здоровая лапа»", kind: "Лекарства, вакцины, расходники", bin: "200540033445",
    categories: ["meds", "vet"], cities: ["almaty", "astana"], price: { уп: 3400, шт: 2100, доза: 4800 },
    pay: "Счёт Kaspi Pay или по реквизитам ТОО", delivery: "Курьер в приют в день оплаты", demo: true,
  },
  {
    slug: "hvost-i-ko", name: "Зоомагазин «Хвост и Ко»", kind: "Лежанки, миски, амуниция, наполнитель", bin: "150240055667",
    categories: ["equipment", "food", "other"], cities: ["almaty", "astana", "shymkent", "karaganda"], price: { шт: 6500, кг: 1300, уп: 2900, мешок: 18900 },
    pay: "Счёт Kaspi Pay на ваш номер", delivery: "По Казахстану 1–4 дня, приютам бесплатно", demo: true,
  },
];

export const SUPPLY_STATUS: Record<string, { label: string; step: number; hint: string }> = {
  ordered: { label: "Заказ у поставщика", step: 0, hint: "Поставщик выставит счёт на ваш номер. После оплаты нажмите «Я оплатил»." },
  paid: { label: "Оплачено, едет в приют", step: 1, hint: "Поставщик собирает заказ и везёт в приют." },
  delivered: { label: "Приют получил, чек приложен", step: 3, hint: "Приют подтвердил получение и приложил чек ОФД. Его можно проверить самому." },
  cancelled: { label: "Отменено", step: -1, hint: "Заказ отменён, деньги не списывались." },
};

export const supplierBySlug = (slug: string) => SUPPLIERS.find((x) => x.slug === slug);

/** Поставщики, которые возят этот тип нужды в этот город. Цена — по единице запроса, иначе средняя. */
export function suppliersFor(category: string, city: string, unit: string) {
  return SUPPLIERS.filter((x) => x.categories.includes(category) && x.cities.includes(city)).map((x) => ({
    ...x,
    unitPrice: x.price[unit] ?? Math.round(Object.values(x.price).reduce((a, b) => a + b, 0) / Object.values(x.price).length),
  }));
}
