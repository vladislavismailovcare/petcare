"use client";
import { useActionState, useState } from "react";
import clsx from "clsx";
import { Camera, Ruler } from "lucide-react";
import { applyShow, reserveWish, submitStory } from "@/app/sections/actions";
import { Consent, Error as FormError, Honeypot, Submit, Success, keep, type Action } from "./forms";
import { shrink } from "./StreetForms";
import { SIZE_TABLE, pickSize } from "@/lib/shop";

/* ——— Фото: сжимается в браузере, в базу уходит до ~400 КБ ——— */
export function PhotoField({ name = "photo", label, hint }: { name?: string; label: string; hint: string }) {
  const [photo, setPhoto] = useState("");
  const [err, setErr] = useState("");
  return (
    <div>
      <span className="label">{label}</span>
      <input type="hidden" name={name} value={photo} />
      {photo ? (
        <div className="flex items-center gap-4 rounded-2xl bg-ivory p-3 ring-1 ring-ink/10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="Выбранное фото" className="size-20 rounded-xl object-cover" />
          <button type="button" onClick={() => setPhoto("")} className="text-[13px] font-bold text-clay-700 underline underline-offset-2">Убрать фото</button>
        </div>
      ) : (
        <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-ink/15 bg-ivory/60 px-4 py-4 text-[13.5px] text-ink-700 transition hover:border-pine/40">
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-pine/10 text-pine"><Camera className="size-5" /></span>
          <span><b className="text-ink">Выбрать фото</b><br />{hint}</span>
          <input type="file" accept="image/*" className="sr-only" onChange={async (e) => {
            const f = e.target.files?.[0];
            setErr("");
            if (!f) return;
            if (!f.type.startsWith("image/")) return setErr("Нужна фотография");
            try { setPhoto(await shrink(f, 1100)); } catch { setErr("Не получилось открыть фото, попробуйте другое"); }
          }} />
        </label>
      )}
      {err && <p className="mt-1.5 text-[12.5px] font-semibold text-clay-700">{err}</p>}
    </div>
  );
}

