import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";
import { Logo } from "./Logo";
import { InstallApp } from "./InstallApp";
import { t, type Lang } from "@/lib/i18n";

const COLS = [
  { title: "Действовать", links: [["/pets", "Взять питомца"], ["/help", "Помочь вещами"], ["/donate", "Поддержать сбор"], ["/volunteer", "Стать волонтёром"], ["/shop", "Одежда и игрушки партнёров"], ["/path", "Путь помощи от начала до конца"]] },
  { title: "Знать", links: [["/ready", "Симулятор владельца"], ["/care", "Гайды по уходу"], ["/animals", "Все животные: корм и уход"], ["/vets", "Ветклиники"], ["/street", "Бездомные рядом · ОСВВ"], ["/lost", "Потерялся / Нашёл"], ["/stories", "Трогательные истории"], ["/events", "Мероприятия"], ["/shows", "Выставки с голосованием"], ["/community", "Сообщество"], ["/shelters", "Реестр приютов"]] },
  { title: "Доверие", links: [["/trust", "Как мы проверяем"], ["/track", "Статус по номеру"], ["/install", "Установить приложение"], ["/research", "Исследование"], ["/ui-kit", "UI Kit"], ["/for-shelters", "Для приютов и клиник"], ["/login", "Вход и регистрация"]] },
];

export function Footer({ lang = "ru" }: { lang?: Lang }) {
  const L = (x: string) => t(lang, x);
  return (
    <footer className="no-print grain mt-24 bg-pine-900 pb-28 text-ivory md:pb-0">
      <div className="container-x grid gap-12 py-16 lg:grid-cols-[1.3fr_2fr]">
        <div>
          <Logo tone="light" />
          <p className="font-display mt-6 max-w-sm text-[28px] leading-tight text-ivory/90">
            {L("Каждый след")} <span className="italic text-brass-300">{L("ведёт домой.")}</span>
          </p>
          <div className="mt-6 flex flex-wrap gap-2 text-[12px] text-ivory/60">
            <span className="chip bg-ivory/5 text-ivory/70 ring-1 ring-ivory/10"><ShieldCheck className="size-3.5" /> {L("Приюты проверены вручную")}</span>
            <span className="chip bg-ivory/5 text-ivory/70 ring-1 ring-ivory/10"><Lock className="size-3.5" /> {L("Данные по Закону РК о персональных данных")}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {COLS.map((c) => (
            <div key={L(c.title)}>
              <p className="eyebrow mb-4 text-brass-300">{L(c.title)}</p>
              <ul className="space-y-2.5">
                {c.links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="text-[14.5px] text-ivory/75 transition hover:text-ivory">{L(label)}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="container-x">
        <div className="grid gap-6 rounded-4xl bg-ivory/[0.06] p-6 ring-1 ring-ivory/10 sm:p-8 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="eyebrow text-brass-300">{L("Приложение")}</p>
            <p className="font-display mt-2 text-[30px] leading-tight text-ivory">{L("Pet Care на главном экране телефона")}</p>
            <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-ivory/65">{L("Без магазина приложений: иконка, полный экран, быстрый доступ к питомцам, сборам и статусу по номеру. Работает на iPhone, Android и компьютере.")}</p>
          </div>
          <InstallApp />
        </div>
      </div>
      <div className="container-x mt-10 flex flex-col gap-2 border-t border-ivory/10 py-6 text-[12.5px] text-ivory/45 sm:flex-row sm:justify-between">
        <span>{L("© 2026 Pet Care · Designthon · команда Aureon")}</span>
        <span>{L("Карточки с меткой «Пример» — демо-данные для показа платформы")}</span>
      </div>
    </footer>
  );
}
