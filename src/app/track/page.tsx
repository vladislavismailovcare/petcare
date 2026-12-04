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
import { markSupplierPaid, resolveLost } from "@/app/actions";
import { SUPPLY_STATUS, supplierBySlug } from "@/lib/suppliers";
import { VerifyLinks } from "@/components/VerifyLinks";
import { Receipt } from "@/components/Receipt";
import { ProductArt } from "@/components/ProductArt";
import { WISH_STATUS, partnerBySlug, productBySlug } from "@/lib/shop";
import { showBySlug } from "@/lib/shows";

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
    const step = d.status === "pending" ? 0 : f.status === "reported" ? 3 : f.status === "done" ? 2 : 1;
    const story = await db.story.findFirst({ where: { fundSlug: f.slug, status: "published" }, select: { slug: true, title: true } });
    return (
      <div>
        <p className="eyebrow text-clay">Ваше пожертвование · {money(d.amount)}</p>
        <Link href={`/donate/${f.slug}`} className="font-display mt-2 block text-[36px] leading-tight font-semibold text-pine hover:text-clay">{f.title}</Link>
        <p className="mt-2 text-[14px] text-ink-500">{f.shelter.name} · {dateTime(d.createdAt)}</p>
        <div className="mt-6"><Steps steps={["Перевод получен приютом", "Идёт сбор", "Цель достигнута", "Отчёт с чеками опубликован"]} current={step} failed={d.status === "rejected" ? "Приют не нашёл этот перевод в выписке. Напишите модератору через «Сомневаюсь» на странице сбора." : undefined} /></div>
        {d.status === "pending" && <p className="mt-5 rounded-2xl bg-brass-50 p-4 text-[14px] text-brass-700 ring-1 ring-brass-100">Приют ещё не сверил ваш перевод с выпиской. Обычно это занимает до суток.</p>}
        {f.reports.filter((r) => r.checked).length > 0 && (
          <div className="mt-6">
            <p className="text-[14px] text-ink-700">Подтверждено чеками: <b>{money(f.reports.filter((r) => r.checked).reduce((a, r) => a + r.amount, 0))}</b> из {money(f.raised)} · <Link href={`/donate/${f.slug}`} className="font-bold text-pine underline underline-offset-4">весь отчёт</Link></p>
            <div className="no-scrollbar -mx-2 mt-4 flex snap-x gap-4 overflow-x-auto px-2 pb-3">
              {f.reports.filter((r) => r.checked).map((r) => <div key={r.id} className="w-[270px] shrink-0 snap-start"><Receipt r={r} />{r.note && <p className="mt-3 text-[13px] leading-relaxed text-ink-700">{r.note}</p>}</div>)}
            </div>
          </div>
        )}
        {story && <Link href={`/stories/${story.slug}`} className="mt-5 flex items-center justify-between gap-3 rounded-3xl bg-pine p-5 text-ivory"><span><span className="block text-[12px] font-bold tracking-wider text-brass-300 uppercase">Чем закончилось</span><span className="font-display text-[24px] leading-tight font-semibold">{story.title}</span></span><span aria-hidden>→</span></Link>}
      </div>
    );
  }
  if (c.startsWith("PS-")) {
    const p = await db.supplierPay.findUnique({ where: { code: c }, include: { request: { include: { shelter: true } } } });
    if (!p) return null;
    const st = SUPPLY_STATUS[p.status] ?? SUPPLY_STATUS.ordered;
    const sup = supplierBySlug(p.supplier);
    return (
      <div>
        <p className="eyebrow text-clay">Оплата напрямую поставщику · {money(p.amount)}</p>
        <Link href={`/help/${p.requestId}`} className="font-display mt-2 block text-[36px] leading-tight font-semibold text-pine hover:text-clay">{p.request.title}</Link>
        <p className="mt-2 text-[14px] text-ink-500">{p.request.shelter.name} · {p.qty} {p.request.unit} · {sup?.name ?? p.supplier}{sup && ` · БИН ${sup.bin}`}{sup?.demo && " · Пример"}</p>
        <div className="mt-6"><Steps steps={["Заказ у поставщика", "Оплачено", "Едет в приют", "Приют получил, чек ОФД"]} current={st.step} failed={st.step < 0 ? `${st.label}. ${st.hint}` : undefined} /></div>
        <p className="mt-5 rounded-2xl bg-ivory p-4 text-[14px] text-ink-700"><b>Сейчас:</b> {st.hint}{p.status === "ordered" && sup && <> {sup.pay}.</>}</p>
        {p.status === "ordered" && (
          <form action={markSupplierPaid} className="mt-4"><input type="hidden" name="code" value={p.code} /><button className="btn-dark">Я оплатил поставщику</button></form>
        )}
        {p.status === "delivered" && p.ofd && (
          <p className="mt-4 rounded-2xl bg-pine p-4 text-[14px] text-ivory"><b className="text-brass-300">Чек ОФД:</b> <span className="font-mono">{p.ofd}</span>{p.receiptSum ? ` · ${money(p.receiptSum)}` : ""}{p.deliveredAt && ` · ${dateTime(p.deliveredAt)}`}{p.receipt && <> · <a href={p.receipt} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">фото чека</a></>}</p>
        )}
        {(p.status === "delivered" || p.status === "paid") && <VerifyLinks kind="ofd" value={p.status === "delivered" ? p.ofd : null} className="mt-4 max-w-xl" />}
        {sup && p.status !== "delivered" && <VerifyLinks kind="bin" value={sup.bin} className="mt-4 max-w-xl" />}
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
  if (c.startsWith("GF-")) {
    const w = await db.wish.findUnique({ where: { code: c } });
    const pr = w && productBySlug(w.product);
    if (!w || !pr) return null;
    const pa = partnerBySlug(pr.partner);
    const pet = w.petSlug ? await db.pet.findUnique({ where: { slug: w.petSlug }, select: { name: true } }) : null;
    const sh = await db.shelter.findUnique({ where: { slug: w.shelterSlug }, select: { name: true } });
    const st = WISH_STATUS[w.status] ?? WISH_STATUS.open;
    return (
      <div className="grid gap-6 sm:grid-cols-[140px_1fr]">
        <div className="rounded-3xl bg-paper p-3 ring-1 ring-ink/5"><ProductArt art={pr.art} colors={pr.colors} /></div>
        <div>
          <p className="eyebrow text-clay">Подарок приюту через партнёра</p>
          <p className="font-display mt-2 text-[34px] leading-tight font-semibold text-pine">{pr.title}{w.size && `, ${w.size}`}</p>
          <p className="mt-2 text-[14px] text-ink-500">{pet ? `Для ${pet.name} · ` : ""}{sh?.name} · партнёр «{pa?.name}» · {money(pr.price * w.qty)}</p>
          <div className="mt-6"><Steps steps={["Просьба приюта", "Вы дарите", "Оплачено, чек ОФД", "Доставлено, есть фото"]} current={st.step} /></div>
          <p className="mt-5 rounded-2xl bg-ivory p-4 text-[14px] text-ink-700"><b>Сейчас:</b> {st.hint}{w.status === "reserved" && pa && <> Оплатите партнёру по номеру {w.code}, промокод {pa.promo}.</>}</p>
          {w.status === "delivered" && w.thanks && <p className="mt-3 rounded-2xl bg-pine p-4 text-[14px] text-ivory"><b className="text-brass-300">Приют:</b> {w.thanks}</p>}
        </div>
      </div>
    );
  }
  if (/^(VT|EV|JB|SH)-/.test(c)) {
    const b = await db.booking.findUnique({ where: { code: c } });
    if (!b) return null;
    const st = BOOKING_STATUS[b.status] ?? BOOKING_STATUS.new;
    if (b.kind === "show") {
      const sh = showBySlug(b.target);
      return (
        <div>
          <p className="eyebrow text-clay">Заявка на выставку · {b.service}</p>
          <Link href={`/shows/${b.target}`} className="font-display mt-2 block text-[36px] leading-tight font-semibold text-pine hover:text-clay">{sh?.title ?? "Выставка"}</Link>
          <p className="mt-2 text-[14px] text-ink-500">{b.petName} · {sh ? `${dateTime(sh.start)} · ${sh.venue}` : ""}</p>
          <div className="mt-6"><Steps steps={["Заявка отправлена", "Организатор подтвердил место", "Выставка прошла"]} current={st.step} failed={st.step < 0 ? "Заявка отменена" : undefined} /></div>
          <p className="mt-5 rounded-2xl bg-ivory p-4 text-[14px] text-ink-700"><b>Не забудьте:</b> ветпаспорт, воду, лежанку из дома и этот номер. {b.reply && <><br /><b>Организатор:</b> {b.reply}</>}</p>
        </div>
      );
    }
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
        text="Каждое действие на Pet Care получает номер: анкета (AD), помощь вещами (PL), пожертвование (DN), волонтёрство (VL), запись к ветеринару (VT), событие (EV), отклик на вакансию (JB), оплата поставщику (PS). По нему видно статус без регистрации."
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
