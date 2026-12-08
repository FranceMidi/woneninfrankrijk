-- Wonen in Frankrijk: bewaarde woorden per gebruiker.
-- Uitvoeren in Supabase → SQL Editor (eenmalig).
create table if not exists public.saved_words (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  fr text not null check (char_length(fr) <= 120),
  nl text not null check (char_length(nl) <= 200),
  gender text check (gender in ('m', 'f')),
  created_at timestamptz not null default now(),
  unique (user_id, fr)
);

alter table public.saved_words enable row level security;

-- Iedereen ziet en bewerkt alleen zijn eigen woorden.
create policy "eigen woorden lezen" on public.saved_words
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "eigen woorden toevoegen" on public.saved_words
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "eigen woorden wijzigen" on public.saved_words
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "eigen woorden verwijderen" on public.saved_words
  for delete to authenticated using ((select auth.uid()) = user_id);
