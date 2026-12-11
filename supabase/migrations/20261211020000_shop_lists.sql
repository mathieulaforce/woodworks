-- What the shop app works from: a project's todo list, quick measurements,
-- and a shopping list.

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces on delete cascade,
  project_id uuid not null references public.projects on delete cascade,
  title text not null,
  done boolean not null default false,
  position int not null default 0,
  -- The machine this step needs, e.g. the school CNC.
  asset_id uuid references public.assets on delete set null,
  created_at timestamptz not null default now()
);

create table public.measurements (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces on delete cascade,
  project_id uuid not null references public.projects on delete cascade,
  label text not null,
  value_mm numeric not null check (value_mm > 0),
  created_at timestamptz not null default now()
);

create table public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces on delete cascade,
  -- Optional: items can be for the shop in general.
  project_id uuid references public.projects on delete cascade,
  material_id uuid references public.materials on delete set null,
  name text not null,
  quantity numeric not null default 1 check (quantity > 0),
  unit text not null default 'pcs',
  bought boolean not null default false,
  created_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['tasks', 'measurements', 'shopping_items'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "workspace members" on public.%I for all
         using (public.is_member(workspace_id))
         with check (public.is_member(workspace_id))', t);
    execute format('create index on public.%I (workspace_id)', t);
  end loop;
end $$;

create index on public.tasks (project_id, position);
create index on public.measurements (project_id, created_at);
