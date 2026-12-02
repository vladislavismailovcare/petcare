"use client";
import { useActionState, useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { createFund, createPet, setPetPhotos, type CabState } from "@/app/cabinet/actions";
import { shrink } from "./StreetForms";
import Link from "next/link";
import { createShelterDirect } from "@/app/admin/actions";
import { CITIES, SHELTER_KIND } from "@/lib/catalog";

/** Фото питомца: до 4 снимков, сжимаются в браузере до 1280 px. Первое — главное, его видно в карточке. */
function Photos({ max = 4 }: { max?: number }) {
  const [list, setList] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div>
      <span className="label">Фото <span className="font-normal text-ink-400">(до {max}; первое — главное, хорошо видна морда)</span></span>
      {list.map((p) => <input key={p.slice(-40)} type="hidden" name="photos" value={p} />)}
      <div className="grid grid-cols-4 gap-2">
        {list.map((p, i) => (
          <div key={p.slice(-40)} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p} alt={`Фото ${i + 1}`} className="aspect-square w-full rounded-2xl object-cover ring-1 ring-ink/10" />
            {i === 0 && <span className="absolute bottom-1.5 left-1.5 chip bg-pine !px-2 !py-0.5 !text-[10px] text-ivory">Главное</span>}
            <button type="button" aria-label="Убрать фото" onClick={() => setList(list.filter((_, j) => j !== i))} className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-ink/70 text-ivory"><X className="size-3.5" /></button>
          </div>
        ))}
        {list.length < max && (
          <button type="button" onClick={() => input.current?.click()} className="grid aspect-square place-items-center rounded-2xl border-2 border-dashed border-ink/15 bg-ivory/60 text-pine transition hover:border-pine/40">
            <span className="grid justify-items-center gap-1 text-[12px] font-semibold"><Camera className="size-5" />{busy ? "Сжимаю…" : "Добавить"}</span>
          </button>
        )}
      </div>
      <input
        ref={input} type="file" accept="image/*" multiple className="sr-only"
        onChange={async (e) => {
          const files = Array.from(e.target.files ?? []).slice(0, max - list.length);
          e.target.value = "";
          setErr("");
          setBusy(true);
          const out: string[] = [];
          for (const f of files) {
            if (!f.type.startsWith("image/")) continue;
            try { out.push(await shrink(f, 1280, 400_000)); } catch { setErr("Одно из фото не открылось, попробуйте другое"); }
          }
          setList((l) => [...l, ...out].slice(0, max));
          setBusy(false);
        }}
      />
      {err && <p className="mt-1.5 text-[12.5px] font-semibold text-clay">{err}</p>}
    </div>
  );
}

const Check = ({ name, label, def = false }: { name: string; label: string; def?: boolean }) => (
  <label className="flex items-center gap-2 text-[13.5px] text-ink-700"><input type="checkbox" name={name} defaultChecked={def} className="size-4 accent-pine" /> {label}</label>
);

function Result({ state }: { state: CabState }) {
  if (!state) return null;
  return state.error
    ? <p className="rounded-2xl bg-clay/10 px-4 py-3 text-[13px] font-semibold text-clay">{state.error}</p>
    : <p className="rounded-2xl bg-pine/10 px-4 py-3 text-[13px] font-semibold text-pine">{state.message}</p>;
}

