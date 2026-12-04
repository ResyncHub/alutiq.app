-- Migracja: Etap A scalenia modułu Wycen (lamele aluminiowe) z appką serwisową.
--
-- Kontekst: druga appka (Next.js + Prisma + Neon, osobny login) zostaje
-- scalona w tej appce jako zakładka „Wyceny", z jednym logowaniem (Supabase
-- Auth) i jedną bazą. Historia starych wycen (38 rekordów w Neonie) NIE jest
-- migrowana — decyzja użytkownika. Realny cennik producenta ORAZ ustawienia
-- firmy ZOSTAŁY odczytane z produkcyjnej bazy Neon i są zasiane niżej.
--
-- Zasady:
-- * §3/żądanie użytkownika „serwis to serwis, lamele to lamele" — żadna z tabel
--   wycen nie odwołuje się do customer/site. Katalog klientów do wycen to
--   osobna tabela `quote_client` (w starej appce istniał, ale żadna wycena go
--   nie używała — klient wpisywany wprost na wycenie; ta migracja zachowuje
--   ten sam układ, bez FK z quote do quote_client).
-- * §4 — każda tabela: id/user_id/created_at/updated_at, RLS + polityki w tym
--   pliku, bez typów enum (Prisma miała enumy — tu text + CHECK).
-- * §6 — kwoty wyłącznie jako integer grosze (`*_gr`); narzut/rabat jako
--   integer procent (w realnych 38 wycenach nigdy nie użyto wartości
--   ułamkowej — sprawdzone przed migracją).
-- * Wymiary fizyczne (cm) jako `numeric` — to nie są pieniądze, §6 ich nie
--   dotyczy.
-- * Tabele cennika i ustawień firmy (`lamela_price_tier`, `profile_price_tier`,
--   `okucie_set_price`, `fixed_price_part`, `coverage_lookup_row`,
--   `quote_company_settings`) są edytowalną konfiguracją, nie historią —
--   bez `deleted_at`. `quote` dotyka pieniędzy i historii → miękkie kasowanie.
--   Pozycje wyceny (`quote_opening`/`quote_module`/`quote_custom_item`) są
--   przeliczane i zapisywane na nowo przy każdej edycji wyceny, więc kasowane
--   są twardo wraz z wyceną (`on delete cascade`), jak w oryginalnym modelu.

-- ===========================================================================
-- quote_client — katalog klientów dla wycen (osobny od customer)
-- ===========================================================================
create table public.quote_client (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id),
  name        text not null,
  is_company  boolean not null default false,
  nip         text,
  address     text,
  email       text,
  phone       text,
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);

comment on table public.quote_client is 'Katalog klientów dla modułu Wycen — osobny od customer (serwis to serwis, lamele to lamele).';

create index quote_client_user_idx on public.quote_client (user_id) where deleted_at is null;
create index quote_client_user_name_idx on public.quote_client (user_id, name) where deleted_at is null;

create trigger quote_client_set_updated_at
  before update on public.quote_client
  for each row execute function public.set_updated_at();

alter table public.quote_client enable row level security;

create policy quote_client_select on public.quote_client
  for select using (auth.uid() = user_id);
create policy quote_client_insert on public.quote_client
  for insert with check (auth.uid() = user_id);
create policy quote_client_update on public.quote_client
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy quote_client_delete on public.quote_client
  for delete using (auth.uid() = user_id);

-- ===========================================================================
-- lamela_price_tier — cena lameli wg wykończenia i długości cięcia (cm)
-- ===========================================================================
create table public.lamela_price_tier (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id),
  finish        text not null check (finish in ('malowana_ral', 'drewnopodobna')),
  length_cm     integer not null check (length_cm > 0),
  price_net_gr  integer not null check (price_net_gr >= 0),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, finish, length_cm)
);

comment on table public.lamela_price_tier is 'Cennik lameli wg wykończenia i długości cięcia (cm). Cena netto od dostawcy w groszach.';

