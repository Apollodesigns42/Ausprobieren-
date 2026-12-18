-- Teilbar: Ausgaben teilen mit festen Verteilschlüsseln pro Projekt.
-- Beträge liegen in Cent (bigint). Jede Ausgabe speichert ihre Anteile als
-- Momentaufnahme (expense_shares), damit spätere Änderungen an einem Schlüssel
-- alte Ausgaben nicht stillschweigend umrechnen.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- Tabellen

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 80),
  currency text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  default_key_id uuid,
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);

-- Mitglieder können Platzhalter sein (user_id null), bis jemand die Einladung annimmt.
create table public.members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  display_name text not null check (length(trim(display_name)) between 1 and 60),
  user_id uuid references auth.users (id) on delete set null,
  role text not null default 'member' check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  unique (project_id, user_id)
);
create index on public.members (user_id);

create table public.split_keys (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 60),
  -- Neue Mitglieder bekommen in diesem Schlüssel automatisch Gewicht 1.
  auto_include boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.projects
  add constraint projects_default_key_fk
  foreign key (default_key_id) references public.split_keys (id) on delete set null;

create table public.split_key_weights (
  key_id uuid not null references public.split_keys (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  weight numeric(12, 4) not null check (weight >= 0),
  primary key (key_id, member_id)
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  kind text not null default 'expense' check (kind in ('expense', 'transfer')),
  title text not null check (length(trim(title)) between 1 and 120),
  amount_cents bigint not null check (amount_cents > 0),
  payer_member_id uuid not null references public.members (id),
  spent_on date not null default current_date,
  split_key_id uuid references public.split_keys (id) on delete set null,
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.expenses (project_id, spent_on desc);

create table public.expense_shares (
  expense_id uuid not null references public.expenses (id) on delete cascade,
  member_id uuid not null references public.members (id),
  amount_cents bigint not null check (amount_cents >= 0),
  primary key (expense_id, member_id)
);

create table public.invites (
  code text primary key,
  project_id uuid not null references public.projects (id) on delete cascade,
  member_id uuid references public.members (id) on delete cascade,
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  used_by uuid references auth.users (id),
  used_at timestamptz
);

-- ---------------------------------------------------------------- Hilfsfunktionen

create or replace function public.is_member(p_project uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where project_id = p_project and user_id = auth.uid());
$$;

create or replace function public.is_owner(p_project uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where project_id = p_project and user_id = auth.uid() and role = 'owner');
$$;

create or replace function public.member_in_project(p_member uuid, p_project uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where id = p_member and project_id = p_project);
$$;

-- Profil bei Registrierung anlegen
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1), ''))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Neue Mitglieder in Schlüssel mit auto_include aufnehmen
create or replace function public.add_member_to_auto_keys()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into split_key_weights (key_id, member_id, weight)
  select k.id, new.id, 1 from split_keys k
  where k.project_id = new.project_id and k.auto_include
  on conflict do nothing;
  return new;
end $$;

create trigger members_auto_keys after insert on public.members
  for each row execute function public.add_member_to_auto_keys();

-- Schlüsselgewichte dürfen nur Mitglieder desselben Projekts betreffen
create or replace function public.check_weight_member()
returns trigger language plpgsql as $$
begin
  if not exists (
    select 1 from split_keys k join members m on m.project_id = k.project_id
    where k.id = new.key_id and m.id = new.member_id
  ) then
    raise exception 'Mitglied gehört nicht zum Projekt des Schlüssels';
  end if;
  return new;
end $$;

create trigger split_key_weights_check before insert or update on public.split_key_weights
  for each row execute function public.check_weight_member();

-- ---------------------------------------------------------------- RPCs

