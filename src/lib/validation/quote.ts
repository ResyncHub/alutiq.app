import { z } from "zod";
import { parsePlnToGr } from "@/lib/domain/money";
import {
  LAMELA_FINISHES,
  LAMELA_ORIENTATIONS,
  OKUCIE_MATERIALS,
  PROFILE_TYPES,
  QUOTE_ITEM_UNITS,
  QUOTE_KINDS,
  QUOTE_MODULE_TYPES,
  QUOTE_STATUSES,
} from "@/lib/domain/dictionaries";
import { optionalDate, optionalEmail, optionalText } from "./common";

/**
 * Schematy walidacji dla domeny Wycen — jedno źródło prawdy dla formularzy
 * i Server Actions (CLAUDE.md §5). Dwa rodzaje wyceny (`kind`, §3): lamele
 * aluminiowe (silnik cenowy) i serwis (pozycje wpisywane ręcznie). Klient
 * wyceny serwisowej może być opcjonalnie podpięty do bazy klientów serwisu
 * (`customer`/`site`) — dane i tak trafiają do płaskich pól `client_*`,
 * tak jak w lamelach.
 */

/** Integer procent 0..max — akceptuje string z formularza i number (idempotentne). */
const percentField = (max: number) =>
  z.union([z.string(), z.number()]).transform((v, ctx) => {
    const n = typeof v === "number" ? v : Number.parseInt(v.trim().replace(",", "."), 10);
    if (!Number.isInteger(n) || n < 0 || n > max) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Podaj liczbę całkowitą 0–${max}.` });
      return z.NEVER;
    }
    return n;
  });

/** Kwota w groszach, dopuszcza zero (np. montaż 0 zł) — w odróżnieniu od
 * `amountGrField` z common.ts, które wymaga kwoty > 0. */
const nonNegativeAmountGrField = z.union([z.string(), z.number()]).transform((v, ctx) => {
  if (typeof v === "number") {
    if (!Number.isInteger(v) || v < 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Podaj poprawną kwotę." });
      return z.NEVER;
    }
    return v;
  }
  const trimmed = v.trim();
  if (trimmed === "") return 0;
  const gr = parsePlnToGr(trimmed);
  if (gr === null || gr < 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Podaj poprawną kwotę." });
    return z.NEVER;
  }
  return gr;
});

/** Dodatnia liczba całkowita (np. dni ważności wyceny). */
const positiveIntField = (max: number) =>
  z.union([z.string(), z.number()]).transform((v, ctx) => {
    const n = typeof v === "number" ? v : Number.parseInt(v.trim(), 10);
    if (!Number.isInteger(n) || n <= 0 || n > max) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Podaj liczbę całkowitą 1–${max}.` });
      return z.NEVER;
    }
    return n;
  });

/** Dodatni wymiar w cm — akceptuje string ("140,5") i number. */
const positiveCmField = z.union([z.string(), z.number()]).transform((v, ctx) => {
  const n = typeof v === "number" ? v : Number.parseFloat(v.trim().replace(",", "."));
  if (!Number.isFinite(n) || n <= 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Podaj poprawny wymiar (cm)." });
    return z.NEVER;
  }
  return Math.round(n * 10) / 10;
});

/** Opcjonalny dodatni wymiar w cm — pusty/0/ujemny -> null. */
const optionalPositiveCmField = z
  .union([z.string(), z.number()])
  .nullish()
  .transform((v) => {
    if (v === null || v === undefined) return null;
    const n = typeof v === "number" ? v : Number.parseFloat(v.trim().replace(",", "."));
    return Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : null;
  });

// ---------------------------------------------------------------------------
// quote_client — katalog klientów dla wycen (osobny od customer, §3)
// ---------------------------------------------------------------------------

export const quoteClientFieldsSchema = z.object({
  name: z.string().trim().min(1, "Podaj nazwę klienta").max(200),
  isCompany: z.boolean().default(false),
  nip: optionalText(20),
  address: optionalText(300),
  email: optionalEmail,
  phone: optionalText(40),
  notes: optionalText(2000),
});
export type QuoteClientFieldsValues = z.output<typeof quoteClientFieldsSchema>;

