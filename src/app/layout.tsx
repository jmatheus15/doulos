import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist_Mono, Literata } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

// Interface com personalidade e legível no celular; serifa de leitura só para o que é "palavra": versículo e reflexões.
const sans = Bricolage_Grotesque({ variable: "--font-sans", subsets: ["latin"] });
const serif = Literata({ variable: "--font-serif", subsets: ["latin"], style: ["normal", "italic"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Doulos", template: "%s · Doulos" },
  description: "Acompanhamento de discipulado: devocional diário, sequência e pedidos de oração.",
  icons: { icon: "/logo.svg", apple: "/icons/icon-192.png" },
  // iPhone: abre em tela cheia quando adicionado à tela de início (necessário para os lembretes, ADR 0019)
  appleWebApp: { capable: true, title: "Doulos", statusBarStyle: "default" },
};

// Cor da barra de status = fundo do cabeçalho; viewport-fit=cover libera env(safe-area-inset-*) para as abas (ADR 0024)
export const viewport: Viewport = { themeColor: "#f7f6fb", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${sans.variable} ${serif.variable} ${mono.variable} h-full bg-background font-sans antialiased`}>
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
