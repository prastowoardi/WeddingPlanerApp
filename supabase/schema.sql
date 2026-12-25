-- Wedding Planner: Simple 2-Device Realtime Sync Schema
-- Tempel dan jalankan sekali di Supabase Dashboard -> SQL Editor

create table if not exists public.wedding_workspaces (
  id uuid primary key default gen_random_uuid(),
  invite_code text unique not null,
  owner_id uuid not null references auth.users (id) on delete cascade,
  state_json jsonb not null default '{}'::jsonb,
  revision bigint not null default 1,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

-- Pastikan FK updated_by sudah ON DELETE SET NULL pada tabel yang dibuat sebelumnya
alter table public.wedding_workspaces
  drop constraint if exists wedding_workspaces_updated_by_fkey;
alter table public.wedding_workspaces
  add constraint wedding_workspaces_updated_by_fkey
  foreign key (updated_by) references auth.users (id) on delete set null;

create table if not exists public.wedding_members (
  wedding_id uuid not null references public.wedding_workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null default '',
  role text not null default 'Partner' check (role in ('Owner', 'Partner')),
  created_at timestamptz not null default now(),
  primary key (wedding_id, user_id)
);

alter table public.wedding_workspaces enable row level security;
alter table public.wedding_members enable row level security;

-- Hak akses tabel untuk user yang sudah login (akses baris tetap dibatasi oleh RLS)
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.wedding_workspaces to authenticated;
grant select, insert, delete on table public.wedding_members to authenticated;

-- Helper agar policy tidak rekursif
create or replace function public.is_wedding_member(p_wedding_id uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.wedding_members
    where wedding_id = p_wedding_id and user_id = auth.uid()
  );
$$;
revoke all on function public.is_wedding_member(uuid) from public, anon;
grant execute on function public.is_wedding_member(uuid) to authenticated;

-- Cegah Partner membajak owner_id, id, atau mengubah invite_code
create or replace function public.protect_wedding_workspace_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.id is distinct from old.id then
    raise exception 'ID workspace tidak dapat diubah.';
  end if;
  if new.owner_id is distinct from old.owner_id then
    raise exception 'Pemilik workspace tidak dapat diubah.';
  end if;
  if new.invite_code is distinct from old.invite_code and auth.uid() is distinct from old.owner_id then
    raise exception 'Hanya pemilik workspace yang dapat mengganti kode undangan.';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_protect_wedding_workspace_columns on public.wedding_workspaces;
create trigger trg_protect_wedding_workspace_columns
  before update on public.wedding_workspaces
  for each row execute function public.protect_wedding_workspace_columns();

-- Policy wedding_workspaces
drop policy if exists "members can read workspace" on public.wedding_workspaces;
create policy "members can read workspace"
  on public.wedding_workspaces for select
  using (auth.uid() = owner_id or public.is_wedding_member(id));

drop policy if exists "owner can insert workspace" on public.wedding_workspaces;
create policy "owner can insert workspace"
  on public.wedding_workspaces for insert
  with check (auth.uid() = owner_id);

drop policy if exists "members can update workspace" on public.wedding_workspaces;
create policy "members can update workspace"
  on public.wedding_workspaces for update
  using (auth.uid() = owner_id or public.is_wedding_member(id))
  with check (auth.uid() = owner_id or public.is_wedding_member(id));

drop policy if exists "owner can delete workspace" on public.wedding_workspaces;
create policy "owner can delete workspace"
  on public.wedding_workspaces for delete
  using (auth.uid() = owner_id);

-- Policy wedding_members
drop policy if exists "members can view members" on public.wedding_members;
create policy "members can view members"
  on public.wedding_members for select
  using (
    auth.uid() = user_id
    or public.is_wedding_member(wedding_id)
  );

drop policy if exists "self insert as owner" on public.wedding_members;
create policy "self insert as owner"
  on public.wedding_members for insert
  with check (
    auth.uid() = user_id
    and role = 'Owner'
    and exists (
      select 1 from public.wedding_workspaces w
      where w.id = wedding_id and w.owner_id = auth.uid()
    )
  );

drop policy if exists "owner can remove partner" on public.wedding_members;
create policy "owner can remove partner"
  on public.wedding_members for delete
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.wedding_workspaces w
      where w.id = wedding_id and w.owner_id = auth.uid()
    )
  );

-- RPC aman untuk bergabung memakai kode undangan (tanpa membuka semua workspace)
create or replace function public.join_wedding_by_code(
  p_code text,
  p_name text default ''
)
returns public.wedding_workspaces
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text := coalesce(auth.jwt() ->> 'email', '');
  v_workspace public.wedding_workspaces;
begin
  if v_user_id is null then
    raise exception 'Harus login terlebih dahulu.';
  end if;

  select * into v_workspace
  from public.wedding_workspaces
  where upper(invite_code) = upper(trim(p_code))
  limit 1;

  if v_workspace.id is null then
    raise exception 'Kode undangan tidak ditemukan.';
  end if;

  insert into public.wedding_members (wedding_id, user_id, name, email, role)
  values (
    v_workspace.id,
    v_user_id,
    coalesce(nullif(trim(p_name), ''), split_part(v_email, '@', 1)),
    v_email,
    case when v_workspace.owner_id = v_user_id then 'Owner' else 'Partner' end
  )
  on conflict (wedding_id, user_id) do nothing;

  return v_workspace;
end;
$$;

revoke all on function public.join_wedding_by_code(text, text) from public, anon;
grant execute on function public.join_wedding_by_code(text, text) to authenticated;

-- Aktifkan Realtime agar perubahan di Device A langsung masuk ke Device B
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'wedding_workspaces'
  ) then
    alter publication supabase_realtime add table public.wedding_workspaces;
  end if;
end $$;
