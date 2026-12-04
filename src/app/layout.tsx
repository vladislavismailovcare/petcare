import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";
import { Header, BottomNav } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Toaster } from "@/components/Toast";
import { currentUser } from "@/lib/auth";
import { unreadCount } from "@/lib/notify";
import { homeFor, isStaff } from "@/lib/roles";
import { getLang } from "@/lib/lang";
import { t } from "@/lib/i18n";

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
  description: "Платформа, которая объединяет приюты, волонтёров, будущих владельцев и благотворителей: усыновление, адресная помощь, прозрачные сборы и знания об ответственном уходе.",
  applicationName: "Pet Care",
};

export const viewport: Viewport = { themeColor: "#1f3d33", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const lang = await getLang();
  const unread = user?.role === "member" ? await unreadCount(user.id).catch(() => 0) : 0;
  const account = user ? { name: isStaff(user.role) ? t(lang, "Модерация") : user.role === "shelter" ? t(lang, "Кабинет приюта") : user.name.split(" ")[0], href: unread ? "/me#notifications" : homeFor(user.role), unread } : null;
  return (
    <html lang={lang} className={`${manrope.variable} ${cormorant.variable}`}>
      <body className="min-h-dvh font-sans">
        <Header account={account} lang={lang} />
        <main className="min-h-[60vh]">{children}</main>
        <Footer lang={lang} />
        <BottomNav lang={lang} />
        <Toaster />
      </body>
    </html>
  );
}
