"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus } from "lucide-react";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { DeleteButton } from "@/components/ui/delete-button";
import { LAMELA_ORIENTATIONS, LAMELA_ORIENTATION_LABELS, lamelaOrientationLabel } from "@/lib/domain/dictionaries";
import { coverageLookupRowFieldsSchema } from "@/lib/validation/quote";
import type { CoverageLookupRow } from "@/lib/db/quote-catalog";
import {
  createCoverageLookupRowAction,
  deleteCoverageLookupRowAction,
  updateCoverageLookupRowAction,
} from "./actions";

const selectClass =
  "touch-target w-full rounded-app border border-border bg-surface px-3 text-sm outline-none focus:border-accent";

type FormValues = z.input<typeof coverageLookupRowFieldsSchema>;
type FieldsValues = z.output<typeof coverageLookupRowFieldsSchema>;

function CoverageRowForm({
  title,
  defaultValues,
  onClose,
  onSaved,
  submitLabel,
  onSubmit,
}: {
  title: string;
  defaultValues: FormValues;
  onClose: () => void;
  onSaved: () => void;
  submitLabel: string;
  onSubmit: (values: FieldsValues) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<FormValues, unknown, FieldsValues>({
    resolver: zodResolver(coverageLookupRowFieldsSchema),
    defaultValues,
  });
  const { errors, isSubmitting } = form.formState;

  const handleSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    const res = await onSubmit(values);
    if (!res.ok) {
      setServerError(res.error ?? "Nie udało się zapisać.");
      return;
    }
    onSaved();
  });

  return (
    <Sheet open onClose={onClose} title={title}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <Field label="Orientacja lameli" error={errors.orientation?.message}>
          <select className={selectClass} {...form.register("orientation")}>
            {LAMELA_ORIENTATIONS.map((o) => (
              <option key={o} value={o}>
                {LAMELA_ORIENTATION_LABELS[o]}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Pokrycie (cm)"
          error={errors.coverageCm?.message}
          hint="Maksymalny wymiar w kierunku 'od liczby lameli', jaki pokrywa ta liczba lameli."
        >
          <TextInput inputMode="decimal" {...form.register("coverageCm")} />
        </Field>
        <div className="flex gap-3">
          <div className="flex-1">
            <Field label="Liczba lameli" error={errors.lamelCount?.message}>
              <TextInput inputMode="numeric" {...form.register("lamelCount")} />
            </Field>
          </div>
          <div className="flex-1">
            <Field label="Zestawy okuć" error={errors.uchwytSets?.message}>
              <TextInput inputMode="numeric" {...form.register("uchwytSets")} />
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

        <Button type="submit" disabled={isSubmitting} className="mt-1">
          {isSubmitting ? "Zapisywanie…" : submitLabel}
        </Button>
      </form>
    </Sheet>
  );
}

export function CoverageSection({ rows }: { rows: CoverageLookupRow[] }) {
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(false);
  const [editRow, setEditRow] = useState<CoverageLookupRow | null>(null);

  function refresh() {
    router.refresh();
  }

  return (
    <section className="mb-8">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Tabela pokrycia
        </h2>
        <Button variant="outline" onClick={() => setAddOpen(true)}>
          <Plus className="size-4" aria-hidden />
          Dodaj
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-muted">Brak wierszy w tabeli pokrycia.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((r) => (
            <li
              key={r.id}
              className="flex items-center justify-between gap-2 rounded-app border border-border bg-surface px-4 py-3"
            >
              <span className="tabular text-sm">
                {lamelaOrientationLabel(r.orientation)} · {r.coverage_cm} cm
              </span>
              <span className="flex items-center gap-1">
                <span className="tabular text-sm text-muted">
                  {r.lamel_count} lameli / {r.uchwyt_sets} okuć
                </span>
                <Button
                  variant="ghost"
                  className="px-2"
                  aria-label="Edytuj wiersz"
                  onClick={() => setEditRow(r)}
                >
                  <Pencil className="size-4" aria-hidden />
                </Button>
                <DeleteButton
                  title="Usunąć wiersz tabeli pokrycia?"
                  description="Usunie ten wiersz. Jeśli jest używany w silniku cenowym, dobór pokrycia dla modułów przestanie być możliwy dla tego zakresu."
                  onConfirm={() => deleteCoverageLookupRowAction(r.id)}
                  onDeleted={refresh}
                />
              </span>
            </li>
          ))}
        </ul>
      )}

      {addOpen ? (
        <CoverageRowForm
          title="Dodaj wiersz (tabela pokrycia)"
          defaultValues={{ orientation: "poziomo", coverageCm: "", lamelCount: "", uchwytSets: "" }}
          onClose={() => setAddOpen(false)}
          onSaved={() => {
            setAddOpen(false);
            refresh();
          }}
          submitLabel="Dodaj wiersz"
          onSubmit={createCoverageLookupRowAction}
        />
      ) : null}

      {editRow ? (
        <CoverageRowForm
          title="Edytuj wiersz (tabela pokrycia)"
          defaultValues={{
            orientation: editRow.orientation as FormValues["orientation"],
            coverageCm: editRow.coverage_cm,
            lamelCount: editRow.lamel_count,
            uchwytSets: editRow.uchwyt_sets,
          }}
          onClose={() => setEditRow(null)}
          onSaved={() => {
            setEditRow(null);
            refresh();
          }}
          submitLabel="Zapisz zmiany"
          onSubmit={(values) => updateCoverageLookupRowAction({ ...values, id: editRow.id })}
        />
      ) : null}
    </section>
  );
}
