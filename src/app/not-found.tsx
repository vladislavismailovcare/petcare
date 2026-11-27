import Link from "next/link";
import { PetPortrait } from "@/components/PetPortrait";

export default function NotFound() {
  return (
    <section className="container-x grid min-h-[70vh] place-items-center py-16 text-center">
      <div>
        <div className="mx-auto w-40"><PetPortrait species="dog" coat={{ base: "#b98a5a", light: "#efdcc0", pattern: "blaze", ears: "flop" }} bandana="#c2603a" /></div>
        <h1 className="font-display mt-6 text-[56px] leading-none font-semibold text-pine">Здесь никого нет</h1>
        <p className="mt-3 text-ink-500">Похоже, страница переехала. Или этот питомец уже нашёл дом.</p>
        <Link href="/" className="btn-primary mt-8">На главную</Link>
      </div>
    </section>
  );
}
