-- Durchlauf mit drei Personen: Anna legt an, Ben übernimmt einen Platzhalter, Cleo ist fremd.
\set ON_ERROR_STOP on
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'anna@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'ben@example.com'),
  ('00000000-0000-0000-0000-00000000000c', 'cleo@example.com');

create function pg_temp.as_user(u text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', u, false);
$$;

set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select public.create_project('WG Küche', 'eur', 'Anna') as project \gset
insert into members (project_id, display_name) values (:'project', 'Ben') returning id as ben \gset
select id as anna from members where user_id = auth.uid() \gset
select default_key_id as equal from projects where id = :'project' \gset
-- Ben wurde automatisch in "Gleichmäßig" aufgenommen
select count(*) = 2 as auto_included from split_key_weights where key_id = :'equal' \gset
\if :auto_included \else \echo 'FEHLER auto_include' \quit \endif

select public.save_split_key(:'project', null, 'Nach Zimmergröße', false,
  jsonb_build_array(jsonb_build_object('member_id', :'anna', 'weight', 2), jsonb_build_object('member_id', :'ben', 'weight', 1)), true) as rooms \gset
select public.save_expense(:'project', null, 'expense', 'Miete', 90000, :'anna', '2026-12-01', :'rooms',
  jsonb_build_array(jsonb_build_object('member_id', :'anna', 'amount_cents', 60000), jsonb_build_object('member_id', :'ben', 'amount_cents', 30000))) as rent \gset

-- Falsche Summe wird abgelehnt
\set ON_ERROR_STOP off
select public.save_expense(:'project', null, 'expense', 'Kaputt', 100, :'anna', null, null,
  jsonb_build_array(jsonb_build_object('member_id', :'anna', 'amount_cents', 99)));
-- Direkte Inserts in Ausgaben sind nicht erlaubt (keine Policy)
insert into expenses (project_id, title, amount_cents, payer_member_id) values (:'project', 'x', 1, :'anna');
-- Eigene Rolle ändern geht nicht
update members set role = 'owner' where id = :'ben';
\set ON_ERROR_STOP on

select public.create_invite(:'project', :'ben') as code \gset

-- Cleo sieht nichts
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select count(*) = 0 as hidden from projects \gset
\if :hidden \else \echo 'FEHLER: Fremde sieht Projekt' \quit \endif
select count(*) = 0 as hidden2 from expenses \gset
\if :hidden2 \else \echo 'FEHLER: Fremde sieht Ausgaben' \quit \endif
\set ON_ERROR_STOP off
select public.save_expense(:'project', null, 'expense', 'Einbruch', 100, :'anna', null, null,
  jsonb_build_array(jsonb_build_object('member_id', :'anna', 'amount_cents', 100)));
\set ON_ERROR_STOP on

-- Ben nimmt die Einladung an und übernimmt den Platzhalter
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select * from public.invite_preview(lower(:'code'));
select public.accept_invite(:'code', 'Ben B.') = :'project' as joined \gset
\if :joined \else \echo 'FEHLER accept' \quit \endif
select count(*) = 1 as sees_rent from expenses \gset
\if :sees_rent \else \echo 'FEHLER: Ben sieht Miete nicht' \quit \endif
select display_name, user_id is not null as linked, role from members order by created_at;

-- Cleo kann denselben Platzhalter-Code nicht noch einmal benutzen
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
\set ON_ERROR_STOP off
select public.accept_invite(:'code', 'Cleo');
\set ON_ERROR_STOP on
-- Mit einer offenen Einladung von Anna klappt es
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select public.create_invite(:'project', null) as open_code \gset
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select public.accept_invite(:'open_code', 'Cleo') is not null as cleo_joined \gset
select count(*) = 3 as three from members \gset
\if :three \else \echo 'FEHLER: drei Mitglieder erwartet' \quit \endif
-- Cleo ist in "Gleichmäßig" (auto), aber nicht in "Zimmergröße"
select count(*) filter (where key_id = :'equal') = 3 and count(*) filter (where key_id = :'rooms') = 2 as keys_ok
  from split_key_weights \gset
\if :keys_ok \else \echo 'FEHLER Schlüssel' \quit \endif

\echo 'ALLE PRÜFUNGEN BESTANDEN'
