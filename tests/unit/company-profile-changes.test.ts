import { describe, expect, it } from "vitest";

import {
  COMPANY_PROFILE_FIELDS,
  diffCompanyProfile,
  type CompanyProfileFormValues,
} from "@/modules/company/domain/company-profile-changes";
import { companyProfileChangesSchema } from "@/modules/company/schemas/company-profile";

function profile(overrides: Partial<CompanyProfileFormValues> = {}) {
  const base = Object.fromEntries(
    COMPANY_PROFILE_FIELDS.map((field) => [field, ""]),
  ) as CompanyProfileFormValues;
  return { ...base, legalName: "Ditanik", phone: "+971 50", ...overrides };
}

describe("diffCompanyProfile", () => {
  it("returns nothing when no field was touched", () => {
    expect(diffCompanyProfile(profile(), profile())).toEqual({});
  });

  it("returns only the field that changed", () => {
    expect(diffCompanyProfile(profile(), profile({ legalName: "Ditanik LLC" }))).toEqual({
      legalName: "Ditanik LLC",
    });
  });

  it("ignores outer spaces and line-break style", () => {
    const saved = profile({ defaultTermsText: "One\r\nTwo" });
    const current = profile({ defaultTermsText: "  One\nTwo \n" });
    expect(diffCompanyProfile(saved, current)).toEqual({});
  });

  it("reports a field that was cleared", () => {
    expect(diffCompanyProfile(profile(), profile({ phone: "" }))).toEqual({ phone: "" });
  });

  it("sends changed terms and footer text cleaned up", () => {
    expect(
      diffCompanyProfile(
        profile(),
        profile({ defaultTermsText: "A\r\nB ", defaultFooterText: " Dubai " }),
      ),
    ).toEqual({ defaultTermsText: "A\nB", defaultFooterText: "Dubai" });
  });
});

describe("companyProfileChangesSchema", () => {
  it("accepts a single field", () => {
    expect(companyProfileChangesSchema.parse({ phone: "123" })).toEqual({ phone: "123" });
  });

  it("refuses an empty legal name and a bad email, but allows a cleared email", () => {
    expect(companyProfileChangesSchema.safeParse({ legalName: " " }).success).toBe(false);
    expect(companyProfileChangesSchema.safeParse({ email: "nope" }).success).toBe(false);
    expect(companyProfileChangesSchema.safeParse({ email: "" }).success).toBe(true);
  });

  it("refuses unknown fields", () => {
    expect(companyProfileChangesSchema.safeParse({ id: "x" }).success).toBe(false);
  });
});
