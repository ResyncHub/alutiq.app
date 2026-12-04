"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { quoteCompanySettingsFieldsSchema } from "@/lib/validation/quote";
import { updateQuoteCompanySettings } from "@/lib/db/quote-catalog";

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

/** Zamienia dowolny błąd na czytelny komunikat po polsku. */
function toMessage(e: unknown): string {
  if (e instanceof z.ZodError) {
    return e.issues[0]?.message ?? "Dane są nieprawidłowe.";
  }
  if (e instanceof Error) return e.message;
  return "Wystąpił nieoczekiwany błąd.";
}

/** Zapis ustawień firmy do wycen (dane do PDF, domyślny narzut/montaż, prefiks numeracji). */
export async function updateQuoteCompanySettingsAction(input: unknown): Promise<ActionResult> {
  try {
    const values = quoteCompanySettingsFieldsSchema.parse(input);
    await updateQuoteCompanySettings(values);
    revalidatePath("/wyceny/ustawienia");
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}
