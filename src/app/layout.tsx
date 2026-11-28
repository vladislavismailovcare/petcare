import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";
import { Header, BottomNav } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Toaster } from "@/components/Toast";
import { currentUser } from "@/lib/auth";
import { homeFor, isStaff } from "@/lib/roles";

const manrope = Manrope({ subsets: ["latin", "cyrillic"], variable: "--font-manrope", display: "swap" });
const cormorant = Cormorant_Garamond({
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Pet Care — от «хочу помочь» до действия", template: "%s · Pet Care" },
  description: "Платформа, которая объединяет приюты, волонтёров, будущих владельцев и благотворителей: усыновление, адресная помощь, прозрачные сборы и знания экспертов.",
  applicationName: "Pet Care",
};

export const viewport: Viewport = { themeColor: "#1f3d33", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const account = user ? { name: isStaff(user.role) ? "Модерация" : user.role === "shelter" ? "Кабинет приюта" : user.name.split(" ")[0], href: homeFor(user.role) } : null;
  return (
    <html lang="ru" className={`${manrope.variable} ${cormorant.variable}`}>
      <body className="min-h-dvh font-sans">
        <Header account={account} />
        <main className="min-h-[60vh]">{children}</main>
        <Footer />
        <BottomNav />
        <Toaster />
      </body>
    </html>
  );
}
