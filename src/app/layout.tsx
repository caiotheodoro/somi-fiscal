import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://somi-fiscal.vercel.app"),
  title: "Somi Fiscal | Reforma tributária brasileira 2025 a 2033",
  description:
    "Motor determinístico em Decimal para a transição CBS/IBS (2025 a 2033), com aritmética comparada à calculadora open-source da Receita Federal, árvore de prova citável e auditoria gravada contra modelos de linguagem.",
  applicationName: "Somi Fiscal",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/brand/icons/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/icons/favicon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/brand/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "Somi Fiscal | Reforma tributária sem alucinação",
    description:
      "Simulador determinístico 2025 a 2033 com aritmética comparada em 9.897 vetores contra a calculadora open-source da Receita Federal, árvore de prova por artigo de lei e duelo gravado contra LLMs.",
    url: "https://somi-fiscal.vercel.app",
    siteName: "Somi Fiscal",
    locale: "pt_BR",
    type: "website",
    images: [
      {
        url: "/og-somi-fiscal.png",
        width: 1200,
        height: 630,
        alt: "Somi Fiscal — Simulador determinístico da Reforma Tributária 2025 a 2033",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Somi Fiscal | Reforma tributária sem alucinação",
    description:
      "Motor determinístico para a transição CBS/IBS no Brasil (2025 a 2033), com prova por artigo de lei e comparação real contra modelos de linguagem.",
    images: ["/og-somi-fiscal.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className="sodium">{children}</body>
    </html>
  );
}
