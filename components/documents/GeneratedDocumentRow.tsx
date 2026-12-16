"use client";

import Link from "next/link";
import { useActionState, useTransition } from "react";

import { useGlobalPending } from "@/components/app-shell/GlobalLoadingProvider";
import { ActionsMenu, type ActionsMenuItem } from "@/components/ui/ActionsMenu";
import { Chip } from "@/components/ui/Chip";
import { useConfirmDelete } from "@/components/ui/useConfirmDelete";
import { deleteGeneratedDocumentAction } from "@/modules/documents/application/delete-generated-document-action";
import { describeDocumentDelete } from "@/modules/documents/domain/document-delete";
import { documentTypeTone } from "@/modules/documents/domain/documents-filters";

import {
  convertDocumentToPdfAction,
  type ConvertDocumentToPdfActionState,
} from "@/modules/documents/application/convert-document-to-pdf-action";
import { fileUrl } from "@/lib/files/file-url";

const initialState: ConvertDocumentToPdfActionState = { ok: false, message: null };

export type GeneratedDocumentRowData = {
  id: string;
  documentNumber: string;
  /** Readable name, for example "Tax Invoice". */
  type: string;
  /** Stored type (QUOTATION, TAX_INVOICE, DELIVERY_NOTE); sets the chip colour. */
  typeKey?: string;
  generatedAtLabel: string;
  generatedByLabel: string;
  fileKey: string;
  pdfFileKey: string | null;
  /** Only shown in the Documents list (`columns="all"`). */
  clientName?: string | null;
  lpoNumber?: string | null;
};

/** One row of the generated-documents history table, with its own Convert to PDF action. */
export function GeneratedDocumentRow({
  lpoId,
  doc,
  columns = "lpo",
}: Readonly<{
  /** Null for independent documents (generated without an LPO). */
  lpoId: string | null;
  doc: GeneratedDocumentRowData;
  /** "lpo": the LPO page history table. "all": the Documents list (adds Client and LPO columns). */
  columns?: "lpo" | "all";
}>) {
  const [state, formAction, isPending] = useActionState(
    convertDocumentToPdfAction,
    initialState,
  );
  const [isStarting, startConvert] = useTransition();
  useGlobalPending(isPending || isStarting);

  const wording = describeDocumentDelete({
    typeKey: doc.typeKey ?? "",
    documentNumber: doc.documentNumber,
    hasPdf: Boolean(doc.pdfFileKey),
  });
  const {
    requestDelete,
    isPending: isDeleting,
    dialog,
  } = useConfirmDelete({
    title: `Delete ${doc.documentNumber}?`,
    description: wording.description,
    details: wording.details,
    warning: wording.warning,
    onDelete: () => deleteGeneratedDocumentAction(doc.id),
  });

  const pdfFileKey = state.ok ? (state.pdfFileKey ?? doc.pdfFileKey) : doc.pdfFileKey;

  function convertToPdf() {
    const formData = new FormData();
    formData.set("generatedDocumentId", doc.id);
    if (lpoId) {
      formData.set("lpoId", lpoId);
    }
    startConvert(() => formAction(formData));
  }

  const menuItems: ActionsMenuItem[] = [
    {
      kind: "link",
      id: "download",
      label: "Download Excel",
      href: fileUrl(doc.fileKey, true),
      download: true,
    },
  ];
  if (doc.typeKey === "QUOTATION") {
    menuItems.push({
      kind: "link",
      id: "edit",
      label: "Edit",
      href: `/documents/${doc.id}/edit`,
    });
  }
  if (pdfFileKey) {
    menuItems.push({
      kind: "link",
      id: "pdf",
      label: "Download PDF",
      href: fileUrl(pdfFileKey, true),
      download: true,
    });
  } else {
    menuItems.push({
      kind: "button",
      id: "convert",
      label: isPending || isStarting ? "Converting…" : "Convert to PDF",
      disabled: isPending || isStarting,
      onSelect: convertToPdf,
    });
  }
  menuItems.push({
    kind: "button",
    id: "delete",
    label: "Delete",
    tone: "danger",
    disabled: isDeleting,
    onSelect: requestDelete,
  });

  return (
    <tr className="border-t border-[var(--border)] align-top">
      <td
        data-label="Document number"
        className="px-4 py-3 font-mono text-[13px] font-bold text-[var(--foreground)]"
      >
        {doc.documentNumber}
      </td>
      <td data-label="Type" className="px-4 py-3">
        <Chip tone={documentTypeTone(doc.typeKey ?? "")}>{doc.type}</Chip>
      </td>
      {columns === "all" ? (
        <>
          <td data-label="Client" className="px-4 py-3">
            {doc.clientName ?? "—"}
          </td>
          <td data-label="LPO" className="px-4 py-3">
            {lpoId && doc.lpoNumber ? (
              <Link
                href={`/lpo/${lpoId}`}
                className="font-semibold text-[var(--brand)] hover:underline"
              >
                LPO {doc.lpoNumber}
              </Link>
            ) : (
              <span className="text-[var(--text-muted)]">Not linked</span>
            )}
          </td>
        </>
      ) : null}
      <td data-label="Created" className="px-4 py-3">
        {doc.generatedAtLabel}
        <span className="block text-xs text-[var(--text-muted)]">
          by {doc.generatedByLabel}
        </span>
      </td>
      <td data-label="Actions" data-row-ignore className="px-4 py-3">
        <ActionsMenu items={menuItems} label={`Actions for ${doc.documentNumber}`} />
        {dialog}
        {state.message && !state.ok ? (
          <p className="mt-1 text-xs text-[var(--danger)]" role="status">
            {state.message}
          </p>
        ) : null}
      </td>
    </tr>
  );
}
