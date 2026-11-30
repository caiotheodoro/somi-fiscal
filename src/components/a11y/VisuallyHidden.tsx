/** @jsxRuntime automatic */
import type { ElementType, HTMLAttributes, ReactNode } from "react";

export type VisuallyHiddenProps = HTMLAttributes<HTMLElement> & {
  /** Element to render. Use "caption" inside tables, "legend" inside fieldsets. */
  as?: ElementType;
  children: ReactNode;
};

/**
 * Content that is read by assistive technology but not painted.
 * Prefer this over `aria-label` when the text is Portuguese prose: real text
 * is translated by browser translation tools and honours `lang`.
 * Requires `a11y.css` (class `.a11y-sr-only`).
 */
export function VisuallyHidden({ as, className, children, ...rest }: VisuallyHiddenProps) {
  const Tag: ElementType = as ?? "span";
  return (
    <Tag {...rest} className={className ? `a11y-sr-only ${className}` : "a11y-sr-only"}>
      {children}
    </Tag>
  );
}
