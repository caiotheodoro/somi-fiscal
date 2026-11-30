import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Somi Fiscal — CBS/IBS 2025–2033",
  description: "Simulador determinístico da transição tributária brasileira com provas citáveis e comparação real entre IA e motor determinístico.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
