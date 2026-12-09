-- Community (december 2026): voorstellen doen en stemmen.
-- Uitvoeren in Supabase → SQL Editor. Veilig om meermaals uit te voeren.
--
-- Hoe het werkt
-- - Wie aangemeld is, stelt iets voor (themakaart, woorden, onderwerp of iets anders), max. 5 per dag.
-- - Een nieuw voorstel ziet alleen de indiener en de beheerder, tot de beheerder het goedkeurt.
-- - Goedgekeurde voorstellen ('stemmen') staan voor iedereen zichtbaar; aangemelde gebruikers
--   geven één stem per voorstel. Wie voorstelde of stemde, blijft anoniem.
-- - De beheerder zet gekozen voorstellen op de roadmap: 'in_de_maak' en daarna 'klaar' (met link).
--   Geen datums: de roadmap kondigt niets aan, ze toont wat in de maak is en wat klaar is.
-- - Punten (komen bij de oefenpunten op /mijn-lijst/): 25 per goedgekeurd voorstel,
--   +100 als het klaar is, 1 per stem die je geeft.
--
-- Beheerder worden: na het uitvoeren éénmalig (met je eigen e-mailadres):
--   insert into public.community_beheerders (user_id)
--   select id from auth.users where email = 'JOUW@EMAILADRES' on conflict do nothing;

