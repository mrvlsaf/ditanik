import { describe, expect, it } from "vitest";

import { describeDocumentDelete } from "@/modules/documents/domain/document-delete";
import {
  describeLpoDelete,
  type LpoDeleteImpact,
} from "@/modules/lpo/domain/lpo-delete-impact";

const EMPTY: LpoDeleteImpact = {
  quotations: 0,
  taxInvoices: 0,
  deliveryNotes: 0,
  documentPdfs: 0,
  lineItems: 0,
  fabricRequirements: 0,
  dateChanges: 0,
  notifications: 0,
  variances: 0,
  linkedMovements: 0,
  hasOriginalFile: false,
  hasProductionFile: false,
};

describe("describeDocumentDelete", () => {
  it("names the document and warns only for tax invoices", () => {
    const quote = describeDocumentDelete({
      typeKey: "QUOTATION",
      documentNumber: "ABC-QTN-26112026-01",
      hasPdf: false,
    });
    expect(quote.description).toContain("quotation ABC-QTN-26112026-01");
    expect(quote.warning).toBeNull();

    const invoice = describeDocumentDelete({
      typeKey: "TAX_INVOICE",
      documentNumber: "ABC-INV-26112026-01",
      hasPdf: true,
    });
    expect(invoice.warning).toContain("legal records");
    expect(invoice.details[0]).toContain("converted PDF");
  });

  it("says the number is not reused", () => {
    const wording = describeDocumentDelete({
      typeKey: "DELIVERY_NOTE",
      documentNumber: "ABC-DN-26112026-01",
      hasPdf: false,
    });
    expect(wording.details.join(" ")).toContain("not used again");
  });
});

describe("describeLpoDelete", () => {
  it("lists documents by type, files and records, and what is kept", () => {
    const wording = describeLpoDelete("LPO-1", {
      ...EMPTY,
      quotations: 2,
      taxInvoices: 1,
      deliveryNotes: 1,
      documentPdfs: 1,
      lineItems: 3,
      fabricRequirements: 1,
      dateChanges: 2,
      notifications: 1,
      variances: 1,
      linkedMovements: 4,
      hasOriginalFile: true,
      hasProductionFile: true,
    });
    const text = wording.details.join("\n");

    expect(wording.description).toContain("LPO LPO-1");
    expect(text).toContain("2 quotations, 1 tax invoice and 1 delivery note");
    expect(text).toContain("1 converted PDF");
    expect(text).toContain("the customer's LPO PDF and the production PDF");
    expect(text).toContain("3 line items");
    expect(text).toContain("1 expected-fabric entry");
    expect(text).toContain("1 fabric variance record");
    expect(text).toContain("4 fabric movements stay in the fabric ledger");
    expect(wording.warning).toContain("tax invoices");
  });

  it("has no warning and no document line when there are no documents", () => {
    const wording = describeLpoDelete("URGENT_1", { ...EMPTY, lineItems: 1 });
    expect(wording.warning).toBeNull();
    expect(wording.details).toEqual(["1 line item."]);
  });
});
