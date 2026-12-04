-- Jednostka pozycji własnej (szt./mb) — potrzebna do wycen serwisowych, gdzie
-- pozycje bywają liczone na sztuki (np. zaczep) albo metry bieżące (np.
-- uszczelka). Domyślnie "szt.", żeby istniejące pozycje lamelowe (zawsze
-- sztuki) nie wymagały migracji danych.

alter table public.quote_custom_item
  add column unit text not null default 'szt' check (unit in ('szt', 'mb'));

comment on column public.quote_custom_item.unit is 'Jednostka pozycji do wyświetlenia na PDF: szt. (sztuki) albo mb (metr bieżący).';