/* ——— Выставка: заявка участника ——— */
export function ShowForm({ show, classes, species, closed }: { show: string; classes: { name: string; who: string; fee: number }[]; species: string[]; closed: boolean }) {
  const [state, action, pending] = useActionState(applyShow as Action, null);
  const paid = classes.filter((c) => c.fee > 0 || !/приют/i.test(c.name));
  const [klass, setKlass] = useState(paid[0]?.name ?? "");
  if (state?.ok)
    return <Success title="Заявка принята" text="Организатор проверит ветпаспорт по фото на входе и подтвердит место. Номер покажите на регистрации: по нему вас найдут в списке ринга." code={state.code} />;
  if (closed) return <p className="rounded-2xl bg-ivory p-4 text-[14px] text-ink-700">Запись участников закрыта. Приходите зрителем: билет на входе или бесплатно, если это указано выше.</p>;
  const fee = classes.find((c) => c.name === klass)?.fee ?? 0;
  return (
    <form onSubmit={keep(action)} className="grid gap-4">
      <Honeypot />
      <input type="hidden" name="show" value={show} />
      <fieldset>
        <legend className="label">Класс</legend>
        <div className="grid gap-2">
          {paid.map((c) => (
            <label key={c.name} className={clsx("flex cursor-pointer items-start justify-between gap-3 rounded-2xl px-4 py-3 ring-1 transition", klass === c.name ? "bg-pine text-ivory ring-pine" : "bg-ivory text-ink-700 ring-ink/10")}>
              <input type="radio" name="klass" value={c.name} checked={klass === c.name} onChange={() => setKlass(c.name)} className="sr-only" />
              <span><b className="block text-[14px]">{c.name}</b><span className={clsx("text-[12.5px]", klass === c.name ? "text-ivory/75" : "text-ink-500")}>{c.who}</span></span>
              <b className="shrink-0 text-[14px]">{c.fee ? `${c.fee.toLocaleString("ru-RU")} ₸` : "бесплатно"}</b>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="sh-pet">Кличка питомца</label><input id="sh-pet" name="petName" className="field" required maxLength={40} /></div>
        <div>
          <label className="label" htmlFor="sh-sp">Вид</label>
          <select id="sh-sp" name="species" className="field" defaultValue={species[0] === "exotic" ? "exotic" : species[0] === "cat" ? "cat" : "dog"}>
            {species.includes("dog") && <option value="dog">Собака</option>}
            {species.includes("cat") && <option value="cat">Кошка</option>}
            {species.includes("exotic") && <option value="exotic">Кролик, грызун, птица</option>}
          </select>
        </div>
        <div><label className="label" htmlFor="sh-breed">Порода <span className="font-normal text-ink-400">(или «метис»)</span></label><input id="sh-breed" name="breed" className="field" maxLength={60} /></div>
        <div><label className="label" htmlFor="sh-chip">Номер чипа <span className="font-normal text-ink-400">(если есть)</span></label><input id="sh-chip" name="chip" className="field" maxLength={20} inputMode="numeric" /></div>
        <div><label className="label" htmlFor="sh-name">Ваше имя</label><input id="sh-name" name="name" className="field" required /></div>
        <div><label className="label" htmlFor="sh-contact">Телефон или Telegram</label><input id="sh-contact" name="contact" className="field" required inputMode="tel" /></div>
      </div>
      <label className="flex cursor-pointer gap-3 rounded-2xl bg-brass-50 p-4 text-[13px] leading-relaxed text-brass-700 ring-1 ring-brass-100">
        <input type="checkbox" name="vet" className="mt-0.5 size-4 shrink-0 accent-pine" required />
        <span>Прививки и обработка от паразитов в сроки, указанные в правилах. Я понимаю, что без ветпаспорта питомца не пустят на площадку.</span>
      </label>
      <Consent text="Согласен(на) на обработку персональных данных. Контакт увидит только организатор выставки." />
      <FormError state={state} />
      <Submit pending={pending} tone="dark">Подать заявку{fee ? ` · взнос ${fee.toLocaleString("ru-RU")} ₸ на месте` : ""}</Submit>
      <p className="text-[12px] leading-relaxed text-ink-500">Взнос платится организатору на регистрации. Если питомец в стрессе и вы снимаете его с ринга, взнос возвращается.</p>
    </form>
  );
}

/* ——— Истории: своя история ——— */
const KINDS: [string, string][] = [["home", "Нашёл дом"], ["rescue", "Спасение"], ["recovery", "Выздоровление"], ["reunion", "Вернулся домой"], ["volunteer", "Волонтёрство"], ["letter", "Письмо из дома"]];
const ROLES: [string, string][] = [["adopter", "Я взял(а) питомца"], ["volunteer", "Я волонтёр"], ["shelter", "Я из приюта"], ["donor", "Я помогал(а) сбору"], ["finder", "Я нашёл(ла) животное"]];
export function StoryForm({ shelters }: { shelters: { slug: string; name: string }[] }) {
  const [state, action, pending] = useActionState(submitStory as Action, null);
  if (state?.ok) return <Success title="Спасибо за историю" text={state.message} />;
  return (
    <form onSubmit={keep(action)} className="grid gap-5">
      <Honeypot />
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="st-kind">О чём история</label><select id="st-kind" name="kind" className="field">{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div><label className="label" htmlFor="st-role">Кто вы в этой истории</label><select id="st-role" name="authorRole" className="field">{ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div><label className="label" htmlFor="st-pet">Кличка</label><input id="st-pet" name="petName" className="field" required maxLength={30} /></div>
        <div><label className="label" htmlFor="st-sp">Кто это</label><select id="st-sp" name="species" className="field"><option value="dog">Собака</option><option value="cat">Кошка</option><option value="other">Другое животное</option></select></div>
      </div>
      <div><label className="label" htmlFor="st-title">Заголовок</label><input id="st-title" name="title" className="field" required maxLength={90} placeholder="Например: «Граф больше не сторожит пустую стройку»" /></div>
      <div>
        <label className="label" htmlFor="st-text">История</label>
        <textarea id="st-text" name="text" className="field min-h-[200px] leading-relaxed" required maxLength={4000} placeholder="Каким вы его встретили, что было трудно, что изменилось. Новый абзац — с новой строки." />
        <p className="mt-1.5 text-[12px] text-ink-500">Без фамилий, адресов и телефонов: модератор их уберёт.</p>
      </div>
      <div><label className="label" htmlFor="st-quote">Одна фраза, которую хочется выделить <span className="font-normal text-ink-400">(по желанию)</span></label><input id="st-quote" name="quote" className="field" maxLength={200} /></div>
      <div>
        <label className="label" htmlFor="st-shelter">Из какого приюта <span className="font-normal text-ink-400">(если из приюта)</span></label>
        <select id="st-shelter" name="shelter" className="field" defaultValue=""><option value="">Не из приюта / не знаю</option>{shelters.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}</select>
      </div>
      <PhotoField label="Фото" hint="Лучше живое: дома, на прогулке, на руках. Без лиц детей." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="st-author">Ваше имя, как подписать</label><input id="st-author" name="author" className="field" required maxLength={60} /></div>
        <div><label className="label" htmlFor="st-contact">Телефон или Telegram для модератора</label><input id="st-contact" name="contact" className="field" required /></div>
      </div>
      <label className="flex cursor-pointer gap-3 rounded-2xl bg-ivory p-4 text-[12.5px] leading-relaxed text-ink-500 ring-1 ring-ink/5">
        <input type="checkbox" name="publish" className="mt-0.5 size-4 shrink-0 accent-clay" required />
        <span>Разрешаю опубликовать историю и фото на Pet Care и в соцсетях приюта. Модератор может сократить текст, но не меняет смысл.</span>
      </label>
      <Consent text="Согласен(на) на обработку персональных данных. Контакт увидит только модератор, на сайте его нет." />
      <FormError state={state} />
      <Submit pending={pending} tone="dark">Отправить историю</Submit>
    </form>
  );
}

/* ——— Подарок приюту ——— */
export function WishForm({ wish, partner, promo, price }: { wish: string; partner: string; promo: string; price: number }) {
  const [state, action, pending] = useActionState(reserveWish as Action, null);
  if (state?.ok)
    return (
      <Success title="Подарок за вами" code={state.code}
        text={`Оплатите ${price.toLocaleString("ru-RU")} ₸ партнёру «${partner}» по номеру подарка: он закреплён за вами 48 часов. Партнёр пришлёт чек с фискальным признаком ОФД, привезёт вещь в приют, а приют сфотографирует её на подопечном. Всё это появится по номеру.`} />
    );
  return (
    <form onSubmit={keep(action)} className="grid gap-3">
      <Honeypot />
      <input type="hidden" name="wish" value={wish} />
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="name" className="field" required placeholder="Ваше имя" aria-label="Ваше имя" />
        <input name="contact" className="field" required placeholder="Телефон или Telegram" aria-label="Телефон или Telegram" inputMode="tel" />
      </div>
      <Consent text={`Согласен(на) на обработку персональных данных. Контакт увидит только партнёр «${partner}», чтобы выставить счёт и прислать чек. Скидка по промокоду ${promo} действует и для подарков.`} />
      <FormError state={state} />
      <Submit pending={pending}>Подарить за {price.toLocaleString("ru-RU")} ₸</Submit>
    </form>
  );
}

/* ——— Подбор размера одежды по меркам ——— */
export function SizeCalc() {
  const [chest, setChest] = useState(50);
  const [back, setBack] = useState(36);
  const r = pickSize(chest, back);
  return (
    <div className="card grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_1.1fr]">
      <div>
        <p className="flex items-center gap-2 font-bold text-pine"><Ruler className="size-5" /> Подобрать размер за минуту</p>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-700">Мягкой сантиметровой лентой, собака стоит. Обхват — за передними лапами по самой широкой части груди, длина — от холки до основания хвоста.</p>
        <div className="mt-5 grid gap-5">
          {([["Обхват груди", chest, setChest, 25, 105], ["Длина спины", back, setBack, 18, 75]] as const).map(([l, v, set, min, max]) => (
            <label key={l} className="block">
              <span className="flex justify-between text-[13px] font-semibold text-ink-700"><span>{l}</span><b className="text-pine">{v} см</b></span>
              <input type="range" min={min} max={max} value={v} onChange={(e) => set(Number(e.target.value))} className="mt-2 w-full accent-pine" />
            </label>
          ))}
        </div>
        <div className="mt-6 flex items-center gap-4 rounded-3xl bg-pine p-5 text-ivory">
          <span className="font-display text-[54px] leading-none font-semibold text-brass-300">{r.size}</span>
          <span className="text-[13.5px] leading-relaxed text-ivory/80">{r.note}</span>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-left text-[13px]">
          <thead><tr className="text-[11px] tracking-wider text-ink-500 uppercase"><th className="py-2 pr-3">Размер</th><th className="pr-3">Грудь</th><th className="pr-3">Спина</th><th className="pr-3">Шея</th><th>Например</th></tr></thead>
          <tbody>
            {SIZE_TABLE.map((x) => (
              <tr key={x.size} className={clsx("border-t border-ink/10", x.size === r.size && "bg-brass-50")}>
                <td className="py-2.5 pr-3 font-bold text-pine">{x.size}</td>
                <td className="pr-3">{x.chest.join("–")}</td><td className="pr-3">{x.back.join("–")}</td><td className="pr-3">{x.neck.join("–")}</td>
                <td className="text-ink-500">{x.example}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-[12px] text-ink-500">Между меркой и вещью — 2–3 см свободы. Если собака между размерами, берите больший и подтяните липучками.</p>
      </div>
    </div>
  );
}
