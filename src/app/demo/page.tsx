import type { Metadata } from "next";
import { GuidedDemoPlayer } from "@/modules/guided-demo/GuidedDemoPlayer";

export const metadata: Metadata = {
  title: "Demonstração Guiada | Somi Fiscal",
  description:
    "Assista ou assuma o controle na demonstração guiada interativa do Somi Fiscal: transição 2025–2033, revisão IA vs. motor, split payment e conferência SHA-256.",
};

export default function GuidedDemoPage() {
  return <GuidedDemoPlayer fullViewport />;
}
