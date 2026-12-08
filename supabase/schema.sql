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

-- Leerpad Frans: voortgang per les per gebruiker (toegevoegd december 2026).
create table if not exists public.learn_progress (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  les_id text not null check (char_length(les_id) <= 80),
  best_score smallint not null default 0 check (best_score between 0 and 100),
  voltooid boolean not null default false,
  pogingen integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, les_id)
);

alter table public.learn_progress enable row level security;

create policy "eigen voortgang lezen" on public.learn_progress
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "eigen voortgang toevoegen" on public.learn_progress
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "eigen voortgang wijzigen" on public.learn_progress
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