-- Projekt anlegen: Ersteller wird Eigentümer, Schlüssel "Gleichmäßig" wird Standard.
create or replace function public.create_project(p_name text, p_currency text, p_my_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_project uuid;
  v_key uuid;
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet'; end if;

  insert into projects (name, currency, created_by)
  values (trim(p_name), upper(coalesce(nullif(trim(p_currency), ''), 'EUR')), auth.uid())
  returning id into v_project;

  insert into split_keys (project_id, name, auto_include)
  values (v_project, 'Gleichmäßig', true) returning id into v_key;

  update projects set default_key_id = v_key where id = v_project;

  insert into members (project_id, display_name, user_id, role)
  values (v_project, trim(p_my_name), auth.uid(), 'owner');

  return v_project;
end $$;

-- Schlüssel samt Gewichten in einem Schritt speichern.
-- p_weights: [{"member_id": "...", "weight": 2}, ...]
create or replace function public.save_split_key(
  p_project uuid, p_key uuid, p_name text, p_auto_include boolean, p_weights jsonb, p_make_default boolean
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_key uuid := p_key;
begin
  if not is_member(p_project) then raise exception 'Kein Zugriff'; end if;

  if (select coalesce(sum((w ->> 'weight')::numeric), 0) from jsonb_array_elements(p_weights) w) <= 0 then
    raise exception 'Mindestens ein Gewicht muss größer als 0 sein';
  end if;

  if v_key is null then
    insert into split_keys (project_id, name, auto_include)
    values (p_project, trim(p_name), coalesce(p_auto_include, false)) returning id into v_key;
  else
    update split_keys set name = trim(p_name), auto_include = coalesce(p_auto_include, false)
    where id = v_key and project_id = p_project;
    if not found then raise exception 'Schlüssel nicht gefunden'; end if;
    delete from split_key_weights where key_id = v_key;
  end if;

  insert into split_key_weights (key_id, member_id, weight)
  select v_key, (w ->> 'member_id')::uuid, (w ->> 'weight')::numeric
  from jsonb_array_elements(p_weights) w
  where (w ->> 'weight')::numeric > 0;

  if p_make_default then
    update projects set default_key_id = v_key where id = p_project;
  end if;

  return v_key;
end $$;

-- Ausgabe samt Anteilen speichern. Die Anteile berechnet die App (Restcent-Verteilung),
-- hier wird geprüft, dass sie zum Projekt gehören und genau den Betrag ergeben.
-- p_shares: [{"member_id": "...", "amount_cents": 1234}, ...]
create or replace function public.save_expense(
  p_project uuid, p_expense uuid, p_kind text, p_title text, p_amount_cents bigint,
  p_payer uuid, p_spent_on date, p_split_key uuid, p_shares jsonb
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid := p_expense;
  v_sum bigint;
begin
  if not is_member(p_project) then raise exception 'Kein Zugriff'; end if;
  if not member_in_project(p_payer, p_project) then raise exception 'Zahler gehört nicht zum Projekt'; end if;
  if p_split_key is not null and not exists (select 1 from split_keys where id = p_split_key and project_id = p_project) then
    raise exception 'Schlüssel gehört nicht zum Projekt';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_shares) s
    where not member_in_project((s ->> 'member_id')::uuid, p_project) or (s ->> 'amount_cents')::bigint < 0
  ) then
    raise exception 'Ungültige Anteile';
  end if;

  select coalesce(sum((s ->> 'amount_cents')::bigint), 0) into v_sum from jsonb_array_elements(p_shares) s;
  if v_sum <> p_amount_cents then
    raise exception 'Anteile (%) ergeben nicht den Betrag (%)', v_sum, p_amount_cents;
  end if;

  if v_id is null then
    insert into expenses (project_id, kind, title, amount_cents, payer_member_id, spent_on, split_key_id)
    values (p_project, p_kind, trim(p_title), p_amount_cents, p_payer, coalesce(p_spent_on, current_date), p_split_key)
    returning id into v_id;
  else
    update expenses set kind = p_kind, title = trim(p_title), amount_cents = p_amount_cents,
      payer_member_id = p_payer, spent_on = coalesce(p_spent_on, current_date),
      split_key_id = p_split_key, updated_at = now()
    where id = v_id and project_id = p_project;
    if not found then raise exception 'Ausgabe nicht gefunden'; end if;
    delete from expense_shares where expense_id = v_id;
  end if;

  insert into expense_shares (expense_id, member_id, amount_cents)
  select v_id, (s ->> 'member_id')::uuid, sum((s ->> 'amount_cents')::bigint)
  from jsonb_array_elements(p_shares) s
  where (s ->> 'amount_cents')::bigint > 0
  group by 1, 2;

  return v_id;
end $$;

-- Einladungscode erzeugen (8 Zeichen, ohne verwechselbare Zeichen).
-- p_member: optionaler Platzhalter, den die eingeladene Person übernimmt.
create or replace function public.create_invite(p_project uuid, p_member uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  i int;
begin
  if not is_member(p_project) then raise exception 'Kein Zugriff'; end if;
  if p_member is not null and not exists (
    select 1 from members where id = p_member and project_id = p_project and user_id is null
  ) then
    raise exception 'Platzhalter nicht gefunden oder schon vergeben';
  end if;

  loop
    v_code := '';
    for i in 1..8 loop
      v_code := v_code || substr(v_alphabet, 1 + (get_byte(gen_random_bytes(1), 0) % length(v_alphabet)), 1);
    end loop;
    exit when not exists (select 1 from invites where code = v_code);
  end loop;

  insert into invites (code, project_id, member_id) values (v_code, p_project, p_member);
  return v_code;
end $$;

-- Vorschau für Eingeladene (sie sind noch kein Mitglied und dürfen das Projekt sonst nicht lesen).
create or replace function public.invite_preview(p_code text)
returns table (project_name text, member_name text, valid boolean)
language sql stable security definer set search_path = public as $$
  select p.name, m.display_name,
         (i.used_at is null and i.expires_at > now() and (i.member_id is null or m.user_id is null))
  from invites i
  join projects p on p.id = i.project_id
  left join members m on m.id = i.member_id
  where i.code = upper(trim(p_code));
$$;

create or replace function public.accept_invite(p_code text, p_display_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_inv invites%rowtype;
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet'; end if;

  select * into v_inv from invites where code = upper(trim(p_code)) for update;
  if not found then raise exception 'Einladung nicht gefunden'; end if;

  -- Schon Mitglied? Dann einfach ins Projekt.
  if is_member(v_inv.project_id) then return v_inv.project_id; end if;

  if v_inv.expires_at < now() then raise exception 'Einladung ist abgelaufen'; end if;

  if v_inv.member_id is not null then
    -- Platzhalter übernehmen: nur einmal möglich
    if v_inv.used_at is not null then raise exception 'Einladung wurde schon benutzt'; end if;
    update members set user_id = auth.uid(),
      display_name = coalesce(nullif(trim(p_display_name), ''), display_name)
    where id = v_inv.member_id and user_id is null;
    if not found then raise exception 'Platzhalter ist schon vergeben'; end if;
    update invites set used_by = auth.uid(), used_at = now() where code = v_inv.code;
  else
    -- Offene Einladung: beliebig viele Personen bis zum Ablauf
    insert into members (project_id, display_name, user_id)
    values (v_inv.project_id, coalesce(nullif(trim(p_display_name), ''), 'Neues Mitglied'), auth.uid());
  end if;

  return v_inv.project_id;
end $$;

-- Projekt verlassen: das Mitglied bleibt als Platzhalter erhalten, damit die Abrechnung stimmt.
create or replace function public.leave_project(p_project uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update members set user_id = null, role = 'member'
  where project_id = p_project and user_id = auth.uid();
end $$;

-- ---------------------------------------------------------------- Row Level Security

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.members enable row level security;
alter table public.split_keys enable row level security;
alter table public.split_key_weights enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_shares enable row level security;
alter table public.invites enable row level security;

create policy "eigenes Profil" on public.profiles for all
  using (id = auth.uid()) with check (id = auth.uid());

create policy "Projekt lesen" on public.projects for select using (is_member(id));
create policy "Projekt ändern" on public.projects for update using (is_member(id)) with check (is_member(id));
create policy "Projekt löschen" on public.projects for delete using (is_owner(id));

create policy "Mitglieder lesen" on public.members for select using (is_member(project_id));
-- Platzhalter anlegen (ohne Konto)
create policy "Platzhalter anlegen" on public.members for insert
  with check (is_member(project_id) and user_id is null and role = 'member');
-- Namen ändern; Konto-Verknüpfung und Rolle bleiben unverändert (siehe Trigger unten)
create policy "Mitglied umbenennen" on public.members for update
  using (is_member(project_id)) with check (is_member(project_id));
-- Nur Platzhalter löschen, und nur wenn sie in keiner Ausgabe vorkommen (FK verhindert das sonst)
create policy "Platzhalter löschen" on public.members for delete
  using (is_member(project_id) and user_id is null);

create or replace function public.protect_member_columns()
returns trigger language plpgsql as $$
begin
  -- Direkt über die API (Rolle authenticated) darf nur der Anzeigename geändert werden.
  -- Die RPCs laufen als Eigentümer der Funktion und sind davon nicht betroffen.
  if current_user = 'authenticated'
     and (new.user_id is distinct from old.user_id or new.role is distinct from old.role
          or new.project_id is distinct from old.project_id) then
    raise exception 'Nur der Name kann geändert werden';
  end if;
  return new;
end $$;

create trigger members_protect before update on public.members
  for each row execute function public.protect_member_columns();

create or replace function public.protect_project_columns()
returns trigger language plpgsql as $$
begin
  if new.created_by is distinct from old.created_by then
    raise exception 'Ersteller kann nicht geändert werden';
  end if;
  if new.default_key_id is not null and not exists (
    select 1 from split_keys where id = new.default_key_id and project_id = new.id
  ) then
    raise exception 'Standardschlüssel gehört nicht zum Projekt';
  end if;
  return new;
end $$;

create trigger projects_protect before update on public.projects
  for each row execute function public.protect_project_columns();

create policy "Schlüssel lesen" on public.split_keys for select using (is_member(project_id));
create policy "Schlüssel löschen" on public.split_keys for delete using (is_member(project_id));

create policy "Gewichte lesen" on public.split_key_weights for select
  using (exists (select 1 from split_keys k where k.id = key_id and is_member(k.project_id)));

create policy "Ausgaben lesen" on public.expenses for select using (is_member(project_id));
create policy "Ausgaben löschen" on public.expenses for delete using (is_member(project_id));

create policy "Anteile lesen" on public.expense_shares for select
  using (exists (select 1 from expenses e where e.id = expense_id and is_member(e.project_id)));

create policy "Einladungen lesen" on public.invites for select using (is_member(project_id));
create policy "Einladungen löschen" on public.invites for delete using (is_member(project_id));

-- Schreiben auf Schlüssel, Gewichte, Ausgaben, Anteile und Einladungen läuft
-- ausschließlich über die RPCs oben (security definer), damit alles konsistent bleibt.

grant execute on function public.create_project(text, text, text) to authenticated;
grant execute on function public.save_split_key(uuid, uuid, text, boolean, jsonb, boolean) to authenticated;
grant execute on function public.save_expense(uuid, uuid, text, text, bigint, uuid, date, uuid, jsonb) to authenticated;
grant execute on function public.create_invite(uuid, uuid) to authenticated;
grant execute on function public.invite_preview(text) to authenticated, anon;
grant execute on function public.accept_invite(text, text) to authenticated;
grant execute on function public.leave_project(uuid) to authenticated;
