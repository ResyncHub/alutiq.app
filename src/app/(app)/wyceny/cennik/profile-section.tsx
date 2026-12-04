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
import { formatPln } from "@/lib/domain/money";
import { PROFILE_TYPES, PROFILE_TYPE_LABELS, profileTypeLabel } from "@/lib/domain/dictionaries";
import { profilePriceTierFieldsSchema } from "@/lib/validation/quote";
import type { ProfilePriceTier } from "@/lib/db/quote-catalog";
import {
  createProfilePriceTierAction,
  deleteProfilePriceTierAction,
  updateProfilePriceTierAction,
} from "./actions";

const selectClass =
  "touch-target w-full rounded-app border border-border bg-surface px-3 text-sm outline-none focus:border-accent";

type FormValues = z.input<typeof profilePriceTierFieldsSchema>;
type FieldsValues = z.output<typeof profilePriceTierFieldsSchema>;

function grToInput(gr: number): string {
  return (gr / 100).toFixed(2).replace(".", ",");
}

function ProfilePriceForm({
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
    resolver: zodResolver(profilePriceTierFieldsSchema),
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
        <Field label="Typ profilu" error={errors.profileType?.message}>
          <select className={selectClass} {...form.register("profileType")}>
            {PROFILE_TYPES.map((t) => (
              <option key={t} value={t}>
                {PROFILE_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Długość (cm)" error={errors.lengthCm?.message}>
          <TextInput inputMode="numeric" {...form.register("lengthCm")} />
        </Field>
        <Field label="Cena netto (zł)" error={errors.priceGr?.message}>
          <TextInput inputMode="decimal" placeholder="0,00" {...form.register("priceGr")} />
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
          {isSubmitting ? "Zapisywanie…" : submitLabel}
        </Button>
      </form>
    </Sheet>
  );
}

export function ProfilePriceSection({ rows }: { rows: ProfilePriceTier[] }) {
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(false);
  const [editRow, setEditRow] = useState<ProfilePriceTier | null>(null);

  function refresh() {
    router.refresh();
  }

  return (
    <section className="mb-8">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Profile</h2>
        <Button variant="outline" onClick={() => setAddOpen(true)}>
          <Plus className="size-4" aria-hidden />
          Dodaj
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-muted">Brak pozycji w cenniku profili.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((r) => (
            <li
              key={r.id}
              className="flex items-center justify-between gap-2 rounded-app border border-border bg-surface px-4 py-3"
            >
              <span className="text-sm">
                {profileTypeLabel(r.profile_type)} · <span className="tabular">{r.length_cm} cm</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="tabular font-medium">{formatPln(r.price_net_gr)}</span>
                <Button
                  variant="ghost"
                  className="px-2"
                  aria-label="Edytuj pozycję"
                  onClick={() => setEditRow(r)}
                >
                  <Pencil className="size-4" aria-hidden />
                </Button>
                <DeleteButton
                  title="Usunąć pozycję cennika?"
                  description="Usunie tę długość z cennika profili. Jeśli jest używana w silniku cenowym, dobór długości dla modułów przestanie być możliwy."
                  onConfirm={() => deleteProfilePriceTierAction(r.id)}
                  onDeleted={refresh}
                />
              </span>
            </li>
          ))}
        </ul>
      )}

      {addOpen ? (
        <ProfilePriceForm
          title="Dodaj pozycję (profile)"
          defaultValues={{ profileType: "rama", lengthCm: "", priceGr: "" }}
          onClose={() => setAddOpen(false)}
          onSaved={() => {
            setAddOpen(false);
            refresh();
          }}
          submitLabel="Dodaj pozycję"
          onSubmit={createProfilePriceTierAction}
        />
      ) : null}

      {editRow ? (
        <ProfilePriceForm
          title="Edytuj pozycję (profile)"
          defaultValues={{
            profileType: editRow.profile_type as FormValues["profileType"],
            lengthCm: editRow.length_cm,
            priceGr: grToInput(editRow.price_net_gr),
          }}
          onClose={() => setEditRow(null)}
          onSaved={() => {
            setEditRow(null);
            refresh();
          }}
          submitLabel="Zapisz zmiany"
          onSubmit={(values) => updateProfilePriceTierAction({ ...values, id: editRow.id })}
        />
      ) : null}
    </section>
  );
}
