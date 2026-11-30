/** @jsxRuntime automatic */
import type { ReactNode } from "react";

export type SkipLinkProps = {
  /** id of the main landmark, without "#". The target needs tabIndex={-1}. */
  targetId?: string;
  children?: ReactNode;
};

export const MAIN_CONTENT_ID = "conteudo-principal";

/**
 * First focusable element of the page. Server-renderable (plain anchor).
 *
 *   <body className="a11y-scope">
 *     <SkipLink />
 *     <header>…</header>
 *     <main id={MAIN_CONTENT_ID} tabIndex={-1}>…</main>
 */
export function SkipLink({ targetId = MAIN_CONTENT_ID, children }: SkipLinkProps) {
  return (
    <a className="a11y-skip-link" href={`#${targetId}`}>
      {children ?? "Pular para o conteúdo principal"}
    </a>
  );
}