export function PetForm({ as }: { as?: string }) {
  const [state, action, pending] = useActionState(createPet, null);
  const [key, setKey] = useState(0);
  return (
    <form key={key} action={action} className="card grid gap-4 p-6">
      {as && <input type="hidden" name="as" value={as} />}
      <div>
        <p className="font-display text-[26px] font-semibold text-pine">Добавить животное</p>
        <p className="text-[12.5px] text-ink-500">Публикуется сразу: приют уже проверен модератором.</p>
      </div>
      <Photos />
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="name" className="field" placeholder="Кличка" required maxLength={30} />
        <input name="breed" className="field" placeholder="Порода (пусто — метис)" maxLength={40} />
        <select name="species" className="field" defaultValue="dog"><option value="dog">Собака</option><option value="cat">Кошка</option></select>
        <select name="sex" className="field" defaultValue="f"><option value="f">Девочка</option><option value="m">Мальчик</option></select>
        <label className="flex items-center gap-2 text-[13px] text-ink-500">Возраст <input name="years" type="number" min={0} max={25} defaultValue={1} className="field !w-20 !py-2" /> лет <input name="months" type="number" min={0} max={11} defaultValue={0} className="field !w-20 !py-2" /> мес.</label>
        <select name="size" className="field" defaultValue="m"><option value="s">Маленький</option><option value="m">Средний</option><option value="l">Крупный</option></select>
        <select name="energy" className="field" defaultValue="2"><option value="1">Спокойный</option><option value="2">Умеренный</option><option value="3">Активный</option></select>
        <input name="curator" className="field" placeholder="Куратор (имя)" required maxLength={60} />
      </div>
      <input name="character" className="field" placeholder="Характер через запятую: ласковая, любит детей, спокойная" required maxLength={200} />
      <textarea name="story" rows={4} className="field resize-none" placeholder="История: откуда, что пережил, какой сейчас, кому подойдёт" required maxLength={1500} />
      <input name="specialNeeds" className="field" placeholder="Особые потребности (если есть): диета, лекарства, без лестниц" maxLength={300} />
      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="label">Здоровье и совместимость</legend>
        <Check name="vaccinated" label="Привит(а)" def />
        <Check name="sterilized" label="Стерилизован(а)" def />
        <Check name="chipped" label="Чипирован(а)" />
        <Check name="firstTimeOk" label="Подходит новичкам" def />
        <Check name="goodKids" label="Ладит с детьми" def />
        <Check name="goodDogs" label="Ладит с собаками" def />
        <Check name="goodCats" label="Ладит с кошками" />
      </fieldset>
      <Result state={state} />
      <div className="flex gap-2">
        <button disabled={pending} className="btn-primary flex-1">{pending ? "Публикую…" : "Опубликовать"}</button>
        {state?.ok && <button type="button" onClick={() => setKey((k) => k + 1)} className="btn-ghost">Ещё одно</button>}
      </div>
    </form>
  );
}

export function PhotosForm({ petId, as }: { petId: string; as?: string }) {
  const [open, setOpen] = useState(false);
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="text-[12px] font-semibold text-clay">Заменить фото</button>;
  return (
    <form action={async (fd) => { await setPetPhotos(fd); setOpen(false); }} className="mt-2 grid gap-2">
      <input type="hidden" name="id" value={petId} />
      {as && <input type="hidden" name="as" value={as} />}
      <Photos />
      <div className="flex gap-2"><button className="btn-dark !px-4 !py-2 !text-[13px]">Сохранить фото</button><button type="button" onClick={() => setOpen(false)} className="btn-ghost !px-4 !py-2 !text-[13px]">Отмена</button></div>
    </form>
  );
}

