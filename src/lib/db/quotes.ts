import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database, Json } from "@/lib/supabase/database.types";
import { addDays, todayInWarsaw } from "@/lib/domain/dates";
import {
  computeCustomItemTotalGr,
  computeModuleCost,
  computeOpeningSlidingRailCost,
  PricingError,
  type ModuleCostLine,
} from "@/lib/domain/quote-pricing";
import { computeQuoteTotals } from "@/lib/domain/quote-totals";
import { generateQuoteNumber, getQuoteCompanySettings, loadPriceCatalog } from "./quote-catalog";
import { getCustomer } from "./customers";
import { getSite } from "./sites";
import {
  addCustomItemSchema,
  addModuleSchema,
  addOpeningSchema,
  createQuoteSchema,
  deleteLineSchema,
  updateCustomItemSchema,
  updateLineQuantitySchema,
  updateModuleDisplayDimensionsSchema,
  updateQuoteHeaderSchema,
  updateQuoteStatusSchema,
} from "@/lib/validation/quote";

export type Quote = Database["public"]["Tables"]["quote"]["Row"];
export type QuoteOpening = Database["public"]["Tables"]["quote_opening"]["Row"];
export type QuoteModule = Database["public"]["Tables"]["quote_module"]["Row"];
export type QuoteCustomItem = Database["public"]["Tables"]["quote_custom_item"]["Row"];

export type QuoteOpeningWithModules = QuoteOpening & { modules: QuoteModule[] };
export type QuoteWithDetails = Quote & {
  openings: QuoteOpeningWithModules[];
  customItems: QuoteCustomItem[];
};

function moduleLines(row: { cost_breakdown_json: unknown }): ModuleCostLine[] {
  return (row.cost_breakdown_json as ModuleCostLine[] | null) ?? [];
}

function railLines(row: { rail_breakdown_json: unknown }): ModuleCostLine[] {
  return (row.rail_breakdown_json as ModuleCostLine[] | null) ?? [];
}

// ---------------------------------------------------------------------------
// quote — lista / szczegóły / nagłówek
// ---------------------------------------------------------------------------

export async function listQuotes(status?: string): Promise<Quote[]> {
  const supabase = await createClient();
  let query = supabase
    .from("quote")
    .select("*")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) throw new Error(`Nie udało się pobrać wycen: ${error.message}`);
  return data ?? [];
}

export async function getQuote(id: string): Promise<QuoteWithDetails | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quote")
    .select("*, openings:quote_opening(*, modules:quote_module(*)), customItems:quote_custom_item(*)")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw new Error(`Nie udało się pobrać wyceny: ${error.message}`);
  if (!data) return null;

  const openings = (data.openings as QuoteOpeningWithModules[]).map((o) => ({
    ...o,
    modules: [...o.modules].sort((a, b) => a.position - b.position),
  }));
  openings.sort((a, b) => a.position - b.position);

  return {
    ...data,
    openings,
    customItems: [...(data.customItems as QuoteCustomItem[])].sort((a, b) => a.position - b.position),
  };
}

/** Nowa wycena — numer wygenerowany automatycznie (wspólna seria dla obu
 * rodzajów, CLAUDE.md §3), narzut/ważność z ustawień firmy. Dla `kind:
 * "serwis"` można opcjonalnie podać `customerId`/`siteId` z bazy klientów
 * serwisu — dane klienta trafiają wtedy do płaskich pól `client_*` (tak jak
 * przy ręcznym wpisaniu); bez klienta pola zostają puste do wypełnienia później. */
export async function createQuote(input: unknown = {}): Promise<Quote> {
  const v = createQuoteSchema.parse(input);
  const supabase = await createClient();
  const [number, settings] = await Promise.all([generateQuoteNumber(), getQuoteCompanySettings()]);

  const validUntil = addDays(todayInWarsaw(), settings?.quote_validity_days ?? 14);

  let clientName: string | null = null;
  let clientPhone: string | null = null;
  let clientEmail: string | null = null;
  let clientAddress: string | null = null;

  if (v.kind === "serwis" && v.customerId) {
    const customer = await getCustomer(v.customerId);
    if (customer) {
      clientName = customer.name;
      clientPhone = customer.phone;
      clientEmail = customer.email;
    }
    if (v.siteId) {
      const site = await getSite(v.siteId);
      if (site) {
        clientAddress =
          [site.label, site.address, [site.postal_code, site.city].filter(Boolean).join(" ")]
            .filter(Boolean)
            .join(", ") || null;
      }
    }
  }

  const { data, error } = await supabase
    .from("quote")
    .insert({
      number,
      kind: v.kind,
      customer_id: v.kind === "serwis" ? v.customerId ?? null : null,
      site_id: v.kind === "serwis" ? v.siteId ?? null : null,
      client_name: clientName,
      client_phone: clientPhone,
      client_email: clientEmail,
      client_address: clientAddress,
      valid_until: validUntil,
      markup_percent: settings?.default_markup_percent ?? 0,
      installation_gr: settings?.default_installation_gr ?? 0,
    })
    .select("*")
    .single();
  if (error) throw new Error(`Nie udało się utworzyć wyceny: ${error.message}`);
  return data;
}

