"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition } from "react";

import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

type DeleteResult = { ok: true } | { ok: false; message: string };

/** What a delete will affect, worked out when the confirm box opens. */
export type DeleteImpact =
  | { ok: true; description: string; details: string[]; warning: string | null }
  | { ok: false; message: string };

/**
 * Shared confirm → delete → refresh/redirect flow for action menus.
 * Renders a ConfirmDialog; call `requestDelete()` from the menu item.
 */
export function useConfirmDelete({
  title,
  description,
  details = [],
  warning = null,
  confirmLabel = "Delete",
  loadImpact,
  onDelete,
  redirectTo,
}: {
  title: string;
  description: string;
  /** Lines listing what is deleted, when known up front. */
  details?: string[];
  warning?: string | null;
  confirmLabel?: string;
  /** Looks up what the delete affects each time the box opens; replaces the fixed text. */
  loadImpact?: () => Promise<DeleteImpact>;
  onDelete: () => Promise<DeleteResult>;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [impact, setImpact] = useState<Extract<DeleteImpact, { ok: true }> | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPending, startTransition] = useTransition();

  const requestDelete = useCallback(() => {
    setError(null);
    setImpact(null);
    setOpen(true);
    if (!loadImpact) {
      return;
    }
    setIsLoading(true);
    loadImpact()
      .then((result) => {
        if (result.ok) {
          setImpact(result);
        } else {
          setError(result.message);
        }
      })
      .catch(() => setError("Could not check what this will delete."))
      .finally(() => setIsLoading(false));
  }, [loadImpact]);

  const onCancel = useCallback(() => {
    if (!isPending) {
      setOpen(false);
      setError(null);
    }
  }, [isPending]);

  const onConfirm = useCallback(() => {
    startTransition(async () => {
      const result = await onDelete();
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setOpen(false);
      if (redirectTo) {
        router.push(redirectTo);
      }
      router.refresh();
    });
  }, [onDelete, redirectTo, router]);

  const dialog = (
    <ConfirmDialog
      open={open}
      title={title}
      description={impact?.description ?? description}
      details={impact?.details ?? details}
      warning={impact ? impact.warning : warning}
      confirmLabel={confirmLabel}
      tone="danger"
      isPending={isPending}
      isLoading={isLoading}
      confirmDisabled={Boolean(loadImpact) && !impact}
      error={error}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );

  return { requestDelete, isPending, dialog };
}