export const createQuoteClientSchema = quoteClientFieldsSchema;
export const updateQuoteClientSchema = quoteClientFieldsSchema.extend({ id: z.string().uuid() });
export type UpdateQuoteClientValues = z.output<typeof updateQuoteClientSchema>;

// ---------------------------------------------------------------------------
// quote_company_settings
// ---------------------------------------------------------------------------

export const quoteCompanySettingsFieldsSchema = z.object({
  name: z.string().trim().min(1, "Podaj nazwę firmy").max(200),
  address: optionalText(300),
  nip: optionalText(20),
  phone: optionalText(40),
  email: optionalEmail,
  bankAccount: optionalText(60),
  logoUrl: optionalText(500),
  footerTerms: optionalText(2000),
  quoteValidityDays: positiveIntField(365),
  defaultMarkupPercent: percentField(1000),
  defaultInstallationGr: nonNegativeAmountGrField,
  quoteNumberPrefix: z.string().trim().min(1, "Podaj prefiks numeracji").max(20),
});
export type QuoteCompanySettingsValues = z.output<typeof quoteCompanySettingsFieldsSchema>;

// ---------------------------------------------------------------------------
// quote — nowa wycena
// ---------------------------------------------------------------------------

/** Nowa wycena serwisowa: klient opcjonalny — wybrany z bazy klientów (prefill
 * danych) albo brak (dane wpisuje się ręcznie w edycji nagłówka, jak w lamelach). */
export const createQuoteSchema = z.object({
  kind: z.enum(QUOTE_KINDS).default("lamela"),
  customerId: z.string().uuid().nullish(),
  siteId: z.string().uuid().nullish(),
});
export type CreateQuoteValues = z.output<typeof createQuoteSchema>;

// ---------------------------------------------------------------------------
// quote — nagłówek
// ---------------------------------------------------------------------------

export const quoteHeaderFieldsSchema = z.object({
  clientName: optionalText(200),
  clientNip: optionalText(20),
  clientAddress: optionalText(300),
  clientEmail: optionalEmail,
  clientPhone: optionalText(40),
  validUntil: optionalDate,
  markupPercent: percentField(1000),
  discountPercent: percentField(100),
  installationGr: nonNegativeAmountGrField,
  notes: optionalText(2000),
});
export type QuoteHeaderValues = z.output<typeof quoteHeaderFieldsSchema>;

export const updateQuoteHeaderSchema = quoteHeaderFieldsSchema.extend({ id: z.string().uuid() });
export type UpdateQuoteHeaderValues = z.output<typeof updateQuoteHeaderSchema>;

export const updateQuoteStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(QUOTE_STATUSES),
});

// ---------------------------------------------------------------------------
// quote_opening
// ---------------------------------------------------------------------------

export const addOpeningSchema = z.object({
  quoteId: z.string().uuid(),
  label: optionalText(200),
  widthCm: positiveCmField,
  heightCm: positiveCmField,
});
export type AddOpeningValues = z.output<typeof addOpeningSchema>;

// ---------------------------------------------------------------------------
// quote_module
// ---------------------------------------------------------------------------

export const addModuleSchema = z.object({
  openingId: z.string().uuid(),
  type: z.enum(QUOTE_MODULE_TYPES),
  widthCm: positiveCmField,
  heightCm: positiveCmField,
  orientation: z.enum(LAMELA_ORIENTATIONS),
  finish: z.enum(LAMELA_FINISHES),
  okucieMaterial: z.enum(OKUCIE_MATERIALS),
  ralColor: optionalText(60),
});
export type AddModuleValues = z.output<typeof addModuleSchema>;

/** Czysto wizualne nadpisanie wymiarów w podglądzie/PDF (§: nie zmienia ceny). */
export const updateModuleDisplayDimensionsSchema = z.object({
  moduleId: z.string().uuid(),
  displayWidthCm: optionalPositiveCmField,
  displayHeightCm: optionalPositiveCmField,
});

