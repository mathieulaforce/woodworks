-- Richer tracking for stock (materials) and machines/tools (assets).

create type public.material_kind as enum ('board', 'sheet', 'hardware', 'finish', 'other');

alter table public.materials
  add column kind public.material_kind not null default 'other',
  add column thickness_mm numeric check (thickness_mm is null or thickness_mm > 0),
  add column unit_cost numeric check (unit_cost is null or unit_cost >= 0),
  add column notes text;

create type public.asset_condition as enum ('good', 'needs_maintenance', 'broken');

alter table public.assets
  add column brand text,
  add column model text,
  add column condition public.asset_condition not null default 'good',
  add column notes text;

-- A part's material must belong to the same workspace as the part.
create function public.part_material_same_workspace() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.material_id is not null and not exists (
    select 1 from public.materials m
    where m.id = new.material_id and m.workspace_id = new.workspace_id
  ) then
    raise exception 'material belongs to another workspace';
  end if;
  if not exists (
    select 1 from public.projects p
    where p.id = new.project_id and p.workspace_id = new.workspace_id
  ) then
    raise exception 'project belongs to another workspace';
  end if;
  return new;
end;
$$;

create trigger parts_same_workspace
  before insert or update on public.parts
  for each row execute function public.part_material_same_workspace();

create index on public.parts (project_id);
