import type { Metadata } from "next";
import Link from "next/link";
import { BellRing, ClipboardCheck, HandHeart, Megaphone, QrCode, Users } from "lucide-react";
import { PageHero } from "@/components/FilterBar";
import { ShelterForm } from "@/components/forms";

export const metadata: Metadata = { title: "Для приютов" };

export default function ForShelters() {
  return (
    <>
      <PageHero
        eyebrow="Для приютов, фондов и передержек"
        title={<>Меньше постов в соцсетях — <span className="italic font-medium text-clay">больше реальной помощи</span></>}
        text="Публикуйте нужды, животных и сборы в одном месте. Люди откликаются на конкретную задачу, а вы видите, кто и что везёт."
      />
      <section className="container-x grid gap-10 lg:grid-cols-[1fr_520px]">
        <div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              [HandHeart, "Адресная помощь", "Запрос на корм или лекарства с количеством. Люди закрывают его частями, вы отмечаете получение."],
              [Users, "Волонтёры по навыкам", "Задача «нужен фотограф в субботу» найдёт фотографа, а не всех подряд."],
              [ClipboardCheck, "Анкеты усыновителей", "Анкета с результатом симулятора готовности, статусы и заметки куратора."],
              [Megaphone, "Кампании платформы", "Ваши животные попадают в общие кампании и дни знакомств в ТРЦ."],
              [QrCode, "QR-паспорта и стенды", "Печатные материалы для вольеров и входа — генерируются автоматически."],
              [BellRing, "Доверие людей", "Уровень проверки на профиле объясняет, почему вам можно доверять."],
            ].map(([I, t, d]) => {
              const Ico = I as typeof QrCode;
              return (
                <div key={String(t)} className="card p-6">
                  <Ico className="size-6 text-clay" />
                  <p className="mt-4 font-bold">{String(t)}</p>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-500">{String(d)}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-8 rounded-4xl bg-linen p-7">
            <p className="eyebrow text-clay">Как проходит проверка</p>
            <ol className="mt-4 grid gap-4 sm:grid-cols-4">
              {["Заявка на сайте", "Документы и БИН", "Выезд модератора", "Публикация в реестре"].map((s, i) => (
                <li key={s}><span className="font-display text-[34px] font-semibold text-clay">{i + 1}</span><p className="text-[14px] font-semibold">{s}</p></li>
              ))}
            </ol>
            <p className="mt-4 text-[13px] text-ink-500">Обычно 5–7 рабочих дней. Для приютов участие бесплатно.</p>
          </div>
          <p className="mt-6 text-[14px] text-ink-500">Уже на платформе? <Link href="/login" className="font-bold text-clay">Войти в кабинет приюта →</Link></p>
        </div>
        <div className="card h-fit p-6 sm:p-8">
          <p className="font-display text-[32px] font-semibold text-pine">Заявка на подключение</p>
          <p className="mt-1 mb-6 text-[13.5px] text-ink-500">Контакт увидит только модератор.</p>
          <ShelterForm />
        </div>
      </section>
    </>
  );
}
