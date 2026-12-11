-- Progress photos per project. Files live in the private "photos" storage
-- bucket under <workspace_id>/<project_id>/<uuid>.jpg; this table holds the
-- metadata and is what the apps list.

create table public.project_photos (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces on delete cascade,
  project_id uuid not null references public.projects on delete cascade,
  storage_path text not null unique,
  caption text,
  taken_at timestamptz not null default now()
);

alter table public.project_photos enable row level security;
create policy "workspace members" on public.project_photos for all
  using (public.is_member(workspace_id))
  with check (public.is_member(workspace_id));
create index on public.project_photos (workspace_id);
create index on public.project_photos (project_id, taken_at);

-- Storage: private bucket, images only, 10 MB max (the apps shrink photos first).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- The first path segment is the workspace id; only its members may touch the file.
create function public.photo_workspace(path text) returns uuid
language sql immutable set search_path = '' as $$
  select case
    when split_part(path, '/', 1) ~ '^[0-9a-f-]{36}$' then split_part(path, '/', 1)::uuid
  end;
$$;

create policy "workspace members read photos" on storage.objects for select
  using (bucket_id = 'photos' and public.is_member(public.photo_workspace(name)));
create policy "workspace members upload photos" on storage.objects for insert
  with check (bucket_id = 'photos' and public.is_member(public.photo_workspace(name)));
create policy "workspace members delete photos" on storage.objects for delete
  using (bucket_id = 'photos' and public.is_member(public.photo_workspace(name)));
