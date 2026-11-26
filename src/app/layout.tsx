import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Doulos", template: "%s · Doulos" },
  description: "Acompanhamento de discipulado: devocional diário, sequência e pedidos de oração.",
  icons: { icon: "/logo.svg" },
};

export const viewport: Viewport = { themeColor: "#3b2f8f" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} ${geistMono.variable} h-full bg-background font-sans antialiased`}>
      <body className="flex min-h-full flex-col bg-muted/40">{children}</body>
    </html>
  );
}
