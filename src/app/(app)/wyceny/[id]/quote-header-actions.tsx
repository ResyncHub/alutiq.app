"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Copy, FileDown, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, TextArea, TextInput } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { DeleteButton } from "@/components/ui/delete-button";
import { QUOTE_STATUSES, QUOTE_STATUS_LABELS } from "@/lib/domain/dictionaries";
import {
  quoteHeaderFieldsSchema,
  type QuoteHeaderValues,
} from "@/lib/validation/quote";
import type { z } from "zod";
import type { Quote } from "@/lib/db/quotes";
import {
  deleteQuoteAction,
  duplicateQuoteAction,
  updateQuoteHeaderAction,
  updateQuoteStatusAction,
} from "../actions";

type FormValues = z.input<typeof quoteHeaderFieldsSchema>;

const selectClass =
  "touch-target w-full rounded-app border border-border bg-surface px-3 text-sm outline-none focus:border-accent";

function grToInput(gr: number): string {
  return (gr / 100).toFixed(2).replace(".", ",");
}

export function QuoteHeaderActions({ quote }: { quote: Quote }) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [status, setStatus] = useState(quote.status);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [duplicating, setDuplicating] = useState(false);
  const [duplicateError, setDuplicateError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<FormValues, unknown, QuoteHeaderValues>({
    resolver: zodResolver(quoteHeaderFieldsSchema),
    defaultValues: {
      clientName: quote.client_name ?? "",
      clientNip: quote.client_nip ?? "",
      clientAddress: quote.client_address ?? "",
      clientEmail: quote.client_email ?? "",
      clientPhone: quote.client_phone ?? "",
      validUntil: quote.valid_until ?? "",
      markupPercent: quote.markup_percent,
      discountPercent: quote.discount_percent,
      installationGr: grToInput(quote.installation_gr),
      notes: quote.notes ?? "",
    },
  });
  const { errors, isSubmitting } = form.formState;

  async function onStatusChange(next: string) {
    setStatusError(null);
    const prev = status;
    setStatus(next);
    const res = await updateQuoteStatusAction(quote.id, next);
    if (!res.ok) {
      setStatus(prev);
      setStatusError(res.error);
      return;
    }
    router.refresh();
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    const res = await updateQuoteHeaderAction({ ...values, id: quote.id });
    if (!res.ok) {
      setServerError(res.error);
      return;
    }
    setEditOpen(false);
    router.refresh();
  });

  async function onDuplicate() {
    setDuplicateError(null);
    setDuplicating(true);
    const res = await duplicateQuoteAction(quote.id);
    setDuplicating(false);
    if (!res.ok) {
      setDuplicateError(res.error);
      return;
    }
    router.push(`/wyceny/${res.data.id}`);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <label className="flex-1">
          <span className="mb-1 block text-xs text-muted">Status</span>
          <select
            className={selectClass}
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
          >
            {QUOTE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {QUOTE_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-1 pt-5">
          <Link href={`/wyceny/${quote.id}/pdf`} target="_blank">
            <Button variant="ghost" className="px-2" aria-label="Pobierz PDF">
              <FileDown className="size-4" aria-hidden />
            </Button>
          </Link>
          <Button
            variant="ghost"
            className="px-2"
            aria-label="Duplikuj wycenę"
            onClick={onDuplicate}
            disabled={duplicating}
          >
            <Copy className="size-4" aria-hidden />
          </Button>
          <Button
            variant="ghost"
            className="px-2"
            aria-label="Edytuj wycenę"
            onClick={() => setEditOpen(true)}
          >
            <Pencil className="size-4" aria-hidden />
          </Button>
          <DeleteButton
            title="Usunąć wycenę?"
            description="Wycena trafi do kosza (kasowanie miękkie)."
            onConfirm={() => deleteQuoteAction(quote.id)}
            onDeleted={() => router.push("/wyceny")}
          />
        </div>
      </div>
      {statusError ? (
        <p className="text-sm text-danger" role="alert">
          {statusError}
        </p>
      ) : null}
      {duplicateError ? (
        <p className="text-sm text-danger" role="alert">
          {duplicateError}
        </p>
      ) : null}

      <Sheet open={editOpen} onClose={() => setEditOpen(false)} title="Edytuj wycenę">
        <form onSubmit={onSubmit} className="flex flex-col gap-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Dane klienta</p>
          <Field label="Nazwa / imię i nazwisko" error={errors.clientName?.message}>
            <TextInput {...form.register("clientName")} autoComplete="off" />
          </Field>
          <div className="flex gap-3">
            <div className="flex-1">
              <Field label="NIP" error={errors.clientNip?.message}>
                <TextInput {...form.register("clientNip")} autoComplete="off" />
              </Field>
            </div>
            <div className="flex-1">
              <Field label="Telefon" error={errors.clientPhone?.message}>
                <TextInput type="tel" inputMode="tel" {...form.register("clientPhone")} />
              </Field>
            </div>
          </div>
          <Field label="Adres" error={errors.clientAddress?.message}>
            <TextInput {...form.register("clientAddress")} autoComplete="off" />
          </Field>
          <Field label="E-mail" error={errors.clientEmail?.message}>
            <TextInput type="email" inputMode="email" {...form.register("clientEmail")} />
          </Field>

          <div className="mt-1 border-t border-border pt-3">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
              Narzut i montaż
            </p>
            <div className="flex gap-3">
              <div className="flex-1">
                <Field label="Narzut (%)" error={errors.markupPercent?.message}>
                  <TextInput inputMode="numeric" {...form.register("markupPercent")} />
                </Field>
              </div>
              <div className="flex-1">
                <Field label="Rabat (%)" error={errors.discountPercent?.message}>
                  <TextInput inputMode="numeric" {...form.register("discountPercent")} />
                </Field>
              </div>
            </div>
            <div className="mt-3">
              <Field label="Montaż (zł)" error={errors.installationGr?.message}>
                <TextInput
                  inputMode="decimal"
                  placeholder="0,00"
                  {...form.register("installationGr")}
                />
              </Field>
            </div>
          </div>

          <Field label="Ważna do" error={errors.validUntil?.message}>
            <TextInput type="date" {...form.register("validUntil")} />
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
            {isSubmitting ? "Zapisywanie…" : "Zapisz wycenę"}
          </Button>
        </form>
      </Sheet>
    </div>
  );
}
