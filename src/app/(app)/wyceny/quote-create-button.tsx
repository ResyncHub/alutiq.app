"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createQuoteAction } from "./actions";

/** Nowa wycena — bez formularza; numer, narzut i ważność ustawiają się
 * automatycznie z ustawień firmy (tak jak w oryginalnej appce). */
export function QuoteCreateButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onCreate() {
    setError(null);
    setPending(true);
    const res = await createQuoteAction();
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.push(`/wyceny/${res.data.id}`);
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button onClick={onCreate} disabled={pending}>
        <Plus className="size-4" aria-hidden />
        {pending ? "Tworzenie…" : "Nowa wycena"}
      </Button>
      {error ? (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
