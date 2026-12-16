"use server";

import { revalidatePath } from "next/cache";

import { auth } from "@/auth";
import { deleteLpo, getLpoDeleteImpact } from "@/modules/lpo/application/delete-lpo";
import { describeLpoDelete } from "@/modules/lpo/domain/lpo-delete-impact";

/** What the confirm box lists before an LPO is deleted. */
export async function getLpoDeleteImpactAction(
  lpoId: string,
): Promise<
  | { ok: true; description: string; details: string[]; warning: string | null }
  | { ok: false; message: string }
> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, message: "You must be signed in." };
  }
  try {
    const { lpoNumber, impact } = await getLpoDeleteImpact(lpoId);
    return { ok: true, ...describeLpoDelete(lpoNumber, impact) };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Could not check this LPO.";
    return { ok: false, message };
  }
}

export async function deleteLpoAction(
  lpoId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, message: "You must be signed in." };
  }

  try {
    await deleteLpo({ lpoId, actorUserId: session.user.id });
    revalidatePath("/lpo");
    revalidatePath("/fabric");
    revalidatePath("/notifications");
    revalidatePath("/manufacturers");
    revalidatePath("/documents");
    revalidatePath("/invoices");
    return { ok: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Could not delete LPO.";
    return { ok: false, message };
  }
}
