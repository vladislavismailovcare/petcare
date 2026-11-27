"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { Menu, X, Search, BookOpen, HandHeart, House, PawPrint, Users } from "lucide-react";
import { Logo } from "./Logo";

export const NAV = [
  { href: "/pets", label: "Взять домой" },
  { href: "/shelters", label: "Приюты" },
  { href: "/help", label: "Нужна помощь" },
  { href: "/donate", label: "Сборы" },
  { href: "/volunteer", label: "Волонтёрство" },
  { href: "/care", label: "Знания" },
  { href: "/community", label: "Сообщество" },
];

export function Header({ staff }: { staff?: { name: string; href: string } | null }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const active = (href: string) => path === href || path.startsWith(href + "/");

  return (
    <header className={clsx("no-print sticky top-0 z-40 transition-all duration-500", scrolled ? "bg-ivory/85 shadow-[0_1px_0_rgb(27_27_24/0.06)] backdrop-blur-xl" : "bg-ivory")}>
      <div className="container-x flex h-[72px] items-center justify-between gap-4">
        <Link href="/" aria-label="Pet Care — на главную">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Основная навигация">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={clsx(
                "relative rounded-full px-3 py-2 text-[13.5px] font-semibold whitespace-nowrap transition",
                active(n.href) ? "text-clay" : "text-ink-700 hover:text-pine",
              )}
            >
              {n.label}
              {active(n.href) && <span className="absolute inset-x-3 -bottom-0.5 h-[2px] rounded-full bg-clay" />}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/track" className="hidden size-10 place-items-center rounded-full text-ink-700 ring-1 ring-ink/10 transition hover:bg-white sm:grid" title="Проверить статус по номеру">
            <Search className="size-4" />
          </Link>
          {staff ? (
            <Link href={staff.href} className="btn-dark hidden !px-5 !py-2.5 !text-[13.5px] sm:inline-flex">{staff.name}</Link>
          ) : (
            <Link href="/ready" className="btn-dark hidden !px-5 !py-2.5 !text-[13.5px] sm:inline-flex">Готов ли я к питомцу?</Link>
          )}
          <button onClick={() => setOpen((v) => !v)} className="grid size-11 place-items-center rounded-full ring-1 ring-ink/10 xl:hidden" aria-label="Меню" aria-expanded={open}>
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-ink/5 bg-ivory xl:hidden">
          <nav className="container-x grid gap-1 py-4">
            {[...NAV, { href: "/ready", label: "Готов ли я к питомцу?" }, { href: "/trust", label: "Как мы проверяем" }, { href: "/track", label: "Статус по номеру" }, { href: "/for-shelters", label: "Для приютов" }].map((n) => (
              <Link key={n.href} href={n.href} className={clsx("font-display rounded-2xl px-3 py-2.5 text-[26px] font-semibold", active(n.href) ? "text-clay" : "text-pine")}>
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}

const BOTTOM = [
  { href: "/", label: "Главная", icon: House },
  { href: "/pets", label: "Питомцы", icon: PawPrint },
  { href: "/help", label: "Помочь", icon: HandHeart },
  { href: "/volunteer", label: "Волонтёр", icon: Users },
  { href: "/care", label: "Знания", icon: BookOpen },
];

export function BottomNav() {
  const path = usePathname();
  if (path.startsWith("/print") || path.startsWith("/admin") || path.startsWith("/cabinet")) return null;
  return (
    <nav className="no-print fixed inset-x-3 bottom-3 z-40 rounded-full bg-pine/95 px-2 py-1.5 shadow-lift backdrop-blur-lg md:hidden" aria-label="Быстрая навигация">
      <ul className="grid grid-cols-5">
        {BOTTOM.map(({ href, label, icon: I }) => {
          const on = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} className={clsx("flex flex-col items-center gap-0.5 rounded-full py-1.5 text-[10.5px] font-semibold transition", on ? "text-brass-300" : "text-ivory/65")}>
                <I className="size-[19px]" strokeWidth={on ? 2.2 : 1.8} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
