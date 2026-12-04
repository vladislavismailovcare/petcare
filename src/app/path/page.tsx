import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, Eye, HandCoins, HandHeart, Home, Receipt as ReceiptIcon, Search, ShieldCheck, Sparkles, Users } from "lucide-react";
import { db } from "@/lib/db";
import { PetArt } from "@/components/cards";
import { Receipt } from "@/components/Receipt";
import { StoryArt } from "@/components/StoryCard";
import { Chip, TrustSeal } from "@/components/ui";
import { dateShort, dateTime, money, pct } from "@/lib/format";
import { trustLevel } from "@/lib/catalog";
import { VerifyLinks } from "@/components/VerifyLinks";

export const metadata: Metadata = { title: "Путь помощи", description: "Сквозной сценарий Pet Care: увидел животное → проверил приют → помог → получил отчёт с чеком и фото → узнал, чем закончилось." };
export const dynamic = "force-dynamic";

/** Пять ролей и их путь по платформе — user flow, где каждый шаг ведёт на настоящий экран */
const FLOWS: { role: string; icon: typeof Home; fear: string; steps: [string, string][] }[] = [
  { role: "Хочу взять питомца", icon: Home, fear: "Боюсь не справиться и вернуть", steps: [["Симулятор: готов ли я", "/ready"], ["Подбор по характеру", "/pets"], ["Анкета без регистрации", "/pets"], ["Ответ приюта, статус по номеру", "/track?code=AD-DEMO-02"], ["3 месяца поддержки и письма из дома", "/stories?kind=letter"]] },
  { role: "Хочу помочь деньгами", icon: HandCoins, fear: "Боюсь, что деньги не дойдут", steps: [["Срочный сбор или нужда", "/donate"], ["Проверка приюта: 4 уровня", "/shelters/laskovyi-dom/check"], ["Перевод напрямую приюту", "/donate/keks-eyes"], ["Чек ОФД и фото по номеру", "/track?code=DN-DEMO-KEKS"], ["История: чем закончилось", "/stories/keks-snova-vidit"]] },
  { role: "Хочу помочь вещами", icon: HandHeart, fear: "Не знаю, что им на самом деле нужно", steps: [["Нужды приютов с количеством", "/help"], ["«Я привезу» часть", "/help"], ["Подарок через партнёра", "/shop"], ["Приют подтверждает фото", "/shop"], ["Статус по номеру", "/track"]] },
  { role: "Хочу стать волонтёром", icon: Users, fear: "Нет опыта и боюсь собак", steps: [["Подбор по навыкам и времени", "/volunteer"], ["Координатор подтверждает", "/volunteer#path"], ["Первая смена с наставником", "/volunteer#safety"], ["Часы и уровень доброты", "/me"], ["Гостевые выходные по правилам", "/volunteer#guest"]] },
  { role: "Я представляю приют", icon: Building2, fear: "Нет времени на соцсети и отчёты", steps: [["Заявка и проверка документов", "/for-shelters"], ["Выезд модератора", "/trust"], ["Животные, нужды, сборы", "/cabinet"], ["Отчёт: чек + фото за 2 минуты", "/cabinet"], ["Выставки и подарки партнёров", "/shows"]] },
];

