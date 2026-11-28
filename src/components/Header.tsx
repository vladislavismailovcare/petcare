"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import { Menu, X, Search, BookOpen, HandHeart, House, PawPrint, Users, UserRound } from "lucide-react";
import { Logo } from "./Logo";
import { LANG_COOKIE, t, type Lang } from "@/lib/i18n";

export const NAV = [
  { href: "/pets", label: "Взять домой" },
  { href: "/shelters", label: "Приюты" },
  { href: "/vets", label: "Ветклиники" },
  { href: "/help", label: "Нужна помощь" },
  { href: "/donate", label: "Сборы" },
  { href: "/volunteer", label: "Волонтёрство" },
  { href: "/care", label: "Знания" },
];

/** Второстепенные разделы: в мобильном меню идут плиткой под основными */
const MORE = [
  { href: "/community", label: "Сообщество" },
  { href: "/street", label: "Бездомные рядом · ОСВВ" },
  { href: "/lost", label: "Потерялся / Нашёл" },
  { href: "/animals", label: "Все животные" },
  { href: "/events", label: "Выставки и события" },
  { href: "/ready", label: "Готов ли я к питомцу?" },
  { href: "/trust", label: "Как мы проверяем" },
  { href: "/track", label: "Статус по номеру" },
  { href: "/for-shelters", label: "Для приютов и клиник" },
];

