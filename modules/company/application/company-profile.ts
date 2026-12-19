import { prisma } from "@/lib/db";
import type { CompanyProfileChanges } from "@/modules/company/domain/company-profile-changes";
import { companyProfileChangesSchema } from "@/modules/company/schemas/company-profile";

/**
 * CompanyProfile is a singleton settings row — there is exactly one, and it
 * always lives at this fixed id (no auto-generated id, so app code owns it).
 */
const COMPANY_PROFILE_ID = "singleton";

/** Fields that may be cleared (saved as empty). Legal name may not. */
const OPTIONAL_FIELDS = [
  "trn",
  "addressLine1",
  "addressLine2",
  "phone",
  "email",
  "website",
  "bankName",
  "bankAccountName",
  "bankAccountNumber",
  "bankIban",
  "bankSwiftCode",
  "defaultTermsText",
  "defaultFooterText",
] as const;

type OptionalField = (typeof OPTIONAL_FIELDS)[number];

export async function getCompanyProfile() {
  return prisma.companyProfile.findUnique({
    where: { id: COMPANY_PROFILE_ID },
  });
}

/**
 * Saves only the fields in `changes`; every other column stays exactly as it is.
 * Returns how many fields were written. The very first save creates the row and
 * needs the legal name.
 */
export async function saveCompanyProfileChanges(
  changes: CompanyProfileChanges,
  updatedByUserId: string,
): Promise<number> {
  const values = companyProfileChangesSchema.parse(changes);

  const data: { legalName?: string } & Partial<Record<OptionalField, string | null>> = {};
  let count = 0;
  if (values.legalName !== undefined) {
    data.legalName = values.legalName;
    count += 1;
  }
  for (const field of OPTIONAL_FIELDS) {
    const value = values[field];
    if (value !== undefined) {
      data[field] = value.trim() || null;
      count += 1;
    }
  }
  if (count === 0) {
    return 0;
  }

  const existing = await prisma.companyProfile.findUnique({
    where: { id: COMPANY_PROFILE_ID },
    select: { id: true },
  });

  if (existing) {
    await prisma.companyProfile.update({
      where: { id: COMPANY_PROFILE_ID },
      data: { ...data, updatedById: updatedByUserId },
    });
    return count;
  }

  if (!values.legalName) {
    throw new Error("Enter the legal name before saving the company profile.");
  }
  await prisma.companyProfile.create({
    data: {
      ...data,
      id: COMPANY_PROFILE_ID,
      legalName: values.legalName,
      updatedById: updatedByUserId,
    },
  });
  return count;
}
