"use client";

import { useState, useTransition, type FormEvent } from "react";

import Link from "next/link";

import { useGlobalPending } from "@/components/app-shell/GlobalLoadingProvider";
import {
  Field,
  FormHeader,
  FormMessage,
  INPUT_CLASS,
  TEXTAREA_CLASS,
} from "@/components/ui/Field";

import { saveCompanyProfileAction } from "@/modules/company/application/company-profile-action";
import {
  COMPANY_PROFILE_FIELDS,
  diffCompanyProfile,
  type CompanyProfileFormValues,
} from "@/modules/company/domain/company-profile-changes";

export type { CompanyProfileFormValues };

/** What the boxes on the page hold right now. */
function readValues(form: HTMLFormElement): CompanyProfileFormValues {
  const data = new FormData(form);
  const values = {} as CompanyProfileFormValues;
  for (const field of COMPANY_PROFILE_FIELDS) {
    const value = data.get(field);
    values[field] = typeof value === "string" ? value : "";
  }
  return values;
}

function TextField({
  name,
  label,
  defaultValue,
  required,
  type = "text",
  tip,
}: Readonly<{
  name: string;
  label: string;
  defaultValue: string;
  required?: boolean;
  type?: string;
  tip?: string;
}>) {
  return (
    <Field label={label} tip={tip}>
      <input
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue}
        className={INPUT_CLASS}
      />
    </Field>
  );
}

/**
 * Single settings form for Deezano's own letterhead + bank details — the
 * constant "from" side of every generated Quotation, Invoice and
 * Delivery Note. Saves onto the one CompanyProfile row, sending and writing
 * only the fields that were edited.
 */
export function CompanyProfileForm({
  defaults,
}: Readonly<{ defaults: CompanyProfileFormValues }>) {
  const [saved, setSaved] = useState<CompanyProfileFormValues>(defaults);
  const [changedCount, setChangedCount] = useState(0);
  const [result, setResult] = useState<{ ok: boolean; message: string | null }>({
    ok: false,
    message: null,
  });
  const [isPending, startSave] = useTransition();
  useGlobalPending(isPending);

  function onInput(event: FormEvent<HTMLFormElement>) {
    const changes = diffCompanyProfile(saved, readValues(event.currentTarget));
    setChangedCount(Object.keys(changes).length);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const changes = diffCompanyProfile(saved, readValues(event.currentTarget));
    if (Object.keys(changes).length === 0) {
      setResult({ ok: true, message: "Nothing has changed." });
      return;
    }
    startSave(async () => {
      const outcome = await saveCompanyProfileAction(changes);
      setResult(outcome);
      if (outcome.ok) {
        setSaved((previous) => ({ ...previous, ...changes }));
        setChangedCount(0);
      }
    });
  }

  const grid =
    "grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr))]";
  const card = "surface-card flex flex-col gap-4 p-5";

  return (
    <form
      onSubmit={onSubmit}
      onInput={onInput}
      className="flex flex-wrap items-start gap-6"
    >
      <div className="flex min-w-0 flex-[2_1_560px] flex-col gap-5">
        <section className={card} aria-labelledby="company-details">
          <h2 id="company-details" className="text-[17px] font-bold">
            Company details
          </h2>
          <div className={grid}>
            <TextField
              name="legalName"
              label="Legal name"
              defaultValue={defaults.legalName}
              required
            />
            <TextField
              name="trn"
              label="TRN"
              defaultValue={defaults.trn}
              tip="Your tax registration number. It appears on tax invoices."
            />
            <TextField
              name="addressLine1"
              label="Address line 1"
              defaultValue={defaults.addressLine1}
            />
            <TextField
              name="addressLine2"
              label="Address line 2"
              defaultValue={defaults.addressLine2}
            />
            <TextField name="phone" label="Phone" defaultValue={defaults.phone} />
            <TextField
              name="email"
              label="Email"
              type="email"
              defaultValue={defaults.email}
            />
            <TextField name="website" label="Website" defaultValue={defaults.website} />
          </div>
        </section>

        <section className={card} aria-labelledby="bank-details">
          <h2 id="bank-details" className="text-[17px] font-bold">
            Bank details
          </h2>
          <div className={grid}>
            <TextField
              name="bankName"
              label="Bank name"
              defaultValue={defaults.bankName}
            />
            <TextField
              name="bankAccountName"
              label="Account name"
              defaultValue={defaults.bankAccountName}
            />
            <TextField
              name="bankAccountNumber"
              label="Account number"
              defaultValue={defaults.bankAccountNumber}
            />
            <TextField name="bankIban" label="IBAN" defaultValue={defaults.bankIban} />
            <TextField
              name="bankSwiftCode"
              label="SWIFT / BIC"
              defaultValue={defaults.bankSwiftCode}
            />
          </div>
        </section>

        <section className={card} aria-labelledby="default-wording">
          <FormHeader
            title="Default wording"
            help="The terms are used on quotations. The footer is printed on every document you create."
          />
          <Field
            label="Terms and conditions (used on quotations)"
            hint="One clause per line, without numbers. Leave blank for a quotation with no terms. Wrap text in **double asterisks** to make it bold."
            tip="One clause per line. Each line becomes one numbered clause on the quotation, so do not type numbers. Include a line starting with Payment Terms: so each quotation can change its payment terms. Wrap text in double asterisks to make it bold. With nothing here, quotations print no terms."
          >
            <textarea
              name="defaultTermsText"
              defaultValue={defaults.defaultTermsText}
              rows={12}
              className={TEXTAREA_CLASS}
            />
          </Field>
          <Field label="Footer text">
            <textarea
              name="defaultFooterText"
              defaultValue={defaults.defaultFooterText}
              rows={2}
              className={TEXTAREA_CLASS}
            />
          </Field>
        </section>

        <div className="flex flex-wrap items-center gap-3.5">
          <button
            type="submit"
            disabled={isPending || changedCount === 0}
            className="btn-primary"
          >
            {isPending ? "Saving…" : "Save company profile"}
          </button>
          {result.ok ? (
            <p
              role="status"
              className="rounded-[10px] bg-[var(--brand-muted)] px-3.5 py-2 text-sm font-semibold text-[#2a4d33]"
            >
              {result.message === "Company profile saved."
                ? "Saved. New documents will use these details."
                : result.message}
            </p>
          ) : (
            <FormMessage ok={false} message={result.message} />
          )}
        </div>
      </div>

      <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
        <section className="surface-card flex flex-col gap-2.5 p-5">
          <h2 className="text-[17px] font-bold">Where this appears</h2>
          <p className="text-sm text-[var(--text-muted)]">
            Your name, address, TRN and bank details are printed at the top and bottom of
            every document created from now on.
          </p>
          <p className="text-sm text-[var(--text-muted)]">
            Documents you already created keep the details they were made with.
          </p>
          <Link
            href="/documents/new"
            className="inline-flex min-h-8 items-center text-sm font-semibold text-[var(--brand)] hover:underline"
          >
            Create a document →
          </Link>
        </section>
      </aside>
    </form>
  );
}