export default async function PathPage() {
  const f = await db.fundraiser.findUnique({ where: { slug: "keks-eyes" }, include: { shelter: true, pet: true, reports: { orderBy: { paidAt: "asc" } } } });
  const don = await db.donation.findUnique({ where: { code: "DN-DEMO-KEKS" } });
  const story = await db.story.findUnique({ where: { slug: "keks-snova-vidit" } });
  const spent = f?.reports.filter((r) => r.checked).reduce((a, r) => a + r.amount, 0) ?? 0;

  return (
    <>
      <section className="container-x pt-10 pb-4 sm:pt-14">
        <p className="eyebrow flex items-center gap-2 text-clay-700"><span className="h-px w-8 bg-clay" />Ключевая идея Pet Care</p>
        <h1 className="font-display mt-5 max-w-4xl text-[48px] leading-[0.95] font-semibold text-pine sm:text-[80px]">Каждый след <span className="italic font-medium text-clay">ведёт домой</span></h1>
        <p className="mt-6 max-w-3xl text-[17px] leading-[1.7] text-ink-700">
          Обычно помощь обрывается на переводе «куда-то». На Pet Care у каждого действия — анкеты, перевода, вещи, смены волонтёра — есть номер-след. По нему видно, что произошло дальше: приют ответил, деньги потрачены, чек сверен, животное дома.
          Все разделы платформы — это разные двери в один и тот же путь. Ниже он показан целиком на одной настоящей истории.
        </p>
      </section>

      {f && (
        <section className="container-x mt-10">
          <ol className="relative grid gap-6">
            {/* 1 */}
            <Step n={1} icon={Eye} title="Увидел" text="Кекс в каталоге: 8 лет, катаракта. Срочные случаи — выше в выдаче, а у сбора видна смета и счёт клиники.">
              <div className="grid items-center gap-6 sm:grid-cols-[150px_1fr]">
                {f.pet && <div className="mx-auto w-[150px]"><PetArt pet={f.pet} /></div>}
                <div>
                  <p className="font-display text-[30px] leading-tight font-semibold text-pine">{f.title}</p>
                  <p className="mt-1 text-[14px] text-ink-700">{f.purpose} · {f.shelter.name}</p>
                  <div className="mt-4 flex gap-2"><Link href={f.pet ? `/pets/${f.pet.slug}` : "/pets"} className="btn-ghost !px-4 !py-2.5 !text-[13.5px]">Карточка Кекса</Link><Link href={`/donate/${f.slug}`} className="btn-ghost !px-4 !py-2.5 !text-[13.5px]">Сбор и смета</Link></div>
                </div>
              </div>
            </Step>
            {/* 2 */}
            <Step n={2} icon={ShieldCheck} title="Проверил" text="Перед переводом — паспорт проверки приюта: документы по госреестру, выезд модератора, отчёты в срок, отзывы людей. И время ответа приюта.">
              <div className="flex flex-wrap items-center gap-6">
                <TrustSeal level={trustLevel(f.shelter)} size={110} />
                <div>
                  <p className="text-[15px] font-bold text-ink">{f.shelter.name}: {trustLevel(f.shelter)} из 4</p>
                  <p className="mt-1 max-w-md text-[14px] leading-relaxed text-ink-700">Реквизиты принадлежат фонду, а не частному лицу. Последний сбор закрыт отчётом с чеками.</p>
                  <Link href={`/shelters/${f.shelter.slug}/check`} className="mt-3 inline-flex items-center gap-1.5 text-[14px] font-bold text-pine underline underline-offset-4">Открыть паспорт проверки <ArrowRight className="size-4" /></Link>
                </div>
              </div>
            </Step>
            {/* 3 */}
            <Step n={3} icon={HandCoins} title="Помог" text="Перевод идёт напрямую на счёт приюта. Pet Care деньги не принимает и комиссию не берёт. Человек получает номер-след.">
              {don && (
                <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="rounded-3xl bg-clay-50 p-5 ring-1 ring-clay-100">
                    <p className="text-[13px] font-semibold text-clay-700">{don.name ?? "Аноним"} · {dateTime(don.createdAt)}</p>
                    <p className="font-display mt-1 text-[36px] leading-none font-semibold text-ink">{money(don.amount)}</p>
                    {don.message && <p className="mt-2 text-[14px] text-ink-700">«{don.message}»</p>}
                  </div>
                  <div className="rounded-3xl bg-pine p-5 text-ivory">
                    <p className="text-[11px] font-bold tracking-wider text-ivory/70 uppercase">Номер-след</p>
                    <p className="mt-1 font-mono text-[20px] font-bold tracking-wider text-brass-300">{don.code}</p>
                    <Link href={`/track?code=${don.code}`} className="mt-2 inline-block text-[13px] font-bold text-brass-300 underline underline-offset-4">Открыть как донор →</Link>
                  </div>
                </div>
              )}
            </Step>
            {/* 4 */}
            <Step n={4} icon={BadgeCheck} title="Приют подтвердил" text="Приют сверяет перевод с выпиской и жмёт «Пришло». Только после этого растёт прогресс — цифры на сайте нельзя накрутить.">
              <div className="max-w-md">
                <div className="flex items-baseline justify-between text-[14px]"><b className="text-ink">{money(f.raised)} из {money(f.goal)}</b><span className="text-ink-500">{f.donors} человек · {pct(f.raised, f.goal)}%</span></div>
                <div className="mt-2 h-2.5 rounded-full bg-ink/[0.07]"><div className="h-2.5 rounded-full bg-pine" style={{ width: `${pct(f.raised, f.goal)}%` }} /></div>
                <p className="mt-2 text-[13px] text-ink-500">Сбор закрыт за 11 дней</p>
              </div>
            </Step>
            {/* 5 */}
            <Step n={5} icon={ReceiptIcon} title="Получил отчёт" text="Приют прикладывает чек: магазин, позиции, фискальный признак ОФД. Модератор сверяет его со сметой и ставит печать. Новый сбор без отчёта открыть нельзя.">
              <div className="no-scrollbar -mx-2 flex snap-x gap-5 overflow-x-auto px-2 pb-4">
                {f.reports.map((r) => (
                  <div key={r.id} className="w-[290px] shrink-0 snap-start">
                    <Receipt r={r} />
                    {r.note && <p className="mt-4 text-[13.5px] leading-relaxed text-ink-700">{r.note}</p>}
                  </div>
                ))}
              </div>
              <VerifyLinks kind="ofd" className="mt-2 max-w-xl" />
              <p className="mt-3 text-[14px] text-ink-700">Подтверждено чеками: <b className="text-pine">{money(spent)}</b> из {money(f.raised)}. Остаток — второй осмотр, отчёт дополнится.</p>
            </Step>
            {/* 6 */}
            <Step n={6} icon={Sparkles} title="Узнал, чем закончилось" text="Приют пишет историю: что изменилось и кто помог. Человек видит не «спасибо», а Кекса, который сам нашёл дверь во двор." last>
              {story && (
                <Link href={`/stories/${story.slug}`} className="grid items-center gap-6 rounded-4xl bg-linen p-6 transition hover:-translate-y-1 sm:grid-cols-[140px_1fr]">
                  <div className="mx-auto w-[140px]"><StoryArt s={story} after /></div>
                  <div>
                    <Chip tone="pine">Выздоровление</Chip>
                    <p className="font-display mt-3 text-[30px] leading-tight font-semibold text-pine">{story.title}</p>
                    <p className="font-display mt-2 text-[19px] leading-snug text-ink italic">«{story.quote}»</p>
                    <p className="mt-3 text-[13px] text-ink-500">{story.helpers} человек на этом пути · {dateShort(story.createdAt)}</p>
                  </div>
                </Link>
              )}
              <div className="mt-5 flex flex-wrap gap-3">
                {f.pet && f.pet.status !== "adopted" && <Link href={`/pets/${f.pet.slug}`} className="btn-dark">Кекс ищет дом <ArrowRight className="size-4" /></Link>}
                <Link href="/donate" className="btn-primary">Помочь следующему</Link>
              </div>
            </Step>
          </ol>
        </section>
      )}

      {/* user flow */}
      <section className="container-x mt-24">
        <p className="eyebrow text-clay-700">User flow · пять входов, один путь</p>
        <h2 className="font-display mt-3 max-w-3xl text-[40px] leading-[1.02] font-semibold text-pine sm:text-[56px]">У каждого свой страх — и свой путь мимо него</h2>
        <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-ink-700">Каждая строка — сценарий одной роли. Каждый шаг — настоящий экран платформы, на него можно нажать.</p>
        <div className="mt-10 grid gap-4">
          {FLOWS.map((fl) => (
            <div key={fl.role} className="card grid gap-5 p-5 sm:p-6 lg:grid-cols-[220px_1fr] lg:items-center">
              <div className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-pine text-brass-300"><fl.icon className="size-5" /></span>
                <div><p className="font-bold text-ink">{fl.role}</p><p className="mt-0.5 text-[13px] leading-snug text-clay-700">Страх: {fl.fear.toLowerCase()}</p></div>
              </div>
              <ol className="grid gap-2 sm:grid-cols-5">
                {fl.steps.map(([t, href], i) => (
                  <li key={t} className="relative">
                    <Link href={href} className={`flex h-full items-start gap-2 rounded-2xl px-3.5 py-3 text-[13px] leading-snug font-semibold transition hover:-translate-y-0.5 ${i === fl.steps.length - 1 ? "bg-pine text-ivory" : "bg-ivory text-ink-700 ring-1 ring-ink/[0.07] hover:ring-pine/30"}`}>
                      <span className={`font-display text-[18px] leading-none ${i === fl.steps.length - 1 ? "text-brass-300" : "text-clay-700"}`}>{i + 1}</span>{t}
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/research" className="btn-dark"><Search className="size-4" /> Исследование и аналоги</Link>
          <Link href="/ui-kit" className="btn-ghost">UI Kit</Link>
        </div>
      </section>
    </>
  );
}

function Step({ n, icon: I, title, text, children, last }: { n: number; icon: typeof Eye; title: string; text: string; children: React.ReactNode; last?: boolean }) {
  return (
    <li className="relative grid gap-5 lg:grid-cols-[280px_1fr]">
      {!last && <span aria-hidden className="absolute top-14 bottom-[-24px] left-7 hidden w-px border-l-2 border-dashed border-clay/40 lg:block" />}
      <div className="flex gap-4">
        <span className={`relative z-10 grid size-14 shrink-0 place-items-center rounded-full ${last ? "bg-pine text-brass-300" : "bg-clay text-white"}`}><I className="size-6" /></span>
        <div>
          <p className="text-[12px] font-bold tracking-[0.16em] text-ink-500 uppercase">Шаг {n}</p>
          <p className="font-display text-[32px] leading-tight font-semibold text-pine">{title}</p>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-700">{text}</p>
        </div>
      </div>
      <div className="card p-6 sm:p-7">{children}</div>
    </li>
  );
}
