import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";
import { Logo } from "./Logo";

const COLS = [
  { title: "Действовать", links: [["/pets", "Взять питомца"], ["/help", "Помочь вещами"], ["/donate", "Поддержать сбор"], ["/volunteer", "Стать волонтёром"]] },
  { title: "Знать", links: [["/ready", "Симулятор владельца"], ["/care", "Гайды экспертов"], ["/animals", "Все животные: корм и уход"], ["/vets", "Ветклиники"], ["/events", "Выставки и события"], ["/community", "Сообщество"], ["/shelters", "Реестр приютов"]] },
  { title: "Доверие", links: [["/trust", "Как мы проверяем"], ["/track", "Статус по номеру"], ["/for-shelters", "Для приютов и клиник"], ["/login", "Вход и регистрация"]] },
];

export function Footer() {
  return (
    <footer className="no-print grain mt-24 bg-pine-900 pb-28 text-ivory md:pb-0">
      <div className="container-x grid gap-12 py-16 lg:grid-cols-[1.3fr_2fr]">
        <div>
          <Logo tone="light" />
          <p className="font-display mt-6 max-w-sm text-[28px] leading-tight text-ivory/90">
            Каждый след <span className="italic text-brass-300">ведёт домой.</span>
          </p>
          <div className="mt-6 flex flex-wrap gap-2 text-[12px] text-ivory/60">
            <span className="chip bg-ivory/5 text-ivory/70 ring-1 ring-ivory/10"><ShieldCheck className="size-3.5" /> Приюты проверены вручную</span>
            <span className="chip bg-ivory/5 text-ivory/70 ring-1 ring-ivory/10"><Lock className="size-3.5" /> Данные по Закону РК о персональных данных</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {COLS.map((c) => (
            <div key={c.title}>
              <p className="eyebrow mb-4 text-brass-300">{c.title}</p>
              <ul className="space-y-2.5">
                {c.links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="text-[14.5px] text-ivory/75 transition hover:text-ivory">{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="container-x flex flex-col gap-2 border-t border-ivory/10 py-6 text-[12.5px] text-ivory/45 sm:flex-row sm:justify-between">
        <span>© 2026 Pet Care · Designthon · команда Aureon</span>
        <span>Демо-версия: приюты, животные и люди вымышлены</span>
      </div>
    </footer>
  );
}
