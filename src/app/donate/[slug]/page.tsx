import type { Metadata } from "next";
import { photoSrc } from "@/lib/photo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeCheck, CheckCircle2, Clock, FileText } from "lucide-react";
import { db } from "@/lib/db";
import { PetArt } from "@/components/cards";
import { ComplaintForm, DonateForm } from "@/components/forms";
import { Receipt, ReportPhoto } from "@/components/Receipt";
import { Chip, DemoBadge, Progress, StockCredit, TrustDots } from "@/components/ui";
import { CITIES } from "@/lib/catalog";
import { date, daysLeft, money, num, pct, plural, since } from "@/lib/format";
import { VerifyLinks } from "@/components/VerifyLinks";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const f = await db.fundraiser.findUnique({ where: { slug: (await params).slug } });
  return { title: f?.title ?? "Сбор" };
}

export default async function FundPage({ params }: { params: Promise<{ slug: string }> }) {
  const f = await db.fundraiser.findUnique({
    where: { slug: (await params).slug },
    include: { shelter: true, pet: true, donations: { where: { status: "confirmed" }, orderBy: { createdAt: "desc" }, take: 8 }, reports: { orderBy: { createdAt: "asc" } } },
  });
  if (!f || f.shelter.status !== "published" || f.status === "moderation" || f.status === "rejected") notFound();
  const plan = JSON.parse(f.breakdown) as { label: string; amount: number }[];
  const spent = f.reports.reduce((a, r) => a + r.amount, 0);
  const active = f.status === "active";
  const dl = daysLeft(f.deadline);

  return (
    <div className="container-x pt-8">
      <Link href="/donate" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-500 hover:text-pine"><ArrowLeft className="size-4" /> Все сборы</Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_420px]">
        <div>
          <div className="grid gap-8 md:grid-cols-[220px_1fr] md:items-end">
            {f.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <div><img src={photoSrc("fund", f.slug, f.photo)} alt={`Фото с места: ${f.title}`} className="arch aspect-[5/6] w-full object-cover" /><StockCredit src={f.photo} /></div>
            ) : f.pet ? <div><PetArt pet={f.pet} /><StockCredit src={f.pet.photoUrl} /></div> : <div className="arch grid aspect-[5/6] place-items-center bg-linen font-display text-[64px] font-semibold text-pine">{pct(f.raised, f.goal)}%</div>}
            <div>
              {active && f.urgent && <Chip tone="clay" className="mr-2 !bg-clay !text-white">Срочный сбор</Chip>}
              {active ? <Chip tone="clay">Идёт сбор{dl !== null && dl >= 0 && ` · ещё ${dl} ${plural(dl, "день", "дня", "дней")}`}</Chip> : f.status === "reported" ? <Chip tone="pine"><CheckCircle2 className="size-3.5" /> Цель достигнута, отчёт опубликован</Chip> : <Chip tone="brass">Цель достигнута, ждём отчёт</Chip>}
              {f.shelter.demo && <DemoBadge className="ml-2" />}
              <h1 className="font-display mt-4 text-[48px] leading-[0.98] font-semibold text-pine sm:text-[60px]">{f.title}</h1>
              <Link href={`/shelters/${f.shelter.slug}`} className="mt-3 inline-flex items-center gap-3 text-[14.5px] text-ink-700 hover:text-pine">{f.shelter.name}, {CITIES[f.shelter.city]} <TrustDots flags={f.shelter} /></Link>
            </div>
          </div>

          <div className="card mt-8 p-6 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <p className="font-display text-[52px] leading-none font-semibold text-pine">{money(f.raised)}</p>
              <p className="text-[14px] text-ink-500">из {money(f.goal)} · {num(f.donors)} {plural(f.donors, "человек", "человека", "человек")}</p>
            </div>
            <Progress value={f.raised} goal={f.goal} className="mt-5 !h-3" tone={active ? "clay" : "pine"} />
          </div>

          <section className="mt-10">
            <p className="eyebrow text-clay">История</p>
            <p className="mt-3 text-[17px] leading-relaxed text-ink-700">{f.story}</p>
          </section>

          {/* смета и отчёт рядом: план против факта */}
          <section className="mt-12 grid gap-5 md:grid-cols-2">
            <div className="card p-6">
              <p className="flex items-center gap-2 font-bold text-pine"><FileText className="size-5" /> Смета сбора</p>
              <ul className="mt-4 divide-y divide-ink/5">
                {plan.map((i) => <li key={i.label} className="flex justify-between gap-4 py-2.5 text-[14px]"><span className="text-ink-700">{i.label}</span><b className="shrink-0">{money(i.amount)}</b></li>)}
              </ul>
              <p className="mt-3 flex justify-between border-t border-ink/10 pt-3 text-[14px] font-bold"><span>Итого</span><span>{money(f.goal)}</span></p>
            </div>
            <div className="card p-6">
              <p className="flex items-center gap-2 font-bold text-pine"><BadgeCheck className="size-5 text-brass" /> Отчёт о расходах</p>
              {f.reports.length === 0 ? (
                <p className="mt-4 flex gap-2 text-[14px] text-ink-500"><Clock className="size-4 shrink-0" /> Приют опубликует чеки после оплаты. Срок — 30 дней после завершения сбора.</p>
              ) : (
                <>
                  <ul className="mt-4 divide-y divide-ink/5">
                    {f.reports.map((r) => (
                      <li key={r.id} className="py-2.5 text-[14px]">
                        <div className="flex justify-between gap-4"><span className="text-ink-700">{r.label}</span><b className="shrink-0">{money(r.amount)}</b></div>
                        <p className="mt-0.5 text-[12px] text-ink-400">{r.receipt} {r.checked && <span className="font-semibold text-brass-700">· сверено модератором</span>}</p>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 flex justify-between border-t border-ink/10 pt-3 text-[14px] font-bold"><span>Потрачено и подтверждено</span><span>{money(spent)}</span></p>
                  {spent < f.raised && <p className="mt-1 text-[12px] text-ink-400">Остаток {money(f.raised - spent)} — отчёт дополняется по мере оплаты счетов.</p>}
                </>
              )}
            </div>
          </section>

          {f.reports.some((r) => r.checked) && (
            <section className="mt-12">
              <p className="eyebrow text-pine-600">Что произошло после</p>
              <h2 className="font-display mt-2 text-[34px] leading-tight font-semibold text-pine">Чеки, которые сверил модератор</h2>
              <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-ink-700">Фискальный признак (ФП) — номер чека у оператора фискальных данных: по нему чек проверяется на сайте ОФД, нарисовать его нельзя.</p>
              <div className="no-scrollbar -mx-2 mt-6 flex snap-x gap-5 overflow-x-auto px-2 pb-4">
                {f.reports.filter((r) => r.checked).map((r) => (
                  <div key={r.id} className="w-[290px] shrink-0 snap-start">
                    <Receipt r={r} />
                    <div className="mt-4"><ReportPhoto r={r} /></div>
                    {r.note && <p className="mt-3 text-[13.5px] leading-relaxed text-ink-700">{r.note}</p>}
                  </div>
                ))}
              </div>
              <VerifyLinks kind="ofd" className="mt-4 max-w-2xl" />
            </section>
          )}

          <section className="mt-12">
            <p className="eyebrow text-clay">Поддержали недавно</p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {f.donations.map((d) => (
                <li key={d.id} className="flex items-center justify-between rounded-2xl bg-paper px-4 py-3 ring-1 ring-ink/5">
                  <span className="text-[14px]"><b>{d.name ?? "Анонимно"}</b>{d.message && <span className="text-ink-500"> · «{d.message}»</span>}<span className="block text-[11.5px] text-ink-400">{since(d.createdAt)}</span></span>
                  <span className="font-bold text-pine">{money(d.amount)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6 sm:p-7">
            {active ? (
              <>
                <p className="font-display text-[32px] leading-tight font-semibold text-pine">Поддержать сбор</p>
                <p className="mt-1.5 mb-6 text-[13.5px] text-ink-500">До {f.deadline ? date(f.deadline) : "закрытия"}. Деньги идут напрямую приюту, отчёт с чеками — по номеру перевода.</p>
                <DonateForm fundraiserId={f.id} account={f.shelter.accountNote} demo={f.shelter.demo} shelter={f.shelter.name} />
              </>
            ) : (
              <>
                <p className="font-display text-[32px] font-semibold text-pine">Сбор завершён</p>
                <p className="mt-2 text-ink-500">Спасибо всем, кто помог. Посмотрите, что ещё нужно приюту.</p>
                <Link href={`/shelters/${f.shelter.slug}`} className="btn-dark mt-5 w-full">Нужды приюта</Link>
              </>
            )}
          </div>
          <div className="mt-4 rounded-4xl bg-ivory p-6 ring-1 ring-ink/5">
            <p className="text-[13px] font-bold text-pine">Что будет после перевода</p>
            <ol className="mt-3 space-y-2.5 text-[13px] leading-snug text-ink-700">
              {["Вы получаете номер-след DN-", "Приют сверяет перевод с выпиской и жмёт «Пришло»", "Приют платит клинике или магазину и прикладывает чек ОФД", "Модератор сверяет чек со сметой", "По номеру вы видите чек, фото и чем всё закончилось"].map((t, i) => <li key={t} className="flex gap-2.5"><span className="font-display text-[17px] leading-none font-semibold text-clay-700">{i + 1}</span>{t}</li>)}
            </ol>
            <Link href={`/shelters/${f.shelter.slug}/check`} className="mt-4 inline-block text-[13px] font-bold text-pine underline underline-offset-4">Паспорт проверки приюта</Link>
          </div>
          <div className="mt-4 px-2"><ComplaintForm target={`fund:${f.slug}`} /></div>
        </aside>
      </div>
    </div>
  );
}
