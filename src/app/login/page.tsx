import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/forms";
import { Mark } from "@/components/Logo";
import { currentUser } from "@/lib/auth";
import { isStaff } from "@/lib/roles";

export const metadata: Metadata = { title: "Вход" };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const u = await currentUser();
  if (u) redirect(isStaff(u.role) ? "/admin" : "/cabinet");
  return (
    <section className="container-x grid min-h-[70vh] place-items-center py-16">
      <div className="card w-full max-w-md p-8">
        <Mark className="size-12" />
        <h1 className="font-display mt-5 text-[40px] leading-none font-semibold text-pine">Вход для команды</h1>
        <p className="mt-2 mb-7 text-[14px] text-ink-500">Модераторы платформы и сотрудники приютов.</p>
        <LoginForm />
        {process.env.DEMO_MODE === "1" && (
          <div className="mt-6 rounded-2xl bg-ivory p-4 text-[12.5px] leading-relaxed text-ink-500">
            <b className="text-ink">Демо-доступ</b> (пароль из DEMO_PASSWORD в .env, по умолчанию <code>PetCare-Demo-2026</code>):
            <br />moderator@petcare.kz — модерация
            <br />shelter@petcare.kz — кабинет приюта «Тёплый нос»
          </div>
        )}
      </div>
    </section>
  );
}
