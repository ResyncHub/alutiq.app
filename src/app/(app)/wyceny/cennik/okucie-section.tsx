"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/field";
import { okucieMaterialLabel } from "@/lib/domain/dictionaries";
import type { OkucieSetPrice } from "@/lib/db/quote-catalog";
import { updateOkucieSetPriceAction } from "./actions";

function grToInput(gr: number): string {
  return (gr / 100).toFixed(2).replace(".", ",");
}

function OkucieRow({ row }: { row: OkucieSetPrice }) {
  const router = useRouter();
  const [value, setValue] = useState(grToInput(row.price_net_gr));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSave() {
    setError(null);
    setPending(true);
    const res = await updateOkucieSetPriceAction({ id: row.id, priceGr: value });
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.refresh();
  }

  return (
    <li className="rounded-app border border-border bg-surface px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{okucieMaterialLabel(row.material)}</span>
        <div className="flex items-center gap-2">
          <TextInput
            inputMode="decimal"
            autoComplete="off"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="w-28 text-right"
          />
          <Button variant="outline" onClick={onSave} disabled={pending}>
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

export function OkucieSection({ rows }: { rows: OkucieSetPrice[] }) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
        Okucia (zestaw do 6 lameli)
      </h2>
      <ul className="flex flex-col gap-2">
        {rows.map((r) => (
          <OkucieRow key={r.id} row={r} />
        ))}
      </ul>
    </section>
  );
}
