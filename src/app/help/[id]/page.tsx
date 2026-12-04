import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeCheck, CircleDot, MapPin, PackageCheck, CalendarClock } from "lucide-react";
import { db } from "@/lib/db";
import { PetArt } from "@/components/cards";
import { ComplaintForm, PledgeForm, SupplierPayForm } from "@/components/forms";
import { VerifyLinks } from "@/components/VerifyLinks";
import { suppliersFor } from "@/lib/suppliers";
import { Store } from "lucide-react";
import { Chip, Icon, Progress, Steps, TrustDots } from "@/components/ui";
import { CITIES, HELP_CATEGORY, PLEDGE_WAY, REQUEST_STATUS, URGENCY } from "@/lib/catalog";
import { date, dateTime, daysLeft, num, pct, plural } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Запрос на помощь" };

export default async function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  const r = await db.helpRequest.findUnique({
    where: { id: (await params).id },
    include: { shelter: true, pet: true, updates: { orderBy: { createdAt: "desc" } }, pledges: { where: { status: { not: "cancelled" } }, orderBy: { createdAt: "desc" } } },
  });
  if (!r || r.shelter.status !== "published" || ["moderation", "rejected"].includes(r.status)) notFound();
  const cat = HELP_CATEGORY[r.category];
  const left = Math.max(0, r.needed - r.covered);
  const promised = r.pledges.filter((p) => p.status === "promised").reduce((a, p) => a + p.amount, 0);
  const st = REQUEST_STATUS[r.status];
  const dl = daysLeft(r.deadline);
  const suppliers = suppliersFor(r.category, r.shelter.city, r.unit).map(({ slug, name, kind, bin, unitPrice, pay, delivery, demo }) => ({ slug, name, kind, bin, unitPrice, pay, delivery, demo }));

  return (
    <div className="container-x pt-8">
      <Link href="/help" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-500 hover:text-pine"><ArrowLeft className="size-4" /> Все запросы</Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_420px]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone="ink"><Icon name={cat.icon} className="size-3.5" /> {cat.label}</Chip>
            <Chip tone={URGENCY[r.urgency].tone}>{URGENCY[r.urgency].label}</Chip>
            {r.verifiedBy && <Chip tone="brass"><BadgeCheck className="size-3.5" /> Проверено: {r.verifiedBy}</Chip>}
          </div>
          <h1 className="font-display mt-5 text-[48px] leading-[0.98] font-semibold text-pine sm:text-[64px]">{r.title}</h1>
          <Link href={`/shelters/${r.shelter.slug}`} className="mt-4 inline-flex items-center gap-3 text-[14.5px] text-ink-700 hover:text-pine">
            {r.shelter.name}, {CITIES[r.shelter.city]} <TrustDots flags={r.shelter} />
          </Link>

          {/* прогресс */}
          <div className="card mt-8 p-6 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-display text-[56px] leading-none font-semibold text-pine">{num(r.covered)}<span className="text-[28px] text-ink-400"> / {num(r.needed)} {r.unit}</span></p>
                <p className="mt-2 text-[13.5px] text-ink-500">Получено приютом · ещё {num(promised)} {r.unit} в пути</p>
              </div>
              <div className="text-right">
                <p className="font-display text-[40px] leading-none font-semibold text-clay">{pct(r.covered, r.needed)}%</p>
                {dl !== null && r.status !== "done" && <p className="mt-1 flex items-center gap-1 text-[12.5px] text-ink-500"><CalendarClock className="size-3.5" /> {dl >= 0 ? `нужно до ${date(r.deadline!)}` : "срок прошёл"}</p>}
              </div>
            </div>
            <div className="relative mt-5 h-3 overflow-hidden rounded-full bg-ink/[0.07]">
              <div className="absolute inset-y-0 left-0 rounded-full bg-brass-300" style={{ width: `${pct(r.covered + promised, r.needed)}%` }} />
              <div className="absolute inset-y-0 left-0 rounded-full bg-clay" style={{ width: `${pct(r.covered, r.needed)}%` }} />
            </div>
            <div className="mt-2 flex gap-4 text-[11.5px] font-semibold text-ink-500">
              <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-clay" /> получено</span>
              <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-brass-300" /> обещано</span>
            </div>
            <div className="mt-7">
              <Steps steps={["На проверке", "Открыт", "Помощь в пути", "Закрыт, есть отчёт"]} current={st.step} />
            </div>
          </div>

          <section className="mt-10 grid gap-6 md:grid-cols-[1fr_200px]">
            <div>
              <p className="eyebrow text-clay">Подробно</p>
              <p className="mt-3 text-[17px] leading-relaxed text-ink-700">{r.details}</p>
              <p className="mt-5 flex items-start gap-2 rounded-2xl bg-linen/60 p-4 text-[14px] text-ink-700"><MapPin className="mt-0.5 size-4 shrink-0 text-clay" /> <span><b>Куда передать:</b> {r.dropoff}</span></p>
            </div>
            {r.pet && (
              <Link href={`/pets/${r.pet.slug}`} className="group block text-center">
                <PetArt pet={r.pet} />
                <p className="mt-2 text-[13px] font-semibold text-ink-500 group-hover:text-clay">Для {r.pet.name} →</p>
              </Link>
            )}
          </section>

          {/* лента статусов */}
          <section className="mt-12">
            <p className="eyebrow text-clay">Статус в реальном времени</p>
            <ol className="relative mt-5 space-y-5 border-l border-dashed border-ink/20 pl-6">
              {r.updates.map((u) => (
                <li key={u.id} className="relative">
                  <span className={`absolute top-0.5 -left-[33px] grid size-[18px] place-items-center rounded-full ${u.kind === "done" ? "bg-pine" : u.kind === "received" ? "bg-clay" : "bg-ivory ring-1 ring-ink/20"}`}>
                    {u.kind === "done" ? <PackageCheck className="size-3 text-ivory" /> : <CircleDot className={`size-2.5 ${u.kind === "received" ? "text-ivory" : "text-ink-400"}`} />}
                  </span>
                  <p className="text-[14.5px] text-ink">{u.text}</p>
                  <p className="mt-0.5 text-[12px] text-ink-400">{dateTime(u.createdAt)}</p>
                </li>
              ))}
            </ol>
          </section>

          {r.pledges.length > 0 && (
            <section className="mt-10">
              <p className="eyebrow text-clay">Откликнулись · {r.pledges.length} {plural(r.pledges.length, "человек", "человека", "человек")}</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {r.pledges.map((p) => (
                  <li key={p.id} className="chip bg-paper py-2 text-ink-700 ring-1 ring-ink/5">
                    {p.name.split(" ")[0]} · {p.amount} {r.unit} · {PLEDGE_WAY[p.way].toLowerCase()} {p.status === "received" && "✓"}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6 sm:p-7">
            {r.status === "done" || left === 0 ? (
              <div>
                <p className="font-display text-[32px] font-semibold text-pine">Запрос закрыт</p>
                <p className="mt-2 text-ink-500">Спасибо всем, кто помог! Посмотрите другие запросы этого приюта.</p>
                <Link href={`/shelters/${r.shelter.slug}`} className="btn-dark mt-5 w-full">Другие нужды приюта</Link>
              </div>
            ) : (
              <>
                <p className="font-display text-[32px] leading-tight font-semibold text-pine">Закрыть часть запроса</p>
                <p className="mt-1.5 mb-6 text-[13.5px] text-ink-500">Даже {Math.max(1, Math.round(left / 10))} {r.unit} — это реальная помощь. Приют получит уведомление, вы — номер для отслеживания.</p>
                <PledgeForm requestId={r.id} unit={r.unit} left={left} />
              </>
            )}
          </div>
          {r.status !== "done" && left > 0 && suppliers.length > 0 && (
            <div className="card mt-4 p-6 sm:p-7">
              <p className="flex items-center gap-2 font-display text-[26px] leading-tight font-semibold text-pine"><Store className="size-5 text-clay" /> Оплатить напрямую поставщику</p>
              <p className="mt-1.5 mb-5 text-[13.5px] text-ink-500">Нет времени ехать? Оплатите счёт магазина или ветаптеки — они привезут в приют сами. Деньги не проходят ни через приют, ни через Pet Care, а приют подтвердит получение чеком ОФД.</p>
              <SupplierPayForm requestId={r.id} unit={r.unit} left={left} suppliers={suppliers} />
              <VerifyLinks kind="bin" className="mt-4" />
            </div>
          )}
          <div className="mt-4 px-2"><ComplaintForm target={`request:${r.id}`} /></div>
        </aside>
      </div>
    </div>
  );
}
