"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Camera } from "lucide-react";
import { postLost, reportStreet, respondLost } from "@/app/actions";
import { CITIES } from "@/lib/catalog";
import { COLORS, CONDITION, DISTRICTS, LOST_SPECIES } from "@/lib/street";
import { Consent, Error as FormError, Honeypot, Radio, Submit, Success, keep, type Action } from "./forms";
import { StreetMap, type Dot } from "./StreetMap";

function CityDistrict({ city, setCity }: { city: string; setCity: (c: string) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="label" htmlFor="f-city">Город</label>
        <select id="f-city" name="city" className="field" value={city} onChange={(e) => setCity(e.target.value)}>
          {Object.entries(CITIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="f-district">Район <span className="font-normal text-ink-400">(если знаете)</span></label>
        <select id="f-district" name="district" className="field" defaultValue="" key={city}>
          <option value="">Не знаю</option>
          {(DISTRICTS[city] ?? []).map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>
    </div>
  );
}

/* ——— Фото с места: сжимаем в браузере до ~900 px, чтобы отметка уходила быстро даже с мобильного ——— */
export function shrink(file: File, max = 900, limit = 420_000): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      let q = 0.72;
      let out = c.toDataURL("image/jpeg", q);
      while (out.length > limit && q > 0.35) out = c.toDataURL("image/jpeg", (q -= 0.1));
      resolve(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    img.src = url;
  });
}

function PhotoPick() {
  const [photo, setPhoto] = useState("");
  const [err, setErr] = useState("");
  return (
    <div>
      <span className="label">Фото с места <span className="font-normal text-ink-400">(по желанию, так волонтёр найдёт быстрее)</span></span>
      <input type="hidden" name="photo" value={photo} />
      {photo ? (
        <div className="flex items-center gap-4 rounded-2xl bg-ivory p-3 ring-1 ring-ink/10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="Фото к отметке" className="size-24 rounded-xl object-cover" />
          <div className="text-[13px] text-ink-700">
            <p className="font-bold text-ink">Фото прикреплено</p>
            <p>Его увидят все, когда модератор подтвердит отметку.</p>
            <button type="button" onClick={() => setPhoto("")} className="mt-1 font-bold text-clay underline underline-offset-2">Убрать фото</button>
          </div>
        </div>
      ) : (
        <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-ink/15 bg-ivory/60 px-4 py-4 text-[13.5px] text-ink-700 transition hover:border-pine/40">
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-pine/10 text-pine"><Camera className="size-5" /></span>
          <span><b className="text-ink">Сфотографировать или выбрать фото</b><br />Щенки, рана, бирка на ухе: по фото модератор быстрее поймёт, насколько срочно</span>
          <input
            type="file" accept="image/*" capture="environment" className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              setErr("");
              if (!f) return;
              if (!f.type.startsWith("image/")) return setErr("Нужна фотография");
              try { setPhoto(await shrink(f)); } catch { setErr("Не получилось открыть фото, попробуйте другое"); }
            }}
          />
        </label>
      )}
      {err && <p className="mt-1.5 text-[12.5px] font-semibold text-clay">{err}</p>}
    </div>
  );
}

