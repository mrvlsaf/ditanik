/** Every editable field of the company profile, in the order the form shows them. */
export const COMPANY_PROFILE_FIELDS = [
  "legalName",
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

export type CompanyProfileField = (typeof COMPANY_PROFILE_FIELDS)[number];

/** The profile as text boxes hold it: every field is a string, "" when empty. */
export type CompanyProfileFormValues = Record<CompanyProfileField, string>;

/** Only the fields that were edited. */
export type CompanyProfileChanges = Partial<CompanyProfileFormValues>;

/** Same text for comparing and saving: one kind of line break, no outer spaces. */
function normalise(value: string): string {
  return value.replace(/\r\n?/g, "\n").trim();
}

/** The fields whose text differs from what is saved, with their new (cleaned) text. */
export function diffCompanyProfile(
  saved: CompanyProfileFormValues,
  current: CompanyProfileFormValues,
): CompanyProfileChanges {
  const changes: CompanyProfileChanges = {};
  for (const field of COMPANY_PROFILE_FIELDS) {
    const next = normalise(current[field]);
    if (normalise(saved[field]) !== next) {
      changes[field] = next;
    }
  }
  return changes;
}
