import { prisma } from "@/lib/db";
import { deleteStoredFiles } from "@/modules/files/application/delete-stored-files";

/** Deletes a generated document and its stored files. Its number is not reused. */
export async function deleteGeneratedDocument(input: {
  documentId: string;
  actorUserId: string;
}) {
  const document = await prisma.generatedDocument.findUnique({
    where: { id: input.documentId },
    select: {
      id: true,
      type: true,
      documentNumber: true,
      lpoId: true,
      fileKey: true,
      pdfFileKey: true,
    },
  });
  if (!document) {
    throw new Error("Document not found.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.generatedDocument.delete({ where: { id: document.id } });
    await tx.auditLog.create({
      data: {
        entityType: "GeneratedDocument",
        entityId: document.id,
        action: "DOCUMENT_DELETED",
        actorId: input.actorUserId,
        payload: {
          type: document.type,
          documentNumber: document.documentNumber,
          lpoId: document.lpoId,
        },
      },
    });
  });

  await deleteStoredFiles([document.fileKey, document.pdfFileKey]);
  return document;
}
