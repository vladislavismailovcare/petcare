import type { Metadata } from "next";
import Link from "next/link";
import type { FundReport } from "@prisma/client";
import { ArrowRight, BadgeCheck, CalendarHeart, Gift, HandHeart, Heart, Home, MapPin, PawPrint, Receipt as ReceiptIcon, Search, ShieldCheck, Stethoscope, Users } from "lucide-react";
import { PageHero } from "@/components/FilterBar";
import { Chip, DemoBadge, Progress, SectionHead, Steps, TrustSeal } from "@/components/ui";
import { Receipt } from "@/components/Receipt";

export const metadata: Metadata = { title: "UI Kit" };

const COLORS: [string, string, string, string][] = [
  ["Pine", "#1F3D33", "bg-pine", "Основной текст заголовков, тёмные кнопки «Прийти»"],
  ["Clay", "#C2603A", "bg-clay", "Кнопки «Отдать»: деньги, вещи, подарок, животное в беде"],
  ["Brass", "#B08A4A", "bg-brass", "Только проверка: печать доверия, «сверено»"],
  ["Sage", "#9DB19A", "bg-sage", "Забота, мягкие подложки"],
  ["Ivory", "#F7F2EA", "bg-ivory", "Фон страницы"],
  ["Paper", "#FBF8F3", "bg-paper", "Карточки"],
  ["Linen", "#EDE4D6", "bg-linen", "Акцентные блоки — вместо зелёного на бежевом"],
  ["Ink", "#1B1B18", "bg-ink", "Текст; Ink-500 #625F57 — вторичный, контраст 5,6:1"],
];

const ICONS = [[Home, "Взять домой"], [HandHeart, "Помочь"], [ReceiptIcon, "Отчёт"], [ShieldCheck, "Проверка"], [Users, "Волонтёры"], [Heart, "Истории"], [CalendarHeart, "Выставки"], [Gift, "Подарки"], [Stethoscope, "Ветклиники"], [MapPin, "Карта"], [Search, "Поиск"], [PawPrint, "Животные"]] as const;

const demoReport = {
  id: "kit", fundraiserId: "kit", label: "Операция", amount: 48500, receipt: "Счёт № 1182", store: "Ветклиника «Пример»", ofd: "ФП 3920481175",
  items: JSON.stringify([{ name: "Операция на глазах", qty: 1, price: 42000 }, { name: "Капли, курс", qty: 2, price: 3250 }]),
  photo: null, note: null, paidAt: new Date("2026-11-20"), checked: true, createdAt: new Date("2026-11-21"),
} satisfies FundReport;

