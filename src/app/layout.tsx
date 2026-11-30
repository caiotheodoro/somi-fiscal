import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Somi Fiscal — CBS/IBS 2025–2033",
  description:
    "Simulador da transição tributária brasileira de 2025 a 2033. O cálculo vem do motor determinístico contabench, com memória de cálculo citável, cobertura da conferência declarada e respostas gravadas de um modelo de linguagem comparadas ao motor.",
  applicationName: "Somi Fiscal",
};

export const viewport: Viewport = {
  themeColor: "#fffff5",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
