import type { Metadata } from "next";
import { Bell, Smartphone, WifiOff, Zap } from "lucide-react";
import { PageHero } from "@/components/FilterBar";
import { InstallApp } from "@/components/InstallApp";
import { qrSvg, siteUrl } from "@/lib/qr";

export const metadata: Metadata = { title: "Установить приложение" };

export default async function InstallPage() {
  const url = `${await siteUrl()}/install`;
  const qr = await qrSvg(url);
  return (
    <>
      <PageHero
        eyebrow="Приложение Pet Care"
        title={<>Pet Care на главном экране — <span className="italic font-medium text-clay">в один тап</span></>}
        text="Это то же приложение, что и сайт, только без адресной строки и с иконкой рядом с другими приложениями. Ничего не нужно скачивать из магазина: установка занимает 10 секунд и почти не занимает памяти."
        aside={
          <div className="card flex items-center gap-5 p-6">
            <div className="size-32 shrink-0 rounded-2xl bg-paper p-3 ring-1 ring-ink/10" dangerouslySetInnerHTML={{ __html: qr }} />
            <p className="text-[13.5px] leading-relaxed text-ink-700"><b className="block text-ink">Открыто на компьютере?</b>Наведите камеру телефона на код — откроется эта страница, и приложение можно будет установить на телефон.</p>
          </div>
        }
      >
        <div className="mt-8"><InstallApp variant="page" /></div>
      </PageHero>
      <section className="container-x mt-6">
        <InstallApp variant="steps" />
      </section>
      <section className="container-x mt-14 grid gap-4 md:grid-cols-4">
        {[
          [Smartphone, "Как приложение", "Открывается на весь экран, с иконкой Pet Care и быстрыми переходами: питомцы, сборы, статус."],
          [Zap, "Быстрее сайта", "Оформление и шрифты сохраняются на устройстве, страницы открываются сразу."],
          [WifiOff, "Без сети", "Страницы, которые вы уже открывали, доступны без интернета — удобно в приюте за городом."],
          [Bell, "Всегда последняя версия", "Обновляется само, вместе с сайтом. Магазин приложений не нужен."],
        ].map(([I, t, d]) => {
          const Ico = I as typeof Bell;
          return <div key={String(t)} className="card p-6"><Ico className="size-6 text-pine" /><p className="mt-4 font-bold">{String(t)}</p><p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-500">{String(d)}</p></div>;
        })}
      </section>
    </>
  );
}
