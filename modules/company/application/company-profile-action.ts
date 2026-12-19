"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { isDatabaseUnavailableError } from "@/lib/db-errors";
import { saveCompanyProfileChanges } from "@/modules/company/application/company-profile";
import type { CompanyProfileChanges } from "@/modules/company/domain/company-profile-changes";

export type CompanyProfileActionState = {
  ok: boolean;
  message: string | null;
};

/**
 * Saves the company profile fields the form says were edited — nothing else is
 * sent or written. Every failure comes back as a message for the form, so a slow
 * or sleeping database shows an explanation instead of the error page.
 */
export async function saveCompanyProfileAction(
  changes: CompanyProfileChanges,
): Promise<CompanyProfileActionState> {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return { ok: false, message: "You must be signed in." };
    }

    const dbUser = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true },
    });
    if (!dbUser) {
      return {
        ok: false,
        message: "User record not found. Sign out and sign in again.",
      };
    }

    const count = await saveCompanyProfileChanges(changes, dbUser.id);
    if (count === 0) {
      return { ok: true, message: "Nothing changed." };
    }

    revalidatePath("/settings/company");
    return { ok: true, message: "Company profile saved." };
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      return {
        ok: false,
        message: error.issues[0]?.message ?? "Check the details and try again.",
      };
    }
    if (isDatabaseUnavailableError(error)) {
      return {
        ok: false,
        message: "The database is waking up. Wait a few seconds and save again.",
      };
    }
    if (error instanceof Error && error.message.startsWith("Enter the legal name")) {
      return { ok: false, message: error.message };
    }
    console.error("[company-profile] save failed:", error);
    return {
      ok: false,
      message: "Could not save the company profile. Please try again.",
    };
  }
}
