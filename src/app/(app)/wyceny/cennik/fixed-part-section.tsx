"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import type { FixedPricePart } from "@/lib/db/quote-catalog";
import { updateFixedPricePartAction } from "./actions";

function grToInput(gr: number): string {
  return (gr / 100).toFixed(2).replace(".", ",");
}

function FixedPartRow({ row }: { row: FixedPricePart }) {
  const router = useRouter();
  const [label, setLabel] = useState(row.label);
  const [price, setPrice] = useState(grToInput(row.price_net_gr));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSave() {
    setError(null);
    setPending(true);
    const res = await updateFixedPricePartAction({ id: row.id, label, priceGr: price });
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.refresh();
  }

  return (
    <li className="rounded-app border border-border bg-surface px-4 py-3">
      <div className="flex flex-col gap-2">
        <Field label="Nazwa">
          <TextInput value={label} onChange={(e) => setLabel(e.target.value)} autoComplete="off" />
        </Field>
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <Field label="Cena netto (zł)">
              <TextInput
                inputMode="decimal"
                autoComplete="off"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </Field>
          </div>
          <Button variant="outline" onClick={onSave} disabled={pending} className="mb-0.5">
            {pending ? "Zapis…" : "Zapisz"}
          </Button>
        </div>
      </div>
      {error ? (
        <p className="mt-2 text-xs text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </li>
  );
}

export function FixedPartSection({ rows }: { rows: FixedPricePart[] }) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
        Pozycje stałe (drzwi przesuwne)
      </h2>
      <ul className="flex flex-col gap-2">
        {rows.map((r) => (
          <FixedPartRow key={r.id} row={r} />
        ))}
      </ul>
    </section>
  );
}
