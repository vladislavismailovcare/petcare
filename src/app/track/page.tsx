import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { PageHero } from "@/components/FilterBar";
import { Steps } from "@/components/ui";
import { PetArt } from "@/components/cards";
import { SavedCodes } from "@/components/SavedCodes";
import { APPLICATION_STATUS, REQUEST_STATUS } from "@/lib/catalog";
import { dateTime, money } from "@/lib/format";
import { BOOKING_STATUS, SERVICES } from "@/lib/vets";
import { CONDITION, LOST_KIND, LOST_SPECIES, OSVV_STEPS, STREET_SPECIES, STREET_STATUS } from "@/lib/street";
import { decrypt } from "@/lib/crypto";
import { resolveLost } from "@/app/actions";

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
  if (/^(VT|EV|JB)-/.test(c)) {
    const b = await db.booking.findUnique({ where: { code: c } });
    if (!b) return null;
    const st = BOOKING_STATUS[b.status] ?? BOOKING_STATUS.new;
    if (b.kind === "vet") {
      const cl = await db.clinic.findUnique({ where: { slug: b.target } });
      return (
        <div>
          <p className="eyebrow text-clay">Запись к ветеринару</p>
          <Link href={`/vets/${b.target}`} className="font-display mt-2 block text-[36px] leading-tight font-semibold text-pine hover:text-clay">{cl?.name ?? "Клиника"}</Link>
          <p className="mt-2 text-[14px] text-ink-500">{b.petName} · {SERVICES[b.service ?? ""]?.label ?? "Приём"} · {b.date ? dateTime(b.date) : ""}{cl && <> · {cl.address}, {cl.phone}</>}</p>
          <div className="mt-6"><Steps steps={["Заявка отправлена", "Клиника подтвердила", "Приём состоялся"]} current={st.step} failed={st.step < 0 ? st.hint : undefined} /></div>
          <p className="mt-5 rounded-2xl bg-ivory p-4 text-[14px] text-ink-700"><b>Сейчас:</b> {st.hint}{b.reply && <><br /><b>Клиника:</b> {b.reply}</>}</p>
          {b.status === "done" && <Link href={`/vets/${b.target}#reviews`} className="btn-ghost mt-4">Оставить отзыв</Link>}
        </div>
      );
    }
    const { eventBySlug, jobBySlug } = await import("@/lib/events");
    if (b.kind === "event") {
      const e = eventBySlug(b.target);
      return (
        <div>
          <p className="eyebrow text-clay">Регистрация на событие · {b.people} чел.</p>
          <Link href={`/events/${b.target}`} className="font-display mt-2 block text-[36px] leading-tight font-semibold text-pine hover:text-clay">{e?.title ?? "Событие"}</Link>
          <p className="mt-2 text-[14px] text-ink-500">{e ? `${dateTime(e.start)} · ${e.place}` : ""}</p>
          <div className="mt-6"><Steps steps={["Вы зарегистрированы", "Организатор подтвердил", "Событие прошло"]} current={st.step} failed={st.step < 0 ? "Регистрация отменена" : undefined} /></div>
        </div>
      );
    }
    const j = jobBySlug(b.target);
    return (
      <div>
        <p className="eyebrow text-clay">Отклик на вакансию</p>
        <Link href={`/jobs/${b.target}`} className="font-display mt-2 block text-[36px] leading-tight font-semibold text-pine hover:text-clay">{j?.title ?? "Вакансия"}</Link>
        <p className="mt-2 text-[14px] text-ink-500">{j?.org} · отправлен {dateTime(b.createdAt)}</p>
        <div className="mt-6"><Steps steps={["Отклик отправлен", "Приглашение на встречу", "Решение"]} current={st.step} failed={st.step < 0 ? "Работодатель выбрал другого кандидата" : undefined} /></div>
        {b.reply && <p className="mt-5 rounded-2xl bg-ivory p-4 text-[14px] text-ink-700"><b>Ответ:</b> {b.reply}</p>}
      </div>
    );
  }
  if (c.startsWith("ST-")) {
    const r = await db.streetReport.findUnique({ where: { code: c } });
    if (!r) return null;
    const st = STREET_STATUS[r.status] ?? STREET_STATUS.new;
    return (
      <div>
        <p className="eyebrow text-clay">Отметка на улице · ОСВВ</p>
        <Link href={`/street?city=${r.city}`} className="font-display mt-2 block text-[36px] leading-tight font-semibold text-pine hover:text-clay">{STREET_SPECIES[r.species]}{r.count > 1 ? ` × ${r.count}` : ""} · {r.landmark}</Link>
        <p className="mt-2 text-[14px] text-ink-500">{CONDITION[r.condition]?.label} · отмечено {dateTime(r.createdAt)}</p>
        {r.photo && (
          <div className="mt-4 flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={r.photo} alt="Ваше фото с места" className="h-28 w-40 rounded-2xl object-cover ring-1 ring-ink/10" />
            <p className="text-[13px] text-ink-500">{r.status === "new" ? "Фото ждёт проверки модератором." : "Модератор подтвердил фото, его видят волонтёры на карте помощи."}</p>
          </div>
        )}
        <div className="mt-6"><Steps steps={OSVV_STEPS} current={st.step} failed={st.step < 0 ? `${st.label}. ${r.reply ?? st.hint}` : undefined} /></div>
        <p className="mt-5 rounded-2xl bg-ivory p-4 text-[14px] text-ink-700"><b>Сейчас:</b> {st.hint}{r.tag && <><br /><b>Бирка:</b> {r.tag}</>}{r.reply && st.step >= 0 && <><br /><b>Комментарий:</b> {r.reply}</>}</p>
      </div>
    );
  }
  if (c.startsWith("LF-")) {
    const x = await db.lostPost.findUnique({ where: { code: c }, include: { responses: { orderBy: { createdAt: "desc" } } } });
    if (!x) return null;
    return (
      <div>
        <p className="eyebrow text-clay">Ваше объявление · {LOST_KIND[x.kind].label}</p>
        <Link href={`/lost/${x.id}`} className="font-display mt-2 block text-[36px] leading-tight font-semibold text-pine hover:text-clay">{x.petName ?? LOST_SPECIES[x.species]}</Link>
        <p className="mt-2 text-[14px] text-ink-500">{x.landmark} · {x.status === "resolved" ? "закрыто: питомец дома" : x.status === "hidden" ? "скрыто модератором" : "активно"}</p>
        <p className="mt-6 text-[14px] font-bold text-ink">Ответы ({x.responses.length})</p>
        <ul className="mt-2 grid gap-2">
          {x.responses.map((r) => (
            <li key={r.id} className="rounded-2xl bg-ivory p-4 text-[14px] text-ink-700 ring-1 ring-ink/5">
              <p>{r.text}</p>
              <p className="mt-2 text-[13px]"><b>{r.name}</b> · <a className="font-bold text-clay" href={`tel:${decrypt(r.contactEnc).replace(/\s/g, "")}`}>{decrypt(r.contactEnc)}</a> <span className="text-ink-400">· {dateTime(r.createdAt)}</span></p>
            </li>
          ))}
          {!x.responses.length && <li className="text-[14px] text-ink-500">Пока никто не ответил. Объявление видят все, кто ищет или нашёл животное рядом.</li>}
        </ul>
        {x.status === "active" && (
          <form action={resolveLost} className="mt-5"><input type="hidden" name="code" value={x.code} /><button className="btn-primary" type="submit">Питомец нашёлся, закрыть объявление</button></form>
        )}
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
        text="Каждое действие на Pet Care получает номер: анкета (AD), помощь вещами (PL), пожертвование (DN), волонтёрство (VL), запись к ветеринару (VT), событие (EV), отклик на вакансию (JB). По нему видно статус без регистрации."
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
        {!code && <p className="mt-6 text-center text-[13px] text-ink-400">Попробуйте демо-номера: <Link href="/track?code=AD-DEMO-01" className="font-mono font-bold text-clay">AD-DEMO-01</Link>, <Link href="/track?code=VT-DEMO-01" className="font-mono font-bold text-clay">VT-DEMO-01</Link> или <Link href="/track?code=LF-DEMO-01" className="font-mono font-bold text-clay">LF-DEMO-01</Link></p>}
      </section>
    </>
  );
}
