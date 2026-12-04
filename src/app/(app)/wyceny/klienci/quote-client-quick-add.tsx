"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, TextArea, TextInput } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import {
  quoteClientFieldsSchema,
  type QuoteClientFieldsValues,
} from "@/lib/validation/quote";
import type { z } from "zod";
import { createQuoteClientAction } from "./actions";

type FormValues = z.input<typeof quoteClientFieldsSchema>;

const DEFAULTS: FormValues = {
  name: "",
  isCompany: false,
  nip: "",
  address: "",
  email: "",
  phone: "",
  notes: "",
};

export function QuoteClientQuickAdd() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<FormValues, unknown, QuoteClientFieldsValues>({
    resolver: zodResolver(quoteClientFieldsSchema),
    defaultValues: DEFAULTS,
  });
  const isCompany = useWatch({ control: form.control, name: "isCompany" });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    const res = await createQuoteClientAction(values);
    if (!res.ok) {
      setServerError(res.error);
      return;
    }
    form.reset(DEFAULTS);
    setOpen(false);
    router.push(`/wyceny/klienci/${res.data.id}`);
  });

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="size-4" aria-hidden />
        Dodaj klienta
      </Button>

      <Sheet open={open} onClose={() => setOpen(false)} title="Nowy klient (wyceny)">
        <form onSubmit={onSubmit} className="flex flex-col gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => form.setValue("isCompany", false)}
              className={cn(
                "touch-target flex-1 rounded-app border text-sm font-medium transition-colors",
                !isCompany
                  ? "border-accent bg-accent/10 text-foreground"
                  : "border-border text-muted hover:text-foreground",
              )}
            >
              Osoba
            </button>
            <button
              type="button"
              onClick={() => form.setValue("isCompany", true)}
              className={cn(
                "touch-target flex-1 rounded-app border text-sm font-medium transition-colors",
                isCompany
                  ? "border-accent bg-accent/10 text-foreground"
                  : "border-border text-muted hover:text-foreground",
              )}
            >
              Firma
            </button>
          </div>

          <Field
            label={isCompany ? "Nazwa firmy" : "Imię i nazwisko"}
            error={errors.name?.message}
          >
            <TextInput {...form.register("name")} autoComplete="off" />
          </Field>

          {isCompany ? (
            <Field label="NIP" error={errors.nip?.message}>
              <TextInput {...form.register("nip")} autoComplete="off" />
            </Field>
          ) : null}

          <Field label="Telefon" error={errors.phone?.message}>
            <TextInput type="tel" inputMode="tel" {...form.register("phone")} />
          </Field>

          <Field label="E-mail" error={errors.email?.message}>
            <TextInput type="email" inputMode="email" {...form.register("email")} />
          </Field>

          <Field label="Adres" error={errors.address?.message}>
            <TextInput {...form.register("address")} autoComplete="off" />
          </Field>

          <Field label="Notatka" error={errors.notes?.message}>
            <TextArea {...form.register("notes")} />
          </Field>

          {serverError ? (
            <p
              className="rounded-app border border-danger/40 bg-danger/5 px-3 py-2 text-sm text-danger"
              role="alert"
            >
              {serverError}
            </p>
          ) : null}

          <Button type="submit" disabled={isSubmitting} className="mt-1">
            {isSubmitting ? "Zapisywanie…" : "Zapisz klienta"}
          </Button>
        </form>
      </Sheet>
    </>
  );
}
