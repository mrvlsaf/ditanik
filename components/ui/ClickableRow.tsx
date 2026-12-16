"use client";

import type { ReactNode } from "react";

import { useNavigateWithLoader } from "@/components/ui/useNavigateWithLoader";

/** Anything inside the row that already does its own thing when clicked. */
const INTERACTIVE =
  'a, button, input, select, textarea, label, summary, dialog, [role="menu"], [role="dialog"], [data-row-ignore]';

/**
 * A table row that opens `href` when clicked anywhere, with the app-wide loader.
 * Links, buttons, menus and dialogs inside the row keep their own behaviour.
 */
export function ClickableRow({
  href,
  className = "",
  children,
}: Readonly<{
  href: string;
  className?: string;
  children: ReactNode;
}>) {
  const navigate = useNavigateWithLoader();

  return (
    <tr
      className={`cursor-pointer ${className}`}
      onClick={(event) => {
        const target = event.target as Element;
        // Portalled menus and dialogs still bubble through React; skip anything outside this row's DOM.
        if (!event.currentTarget.contains(target) || target.closest(INTERACTIVE)) {
          return;
        }
        // Do not hijack a text selection (for copying an LPO number, say).
        if (window.getSelection()?.toString()) {
          return;
        }
        navigate(href);
      }}
    >
      {children}
    </tr>
  );
}