/** Duplikat wyceny — kopiuje nagłówek, otwory i moduły (bez przeliczania od
 * nowa — moduły mają już policzony koszt, przelicza się tylko szyna i sumy). */
export async function duplicateQuote(sourceId: string): Promise<Quote> {
  const source = await getQuote(sourceId);
  if (!source) throw new Error("Nie znaleziono wyceny do skopiowania.");

  const supabase = await createClient();
  const [number, settings] = await Promise.all([generateQuoteNumber(), getQuoteCompanySettings()]);
  const validUntil = addDays(todayInWarsaw(), settings?.quote_validity_days ?? 14);

  const { data: newQuote, error } = await supabase
    .from("quote")
    .insert({
      number,
      kind: source.kind,
      customer_id: source.customer_id,
      site_id: source.site_id,
      valid_until: validUntil,
      client_name: source.client_name,
      client_nip: source.client_nip,
      client_address: source.client_address,
      client_email: source.client_email,
      client_phone: source.client_phone,
      markup_percent: source.markup_percent,
      discount_percent: source.discount_percent,
      installation_gr: source.installation_gr,
      notes: source.notes,
    })
    .select("*")
    .single();
  if (error) throw new Error(`Nie udało się skopiować wyceny: ${error.message}`);

  for (const opening of source.openings) {
    const { data: newOpening, error: openingError } = await supabase
      .from("quote_opening")
      .insert({
        quote_id: newQuote.id,
        label: opening.label,
        width_cm: opening.width_cm,
        height_cm: opening.height_cm,
        position: opening.position,
      })
      .select("*")
      .single();
    if (openingError) throw new Error(`Nie udało się skopiować otworu: ${openingError.message}`);

    for (const m of opening.modules) {
      const { error: moduleError } = await supabase.from("quote_module").insert({
        opening_id: newOpening.id,
        position: m.position,
        type: m.type,
        width_cm: m.width_cm,
        height_cm: m.height_cm,
        actual_width_cm: m.actual_width_cm,
        actual_height_cm: m.actual_height_cm,
        display_width_cm: m.display_width_cm,
        display_height_cm: m.display_height_cm,
        orientation: m.orientation,
        finish: m.finish,
        ral_color: m.ral_color,
        okucie_material: m.okucie_material,
        lamel_count: m.lamel_count,
        lamel_length_cm: m.lamel_length_cm,
        uchwyt_sets: m.uchwyt_sets,
        frame_width_profile_length_cm: m.frame_width_profile_length_cm,
        frame_height_profile_length_cm: m.frame_height_profile_length_cm,
        cost_breakdown_json: m.cost_breakdown_json,
        cost_net_gr: m.cost_net_gr,
      });
      if (moduleError) throw new Error(`Nie udało się skopiować modułu: ${moduleError.message}`);
    }

    await recalculateOpeningRail(newOpening.id);
  }

  for (const item of source.customItems) {
    const { error: itemError } = await supabase.from("quote_custom_item").insert({
      quote_id: newQuote.id,
      position: item.position,
      label: item.label,
      unit: item.unit,
      width_cm: item.width_cm,
      height_cm: item.height_cm,
      quantity: item.quantity,
      unit_price_gr: item.unit_price_gr,
      total_gr: item.total_gr,
    });
    if (itemError) throw new Error(`Nie udało się skopiować pozycji własnej: ${itemError.message}`);
  }

  await recalculateQuoteTotals(newQuote.id);
  return newQuote;
}