create trigger lamela_price_tier_set_updated_at
  before update on public.lamela_price_tier
  for each row execute function public.set_updated_at();

alter table public.lamela_price_tier enable row level security;

create policy lamela_price_tier_select on public.lamela_price_tier
  for select using (auth.uid() = user_id);
create policy lamela_price_tier_insert on public.lamela_price_tier
  for insert with check (auth.uid() = user_id);
create policy lamela_price_tier_update on public.lamela_price_tier
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy lamela_price_tier_delete on public.lamela_price_tier
  for delete using (auth.uid() = user_id);

-- ===========================================================================
-- profile_price_tier — cena odcinka profilu (rama / szyny drzwi przesuwnych)
-- ===========================================================================
create table public.profile_price_tier (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id),
  profile_type  text not null check (profile_type in (
                  'rama', 'drzwi_przesuwne_gorny', 'drzwi_przesuwne_dolny'
                )),
  length_cm     integer not null check (length_cm > 0),
  price_net_gr  integer not null check (price_net_gr >= 0),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, profile_type, length_cm)
);

comment on table public.profile_price_tier is 'Cennik odcinka profilu aluminiowego wg typu i długości (cm).';

create trigger profile_price_tier_set_updated_at
  before update on public.profile_price_tier
  for each row execute function public.set_updated_at();

alter table public.profile_price_tier enable row level security;

create policy profile_price_tier_select on public.profile_price_tier
  for select using (auth.uid() = user_id);
create policy profile_price_tier_insert on public.profile_price_tier
  for insert with check (auth.uid() = user_id);
create policy profile_price_tier_update on public.profile_price_tier
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy profile_price_tier_delete on public.profile_price_tier
  for delete using (auth.uid() = user_id);

-- ===========================================================================
-- okucie_set_price — zestaw okucia (L+P), do 6 lameli/deszczułek w module
-- ===========================================================================
create table public.okucie_set_price (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id),
  material      text not null check (material in ('aluminiowe', 'plastikowe')),
  price_net_gr  integer not null check (price_net_gr >= 0),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, material)
);

comment on table public.okucie_set_price is 'Cena zestawu okucia (L+P) wg materiału.';

create trigger okucie_set_price_set_updated_at
  before update on public.okucie_set_price
  for each row execute function public.set_updated_at();

alter table public.okucie_set_price enable row level security;

create policy okucie_set_price_select on public.okucie_set_price
  for select using (auth.uid() = user_id);
create policy okucie_set_price_insert on public.okucie_set_price
  for insert with check (auth.uid() = user_id);
create policy okucie_set_price_update on public.okucie_set_price
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy okucie_set_price_delete on public.okucie_set_price
  for delete using (auth.uid() = user_id);

-- ===========================================================================
-- fixed_price_part — pozycje o stałej cenie (dodatki do modułu jezdnego)
-- ===========================================================================
create table public.fixed_price_part (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id),
  code          text not null check (code in ('sliding_carriage_set', 'sliding_guide_roller')),
  label         text not null,
  price_net_gr  integer not null check (price_net_gr >= 0),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, code)
);

comment on table public.fixed_price_part is 'Pozycje o stałej cenie, niezależnej od wymiaru (okucia modułu jezdnego).';

create trigger fixed_price_part_set_updated_at
  before update on public.fixed_price_part
  for each row execute function public.set_updated_at();

alter table public.fixed_price_part enable row level security;

create policy fixed_price_part_select on public.fixed_price_part
  for select using (auth.uid() = user_id);
create policy fixed_price_part_insert on public.fixed_price_part
  for insert with check (auth.uid() = user_id);
create policy fixed_price_part_update on public.fixed_price_part
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy fixed_price_part_delete on public.fixed_price_part
  for delete using (auth.uid() = user_id);

