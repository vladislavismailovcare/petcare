import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Check } from "lucide-react";
import { RegisterForm } from "@/components/forms";
import { Mark } from "@/components/Logo";
import { currentUser } from "@/lib/auth";
import { homeFor } from "@/lib/roles";

export const metadata: Metadata = { title: "Регистрация" };
export const dynamic = "force-dynamic";

const PERKS = [
  "Все ваши анкеты, обещания помощи, пожертвования и записи в одном месте",
  "Избранные питомцы и их статус: «ищет дом», «знакомится», «уже дома»",
  "Номера, полученные до регистрации, привяжутся сами",
  "Видно, с каких устройств выполнен вход, и чужой сеанс можно завершить",
];

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next: raw } = await searchParams;
  const next = raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : undefined;
  const u = await currentUser();
  if (u) redirect(homeFor(u.role));
  return (
    <section className="container-x grid gap-10 py-14 lg:grid-cols-[1fr_440px] lg:items-start">
      <div className="lg:pt-10">
        <Mark className="size-12" />
        <h1 className="font-display mt-5 text-[52px] leading-[0.95] font-semibold text-pine sm:text-[64px]">Аккаунт <span className="italic text-clay">не обязателен</span>, но удобен</h1>
        <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-ink-700">Помогать на Pet Care можно и без регистрации, по номеру отслеживания. Аккаунт нужен тем, кто помогает регулярно.</p>
        <ul className="mt-8 grid max-w-xl gap-3">
          {PERKS.map((p) => (
            <li key={p} className="flex gap-3 text-[15px] text-ink-700"><span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-brass text-paper"><Check className="size-3.5" /></span>{p}</li>
          ))}
        </ul>
        <p className="mt-8 max-w-xl text-[13px] leading-relaxed text-ink-500">Мы не просим телефон и не показываем вас другим людям. Пароль хранится только в виде хеша scrypt. Аккаунт удаляется одной кнопкой.</p>
      </div>
      <div className="card p-8">
        <h2 className="font-display text-[32px] leading-none font-semibold text-pine">Регистрация</h2>
        <p className="mt-2 mb-6 text-[13.5px] text-ink-500">Займёт минуту.</p>
        <RegisterForm next={next} />
        <p className="mt-6 text-center text-[14px] text-ink-500">Уже есть аккаунт? <Link href="/login" className="font-bold text-clay hover:text-clay-700">Войти</Link></p>
        <p className="mt-2 text-center text-[12.5px] text-ink-400">Приюту нужен другой путь: <Link href="/for-shelters" className="font-semibold underline-offset-4 hover:underline">заявка на подключение</Link></p>
      </div>
    </section>
  );
}
