"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { DeleteButton } from "@/components/ui/delete-button";
import { formatPln } from "@/lib/domain/money";
import {
  LAMELA_FINISHES,
  LAMELA_FINISH_LABELS,
  LAMELA_ORIENTATIONS,
  LAMELA_ORIENTATION_LABELS,
  OKUCIE_MATERIALS,
  OKUCIE_MATERIAL_LABELS,
  QUOTE_MODULE_TYPES,
  QUOTE_MODULE_TYPE_LABELS,
  lamelaFinishLabel,
  lamelaOrientationLabel,
  quoteModuleTypeLabel,
} from "@/lib/domain/dictionaries";
import { addModuleSchema, addOpeningSchema } from "@/lib/validation/quote";
import type { QuoteOpeningWithModules } from "@/lib/db/quotes";
import { addModuleAction, addOpeningAction, deleteModuleAction, deleteOpeningAction } from "../actions";

const selectClass =
  "touch-target w-full rounded-app border border-border bg-surface px-3 text-sm outline-none focus:border-accent";

const openingFieldsSchema = addOpeningSchema.omit({ quoteId: true });
type OpeningFormValues = z.input<typeof openingFieldsSchema>;
type OpeningFieldsValues = z.output<typeof openingFieldsSchema>;

const moduleFieldsSchema = addModuleSchema.omit({ openingId: true });
type ModuleFormValues = z.input<typeof moduleFieldsSchema>;
type ModuleFieldsValues = z.output<typeof moduleFieldsSchema>;

