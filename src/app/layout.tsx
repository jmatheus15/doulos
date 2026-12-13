import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Bricolage_Grotesque, Geist_Mono, Literata } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { TEXT_SIZE_CLASS, TEXT_SIZE_COOKIE, THEME_COLORS, THEME_COOKIE, parseTextSize, parseTheme } from "@/lib/theme";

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

const theme = async () => parseTheme((await cookies()).get(THEME_COOKIE)?.value);

// Cor da barra de status = fundo do cabeçalho, no tema em uso (ADR 0036); viewport-fit=cover libera env(safe-area-inset-*) para as abas (ADR 0024)
export async function generateViewport(): Promise<Viewport> {
  const t = await theme();
  const themeColor =
    t === "system"
      ? [
          { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
          { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
        ]
      : THEME_COLORS[t];
  return { themeColor, viewportFit: "cover" };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const t = await theme();
  const large = parseTextSize((await cookies()).get(TEXT_SIZE_COOKIE)?.value) === "large";
  return (
    <html
      lang="pt-BR"
      className={`${sans.variable} ${serif.variable} ${mono.variable} ${t === "system" ? "" : t} ${large ? TEXT_SIZE_CLASS : ""} h-full bg-background font-sans antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
