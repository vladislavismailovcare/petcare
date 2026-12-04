"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Download, Share, SquarePlus } from "lucide-react";
import clsx from "clsx";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type Platform = "ios" | "android" | "desktop";

let deferred: PromptEvent | null = null;
const listeners = new Set<() => void>();

function usePwa() {
  const [, force] = useState(0);
  const [installed, setInstalled] = useState(false);
  const [platform, setPlatform] = useState<Platform>("desktop");
  useEffect(() => {
    const ua = navigator.userAgent;
    setPlatform(/iphone|ipad|ipod/i.test(ua) || (ua.includes("Mac") && "ontouchend" in document) ? "ios" : /android/i.test(ua) ? "android" : "desktop");
    setInstalled(window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const onPrompt = (e: Event) => { e.preventDefault(); deferred = e as PromptEvent; listeners.forEach((l) => l()); };
    const onInstalled = () => { deferred = null; setInstalled(true); };
    const tick = () => force((x) => x + 1);
    listeners.add(tick);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { listeners.delete(tick); window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);
  const install = async () => {
    if (!deferred) return false;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    deferred = null;
    if (outcome === "accepted") setInstalled(true);
    return true;
  };
  return { installed, platform, install };
}

const STEPS: Record<Platform, { icon: typeof Share; text: string }[]> = {
  ios: [
    { icon: Share, text: "Откройте сайт в Safari и нажмите «Поделиться» внизу экрана" },
    { icon: SquarePlus, text: "Выберите «На экран „Домой“»" },
    { icon: Check, text: "Нажмите «Добавить» — иконка Pet Care появится рядом с другими приложениями" },
  ],
  android: [
    { icon: Download, text: "Нажмите «Установить приложение» или меню ⋮ в Chrome" },
    { icon: SquarePlus, text: "Выберите «Установить приложение» / «Добавить на главный экран»" },
    { icon: Check, text: "Подтвердите — Pet Care откроется без адресной строки, как обычное приложение" },
  ],
  desktop: [
    { icon: Download, text: "В Chrome или Edge нажмите значок установки справа в адресной строке" },
    { icon: SquarePlus, text: "Или меню ⋮ → «Сохранить и поделиться» → «Установить Pet Care»" },
    { icon: Check, text: "Приложение появится в меню «Пуск» или в Launchpad" },
  ],
};

/** Кнопка установки. В подвале — компактная, на странице /install — с инструкцией. */
export function InstallApp({ variant = "footer" }: { variant?: "footer" | "page" | "steps" }) {
  const { installed, platform, install } = usePwa();
  const [hint, setHint] = useState(false);
  const click = async () => { if (!(await install())) setHint(true); };

  if (variant === "footer")
    return (
      <div>
        {installed ? (
          <p className="inline-flex items-center gap-2 rounded-full bg-ivory/10 px-4 py-2.5 text-[13.5px] font-semibold text-ivory"><Check className="size-4 text-brass-300" /> Приложение установлено</p>
        ) : (
          <button onClick={click} className="inline-flex items-center gap-2 rounded-full bg-ivory px-5 py-3 text-[14px] font-bold text-pine transition hover:bg-brass-100">
            <Download className="size-4" /> Установить приложение
          </button>
        )}
        {hint && !installed && <p className="mt-3 max-w-xs text-[12.5px] leading-snug text-ivory/70">{STEPS[platform][0].text}, затем {STEPS[platform][1].text.toLowerCase()}.</p>}
        <Link href="/install" className="mt-3 block text-[13px] text-ivory/60 underline decoration-ivory/25 underline-offset-2 hover:text-ivory">Как установить на iPhone, Android и компьютер</Link>
      </div>
    );

  if (variant === "steps")
    return (
      <div className="grid gap-4 md:grid-cols-3">
        {(["ios", "android", "desktop"] as Platform[]).map((p) => (
          <div key={p} className={clsx("card p-6", p === platform && "ring-2 ring-pine/40")}>
            <p className="font-bold text-pine">{p === "ios" ? "iPhone и iPad" : p === "android" ? "Android" : "Компьютер"}{p === platform && <span className="ml-2 text-[12px] font-semibold text-brass-700">ваше устройство</span>}</p>
            <ol className="mt-4 space-y-3">
              {STEPS[p].map((s, i) => (
                <li key={i} className="flex gap-3 text-[13.5px] leading-snug text-ink-700">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ivory text-pine"><s.icon className="size-4" /></span>{s.text}
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    );

  return (
    <div>
      {installed ? (
        <p className="inline-flex items-center gap-2 rounded-full bg-pine-50 px-5 py-3 text-[15px] font-semibold text-pine"><Check className="size-5" /> Pet Care уже установлен на этом устройстве</p>
      ) : (
        <button onClick={click} className="btn-dark"><Download className="size-4" /> Установить приложение</button>
      )}
      {hint && !installed && <p className="mt-3 text-[13.5px] text-clay-700">Браузер не показал окно установки — воспользуйтесь шагами ниже для вашего устройства.</p>}
    </div>
  );
}
