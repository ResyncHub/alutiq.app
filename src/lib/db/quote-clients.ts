import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import { createQuoteClientSchema, updateQuoteClientSchema } from "@/lib/validation/quote";

/** Katalog klientów dla Wycen — osobny od `customer` (serwis to serwis, lamele to lamele, §3). */
export type QuoteClient = Database["public"]["Tables"]["quote_client"]["Row"];

function sanitizeSearch(term: string): string {
  return term.trim().replace(/[,()*]/g, " ").trim();
}

export async function listQuoteClients(search?: string): Promise<QuoteClient[]> {
  const supabase = await createClient();
  let query = supabase
    .from("quote_client")
    .select("*")
    .is("deleted_at", null)
    .order("name", { ascending: true });

  const term = search ? sanitizeSearch(search) : "";
  if (term) {
    const like = `%${term}%`;
    query = query.or(`name.ilike.${like},phone.ilike.${like},email.ilike.${like}`);
  }

  const { data, error } = await query;
  if (error) throw new Error(`Nie udało się pobrać klientów: ${error.message}`);
  return data ?? [];
}

export async function getQuoteClient(id: string): Promise<QuoteClient | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quote_client")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw new Error(`Nie udało się pobrać klienta: ${error.message}`);
  return data;
}

export async function createQuoteClient(input: unknown): Promise<QuoteClient> {
  const v = createQuoteClientSchema.parse(input);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quote_client")
    .insert({
      name: v.name,
      is_company: v.isCompany,
      nip: v.nip,
      address: v.address,
      email: v.email,
      phone: v.phone,
      notes: v.notes,
    })
    .select("*")
    .single();
  if (error) throw new Error(`Nie udało się dodać klienta: ${error.message}`);
  return data;
}

export async function updateQuoteClient(input: unknown): Promise<QuoteClient> {
  const v = updateQuoteClientSchema.parse(input);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quote_client")
    .update({
      name: v.name,
      is_company: v.isCompany,
      nip: v.nip,
      address: v.address,
      email: v.email,
      phone: v.phone,
      notes: v.notes,
    })
    .eq("id", v.id)
    .is("deleted_at", null)
    .select("*")
    .single();
  if (error) throw new Error(`Nie udało się zapisać klienta: ${error.message}`);
  return data;
}

export async function softDeleteQuoteClient(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("quote_client")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .is("deleted_at", null);
  if (error) throw new Error(`Nie udało się usunąć klienta: ${error.message}`);
}