/** Ręczna korekta jednej pozycji w rozpisce kosztu (moduł albo szyna otworu). */
export const updateLineQuantitySchema = z.object({
  id: z.string().uuid(),
  lineIndex: z.number().int().min(0),
  quantity: z.union([z.string(), z.number()]).transform((v, ctx) => {
    const n = typeof v === "number" ? v : Number.parseFloat(v.trim().replace(",", "."));
    if (!Number.isFinite(n) || n < 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Podaj poprawną ilość." });
      return z.NEVER;
    }
    return n;
  }),
});

export const deleteLineSchema = z.object({
  id: z.string().uuid(),
  lineIndex: z.number().int().min(0),
});

// ---------------------------------------------------------------------------
// quote_custom_item
// ---------------------------------------------------------------------------

export const quoteCustomItemFieldsSchema = z.object({
  label: z.string().trim().min(1, "Podaj nazwę pozycji").max(200),
  unit: z.enum(QUOTE_ITEM_UNITS),
  widthCm: optionalPositiveCmField,
  heightCm: optionalPositiveCmField,
  quantity: z.union([z.string(), z.number()]).transform((v, ctx) => {
    const n = typeof v === "number" ? v : Number.parseFloat(v.trim().replace(",", ".") || "1");
    if (!Number.isFinite(n) || n <= 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Podaj poprawną ilość." });
      return z.NEVER;
    }
    return n;
  }),
  unitPriceGr: nonNegativeAmountGrField,
});
export type QuoteCustomItemFieldsValues = z.output<typeof quoteCustomItemFieldsSchema>;

export const addCustomItemSchema = quoteCustomItemFieldsSchema.extend({
  quoteId: z.string().uuid(),
});
export const updateCustomItemSchema = quoteCustomItemFieldsSchema.extend({
  id: z.string().uuid(),
});

// ---------------------------------------------------------------------------
// Cennik (katalog cen silnika wycen) — konfiguracja, nie historia (§4: bez
// deleted_at). Edytowane rzadko, więc walidacja jest prosta i surowa.
// ---------------------------------------------------------------------------

const lengthCmField = positiveIntField(2000);
const countField = positiveIntField(200);

export const lamelaPriceTierFieldsSchema = z.object({
  finish: z.enum(LAMELA_FINISHES),
  lengthCm: lengthCmField,
  priceGr: nonNegativeAmountGrField,
});
export type LamelaPriceTierFieldsValues = z.output<typeof lamelaPriceTierFieldsSchema>;
export const createLamelaPriceTierSchema = lamelaPriceTierFieldsSchema;
export const updateLamelaPriceTierSchema = lamelaPriceTierFieldsSchema.extend({
  id: z.string().uuid(),
});

export const profilePriceTierFieldsSchema = z.object({
  profileType: z.enum(PROFILE_TYPES),
  lengthCm: lengthCmField,
  priceGr: nonNegativeAmountGrField,
});
export type ProfilePriceTierFieldsValues = z.output<typeof profilePriceTierFieldsSchema>;
export const createProfilePriceTierSchema = profilePriceTierFieldsSchema;
export const updateProfilePriceTierSchema = profilePriceTierFieldsSchema.extend({
  id: z.string().uuid(),
});

/** Tylko edycja ceny — materiały okucia są stałe (aluminiowe/plastikowe), bez dodawania/usuwania. */
export const updateOkucieSetPriceSchema = z.object({
  id: z.string().uuid(),
  priceGr: nonNegativeAmountGrField,
});

/** Tylko edycja etykiety/ceny — kody pozycji stałych są stałe, bez dodawania/usuwania. */
export const updateFixedPricePartSchema = z.object({
  id: z.string().uuid(),
  label: z.string().trim().min(1, "Podaj nazwę pozycji").max(200),
  priceGr: nonNegativeAmountGrField,
});

export const coverageLookupRowFieldsSchema = z.object({
  orientation: z.enum(LAMELA_ORIENTATIONS),
  coverageCm: positiveCmField,
  lamelCount: countField,
  uchwytSets: countField,
});
export type CoverageLookupRowFieldsValues = z.output<typeof coverageLookupRowFieldsSchema>;
export const createCoverageLookupRowSchema = coverageLookupRowFieldsSchema;
export const updateCoverageLookupRowSchema = coverageLookupRowFieldsSchema.extend({
  id: z.string().uuid(),
});

export const deleteCatalogRowSchema = z.object({ id: z.string().uuid() });