/* ——— Улица: «Вижу бездомное животное» ——— */
export function StreetForm({ defaultCity = "almaty", dots }: { defaultCity?: string; dots: Record<string, Dot[]> }) {
  const [state, action, pending] = useActionState(reportStreet as Action, null);
  const [city, setCity] = useState(defaultCity);
  if (state?.ok)
    return <Success title="Отметка принята" text={`${state.message} По номеру видно, на каком шаге животное: стерилизация, прививка, возвращение.`} code={state.code} />;
  return (
    <form onSubmit={keep(action)} className="grid gap-5">
      <Honeypot />
      <Radio name="species" label="Кого вы видите" options={[["dog", "Собаку"], ["cat", "Кошку"]]} def="dog" />
      <CityDistrict city={city} setCity={setCity} />
      <div>
        <span className="label">Где именно</span>
        <div className="overflow-hidden rounded-2xl ring-1 ring-ink/10"><StreetMap key={city} city={city} pick dots={(dots[city] ?? []).map((d) => ({ ...d, size: 0.8, href: undefined }))} label="Отметьте место на схеме" /></div>
        <p className="mt-1.5 text-[12px] text-ink-400">Серые и цветные точки: животные, которые уже отмечены. Если ваше среди них, всё равно отметьте: модератор объединит.</p>
      </div>
      <div>
        <label className="label" htmlFor="s-landmark">Ориентир</label>
        <input id="s-landmark" name="landmark" className="field" placeholder="Например: двор дома 12 на Толе би, у мусорных баков" required maxLength={160} />
      </div>
      <div className="grid gap-4 sm:grid-cols-[120px_1fr]">
        <div>
          <label className="label" htmlFor="s-count">Сколько</label>
          <input id="s-count" name="count" type="number" min={1} max={30} defaultValue={1} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="s-cond">Состояние</label>
          <select id="s-cond" name="condition" className="field" defaultValue="ok">
            {Object.entries(CONDITION).map(([k, v]) => <option key={k} value={k}>{v.label}{v.urgent ? " · срочно" : ""}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="s-note">Что ещё важно <span className="font-normal text-ink-400">(по желанию)</span></label>
        <textarea id="s-note" name="note" rows={2} className="field" placeholder="Есть ли бирка на ухе, кто подкармливает, в какое время их видно" maxLength={500} />
      </div>
      <PhotoPick />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="s-name">Ваше имя <span className="font-normal text-ink-400">(по желанию)</span></label>
          <input id="s-name" name="name" className="field" autoComplete="given-name" maxLength={60} />
        </div>
        <div>
          <label className="label" htmlFor="s-contact">Телефон <span className="font-normal text-ink-400">(чтобы волонтёр уточнил место)</span></label>
          <input id="s-contact" name="contact" className="field" inputMode="tel" autoComplete="tel" maxLength={60} />
        </div>
      </div>
      <Consent text="Согласен(на) на обработку данных. Телефон увидят только модератор и волонтёр, который возьмёт животное, хранится он в зашифрованном виде. Отметка не передаётся в службы отлова." />
      <FormError state={state} />
      <Submit pending={pending}>Отметить животное</Submit>
    </form>
  );
}

/* ——— Потерялся / Нашёл: объявление ——— */
export function LostForm({ defaultKind = "lost" }: { defaultKind?: string }) {
  const [state, action, pending] = useActionState(postLost as Action, null);
  const [kind, setKind] = useState(defaultKind);
  const [city, setCity] = useState("almaty");
  const [color, setColor] = useState("");
  const today = new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);
  if (state?.ok)
    return (
      <Success
        title="Объявление опубликовано"
        text="Мы сразу сравнили его с объявлениями о найденных и потерянных животных рядом. Ответы людей с их контактами появятся по номеру объявления: сохраните его, по нему же вы закроете объявление."
        code={state.code}
        next={state.message && <Link href={state.message} className="btn-primary w-full">Открыть объявление и совпадения</Link>}
      />
    );
  return (
    <form onSubmit={keep(action)} className="grid gap-5">
      <Honeypot />
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="color" value={color} />
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-ivory p-1.5 ring-1 ring-ink/5">
        {[["lost", "Мой питомец потерялся"], ["found", "Я нашёл животное"]].map(([k, l]) => (
          <button key={k} type="button" onClick={() => setKind(k)} aria-pressed={kind === k} className={clsx("rounded-xl py-2.5 text-[13.5px] font-bold transition", kind === k ? (k === "lost" ? "bg-clay text-white" : "bg-pine text-ivory") : "text-ink-700")}>{l}</button>
        ))}
      </div>
      <Radio name="species" label="Кто" options={Object.entries(LOST_SPECIES)} def="dog" />
      <div className="grid gap-4 sm:grid-cols-2">
        {kind === "lost" && (
          <div>
            <label className="label" htmlFor="l-name">Кличка</label>
            <input id="l-name" name="petName" className="field" maxLength={40} />
          </div>
        )}
        <div>
          <label className="label" htmlFor="l-date">{kind === "lost" ? "Когда потерялся" : "Когда нашли"}</label>
          <input id="l-date" name="date" type="date" max={today} defaultValue={today} className="field" required />
        </div>
      </div>
      <fieldset>
        <legend className="label">Основной окрас</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(COLORS).map(([k, c]) => (
            <button key={k} type="button" onClick={() => setColor(k)} aria-pressed={color === k} className={clsx("chip gap-2 px-3 py-2 text-[13px] ring-1 transition", color === k ? "bg-pine text-ivory ring-pine" : "bg-ivory text-ink-700 ring-ink/10")}>
              <span className="size-3.5 rounded-full ring-1 ring-ink/15" style={{ background: c.hex }} /> {c.label}
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="label" htmlFor="l-feat">Приметы</label>
        <textarea id="l-feat" name="features" rows={3} className="field" required maxLength={400} placeholder="Порода или размер, отметины, шрамы, цвет глаз, ошейник. Чем точнее, тем лучше работает подбор совпадений." />
      </div>
      <div className="flex flex-wrap gap-4 text-[13.5px] text-ink-700">
        <label className="flex items-center gap-2"><input type="checkbox" name="collar" className="size-4 accent-clay" /> Есть ошейник или шлейка</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="chip" className="size-4 accent-clay" /> {kind === "lost" ? "Чипирован" : "Проверили чип в клинике"}</label>
      </div>
      <CityDistrict city={city} setCity={setCity} />
      <div>
        <span className="label">Место на схеме</span>
        <div className="overflow-hidden rounded-2xl ring-1 ring-ink/10"><StreetMap key={city} city={city} pick label="Отметьте место на схеме" /></div>
      </div>
      <div>
        <label className="label" htmlFor="l-land">Ориентир</label>
        <input id="l-land" name="landmark" className="field" required maxLength={160} placeholder="Улица, двор, остановка, магазин рядом" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="l-uname">Ваше имя</label>
          <input id="l-uname" name="name" className="field" required autoComplete="given-name" />
        </div>
        <div>
          <label className="label" htmlFor="l-contact">Телефон</label>
          <input id="l-contact" name="contact" className="field" required inputMode="tel" autoComplete="tel" />
        </div>
      </div>
      <Consent text="Согласен(на) на обработку данных. Телефон не публикуется: люди оставляют свои контакты в ответ, а вы видите их по номеру объявления. Так мошенники не получат ваш номер." />
      <FormError state={state} />
      <Submit pending={pending}>Опубликовать объявление</Submit>
    </form>
  );
}

/* ——— «Я видел» / «Это мой» ——— */
export function RespondForm({ postId, kind }: { postId: string; kind: string }) {
  const [state, action, pending] = useActionState(respondLost as Action, null);
  if (state?.ok) return <Success title="Сообщение отправлено" text={state.message} />;
  return (
    <form onSubmit={keep(action)} className="grid gap-4">
      <Honeypot />
      <input type="hidden" name="postId" value={postId} />
      <div>
        <label className="label" htmlFor="r-text">{kind === "lost" ? "Где и когда вы его видели" : "Почему вы думаете, что это ваш питомец"}</label>
        <textarea id="r-text" name="text" rows={3} className="field" required maxLength={600} placeholder={kind === "lost" ? "Сегодня в 9 утра у подъезда дома 14, убежал в сторону парка" : "Особая примета, которой нет в объявлении: так автор поймёт, что вы хозяин"} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="r-name">Ваше имя</label><input id="r-name" name="name" className="field" required /></div>
        <div><label className="label" htmlFor="r-contact">Телефон</label><input id="r-contact" name="contact" className="field" required inputMode="tel" /></div>
      </div>
      <Consent text="Согласен(на), что автор объявления увидит мой телефон и сообщение." />
      <FormError state={state} />
      <Submit pending={pending}>{kind === "lost" ? "Я видел это животное" : "Кажется, это мой"}</Submit>
    </form>
  );
}
