/** Everything that deleting an LPO removes or changes, counted before it happens. */
export type LpoDeleteImpact = {
  quotations: number;
  taxInvoices: number;
  deliveryNotes: number;
  /** Converted PDFs among those documents. */
  documentPdfs: number;
  lineItems: number;
  fabricRequirements: number;
  dateChanges: number;
  notifications: number;
  variances: number;
  /** Fabric movements that stay in the ledger but lose their link to this LPO. */
  linkedMovements: number;
  hasOriginalFile: boolean;
  hasProductionFile: boolean;
};

export type LpoDeleteWording = {
  description: string;
  details: string[];
  warning: string | null;
};

function count(n: number, singular: string, plural = `${singular}s`): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

function joinWords(parts: string[]): string {
  if (parts.length <= 1) {
    return parts.join("");
  }
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

export function describeLpoDelete(
  lpoNumber: string,
  impact: LpoDeleteImpact,
): LpoDeleteWording {
  const details: string[] = [];

  const documents: string[] = [];
  if (impact.quotations > 0) documents.push(count(impact.quotations, "quotation"));
  if (impact.taxInvoices > 0) documents.push(count(impact.taxInvoices, "tax invoice"));
  if (impact.deliveryNotes > 0) {
    documents.push(count(impact.deliveryNotes, "delivery note"));
  }
  if (documents.length > 0) {
    const pdfs =
      impact.documentPdfs > 0
        ? ` and ${count(impact.documentPdfs, "converted PDF")}`
        : "";
    details.push(
      `${joinWords(documents)}, with their Excel files${pdfs}. Their numbers are not used again.`,
    );
  }

  const files: string[] = [];
  if (impact.hasOriginalFile) files.push("the customer's LPO PDF");
  if (impact.hasProductionFile) files.push("the production PDF");
  if (files.length > 0) {
    details.push(`${joinWords(files)}, removed from storage.`);
  }

  const records: string[] = [];
  if (impact.lineItems > 0) records.push(count(impact.lineItems, "line item"));
  if (impact.fabricRequirements > 0) {
    records.push(
      count(
        impact.fabricRequirements,
        "expected-fabric entry",
        "expected-fabric entries",
      ),
    );
  }
  if (impact.dateChanges > 0) records.push(count(impact.dateChanges, "date change"));
  if (impact.notifications > 0) records.push(count(impact.notifications, "notification"));
  if (impact.variances > 0)
    records.push(count(impact.variances, "fabric variance record"));
  if (records.length > 0) {
    details.push(`${joinWords(records)}.`);
  }

  if (impact.linkedMovements > 0) {
    details.push(
      `Kept: ${count(impact.linkedMovements, "fabric movement")} stay in the fabric ledger, no longer linked to this LPO. Stock and manufacturer balances do not change.`,
    );
  }

  return {
    description: `This permanently deletes LPO ${lpoNumber} and everything below. This cannot be undone.`,
    details,
    warning:
      impact.taxInvoices > 0
        ? "This includes tax invoices, which are legal records. Check with your accountant before deleting invoices that were sent to a customer."
        : null,
  };
}
