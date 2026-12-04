"use client";
import { startTransition, useActionState, useEffect, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { CheckCircle2, Copy, Eye, EyeOff, Loader2, Lock, MessageCircle, Phone, Send } from "lucide-react";
import { applyForPet, applyShelter, complain, donate, login, orderSupplier, pledge, signUp, signup, type FormState } from "@/app/actions";
import { changePassword, deleteAccount, updateProfile } from "@/app/me/actions";
import { CITIES, SHELTER_KIND } from "@/lib/catalog";
import { toast } from "./Toast";

export type Action = (s: FormState, fd: FormData) => Promise<FormState>;

/** Отправка без сброса формы: React 19 очищает поля после action, и при ошибке человек терял всё введённое */
export function keep(action: (fd: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };
}

export function Honeypot() {
  return <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />;
}

export function Consent({ text }: { text?: string }) {
  return (
    <label className="flex cursor-pointer gap-3 rounded-2xl bg-ivory p-4 text-[12.5px] leading-relaxed text-ink-500 ring-1 ring-ink/5">
      <input type="checkbox" name="consent" className="mt-0.5 size-4 shrink-0 accent-clay" required />
      <span>{text ?? "Согласен(на) на обработку персональных данных по Закону РК «О персональных данных и их защите». Контакт увидит только приют, и хранится он в зашифрованном виде."}</span>
    </label>
  );
}

export function Submit({ pending, children, tone = "primary" }: { pending: boolean; children: React.ReactNode; tone?: "primary" | "dark" }) {
  return (
    <button type="submit" disabled={pending} className={clsx(tone === "dark" ? "btn-dark" : "btn-primary", "w-full")}>
      {pending && <Loader2 className="size-4 animate-spin" />} {children}
    </button>
  );
}

export function Error({ state }: { state: FormState }) {
  if (!state?.error) return null;
  return <p className="rounded-2xl bg-clay-50 px-4 py-3 text-[13.5px] font-semibold text-clay-700 ring-1 ring-clay-200" role="alert">{state.error}</p>;
}

export function Success({ title, text, code, next }: { title: string; text?: string; code?: string; next?: React.ReactNode }) {
  useEffect(() => {
    if (!code) return;
    try {
      const list = JSON.parse(localStorage.getItem("pc_codes") ?? "[]") as string[];
      localStorage.setItem("pc_codes", JSON.stringify([code, ...list.filter((c) => c !== code)].slice(0, 20)));
    } catch {}
  }, [code]);
  return (
    <div className="animate-rise rounded-3xl bg-pine p-6 text-ivory">
      <CheckCircle2 className="size-8 text-brass-300" />
      <p className="font-display mt-3 text-[28px] leading-tight font-semibold">{title}</p>
      {text && <p className="mt-2 text-[14px] leading-relaxed text-ivory/75">{text}</p>}
      {code && (
        <div className="mt-5 rounded-2xl bg-ivory/10 p-4">
          <p className="text-[11px] font-bold tracking-wider text-ivory/60 uppercase">Номер для отслеживания</p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="font-mono text-[20px] font-bold tracking-wider text-brass-300">{code}</span>
            <button type="button" onClick={() => { navigator.clipboard?.writeText(code); toast("Номер скопирован"); }} className="grid size-9 place-items-center rounded-full bg-ivory/10" aria-label="Скопировать номер">
              <Copy className="size-4" />
            </button>
          </div>
          <Link href={`/track?code=${code}`} className="mt-3 inline-block text-[13px] font-bold text-brass-300 underline-offset-4 hover:underline">Следить за статусом →</Link>
        </div>
      )}
      {next && <div className="mt-4">{next}</div>}
    </div>
  );
}

export function ChannelPicker() {
  const [v, setV] = useState("whatsapp");
  const opts = [["whatsapp", "WhatsApp", MessageCircle], ["telegram", "Telegram", Send], ["call", "Звонок", Phone]] as const;
  return (
    <div>
      <span className="label">Как удобнее связаться</span>
      <input type="hidden" name="channel" value={v} />
      <div className="grid grid-cols-3 gap-2">
        {opts.map(([k, l, I]) => (
          <button type="button" key={k} onClick={() => setV(k)} className={clsx("flex flex-col items-center gap-1 rounded-2xl py-3 text-[12.5px] font-semibold ring-1 transition", v === k ? "bg-clay-50 text-clay-700 ring-clay" : "bg-ivory text-ink-700 ring-ink/10")}>
            <I className="size-4" /> {l}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Radio({ name, options, label, def }: { name: string; options: [string, string][]; label: string; def?: string }) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, l]) => (
          <label key={v} className="cursor-pointer">
            <input type="radio" name={name} value={v} defaultChecked={def === v} className="peer sr-only" required />
            <span className="chip bg-ivory px-4 py-2 text-[13px] text-ink-700 ring-1 ring-ink/10 transition peer-checked:bg-pine peer-checked:text-ivory peer-checked:ring-pine peer-focus-visible:outline-2 peer-focus-visible:outline-clay">{l}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/* ——— Анкета будущего владельца ——— */
export function AdoptionForm({ petId, petName, city }: { petId: string; petName: string; city: string }) {
  const [state, action, pending] = useActionState(applyForPet as Action, null);
  const [readiness, setReadiness] = useState<string>("");
  useEffect(() => {
    try { setReadiness(localStorage.getItem("pc_readiness") ?? ""); } catch {}
  }, []);
  if (state?.ok)
    return (
      <Success
        title={`Анкета для ${petName} отправлена`}
        text="Куратор прочитает анкету в течение 2 дней и свяжется удобным способом. Сначала — знакомство по телефону, затем встреча в приюте."
        code={state.code}
      />
    );
  return (
    <form onSubmit={keep(action)} className="grid gap-4">
      <Honeypot />
      <input type="hidden" name="petId" value={petId} />
      <input type="hidden" name="readiness" value={readiness} />
      <div>
        <label className="label" htmlFor="a-name">Как к вам обращаться</label>
        <input id="a-name" name="name" className="field" placeholder="Например, Айгерим" required />
      </div>
      <ChannelPicker />
      <div>
        <label className="label" htmlFor="a-contact">Телефон или ник</label>
        <input id="a-contact" name="contact" className="field" placeholder="+7 7__ ___ __ __" required inputMode="tel" />
      </div>
      <div>
        <label className="label" htmlFor="a-city">Город</label>
        <select id="a-city" name="city" defaultValue={city} className="field">
          {Object.entries(CITIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <Radio name="housing" label="Где будет жить питомец" options={[["flat", "Квартира"], ["house", "Частный дом"], ["rent", "Съёмное жильё"]]} />
      <Radio name="experience" label="Опыт" options={[["none", "Первый питомец"], ["had", "Был раньше"], ["has", "Есть сейчас"]]} />
      <div>
        <label className="label" htmlFor="a-family">Кто живёт с вами</label>
        <input id="a-family" name="family" className="field" placeholder="Например: муж и сын 8 лет, кошка" required />
      </div>
      <div>
        <label className="label" htmlFor="a-msg">Почему именно {petName}? <span className="font-normal text-ink-400">(необязательно)</span></label>
        <textarea id="a-msg" name="message" rows={3} className="field resize-none" placeholder="Пара слов о вас и вашем образе жизни" />
      </div>
      {readiness ? (
        <p className="rounded-2xl bg-brass-50 px-4 py-3 text-[13px] text-brass-700 ring-1 ring-brass-100">✓ К анкете приложен результат симулятора готовности: <b>{readiness}/100</b></p>
      ) : (
        <p className="text-[12.5px] text-ink-500">Совет: пройдите <Link href="/ready" className="font-bold text-clay">симулятор готовности</Link> — результат приложится к анкете и ускорит знакомство.</p>
      )}
      <Consent />
      <Error state={state} />
      <Submit pending={pending} tone="dark">Хочу познакомиться</Submit>
      <p className="flex items-center justify-center gap-1.5 text-[12px] text-ink-400"><Lock className="size-3.5" /> Без регистрации. Паспортные данные — только при подписании договора в приюте.</p>
    </form>
  );
}

/* ——— «Я закрою часть запроса» ——— */
export function PledgeForm({ requestId, unit, left }: { requestId: string; unit: string; left: number }) {
  const [state, action, pending] = useActionState(pledge as Action, null);
  if (state?.ok) return <Success title="Спасибо! Приют ждёт" text={state.message} code={state.code} />;
  return (
    <form onSubmit={keep(action)} className="grid gap-4">
      <Honeypot />
      <input type="hidden" name="requestId" value={requestId} />
      <div>
        <label className="label" htmlFor="p-amount">Сколько закроете ({unit})</label>
        <input id="p-amount" name="amount" type="number" min={1} max={Math.max(left, 1)} defaultValue={Math.min(left, Math.max(1, Math.round(left / 4)))} className="field" required />
        <p className="mt-1.5 text-[12px] text-ink-400">Осталось закрыть: {left} {unit}</p>
      </div>
      <Radio name="way" def="bring" label="Как передадите" options={[["bring", "Привезу сам"], ["delivery", "Закажу доставку"], ["buy", "Куплю у партнёра"]]} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="p-name">Имя</label>
          <input id="p-name" name="name" className="field" required />
        </div>
        <div>
          <label className="label" htmlFor="p-contact">Телефон</label>
          <input id="p-contact" name="contact" className="field" placeholder="+7" required inputMode="tel" />
        </div>
      </div>
      <Consent />
      <Error state={state} />
      <Submit pending={pending}>Я закрою эту часть</Submit>
    </form>
  );
}

/* ——— Оплата напрямую поставщику: деньги идут магазину, товар — в приют, чек ОФД — в отчёт ——— */
export type SupplierOption = { slug: string; name: string; kind: string; bin: string; unitPrice: number; pay: string; delivery: string; demo: boolean };
export function SupplierPayForm({ requestId, unit, left, suppliers }: { requestId: string; unit: string; left: number; suppliers: SupplierOption[] }) {
  const [state, action, pending] = useActionState(orderSupplier as Action, null);
  const [pick, setPick] = useState(suppliers[0]?.slug ?? "");
  const [qty, setQty] = useState(Math.min(left, Math.max(1, Math.round(left / 4))));
  const sup = suppliers.find((x) => x.slug === pick);
  if (state?.ok) return <Success title="Заказ у поставщика" text={state.message} code={state.code} />;
  return (
    <form onSubmit={keep(action)} className="grid gap-4">
      <Honeypot />
      <input type="hidden" name="requestId" value={requestId} />
      <fieldset className="grid gap-2">
        <legend className="label">Поставщик</legend>
        {suppliers.map((x) => (
          <label key={x.slug} className={clsx("flex cursor-pointer gap-3 rounded-2xl p-3.5 text-[13px] ring-1 transition", pick === x.slug ? "bg-linen/70 ring-clay/40" : "bg-paper ring-ink/5 hover:ring-ink/15")}>
            <input type="radio" name="supplier" value={x.slug} checked={pick === x.slug} onChange={() => setPick(x.slug)} className="mt-1 size-4 shrink-0 accent-clay" />
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-1.5 font-bold text-pine">
                {x.name}
                {x.demo && <span className="rounded-md bg-brass-50 px-1.5 py-0.5 text-[10.5px] font-bold text-brass-700 ring-1 ring-brass-100">Пример</span>}
              </span>
              <span className="mt-0.5 block text-ink-500">{x.kind} · ≈ {x.unitPrice.toLocaleString("ru-RU")} ₸ за {unit}</span>
              <span className="mt-0.5 block text-[12px] text-ink-400">БИН {x.bin} · {x.delivery}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div>
        <label className="label" htmlFor="s-qty">Сколько оплатите ({unit})</label>
        <input id="s-qty" name="qty" type="number" min={1} max={Math.max(left, 1)} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} className="field" required />
        {sup && <p className="mt-1.5 text-[13px] text-ink-700">К оплате поставщику: <b>{(Math.min(qty, Math.max(left, 1)) * sup.unitPrice).toLocaleString("ru-RU")} ₸</b> <span className="text-ink-400">· {sup.pay}</span></p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="s-name">Имя</label>
          <input id="s-name" name="name" className="field" required />
        </div>
        <div>
          <label className="label" htmlFor="s-contact">Телефон для счёта</label>
          <input id="s-contact" name="contact" className="field" placeholder="+7" required inputMode="tel" />
        </div>
      </div>
      <Consent text="Согласен(на) на обработку персональных данных. Телефон получит только поставщик, чтобы выставить счёт; он хранится в зашифрованном виде." />
      <Error state={state} />
      <Submit pending={pending} tone="dark">Заказать у поставщика</Submit>
    </form>
  );
}

/* ——— Пожертвование: перевод напрямую на реквизиты приюта, затем «Я перевёл» ——— */
export function DonateForm({ fundraiserId, account, demo, shelter }: { fundraiserId: string; account: string | null; demo: boolean; shelter: string }) {
  const [state, action, pending] = useActionState(donate as Action, null);
  const [amount, setAmount] = useState(5000);
  const [copied, setCopied] = useState(false);
  if (state?.ok)
    return state.message === "pending"
      ? <Success title="Спасибо! Перевод отмечен" text={`${shelter} сверит его с выпиской и подтвердит. После этого сумма появится в прогрессе сбора, а по номеру вы увидите отчёт с чеками.`} code={state.code} />
      : <Success title="Готово" text="Это демо-сбор из примеров: деньги не списываются. У настоящих приютов вы переводите по их реквизитам, а приют подтверждает поступление." code={state.code} />;
  if (!demo && !account)
    return <p className="rounded-2xl bg-brass-50 px-4 py-3 text-[13px] leading-relaxed text-brass-700 ring-1 ring-brass-100">Приют ещё не указал реквизиты. Загляните чуть позже или помогите вещами через нужды приюта.</p>;
  return (
    <form onSubmit={keep(action)} className="grid gap-4">
      <Honeypot />
      <input type="hidden" name="fundraiserId" value={fundraiserId} />
      <div className="grid grid-cols-4 gap-2">
        {[1000, 3000, 5000, 10000].map((v) => (
          <button type="button" key={v} onClick={() => setAmount(v)} className={clsx("rounded-2xl py-3 text-[14px] font-bold ring-1 transition", amount === v ? "bg-pine text-ivory ring-pine" : "bg-ivory text-ink-700 ring-ink/10")}>
            {v.toLocaleString("ru-RU")}
          </button>
        ))}
      </div>
      <div>
        <label className="label" htmlFor="d-amount">Сумма, ₸</label>
        <input id="d-amount" name="amount" type="number" min={100} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="field font-bold" />
      </div>
      {!demo && account && (
        <div className="rounded-2xl bg-pine p-4 text-ivory">
          <p className="text-[11px] font-bold tracking-[0.16em] text-brass-300 uppercase">1 · Переведите напрямую приюту</p>
          <p className="mt-2 text-[15px] leading-snug font-semibold whitespace-pre-line">{account}</p>
          <button type="button" onClick={() => { navigator.clipboard?.writeText(account).then(() => setCopied(true)).catch(() => {}); }} className="mt-3 rounded-full bg-ivory/10 px-3.5 py-1.5 text-[12.5px] font-semibold ring-1 ring-ivory/20">{copied ? "Скопировано ✓" : "Скопировать реквизиты"}</button>
          <p className="mt-3 text-[11px] font-bold tracking-[0.16em] text-brass-300 uppercase">2 · Отметьте перевод ниже</p>
        </div>
      )}
      <div>
        <label className="label" htmlFor="d-name">Имя в списке поддержавших <span className="font-normal text-ink-400">(пусто — анонимно)</span></label>
        <input id="d-name" name="name" className="field" />
      </div>
      <div>
        <label className="label" htmlFor="d-msg">Пожелание <span className="font-normal text-ink-400">(необязательно)</span></label>
        <input id="d-msg" name="message" className="field" maxLength={200} />
      </div>
      <p className="rounded-2xl bg-brass-50 px-4 py-3 text-[12.5px] leading-relaxed text-brass-700 ring-1 ring-brass-100">
        {demo ? <>Это демо-сбор из примеров: деньги не списываются.</> : <>Pet Care не принимает деньги и не берёт комиссию. Прогресс сбора растёт, когда приют подтвердит поступление.</>}
      </p>
      <Error state={state} />
      <Submit pending={pending}>{demo ? `Поддержать на ${amount.toLocaleString("ru-RU")} ₸` : `Я перевёл ${amount.toLocaleString("ru-RU")} ₸`}</Submit>
    </form>
  );
}

/* ——— Волонтёр ——— */
export function SignupForm({ opportunityId, skills }: { opportunityId: string; skills: string }) {
  const [state, action, pending] = useActionState(signup as Action, null);
  const [open, setOpen] = useState(false);
  if (state?.ok) return <Success title="Вы в команде!" text="Координатор приюта подтвердит участие и пришлёт адрес и инструкцию." code={state.code} />;
  if (!open) return <button onClick={() => setOpen(true)} className="btn-dark w-full">Записаться</button>;
  return (
    <form onSubmit={keep(action)} className="grid gap-3">
      <Honeypot />
      <input type="hidden" name="opportunityId" value={opportunityId} />
      <input type="hidden" name="skills" value={skills} />
      <input name="name" className="field" placeholder="Имя" required aria-label="Имя" />
      <input name="contact" className="field" placeholder="Телефон или @telegram" required aria-label="Контакт" />
      <Consent text="Согласен(на) передать контакт координатору приюта. Хранится в зашифрованном виде." />
      <Error state={state} />
      <Submit pending={pending} tone="dark">Подтвердить запись</Submit>
    </form>
  );
}

/* ——— Сообщить о недостоверности ——— */
export function ComplaintForm({ target }: { target: string }) {
  const [state, action, pending] = useActionState(complain as Action, null);
  const [open, setOpen] = useState(false);
  if (state?.ok) return <p className="rounded-2xl bg-pine-50 p-4 text-[13px] text-pine ring-1 ring-pine-100">{state.message}</p>;
  if (!open)
    return <button onClick={() => setOpen(true)} className="text-[13px] font-semibold text-ink-400 underline-offset-4 hover:text-clay hover:underline">Сомневаетесь в достоверности? Сообщите модератору</button>;
  return (
    <form onSubmit={keep(action)} className="grid gap-3 rounded-3xl bg-ivory p-5 ring-1 ring-ink/5">
      <Honeypot />
      <input type="hidden" name="target" value={target} />
      <select name="reason" className="field" required defaultValue="">
        <option value="" disabled>Что не так?</option>
        {target.startsWith("clinic:") ? (
          <>
            <option>Цена в чеке выше прайса без объяснения</option>
            <option>Клиника не работает по указанным часам или адресу</option>
            <option>Грубое обращение с животным</option>
            <option>Запись не подтвердили</option>
            <option>Другое</option>
          </>
        ) : (
          <>
            <option>Похоже на повторный сбор</option>
            <option>Животное уже пристроено</option>
            <option>Суммы не совпадают с реальностью</option>
            <option>Условия в приюте не соответствуют описанию</option>
            <option>Другое</option>
          </>
        )}
      </select>
      <textarea name="details" rows={2} className="field resize-none" placeholder="Подробности (необязательно)" />
      <Error state={state} />
      <Submit pending={pending} tone="dark">Отправить модератору</Submit>
    </form>
  );
}

/* ——— Заявка приюта ——— */
export function ShelterForm() {
  const [state, action, pending] = useActionState(applyShelter as Action, null);
  if (state?.ok) return <Success title="Заявка принята" text={state.message} />;
  return (
    <form onSubmit={keep(action)} className="grid gap-4">
      <Honeypot />
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label">Название</label><input name="name" className="field" required /></div>
        <div>
          <label className="label">Тип организации</label>
          <select name="kind" className="field">{Object.entries(SHELTER_KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </div>
        <div>
          <label className="label">Город</label>
          <select name="city" className="field">{Object.entries(CITIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </div>
        <div><label className="label">Адрес приюта</label><input name="address" className="field" required /></div>
        <div><label className="label">Вместимость, животных</label><input name="capacity" type="number" min={1} className="field" required /></div>
        <div><label className="label">БИН <span className="font-normal text-ink-400">(для юрлиц)</span></label><input name="bin" className="field" maxLength={12} inputMode="numeric" /></div>
      </div>
      <div><label className="label">О приюте</label><textarea name="about" rows={4} className="field resize-none" placeholder="Кого принимаете, как лечите, какая помощь нужна чаще всего" required /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label">Контактное лицо</label><input name="contactName" className="field" required /></div>
        <div><label className="label">Телефон приюта <span className="font-normal text-ink-400">(появится на странице после проверки)</span></label><input name="phone" className="field" required inputMode="tel" /></div>
      </div>
      <Consent text="Согласен(на) на обработку данных и проверку документов организации модератором Pet Care." />
      <Error state={state} />
      <Submit pending={pending} tone="dark">Отправить на проверку</Submit>
    </form>
  );
}

function PasswordField({ id, name, label, auto, hint }: { id: string; name: string; label: string; auto: string; hint?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="relative">
        <input id={id} name={name} type={show ? "text" : "password"} className="field !pr-12" required autoComplete={auto} />
        <button type="button" onClick={() => setShow((v) => !v)} className="absolute top-1/2 right-3 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink-400 hover:text-pine" aria-label={show ? "Скрыть пароль" : "Показать пароль"}>
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {hint && <p className="mt-1.5 text-[12px] text-ink-400">{hint}</p>}
    </div>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login as Action, null);
  return (
    <form onSubmit={keep(action)} className="grid gap-4">
      <Honeypot />
      {next && <input type="hidden" name="next" value={next} />}
      <div><label className="label" htmlFor="l-email">E-mail</label><input id="l-email" name="email" type="email" className="field" required autoComplete="username" /></div>
      <PasswordField id="l-pw" name="password" label="Пароль" auto="current-password" />
      <Error state={state} />
      <Submit pending={pending} tone="dark">Войти</Submit>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signUp as Action, null);
  return (
    <form onSubmit={keep(action)} className="grid gap-4">
      <Honeypot />
      {next && <input type="hidden" name="next" value={next} />}
      <div><label className="label" htmlFor="r-name">Как к вам обращаться</label><input id="r-name" name="name" className="field" required autoComplete="name" maxLength={60} /></div>
      <div><label className="label" htmlFor="r-email">E-mail</label><input id="r-email" name="email" type="email" className="field" required autoComplete="email" /></div>
      <div>
        <label className="label" htmlFor="r-city">Город</label>
        <select id="r-city" name="city" className="field" defaultValue="almaty">{Object.entries(CITIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </div>
      <PasswordField id="r-pw" name="password" label="Пароль" auto="new-password" hint="Минимум 10 символов, буквы и цифры. Хранится только в виде хеша." />
      <PasswordField id="r-pw2" name="password2" label="Повторите пароль" auto="new-password" />
      <Consent text="Согласен(на) на обработку персональных данных по Закону РК «О персональных данных и их защите». Аккаунт можно удалить в любой момент в личном кабинете." />
      <Error state={state} />
      <Submit pending={pending} tone="dark">Создать аккаунт</Submit>
    </form>
  );
}

function Saved({ state }: { state: FormState }) {
  if (!state?.ok || !state.message) return null;
  return <p className="rounded-2xl bg-pine-50 px-4 py-3 text-[13.5px] font-semibold text-pine ring-1 ring-pine-100" role="status">{state.message}</p>;
}

export function ProfileForm({ name, city }: { name: string; city: string | null }) {
  const [state, action, pending] = useActionState(updateProfile as Action, null);
  return (
    <form onSubmit={keep(action)} className="grid gap-4">
      <div><label className="label" htmlFor="p-name">Имя</label><input id="p-name" name="name" className="field" defaultValue={name} required maxLength={60} /></div>
      <div>
        <label className="label" htmlFor="p-city">Город</label>
        <select id="p-city" name="city" className="field" defaultValue={city ?? "almaty"}>{Object.entries(CITIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </div>
      <Error state={state} />
      <Saved state={state} />
      <Submit pending={pending} tone="dark">Сохранить</Submit>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword as Action, null);
  return (
    <form onSubmit={keep(action)} className="grid gap-4" key={state?.ok ? "done" : "form"}>
      <PasswordField id="c-cur" name="current" label="Текущий пароль" auto="current-password" />
      <PasswordField id="c-new" name="password" label="Новый пароль" auto="new-password" hint="Минимум 10 символов, буквы и цифры. На других устройствах выйдем автоматически." />
      <PasswordField id="c-new2" name="password2" label="Повторите новый пароль" auto="new-password" />
      <Error state={state} />
      <Saved state={state} />
      <Submit pending={pending} tone="dark">Сменить пароль</Submit>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState(deleteAccount as Action, null);
  const [open, setOpen] = useState(false);
  if (!open) return <button onClick={() => setOpen(true)} className="text-[13px] font-semibold text-ink-400 underline-offset-4 hover:text-clay hover:underline">Удалить аккаунт</button>;
  return (
    <form onSubmit={keep(action)} className="grid gap-3 rounded-3xl bg-clay-50 p-5 ring-1 ring-clay-200">
      <p className="text-[13px] leading-relaxed text-clay-700">Аккаунт, избранное и устройства удалятся навсегда. Анкеты и помощь останутся у приютов, но уже без связи с вами, и номера отслеживания продолжат работать.</p>
      <PasswordField id="d-pw" name="password" label="Пароль для подтверждения" auto="current-password" />
      <label className="flex items-center gap-2 text-[13px] text-clay-700"><input type="checkbox" name="confirm" className="size-4 accent-clay" required /> Да, удалить мой аккаунт</label>
      <Error state={state} />
      <Submit pending={pending}>Удалить навсегда</Submit>
    </form>
  );
}
