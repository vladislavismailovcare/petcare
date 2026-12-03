import type { Metadata } from "next";
import Link from "next/link";
import { LogOut, Printer } from "lucide-react";
import { db } from "@/lib/db";
import { DEMO_DENIED, isDemoCode, isDemoUser, requireShelter } from "@/lib/auth";
import { decrypt } from "@/lib/crypto";
import { logout } from "@/app/actions";
import { addReport, closeRequest, confirmDonation, createRequest, receivePledge, setApplicationStatus, setPetStatus, setRequisites } from "./actions";
import { FundForm, PetForm, PhotosForm } from "@/components/ShelterForms";
import { APPLICATION_STATUS, CHANNEL, EXPERIENCE, HELP_CATEGORY, HOUSING, PET_STATUS, PLEDGE_WAY, REQUEST_STATUS, URGENCY } from "@/lib/catalog";
import { dateTime, money, petNo } from "@/lib/format";
import { PetArt } from "@/components/cards";
import { Chip, DemoBadge, Progress, TrustDots } from "@/components/ui";

export const metadata: Metadata = { title: "Кабинет приюта" };
export const dynamic = "force-dynamic";

export default async function Cabinet({ searchParams }: { searchParams: Promise<{ as?: string }> }) {
  const { as: asParam } = await searchParams;
  const u = await requireShelter(asParam);
  // модератор или владелец работает в кабинете приюта от его имени: во все формы уходит скрытое поле as
  const as = u.role === "shelter" ? undefined : u.shelterId;
  const demo = isDemoUser(u);
  // демо-вход общий: контакты настоящих людей, оставивших анкету на демо-питомца, ему не показываем
  const contact = (code: string, enc: string) => (demo && !isDemoCode(code) ? "скрыт в демо-доступе" : decrypt(enc));
  const As = () => (as ? <input type="hidden" name="as" value={as} /> : null);
  const sh = await db.shelter.findUniqueOrThrow({
    where: { id: u.shelterId },
    include: {
      pets: { orderBy: { number: "asc" }, include: { applications: { orderBy: { createdAt: "desc" } } } },
      requests: { orderBy: { createdAt: "desc" }, include: { pledges: { orderBy: { createdAt: "desc" } } } },
      fundraisers: { include: { reports: true, donations: { where: { status: "pending" }, orderBy: { createdAt: "asc" } } }, orderBy: { createdAt: "desc" } },
    },
  });
  const pendingDonations = sh.fundraisers.flatMap((f) => f.donations.map((d) => ({ ...d, f })));
  const apps = sh.pets.flatMap((p) => p.applications.map((a) => ({ ...a, pet: p })));
  const openPledges = sh.requests.flatMap((r) => r.pledges.filter((p) => p.status === "promised").map((p) => ({ ...p, r })));

  return (
    <div className="container-x pt-10">
      {as && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-brass-50 px-5 py-4 text-[13.5px] text-brass-700 ring-1 ring-brass-100">
          <span><b>Вы в кабинете приюта как {u.role === "owner" ? "владелец" : "модератор"}.</b> Всё, что вы добавите, появится от имени приюта и попадёт в журнал действий.</span>
          <Link href="/admin?tab=shelters" className="font-semibold text-clay">← К модерации</Link>
        </div>
      )}
      {demo && <p className="mb-6 rounded-3xl bg-ivory px-5 py-4 text-[13.5px] text-ink-500 ring-1 ring-ink/10"><b className="text-ink">Демо-доступ.</b> {DEMO_DENIED} Можно смотреть разделы и менять статусы демо-анкет.</p>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-clay">Кабинет приюта</p>
          <h1 className="font-display mt-2 text-[52px] leading-none font-semibold text-pine">{sh.name}</h1>
          <div className="mt-3 flex items-center gap-3 text-[13px] text-ink-500"><TrustDots flags={sh} /> {sh.demo && <DemoBadge />} <Link href={`/shelters/${sh.slug}`} className="font-semibold text-clay">Публичная страница →</Link></div>
        </div>
        {!as && <form action={logout}><button className="btn-ghost !py-2.5"><LogOut className="size-4" /> Выйти</button></form>}
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          [apps.filter((a) => a.status === "new").length, "новых анкет"],
          [openPledges.length + pendingDonations.length, "переводов и обещаний ждут подтверждения"],
          [sh.requests.filter((r) => ["open", "progress"].includes(r.status)).length, "открытых запросов"],
          [sh.pets.filter((p) => p.status !== "adopted").length, "животных на сайте"],
        ].map(([v, l]) => (
          <div key={String(l)} className="card p-5"><p className="font-display text-[40px] leading-none font-semibold text-pine">{v}</p><p className="mt-1 text-[12.5px] text-ink-500">{l}</p></div>
        ))}
      </div>

      {/* Деньги: реквизиты и переводы на подтверждение */}
      <Section title="Пожертвования">
        <div className="grid gap-5 lg:grid-cols-[1fr_400px]">
          <div className="grid content-start gap-3">
            {pendingDonations.length === 0 && <p className="text-ink-500">Новых переводов на подтверждение нет. Когда человек нажмёт «Я перевёл», перевод появится здесь: сверьте его с выпиской Kaspi или банка.</p>}
            {pendingDonations.map((d) => (
              <div key={d.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <p className="font-bold">{money(d.amount)} · {d.name || "Аноним"}</p>
                  <p className="text-[13px] text-ink-500">{d.f.title} · {dateTime(d.createdAt)} · № {d.code}</p>
                  {d.message && <p className="mt-1 text-[13px] text-ink-500 italic">«{d.message}»</p>}
                </div>
                <div className="flex gap-2">
                  <form action={confirmDonation}><As /><input type="hidden" name="id" value={d.id} /><button className="btn-dark !px-4 !py-2.5 !text-[13px]">Пришло</button></form>
                  <form action={confirmDonation}><As /><input type="hidden" name="id" value={d.id} /><input type="hidden" name="decision" value="reject" /><button className="btn-ghost !px-4 !py-2.5 !text-[13px]">Не нашли</button></form>
                </div>
              </div>
            ))}
          </div>
          <form action={setRequisites} className="card grid h-fit gap-3 p-6">
            <As />
            <p className="font-display text-[26px] font-semibold text-pine">Реквизиты</p>
            <p className="-mt-2 text-[12.5px] text-ink-500">Их видят люди на странице сбора и переводят напрямую вам. Pet Care деньги не принимает и комиссию не берёт.</p>
            {sh.accountNotePending && <p className="rounded-2xl bg-brass-50 p-3 text-[12.5px] text-brass-700 ring-1 ring-brass-100">Новые реквизиты «{sh.accountNotePending}» ждут подтверждения модератором. До этого на сайте остаются прежние.</p>}
            <textarea name="accountNote" rows={3} defaultValue={sh.accountNote ?? ""} maxLength={300} className="field resize-none" placeholder={"Kaspi Gold: +7 7__ ___ __ __ (Имя Ф.)\nили IBAN KZ… в банке …, получатель …"} />
            <button className="btn-dark">Сохранить реквизиты</button>
          </form>
        </div>
      </Section>

      {/* Анкеты */}
      <Section title="Анкеты будущих владельцев">
        <div className="grid gap-3">
          {apps.length === 0 && <p className="text-ink-500">Пока анкет нет.</p>}
          {apps.map((a) => (
            <div key={a.id} className="card grid gap-4 p-5 md:grid-cols-[64px_1fr_320px]">
              <div className="hidden md:block"><PetArt pet={a.pet} bandana={null} /></div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <b>{a.name}</b><span className="text-[13px] text-ink-500">на {a.pet.name} · {dateTime(a.createdAt)}</span>
                  <Chip tone={a.status === "new" ? "clay" : a.status === "declined" ? "ink" : "pine"}>{APPLICATION_STATUS[a.status].label}</Chip>
                  {a.readiness && <Chip tone="brass">Симулятор: {a.readiness}/100</Chip>}
                </div>
                <p className="mt-2 text-[13.5px] text-ink-700">{HOUSING[a.housing]} · {EXPERIENCE[a.experience]} · {a.family}</p>
                {a.message && <p className="mt-1 text-[13.5px] text-ink-500 italic">«{a.message}»</p>}
                <p className="mt-2 text-[13px]"><span className="text-ink-400">{CHANNEL[a.channel]}:</span> <b>{contact(a.code, a.contactEnc)}</b> <span className="text-ink-400">· № {a.code}</span></p>
              </div>
              <form action={setApplicationStatus} className="grid gap-2"><As />
                <input type="hidden" name="id" value={a.id} />
                <select name="status" defaultValue={a.status} className="field !py-2.5">
                  {Object.entries(APPLICATION_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
                <input name="note" defaultValue={a.note ?? ""} className="field !py-2.5" placeholder="Сообщение заявителю (видно по номеру)" />
                <button className="btn-dark !py-2.5 !text-[13px]">Сохранить</button>
              </form>
            </div>
          ))}
        </div>
      </Section>

      {/* Обещания помощи */}
      <Section title="Кто везёт помощь">
        <div className="grid gap-3 md:grid-cols-2">
          {openPledges.length === 0 && <p className="text-ink-500">Все обещания приняты.</p>}
          {openPledges.map((p) => (
            <div key={p.id} className="card flex items-center justify-between gap-4 p-5">
              <div>
                <p className="font-bold">{p.name} · {p.amount} {p.r.unit}</p>
                <p className="text-[13px] text-ink-500">{p.r.title} · {PLEDGE_WAY[p.way]}</p>
                <p className="text-[13px]">{contact(p.code, p.contactEnc)}</p>
              </div>
              <form action={receivePledge}><As /><input type="hidden" name="id" value={p.id} /><button className="btn-dark !px-4 !py-2.5 !text-[13px]">Получили</button></form>
            </div>
          ))}
        </div>
      </Section>

      {/* Запросы */}
      <Section title="Запросы на помощь">
        <div className="grid gap-5 lg:grid-cols-[1fr_400px]">
          <div className="grid content-start gap-3">
            {sh.requests.map((r) => (
              <div key={r.id} className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12.5px] font-semibold text-ink-500">{HELP_CATEGORY[r.category].label} · {URGENCY[r.urgency].label}</span>
                  <Chip tone={r.status === "moderation" ? "brass" : r.status === "done" ? "pine" : r.status === "rejected" ? "ink" : "clay"}>{REQUEST_STATUS[r.status].label}</Chip>
                </div>
                <Link href={`/help/${r.id}`} className="mt-1 block font-bold hover:text-clay">{r.title}</Link>
                <div className="mt-3 flex items-center gap-3"><Progress value={r.covered} goal={r.needed} /><span className="shrink-0 text-[12.5px] font-semibold">{r.covered}/{r.needed} {r.unit}</span></div>
                {["open", "progress"].includes(r.status) && (
                  <form action={closeRequest} className="mt-3 flex gap-2"><As />
                    <input type="hidden" name="id" value={r.id} />
                    <input name="report" className="field !py-2 text-[13px]" placeholder="Короткий отчёт: что получили, как используете" />
                    <button className="btn-ghost shrink-0 !px-4 !py-2 !text-[13px]">Закрыть</button>
                  </form>
                )}
              </div>
            ))}
          </div>
          <form action={createRequest} className="card grid h-fit gap-3 p-6"><As />
            <p className="font-display text-[26px] font-semibold text-pine">Новый запрос</p>
            <p className="-mt-2 text-[12.5px] text-ink-500">Публикуется после проверки модератором (обычно в течение 4 часов).</p>
            <input name="title" className="field" placeholder="Что нужно (например, корм для щенков)" required />
            <div className="grid grid-cols-2 gap-2">
              <select name="category" className="field">{Object.entries(HELP_CATEGORY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
              <select name="urgency" className="field">{Object.entries(URGENCY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
              <input name="needed" type="number" min={1} className="field" placeholder="Сколько" required />
              <input name="unit" className="field" placeholder="кг, шт, уп" required />
            </div>
            <textarea name="details" rows={3} className="field resize-none" placeholder="Подробности и подтверждение (назначение врача, счёт)" required />
            <input name="dropoff" className="field" placeholder="Куда привезти" required />
            <label className="text-[13px] text-ink-500">Нужно в течение <input name="days" type="number" defaultValue={7} min={1} max={90} className="field mx-1 inline !w-20 !py-1.5" /> дней</label>
            <button className="btn-primary">Отправить на проверку</button>
          </form>
        </div>
      </Section>

      {/* Животные */}
      <Section title="Животные">
        <div className="grid gap-5 lg:grid-cols-[1fr_460px]">
          <div className="grid content-start gap-3 sm:grid-cols-2">
          {sh.pets.map((p) => (
            <div key={p.id} className="card flex items-center gap-4 p-4">
              <div className="w-16 shrink-0"><PetArt pet={p} bandana={null} /></div>
              <div className="min-w-0 flex-1">
                <p className="font-bold">{p.name} <span className="text-[11px] text-ink-400">{petNo(p.number)}</span></p>
                <form action={setPetStatus} className="mt-1.5 flex gap-1.5"><As />
                  <input type="hidden" name="id" value={p.id} />
                  <select name="status" defaultValue={p.status} className="field !py-1.5 !text-[12.5px]">{Object.entries(PET_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
                  <button className="chip bg-pine text-ivory">OK</button>
                </form>
                <div className="mt-1.5 flex flex-wrap items-center gap-3">
                  <Link href={`/print/pet/${p.slug}`} className="inline-flex items-center gap-1 text-[12px] font-semibold text-clay"><Printer className="size-3.5" /> QR-паспорт</Link>
                  <PhotosForm petId={p.id} as={as} />
                </div>
              </div>
            </div>
          ))}
          {sh.pets.length === 0 && <p className="text-ink-500">Животных пока нет — добавьте первое справа.</p>}
          </div>
          <PetForm as={as} />
        </div>
      </Section>

      {/* Отчёты */}
      <Section title="Сборы и отчёты">
        <div className="grid gap-5 lg:grid-cols-[1fr_400px]">
        <div className="grid content-start gap-4">
          {sh.fundraisers.length === 0 && <p className="text-ink-500">Сборов пока нет.</p>}
          {sh.fundraisers.map((f) => (
            <div key={f.id} className="card p-5">
              <p className="flex flex-wrap items-center gap-2 font-bold">{f.title} {f.status === "moderation" ? <Chip tone="brass">На проверке</Chip> : f.status === "active" ? <Chip tone="clay">Идёт сбор</Chip> : <Chip tone="pine">Завершён</Chip>}</p>
              <p className="text-[13px] text-ink-500">Собрано {money(f.raised)} · отчитано {money(f.reports.reduce((a, r) => a + r.amount, 0))}</p>
              <ul className="mt-3 space-y-1 text-[13px]">{f.reports.map((r) => <li key={r.id}>• {r.label}: {money(r.amount)} {r.checked ? <span className="text-brass-700">✓ сверено</span> : <span className="text-ink-400">ждёт сверки</span>}</li>)}</ul>
              <form action={addReport} className="mt-3 grid gap-2 sm:grid-cols-[1fr_110px_1fr_auto]"><As />
                <input type="hidden" name="id" value={f.id} />
                <input name="label" className="field !py-2 text-[13px]" placeholder="На что" required />
                <input name="amount" type="number" className="field !py-2 text-[13px]" placeholder="₸" required />
                <input name="receipt" className="field !py-2 text-[13px]" placeholder="№ чека / счёта" required />
                <button className="btn-dark !px-4 !py-2 !text-[13px]">+</button>
              </form>
            </div>
          ))}
        </div>
        <FundForm as={as} hasRequisites={!!sh.accountNote} pets={sh.pets.filter((p) => p.status !== "adopted").map((p) => ({ id: p.id, name: p.name }))} />
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-14">
      <h2 className="font-display mb-5 text-[34px] font-semibold text-pine">{title}</h2>
      {children}
    </section>
  );
}
