import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { PageHero } from "@/components/FilterBar";
import { Steps } from "@/components/ui";
import { PetArt } from "@/components/cards";
import { SavedCodes } from "@/components/SavedCodes";
import { APPLICATION_STATUS, REQUEST_STATUS } from "@/lib/catalog";
import { dateTime, money } from "@/lib/format";

export const metadata: Metadata = { title: "Статус по номеру" };
export const dynamic = "force-dynamic";

async function lookup(code: string) {
  const c = code.trim().toUpperCase();
  if (c.startsWith("AD-")) {
    const a = await db.application.findUnique({ where: { code: c }, include: { pet: { include: { shelter: true } } } });
    if (!a) return null;
    const st = APPLICATION_STATUS[a.status];
    return (
      <div className="grid gap-6 sm:grid-cols-[160px_1fr]">
        <PetArt pet={a.pet} />
        <div>
          <p className="eyebrow text-clay">Анкета на усыновление</p>
          <p className="font-display mt-2 text-[40px] leading-none font-semibold text-pine">{a.pet.name}</p>
          <p className="mt-2 text-[14px] text-ink-500">{a.pet.shelter.name} · отправлена {dateTime(a.createdAt)}</p>
          <div className="mt-6"><Steps steps={["Анкета получена", "Звонок куратора", "Встреча в приюте", "Договор и переезд"]} current={st.step} failed={st.step < 0 ? `${st.label}. ${st.hint}` : undefined} /></div>
          <p className="mt-5 rounded-2xl bg-ivory p-4 text-[14px] text-ink-700"><b>Сейчас:</b> {st.hint}{a.note && <><br /><b>Куратор:</b> {a.note}</>}</p>
        </div>
      </div>
    );
  }
  if (c.startsWith("PL-")) {
    const p = await db.pledge.findUnique({ where: { code: c }, include: { request: { include: { shelter: true, updates: { orderBy: { createdAt: "desc" }, take: 3 } } } } });
    if (!p) return null;
    const step = p.status === "received" ? (p.request.status === "done" ? 3 : 2) : 1;
    return (
      <div>
        <p className="eyebrow text-clay">Ваша помощь по запросу</p>
        <Link href={`/help/${p.requestId}`} className="font-display mt-2 block text-[36px] leading-tight font-semibold text-pine hover:text-clay">{p.request.title}</Link>
        <p className="mt-2 text-[14px] text-ink-500">{p.request.shelter.name} · вы обещали {p.amount} {p.request.unit} · статус запроса: {REQUEST_STATUS[p.request.status].label.toLowerCase()}</p>
        <div className="mt-6"><Steps steps={["Отклик принят", "Ждём передачу", "Приют получил", "Запрос закрыт с отчётом"]} current={step} failed={p.status === "cancelled" ? "Отклик отменён" : undefined} /></div>
        <ul className="mt-5 space-y-2 text-[13.5px] text-ink-700">{p.request.updates.map((u) => <li key={u.id}>• {u.text} <span className="text-ink-400">· {dateTime(u.createdAt)}</span></li>)}</ul>
      </div>
    );
  }
  if (c.startsWith("DN-")) {
    const d = await db.donation.findUnique({ where: { code: c }, include: { fundraiser: { include: { shelter: true, reports: true } } } });
    if (!d) return null;
    const f = d.fundraiser;
    const step = f.status === "reported" ? 3 : f.status === "done" ? 2 : 1;
    return (
      <div>
        <p className="eyebrow text-clay">Ваше пожертвование · {money(d.amount)}</p>
        <Link href={`/donate/${f.slug}`} className="font-display mt-2 block text-[36px] leading-tight font-semibold text-pine hover:text-clay">{f.title}</Link>
        <p className="mt-2 text-[14px] text-ink-500">{f.shelter.name} · {dateTime(d.createdAt)}</p>
        <div className="mt-6"><Steps steps={["Перевод получен приютом", "Идёт сбор", "Цель достигнута", "Отчёт с чеками опубликован"]} current={step} /></div>
        {f.reports.length > 0 && <p className="mt-5 text-[14px] text-ink-700">Уже подтверждено чеками: <b>{money(f.reports.reduce((a, r) => a + r.amount, 0))}</b> · <Link href={`/donate/${f.slug}`} className="font-bold text-clay">смотреть отчёт</Link></p>}
      </div>
    );
  }
  if (c.startsWith("VL-")) {
    const s = await db.signup.findUnique({ where: { code: c }, include: { opportunity: { include: { shelter: true } } } });
    if (!s) return null;
    const step = { new: 0, confirmed: 1, done: 2, cancelled: -1 }[s.status] ?? 0;
    return (
      <div>
        <p className="eyebrow text-clay">Запись волонтёра</p>
        <p className="font-display mt-2 text-[36px] leading-tight font-semibold text-pine">{s.opportunity.title}</p>
        <p className="mt-2 text-[14px] text-ink-500">{s.opportunity.shelter.name} · {s.opportunity.shelter.phone}</p>
        <div className="mt-6"><Steps steps={["Заявка отправлена", "Координатор подтвердил", "Вы помогли — спасибо!"]} current={step} failed={step < 0 ? "Запись отменена" : undefined} /></div>
      </div>
    );
  }
  return null;
}

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  const result = code ? await lookup(code) : null;
  return (
    <>
      <PageHero
        eyebrow="Отслеживание · ваш след"
        title={<>Что стало с <span className="italic font-medium text-clay">вашей помощью?</span></>}
        text="Каждое действие на Pet Care получает номер: анкета (AD), помощь вещами (PL), пожертвование (DN), волонтёрство (VL). По нему видно статус без регистрации."
      />
      <section className="container-x max-w-3xl">
        <form className="card flex gap-2 p-2" action="/track">
          <input name="code" defaultValue={code} placeholder="Например, PL-7K3Q-9D" className="field !bg-transparent font-mono !ring-0 uppercase" aria-label="Номер" />
          <button className="btn-dark shrink-0">Проверить</button>
        </form>
        <SavedCodes />
        {code && (
          <div className="card mt-8 p-6 sm:p-8">
            {result ?? <p className="text-center text-ink-500">Номер <b className="font-mono">{code}</b> не найден. Проверьте, нет ли опечатки.</p>}
          </div>
        )}
        {!code && <p className="mt-6 text-center text-[13px] text-ink-400">Попробуйте демо-номер: <Link href="/track?code=AD-DEMO-01" className="font-mono font-bold text-clay">AD-DEMO-01</Link></p>}
      </section>
    </>
  );
}