export function FundForm({ as, pets, hasRequisites }: { as?: string; pets: { id: string; name: string }[]; hasRequisites: boolean }) {
  const [state, action, pending] = useActionState(createFund, null);
  return (
    <form action={action} className="card grid h-fit gap-3 p-6">
      {as && <input type="hidden" name="as" value={as} />}
      <p className="font-display text-[26px] font-semibold text-pine">Новый сбор</p>
      <p className="-mt-2 text-[12.5px] text-ink-500">Публикуется после проверки сметы модератором. Деньги идут на ваши реквизиты, Pet Care их не касается.</p>
      {!hasRequisites && <p className="rounded-2xl bg-brass-50 px-4 py-3 text-[12.5px] text-brass-700 ring-1 ring-brass-100">Сначала укажите реквизиты для пожертвований выше.</p>}
      <input name="title" className="field" placeholder="Название: «Операция для Бублика»" required maxLength={80} />
      <input name="purpose" className="field" placeholder="На что именно: остеосинтез лапы и 2 недели стационара" required maxLength={160} />
      <textarea name="story" rows={3} className="field resize-none" placeholder="История: что случилось и что изменит этот сбор" required maxLength={1500} />
      <textarea name="breakdown" rows={4} className="field resize-none font-mono text-[13px]" placeholder={"Смета, каждая статья с новой строки:\nОперация — 120000\nСтационар 14 дней — 42000"} required maxLength={1500} />
      <div className="grid grid-cols-2 gap-2">
        <label className="text-[13px] text-ink-500">Срок, дней <input name="days" type="number" defaultValue={21} min={3} max={90} className="field mt-1 !py-2" /></label>
        <label className="text-[13px] text-ink-500">Для кого
          <select name="petId" className="field mt-1 !py-2" defaultValue=""><option value="">Для приюта</option>{pets.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        </label>
      </div>
      <Result state={state} />
      <button disabled={pending || !hasRequisites} className="btn-primary disabled:opacity-50">{pending ? "Отправляю…" : "Отправить на проверку"}</button>
    </form>
  );
}

/** Модератор заводит настоящий приют сам (с согласия приюта), затем открывает его кабинет и добавляет животных с фото */
export function AdminShelterForm() {
  const [state, setState] = useState<Awaited<ReturnType<typeof createShelterDirect>>>(null);
  const [pending, setPending] = useState(false);
  const [open, setOpen] = useState(false);
  if (state?.ok && state.code)
    return (
      <div className="card flex flex-wrap items-center justify-between gap-4 p-6 ring-2 ring-pine/30">
        <p className="text-[14px]"><b>{state.message}</b> опубликован. Теперь добавьте животных с фото и реквизиты.</p>
        <Link href={`/cabinet?as=${state.code}`} className="btn-primary">Открыть кабинет приюта</Link>
      </div>
    );
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="btn-primary w-fit">+ Добавить настоящий приют</button>;
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setPending(true);
        try { setState(await createShelterDirect(null, new FormData(e.currentTarget))); }
        catch { setState({ error: "Не получилось сохранить, попробуйте ещё раз" }); }
        setPending(false);
      }}
      className="card grid gap-3 p-6"
    >
      <p className="font-display text-[26px] font-semibold text-pine">Новый приют</p>
      <p className="-mt-2 text-[12.5px] text-ink-500">Для первых партнёров: вы заносите данные из переписки, приют публикуется сразу, затем вы добавляете его животных с фото.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="name" className="field" placeholder="Название" required />
        <select name="kind" className="field" defaultValue="shelter">{Object.entries(SHELTER_KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select name="city" className="field" defaultValue="almaty">{Object.entries(CITIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <input name="district" className="field" placeholder="Район (необязательно)" />
        <input name="address" className="field sm:col-span-2" placeholder="Адрес" required />
        <input name="phone" className="field" placeholder="Телефон приюта (будет виден)" required />
        <input name="instagram" className="field" placeholder="Instagram (необязательно)" />
        <input name="contactName" className="field" placeholder="Контактное лицо" required />
        <input name="visitHours" className="field" placeholder="Часы посещения (необязательно)" />
        <input name="capacity" type="number" min={1} className="field" placeholder="Вместимость, животных" required />
        <input name="founded" type="number" min={1990} max={2100} className="field" placeholder="Год основания" required />
      </div>
      <textarea name="about" rows={3} className="field resize-none" placeholder="О приюте: кого спасают, сколько животных, чем живут" required />
      <textarea name="accountNote" rows={2} className="field resize-none" placeholder="Реквизиты для пожертвований (можно позже): Kaspi Gold +7… (Имя Ф.)" />
      <label className="flex items-start gap-2 text-[13px] text-ink-700"><input type="checkbox" name="consent" className="mt-0.5 size-4 accent-pine" /> Приют письменно согласился на публикацию своих данных и фото животных на Pet Care</label>
      {state?.error && <p className="rounded-2xl bg-clay/10 px-4 py-3 text-[13px] font-semibold text-clay">{state.error}</p>}
      <div className="flex gap-2"><button disabled={pending} className="btn-primary">{pending ? "Сохраняю…" : "Опубликовать приют"}</button><button type="button" onClick={() => setOpen(false)} className="btn-ghost">Отмена</button></div>
    </form>
  );
}
