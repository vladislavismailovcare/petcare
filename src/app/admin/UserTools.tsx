"use client";
import { startTransition, useActionState } from "react";
import { Copy, KeyRound, Loader2, UserPlus } from "lucide-react";
import { createUser, resetUserPassword } from "./actions";
import type { FormState } from "@/app/actions";
import { toast } from "@/components/Toast";

type Action = (s: FormState, fd: FormData) => Promise<FormState>;

/** Отправка без сброса формы: React 19 очищает поля после action, и при ошибке человек терял всё введённое */
function keep(action: (fd: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };
}

function Temp({ pw, who }: { pw: string; who?: string }) {
  return (
    <div className="mt-2 rounded-2xl bg-pine p-3 text-ivory">
      <p className="text-[11px] font-bold tracking-wider text-ivory/60 uppercase">Временный пароль{who ? ` для ${who}` : ""}, показывается один раз</p>
      <div className="mt-1 flex items-center justify-between gap-2">
        <code className="text-[16px] font-bold text-brass-300">{pw}</code>
        <button type="button" onClick={() => { navigator.clipboard?.writeText(pw); toast("Скопировано"); }} className="grid size-8 place-items-center rounded-full bg-ivory/10" aria-label="Скопировать"><Copy className="size-4" /></button>
      </div>
      <p className="mt-1 text-[11.5px] text-ivory/60">Передайте лично или по телефону. Человек сменит его в профиле.</p>
    </div>
  );
}

export function ResetPassword({ id }: { id: string }) {
  const [state, action, pending] = useActionState(resetUserPassword as Action, null);
  return (
    <div>
      <form onSubmit={keep(action)}>
        <input type="hidden" name="id" value={id} />
        <button disabled={pending} className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-clay hover:text-clay-700">
          {pending ? <Loader2 className="size-3.5 animate-spin" /> : <KeyRound className="size-3.5" />} Сбросить пароль
        </button>
      </form>
      {state?.error && <p className="mt-1 text-[12px] text-clay-700">{state.error}</p>}
      {state?.ok && state.message && <Temp pw={state.message} />}
    </div>
  );
}

export function CreateUser({ shelters }: { shelters: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(createUser as Action, null);
  return (
    <form onSubmit={keep(action)} className="card grid gap-3 p-5 sm:grid-cols-[1fr_1fr_160px_1fr_auto] sm:items-end">
      <div><label className="label" htmlFor="nu-name">Имя</label><input id="nu-name" name="name" className="field" required /></div>
      <div><label className="label" htmlFor="nu-email">E-mail</label><input id="nu-email" name="email" type="email" className="field" required /></div>
      <div>
        <label className="label" htmlFor="nu-role">Роль</label>
        <select id="nu-role" name="role" className="field" defaultValue="shelter"><option value="shelter">Приют</option><option value="moderator">Модератор</option></select>
      </div>
      <div>
        <label className="label" htmlFor="nu-shelter">Приют (для роли «Приют»)</label>
        <select id="nu-shelter" name="shelterId" className="field" defaultValue=""><option value="">—</option>{shelters.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      </div>
      <button disabled={pending} className="btn-dark !py-3">{pending ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />} Создать</button>
      {state?.error && <p className="text-[13px] font-semibold text-clay-700 sm:col-span-5">{state.error}</p>}
      {state?.ok && state.message && <div className="sm:col-span-5"><Temp pw={state.message} who={state.code} /></div>}
    </form>
  );
}
