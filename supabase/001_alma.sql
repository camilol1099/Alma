begin;
create table public.alma_productos (
 id uuid primary key default gen_random_uuid(),
 nombre text not null check (length(trim(nombre)) between 2 and 90),
 categoria text not null check (categoria in ('Manillas','Pulseras','Anillos','Collares','Aretes')),
 descripcion text not null check (length(trim(descripcion)) between 2 and 1500),
 precio integer check (precio between 1 and 999999999),
 fotos text[] not null check (cardinality(fotos) between 1 and 8),
 opciones text[] not null default '{}' check (cardinality(opciones)<=20),
 publicado boolean not null default false,
 destacado boolean not null default false,
 agotado boolean not null default false,
 creado timestamptz not null default now(),
 revision uuid not null default gen_random_uuid()
);
alter table public.alma_productos enable row level security;
revoke all on public.alma_productos from public,anon,authenticated;
grant select on public.alma_productos to anon,authenticated;
grant insert,update,delete on public.alma_productos to authenticated;
create policy tienda on public.alma_productos for select to anon,authenticated using(publicado);
create policy propietaria on public.alma_productos for all to authenticated using((select auth.uid())='8aa882d6-bc08-4981-8b04-f029a6481217') with check((select auth.uid())='8aa882d6-bc08-4981-8b04-f029a6481217');
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('alma-fotos','alma-fotos',true,3145728,array['image/webp','image/jpeg','image/png']);
create policy alma_gestion_fotos on storage.objects for all to authenticated using (bucket_id='alma-fotos' and (select auth.uid())='8aa882d6-bc08-4981-8b04-f029a6481217') with check (bucket_id='alma-fotos' and (select auth.uid())='8aa882d6-bc08-4981-8b04-f029a6481217');
commit;
