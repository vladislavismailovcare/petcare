import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pet Care — помощь животным",
    short_name: "Pet Care",
    description: "Приюты, питомцы, сборы с отчётами, волонтёрство и мероприятия в Казахстане.",
    id: "/",
    start_url: "/?source=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f7f2ea",
    theme_color: "#1f3d33",
    lang: "ru",
    categories: ["lifestyle", "social"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Взять домой", url: "/pets", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Сборы", url: "/donate", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Проверить статус", url: "/track", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