export async function updateQuoteHeader(input: unknown): Promise<Quote> {
  const v = updateQuoteHeaderSchema.parse(input);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quote")
    .update({
      client_name: v.clientName,
      client_nip: v.clientNip,
      client_address: v.clientAddress,
      client_email: v.clientEmail,
      client_phone: v.clientPhone,
      valid_until: v.validUntil,
      markup_percent: v.markupPercent,
      discount_percent: v.discountPercent,
      installation_gr: v.installationGr,
      notes: v.notes,
    })
    .eq("id", v.id)
    .is("deleted_at", null)
    .select("*")
    .single();
  if (error) throw new Error(`Nie udało się zapisać wyceny: ${error.message}`);

  await recalculateQuoteTotals(v.id);
  return data;
}

export async function updateQuoteStatus(input: unknown): Promise<Quote> {
  const v = updateQuoteStatusSchema.parse(input);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quote")
    .update({ status: v.status })
    .eq("id", v.id)
    .is("deleted_at", null)
    .select("*")
    .single();
  if (error) throw new Error(`Nie udało się zmienić statusu wyceny: ${error.message}`);
  return data;
}

export async function softDeleteQuote(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("quote")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .is("deleted_at", null);
  if (error) throw new Error(`Nie udało się usunąć wyceny: ${error.message}`);
}

// ---------------------------------------------------------------------------
// quote_opening
// ---------------------------------------------------------------------------

export async function addOpening(input: unknown): Promise<QuoteOpening> {
  const v = addOpeningSchema.parse(input);
  const supabase = await createClient();

  const { count, error: countError } = await supabase
    .from("quote_opening")
    .select("id", { count: "exact", head: true })
    .eq("quote_id", v.quoteId);
  if (countError) throw new Error(`Nie udało się dodać otworu: ${countError.message}`);

  const { data, error } = await supabase
    .from("quote_opening")
    .insert({
      quote_id: v.quoteId,
      label: v.label ?? "Otwór",
      width_cm: v.widthCm,
      height_cm: v.heightCm,
      position: count ?? 0,
    })
    .select("*")
    .single();
  if (error) throw new Error(`Nie udało się dodać otworu: ${error.message}`);
  return data;
}

/** Usuwa otwór (kasuje też jego moduły, `on delete cascade`) i przelicza sumy. */
export async function deleteOpening(id: string): Promise<void> {
  const supabase = await createClient();
  const { data: opening, error: fetchError } = await supabase
    .from("quote_opening")
    .select("quote_id")
    .eq("id", id)
    .single();
  if (fetchError) throw new Error(`Nie udało się pobrać otworu: ${fetchError.message}`);

  const { error } = await supabase.from("quote_opening").delete().eq("id", id);
  if (error) throw new Error(`Nie udało się usunąć otworu: ${error.message}`);

  await recalculateQuoteTotals(opening.quote_id);
}

/** Ręczna korekta ilości odcinka we wspólnej szynie/prowadnicy otworu. */
export async function updateOpeningRailLineQuantity(input: unknown): Promise<void> {
  const v = updateLineQuantitySchema.parse(input);
  const supabase = await createClient();
  const { data: opening, error: fetchError } = await supabase
    .from("quote_opening")
    .select("quote_id, rail_breakdown_json")
    .eq("id", v.id)
    .single();
  if (fetchError) throw new Error(`Nie udało się pobrać otworu: ${fetchError.message}`);

  const lines = railLines(opening);
  const line = lines[v.lineIndex];
  if (!line) return;

  line.quantity = v.quantity;
  line.totalGr = computeCustomItemTotalGr(v.quantity, line.unitPriceGr);
  const slidingRailCostGr = lines.reduce((sum, l) => sum + l.totalGr, 0);

  const { error } = await supabase
    .from("quote_opening")
    .update({ rail_breakdown_json: lines as unknown as Json, sliding_rail_cost_gr: slidingRailCostGr })
    .eq("id", v.id);
  if (error) throw new Error(`Nie udało się zapisać korekty szyny: ${error.message}`);

  await recalculateQuoteTotals(opening.quote_id);
}

export async function deleteOpeningRailLine(input: unknown): Promise<void> {
  const v = deleteLineSchema.parse(input);
  const supabase = await createClient();
  const { data: opening, error: fetchError } = await supabase
    .from("quote_opening")
    .select("quote_id, rail_breakdown_json")
    .eq("id", v.id)
    .single();
  if (fetchError) throw new Error(`Nie udało się pobrać otworu: ${fetchError.message}`);

  const lines = railLines(opening).filter((_, i) => i !== v.lineIndex);
  const slidingRailCostGr = lines.reduce((sum, l) => sum + l.totalGr, 0);

  const { error } = await supabase
    .from("quote_opening")
    .update({ rail_breakdown_json: lines as unknown as Json, sliding_rail_cost_gr: slidingRailCostGr })
    .eq("id", v.id);
  if (error) throw new Error(`Nie udało się usunąć pozycji szyny: ${error.message}`);

  await recalculateQuoteTotals(opening.quote_id);
}

