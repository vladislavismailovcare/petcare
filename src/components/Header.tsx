"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import { Menu, X, Search, BookOpen, ChevronDown, HandHeart, House, PawPrint, Users, UserRound } from "lucide-react";
import { Mark } from "./Logo";
import { LANG_COOKIE, t, type Lang } from "@/lib/i18n";

export const NAV = [
  { href: "/pets", label: "Взять домой" },
  { href: "/donate", label: "Сборы" },
  { href: "/help", label: "Нужды приютов" },
  { href: "/volunteer", label: "Волонтёрство" },
  { href: "/shelters", label: "Приюты" },
];

/** Второстепенные разделы: на компьютере — в меню «Ещё», в мобильном меню — списком под основными. Полный список — в подвале. */
const MORE = [
  { href: "/path", label: "Как работает помощь" },
  { href: "/stories", label: "Истории" },
  { href: "/events", label: "Мероприятия и выставки" },
  { href: "/shop", label: "Одежда и игрушки партнёров" },
  { href: "/lost", label: "Потерялся / Нашёл" },
  { href: "/vets", label: "Ветклиники" },
  { href: "/care", label: "Знания" },
  { href: "/track", label: "Статус по номеру" },
];

export function Header({ account, lang = "ru" }: { account?: { name: string; href: string; unread?: number } | null; lang?: Lang }) {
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
      <div className="container-x flex h-[64px] items-center justify-between gap-4">
        {/* в приложении большой логотип не нужен: знак — только кнопка «на главную», шапка остаётся для разделов */}
        <Link href="/" aria-label="Pet Care — на главную" className="grid size-11 shrink-0 place-items-center rounded-full transition hover:bg-white">
          <Mark className="size-8" />
        </Link>
        <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Основная навигация">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={clsx(
                "relative rounded-full px-3 py-2 text-[13.5px] font-semibold whitespace-nowrap transition",
                active(n.href) ? "text-clay-700" : "text-ink-700 hover:text-pine",
              )}
            >
              {L(n.label)}
              {active(n.href) && <span className="absolute inset-x-3 -bottom-0.5 h-[2px] rounded-full bg-clay" />}
            </Link>
          ))}
          <MoreMenu active={MORE.some((m) => active(m.href))} path={path} L={L} />
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/track" className="hidden size-10 place-items-center rounded-full text-ink-700 ring-1 ring-ink/10 transition hover:bg-white sm:grid" title={L("Проверить статус по номеру")}>
            <Search className="size-4" />
          </Link>
          <LangSwitch lang={lang} className="hidden sm:flex" />
          {account ? (
            <Link href={account.href} className="btn-dark relative hidden !px-5 !py-2.5 !text-[13.5px] sm:inline-flex" aria-label={account.unread ? `${account.name}: ${account.unread} новых уведомлений` : undefined}>
              <UserRound className="size-4" /> {account.name}
              {!!account.unread && <span className="absolute -top-1.5 -right-1.5 grid min-w-5 place-items-center rounded-full bg-clay px-1.5 text-[11px] leading-5 font-bold text-ivory ring-2 ring-ivory">{account.unread > 9 ? "9+" : account.unread}</span>}
            </Link>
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
              <Link href={account ? account.href : "/login"} onClick={() => setOpen(false)} className="btn-dark w-full !py-3"><UserRound className="size-4" /> {account ? account.name : L("Войти или зарегистрироваться")}{!!account?.unread && <span className="rounded-full bg-clay px-2 text-[11px] leading-5 font-bold text-ivory">{account.unread}</span>}</Link>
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
  { href: "/donate", label: "Помочь", icon: HandHeart },
  { href: "/volunteer", label: "Волонтёр", icon: Users },
  { href: "/stories", label: "Истории", icon: BookOpen },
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
                <I className="size-[19px]" />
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

function MoreMenu({ active, path, L }: { active: boolean; path: string; L: (x: string) => string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !(e.target as HTMLElement).closest("[data-more]")) setOpen(false); };
    window.addEventListener("click", close);
    window.addEventListener("keydown", close);
    return () => { window.removeEventListener("click", close); window.removeEventListener("keydown", close); };
  }, [open]);
  return (
    <div className="relative" data-more>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className={clsx("flex items-center gap-1 rounded-full px-3 py-2 text-[13.5px] font-semibold transition", active || open ? "text-clay-700" : "text-ink-700 hover:text-pine")}>
        {L("Ещё")} <ChevronDown className={clsx("size-4 transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute top-full right-0 mt-2 grid w-[520px] grid-cols-2 gap-x-2 rounded-3xl bg-paper p-3 shadow-lift ring-1 ring-ink/[0.06]">
          {MORE.map((m) => (
            <Link key={m.href} href={m.href} className={clsx("rounded-2xl px-3 py-2.5 text-[14px] font-semibold transition hover:bg-ivory", path === m.href || path.startsWith(m.href + "/") ? "text-clay-700" : "text-ink-700")}>{L(m.label)}</Link>
          ))}
        </div>
      )}
    </div>
  );
}
