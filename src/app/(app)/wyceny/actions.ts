"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  addCustomItemSchema,
  addModuleSchema,
  addOpeningSchema,
  createQuoteSchema,
  updateCustomItemSchema,
  updateQuoteHeaderSchema,
  updateQuoteStatusSchema,
} from "@/lib/validation/quote";
import {
  addCustomItem,
  addModule,
  addOpening,
  createQuote,
  deleteCustomItem,
  deleteModule,
  deleteOpening,
  duplicateQuote,
  softDeleteQuote,
  updateCustomItem,
  updateQuoteHeader,
  updateQuoteStatus,
} from "@/lib/db/quotes";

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

/** Nowa wycena — numer, narzut i ważność ustawiają się automatycznie z ustawień firmy.
 * Dla wyceny serwisowej można podać klienta/obiekt z bazy serwisu (opcjonalnie). */
export async function createQuoteAction(input?: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const values = createQuoteSchema.parse(input ?? {});
    const quote = await createQuote(values);
    revalidatePath("/wyceny");
    return { ok: true, data: { id: quote.id } };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

/** Duplikat wyceny — kopiuje nagłówek, otwory i moduły. */
export async function duplicateQuoteAction(
  id: string,
): Promise<ActionResult<{ id: string }>> {
  try {
    z.string().uuid().parse(id);
    const quote = await duplicateQuote(id);
    revalidatePath("/wyceny");
    return { ok: true, data: { id: quote.id } };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

/** Edycja nagłówka wyceny (dane klienta, narzut/rabat/montaż, ważność, notatka). */
export async function updateQuoteHeaderAction(input: unknown): Promise<ActionResult> {
  try {
    const values = updateQuoteHeaderSchema.parse(input);
    await updateQuoteHeader(values);
    revalidatePath("/wyceny");
    revalidatePath(`/wyceny/${values.id}`);
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

/** Zmiana statusu wyceny. */
export async function updateQuoteStatusAction(
  id: string,
  status: string,
): Promise<ActionResult> {
  try {
    const values = updateQuoteStatusSchema.parse({ id, status });
    await updateQuoteStatus(values);
    revalidatePath("/wyceny");
    revalidatePath(`/wyceny/${id}`);
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

/** Miękkie usunięcie wyceny. */
export async function deleteQuoteAction(id: string): Promise<ActionResult> {
  try {
    z.string().uuid().parse(id);
    await softDeleteQuote(id);
    revalidatePath("/wyceny");
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

/** Dodanie otworu do wyceny. */
export async function addOpeningAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const values = addOpeningSchema.parse(input);
    const opening = await addOpening(values);
    revalidatePath(`/wyceny/${values.quoteId}`);
    return { ok: true, data: { id: opening.id } };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

/** Usunięcie otworu (kasuje też jego moduły). */
export async function deleteOpeningAction(id: string, quoteId: string): Promise<ActionResult> {
  try {
    z.string().uuid().parse(id);
    await deleteOpening(id);
    revalidatePath(`/wyceny/${quoteId}`);
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

/** Dodanie modułu do otworu — koszt liczy silnik cenowy (może rzucić błąd,
 * jeśli wymiar nie mieści się w cenniku). */
export async function addModuleAction(
  input: unknown,
  quoteId: string,
): Promise<ActionResult<{ id: string }>> {
  try {
    const values = addModuleSchema.parse(input);
    const module_ = await addModule(values);
    revalidatePath(`/wyceny/${quoteId}`);
    return { ok: true, data: { id: module_.id } };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

/** Usunięcie modułu (przelicza szynę otworu, jeśli to był ostatni jezdny). */
export async function deleteModuleAction(id: string, quoteId: string): Promise<ActionResult> {
  try {
    z.string().uuid().parse(id);
    await deleteModule(id);
    revalidatePath(`/wyceny/${quoteId}`);
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

/** Dodanie pozycji własnej (ręcznie wpisane dane — serwis albo dopisek do lameli). */
export async function addCustomItemAction(
  input: unknown,
  quoteId: string,
): Promise<ActionResult<{ id: string }>> {
  try {
    const values = addCustomItemSchema.parse(input);
    const item = await addCustomItem(values);
    revalidatePath(`/wyceny/${quoteId}`);
    return { ok: true, data: { id: item.id } };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

/** Edycja pozycji własnej. */
export async function updateCustomItemAction(input: unknown, quoteId: string): Promise<ActionResult> {
  try {
    const values = updateCustomItemSchema.parse(input);
    await updateCustomItem(values);
    revalidatePath(`/wyceny/${quoteId}`);
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

/** Usunięcie pozycji własnej. */
export async function deleteCustomItemAction(id: string, quoteId: string): Promise<ActionResult> {
  try {
    z.string().uuid().parse(id);
    await deleteCustomItem(id);
    revalidatePath(`/wyceny/${quoteId}`);
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}
