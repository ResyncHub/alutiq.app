"use client";

import { useState, type ReactNode } from "react";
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
import { QUOTE_ITEM_UNITS, QUOTE_ITEM_UNIT_LABELS, quoteItemUnitLabel } from "@/lib/domain/dictionaries";
import { quoteCustomItemFieldsSchema } from "@/lib/validation/quote";
import type { QuoteCustomItem } from "@/lib/db/quotes";
import { addCustomItemAction, deleteCustomItemAction, updateCustomItemAction } from "../actions";

type ItemFormValues = z.input<typeof quoteCustomItemFieldsSchema>;
type ItemFieldsValues = z.output<typeof quoteCustomItemFieldsSchema>;

const selectClass =
  "touch-target w-full rounded-app border border-border bg-surface px-3 text-sm outline-none focus:border-accent";

function grToInput(gr: number): string {
  return (gr / 100).toFixed(2).replace(".", ",");
}

/** Formularz pozycji własnej — dodawanie i edycja (ten sam Sheet, różny trigger). */
function ItemForm({
  quoteId,
  item,
  onDone,
  trigger,
}: {
  quoteId: string;
  item?: QuoteCustomItem;
  onDone: () => void;
  trigger: (open: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<ItemFormValues, unknown, ItemFieldsValues>({
    resolver: zodResolver(quoteCustomItemFieldsSchema),
    defaultValues: item
      ? {
          label: item.label,
          unit: item.unit as (typeof QUOTE_ITEM_UNITS)[number],
          widthCm: item.width_cm ?? "",
          heightCm: item.height_cm ?? "",
          quantity: item.quantity,
          unitPriceGr: grToInput(item.unit_price_gr),
        }
      : { label: "", unit: "szt", widthCm: "", heightCm: "", quantity: 1, unitPriceGr: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    const res = item
      ? await updateCustomItemAction({ ...values, id: item.id }, quoteId)
      : await addCustomItemAction({ ...values, quoteId }, quoteId);
    if (!res.ok) {
      setServerError(res.error);
      return;
    }
    setOpen(false);
    form.reset();
    onDone();
  });

  return (
    <>
      {trigger(() => setOpen(true))}

      <Sheet open={open} onClose={() => setOpen(false)} title={item ? "Edytuj pozycję" : "Dodaj pozycję"}>
        <form onSubmit={onSubmit} className="flex flex-col gap-3">
          <Field label="Nazwa pozycji" error={errors.label?.message}>
            <TextInput
              {...form.register("label")}
              placeholder="np. Wymiana napędu bramy"
              autoComplete="off"
            />
          </Field>

          <div className="flex gap-3">
            <div className="flex-1">
              <Field label="Szerokość (cm, opcjonalnie)" error={errors.widthCm?.message}>
                <TextInput inputMode="decimal" {...form.register("widthCm")} />
              </Field>
            </div>
            <div className="flex-1">
              <Field label="Wysokość (cm, opcjonalnie)" error={errors.heightCm?.message}>
                <TextInput inputMode="decimal" {...form.register("heightCm")} />
              </Field>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <Field label="Ilość" error={errors.quantity?.message}>
                <TextInput inputMode="decimal" {...form.register("quantity")} />
              </Field>
            </div>
            <div className="flex-1">
              <Field label="Jednostka" error={errors.unit?.message}>
                <select className={selectClass} {...form.register("unit")}>
                  {QUOTE_ITEM_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {QUOTE_ITEM_UNIT_LABELS[u]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </div>

          <Field label="Cena jedn. (zł)" error={errors.unitPriceGr?.message}>
            <TextInput inputMode="decimal" placeholder="0,00" {...form.register("unitPriceGr")} />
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
            {isSubmitting ? "Zapisywanie…" : item ? "Zapisz pozycję" : "Dodaj pozycję"}
          </Button>
        </form>
      </Sheet>
    </>
  );
}

export function CustomItemsEditor({
  quoteId,
  items,
}: {
  quoteId: string;
  items: QuoteCustomItem[];
}) {
  const router = useRouter();
  function refresh() {
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      {items.length === 0 ? (
        <div className="rounded-app border border-dashed border-border bg-surface/50 px-4 py-8 text-center text-sm text-muted">
          Brak pozycji. Dodaj pierwszą.
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-app border border-border bg-surface px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{item.label}</p>
                <p className="tabular text-sm text-muted">
                  {item.quantity} {quoteItemUnitLabel(item.unit)} × {formatPln(item.unit_price_gr)}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <span className="tabular font-medium">{formatPln(item.total_gr)}</span>
                <ItemForm
                  quoteId={quoteId}
                  item={item}
                  onDone={refresh}
                  trigger={(openForm) => (
                    <Button
                      variant="ghost"
                      className="px-2"
                      aria-label="Edytuj pozycję"
                      onClick={openForm}
                    >
                      <Pencil className="size-4" aria-hidden />
                    </Button>
                  )}
                />
                <DeleteButton
                  title="Usunąć pozycję?"
                  description="Usunie pozycję z wyceny i przeliczy sumy."
                  onConfirm={() => deleteCustomItemAction(item.id, quoteId)}
                  onDeleted={refresh}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <ItemForm
        quoteId={quoteId}
        onDone={refresh}
        trigger={(openForm) => (
          <Button variant="primary" className="w-full" onClick={openForm}>
            <Plus className="size-4" aria-hidden />
            Dodaj pozycję
          </Button>
        )}
      />
    </div>
  );
}
