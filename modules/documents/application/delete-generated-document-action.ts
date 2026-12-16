"use server";

import { revalidatePath } from "next/cache";

import { auth } from "@/auth";
import { deleteGeneratedDocument } from "@/modules/documents/application/delete-generated-document";

export async function deleteGeneratedDocumentAction(
  documentId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, message: "You must be signed in." };
  }

  try {
    const document = await deleteGeneratedDocument({
      documentId,
      actorUserId: session.user.id,
    });
    revalidatePath("/documents");
    revalidatePath("/invoices");
    if (document.lpoId) {
      revalidatePath(`/lpo/${document.lpoId}`);
    }
    return { ok: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Could not delete document.";
    return { ok: false, message };
  }
}