export default function UiKitPage() {
  return (
    <>
      <PageHero eyebrow="UI Kit · дизайн-система Pet Care" title={<>Арка — <span className="italic font-medium text-clay">дверь в дом</span></>} text="Тёплая, спокойная система: много воздуха, один акцентный цвет на действие и иконки одной толщины. Всё на этой странице — живые компоненты из кода сайта." />

      <section className="container-x mt-6">
        <SectionHead eyebrow="Правило №1" title="Один цвет — одно действие" text="Пользователь узнаёт действие по цвету раньше, чем прочитает кнопку." />
        <div className="grid gap-4 md:grid-cols-3">
          <div className="card p-7"><p className="text-[13px] font-semibold text-ink-500">Clay · отдать</p><button className="btn-primary mt-4">Поддержать сбор <ArrowRight className="size-4" /></button><p className="mt-4 text-[13.5px] text-ink-700">Перевести деньги, привезти вещь, подарить, отметить животное в беде.</p></div>
          <div className="card p-7"><p className="text-[13px] font-semibold text-ink-500">Pine · прийти</p><button className="btn-dark mt-4">Хочу познакомиться <ArrowRight className="size-4" /></button><p className="mt-4 text-[13.5px] text-ink-700">Взять домой, записаться на смену или выставку, отправить анкету.</p></div>
          <div className="card p-7"><p className="text-[13px] font-semibold text-ink-500">Brass · проверено</p><p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-brass-100 px-3 py-1.5 text-[13px] font-bold text-brass-700"><BadgeCheck className="size-4" /> Сверено модератором</p><p className="mt-4 text-[13.5px] text-ink-700">Никогда не кнопка. Только знак, что модератор проверил.</p></div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3"><button className="btn-ghost">Вторичное действие</button><span className="rounded-full bg-pine p-2"><Link href="/path" className="btn-light">Кнопка на тёмном фоне</Link></span></div>
      </section>

      <section className="container-x mt-20">
        <SectionHead eyebrow="Цвета" title="Палитра" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {COLORS.map(([n, hex, cls, use]) => (
            <div key={n} className="card overflow-hidden">
              <div className={`${cls} h-24 ring-1 ring-ink/5 ring-inset`} />
              <div className="p-5"><p className="font-bold">{n} <span className="font-mono text-[12.5px] font-normal text-ink-500">{hex}</span></p><p className="mt-1 text-[13px] leading-snug text-ink-500">{use}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="container-x mt-20 grid gap-5 lg:grid-cols-2">
        <div className="card p-7">
          <p className="eyebrow text-clay-700">Типографика</p>
          <p className="font-display mt-4 text-[64px] leading-[0.95] font-semibold text-pine">Cormorant Garamond</p>
          <p className="text-[13px] text-ink-500">Заголовки · 28 / 40 / 56 / 72 px · начертание 600, курсив 500 для акцента</p>
          <p className="mt-6 text-[17px] leading-relaxed text-ink-700">Manrope — основной текст. 14–17 px, межстрочный 1,55. Короткие абзацы, глагол в начале кнопки.</p>
          <p className="eyebrow mt-4 text-ink-500">Eyebrow · 12 px · капс · разрядка</p>
        </div>
        <div className="card p-7">
          <p className="eyebrow text-clay-700">Иконки</p>
          <p className="mt-2 text-[13.5px] text-ink-500">Один набор Lucide, линия 1,75, размеры 16 / 20 / 24. Без заливок и эмодзи.</p>
          <div className="mt-5 grid grid-cols-4 gap-4 sm:grid-cols-6">
            {ICONS.map(([I, l]) => <div key={l} className="flex flex-col items-center gap-2 text-center"><span className="grid size-12 place-items-center rounded-2xl bg-ivory text-pine"><I className="size-6" /></span><span className="text-[11px] text-ink-500">{l}</span></div>)}
          </div>
        </div>
      </section>

      <section className="container-x mt-20">
        <SectionHead eyebrow="Компоненты" title="Из чего собраны экраны" />
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="card p-7">
            <p className="font-bold">Чипы и метки</p>
            <div className="mt-4 flex flex-wrap gap-2"><Chip tone="clay">Срочно</Chip><Chip tone="brass">Проверен</Chip><Chip tone="pine">Ищет дом</Chip><Chip tone="sage">На передержке</Chip><Chip>Кошка</Chip><DemoBadge /></div>
            <p className="mt-6 font-bold">Прогресс сбора</p>
            <div className="mt-3 space-y-3"><Progress value={68} goal={100} /><Progress value={100} goal={100} tone="brass" /></div>
            <p className="mt-6 font-bold">Статус по шагам</p>
            <div className="mt-3"><Steps steps={["Отправлено", "Приют ответил", "Знакомство", "Дома"]} current={1} /></div>
          </div>
          <div className="card flex flex-col items-center p-7">
            <p className="self-start font-bold">Печать доверия</p>
            <div className="mt-4 flex items-end gap-3"><TrustSeal level={1} size={70} /><TrustSeal level={2} size={80} /><TrustSeal level={4} size={110} /></div>
            <p className="mt-4 text-[13px] text-ink-500">Уровни 1–4: документы, выезд, отчёты, сообщество. Подробно — в паспорте проверки приюта.</p>
            <p className="mt-6 self-start font-bold">Арка</p>
            <div className="arch mt-3 h-40 w-32 bg-linen" />
          </div>
          <div className="card bg-ivory p-7">
            <p className="font-bold">Чек в отчёте</p>
            <Receipt r={demoReport} className="mt-4" />
          </div>
        </div>
      </section>

      <section className="container-x mt-20">
        <SectionHead eyebrow="Принципы" title="Как мы проектируем" />
        <div className="grid gap-4 md:grid-cols-4">
          {[
            ["Один экран — одно действие", "Главная кнопка одна. Остальное — ссылки или вторичные кнопки."],
            ["Воздух важнее плотности", "Отступ между секциями 80–96 px, внутри карточки 24–28 px."],
            ["Тёмное — только для акцента", "Не больше одного тёмного блока на экран. Зелёный текст не ставим на бежевый фон в мелком размере."],
            ["Цифры — с источником", "Любая статистика несёт дату и ссылку. Демо-данные — с меткой «Пример»."],
          ].map(([t, d]) => <div key={t} className="card p-6"><p className="font-bold">{t}</p><p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-500">{d}</p></div>)}
        </div>
      </section>
    </>
  );
}
