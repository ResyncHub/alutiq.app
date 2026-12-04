/**
 * Słowniki domenowe — mapowanie wartości z bazy (angielski) na etykiety UI (polski).
 * Wartości muszą zgadzać się z constraintami CHECK w migracjach.
 */

export const CUSTOMER_KINDS = ["person", "company"] as const;
export type CustomerKind = (typeof CUSTOMER_KINDS)[number];

export const CUSTOMER_KIND_LABELS: Record<CustomerKind, string> = {
  person: "Osoba",
  company: "Firma",
};

export const DEVICE_TYPES = [
  "gate",
  "drive",
  "window",
  "door",
  "automatic_door",
  "roller_shutter",
  "awning",
  "pergola",
  "other",
] as const;
export type DeviceType = (typeof DEVICE_TYPES)[number];

export const DEVICE_TYPE_LABELS: Record<DeviceType, string> = {
  gate: "Brama",
  drive: "Napęd / silnik",
  window: "Okno",
  door: "Drzwi",
  automatic_door: "Automat drzwiowy",
  roller_shutter: "Roleta",
  awning: "Markiza",
  pergola: "Pergola tarasowa",
  other: "Inne",
};

export function deviceTypeLabel(value: string): string {
  return (DEVICE_TYPE_LABELS as Record<string, string>)[value] ?? value;
}

export function customerKindLabel(value: string): string {
  return (CUSTOMER_KIND_LABELS as Record<string, string>)[value] ?? value;
}

// Statusy zleceń — wartości muszą zgadzać się z CHECK w migracji (CLAUDE.md §3).
export const JOB_STATUSES = [
  "new",
  "scheduled",
  "in_progress",
  "waiting_parts",
  "done",
  "settled",
  "cancelled",
] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  new: "Nowe",
  scheduled: "Zaplanowane",
  in_progress: "W toku",
  waiting_parts: "Czeka na części",
  done: "Zrobione",
  settled: "Rozliczone",
  cancelled: "Anulowane",
};

/** Klasy Tailwind koloru statusu (tło + tekst), spójne z motywem. */
export const JOB_STATUS_CLASSES: Record<JobStatus, string> = {
  new: "bg-surface-2 text-muted",
  scheduled: "bg-accent/15 text-accent",
  in_progress: "bg-accent/15 text-accent",
  waiting_parts: "bg-warning/15 text-warning",
  done: "bg-success/15 text-success",
  settled: "bg-success/15 text-success",
  cancelled: "bg-danger/15 text-danger",
};

/** Kolor ramki statusu — do oznaczeń dnia w kalendarzu. */
export const JOB_STATUS_BORDER: Record<JobStatus, string> = {
  new: "border-muted",
  scheduled: "border-accent",
  in_progress: "border-accent",
  waiting_parts: "border-warning",
  done: "border-success",
  settled: "border-success",
  cancelled: "border-danger",
};

export function jobStatusBorder(value: string): string {
  return (JOB_STATUS_BORDER as Record<string, string>)[value] ?? "border-muted";
}

/**
 * Priorytet do wyboru koloru ramki dnia, gdy jest kilka zleceń (pierwszy wygrywa).
 * Najpierw stany wymagające uwagi, na końcu zakończone/anulowane.
 */
const STATUS_PRIORITY: JobStatus[] = [
  "waiting_parts",
  "in_progress",
  "scheduled",
  "new",
  "done",
  "settled",
  "cancelled",
];

/** Wybiera status o najwyższym priorytecie z listy (do koloru ramki dnia). */
export function dominantStatus(statuses: string[]): JobStatus | null {
  for (const s of STATUS_PRIORITY) {
    if (statuses.includes(s)) return s;
  }
  return null;
}

export function jobStatusLabel(value: string): string {
  return (JOB_STATUS_LABELS as Record<string, string>)[value] ?? value;
}

// Kategorie wydatków — wartości zgodne z CHECK w migracji.
export const EXPENSE_CATEGORIES = [
  "material_parts",
  "fuel_travel",
  "tools",
  "other",
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  material_parts: "Materiały / części",
  fuel_travel: "Paliwo / dojazd",
  tools: "Narzędzia i sprzęt",
  other: "Inne",
};

export function expenseCategoryLabel(value: string): string {
  return (EXPENSE_CATEGORY_LABELS as Record<string, string>)[value] ?? value;
}

// Moduł Wycen (lamele aluminiowe) — wartości zgodne z CHECK w migracji §3.

export const QUOTE_KINDS = ["lamela", "serwis"] as const;
export type QuoteKind = (typeof QUOTE_KINDS)[number];

