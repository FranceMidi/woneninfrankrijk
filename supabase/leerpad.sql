-- Alleen dit stuk uitvoeren als saved_words al bestaat (Supabase → SQL Editor).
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