create table if not exists public.community_beheerders (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.community_beheerders enable row level security;
revoke all on public.community_beheerders from anon, authenticated;

create or replace function public.is_community_beheerder(uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.community_beheerders b where b.user_id = uid)
$$;
grant execute on function public.is_community_beheerder(uuid) to anon, authenticated;

create table if not exists public.voorstellen (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  soort text not null default 'anders' check (soort in ('themakaart','woorden','onderwerp','anders')),
  titel text not null check (char_length(titel) between 3 and 100),
  uitleg text check (char_length(uitleg) <= 1000),
  status text not null default 'nieuw' check (status in ('nieuw','stemmen','in_de_maak','klaar','niet')),
  antwoord text check (char_length(antwoord) <= 1000),
  url text check (url is null or url ~ '^(/|https://)'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists voorstellen_status_idx on public.voorstellen(status, created_at desc);

create table if not exists public.voorstel_stemmen (
  voorstel_id uuid not null references public.voorstellen(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (voorstel_id, user_id)
);

-- Een gewone gebruiker mag alleen voorstellen en zijn eigen voorstel bijwerken zolang het 'nieuw' is.
create or replace function public.voorstellen_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if not public.is_community_beheerder() then
    if tg_op = 'INSERT' then
      new.owner_id := auth.uid();
      new.status := 'nieuw';
      new.antwoord := null;
      new.url := null;
      new.created_at := now();
    else
      if old.status <> 'nieuw' then raise exception 'Dit voorstel is al bekeken en kan je niet meer aanpassen.'; end if;
      new.owner_id := old.owner_id;
      new.status := old.status;
      new.antwoord := old.antwoord;
      new.url := old.url;
      new.created_at := old.created_at;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists voorstellen_guard on public.voorstellen;
create trigger voorstellen_guard before insert or update on public.voorstellen
  for each row execute function public.voorstellen_guard();

alter table public.voorstellen enable row level security;
alter table public.voorstel_stemmen enable row level security;
revoke all on public.voorstellen, public.voorstel_stemmen from anon;
grant select, insert, update, delete on public.voorstellen to authenticated;
grant select, insert, delete on public.voorstel_stemmen to authenticated;

drop policy if exists "voorstellen lezen" on public.voorstellen;
create policy "voorstellen lezen" on public.voorstellen for select to authenticated
  using (status in ('stemmen','in_de_maak','klaar') or owner_id = auth.uid() or public.is_community_beheerder());
drop policy if exists "voorstel doen" on public.voorstellen;
create policy "voorstel doen" on public.voorstellen for insert to authenticated
  with check (owner_id = auth.uid() and (select count(*) from public.voorstellen v
    where v.owner_id = auth.uid() and v.created_at > now() - interval '1 day') < 5);
drop policy if exists "voorstel aanpassen" on public.voorstellen;
create policy "voorstel aanpassen" on public.voorstellen for update to authenticated
  using (owner_id = auth.uid() or public.is_community_beheerder())
  with check (owner_id = auth.uid() or public.is_community_beheerder());
drop policy if exists "voorstel verwijderen" on public.voorstellen;
create policy "voorstel verwijderen" on public.voorstellen for delete to authenticated
  using ((owner_id = auth.uid() and status = 'nieuw') or public.is_community_beheerder());

drop policy if exists "eigen stemmen lezen" on public.voorstel_stemmen;
create policy "eigen stemmen lezen" on public.voorstel_stemmen for select to authenticated
  using (user_id = auth.uid());
drop policy if exists "stemmen" on public.voorstel_stemmen;
create policy "stemmen" on public.voorstel_stemmen for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.voorstellen v
    where v.id = voorstel_id and v.status = 'stemmen'));
drop policy if exists "stem intrekken" on public.voorstel_stemmen;
create policy "stem intrekken" on public.voorstel_stemmen for delete to authenticated
  using (user_id = auth.uid());

-- De lijst voor /community/: ook zonder account leesbaar (alleen goedgekeurde voorstellen).
-- Het e-mailadres van de indiener ziet alleen de beheerder.
create or replace function public.community_lijst()
returns table (id uuid, soort text, titel text, uitleg text, status text, antwoord text, url text,
               stemmen int, mijn_stem boolean, van_mij boolean, indiener text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select v.id, v.soort, v.titel, v.uitleg, v.status, v.antwoord, v.url,
         count(s.user_id)::int,
         coalesce(bool_or(s.user_id = auth.uid()), false),
         coalesce(v.owner_id = auth.uid(), false),
         case when public.is_community_beheerder() then (select u.email::text from auth.users u where u.id = v.owner_id) end,
         v.created_at
  from public.voorstellen v
  left join public.voorstel_stemmen s on s.voorstel_id = v.id
  where v.status in ('stemmen','in_de_maak','klaar')
     or (auth.uid() is not null and v.owner_id = auth.uid())
     or public.is_community_beheerder()
  group by v.id
  order by 8 desc, v.created_at desc
$$;
grant execute on function public.community_lijst() to anon, authenticated;

-- Communitypunten van de aangemelde gebruiker.
create or replace function public.mijn_community_punten()
returns table (voorstellen int, klaar int, stemmen int, punten int)
language sql stable security definer set search_path = public as $$
  with v as (
    select count(*) filter (where status in ('stemmen','in_de_maak','klaar'))::int as goed,
           count(*) filter (where status = 'klaar')::int as klaar
    from public.voorstellen where owner_id = auth.uid()
  ), s as (
    select count(*)::int as n from public.voorstel_stemmen st
    join public.voorstellen vv on vv.id = st.voorstel_id
    where st.user_id = auth.uid() and vv.owner_id <> auth.uid()
  )
  select v.goed, v.klaar, s.n, v.goed * 25 + v.klaar * 100 + s.n from v, s
$$;
revoke execute on function public.mijn_community_punten() from public, anon;
grant execute on function public.mijn_community_punten() to authenticated;

-- Controle: moet "3, true, true" geven
select (select count(*) from information_schema.tables where table_schema = 'public'
          and table_name in ('voorstellen','voorstel_stemmen','community_beheerders')) as tabellen,
       exists (select 1 from pg_proc where proname = 'community_lijst') as lijst,
       exists (select 1 from pg_proc where proname = 'mijn_community_punten') as punten;

-- Beheerders beheren vanop /community/ (toegevoegd 9/12/2026).
-- Alleen een beheerder mag de lijst zien en iemand toevoegen of verwijderen.
-- De persoon moet al een account hebben (één keer ingelogd op de site).
create or replace function public.community_beheerders_lijst()
returns table (user_id uuid, email text, ik boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_community_beheerder() then raise exception 'Alleen voor beheerders'; end if;
  return query select b.user_id, u.email::text, b.user_id = auth.uid()
    from public.community_beheerders b join auth.users u on u.id = b.user_id order by u.email;
end $$;

create or replace function public.community_beheerder_toevoegen(mail text)
returns text language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if not public.is_community_beheerder() then raise exception 'Alleen voor beheerders'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(mail)) limit 1;
  if uid is null then return 'geen_account'; end if;
  insert into public.community_beheerders (user_id) values (uid) on conflict do nothing;
  return 'ok';
end $$;

create or replace function public.community_beheerder_verwijderen(uid uuid)
returns text language plpgsql security definer set search_path = public as $$
begin
  if not public.is_community_beheerder() then raise exception 'Alleen voor beheerders'; end if;
  if uid = auth.uid() then return 'jezelf'; end if;
  delete from public.community_beheerders where user_id = uid;
  return 'ok';
end $$;

revoke execute on function public.community_beheerders_lijst(), public.community_beheerder_toevoegen(text),
  public.community_beheerder_verwijderen(uuid) from public, anon;
grant execute on function public.community_beheerders_lijst(), public.community_beheerder_toevoegen(text),
  public.community_beheerder_verwijderen(uuid) to authenticated;
