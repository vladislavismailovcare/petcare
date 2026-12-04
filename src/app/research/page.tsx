import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Minus, X } from "lucide-react";
import { PageHero } from "@/components/FilterBar";
import { SectionHead } from "@/components/ui";

export const metadata: Metadata = { title: "Исследование" };

const SRC = {
  baq: ["baq.kz, 07.04.2026 — данные Минэкологии РК", "https://rus.baq.kz/potracheno-9-mlrd-tenge-postradali-41-tysyacha-chelovek-pochemu-problema-brodyachih-sobak-ne-reshaetsya-320021552/"],
  zork: ["zorknews.kz, 06.01.2025 — ответ премьер-министра", "https://zorknews.kz/articles/obshchestvo/2-8-mlrd-tenge-potratyat-na-bezdomnykh-zhivotnykh-v-2025-godu.html"],
  dk: ["DKNews, 18.03.2026 — опрос КИОР, данные КПСиСУ", "https://dknews.kz/ru/v-strane/388215-blagotvoritelnost-v-seti-prikrutili-sluchaev"],
  sac: ["ASPCA и Shelter Animals Count, 2024–2026", "https://www.aspca.org/helping-people-pets/shelter-intake-and-surrender/pet-statistics"],
  avma: ["AVMA, 2013 — удержание животных после усыновления", "https://www.avma.org/javma-news/2013-07-01/study-examines-pet-retention-following-adoption"],
  law: ["zakon.kz, 20.05.2026 — закон об ответственном обращении", "https://www.zakon.kz/pravo/6518495-o-chem-govoritsya-v-zakone-ob-otvetstvennom-obrashchenii-s-zhivotnymi.html"],
} as const;

const NUMBERS: { v: string; t: string; src: keyof typeof SRC }[] = [
  { v: "234 165", t: "собак из 276 282 отловленных в 2025 году умерщвлены — 85%", src: "baq" },
  { v: "65 из 69", t: "приютов в стране частные и живут на разовые пожертвования", src: "zork" },
  { v: "24,8%", t: "казахстанцев не доверяют благотворительным фондам (в 2021 было 15,9%)", src: "dk" },
  { v: "46,2%", t: "из них называют главной причиной непрозрачность", src: "dk" },
  { v: "141", t: "дело о мошенничестве с онлайн-сборами за 2025 год", src: "dk" },
  { v: "8%", t: "доля эвтаназии в приютах США, где работают открытые данные и усыновление", src: "sac" },
  { v: "> 1 из 10", t: "усыновлений заканчивается возвратом или потерей животного в первые полгода", src: "avma" },
  { v: "19.05.2026", t: "принят закон: обязательное чипирование, условия отлова определяют маслихаты", src: "law" },
];

const AUDIENCES = [
  { who: "Благотворитель", fear: "«Переведу — а деньги уйдут мошеннику или “на нужды”»", answer: "Паспорт проверки приюта, перевод напрямую на сверенный счёт, код DN- и отчёт с чеком ОФД и фото.", href: "/path" },
  { who: "Будущий владелец", fear: "«Возьму — а не справлюсь, и животное вернётся»", answer: "Симулятор готовности, подбор по характеру, гостевые выходные, письма из дома через 1, 3 и 6 месяцев.", href: "/ready" },
  { who: "Волонтёр", fear: "«Приду — а там хаос, никто не встретит, укусит собака»", answer: "Задача с точным временем, куратор на месте, правила безопасности, подтверждение записи в течение суток.", href: "/volunteer#safety" },
  { who: "Приют", fear: "«Нет времени на соцсети, люди не верят, вещи привозят не те»", answer: "Кабинет: нужды с размерами, анкеты с ответом за 48 ч, отчёт в три поля, подарки через партнёров по запросу.", href: "/for-shelters" },
  { who: "Случайный прохожий", fear: "«Увидел собаку в беде — не знаю, кому звонить»", answer: "Отметка на карте «Бездомные рядом», объявления «Потерялся / Нашёл», ближайшие ветклиники.", href: "/street" },
];

type Mark = 1 | 0 | -1;
const ANALOGS: { name: string; what: string; cells: Mark[] }[] = [
  { name: "Страницы приютов в Instagram", what: "главный канал сегодня", cells: [-1, -1, 0, -1, 1] },
  { name: "OLX «Отдам даром»", what: "объявления о животных", cells: [-1, -1, -1, -1, 0] },
  { name: "Переводы на Kaspi по номеру", what: "как сейчас собирают деньги", cells: [-1, -1, -1, -1, -1] },
  { name: "Petfinder (США)", what: "каталог животных приютов", cells: [0, -1, 1, -1, 0] },
  { name: "Добро Mail.ru (Россия)", what: "сборы проверенных фондов", cells: [1, 1, -1, -1, 0] },
  { name: "Pet Care", what: "наше решение", cells: [1, 1, 1, 1, 1] },
];
const ANALOG_COLS = ["Проверка приюта", "Отчёт с чеками", "Подбор и анкета", "Путь до финала", "Тепло и истории"];

