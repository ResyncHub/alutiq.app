import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import { todayInWarsaw } from "@/lib/domain/dates";
import type {
  LamelaFinish,
  LamelaOrientation,
  OkucieMaterial,
  PriceCatalog,
} from "@/lib/domain/quote-pricing";
import {
  createCoverageLookupRowSchema,
  createLamelaPriceTierSchema,
  createProfilePriceTierSchema,
  quoteCompanySettingsFieldsSchema,
  updateCoverageLookupRowSchema,
  updateFixedPricePartSchema,
  updateLamelaPriceTierSchema,
  updateOkucieSetPriceSchema,
  updateProfilePriceTierSchema,
} from "@/lib/validation/quote";

export type QuoteCompanySettings = Database["public"]["Tables"]["quote_company_settings"]["Row"];
export type LamelaPriceTier = Database["public"]["Tables"]["lamela_price_tier"]["Row"];
export type ProfilePriceTier = Database["public"]["Tables"]["profile_price_tier"]["Row"];
export type OkucieSetPrice = Database["public"]["Tables"]["okucie_set_price"]["Row"];
export type FixedPricePart = Database["public"]["Tables"]["fixed_price_part"]["Row"];
export type CoverageLookupRow = Database["public"]["Tables"]["coverage_lookup_row"]["Row"];

/** Unikalny constraint (np. duplikat długości dla tego samego wykończenia)
 * na czytelny komunikat po polsku zamiast surowego błędu Postgresa. */
function friendlyCatalogError(action: string, error: { code?: string; message: string }): Error {
  if (error.code === "23505") {
    return new Error("Taka pozycja już istnieje w cenniku (duplikat tej samej długości/materiału).");
  }
  return new Error(`Nie udało się ${action}: ${error.message}`);
}

/**
 * Ładuje cały cennik modułu Wycen z Supabase do postaci, jaką przyjmuje
 * silnik cenowy (`src/lib/domain/quote-pricing.ts`). Ceny są już w groszach
 * (kolumny `*_gr`) — żadnej konwersji tutaj.
 */
export async function loadPriceCatalog(): Promise<PriceCatalog> {
  const supabase = await createClient();
  const [lamela, profile, okucie, fixed, coverage] = await Promise.all([
    supabase.from("lamela_price_tier").select("finish, length_cm, price_net_gr"),
    supabase.from("profile_price_tier").select("profile_type, length_cm, price_net_gr"),
    supabase.from("okucie_set_price").select("material, price_net_gr"),
    supabase.from("fixed_price_part").select("code, price_net_gr"),
    supabase.from("coverage_lookup_row").select("orientation, coverage_cm, lamel_count, uchwyt_sets"),
  ]);
  for (const result of [lamela, profile, okucie, fixed, coverage]) {
    if (result.error) throw new Error(`Nie udało się pobrać cennika wycen: ${result.error.message}`);
  }

  const lamelaPrices: PriceCatalog["lamelaPrices"] = {
    malowana_ral: new Map(),
    drewnopodobna: new Map(),
  };
  for (const row of lamela.data ?? []) {
    lamelaPrices[row.finish as LamelaFinish].set(row.length_cm, row.price_net_gr);
  }

  const framePrices = new Map<number, number>();
  const slidingTopPrices = new Map<number, number>();
  const slidingBottomPrices = new Map<number, number>();
  for (const row of profile.data ?? []) {
    if (row.profile_type === "rama") framePrices.set(row.length_cm, row.price_net_gr);
    else if (row.profile_type === "drzwi_przesuwne_gorny") slidingTopPrices.set(row.length_cm, row.price_net_gr);
    else if (row.profile_type === "drzwi_przesuwne_dolny") slidingBottomPrices.set(row.length_cm, row.price_net_gr);
  }

  const okucieSetPrices: PriceCatalog["okucieSetPrices"] = { aluminiowe: 0, plastikowe: 0 };
  for (const row of okucie.data ?? []) {
    okucieSetPrices[row.material as OkucieMaterial] = row.price_net_gr;
  }

  let slidingCarriageSetPriceGr = 0;
  let slidingGuideRollerPriceGr = 0;
  for (const row of fixed.data ?? []) {
    if (row.code === "sliding_carriage_set") slidingCarriageSetPriceGr = row.price_net_gr;
    else if (row.code === "sliding_guide_roller") slidingGuideRollerPriceGr = row.price_net_gr;
  }

  const coverageTable = (coverage.data ?? []).map((row) => ({
    orientation: row.orientation as LamelaOrientation,
    coverageCm: row.coverage_cm,
    lamelCount: row.lamel_count,
    uchwytSets: row.uchwyt_sets,
  }));

  return {
    lamelaPrices,
    framePrices,
    slidingTopPrices,
    slidingBottomPrices,
    okucieSetPrices,
    slidingCarriageSetPriceGr,
    slidingGuideRollerPriceGr,
    coverageTable,
  };
}

