-- Migracja: wycena serwisowa (kind='serwis') — druga, obok lamelowej, gałąź
-- tej samej tabeli `quote`. Wspólna numeracja i status (decyzja użytkownika
-- 2026-12-04), różna zawartość: serwisowa ma tylko ręcznie dodawane pozycje
-- (quote_custom_item), bez otworów/modułów silnika cenowego. Opcjonalna
-- relacja do bazy klientów serwisu (customer/site) — użytkownik może wybrać
-- istniejącego klienta albo zostawić wolny tekst, tak jak dotąd w lamelach.

alter table public.quote
  add column kind        text not null default 'lamela' check (kind in ('lamela', 'serwis')),
  add column customer_id uuid references public.customer(id) on delete set null,
  add column site_id     uuid references public.site(id) on delete set null;

comment on column public.quote.kind is 'lamela = silnik cenowy (otwory/moduły); serwis = pozycje wpisywane ręcznie.';
comment on column public.quote.customer_id is 'Opcjonalne powiązanie z bazą klientów serwisu — tylko dla kind=serwis; dla kind=lamela zawsze NULL.';

create index quote_user_kind_idx on public.quote (user_id, kind) where deleted_at is null;