-- ===========================================================================
-- coverage_lookup_row — tabela producenta: pokrycie (cm) -> lamele/uchwyty
-- ===========================================================================
create table public.coverage_lookup_row (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id),
  orientation   text not null check (orientation in ('poziomo', 'pionowo')),
  coverage_cm   numeric(6, 1) not null check (coverage_cm > 0),
  lamel_count   integer not null check (lamel_count > 0),
  uchwyt_sets   integer not null check (uchwyt_sets > 0),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, orientation, coverage_cm)
);

comment on table public.coverage_lookup_row is 'Tabela producenta: dla orientacji i potrzebnego pokrycia (cm) — liczba lameli i zestawów uchwytów. Odczyt: najmniejszy wiersz z coverage_cm >= potrzebne pokrycie.';

create trigger coverage_lookup_row_set_updated_at
  before update on public.coverage_lookup_row
  for each row execute function public.set_updated_at();

alter table public.coverage_lookup_row enable row level security;

create policy coverage_lookup_row_select on public.coverage_lookup_row
  for select using (auth.uid() = user_id);
create policy coverage_lookup_row_insert on public.coverage_lookup_row
  for insert with check (auth.uid() = user_id);
create policy coverage_lookup_row_update on public.coverage_lookup_row
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy coverage_lookup_row_delete on public.coverage_lookup_row
  for delete using (auth.uid() = user_id);

-- ===========================================================================
-- quote_company_settings — ustawienia firmy do wycen/PDF (jeden wiersz na usera)
-- ===========================================================================
create table public.quote_company_settings (
  id                        uuid primary key default gen_random_uuid(),
  user_id                   uuid not null unique default auth.uid() references auth.users(id),
  name                      text not null,
  address                   text,
  nip                       text,
  phone                     text,
  email                     text,
  bank_account              text,
  logo_url                  text,
  footer_terms              text,
  quote_validity_days       integer not null default 14 check (quote_validity_days > 0),
  default_markup_percent    integer not null default 0 check (default_markup_percent >= 0),
  default_installation_gr   integer not null default 0 check (default_installation_gr >= 0),
  quote_number_prefix       text not null default 'WYC',
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);

comment on table public.quote_company_settings is 'Ustawienia firmy do wycen/PDF (branding, domyślny narzut, prefiks numeracji). Jeden wiersz na użytkownika.';

create trigger quote_company_settings_set_updated_at
  before update on public.quote_company_settings
  for each row execute function public.set_updated_at();

alter table public.quote_company_settings enable row level security;

create policy quote_company_settings_select on public.quote_company_settings
  for select using (auth.uid() = user_id);
create policy quote_company_settings_insert on public.quote_company_settings
  for insert with check (auth.uid() = user_id);
create policy quote_company_settings_update on public.quote_company_settings
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy quote_company_settings_delete on public.quote_company_settings
  for delete using (auth.uid() = user_id);

-- ===========================================================================
-- quote — wycena
-- ===========================================================================
create table public.quote (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid() references auth.users(id),
  number             text not null,
  status             text not null default 'draft' check (status in ('draft', 'sent', 'accepted', 'rejected')),
  -- Dane klienta wpisywane wprost na wycenie (bez wyboru z listy quote_client)
  -- — szybszy jednokrokowy przepływ, tak jak działało to w oryginalnej appce.
  client_name        text,
  client_nip         text,
  client_address     text,
  client_email       text,
  client_phone       text,
  valid_until        date,
  -- Narzut/rabat indywidualny dla tej wyceny (start od wartości domyślnej
  -- z quote_company_settings, edytowalny osobno). Zawsze integer — w 38
  -- realnych wycenach z Neona nigdy nie użyto wartości ułamkowej.
  markup_percent     integer not null default 0 check (markup_percent >= 0),
  discount_percent   integer not null default 0 check (discount_percent between 0 and 100),
  installation_gr    integer not null default 0 check (installation_gr >= 0),
  notes              text,
  total_cost_gr      integer not null default 0 check (total_cost_gr >= 0),
  total_price_gr     integer not null default 0 check (total_price_gr >= 0),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  deleted_at         timestamptz
);

