/** What the confirm box says before a generated document is deleted. */
export type DocumentDeleteWording = {
  description: string;
  details: string[];
  warning: string | null;
};

const TYPE_LABELS: Record<string, string> = {
  QUOTATION: "quotation",
  TAX_INVOICE: "tax invoice",
  DELIVERY_NOTE: "delivery note",
};

export function describeDocumentDelete(input: {
  typeKey: string;
  documentNumber: string;
  hasPdf: boolean;
}): DocumentDeleteWording {
  const label = TYPE_LABELS[input.typeKey] ?? "document";
  const details = [
    input.hasPdf
      ? `The ${label}'s Excel file and its converted PDF are removed from storage.`
      : `The ${label}'s Excel file is removed from storage.`,
    `Its number, ${input.documentNumber}, is not used again, so the numbering will have a gap.`,
  ];

  return {
    description: `This permanently deletes the ${label} ${input.documentNumber}. This cannot be undone.`,
    details,
    warning:
      input.typeKey === "TAX_INVOICE"
        ? "Tax invoices are legal records. Check with your accountant before deleting an invoice that was sent to a customer."
        : null,
  };
}
