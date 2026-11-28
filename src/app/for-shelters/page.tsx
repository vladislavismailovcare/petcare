import type { Metadata } from "next";
import Link from "next/link";
import { BellRing, ClipboardCheck, HandHeart, Megaphone, QrCode, Users } from "lucide-react";
import { PageHero } from "@/components/FilterBar";
import { ShelterForm } from "@/components/forms";
import { ClinicForm } from "@/components/BookingForms";
import { BadgeCheck, CalendarCheck, Star, Stethoscope } from "lucide-react";

export const metadata: Metadata = { title: "Для приютов, фондов и клиник" };

export default function ForShelters() {
  return (
    <>
      <PageHero
        eyebrow="Для приютов, фондов и передержек"
        title={<>Меньше постов в соцсетях — <span className="italic font-medium text-clay">больше реальной помощи</span></>}
        text="Публикуйте нужды, животных и сборы в одном месте. Люди откликаются на конкретную задачу, а вы видите, кто и что везёт."
      >
        <div className="mt-6 inline-flex flex-wrap items-center gap-3 rounded-3xl bg-pine px-5 py-4 text-ivory">
          <BadgeCheck className="size-6 text-brass-300" />
          <span className="text-[14.5px]"><b>Бесплатно для приютов, фондов, передержек и ветклиник.</b> Без подписки, комиссий и платных тарифов: пожертвования идут напрямую на ваш счёт.</span>
        </div>
      </PageHero>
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
            <p className="mt-4 text-[13px] text-ink-500">Обычно 5–7 рабочих дней. Участие бесплатно, платных функций нет.</p>
          </div>
          <p className="mt-6 text-[14px] text-ink-500">Уже на платформе? <Link href="/login" className="font-bold text-clay">Войти в кабинет приюта →</Link></p>
        </div>
        <div className="card h-fit p-6 sm:p-8">
          <p className="font-display text-[32px] font-semibold text-pine">Заявка на подключение</p>
          <p className="mt-1 mb-6 text-[13.5px] text-ink-500">Контакт увидит только модератор.</p>
          <ShelterForm />
        </div>
      </section>

      <section id="clinics" className="container-x mt-20 scroll-mt-24 grid gap-10 lg:grid-cols-[1fr_520px]">
        <div>
          <p className="eyebrow flex items-center gap-2 text-clay"><span className="h-px w-8 bg-clay" /> Для ветеринарных клиник</p>
          <h2 className="font-display mt-4 text-[40px] leading-[1] font-semibold text-pine sm:text-[56px]">Пациенты, которые <span className="italic font-medium text-clay">приходят по записи</span></h2>
          <p className="mt-4 max-w-2xl text-[15.5px] leading-relaxed text-ink-700">Клиника получает страницу с прайсом, врачами и часами работы, онлайн-запись и отзывы только от тех, кто реально был на приёме. Взамен — прозрачные цены и скидка для животных из приютов, размер которой клиника выбирает сама.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {[
              [CalendarCheck, "Онлайн-запись", "Человек выбирает услугу и время, администратор подтверждает в один клик."],
              [Star, "Честные отзывы", "Отметка «подтверждённый визит», клиника может ответить. Критику не удаляем."],
              [Stethoscope, "Приюты как партнёры", "Счета за лечение подопечных попадают в отчёты сборов, их видят доноры."],
              [BadgeCheck, "Уровень доверия", "Лицензия, выезд, сверка цен по чекам и отзывы: 4 отметки на странице."],
            ].map(([I, t, d]) => {
              const Ico = I as typeof Star;
              return (
                <div key={String(t)} className="card p-6">
                  <Ico className="size-6 text-clay" />
                  <p className="mt-4 font-bold">{String(t)}</p>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-500">{String(d)}</p>
                </div>
              );
            })}
          </div>
          <p className="mt-6 text-[14px] text-ink-500"><Link href="/vets" className="font-bold text-clay">Посмотреть, как выглядят клиники в каталоге →</Link></p>
        </div>
        <div className="card h-fit p-6 sm:p-8">
          <p className="font-display text-[32px] font-semibold text-pine">Подключить клинику</p>
          <p className="mt-1 mb-6 text-[13.5px] text-ink-500">Бесплатно. Клиника не может купить место выше в списке.</p>
          <ClinicForm />
        </div>
      </section>
    </>
  );
}