export const QUOTE_KIND_LABELS: Record<QuoteKind, string> = {
  lamela: "Lamele aluminiowe",
  serwis: "Serwis",
};

export function quoteKindLabel(value: string): string {
  return (QUOTE_KIND_LABELS as Record<string, string>)[value] ?? value;
}

export const QUOTE_STATUSES = ["draft", "sent", "accepted", "rejected"] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  draft: "Szkic",
  sent: "Wysłana",
  accepted: "Zaakceptowana",
  rejected: "Odrzucona",
};

/** Klasy Tailwind koloru statusu wyceny (tło + tekst), spójne z JOB_STATUS_CLASSES. */
export const QUOTE_STATUS_CLASSES: Record<QuoteStatus, string> = {
  draft: "bg-surface-2 text-muted",
  sent: "bg-accent/15 text-accent",
  accepted: "bg-success/15 text-success",
  rejected: "bg-danger/15 text-danger",
};

export function quoteStatusClasses(value: string): string {
  return (QUOTE_STATUS_CLASSES as Record<string, string>)[value] ?? "bg-surface-2 text-muted";
}

export function quoteStatusLabel(value: string): string {
  return (QUOTE_STATUS_LABELS as Record<string, string>)[value] ?? value;
}

export const LAMELA_FINISHES = ["malowana_ral", "drewnopodobna"] as const;
export type LamelaFinishValue = (typeof LAMELA_FINISHES)[number];

export const LAMELA_FINISH_LABELS: Record<LamelaFinishValue, string> = {
  malowana_ral: "Malowana RAL",
  drewnopodobna: "Drewnopodobna",
};

export function lamelaFinishLabel(value: string): string {
  return (LAMELA_FINISH_LABELS as Record<string, string>)[value] ?? value;
}

export const OKUCIE_MATERIALS = ["aluminiowe", "plastikowe"] as const;
export type OkucieMaterialValue = (typeof OKUCIE_MATERIALS)[number];

export const OKUCIE_MATERIAL_LABELS: Record<OkucieMaterialValue, string> = {
  aluminiowe: "Aluminiowe",
  plastikowe: "Plastikowe",
};

export function okucieMaterialLabel(value: string): string {
  return (OKUCIE_MATERIAL_LABELS as Record<string, string>)[value] ?? value;
}

export const LAMELA_ORIENTATIONS = ["poziomo", "pionowo"] as const;
export type LamelaOrientationValue = (typeof LAMELA_ORIENTATIONS)[number];

export const LAMELA_ORIENTATION_LABELS: Record<LamelaOrientationValue, string> = {
  poziomo: "Lamele poziome",
  pionowo: "Lamele pionowe",
};

export function lamelaOrientationLabel(value: string): string {
  return (LAMELA_ORIENTATION_LABELS as Record<string, string>)[value] ?? value;
}

export const QUOTE_MODULE_TYPES = ["staly", "jezdny"] as const;
export type QuoteModuleTypeValue = (typeof QUOTE_MODULE_TYPES)[number];

export const QUOTE_MODULE_TYPE_LABELS: Record<QuoteModuleTypeValue, string> = {
  staly: "Stały",
  jezdny: "Jezdny (przesuwny)",
};

export function quoteModuleTypeLabel(value: string): string {
  return (QUOTE_MODULE_TYPE_LABELS as Record<string, string>)[value] ?? value;
}

export const QUOTE_ITEM_UNITS = ["szt", "mb"] as const;
export type QuoteItemUnit = (typeof QUOTE_ITEM_UNITS)[number];

export const QUOTE_ITEM_UNIT_LABELS: Record<QuoteItemUnit, string> = {
  szt: "szt.",
  mb: "mb",
};

export function quoteItemUnitLabel(value: string): string {
  return (QUOTE_ITEM_UNIT_LABELS as Record<string, string>)[value] ?? value;
}

export const PROFILE_TYPES = ["rama", "drzwi_przesuwne_gorny", "drzwi_przesuwne_dolny"] as const;
export type ProfileTypeValue = (typeof PROFILE_TYPES)[number];

export const PROFILE_TYPE_LABELS: Record<ProfileTypeValue, string> = {
  rama: "Profil ramy",
  drzwi_przesuwne_gorny: "Profil górny (drzwi przesuwne)",
  drzwi_przesuwne_dolny: "Profil dolny (drzwi przesuwne)",
};

export function profileTypeLabel(value: string): string {
  return (PROFILE_TYPE_LABELS as Record<string, string>)[value] ?? value;
}
