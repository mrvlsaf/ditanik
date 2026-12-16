"use client";

import { useState } from "react";

import { DocumentViewer } from "@/components/documents/DocumentViewer";
import { ActionsMenu, type ActionsMenuItem } from "@/components/ui/ActionsMenu";
import { useConfirmDelete } from "@/components/ui/useConfirmDelete";
import {
  deleteLpoAction,
  getLpoDeleteImpactAction,
} from "@/modules/lpo/application/delete-lpo-action";
import { fileUrl } from "@/lib/files/file-url";

export function LpoActionsMenu({
  lpoId,
  lpoNumber,
  fileKey,
  fileName,
  redirectTo,
  includeDocumentActions = true,
}: Readonly<{
  lpoId: string;
  lpoNumber: string;
  /** Null for an urgent LPO created without the customer's PDF. */
  fileKey: string | null;
  fileName: string | null;
  redirectTo?: string;
  /** When false, only Delete stays in the ⋮ menu (detail page shows View/Download inline). */
  includeDocumentActions?: boolean;
}>) {
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const { requestDelete, isPending, dialog } = useConfirmDelete({
    title: `Delete LPO ${lpoNumber}?`,
    description:
      "This permanently deletes the LPO and everything linked to it. This cannot be undone.",
    loadImpact: () => getLpoDeleteImpactAction(lpoId),
    onDelete: () => deleteLpoAction(lpoId),
    redirectTo,
  });

  const items: ActionsMenuItem[] = [];

  if (includeDocumentActions && fileKey && fileName) {
    items.push(
      {
        kind: "button",
        id: "view",
        label: "View LPO PDF",
        onSelect: () => setIsViewerOpen(true),
      },
      {
        kind: "link",
        id: "download",
        label: "Download LPO PDF",
        href: fileUrl(fileKey, true),
        download: true,
      },
    );
  }

  items.push({
    kind: "link",
    id: "edit",
    label: "Edit details",
    href: `/lpo/${lpoId}/edit`,
  });

  items.push({
    kind: "button",
    id: "delete",
    label: "Delete",
    tone: "danger",
    disabled: isPending,
    onSelect: requestDelete,
  });

  return (
    <>
      <ActionsMenu items={items} label={`Actions for LPO ${lpoNumber}`} />
      {dialog}
      {includeDocumentActions && fileKey && fileName && isViewerOpen ? (
        <DocumentViewer
          fileUrl={fileUrl(fileKey)}
          title={fileName}
          onClose={() => setIsViewerOpen(false)}
        />
      ) : null}
    </>
  );
}
