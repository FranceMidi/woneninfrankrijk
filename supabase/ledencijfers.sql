-- France Midi Café: ledencijfers voor /stats/ (december 2026).
-- Uitvoeren in Supabase → SQL Editor (mag meermaals, verandert geen gegevens).
--
-- Geeft enkel TOTALEN terug (geen e-mailadressen of namen). Alleen de Worker mag de functie
-- oproepen, met de geheime sleutel (secret SUPABASE_SECRET_KEY in Cloudflare); bezoekers
-- en ingelogde gebruikers kunnen dat niet.

create or replace function public.cafe_ledencijfers(dagen integer default 30)
returns jsonb
language sql
stable
security definer
set search_path = public, auth
as $$
  with leden as (
    select id, created_at, last_sign_in_at, email_confirmed_at,
           coalesce(raw_app_meta_data->>'provider', 'email') as provider
    from auth.users
    where deleted_at is null and coalesce(is_anonymous, false) = false
  ),
  grens as (select now() - make_interval(days => greatest(1, least(dagen, 365))) as t)
  select jsonb_build_object(
    'totaal',        (select count(*) from leden),
    'bevestigd',     (select count(*) from leden where email_confirmed_at is not null or last_sign_in_at is not null),
    'nieuw',         (select count(*) from leden, grens where created_at >= grens.t),
    'actief',        (select count(*) from leden, grens where last_sign_in_at >= grens.t),
    'google',        (select count(*) from leden where provider = 'google'),
    'leerpad',       (select count(distinct user_id) from public.learn_progress),
    'leerpad_actief',(select count(distinct user_id) from public.learn_progress, grens where updated_at >= grens.t),
    'lessen_klaar',  (select count(*) from public.learn_progress where voltooid),
    'woorden',       (select count(distinct user_id) from public.saved_words),
    'community',     (select count(distinct u) from (
                        select owner_id as u from public.voorstellen
                        union select user_id from public.voorstel_stemmen) x),
    'per_maand',     (select jsonb_agg(jsonb_build_object('maand', to_char(m, 'YYYY-MM'),
                              'aantal', (select count(*) from leden where date_trunc('month', created_at) = m)) order by m)
                      from generate_series(date_trunc('month', now()) - interval '11 months', date_trunc('month', now()), interval '1 month') m)
  );
$$;

revoke all on function public.cafe_ledencijfers(integer) from public, anon, authenticated;
grant execute on function public.cafe_ledencijfers(integer) to service_role;
