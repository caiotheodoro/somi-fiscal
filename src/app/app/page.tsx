import type { Metadata } from "next";
import { PlatformApp } from "@/modules/platform/PlatformApp";

export const metadata: Metadata = {
  title: "Plataforma | Somi Fiscal",
  description:
    "Workspace interativo do Somi Fiscal: carteira de operações 2025 a 2033, fila de revisão fiscal modelo vs. motor, tesouraria de split payment e verificador SHA-256.",
};

export default function AppWorkspacePage() {
  return <PlatformApp />;
}