/** Ustawienia firmy do wycen/PDF — jeden wiersz na użytkownika (zasiany migracją). */
export async function getQuoteCompanySettings(): Promise<QuoteCompanySettings | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("quote_company_settings").select("*").maybeSingle();
  if (error) throw new Error(`Nie udało się pobrać ustawień firmy: ${error.message}`);
  return data;
}

export async function updateQuoteCompanySettings(input: unknown): Promise<QuoteCompanySettings> {
  const v = quoteCompanySettingsFieldsSchema.parse(input);
  const supabase = await createClient();

  const existing = await getQuoteCompanySettings();
  if (!existing) throw new Error("Brak wiersza ustawień firmy w bazie.");

  const { data, error } = await supabase
    .from("quote_company_settings")
    .update({
      name: v.name,
      address: v.address,
      nip: v.nip,
      phone: v.phone,
      email: v.email,
      bank_account: v.bankAccount,
      logo_url: v.logoUrl,
      footer_terms: v.footerTerms,
      quote_validity_days: v.quoteValidityDays,
      default_markup_percent: v.defaultMarkupPercent,
      default_installation_gr: v.defaultInstallationGr,
      quote_number_prefix: v.quoteNumberPrefix,
    })
    .eq("id", existing.id)
    .select("*")
    .single();
  if (error) throw new Error(`Nie udało się zapisać ustawień firmy: ${error.message}`);
  return data;
}

/** Numer wyceny w formacie PREFIX/RRRR/MM/NNN, np. WYC/2026/07/001 — licznik
 * w obrębie miesiąca, w strefie Europe/Warsaw (§7, nie serwerowy UTC). */
export async function generateQuoteNumber(): Promise<string> {
  const supabase = await createClient();
  const settings = await getQuoteCompanySettings();
  const prefix = settings?.quote_number_prefix ?? "WYC";

  const [year, month] = todayInWarsaw().split("-");
  const periodPrefix = `${prefix}/${year}/${month}/`;

  const { count, error } = await supabase
    .from("quote")
    .select("id", { count: "exact", head: true })
    .like("number", `${periodPrefix}%`);
  if (error) throw new Error(`Nie udało się wygenerować numeru wyceny: ${error.message}`);

  const sequence = String((count ?? 0) + 1).padStart(3, "0");
  return `${periodPrefix}${sequence}`;
}

// ---------------------------------------------------------------------------
// Cennik — CRUD administracyjny (§4: tabele konfiguracyjne, bez deleted_at —
// kasowanie twarde, tylko tam gdzie dodawanie/usuwanie w ogóle ma sens).
// ---------------------------------------------------------------------------

export async function listLamelaPriceTiers(): Promise<LamelaPriceTier[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lamela_price_tier")
    .select("*")
    .order("finish", { ascending: true })
    .order("length_cm", { ascending: true });
  if (error) throw new Error(`Nie udało się pobrać cennika lameli: ${error.message}`);
  return data ?? [];
}

export async function createLamelaPriceTier(input: unknown): Promise<LamelaPriceTier> {
  const v = createLamelaPriceTierSchema.parse(input);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lamela_price_tier")
    .insert({ finish: v.finish, length_cm: v.lengthCm, price_net_gr: v.priceGr })
    .select("*")
    .single();
  if (error) throw friendlyCatalogError("dodać pozycję cennika lameli", error);
  return data;
}

export async function updateLamelaPriceTier(input: unknown): Promise<LamelaPriceTier> {
  const v = updateLamelaPriceTierSchema.parse(input);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lamela_price_tier")
    .update({ finish: v.finish, length_cm: v.lengthCm, price_net_gr: v.priceGr })
    .eq("id", v.id)
    .select("*")
    .single();
  if (error) throw friendlyCatalogError("zapisać pozycję cennika lameli", error);
  return data;
}

export async function deleteLamelaPriceTier(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("lamela_price_tier").delete().eq("id", id);
  if (error) throw new Error(`Nie udało się usunąć pozycji cennika lameli: ${error.message}`);
}

