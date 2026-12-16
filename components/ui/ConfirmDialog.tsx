"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger",
  isPending = false,
  isLoading = false,
  confirmDisabled = false,
  details = [],
  warning = null,
  error = null,
  onCancel,
  onConfirm,
}: Readonly<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "default";
  isPending?: boolean;
  /** Still working out what the action affects; confirming is off until it is known. */
  isLoading?: boolean;
  /** Keeps Confirm off without showing the checking note, for example after a failed lookup. */
  confirmDisabled?: boolean;
  /** Lines listing what the action changes, shown as a list under the description. */
  details?: readonly string[];
  /** A stronger note shown after the list. */
  warning?: string | null;
  error?: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}>) {
  const titleId = useId();
  const descriptionId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cancelRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isPending) {
        onCancel();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, isPending, onCancel]);

  if (!open || typeof document === "undefined") {
    return null;
  }

  const confirmClass =
    tone === "danger" ? "btn-danger" : "btn-primary";

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Dismiss dialog"
        className="absolute inset-0 bg-black/40"
        disabled={isPending}
        onClick={() => {
          if (!isPending) {
            onCancel();
          }
        }}
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xl"
      >
        <h2
          id={titleId}
          className="text-base font-semibold tracking-tight text-zinc-900"
        >
          {title}
        </h2>
        <p id={descriptionId} className="mt-2 text-sm leading-relaxed text-zinc-600">
          {description}
        </p>
        {isLoading ? (
          <p className="mt-3 text-sm text-zinc-500" role="status">
            Checking what this will delete…
          </p>
        ) : null}
        {details.length > 0 ? (
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-zinc-700">
            {details.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : null}
        {warning ? (
          <p
            className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm leading-relaxed text-red-800"
            role="alert"
          >
            {warning}
          </p>
        ) : null}
        {error ? (
          <p className="mt-3 text-sm text-red-700" role="alert">
            {error}
          </p>
        ) : null}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            disabled={isPending}
            onClick={onCancel}
            className="btn-secondary"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={isPending || isLoading || confirmDisabled}
            onClick={onConfirm}
            className={`${confirmClass} disabled:opacity-60`}
          >
            {isPending ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
