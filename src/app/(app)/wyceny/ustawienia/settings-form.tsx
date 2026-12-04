"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Field, TextArea, TextInput } from "@/components/ui/field";
import {
  quoteCompanySettingsFieldsSchema,
  type QuoteCompanySettingsValues,
} from "@/lib/validation/quote";
import type { z } from "zod";
import type { QuoteCompanySettings } from "@/lib/db/quote-catalog";
import { updateQuoteCompanySettingsAction } from "./actions";

type FormValues = z.input<typeof quoteCompanySettingsFieldsSchema>;

function grToInput(gr: number): string {
  return (gr / 100).toFixed(2).replace(".", ",");
}

export function QuoteSettingsForm({ settings }: { settings: QuoteCompanySettings }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const form = useForm<FormValues, unknown, QuoteCompanySettingsValues>({
    resolver: zodResolver(quoteCompanySettingsFieldsSchema),
    defaultValues: {
      name: settings.name,
      address: settings.address ?? "",
      nip: settings.nip ?? "",
      phone: settings.phone ?? "",
      email: settings.email ?? "",
      bankAccount: settings.bank_account ?? "",
      logoUrl: settings.logo_url ?? "",
      footerTerms: settings.footer_terms ?? "",
      quoteValidityDays: settings.quote_validity_days,
      defaultMarkupPercent: settings.default_markup_percent,
      defaultInstallationGr: grToInput(settings.default_installation_gr),
      quoteNumberPrefix: settings.quote_number_prefix,
    },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    setSaved(false);
    const res = await updateQuoteCompanySettingsAction(values);
    if (!res.ok) {
      setServerError(res.error);
      return;
    }
    setSaved(true);
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 pb-24">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">Dane firmy</p>
      <Field label="Nazwa firmy" error={errors.name?.message}>
        <TextInput {...form.register("name")} autoComplete="off" />
      </Field>
      <Field label="Adres" error={errors.address?.message}>
        <TextInput {...form.register("address")} autoComplete="off" />
      </Field>
      <div className="flex gap-3">
        <div className="flex-1">
          <Field label="NIP" error={errors.nip?.message}>
            <TextInput {...form.register("nip")} autoComplete="off" />
          </Field>
        </div>
        <div className="flex-1">
          <Field label="Telefon" error={errors.phone?.message}>
            <TextInput type="tel" inputMode="tel" {...form.register("phone")} />
          </Field>
        </div>
      </div>
      <Field label="E-mail" error={errors.email?.message}>
        <TextInput type="email" inputMode="email" {...form.register("email")} />
      </Field>
      <Field label="Numer konta bankowego" error={errors.bankAccount?.message}>
        <TextInput {...form.register("bankAccount")} autoComplete="off" />
      </Field>

      <div className="mt-1 border-t border-border pt-3">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
          Wycena i numeracja
        </p>
        <Field label="Prefiks numeracji wycen" error={errors.quoteNumberPrefix?.message}>
          <TextInput {...form.register("quoteNumberPrefix")} autoComplete="off" />
        </Field>
        <div className="mt-3 flex gap-3">
          <div className="flex-1">
            <Field label="Ważność wyceny (dni)" error={errors.quoteValidityDays?.message}>
              <TextInput inputMode="numeric" {...form.register("quoteValidityDays")} />
            </Field>
          </div>
          <div className="flex-1">
            <Field label="Domyślny narzut (%)" error={errors.defaultMarkupPercent?.message}>
              <TextInput inputMode="numeric" {...form.register("defaultMarkupPercent")} />
            </Field>
          </div>
        </div>
        <div className="mt-3">
          <Field label="Domyślny montaż (zł)" error={errors.defaultInstallationGr?.message}>
            <TextInput inputMode="decimal" placeholder="0,00" {...form.register("defaultInstallationGr")} />
          </Field>
        </div>
      </div>

      <div className="mt-1 border-t border-border pt-3">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">PDF</p>
        <Field label="Adres logo (URL)" error={errors.logoUrl?.message} hint="Wykorzystywane przy generowaniu PDF.">
          <TextInput {...form.register("logoUrl")} autoComplete="off" />
        </Field>
        <div className="mt-3">
          <Field label="Warunki w stopce" error={errors.footerTerms?.message}>
            <TextArea {...form.register("footerTerms")} />
          </Field>
        </div>
      </div>

      {serverError ? (
        <p
          className="rounded-app border border-danger/40 bg-danger/5 px-3 py-2 text-sm text-danger"
          role="alert"
        >
          {serverError}
        </p>
      ) : null}
      {saved && !serverError ? (
        <p className="rounded-app border border-success/40 bg-success/5 px-3 py-2 text-sm text-success">
          Zapisano ustawienia.
        </p>
      ) : null}

      <Button type="submit" disabled={isSubmitting} className="mt-1">
        {isSubmitting ? "Zapisywanie…" : "Zapisz ustawienia"}
      </Button>
    </form>
  );
}