/** Przelicza szynę górną/dolną otworu (jeśli zawiera moduł jezdny) i sumy
 * wyceny. Jeśli szyna już istnieje (np. po ręcznej korekcie ilości), NIE
 * liczy jej od nowa przy każdym dodaniu/usunięciu modułu — szyna zależy
 * tylko od szerokości otworu, przeliczenie nadpisałoby ręczną korektę bez potrzeby. */
export async function recalculateOpeningRail(openingId: string): Promise<void> {
  const supabase = await createClient();
  const { data: opening, error } = await supabase
    .from("quote_opening")
    .select("*, modules:quote_module(type)")
    .eq("id", openingId)
    .single();
  if (error) throw new Error(`Nie udało się pobrać otworu: ${error.message}`);

  const hasSliding = opening.modules.some((m: { type: string }) => m.type === "jezdny");
  const hasExistingRail = opening.rail_breakdown_json !== null;

  if (!hasSliding) {
    const { error: updateError } = await supabase
      .from("quote_opening")
      .update({
        sliding_top_profile_length_cm: null,
        sliding_bottom_profile_length_cm: null,
        sliding_rail_cost_gr: 0,
        rail_breakdown_json: null,
      })
      .eq("id", openingId);
    if (updateError) throw new Error(`Nie udało się zaktualizować szyny otworu: ${updateError.message}`);
  } else if (!hasExistingRail) {
    const catalog = await loadPriceCatalog();
    const rail = computeOpeningSlidingRailCost(opening.width_cm, catalog);
    const { error: updateError } = await supabase
      .from("quote_opening")
      .update({
        sliding_top_profile_length_cm: rail.topProfileLengthCm,
        sliding_bottom_profile_length_cm: rail.bottomProfileLengthCm,
        sliding_rail_cost_gr: rail.costNetGr,
        rail_breakdown_json: rail.lines as unknown as Json,
      })
      .eq("id", openingId);
    if (updateError) throw new Error(`Nie udało się zapisać szyny otworu: ${updateError.message}`);
  }

  await recalculateQuoteTotals(opening.quote_id);
}

// ---------------------------------------------------------------------------
// quote_module
// ---------------------------------------------------------------------------

/** Dolicza moduł do otworu — liczy koszt silnikiem cenowym (domain) i zapisuje
 * rozpiskę. Rzuca `PricingError` (z komunikatem do pokazania użytkownikowi),
 * jeśli wymiar się nie zmieści w cenniku. */
export async function addModule(input: unknown): Promise<QuoteModule> {
  const v = addModuleSchema.parse(input);
  const supabase = await createClient();
  const catalog = await loadPriceCatalog();

  const result = computeModuleCost(
    { type: v.type, widthCm: v.widthCm, heightCm: v.heightCm, orientation: v.orientation, finish: v.finish, okucieMaterial: v.okucieMaterial },
    catalog,
  );

  if (v.type === "jezdny") {
    const { data: opening, error: openingError } = await supabase
      .from("quote_opening")
      .select("width_cm")
      .eq("id", v.openingId)
      .single();
    if (openingError) throw new Error(`Nie udało się pobrać otworu: ${openingError.message}`);
    // Sprawdzamy z wyprzedzeniem, czy szyna/prowadnica dla całego otworu w
    // ogóle mieści się w cenniku — unika zapisania modułu bez możliwości
    // policzenia szyny (PricingError tutaj przerywa przed jakimkolwiek zapisem).
    computeOpeningSlidingRailCost(opening.width_cm, catalog);
  }

  const { count, error: countError } = await supabase
    .from("quote_module")
    .select("id", { count: "exact", head: true })
    .eq("opening_id", v.openingId);
  if (countError) throw new Error(`Nie udało się dodać modułu: ${countError.message}`);

  const { data, error } = await supabase
    .from("quote_module")
    .insert({
      opening_id: v.openingId,
      position: count ?? 0,
      type: v.type,
      width_cm: v.widthCm,
      height_cm: v.heightCm,
      actual_width_cm: result.actualWidthCm,
      actual_height_cm: result.actualHeightCm,
      orientation: v.orientation,
      finish: v.finish,
      ral_color: v.ralColor,
      okucie_material: v.okucieMaterial,
      lamel_count: result.lamelCount,
      lamel_length_cm: result.lamelLengthCm,
      uchwyt_sets: result.uchwytSets,
      frame_width_profile_length_cm: result.frameWidthProfileLengthCm,
      frame_height_profile_length_cm: result.frameHeightProfileLengthCm,
      cost_breakdown_json: result.lines as unknown as NonNullable<Json>,
      cost_net_gr: result.costNetGr,
    })
    .select("*")
    .single();
  if (error) throw new Error(`Nie udało się dodać modułu: ${error.message}`);

  await recalculateOpeningRail(v.openingId);
  return data;
}

