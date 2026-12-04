"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  createCoverageLookupRowSchema,
  createLamelaPriceTierSchema,
  createProfilePriceTierSchema,
  updateCoverageLookupRowSchema,
  updateFixedPricePartSchema,
  updateLamelaPriceTierSchema,
  updateOkucieSetPriceSchema,
  updateProfilePriceTierSchema,
} from "@/lib/validation/quote";
import {
  createCoverageLookupRow,
  createLamelaPriceTier,
  createProfilePriceTier,
  deleteCoverageLookupRow,
  deleteLamelaPriceTier,
  deleteProfilePriceTier,
  updateCoverageLookupRow,
  updateFixedPricePart,
  updateLamelaPriceTier,
  updateOkucieSetPrice,
  updateProfilePriceTier,
} from "@/lib/db/quote-catalog";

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

const PATH = "/wyceny/cennik";

export async function createLamelaPriceTierAction(input: unknown): Promise<ActionResult> {
  try {
    const values = createLamelaPriceTierSchema.parse(input);
    await createLamelaPriceTier(values);
    revalidatePath(PATH);
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

export async function updateLamelaPriceTierAction(input: unknown): Promise<ActionResult> {
  try {
    const values = updateLamelaPriceTierSchema.parse(input);
    await updateLamelaPriceTier(values);
    revalidatePath(PATH);
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

export async function deleteLamelaPriceTierAction(id: string): Promise<ActionResult> {
  try {
    z.string().uuid().parse(id);
    await deleteLamelaPriceTier(id);
    revalidatePath(PATH);
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

export async function createProfilePriceTierAction(input: unknown): Promise<ActionResult> {
  try {
    const values = createProfilePriceTierSchema.parse(input);
    await createProfilePriceTier(values);
    revalidatePath(PATH);
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

export async function updateProfilePriceTierAction(input: unknown): Promise<ActionResult> {
  try {
    const values = updateProfilePriceTierSchema.parse(input);
    await updateProfilePriceTier(values);
    revalidatePath(PATH);
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

export async function deleteProfilePriceTierAction(id: string): Promise<ActionResult> {
  try {
    z.string().uuid().parse(id);
    await deleteProfilePriceTier(id);
    revalidatePath(PATH);
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

export async function updateOkucieSetPriceAction(input: unknown): Promise<ActionResult> {
  try {
    const values = updateOkucieSetPriceSchema.parse(input);
    await updateOkucieSetPrice(values);
    revalidatePath(PATH);
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

export async function updateFixedPricePartAction(input: unknown): Promise<ActionResult> {
  try {
    const values = updateFixedPricePartSchema.parse(input);
    await updateFixedPricePart(values);
    revalidatePath(PATH);
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

export async function createCoverageLookupRowAction(input: unknown): Promise<ActionResult> {
  try {
    const values = createCoverageLookupRowSchema.parse(input);
    await createCoverageLookupRow(values);
    revalidatePath(PATH);
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

export async function updateCoverageLookupRowAction(input: unknown): Promise<ActionResult> {
  try {
    const values = updateCoverageLookupRowSchema.parse(input);
    await updateCoverageLookupRow(values);
    revalidatePath(PATH);
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

export async function deleteCoverageLookupRowAction(id: string): Promise<ActionResult> {
  try {
    z.string().uuid().parse(id);
    await deleteCoverageLookupRow(id);
    revalidatePath(PATH);
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}
