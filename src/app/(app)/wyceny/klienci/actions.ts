"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createQuoteClientSchema, updateQuoteClientSchema } from "@/lib/validation/quote";
import {
  createQuoteClient,
  softDeleteQuoteClient,
  updateQuoteClient,
} from "@/lib/db/quote-clients";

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

/** Dodanie klienta do katalogu wycen (osobny od `customer`, §3). */
export async function createQuoteClientAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  try {
    const values = createQuoteClientSchema.parse(input);
    const client = await createQuoteClient(values);
    revalidatePath("/wyceny/klienci");
    return { ok: true, data: { id: client.id } };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

/** Edycja danych klienta wycen. */
export async function updateQuoteClientAction(input: unknown): Promise<ActionResult> {
  try {
    const values = updateQuoteClientSchema.parse(input);
    await updateQuoteClient(values);
    revalidatePath("/wyceny/klienci");
    revalidatePath(`/wyceny/klienci/${values.id}`);
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

/** Miękkie usunięcie klienta wycen. */
export async function deleteQuoteClientAction(id: string): Promise<ActionResult> {
  try {
    z.string().uuid().parse(id);
    await softDeleteQuoteClient(id);
    revalidatePath("/wyceny/klienci");
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}