export default function ResearchPage() {
  return (
    <>
      <PageHero
        eyebrow="Исследование · почему так, а не иначе"
        title={<>Проблема не в равнодушии, а в <span className="italic font-medium text-clay">недоверии</span></>}
        text="Люди готовы помогать, но не видят, куда уходят деньги и чем всё закончилось. Поэтому главная идея Pet Care — каждый след ведёт домой: у любого действия есть номер, статус и отчёт."
      >
        <Link href="/path" className="btn-dark mt-7">Посмотреть путь на примере <ArrowRight className="size-4" /></Link>
      </PageHero>

      <section className="container-x mt-10">
        <SectionHead eyebrow="Цифры" title="Что происходит в Казахстане" text="Только открытые данные с датой и ссылкой. Где источники расходятся, берём меньшую цифру." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {NUMBERS.map((n) => (
            <div key={n.v} className="card flex flex-col p-6">
              <p className="font-display text-[40px] leading-none font-semibold text-pine">{n.v}</p>
              <p className="mt-3 text-[14px] leading-snug text-ink-700">{n.t}</p>
              <a href={SRC[n.src][1]} target="_blank" rel="noreferrer" className="mt-auto pt-4 text-[12px] text-ink-500 underline decoration-ink/20 underline-offset-2 hover:text-pine">{SRC[n.src][0]}</a>
            </div>
          ))}
        </div>
      </section>

      <section className="container-x mt-20">
        <SectionHead eyebrow="Аудитории" title="Пять страхов, которые мешают помочь" text="Каждый экран Pet Care отвечает на конкретный страх. Если ответа нет — экрана не должно быть." />
        <div className="grid gap-3">
          {AUDIENCES.map((a) => (
            <Link key={a.who} href={a.href} className="card grid gap-3 p-6 transition hover:shadow-lift md:grid-cols-[180px_1fr_1.3fr] md:items-center">
              <p className="font-display text-[24px] font-semibold text-pine">{a.who}</p>
              <p className="text-[14px] text-clay-700 italic">{a.fear}</p>
              <p className="text-[14px] leading-relaxed text-ink-700"><b className="text-ink">Как снимаем: </b>{a.answer}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-x mt-20">
        <SectionHead eyebrow="Аналоги" title="Чем пользуются сейчас и чего не хватает" />
        <div className="card overflow-x-auto p-2">
          <table className="w-full min-w-[720px] text-left text-[14px]">
            <thead>
              <tr className="text-[12px] font-bold tracking-wide text-ink-500 uppercase">
                <th className="p-4">Сервис</th>
                {ANALOG_COLS.map((c) => <th key={c} className="p-4 text-center">{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {ANALOGS.map((a) => (
                <tr key={a.name} className={`border-t border-ink/[0.07] ${a.name === "Pet Care" ? "bg-linen/60" : ""}`}>
                  <td className="p-4"><b className="text-ink">{a.name}</b><span className="block text-[12.5px] text-ink-500">{a.what}</span></td>
                  {a.cells.map((c, i) => (
                    <td key={i} className="p-4 text-center">
                      {c === 1 ? <Check className="mx-auto size-5 text-pine" aria-label="есть" /> : c === 0 ? <Minus className="mx-auto size-5 text-ink-400" aria-label="частично" /> : <X className="mx-auto size-5 text-clay-700" aria-label="нет" />}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[12.5px] text-ink-500">Оценка наша, по публичным версиям сервисов на декабрь 2026. «Частично» — функция есть, но не для приютов Казахстана или без проверки.</p>
      </section>

      <section className="container-x mt-20 grid gap-5 lg:grid-cols-2">
        <div className="card p-7">
          <p className="eyebrow text-clay-700">Что мы проверяем дальше</p>
          <p className="font-display mt-2 text-[28px] font-semibold text-pine">Гипотезы для пилота</p>
          <ul className="mt-4 space-y-2.5 text-[14px] leading-relaxed text-ink-700">
            <li>— Отчёт с чеком повышает повторные пожертвования. Метрика: доля доноров, вернувшихся за 90 дней.</li>
            <li>— Ответ приюта за 48 ч снижает число брошенных анкет. Метрика: анкеты без ответа.</li>
            <li>— Письма из дома снижают возвраты. Метрика: возвраты за 6 месяцев против средних по приюту.</li>
            <li>— Подарки по размеру заменяют «мешок ненужных вещей». Метрика: доля доставленных подарков с фото.</li>
          </ul>
          <p className="mt-4 text-[13px] text-ink-500">Числа волонтёров в Казахстане в открытых источниках нет — платформа может стать первым источником таких данных.</p>
        </div>
        <div id="ai" className="rounded-4xl bg-pine p-7 text-ivory scroll-mt-24">
          <p className="eyebrow text-brass-300">Честно об изображениях и ИИ</p>
          <p className="font-display mt-2 text-[28px] font-semibold">Что сделано вручную, а что — с помощью ИИ</p>
          <ul className="mt-4 space-y-2.5 text-[14px] leading-relaxed text-ivory/85">
            <li><b className="text-ivory">Портреты животных</b> — векторные иллюстрации, нарисованы кодом (SVG). Это не нейросеть и не фото.</li>
            <li><b className="text-ivory">Иллюстрации товаров</b> — тоже SVG, плоские рисунки, а не снимки продукции.</li>
            <li><b className="text-ivory">Фотографии</b> появляются только когда приют или автор истории загрузил их сам. Демо-фото нет.</li>
            <li><b className="text-ivory">Код и черновики текстов</b> подготовлены с ИИ-ассистентом, проверены и отредактированы автором.</li>
            <li><b className="text-ivory">Партнёры, выставки, истории в демо</b> — выдуманные примеры с меткой «Пример». Настоящие появятся по согласию людей.</li>
          </ul>
        </div>
      </section>
    </>
  );
}
