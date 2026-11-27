import type { Metadata } from "next";
import { BookMarked, EyeOff, FileSearch, KeyRound, Lock, Receipt, ShieldCheck, Siren, UserCheck } from "lucide-react";
import { PageHero } from "@/components/FilterBar";
import { SectionHead, TrustSeal } from "@/components/ui";
import { TRUST_LEVELS } from "@/lib/catalog";

export const metadata: Metadata = { title: "Как мы проверяем" };

export default function TrustPage() {
  return (
    <>
      <PageHero
        eyebrow="Доверие · проверка · данные"
        title={<>Помогать стоит тем, <span className="italic font-medium text-clay">кого проверили</span></>}
        text="Четыре принципа, без которых платформа не работает: проверка приютов и запросов, прозрачность денег, защита данных людей и экспертные знания только из достоверных источников."
        aside={<TrustSeal level={4} size={220} className="mx-auto" />}
      />

      <section className="container-x">
        <SectionHead eyebrow="01 · Проверка приютов" title="Четыре уровня — и каждый видно" />
        <div className="grid gap-4 md:grid-cols-4">
          {TRUST_LEVELS.map((t, i) => (
            <div key={t.key} className="card relative p-6">
              <span className="font-display text-[64px] leading-none font-semibold text-brass/30">{i + 1}</span>
              <p className="font-display mt-2 text-[26px] font-semibold text-pine">{t.title}</p>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-500">{t.text}</p>
            </div>
          ))}
        </div>
        <p className="mt-5 text-[14px] text-ink-500">Приют без проверки документов не появляется в каталоге. Уровень может снизиться: если отчёт не опубликован в срок, уровень «Отчёты» снимается автоматически.</p>
      </section>

      <section className="container-x mt-20 grid gap-6 lg:grid-cols-2">
        <div className="card p-8">
          <p className="eyebrow text-clay">02 · Достоверность запросов</p>
          <h3 className="font-display mt-3 text-[34px] leading-tight font-semibold text-pine">Каждый запрос проходит модерацию</h3>
          <ul className="mt-6 space-y-4">
            {[
              [FileSearch, "Подтверждение потребности", "Назначение ветеринара, счёт клиники или фото склада корма прикладываются к запросу."],
              [UserCheck, "Человек, а не алгоритм", "Модератор сверяет запрос с историей приюта: не повторяется ли сбор, совпадают ли количества."],
              [Siren, "Кнопка «Сомневаюсь»", "Любой может сообщить о недостоверности. Модератор проверяет за 24 часа и при подтверждении приостанавливает сбор."],
            ].map(([I, t, d]) => {
              const Ico = I as typeof Siren;
              return <li key={String(t)} className="flex gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-clay-50 text-clay"><Ico className="size-5" /></span><span><b>{String(t)}</b><span className="mt-1 block text-[14px] text-ink-500">{String(d)}</span></span></li>;
            })}
          </ul>
        </div>
        <div className="card p-8">
          <p className="eyebrow text-brass-700">03 · Прозрачность денег</p>
          <h3 className="font-display mt-3 text-[34px] leading-tight font-semibold text-pine">План, факт и чек рядом</h3>
          <ul className="mt-6 space-y-4">
            {[
              [Receipt, "Смета до старта сбора", "Видно, на что именно нужна сумма."],
              [ShieldCheck, "Напрямую приюту", "Pet Care не принимает деньги на свой счёт и не берёт комиссию."],
              [BookMarked, "Отчёт с чеками", "Модератор сверяет каждый чек. Без отчёта новый сбор открыть нельзя."],
            ].map(([I, t, d]) => {
              const Ico = I as typeof Siren;
              return <li key={String(t)} className="flex gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brass-100 text-brass-700"><Ico className="size-5" /></span><span><b>{String(t)}</b><span className="mt-1 block text-[14px] text-ink-500">{String(d)}</span></span></li>;
            })}
          </ul>
        </div>
      </section>

      <section className="container-x mt-6">
        <div className="grain overflow-hidden rounded-5xl bg-pine p-8 text-ivory sm:p-12">
          <p className="eyebrow text-brass-300">04 · Безопасность и конфиденциальность</p>
          <h3 className="font-display mt-3 max-w-3xl text-[40px] leading-tight font-semibold">Ваши данные видит только тот, кому вы их доверили</h3>
          <div className="mt-8 grid gap-4 md:grid-cols-4">
            {[
              [Lock, "Шифрование", "Телефоны и ники хранятся в зашифрованном виде (AES-256-GCM). При утечке базы их не прочитать."],
              [EyeOff, "Минимум данных", "Для отклика не нужна регистрация, ФИО или ИИН. Паспорт — только при договоре в приюте."],
              [KeyRound, "Доступ по ролям", "Приют видит только свои заявки. Модератор раскрывает контакт по кнопке, действие пишется в журнал."],
              [ShieldCheck, "По закону РК", "Явное согласие по Закону «О персональных данных и их защите». Удаление данных — по запросу."],
            ].map(([I, t, d]) => {
              const Ico = I as typeof Lock;
              return (
                <div key={String(t)} className="rounded-3xl bg-ivory/[0.06] p-5 ring-1 ring-ivory/10">
                  <Ico className="size-6 text-brass-300" />
                  <p className="mt-4 font-bold">{String(t)}</p>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-ivory/65">{String(d)}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="container-x mt-6">
        <div className="card grid gap-6 p-8 md:grid-cols-[1fr_2fr] md:items-center">
          <div>
            <p className="eyebrow text-clay">05 · Экспертные знания</p>
            <h3 className="font-display mt-3 text-[34px] leading-tight font-semibold text-pine">Только достоверные источники</h3>
          </div>
          <p className="text-[15px] leading-relaxed text-ink-700">
            Материалы пишут и проверяют ветеринары, кинологи, фелинологи и юристы. Под каждым — имя эксперта, его квалификация, дата последней
            проверки и источники: WSAVA (вакцинация), International Cat Care / ISFM, ASPCA, RSPCA, AAHA, FEDIAF и Закон РК «Об ответственном
            обращении с животными». Без источника материал не публикуется.
          </p>
        </div>
      </section>
    </>
  );
}
