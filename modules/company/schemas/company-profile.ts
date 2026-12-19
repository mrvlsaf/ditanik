import { z } from "zod";

/**
 * Deezano's letterhead/bank details: one settings row used as the "from" side of
 * every generated document. Only legalName is required, so a partial profile can be saved.
 */
export const companyProfileSchema = z.object({
  legalName: z.string().trim().min(1, "Legal name is required"),
  trn: z.string().trim().optional(),
  addressLine1: z.string().trim().optional(),
  addressLine2: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  email: z.string().trim().email("Enter a valid email").optional().or(z.literal("")),
  website: z.string().trim().optional(),
  bankName: z.string().trim().optional(),
  bankAccountName: z.string().trim().optional(),
  bankAccountNumber: z.string().trim().optional(),
  bankIban: z.string().trim().optional(),
  bankSwiftCode: z.string().trim().optional(),
  defaultTermsText: z.string().trim().optional(),
  defaultFooterText: z.string().trim().optional(),
});

export type CompanyProfileValues = z.infer<typeof companyProfileSchema>;

/**
 * An edit to the profile: any subset of the fields. A field that is present is
 * checked the same way as above; a field that is missing is left alone. Unknown
 * fields are refused.
 */
export const companyProfileChangesSchema = companyProfileSchema.partial().strict();
