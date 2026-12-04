import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, Check, Clock, FileSearch, Landmark, MessageSquareWarning, Receipt, ShieldCheck, Timer, Users, X } from "lucide-react";
import { db } from "@/lib/db";
import { ComplaintForm } from "@/components/forms";
import { DemoBadge, TrustSeal } from "@/components/ui";
import { CITIES, TRUST_LEVELS, trustLevel } from "@/lib/catalog";
import { date, money, pct } from "@/lib/format";
import { hoursText, parseCheckLog, responseStats } from "@/lib/trust";
import { VerifyLinks } from "@/components/VerifyLinks";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = await db.shelter.findUnique({ where: { slug: (await params).slug } });
  return { title: s ? `Проверка: ${s.name}` : "Проверка приюта" };
}

/** Что проверяется на каждом уровне — одинаково для всех приютов */
const HOW: Record<string, { icon: typeof Landmark; items: string[]; lost: string }> = {
  checkDocs: { icon: Landmark, items: ["БИН или ИИН найден в реестре юрлиц / ИП", "Руководитель совпадает с заявителем", "Счёт для пожертвований принадлежит организации или куратору, а не третьему лицу", "Право на территорию: собственность или аренда"], lost: "Счёт сменился без проверки модератором — сборы останавливаются до сверки." },
  checkVisit: { icon: FileSearch, items: ["Число животных совпадает с заявленным (±10%)", "Вольеры, отопление, вода, карантин", "Ветжурнал: прививки и стерилизации", "Акт выезда и фото хранятся у модерации"], lost: "Выезд старше 12 месяцев — уровень гаснет до повторного выезда." },
  checkReports: { icon: Receipt, items: ["Каждый завершённый сбор закрыт отчётом", "Чеки с фискальным признаком ОФД или счета клиник", "Суммы сходятся со сметой", "Срок — не позже 30 дней после сбора"], lost: "Отчёт просрочен — уровень снимается автоматически, новый сбор открыть нельзя." },
  checkCommunity: { icon: Users, items: ["Подтверждения усыновителей и волонтёров", "Письма из дома через 1, 3 и 6 месяцев", "Жалобы «Сомневаюсь» проверены модератором", "Нет подтверждённых нарушений за год"], lost: "Подтверждённая жалоба — уровень снимается, приют получает предупреждение." },
};

