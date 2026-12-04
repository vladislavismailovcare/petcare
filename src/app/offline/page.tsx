import type { Metadata } from "next";
import { WifiOff } from "lucide-react";

export const metadata: Metadata = { title: "Нет сети" };

export default function OfflinePage() {
  return (
    <div className="container-x grid min-h-[60vh] place-items-center py-16 text-center">
      <div className="max-w-md">
        <span className="mx-auto grid size-16 place-items-center rounded-3xl bg-linen text-pine"><WifiOff className="size-7" /></span>
        <h1 className="font-display mt-6 text-[40px] leading-tight font-semibold text-pine">Нет подключения к сети</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-700">Страницы, которые вы уже открывали, доступны без интернета. Сборы, статусы и анкеты обновятся, как только связь вернётся.</p>
      </div>
    </div>
  );
}