/** Usuwa moduł i przelicza szynę otworu (np. jeśli to był ostatni moduł jezdny). */
export async function deleteModule(id: string): Promise<void> {
  const supabase = await createClient();
  const { data: module_, error: fetchError } = await supabase
    .from("quote_module")
    .select("opening_id")
    .eq("id", id)
    .single();
  if (fetchError) throw new Error(`Nie udało się pobrać modułu: ${fetchError.message}`);

  const { error } = await supabase.from("quote_module").delete().eq("id", id);
  if (error) throw new Error(`Nie udało się usunąć modułu: ${error.message}`);

  await recalculateOpeningRail(module_.opening_id);
}

/** Czysto wizualne nadpisanie wymiarów w podglądzie/PDF — nie przelicza
 * ceny ani rzeczywistego (actual) wymiaru budowy. */
export async function updateModuleDisplayDimensions(input: unknown): Promise<void> {
  const v = updateModuleDisplayDimensionsSchema.parse(input);
  const supabase = await createClient();
  const { error } = await supabase
    .from("quote_module")
    .update({ display_width_cm: v.displayWidthCm, display_height_cm: v.displayHeightCm })
    .eq("id", v.moduleId);
  if (error) throw new Error(`Nie udało się zapisać wymiarów wyświetlanych: ${error.message}`);
}

/** Ręczna korekta ilości jednej pozycji w rozpisce kosztu modułu (np.
 * rzeczywiście zużyta ilość lameli różni się od wyliczonej formułą) —
 * zmienia tylko tę jedną wycenę, nie cennik ani silnik liczący. */
export async function updateModuleLineQuantity(input: unknown): Promise<void> {
  const v = updateLineQuantitySchema.parse(input);
  const supabase = await createClient();
  const { data: module_, error: fetchError } = await supabase
    .from("quote_module")
    .select("cost_breakdown_json, opening_id, opening:quote_opening(quote_id)")
    .eq("id", v.id)
    .single();
  if (fetchError) throw new Error(`Nie udało się pobrać modułu: ${fetchError.message}`);

  const lines = moduleLines(module_);
  const line = lines[v.lineIndex];
  if (!line) return;

  line.quantity = v.quantity;
  line.totalGr = computeCustomItemTotalGr(v.quantity, line.unitPriceGr);
  const costNetGr = lines.reduce((sum, l) => sum + l.totalGr, 0);

  const { error } = await supabase
    .from("quote_module")
    .update({ cost_breakdown_json: lines as unknown as NonNullable<Json>, cost_net_gr: costNetGr })
    .eq("id", v.id);
  if (error) throw new Error(`Nie udało się zapisać korekty kosztu: ${error.message}`);

  await recalculateQuoteTotals((module_.opening as unknown as { quote_id: string }).quote_id);
}

export async function deleteModuleLine(input: unknown): Promise<void> {
  const v = deleteLineSchema.parse(input);
  const supabase = await createClient();
  const { data: module_, error: fetchError } = await supabase
    .from("quote_module")
    .select("cost_breakdown_json, opening:quote_opening(quote_id)")
    .eq("id", v.id)
    .single();
  if (fetchError) throw new Error(`Nie udało się pobrać modułu: ${fetchError.message}`);

  const lines = moduleLines(module_).filter((_, i) => i !== v.lineIndex);
  const costNetGr = lines.reduce((sum, l) => sum + l.totalGr, 0);

  const { error } = await supabase
    .from("quote_module")
    .update({ cost_breakdown_json: lines as unknown as NonNullable<Json>, cost_net_gr: costNetGr })
    .eq("id", v.id);
  if (error) throw new Error(`Nie udało się usunąć pozycji kosztu: ${error.message}`);

  await recalculateQuoteTotals((module_.opening as unknown as { quote_id: string }).quote_id);
}

