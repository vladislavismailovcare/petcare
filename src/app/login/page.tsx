import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Heart } from "lucide-react";
import { LoginForm } from "@/components/forms";
import { Mark } from "@/components/Logo";
import { currentUser } from "@/lib/auth";
import { homeFor } from "@/lib/roles";

export const metadata: Metadata = { title: "Вход" };
export const dynamic = "force-dynamic";

const safe = (n?: string) => (n && n.startsWith("/") && !n.startsWith("//") ? n : undefined);

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; why?: string }> }) {
  const { next: rawNext, why } = await searchParams;
  const next = safe(rawNext);
  const u = await currentUser();
  if (u) redirect(u.role === "member" && next ? next : homeFor(u.role));
  return (
    <section className="container-x grid min-h-[70vh] place-items-center py-16">
      <div className="card w-full max-w-md p-8">
        <Mark className="size-12" />
        <h1 className="font-display mt-5 text-[40px] leading-none font-semibold text-pine">Вход</h1>
        <p className="mt-2 mb-7 text-[14px] text-ink-500">Для участников, приютов и модераторов. Один вход, а платформа сама откроет нужный кабинет.</p>
        {why === "fav" && (
          <p className="mb-5 flex gap-2 rounded-2xl bg-clay-50 p-4 text-[13px] text-clay-700 ring-1 ring-clay-200"><Heart className="size-4 shrink-0" /> Войдите или создайте аккаунт, чтобы сохранять питомцев в избранное.</p>
        )}
        <LoginForm next={next} />
        <p className="mt-6 text-center text-[14px] text-ink-500">
          Ещё нет аккаунта? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-clay hover:text-clay-700">Зарегистрироваться</Link>
        </p>
        <p className="mt-2 text-center text-[12.5px] text-ink-400">Забыли пароль? Напишите модератору, он выдаст временный пароль после проверки.</p>
        {process.env.DEMO_MODE === "1" && (
          <div className="mt-6 rounded-2xl bg-ivory p-4 text-[12.5px] leading-relaxed text-ink-500">
            <b className="text-ink">Демо-доступ</b>, пароль <code>PetCare-Demo-2026</code>:
            <br />moderator@petcare.kz — модерация
            <br />shelter@petcare.kz — кабинет приюта «Тёплый нос»
            <br />member@petcare.kz — личный кабинет участника
          </div>
        )}
      </div>
    </section>
  );
}