export function Header({ account, lang = "ru" }: { account?: { name: string; href: string } | null; lang?: Lang }) {
  const path = usePathname();
  const L = (x: string) => t(lang, x);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // пока меню открыто: страница под ним зафиксирована (надёжно и на Android, и на iOS), нижнее меню скрыто
  useEffect(() => {
    if (!open) return;
    const y = window.scrollY;
    const b = document.body.style;
    const prev = { position: b.position, top: b.top, width: b.width, overflow: b.overflow };
    Object.assign(b, { position: "fixed", top: `-${y}px`, width: "100%", overflow: "hidden" });
    document.documentElement.dataset.menu = "open";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => {
      Object.assign(b, prev);
      delete document.documentElement.dataset.menu;
      window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
      window.removeEventListener("keydown", esc);
    };
  }, [open]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const active = (href: string) => path === href || path.startsWith(href + "/");

  return (
    <header className={clsx("no-print sticky top-0 z-40 transition-[background-color,box-shadow] duration-500", scrolled ? "bg-ivory/85 shadow-[0_1px_0_rgb(27_27_24/0.06)] backdrop-blur-xl" : "bg-ivory")}>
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
              {L(n.label)}
              {active(n.href) && <span className="absolute inset-x-3 -bottom-0.5 h-[2px] rounded-full bg-clay" />}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/track" className="hidden size-10 place-items-center rounded-full text-ink-700 ring-1 ring-ink/10 transition hover:bg-white sm:grid" title={L("Проверить статус по номеру")}>
            <Search className="size-4" />
          </Link>
          <LangSwitch lang={lang} className="hidden sm:flex" />
          {account ? (
            <Link href={account.href} className="btn-dark hidden !px-5 !py-2.5 !text-[13.5px] sm:inline-flex"><UserRound className="size-4" /> {account.name}</Link>
          ) : (
            <>
              <Link href="/login" className="hidden size-10 place-items-center rounded-full text-ink-700 ring-1 ring-ink/10 transition hover:bg-white sm:grid" title="Войти или зарегистрироваться" aria-label="Войти">
                <UserRound className="size-4" />
              </Link>
              <Link href="/ready" className="btn-dark hidden !px-5 !py-2.5 !text-[13.5px] 2xl:inline-flex">{L("Готов ли я к питомцу?")}</Link>
            </>
          )}
          <button onClick={() => setOpen((v) => !v)} className="grid size-11 place-items-center rounded-full ring-1 ring-ink/10 xl:hidden" aria-label={L("Меню")} aria-expanded={open}>
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {mounted && createPortal(
        <div className={clsx("no-print fixed inset-0 z-[60] xl:hidden", !open && "pointer-events-none")} aria-hidden={!open}>
          <button
            type="button" tabIndex={-1} aria-label="Закрыть меню" onClick={() => setOpen(false)}
            className={clsx("absolute inset-0 bg-pine-950/45 transition-opacity duration-300", open ? "opacity-100" : "opacity-0")}
          />
          <div
            role="dialog" aria-modal="true" aria-label="Меню" inert={!open}
            className={clsx(
              "absolute top-0 right-0 bottom-0 flex w-[min(84vw,360px)] flex-col bg-ivory shadow-lift transition-transform duration-300 ease-[var(--ease-spring)]",
              open ? "translate-x-0" : "translate-x-full",
            )}
          >
            <div className="flex h-[56px] shrink-0 items-center justify-between border-b border-ink/5 px-5">
              <span className="eyebrow text-ink-400">{L("Разделы")}</span><LangSwitch lang={lang} />
              <button onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-full ring-1 ring-ink/10" aria-label="Закрыть меню"><X className="size-5" /></button>
            </div>
            <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-2" aria-label="Все разделы">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className={clsx("font-display block rounded-xl px-3 py-[5px] text-[20px] leading-tight font-semibold", active(n.href) ? "bg-pine/[0.06] text-clay" : "text-pine")}>
                  {L(n.label)}
                </Link>
              ))}
              <div className="mx-3 my-1.5 h-px bg-ink/10" />
              {MORE.map((n) => (
                <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className={clsx("block rounded-xl px-3 py-[5px] text-[14.5px] font-semibold", active(n.href) ? "bg-pine/[0.06] text-clay" : "text-ink-700")}>
                  {L(n.label)}
                </Link>
              ))}
            </nav>
            <div className="shrink-0 border-t border-ink/5 px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
              <Link href={account ? account.href : "/login"} onClick={() => setOpen(false)} className="btn-dark w-full !py-3"><UserRound className="size-4" /> {account ? account.name : L("Войти или зарегистрироваться")}</Link>
            </div>
          </div>
        </div>,
        document.body,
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

export function BottomNav({ lang = "ru" }: { lang?: Lang }) {
  const path = usePathname();
  if (path.startsWith("/print") || path.startsWith("/admin") || path.startsWith("/cabinet")) return null;
  return (
    <nav className="bottom-nav no-print fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-40 rounded-full bg-pine/95 px-2 py-1.5 shadow-lift backdrop-blur-lg md:hidden" aria-label="Быстрая навигация">
      <ul className="grid grid-cols-5">
        {BOTTOM.map(({ href, label, icon: I }) => {
          const on = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} className={clsx("flex flex-col items-center gap-0.5 rounded-full py-1.5 text-[10.5px] font-semibold transition", on ? "text-brass-300" : "text-ivory/65")}>
                <I className="size-[19px]" strokeWidth={on ? 2.2 : 1.8} />
                {t(lang, label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function LangSwitch({ lang, className }: { lang: Lang; className?: string }) {
  const [cur, setCur] = useState(lang);
  useEffect(() => setCur(lang), [lang]);
  const pick = (k: Lang) => {
    if (k === cur) return;
    setCur(k);
    document.cookie = `${LANG_COOKIE}=${k}; path=/; max-age=31536000; samesite=lax`;
    window.location.reload();
  };
  return (
    <div role="group" aria-label="Язык · Тіл" className={clsx("items-center rounded-full p-0.5 ring-1 ring-ink/10", className ?? "flex")}>
      {([["ru", "РУС"], ["kk", "ҚАЗ"]] as const).map(([k, l]) => (
        <button key={k} type="button" onClick={() => pick(k)} aria-pressed={cur === k} className={clsx("rounded-full px-2.5 py-1.5 text-[11.5px] font-bold transition", cur === k ? "bg-pine text-ivory" : "text-ink-500 hover:text-pine")}>{l}</button>
      ))}
    </div>
  );
}