comment on table public.quote is 'Wycena lameli aluminiowych. Kwoty w groszach; dane klienta wpisane wprost (bez FK do quote_client).';

create unique index quote_user_number_idx on public.quote (user_id, number) where deleted_at is null;
create index quote_user_status_idx on public.quote (user_id, status) where deleted_at is null;

create trigger quote_set_updated_at
  before update on public.quote
  for each row execute function public.set_updated_at();

alter table public.quote enable row level security;

create policy quote_select on public.quote
  for select using (auth.uid() = user_id);
create policy quote_insert on public.quote
  for insert with check (auth.uid() = user_id);
create policy quote_update on public.quote
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy quote_delete on public.quote
  for delete using (auth.uid() = user_id);

-- ===========================================================================
-- quote_opening — otwór do zabudowy (grupuje moduły)
-- ===========================================================================
create table public.quote_opening (
  id                              uuid primary key default gen_random_uuid(),
  user_id                         uuid not null default auth.uid() references auth.users(id),
  quote_id                        uuid not null references public.quote(id) on delete cascade,
  label                           text not null,
  width_cm                        numeric(6, 1) not null check (width_cm > 0),
  height_cm                       numeric(6, 1) not null check (height_cm > 0),
  position                        integer not null default 0,
  sliding_top_profile_length_cm   integer,
  sliding_bottom_profile_length_cm integer,
  sliding_rail_cost_gr            integer not null default 0 check (sliding_rail_cost_gr >= 0),
  rail_breakdown_json              jsonb,
  created_at                      timestamptz not null default now(),
  updated_at                      timestamptz not null default now()
);

comment on table public.quote_opening is 'Otwór do zabudowy w wycenie; jeśli zawiera moduł jezdny, dolicza się wspólna szyna górna i prowadnica dolna.';

create index quote_opening_user_quote_idx on public.quote_opening (user_id, quote_id);

create trigger quote_opening_set_updated_at
  before update on public.quote_opening
  for each row execute function public.set_updated_at();

alter table public.quote_opening enable row level security;

create policy quote_opening_select on public.quote_opening
  for select using (auth.uid() = user_id);
create policy quote_opening_insert on public.quote_opening
  for insert with check (auth.uid() = user_id);
create policy quote_opening_update on public.quote_opening
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy quote_opening_delete on public.quote_opening
  for delete using (auth.uid() = user_id);

-- ===========================================================================
-- quote_module — moduł (stały / jezdny) w ramach otworu
-- ===========================================================================
create table public.quote_module (
  id                            uuid primary key default gen_random_uuid(),
  user_id                       uuid not null default auth.uid() references auth.users(id),
  opening_id                    uuid not null references public.quote_opening(id) on delete cascade,
  position                      integer not null default 0,
  type                          text not null check (type in ('staly', 'jezdny')),
  width_cm                      numeric(6, 1) not null check (width_cm > 0),
  height_cm                     numeric(6, 1) not null check (height_cm > 0),
  -- Rzeczywisty, fizycznie budowany wymiar (<= width_cm/height_cm — lamela ma
  -- sztywną wysokość, więc moduł nie zawsze trafia dokładnie w żądany rozmiar).
  actual_width_cm               numeric(6, 1) not null check (actual_width_cm > 0),
  actual_height_cm              numeric(6, 1) not null check (actual_height_cm > 0),
  -- Czysto wizualne nadpisanie wymiarów w podglądzie/PDF — nie wpływa na
  -- kalkulację ceny ani rzeczywisty (actual) wymiar budowy.
  display_width_cm              numeric(6, 1),
  display_height_cm             numeric(6, 1),
  orientation                   text not null check (orientation in ('poziomo', 'pionowo')),
  finish                        text not null check (finish in ('malowana_ral', 'drewnopodobna')),
  ral_color                     text,
  okucie_material               text not null check (okucie_material in ('aluminiowe', 'plastikowe')),
  lamel_count                   integer not null check (lamel_count > 0),
  lamel_length_cm                integer not null check (lamel_length_cm > 0),
  uchwyt_sets                   integer not null check (uchwyt_sets > 0),
  frame_width_profile_length_cm  integer not null check (frame_width_profile_length_cm > 0),
  frame_height_profile_length_cm integer not null check (frame_height_profile_length_cm > 0),
  cost_breakdown_json           jsonb not null,
  cost_net_gr                   integer not null check (cost_net_gr >= 0),
  created_at                    timestamptz not null default now(),
  updated_at                    timestamptz not null default now()
);