function AddOpeningForm({ quoteId, onAdded }: { quoteId: string; onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<OpeningFormValues, unknown, OpeningFieldsValues>({
    resolver: zodResolver(openingFieldsSchema),
    defaultValues: { label: "", widthCm: "", heightCm: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    const res = await addOpeningAction({ ...values, quoteId });
    if (!res.ok) {
      setServerError(res.error);
      return;
    }
    setOpen(false);
    form.reset();
    onAdded();
  });

  return (
    <>
      <Button variant="primary" className="w-full" onClick={() => setOpen(true)}>
        <Plus className="size-4" aria-hidden />
        Dodaj otwór
      </Button>

      <Sheet open={open} onClose={() => setOpen(false)} title="Dodaj otwór">
        <form onSubmit={onSubmit} className="flex flex-col gap-3">
          <Field label="Etykieta (opcjonalnie)" error={errors.label?.message}>
            <TextInput {...form.register("label")} placeholder="np. Okno salon" autoComplete="off" />
          </Field>
          <div className="flex gap-3">
            <div className="flex-1">
              <Field label="Szerokość (cm)" error={errors.widthCm?.message}>
                <TextInput inputMode="decimal" {...form.register("widthCm")} />
              </Field>
            </div>
            <div className="flex-1">
              <Field label="Wysokość (cm)" error={errors.heightCm?.message}>
                <TextInput inputMode="decimal" {...form.register("heightCm")} />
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
            {isSubmitting ? "Dodawanie…" : "Dodaj otwór"}
          </Button>
        </form>
      </Sheet>
    </>
  );
}

function AddModuleForm({
  openingId,
  quoteId,
  onAdded,
}: {
  openingId: string;
  quoteId: string;
  onAdded: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<ModuleFormValues, unknown, ModuleFieldsValues>({
    resolver: zodResolver(moduleFieldsSchema),
    defaultValues: {
      type: "staly",
      widthCm: "",
      heightCm: "",
      orientation: "poziomo",
      finish: "malowana_ral",
      okucieMaterial: "aluminiowe",
      ralColor: "",
    },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    const res = await addModuleAction({ ...values, openingId }, quoteId);
    if (!res.ok) {
      setServerError(res.error);
      return;
    }
    setOpen(false);
    form.reset();
    onAdded();
  });

  return (
    <>
      <Button variant="outline" className="w-full" onClick={() => setOpen(true)}>
        <Plus className="size-4" aria-hidden />
        Dodaj moduł
      </Button>

      <Sheet open={open} onClose={() => setOpen(false)} title="Dodaj moduł">
        <form onSubmit={onSubmit} className="flex flex-col gap-3">
          <Field label="Typ" error={errors.type?.message}>
            <select className={selectClass} {...form.register("type")}>
              {QUOTE_MODULE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {QUOTE_MODULE_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </Field>

          <div className="flex gap-3">
            <div className="flex-1">
              <Field label="Szerokość (cm)" error={errors.widthCm?.message}>
                <TextInput inputMode="decimal" {...form.register("widthCm")} />
              </Field>
            </div>
            <div className="flex-1">
              <Field label="Wysokość (cm)" error={errors.heightCm?.message}>
                <TextInput inputMode="decimal" {...form.register("heightCm")} />
              </Field>
            </div>
          </div>

          <Field label="Orientacja lameli" error={errors.orientation?.message}>
            <select className={selectClass} {...form.register("orientation")}>
              {LAMELA_ORIENTATIONS.map((o) => (
                <option key={o} value={o}>
                  {LAMELA_ORIENTATION_LABELS[o]}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Wykończenie" error={errors.finish?.message}>
            <select className={selectClass} {...form.register("finish")}>
              {LAMELA_FINISHES.map((f) => (
                <option key={f} value={f}>
                  {LAMELA_FINISH_LABELS[f]}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Materiał okucia" error={errors.okucieMaterial?.message}>
            <select className={selectClass} {...form.register("okucieMaterial")}>
              {OKUCIE_MATERIALS.map((m) => (
                <option key={m} value={m}>
                  {OKUCIE_MATERIAL_LABELS[m]}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Kolor RAL (opcjonalnie)" error={errors.ralColor?.message}>
            <TextInput {...form.register("ralColor")} placeholder="np. RAL 7016" autoComplete="off" />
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
            {isSubmitting ? "Dodawanie…" : "Dodaj moduł"}
          </Button>
        </form>
      </Sheet>
    </>
  );
}

export function OpeningsEditor({
  quoteId,
  openings,
}: {
  quoteId: string;
  openings: QuoteOpeningWithModules[];
}) {
  const router = useRouter();
  function refresh() {
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      {openings.length === 0 ? (
        <div className="rounded-app border border-dashed border-border bg-surface/50 px-4 py-8 text-center text-sm text-muted">
          Brak otworów. Dodaj pierwszy, aby zacząć liczyć wycenę.
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {openings.map((opening) => (
            <li key={opening.id} className="rounded-app border border-border bg-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-medium">{opening.label}</p>
                  <p className="tabular text-sm text-muted">
                    {opening.width_cm} × {opening.height_cm} cm
                  </p>
                </div>
                <DeleteButton
                  title="Usunąć otwór?"
                  description="Usunie też wszystkie moduły dodane w tym otworze."
                  onConfirm={() => deleteOpeningAction(opening.id, quoteId)}
                  onDeleted={refresh}
                />
              </div>

              {opening.modules.length > 0 ? (
                <ul className="mt-2 flex flex-col gap-2 border-t border-border pt-2">
                  {opening.modules.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-2 text-sm">
                      <span className="text-muted">
                        {quoteModuleTypeLabel(m.type)} · {lamelaFinishLabel(m.finish)} ·{" "}
                        {lamelaOrientationLabel(m.orientation)}
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="tabular font-medium">{formatPln(m.cost_net_gr)}</span>
                        <DeleteButton
                          title="Usunąć moduł?"
                          description="Usunie moduł z otworu i przeliczy sumy wyceny."
                          onConfirm={() => deleteModuleAction(m.id, quoteId)}
                          onDeleted={refresh}
                        />
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}

              {opening.sliding_rail_cost_gr > 0 ? (
                <p className="mt-2 flex items-center justify-between text-sm text-muted">
                  <span>Szyna wspólna</span>
                  <span className="tabular">{formatPln(opening.sliding_rail_cost_gr)}</span>
                </p>
              ) : null}

              <div className="mt-3">
                <AddModuleForm openingId={opening.id} quoteId={quoteId} onAdded={refresh} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <AddOpeningForm quoteId={quoteId} onAdded={refresh} />
    </div>
  );
}
