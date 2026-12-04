import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { PageHero } from "@/components/FilterBar";
import { VolunteerMatcher } from "@/components/VolunteerMatcher";
import { EVENTS } from "@/lib/community";
import { dateShort } from "@/lib/format";
import { SectionHead } from "@/components/ui";
import { AlertTriangle, BadgeCheck, CalendarCheck, Car, ClipboardCheck, HandHeart, HeartHandshake, Home, PhoneCall, Search, ShieldCheck, Syringe } from "lucide-react";

export const metadata: Metadata = { title: "Волонтёрство" };
export const dynamic = "force-dynamic";

export default async function VolunteerPage() {
  const list = await db.opportunity.findMany({
    where: { status: "open", shelter: { status: "published" } },
    include: { shelter: { select: { name: true, city: true } } },
    orderBy: { createdAt: "desc" },
  });
  const taken = list.reduce((a, o) => a + o.taken, 0);
  return (
    <>
      <PageHero
        eyebrow="Volunteer Matching · подбор волонтёров"
        title={<>Ваши руки, время и навыки <span className="italic font-medium text-clay">там, где их ждут</span></>}
        text="Отметьте, что умеете и когда свободны: покажем задачи приютов рядом с вами. Записаться можно в один клик, без регистрации."
        aside={
          <div className="rounded-4xl bg-linen p-6">
            <p className="eyebrow text-clay">Ближайшее событие</p>
            <p className="font-display mt-2 text-[26px] leading-tight font-semibold text-pine">{EVENTS[0].title}</p>
            <p className="mt-1 text-[13.5px] text-ink-500">{dateShort(EVENTS[0].date)} · {EVENTS[0].time} · идут {EVENTS[0].going}</p>
            <Link href="/community" className="mt-4 inline-block text-[13.5px] font-bold text-clay">Все события сообщества →</Link>
            <p className="mt-5 border-t border-ink/10 pt-4 text-[13px] text-ink-500">Уже записались на задачи: <b className="text-pine">{taken} человек</b></p>
          </div>
        }
      />
      <section className="container-x"><VolunteerMatcher list={list} /></section>

      {/* путь волонтёра */}
      <section id="path" className="container-x mt-24 scroll-mt-24">
        <SectionHead eyebrow="Путь волонтёра" title="От «хочу помочь» до своей смены — 4 шага" text="Никаких чатов на 300 человек. Вы видите задачу, приют видит вас, после смены остаётся отметка в профиле." />
        <ol className="grid gap-4 md:grid-cols-4">
          {[
            [Search, "Выбрать задачу", "Фильтр по навыкам, району и времени. У каждой задачи — сколько людей нужно и что взять с собой."],
            [ClipboardCheck, "Записаться", "Имя и телефон. Приют подтверждает запись в течение суток, код записи — в «Проверить статус»."],
            [HandHeart, "Прийти на смену", "Куратор встречает у входа, проводит инструктаж 15 минут. Первая смена — только с куратором."],
            [BadgeCheck, "Получить отметку", "Приют отмечает смену выполненной. Часы и задачи копятся в профиле — пригодится для справки о волонтёрстве."],
          ].map(([I, t, d], i) => {
            const Ico = I as typeof Search;
            return (
              <li key={i} className="card p-6">
                <div className="flex items-center justify-between"><span className="grid size-11 place-items-center rounded-2xl bg-pine text-ivory"><Ico className="size-5" /></span><span className="font-display text-[34px] leading-none font-semibold text-ink/15">{i + 1}</span></div>
                <p className="mt-5 font-bold">{String(t)}</p>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-500">{String(d)}</p>
              </li>
            );
          })}
        </ol>
      </section>

      {/* безопасность первой смены */}
      <section id="safety" className="container-x mt-20 scroll-mt-24">
        <div className="grid gap-8 rounded-4xl bg-linen p-8 lg:grid-cols-[1fr_1.4fr] lg:p-12">
          <div>
            <p className="eyebrow text-clay-700">Безопасность на смене</p>
            <p className="font-display mt-3 text-[36px] leading-tight font-semibold text-pine">Правила, которые приют подтверждает при регистрации</p>
            <p className="mt-3 text-[14.5px] leading-relaxed text-ink-700">Без них задача не публикуется. Если правило нарушено — нажмите «Сомневаюсь» на странице приюта, модератор разберётся за 24 часа.</p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {[
              [ShieldCheck, "Куратор на месте", "Новичок не остаётся один с животными. Имя куратора видно в подтверждении записи."],
              [Syringe, "Карантин — только персоналу", "Волонтёры не заходят к животным без прививок и в карантинный блок."],
              [AlertTriangle, "Укус или царапина", "Промыть, сообщить куратору, обратиться в травмпункт. Приют сообщает, привито ли животное от бешенства."],
              [HeartHandshake, "Дети — только со взрослым", "До 14 лет — с родителем, до 18 — с письменным согласием. Работа с крупными собаками — с 18 лет."],
            ].map(([I, t, d], i) => {
              const Ico = I as typeof Search;
              return (
                <li key={i} className="rounded-3xl bg-paper p-5">
                  <p className="flex items-center gap-2 font-bold text-ink"><Ico className="size-4 text-clay-700" /> {String(t)}</p>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-500">{String(d)}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* гостевые выходные */}
      <section id="guest" className="container-x mt-20 scroll-mt-24">
        <SectionHead eyebrow="Гостевые выходные" title="Забрать собаку домой на выходные — по правилам" text="Пёс отдыхает от вольера, приют получает рассказ о характере, а вы понимаете, готовы ли к животному. Чтобы это было безопасно для всех, у формата есть жёсткие рамки." />
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="card p-7">
            <p className="flex items-center gap-2 font-bold text-pine"><CalendarCheck className="size-5" /> Кто может взять</p>
            <ul className="mt-4 space-y-2.5 text-[13.5px] leading-relaxed text-ink-700">
              <li>— Совершеннолетний с удостоверением личности, данные сверяет куратор при выдаче.</li>
              <li>— Минимум одна смена в этом приюте до гостевых выходных: собака и куратор вас уже знают.</li>
              <li>— Подписан договор на выходные: даты, адрес, ответственность, правила ниже.</li>
              <li>— Первый раз — только собака, которую приют отметил как спокойную и привитую.</li>
            </ul>
          </div>
          <div className="card p-7">
            <p className="flex items-center gap-2 font-bold text-pine"><Home className="size-5" /> Что приют выдаёт и проверяет</p>
            <ul className="mt-4 space-y-2.5 text-[13.5px] leading-relaxed text-ink-700">
              <li>— Шлейка с двойной фиксацией и адресник с телефоном приюта. Ошейник без шлейки — нельзя.</li>
              <li>— Корм на все дни, памятка по характеру: страхи, триггеры, как реагирует на детей и кошек.</li>
              <li>— Ветпаспорт: прививки, обработка, чип. Без прививки от бешенства собака не выезжает.</li>
              <li>— Куратор на связи 24/7 и звонит вечером первого дня.</li>
            </ul>
          </div>
          <div className="card p-7">
            <p className="flex items-center gap-2 font-bold text-clay-700"><AlertTriangle className="size-5" /> Чего нельзя</p>
            <ul className="mt-4 space-y-2.5 text-[13.5px] leading-relaxed text-ink-700">
              <li>— Спускать с поводка, даже в парке и на даче.</li>
              <li>— Оставлять одну дома дольше 3 часов или передавать другим людям.</li>
              <li>— Знакомить с вашими животными без согласования с куратором.</li>
              <li>— Везти за пределы города, кормить со стола, мыть без согласования.</li>
            </ul>
          </div>
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
          <div className="rounded-4xl bg-pine p-7 text-ivory">
            <p className="flex items-center gap-2 font-bold"><PhoneCall className="size-5" /> Если что-то пошло не так</p>
            <ol className="mt-4 space-y-2 text-[14px] leading-relaxed text-ivory/85">
              <li><b className="text-ivory">Собака убежала.</b> Сразу звонить куратору, не гнаться бегом. Объявление на Pet Care в разделе «Потерялись» поднимается первым в районе.</li>
              <li><b className="text-ivory">Укус, драка, травма.</b> Куратор и ближайшая клиника из каталога «Ветеринары». Расходы на лечение собаки берёт приют.</li>
              <li><b className="text-ivory">Не справляюсь.</b> Можно вернуть раньше в любой момент, без объяснений. Это нормально.</li>
            </ol>
          </div>
          <div className="card p-7">
            <p className="flex items-center gap-2 font-bold text-pine"><Car className="size-5" /> После выходных</p>
            <p className="mt-3 text-[13.5px] leading-relaxed text-ink-700">Куратор осматривает собаку при возврате. Вы оставляете короткий отзыв о характере — он появляется в карточке питомца и помогает следующей семье. Понравилось — можно сразу подать анкету на усыновление.</p>
            <Link href="/pets" className="btn-dark mt-5">Посмотреть, кто ждёт</Link>
          </div>
        </div>
      </section>
    </>
  );
}
