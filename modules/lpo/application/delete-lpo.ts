import { DocumentType } from "@prisma/client";

import { DB_TRANSACTION_OPTIONS, prisma } from "@/lib/db";
import { deleteStoredFiles } from "@/modules/files/application/delete-stored-files";
import type { LpoDeleteImpact } from "@/modules/lpo/domain/lpo-delete-impact";

/** Counts what deleting this LPO would remove, for the confirm box. */
export async function getLpoDeleteImpact(lpoId: string): Promise<{
  lpoNumber: string;
  impact: LpoDeleteImpact;
}> {
  const lpo = await prisma.lpo.findUnique({
    where: { id: lpoId },
    select: {
      lpoNumber: true,
      originalFileKey: true,
      productionFileKey: true,
      _count: {
        select: {
          lineItems: true,
          fabricRequirements: true,
          dateChanges: true,
          notifications: true,
          movements: true,
          variances: true,
        },
      },
    },
  });
  if (!lpo) {
    throw new Error("LPO not found.");
  }

  const documents = await prisma.generatedDocument.findMany({
    where: { lpoId },
    select: { type: true, pdfFileKey: true },
  });
  const of = (type: DocumentType) => documents.filter((d) => d.type === type).length;

  return {
    lpoNumber: lpo.lpoNumber,
    impact: {
      quotations: of(DocumentType.QUOTATION),
      taxInvoices: of(DocumentType.TAX_INVOICE),
      deliveryNotes: of(DocumentType.DELIVERY_NOTE),
      documentPdfs: documents.filter((d) => d.pdfFileKey).length,
      lineItems: lpo._count.lineItems,
      fabricRequirements: lpo._count.fabricRequirements,
      dateChanges: lpo._count.dateChanges,
      notifications: lpo._count.notifications,
      variances: lpo._count.variances,
      linkedMovements: lpo._count.movements,
      hasOriginalFile: Boolean(lpo.originalFileKey),
      hasProductionFile: Boolean(lpo.productionFileKey),
    },
  };
}

/**
 * Deletes an LPO together with its generated documents and stored files. Fabric
 * movements stay in the ledger, unlinked; variance records for the LPO are removed.
 */
export async function deleteLpo(input: { lpoId: string; actorUserId: string }) {
  const existing = await prisma.lpo.findUnique({
    where: { id: input.lpoId },
    select: {
      id: true,
      lpoNumber: true,
      nickname: true,
      originalFileKey: true,
      productionFileKey: true,
    },
  });
  if (!existing) {
    throw new Error("LPO not found.");
  }

  const documents = await prisma.generatedDocument.findMany({
    where: { lpoId: input.lpoId },
    select: { documentNumber: true, fileKey: true, pdfFileKey: true },
  });

  await prisma.$transaction(async (tx) => {
    await tx.generatedDocument.deleteMany({ where: { lpoId: input.lpoId } });
    await tx.fabricMovement.updateMany({
      where: { lpoId: input.lpoId },
      data: { lpoId: null },
    });
    await tx.fabricVariance.deleteMany({ where: { lpoId: input.lpoId } });
    await tx.lpo.delete({ where: { id: input.lpoId } });

    await tx.auditLog.create({
      data: {
        entityType: "Lpo",
        entityId: existing.id,
        action: "LPO_DELETED",
        actorId: input.actorUserId,
        payload: {
          lpoNumber: existing.lpoNumber,
          nickname: existing.nickname,
          deletedDocuments: documents.map((d) => d.documentNumber),
        },
      },
    });
  }, DB_TRANSACTION_OPTIONS);

  await deleteStoredFiles([
    existing.originalFileKey,
    existing.productionFileKey,
    ...documents.flatMap((d) => [d.fileKey, d.pdfFileKey]),
  ]);

  return existing;
}