export default async function ShelterCheckPage({ params }: { params: Promise<{ slug: string }> }) {
  const s = await db.shelter.findUnique({ where: { slug: (await params).slug }, include: { fundraisers: { include: { reports: true } } } });
  if (!s || s.status !== "published") notFound();
  const lvl = trustLevel(s);
  const log = parseCheckLog(s.checkLog);
  const [resp, adopted, volunteers, complaints] = await Promise.all([
    responseStats(s.id),
    db.pet.count({ where: { shelterId: s.id, status: "adopted" } }),
    db.signup.count({ where: { opportunity: { shelterId: s.id }, status: { in: ["confirmed", "done"] } } }),
    db.complaint.findMany({ where: { target: `shelter:${s.slug}` }, select: { status: true } }),
  ]);
  const finished = s.fundraisers.filter((f) => ["done", "reported"].includes(f.status));
  const reported = finished.filter((f) => f.status === "reported").length;
  const raised = finished.reduce((a, f) => a + f.raised, 0);
  const proven = s.fundraisers.reduce((a, f) => a + f.reports.filter((r) => r.checked).reduce((b, r) => b + r.amount, 0), 0);
  const withOfd = s.fundraisers.reduce((a, f) => a + f.reports.filter((r) => r.ofd).length, 0);
  const allReports = s.fundraisers.reduce((a, f) => a + f.reports.length, 0);

  return (
    <div className="container-x pt-8">
      <Link href={`/shelters/${s.slug}`} className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-500 hover:text-pine"><ArrowLeft className="size-4" /> {s.name}</Link>
      <header className="mt-6 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brass-700">Паспорт проверки{s.demo && <DemoBadge className="ml-2" />}</p>
          <h1 className="font-display mt-3 text-[46px] leading-[0.96] font-semibold text-pine sm:text-[68px]">Можно ли доверять «{s.name}»?</h1>
          <p className="mt-4 max-w-2xl text-[16.5px] leading-relaxed text-ink-700">Всё, что модератор Pet Care проверил сам, — с датами и тем, кто проверял. Плюс цифры, которые нельзя нарисовать: как быстро приют отвечает людям и закрывает сборы чеками.</p>
          <p className="mt-3 text-[14px] text-ink-500">{CITIES[s.city]}, {s.address}{s.bin && <> · БИН {s.bin}</>}{s.verifiedAt && <> · последняя проверка {date(s.verifiedAt)}</>}</p>
        </div>
        <TrustSeal level={lvl} size={170} className="mx-auto" />
      </header>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <VerifyLinks kind="bin" value={s.bin} />
        <VerifyLinks kind="ofd" />
      </div>

      {/* цифры поведения */}
      <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          [Timer, "Отвечает на анкеты", hoursText(resp.median), resp.answered ? `медиана по ${resp.answered} анкетам · ${resp.within48}% за 48 ч` : "анкет пока не было", resp.median !== null && resp.median <= 24],
          [Receipt, "Сборы закрыты отчётом", finished.length ? `${reported} из ${finished.length}` : "—", finished.length ? `подтверждено чеками ${money(proven)} из ${money(raised)}` : "завершённых сборов пока нет", finished.length > 0 && reported === finished.length],
          [ShieldCheck, "Чеки с ОФД", allReports ? `${pct(withOfd, allReports)}%` : "—", "чек можно проверить на сайте оператора фискальных данных", allReports > 0 && withOfd === allReports],
          [MessageSquareWarning, "Жалобы «Сомневаюсь»", String(complaints.length), complaints.length ? `проверено модератором ${complaints.filter((c) => c.status === "checked").length} из ${complaints.length}` : "за всё время", true],
        ].map(([I, k, v, sub, good]) => {
          const Ico = I as typeof Timer;
          return (
            <div key={String(k)} className="card p-6">
              <p className="flex items-center gap-2 text-[13px] font-semibold text-ink-700"><Ico className="size-4" /> {String(k)}</p>
              <p className={`font-display mt-3 text-[44px] leading-none font-semibold ${good ? "text-pine" : "text-clay-700"}`}>{String(v)}</p>
              <p className="mt-2 text-[12.5px] leading-snug text-ink-500">{String(sub)}</p>
            </div>
          );
        })}
      </section>

      {/* уровни */}
      <section className="mt-14 grid gap-5 lg:grid-cols-2">
        {TRUST_LEVELS.map((t, i) => {
          const ok = s[t.key];
          const how = HOW[t.key];
          const entries = log.filter((e) => e.level === t.key);
          return (
            <div key={t.key} className={`rounded-4xl p-7 ring-1 ${ok ? "bg-paper shadow-soft ring-ink/[0.06]" : "bg-ivory ring-ink/10"}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className={`grid size-12 place-items-center rounded-2xl ${ok ? "bg-brass text-paper" : "bg-ink/[0.06] text-ink-500"}`}><how.icon className="size-6" /></span>
                  <div><p className="text-[12px] font-bold tracking-wider text-ink-500 uppercase">Уровень {i + 1}</p><p className="font-display text-[28px] leading-none font-semibold text-pine">{t.title}</p></div>
                </div>
                <span className={`chip shrink-0 ${ok ? "bg-pine text-ivory" : "bg-clay-50 text-clay-700"}`}>{ok ? <><Check className="size-3.5" /> пройден</> : <><X className="size-3.5" /> не пройден</>}</span>
              </div>
              <ul className="mt-5 grid gap-2 text-[13.5px] leading-snug text-ink-700">{how.items.map((x) => <li key={x} className="flex gap-2"><Check className={`mt-0.5 size-4 shrink-0 ${ok ? "text-brass-700" : "text-ink-300"}`} />{x}</li>)}</ul>
              {entries.length > 0 && (
                <ol className="mt-5 space-y-3 border-t border-ink/10 pt-5">
                  {entries.map((e, j) => (
                    <li key={j} className="text-[13.5px] leading-relaxed">
                      <p className="text-[12px] font-semibold text-ink-500">{date(e.date)} · {e.who}</p>
                      <p className="text-ink">{e.text}</p>
                    </li>
                  ))}
                </ol>
              )}
              {!entries.length && ok && <p className="mt-5 border-t border-ink/10 pt-5 text-[13px] text-ink-500">Подтверждено модератором{s.verifiedAt ? ` ${date(s.verifiedAt)}` : ""}. Подробный акт — у модерации.</p>}
              <p className="mt-5 flex gap-2 rounded-2xl bg-clay-50 px-4 py-3 text-[12.5px] leading-snug text-clay-700"><AlertTriangle className="mt-0.5 size-4 shrink-0" /> {how.lost}</p>
            </div>
          );
        })}
      </section>

      <section className="mt-14 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="card p-7">
          <p className="font-display text-[28px] font-semibold text-pine">Что это значит для вас</p>
          <ul className="mt-4 space-y-3 text-[14.5px] leading-relaxed text-ink-700">
            <li><b className="text-ink">Деньги.</b> Переводите только на реквизиты, указанные на Pet Care: {s.accountNote ?? "приют их ещё не указал"}. Pet Care деньги не принимает.</li>
            <li><b className="text-ink">Анкета.</b> Приют обычно отвечает за {hoursText(resp.median)}. Если ответа нет 2 дня — модератор напомнит приюту сам.</li>
            <li><b className="text-ink">Отчёт.</b> По номеру перевода вы увидите чек и фото, когда приют их загрузит и модератор сверит.</li>
            <li><b className="text-ink">Сомнения.</b> Кнопка «Сомневаюсь» ниже: модератор проверит за 24 часа и при подтверждении остановит сборы.</li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-3"><Link href={`/shelters/${s.slug}`} className="btn-dark">Нужды и животные приюта</Link><Link href="/trust" className="btn-ghost">Как устроена проверка</Link></div>
        </div>
        <div className="card p-7">
          <p className="flex items-center gap-2 font-bold text-pine"><Clock className="size-5" /> Результаты работы</p>
          <dl className="mt-4 grid grid-cols-2 gap-5">
            {[[adopted, "животных ушли домой через платформу"], [volunteers, "волонтёров записались на задачи"], [s.animalsNow, "животных сейчас"], [s.capacity, "мест в приюте"]].map(([v, l]) => <div key={String(l)}><dt className="font-display text-[36px] leading-none font-semibold text-pine">{v}</dt><dd className="mt-1 text-[12.5px] leading-snug text-ink-500">{l}</dd></div>)}
          </dl>
          <div className="mt-6 border-t border-ink/10 pt-4"><ComplaintForm target={`shelter:${s.slug}`} /></div>
        </div>
      </section>
    </div>
  );
}