// ---------------------------------------------------------------------------
// quote_custom_item — pozycja własna (poza silnikiem lameli)
// ---------------------------------------------------------------------------

export async function addCustomItem(input: unknown): Promise<QuoteCustomItem> {
  const v = addCustomItemSchema.parse(input);
  const supabase = await createClient();

  const { count, error: countError } = await supabase
    .from("quote_custom_item")
    .select("id", { count: "exact", head: true })
    .eq("quote_id", v.quoteId);
  if (countError) throw new Error(`Nie udało się dodać pozycji: ${countError.message}`);

  const { data, error } = await supabase
    .from("quote_custom_item")
    .insert({
      quote_id: v.quoteId,
      position: count ?? 0,
      label: v.label,
      unit: v.unit,
      width_cm: v.widthCm,
      height_cm: v.heightCm,
      quantity: v.quantity,
      unit_price_gr: v.unitPriceGr,
      total_gr: computeCustomItemTotalGr(v.quantity, v.unitPriceGr),
    })
    .select("*")
    .single();
  if (error) throw new Error(`Nie udało się dodać pozycji: ${error.message}`);

  await recalculateQuoteTotals(v.quoteId);
  return data;
}

export async function updateCustomItem(input: unknown): Promise<QuoteCustomItem> {
  const v = updateCustomItemSchema.parse(input);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quote_custom_item")
    .update({
      label: v.label,
      unit: v.unit,
      width_cm: v.widthCm,
      height_cm: v.heightCm,
      quantity: v.quantity,
      unit_price_gr: v.unitPriceGr,
      total_gr: computeCustomItemTotalGr(v.quantity, v.unitPriceGr),
    })
    .eq("id", v.id)
    .select("*")
    .single();
  if (error) throw new Error(`Nie udało się zapisać pozycji: ${error.message}`);

  await recalculateQuoteTotals(data.quote_id);
  return data;
}

export async function deleteCustomItem(id: string): Promise<void> {
  const supabase = await createClient();
  const { data: item, error: fetchError } = await supabase
    .from("quote_custom_item")
    .select("quote_id")
    .eq("id", id)
    .single();
  if (fetchError) throw new Error(`Nie udało się pobrać pozycji: ${fetchError.message}`);

  const { error } = await supabase.from("quote_custom_item").delete().eq("id", id);
  if (error) throw new Error(`Nie udało się usunąć pozycji: ${error.message}`);

  await recalculateQuoteTotals(item.quote_id);
}

// ---------------------------------------------------------------------------
// sumy wyceny
// ---------------------------------------------------------------------------

/** Przelicza i zapisuje `total_cost_gr`/`total_price_gr` wyceny (domain: quote-totals.ts). */
export async function recalculateQuoteTotals(quoteId: string): Promise<void> {
  const supabase = await createClient();
  const { data: quote, error } = await supabase
    .from("quote")
    .select("markup_percent, discount_percent, installation_gr, openings:quote_opening(sliding_rail_cost_gr, modules:quote_module(cost_net_gr)), customItems:quote_custom_item(total_gr)")
    .eq("id", quoteId)
    .single();
  if (error) throw new Error(`Nie udało się pobrać wyceny do przeliczenia sum: ${error.message}`);

  const openings = quote.openings as { sliding_rail_cost_gr: number; modules: { cost_net_gr: number }[] }[];
  const customItems = quote.customItems as { total_gr: number }[];

  const totals = computeQuoteTotals({
    modulesCostNetGr: openings.flatMap((o) => o.modules.map((m) => m.cost_net_gr)),
    railsCostNetGr: openings.map((o) => o.sliding_rail_cost_gr),
    customItemsTotalGr: customItems.reduce((sum, i) => sum + i.total_gr, 0),
    installationGr: quote.installation_gr,
    markupPercent: quote.markup_percent,
    discountPercent: quote.discount_percent,
  });

  const { error: updateError } = await supabase
    .from("quote")
    .update({ total_cost_gr: totals.totalCostGr, total_price_gr: totals.totalPriceGr })
    .eq("id", quoteId);
  if (updateError) throw new Error(`Nie udało się zapisać sum wyceny: ${updateError.message}`);
}

export { PricingError };
