"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import type { SiteOption } from "@/lib/db/sites";
import { createQuoteAction } from "./actions";

type CustomerOption = { id: string; label: string };

const selectClass =
  "touch-target w-full rounded-app border border-border bg-surface px-3 text-sm outline-none focus:border-accent";

/** Nowa wycena — wybór rodzaju (lamele / serwis). Lamele tworzą się od razu
 * (jak dotąd); serwis pozwala opcjonalnie podpiąć klienta z bazy serwisu. */
export function QuoteCreateButton({
  customers,
  sites,
}: {
  customers: CustomerOption[];
  sites: SiteOption[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"choice" | "serwis">("choice");
  const [customerId, setCustomerId] = useState("");
  const [siteId, setSiteId] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openSheet() {
    setMode("choice");
    setCustomerId("");
    setSiteId("");
    setError(null);
    setOpen(true);
  }

  async function create(kind: "lamela" | "serwis") {
    setError(null);
    setPending(true);
    const res = await createQuoteAction({
      kind,
      customerId: kind === "serwis" && customerId ? customerId : undefined,
      siteId: kind === "serwis" && siteId ? siteId : undefined,
    });
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setOpen(false);
    router.push(`/wyceny/${res.data.id}`);
  }

  const customerSites = sites.filter((s) => s.customerId === customerId);

  return (
    <>
      <Button onClick={openSheet}>
        <Plus className="size-4" aria-hidden />
        Nowa wycena
      </Button>

      <Sheet open={open} onClose={() => setOpen(false)} title="Nowa wycena">
        {mode === "choice" ? (
          <div className="flex flex-col gap-3">
            <Button variant="primary" className="w-full" onClick={() => create("lamela")} disabled={pending}>
              {pending ? "Tworzenie…" : "Lamele aluminiowe"}
            </Button>
            <Button variant="outline" className="w-full" onClick={() => setMode("serwis")} disabled={pending}>
              Serwis
            </Button>
            {error ? (
              <p className="text-sm text-danger" role="alert">
                {error}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <Field label="Klient (opcjonalnie)">
              <select
                className={selectClass}
                value={customerId}
                onChange={(e) => {
                  setCustomerId(e.target.value);
                  setSiteId("");
                }}
              >
                <option value="">— wpiszę dane ręcznie —</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Field>

            {customerSites.length > 0 ? (
              <Field label="Obiekt klienta (opcjonalnie)">
                <select className={selectClass} value={siteId} onChange={(e) => setSiteId(e.target.value)}>
                  <option value="">— bez obiektu —</option>
                  {customerSites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </Field>
            ) : null}

            {error ? (
              <p className="text-sm text-danger" role="alert">
                {error}
              </p>
            ) : null}

            <Button onClick={() => create("serwis")} disabled={pending} className="mt-1">
              {pending ? "Tworzenie…" : "Dodaj wycenę serwisową"}
            </Button>
          </div>
        )}
      </Sheet>
    </>
  );
}