export async function listProfilePriceTiers(): Promise<ProfilePriceTier[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profile_price_tier")
    .select("*")
    .order("profile_type", { ascending: true })
    .order("length_cm", { ascending: true });
  if (error) throw new Error(`Nie udało się pobrać cennika profili: ${error.message}`);
  return data ?? [];
}

export async function createProfilePriceTier(input: unknown): Promise<ProfilePriceTier> {
  const v = createProfilePriceTierSchema.parse(input);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profile_price_tier")
    .insert({ profile_type: v.profileType, length_cm: v.lengthCm, price_net_gr: v.priceGr })
    .select("*")
    .single();
  if (error) throw friendlyCatalogError("dodać pozycję cennika profili", error);
  return data;
}

export async function updateProfilePriceTier(input: unknown): Promise<ProfilePriceTier> {
  const v = updateProfilePriceTierSchema.parse(input);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profile_price_tier")
    .update({ profile_type: v.profileType, length_cm: v.lengthCm, price_net_gr: v.priceGr })
    .eq("id", v.id)
    .select("*")
    .single();
  if (error) throw friendlyCatalogError("zapisać pozycję cennika profili", error);
  return data;
}

export async function deleteProfilePriceTier(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("profile_price_tier").delete().eq("id", id);
  if (error) throw new Error(`Nie udało się usunąć pozycji cennika profili: ${error.message}`);
}

/** Tylko dwa stałe wiersze (aluminiowe/plastikowe) — bez dodawania/usuwania. */
export async function listOkucieSetPrices(): Promise<OkucieSetPrice[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("okucie_set_price")
    .select("*")
    .order("material", { ascending: true });
  if (error) throw new Error(`Nie udało się pobrać cennika okuć: ${error.message}`);
  return data ?? [];
}

export async function updateOkucieSetPrice(input: unknown): Promise<OkucieSetPrice> {
  const v = updateOkucieSetPriceSchema.parse(input);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("okucie_set_price")
    .update({ price_net_gr: v.priceGr })
    .eq("id", v.id)
    .select("*")
    .single();
  if (error) throw new Error(`Nie udało się zapisać ceny okucia: ${error.message}`);
  return data;
}

/** Tylko dwa stałe wiersze (wózek jezdny / rolka prowadząca) — bez dodawania/usuwania. */
export async function listFixedPriceParts(): Promise<FixedPricePart[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("fixed_price_part")
    .select("*")
    .order("code", { ascending: true });
  if (error) throw new Error(`Nie udało się pobrać pozycji stałych: ${error.message}`);
  return data ?? [];
}

export async function updateFixedPricePart(input: unknown): Promise<FixedPricePart> {
  const v = updateFixedPricePartSchema.parse(input);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("fixed_price_part")
    .update({ label: v.label, price_net_gr: v.priceGr })
    .eq("id", v.id)
    .select("*")
    .single();
  if (error) throw new Error(`Nie udało się zapisać pozycji stałej: ${error.message}`);
  return data;
}

export async function listCoverageLookupRows(): Promise<CoverageLookupRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("coverage_lookup_row")
    .select("*")
    .order("orientation", { ascending: true })
    .order("coverage_cm", { ascending: true });
  if (error) throw new Error(`Nie udało się pobrać tabeli pokrycia: ${error.message}`);
  return data ?? [];
}

export async function createCoverageLookupRow(input: unknown): Promise<CoverageLookupRow> {
  const v = createCoverageLookupRowSchema.parse(input);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("coverage_lookup_row")
    .insert({
      orientation: v.orientation,
      coverage_cm: v.coverageCm,
      lamel_count: v.lamelCount,
      uchwyt_sets: v.uchwytSets,
    })
    .select("*")
    .single();
  if (error) throw friendlyCatalogError("dodać wiersz tabeli pokrycia", error);
  return data;
}

export async function updateCoverageLookupRow(input: unknown): Promise<CoverageLookupRow> {
  const v = updateCoverageLookupRowSchema.parse(input);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("coverage_lookup_row")
    .update({
      orientation: v.orientation,
      coverage_cm: v.coverageCm,
      lamel_count: v.lamelCount,
      uchwyt_sets: v.uchwytSets,
    })
    .eq("id", v.id)
    .select("*")
    .single();
  if (error) throw friendlyCatalogError("zapisać wiersz tabeli pokrycia", error);
  return data;
}

export async function deleteCoverageLookupRow(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("coverage_lookup_row").delete().eq("id", id);
  if (error) throw new Error(`Nie udało się usunąć wiersza tabeli pokrycia: ${error.message}`);
}
