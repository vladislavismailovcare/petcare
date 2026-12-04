"use client";
import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Star } from "lucide-react";
import { applyClinic, bookEvent, bookVet, reviewClinic } from "@/app/actions";
import { CITIES } from "@/lib/catalog";
import { ChannelPicker, Consent, Error as FormError, Honeypot, Submit, Success, keep, type Action } from "./forms";
import { CLINIC_SPECIES, SERVICES } from "@/lib/vets";
import { FEED_FACTORS } from "@/lib/animals";

type Day = { iso: string; label: string; weekday: string; slots: string[] };

/* ——— Запись к ветеринару: услуга → день → время → контакты ——— */
export function VetBookingForm({
  clinicId, clinicName, services, species, days, shelterOff, preset,
}: { clinicId: string; clinicName: string; services: { key: string; price: number }[]; species: string[]; days: Day[]; shelterOff: number; preset?: string }) {
  const [state, action, pending] = useActionState(bookVet as Action, null);
  const bookable = services.filter((s) => SERVICES[s.key] && s.key !== "hospital");
  const [service, setService] = useState(preset && bookable.some((s) => s.key === preset) ? preset : bookable[0]?.key ?? "");
  const firstDay = Math.max(0, days.findIndex((d) => d.slots.length));
  const [day, setDay] = useState(firstDay);
  const [slot, setSlot] = useState("");
  const [fromShelter, setFromShelter] = useState(false);
  const price = bookable.find((s) => s.key === service)?.price ?? 0;
  const final = fromShelter && shelterOff ? Math.round(price * (1 - shelterOff / 100)) : price;

  if (state?.ok)
    return (
      <Success
        title="Заявка на приём отправлена"
        text={`${state.message ?? ""} Номер записи пригодится на ресепшене и для отзыва после визита.`}
        code={state.code}
      />
    );
  const d = days[day];
  return (
    <form onSubmit={keep(action)} className="grid gap-5">
      <Honeypot />
      <input type="hidden" name="clinicId" value={clinicId} />
      <input type="hidden" name="service" value={service} />
      <input type="hidden" name="date" value={d?.iso ?? ""} />
      <input type="hidden" name="slot" value={slot} />

      <div>
        <label className="label" htmlFor="v-service">Услуга</label>
        <select id="v-service" className="field" value={service} onChange={(e) => setService(e.target.value)}>
          {bookable.map((s) => (
            <option key={s.key} value={s.key}>{SERVICES[s.key].label} · от {s.price.toLocaleString("ru-RU")} ₸</option>
          ))}
        </select>
        {SERVICES[service]?.hint && <p className="mt-1.5 text-[12px] text-ink-400">{SERVICES[service].hint}</p>}
      </div>

      <fieldset>
        <legend className="label">День</legend>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {days.map((x, i) => (
            <button
              type="button" key={x.iso} disabled={!x.slots.length}
              onClick={() => { setDay(i); setSlot(""); }}
              className={clsx("flex min-w-[64px] shrink-0 flex-col items-center rounded-2xl px-2 py-2.5 ring-1 transition disabled:opacity-35", i === day ? "bg-pine text-ivory ring-pine" : "bg-ivory text-ink-700 ring-ink/10")}
              aria-pressed={i === day}
            >
              <span className="text-[11px] font-bold uppercase opacity-70">{x.weekday}</span>
              <span className="text-[13px] font-bold whitespace-nowrap">{x.label}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Время {d && !d.slots.length && <span className="font-normal text-ink-400">· в этот день не работают</span>}</legend>
        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
          {d?.slots.map((t) => (
            <button type="button" key={t} onClick={() => setSlot(t)} aria-pressed={slot === t}
              className={clsx("rounded-xl py-2 text-[13px] font-semibold tabular-nums ring-1 transition", slot === t ? "bg-clay text-white ring-clay" : "bg-ivory text-ink-700 ring-ink/10 hover:ring-ink/30")}>
              {t}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="v-species">Кто у вас</label>
          <select id="v-species" name="species" className="field" defaultValue={species[0]}>
            {species.map((s) => <option key={s} value={s}>{CLINIC_SPECIES[s]?.label ?? s}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="v-pet">Кличка</label>
          <input id="v-pet" name="petName" className="field" placeholder="Например, Бублик" required maxLength={40} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="v-note">Что беспокоит <span className="font-normal text-ink-400">(по желанию)</span></label>
        <textarea id="v-note" name="note" rows={2} className="field" placeholder="Симптомы, с какого дня, что уже давали" maxLength={500} />
      </div>
      {shelterOff > 0 && (
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-brass-50 p-4 text-[13px] text-brass-700 ring-1 ring-brass-100">
          <input type="checkbox" name="fromShelter" className="mt-0.5 size-4 accent-clay" checked={fromShelter} onChange={(e) => setFromShelter(e.target.checked)} />
          <span><b>Животное из приюта или с улицы.</b> Скидка {shelterOff}% по программе Pet Care. Возьмите договор из приюта или номер анкеты.</span>
        </label>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="v-name">Ваше имя</label>
          <input id="v-name" name="name" className="field" required autoComplete="given-name" />
        </div>
        <div>
          <label className="label" htmlFor="v-contact">Телефон</label>
          <input id="v-contact" name="contact" className="field" placeholder="+7 7__ ___ __ __" required inputMode="tel" autoComplete="tel" />
        </div>
      </div>
      <ChannelPicker />
      <Consent text={`Согласен(на) на обработку персональных данных. Телефон увидит только ${clinicName}, он хранится в зашифрованном виде.`} />
      <FormError state={state} />
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-ivory px-4 py-3 ring-1 ring-ink/5">
        <span className="text-[13px] text-ink-500">{slot ? `${d?.label}, ${slot}` : "Выберите время"}</span>
        <span className="text-[15px] font-bold text-pine">от {final.toLocaleString("ru-RU")} ₸{fromShelter && shelterOff > 0 && <s className="ml-1.5 text-[12px] font-normal text-ink-400">{price.toLocaleString("ru-RU")}</s>}</span>
      </div>
      <Submit pending={pending} tone="dark">Записаться</Submit>
      <p className="text-center text-[12px] text-ink-400">Оплата в клинике после приёма. Окончательную цену врач назовёт до процедуры.</p>
    </form>
  );
}

/* ——— Звёзды ——— */
function Stars({ name, label, required }: { name: string; label: string; required?: boolean }) {
  const [v, setV] = useState(0);
  const [hover, setHover] = useState(0);
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <input type="hidden" name={name} value={v || ""} />
      <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button type="button" key={i} onClick={() => setV(i)} onMouseEnter={() => setHover(i)} aria-label={`${i} из 5`} aria-pressed={v === i} className="p-0.5">
            <Star className={clsx("size-7 transition", (hover || v) >= i ? "fill-brass text-brass" : "text-ink-300")} strokeWidth={1.5} />
          </button>
        ))}
        {required && !v && <span className="ml-2 self-center text-[12px] text-ink-400">обязательно</span>}
      </div>
    </fieldset>
  );
}

export function ReviewForm({ clinicId }: { clinicId: string }) {
  const [state, action, pending] = useActionState(reviewClinic as Action, null);
  if (state?.ok) return <Success title="Отзыв отправлен" text={state.message} />;
  return (
    <form onSubmit={keep(action)} className="grid gap-4">
      <Honeypot />
      <input type="hidden" name="clinicId" value={clinicId} />
      <Stars name="rating" label="Общая оценка" required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Stars name="care" label="Отношение к животному" />
        <Stars name="clarity" label="Объяснили лечение и цену" />
      </div>
      <div>
        <label className="label" htmlFor="r-text">Как прошёл визит</label>
        <textarea id="r-text" name="text" rows={3} className="field" required minLength={20} maxLength={1000} placeholder="Что понравилось, что можно улучшить. Без личных данных врачей и других клиентов." />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="r-name">Имя</label>
          <input id="r-name" name="name" className="field" required />
        </div>
        <div>
          <label className="label" htmlFor="r-code">Номер записи <span className="font-normal text-ink-400">(VT-…, по желанию)</span></label>
          <input id="r-code" name="code" className="field font-mono uppercase" placeholder="VT-XXXX-XX" />
        </div>
      </div>
      <FormError state={state} />
      <Submit pending={pending} tone="dark">Отправить отзыв</Submit>
      <p className="text-[12px] text-ink-400">С номером записи отзыв получает отметку «подтверждённый визит». Модератор проверяет отзывы на оскорбления и рекламу, но не удаляет критику.</p>
    </form>
  );
}

/* ——— Регистрация на событие ——— */
export function EventForm({ event, left, canParticipate, price }: { event: string; left: number; canParticipate: boolean; price: number }) {
  const [state, action, pending] = useActionState(bookEvent as Action, null);
  const [role, setRole] = useState("guest");
  if (state?.ok)
    return <Success title="Вы зарегистрированы" text={price ? "Оплата на входе: Kaspi QR или карта. Покажите номер регистрации." : "Вход бесплатный. Покажите номер регистрации на входе."} code={state.code} />;
  if (left <= 0) return <p className="rounded-2xl bg-ivory p-4 text-[14px] text-ink-500">Мест не осталось.</p>;
  const roles: [string, string][] = [["guest", "Зритель"], ...(canParticipate ? [["participant", "Со своим питомцем"] as [string, string]] : []), ["volunteer", "Волонтёр"]];
  return (
    <form onSubmit={keep(action)} className="grid gap-4">
      <Honeypot />
      <input type="hidden" name="event" value={event} />
      <input type="hidden" name="service" value={role} />
      <div className="grid grid-cols-3 gap-2">
        {roles.map(([k, l]) => (
          <button type="button" key={k} onClick={() => setRole(k)} aria-pressed={role === k} className={clsx("rounded-2xl px-2 py-3 text-[12.5px] font-semibold ring-1 transition", role === k ? "bg-pine text-ivory ring-pine" : "bg-ivory text-ink-700 ring-ink/10")}>{l}</button>
        ))}
      </div>
      {role === "participant" && (
        <div>
          <label className="label" htmlFor="e-pet">Кличка и порода питомца</label>
          <input id="e-pet" name="petName" className="field" required maxLength={40} placeholder="Например, Мира, британская короткошёрстная" />
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-[1fr_110px]">
        <div>
          <label className="label" htmlFor="e-name">Имя</label>
          <input id="e-name" name="name" className="field" required />
        </div>
        <div>
          <label className="label" htmlFor="e-people">Человек</label>
          <select id="e-people" name="people" className="field" defaultValue="1">
            {Array.from({ length: Math.min(6, left) }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="e-contact">Телефон или Telegram</label>
        <input id="e-contact" name="contact" className="field" required inputMode="tel" />
      </div>
      <Consent text="Согласен(на) на обработку персональных данных. Контакт увидит только организатор." />
      <FormError state={state} />
      <Submit pending={pending} tone="dark">Зарегистрироваться</Submit>
    </form>
  );
}

/* ——— Калькулятор корма ——— */
export function FeedCalc() {
  const [species, setSpecies] = useState<"dog" | "cat">("dog");
  const [kg, setKg] = useState(12);
  const [factor, setFactor] = useState("neutered");
  const [kcal100, setKcal100] = useState(370);
  const r = useMemo(() => {
    const rer = 70 * Math.pow(Math.max(kg, 0.5), 0.75);
    const mer = rer * FEED_FACTORS[factor][species];
    return { rer: Math.round(rer), mer: Math.round(mer), grams: Math.round((mer / kcal100) * 100) };
  }, [kg, factor, species, kcal100]);
  return (
    <div className="card grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_300px]">
      <div className="grid gap-5">
        <div className="grid grid-cols-2 gap-2">
          {(["dog", "cat"] as const).map((s) => (
            <button type="button" key={s} onClick={() => { setSpecies(s); setKg(s === "cat" ? 4 : 12); }} aria-pressed={species === s}
              className={clsx("rounded-2xl py-3 text-[14px] font-semibold ring-1 transition", species === s ? "bg-pine text-ivory ring-pine" : "bg-ivory text-ink-700 ring-ink/10")}>
              {s === "dog" ? "Собака" : "Кошка"}
            </button>
          ))}
        </div>
        <div>
          <label className="label flex justify-between" htmlFor="f-kg"><span>Вес (идеальный, не текущий)</span><b className="text-pine">{kg} кг</b></label>
          <input id="f-kg" type="range" min={species === "cat" ? 1 : 2} max={species === "cat" ? 10 : 70} step={0.5} value={kg} onChange={(e) => setKg(+e.target.value)} className="w-full accent-clay" />
        </div>
        <div>
          <label className="label" htmlFor="f-factor">Образ жизни</label>
          <select id="f-factor" className="field" value={factor} onChange={(e) => setFactor(e.target.value)}>
            {Object.entries(FEED_FACTORS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
        <div>
          <label className="label flex justify-between" htmlFor="f-kcal"><span>Калорийность корма на упаковке</span><b className="text-pine">{kcal100} ккал / 100 г</b></label>
          <input id="f-kcal" type="range" min={60} max={500} step={5} value={kcal100} onChange={(e) => setKcal100(+e.target.value)} className="w-full accent-clay" />
          <p className="mt-1 text-[12px] text-ink-400">Сухой корм обычно 340–420, влажный 70–110.</p>
        </div>
      </div>
      <div className="flex flex-col justify-between rounded-3xl bg-pine p-6 text-ivory">
        <div>
          <p className="eyebrow text-brass-300">В сутки</p>
          <p className="font-display mt-2 text-[64px] leading-none font-semibold">{r.grams} г</p>
          <p className="mt-2 text-[14px] text-ivory/70">≈ {r.mer} ккал, разделите на {species === "cat" ? "3–5" : "2"} кормления</p>
        </div>
        <p className="mt-6 text-[12px] leading-relaxed text-ivory/55">Формула WSAVA: энергия покоя 70 × вес<sup>0,75</sup> = {r.rer} ккал, умноженная на коэффициент образа жизни. Это стартовая точка: взвешивайте питомца раз в 2–4 недели и корректируйте вместе с врачом. Лакомства — не больше 10% калорий.</p>
      </div>
    </div>
  );
}

export function ClinicCTA({ species }: { species: string }) {
  return (
    <Link href={`/vets?species=${species}`} className="btn-dark">Клиники, где лечат {CLINIC_SPECIES[species]?.short ?? "животных"}</Link>
  );
}

/* ——— Заявка ветклиники ——— */
export function ClinicForm() {
  const [state, action, pending] = useActionState(applyClinic as Action, null);
  if (state?.ok) return <Success title="Заявка принята" text={state.message} />;
  return (
    <form onSubmit={keep(action)} className="grid gap-4">
      <Honeypot />
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="c-name">Название клиники</label><input id="c-name" name="name" className="field" required /></div>
        <div>
          <label className="label" htmlFor="c-city">Город</label>
          <select id="c-city" name="city" className="field">{Object.entries(CITIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </div>
        <div><label className="label" htmlFor="c-address">Адрес</label><input id="c-address" name="address" className="field" required /></div>
        <div><label className="label" htmlFor="c-license">Номер лицензии</label><input id="c-license" name="license" className="field" required /></div>
      </div>
      <fieldset>
        <legend className="label">Кого лечите</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(CLINIC_SPECIES).map(([k, v]) => (
            <label key={k} className="cursor-pointer">
              <input type="checkbox" name="species" value={k} defaultChecked={k === "dog" || k === "cat"} className="peer sr-only" />
              <span className="chip bg-ivory px-4 py-2 text-[13px] text-ink-700 ring-1 ring-ink/10 transition peer-checked:bg-pine peer-checked:text-ivory">{v.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex items-center gap-3 text-[14px] text-ink-700"><input type="checkbox" name="allDay" className="size-4 accent-clay" /> Работаем круглосуточно</label>
      <div><label className="label" htmlFor="c-about">О клинике</label><textarea id="c-about" name="about" rows={3} className="field resize-none" placeholder="Направления, оборудование, условия для приютов" required /></div>
      <div><label className="label" htmlFor="c-phone">Телефон для связи с модератором</label><input id="c-phone" name="phone" className="field" required inputMode="tel" /></div>
      <Consent text="Согласен(на) на обработку данных и проверку лицензии модератором Pet Care." />
      <FormError state={state} />
      <Submit pending={pending} tone="dark">Отправить на проверку</Submit>
    </form>
  );
}