comment on table public.quote_module is 'Moduł (stały/jezdny) w ramach otworu wyceny — wymiary, wykończenie, rozkład kosztu.';

create index quote_module_user_opening_idx on public.quote_module (user_id, opening_id);

create trigger quote_module_set_updated_at
  before update on public.quote_module
  for each row execute function public.set_updated_at();

alter table public.quote_module enable row level security;

create policy quote_module_select on public.quote_module
  for select using (auth.uid() = user_id);
create policy quote_module_insert on public.quote_module
  for insert with check (auth.uid() = user_id);
create policy quote_module_update on public.quote_module
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy quote_module_delete on public.quote_module
  for delete using (auth.uid() = user_id);

-- ===========================================================================
-- quote_custom_item — ręcznie wpisana pozycja na wycenie (spoza silnika lameli)
-- ===========================================================================
create table public.quote_custom_item (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users(id),
  quote_id        uuid not null references public.quote(id) on delete cascade,
  position        integer not null default 0,
  label           text not null,
  width_cm        numeric(6, 1),
  height_cm       numeric(6, 1),
  quantity        numeric(10, 2) not null default 1 check (quantity > 0),
  unit_price_gr   integer not null check (unit_price_gr >= 0),
  total_gr        integer not null check (total_gr >= 0),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

comment on table public.quote_custom_item is 'Dowolna, ręcznie wpisana pozycja na wycenie — cena wprost dla klienta, bez narzutu silnika; wymiary tylko opisowe.';

create index quote_custom_item_user_quote_idx on public.quote_custom_item (user_id, quote_id);

create trigger quote_custom_item_set_updated_at
  before update on public.quote_custom_item
  for each row execute function public.set_updated_at();

alter table public.quote_custom_item enable row level security;

create policy quote_custom_item_select on public.quote_custom_item
  for select using (auth.uid() = user_id);
create policy quote_custom_item_insert on public.quote_custom_item
  for insert with check (auth.uid() = user_id);
create policy quote_custom_item_update on public.quote_custom_item
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy quote_custom_item_delete on public.quote_custom_item
  for delete using (auth.uid() = user_id);

-- ===========================================================================
-- Seed: realny cennik i ustawienia firmy, odczytane z produkcyjnej bazy Neon
-- starej appki (jednoosobowa firma -> jeden użytkownik w auth.users).
-- ===========================================================================
do $$
declare
  v_user_id uuid;
begin
  select id into v_user_id from auth.users order by created_at asc limit 1;

  if v_user_id is null then
    raise notice 'Brak użytkownika w auth.users — pomijam seed cennika wycen.';
    return;
  end if;

  insert into public.lamela_price_tier (user_id, finish, length_cm, price_net_gr) values
    (v_user_id, 'malowana_ral', 50, 2342), (v_user_id, 'malowana_ral', 60, 2811),
    (v_user_id, 'malowana_ral', 70, 3280), (v_user_id, 'malowana_ral', 80, 3748),
    (v_user_id, 'malowana_ral', 90, 4216), (v_user_id, 'malowana_ral', 100, 4685),
    (v_user_id, 'malowana_ral', 110, 5154), (v_user_id, 'malowana_ral', 120, 5622),
    (v_user_id, 'malowana_ral', 130, 6090), (v_user_id, 'malowana_ral', 140, 6559),
    (v_user_id, 'malowana_ral', 150, 7028), (v_user_id, 'malowana_ral', 160, 7496),
    (v_user_id, 'malowana_ral', 170, 7964), (v_user_id, 'malowana_ral', 180, 8433),
    (v_user_id, 'malowana_ral', 190, 8902), (v_user_id, 'malowana_ral', 200, 9370),
    (v_user_id, 'malowana_ral', 210, 9838), (v_user_id, 'malowana_ral', 220, 10307),
    (v_user_id, 'malowana_ral', 230, 10776), (v_user_id, 'malowana_ral', 240, 11244),
    (v_user_id, 'malowana_ral', 250, 11712),
    (v_user_id, 'drewnopodobna', 50, 3272), (v_user_id, 'drewnopodobna', 60, 3927),
    (v_user_id, 'drewnopodobna', 70, 4581), (v_user_id, 'drewnopodobna', 80, 5236),
    (v_user_id, 'drewnopodobna', 90, 5890), (v_user_id, 'drewnopodobna', 100, 6545),
    (v_user_id, 'drewnopodobna', 110, 7199), (v_user_id, 'drewnopodobna', 120, 7854),
    (v_user_id, 'drewnopodobna', 130, 8508), (v_user_id, 'drewnopodobna', 140, 9163),
    (v_user_id, 'drewnopodobna', 150, 9817), (v_user_id, 'drewnopodobna', 160, 10472),
    (v_user_id, 'drewnopodobna', 170, 11127), (v_user_id, 'drewnopodobna', 180, 11781),
    (v_user_id, 'drewnopodobna', 190, 12436), (v_user_id, 'drewnopodobna', 200, 13090),
    (v_user_id, 'drewnopodobna', 210, 13745), (v_user_id, 'drewnopodobna', 220, 14399),
    (v_user_id, 'drewnopodobna', 230, 15054), (v_user_id, 'drewnopodobna', 240, 15708),
    (v_user_id, 'drewnopodobna', 250, 16363);

  insert into public.profile_price_tier (user_id, profile_type, length_cm, price_net_gr) values
    (v_user_id, 'rama', 100, 4797), (v_user_id, 'rama', 120, 5756),
    (v_user_id, 'rama', 140, 6715), (v_user_id, 'rama', 160, 7675),
    (v_user_id, 'rama', 180, 8634), (v_user_id, 'rama', 200, 9593),
    (v_user_id, 'rama', 220, 10553), (v_user_id, 'rama', 240, 11512),
    (v_user_id, 'rama', 260, 12472), (v_user_id, 'rama', 280, 13431),
    (v_user_id, 'rama', 300, 14390), (v_user_id, 'rama', 320, 15350),
    (v_user_id, 'rama', 340, 16309), (v_user_id, 'rama', 360, 17268),
    (v_user_id, 'rama', 380, 18228), (v_user_id, 'rama', 400, 19187),
    (v_user_id, 'rama', 450, 21585), (v_user_id, 'rama', 500, 23984),
    (v_user_id, 'rama', 550, 26382), (v_user_id, 'rama', 600, 28780),
    (v_user_id, 'drzwi_przesuwne_gorny', 100, 6451), (v_user_id, 'drzwi_przesuwne_gorny', 120, 7741),
    (v_user_id, 'drzwi_przesuwne_gorny', 140, 9032), (v_user_id, 'drzwi_przesuwne_gorny', 160, 10322),
    (v_user_id, 'drzwi_przesuwne_gorny', 180, 11612), (v_user_id, 'drzwi_przesuwne_gorny', 200, 12902),
    (v_user_id, 'drzwi_przesuwne_gorny', 220, 14193), (v_user_id, 'drzwi_przesuwne_gorny', 240, 15483),
    (v_user_id, 'drzwi_przesuwne_gorny', 260, 16773), (v_user_id, 'drzwi_przesuwne_gorny', 280, 18063),
    (v_user_id, 'drzwi_przesuwne_gorny', 300, 19354), (v_user_id, 'drzwi_przesuwne_gorny', 320, 20644),
    (v_user_id, 'drzwi_przesuwne_gorny', 340, 21934), (v_user_id, 'drzwi_przesuwne_gorny', 360, 23224),
    (v_user_id, 'drzwi_przesuwne_gorny', 380, 24515), (v_user_id, 'drzwi_przesuwne_gorny', 400, 25805),
    (v_user_id, 'drzwi_przesuwne_gorny', 450, 29031), (v_user_id, 'drzwi_przesuwne_gorny', 500, 32256),
    (v_user_id, 'drzwi_przesuwne_gorny', 550, 35482), (v_user_id, 'drzwi_przesuwne_gorny', 600, 38707),
    (v_user_id, 'drzwi_przesuwne_dolny', 100, 2927), (v_user_id, 'drzwi_przesuwne_dolny', 120, 3512),
    (v_user_id, 'drzwi_przesuwne_dolny', 140, 4098), (v_user_id, 'drzwi_przesuwne_dolny', 160, 4683),
    (v_user_id, 'drzwi_przesuwne_dolny', 180, 5268), (v_user_id, 'drzwi_przesuwne_dolny', 200, 5854),
    (v_user_id, 'drzwi_przesuwne_dolny', 220, 6439), (v_user_id, 'drzwi_przesuwne_dolny', 240, 7024),
    (v_user_id, 'drzwi_przesuwne_dolny', 260, 7610), (v_user_id, 'drzwi_przesuwne_dolny', 280, 8195),
    (v_user_id, 'drzwi_przesuwne_dolny', 300, 8780), (v_user_id, 'drzwi_przesuwne_dolny', 320, 9366),
    (v_user_id, 'drzwi_przesuwne_dolny', 340, 9951), (v_user_id, 'drzwi_przesuwne_dolny', 360, 10537),
    (v_user_id, 'drzwi_przesuwne_dolny', 380, 11122), (v_user_id, 'drzwi_przesuwne_dolny', 400, 11707);

  insert into public.okucie_set_price (user_id, material, price_net_gr) values
    (v_user_id, 'aluminiowe', 19919),
    (v_user_id, 'plastikowe', 5854);

  insert into public.fixed_price_part (user_id, code, label, price_net_gr) values
    (v_user_id, 'sliding_carriage_set', 'Okucie do drzwi przesuwnych (wózek jezdny)', 13200),
    (v_user_id, 'sliding_guide_roller', 'Rolka prowadząca dolna do drzwi przesuwnych', 3525);

  insert into public.coverage_lookup_row (user_id, orientation, coverage_cm, lamel_count, uchwyt_sets)
  select v_user_id, orientation, coverage_cm, lamel_count, uchwyt_sets
  from (values
    (58.4, 6, 1), (68.0, 7, 2), (77.5, 8, 2), (87.2, 9, 2), (96.8, 10, 2),
    (106.4, 11, 2), (115.9, 12, 2), (125.5, 13, 3), (135.0, 14, 3), (144.6, 15, 3),
    (154.2, 16, 3), (163.9, 17, 3), (173.5, 18, 3), (183.0, 19, 4), (192.6, 20, 4),
    (202.2, 21, 4), (211.8, 22, 4), (221.4, 23, 4), (230.9, 24, 4), (240.6, 25, 5),
    (250.2, 26, 5), (259.7, 27, 5), (269.4, 28, 5), (278.9, 29, 5), (288.5, 30, 5),
    (298.1, 31, 6), (307.7, 32, 6)
  ) as t(coverage_cm, lamel_count, uchwyt_sets)
  cross join (values ('poziomo'), ('pionowo')) as o(orientation);

  insert into public.quote_company_settings (
    user_id, name, address, nip, phone, email,
    quote_validity_days, default_markup_percent, default_installation_gr, quote_number_prefix
  ) values (
    v_user_id, 'VEXAL', 'Bielsko-Biała, Goździków 10A/2', '5532500823', '538900669', 'projekt@vexalsystems.pl',
    14, 0, 0, 'VEX'
  );
end $$;
