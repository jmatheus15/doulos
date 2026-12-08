import type { MetadataRoute } from "next";

/** Torna o Doulos instalável (PWA). No iPhone, só app instalado recebe lembretes (ADR 0019). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Doulos",
    short_name: "Doulos",
    description: "Devocional diário, sequência e pedidos de oração do seu grupo de discipulado.",
    lang: "pt-BR",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f7f6fb",
    theme_color: "#f7f6fb",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
