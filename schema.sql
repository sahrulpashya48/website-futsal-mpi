-- FUTSAL MPI: jalankan di Supabase SQL Editor.
-- Catatan: proyek lama sudah memiliki tabel profiles dengan kolom id dan role.
-- Pastikan akun admin yang sudah dibuat memiliki profiles.id = auth.users.id dan role = 'admin'.

create extension if not exists pgcrypto;

create or replace function public.is_futsal_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  number integer,
  position text,
  generation text,
  photo_url text,
  bio text,
  created_at timestamptz default now()
);
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  opponent text not null,
  competition text,
  match_date timestamptz,
  venue text,
  our_score integer,
  opponent_score integer,
  status text default 'Akan datang',
  created_at timestamptz default now()
);
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  event text,
  year integer,
  description text,
  image_url text,
  created_at timestamptz default now()
);
create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique,
  excerpt text,
  content text,
  cover_url text,
  published boolean default false,
  created_at timestamptz default now()
);
create table if not exists public.gallery (
  id uuid primary key default gen_random_uuid(),
  title text,
  image_url text not null,
  caption text,
  created_at timestamptz default now()
);

alter table public.players enable row level security;
alter table public.matches enable row level security;
alter table public.achievements enable row level security;
alter table public.news enable row level security;
alter table public.gallery enable row level security;

-- Publik boleh membaca daftar tim, pertandingan, prestasi, dan galeri.
-- Berita hanya bisa dibaca publik jika published = true.
do $$
declare t text;
begin
  foreach t in array array['players','matches','achievements','gallery'] loop
    execute format('drop policy if exists "Public read %1$s" on public.%1$I',t);
    execute format('create policy "Public read %1$s" on public.%1$I for select using (true)',t);
    execute format('drop policy if exists "Admin manage %1$s" on public.%1$I',t);
    execute format('create policy "Admin manage %1$s" on public.%1$I for all using (public.is_futsal_admin()) with check (public.is_futsal_admin())',t);
  end loop;
end $$;

drop policy if exists "Public read published news" on public.news;
create policy "Public read published news" on public.news for select using (published = true or public.is_futsal_admin());
drop policy if exists "Admin manage news" on public.news;
create policy "Admin manage news" on public.news for all using (public.is_futsal_admin()) with check (public.is_futsal_admin());

-- Bucket foto untuk upload dari dashboard admin.
insert into storage.buckets (id, name, public)
values ('futsal-media','futsal-media',true)
on conflict (id) do update set public = true;

drop policy if exists "Public view futsal media" on storage.objects;
create policy "Public view futsal media" on storage.objects for select
using (bucket_id = 'futsal-media');

drop policy if exists "Admin upload futsal media" on storage.objects;
create policy "Admin upload futsal media" on storage.objects for insert
with check (bucket_id = 'futsal-media' and public.is_futsal_admin());

drop policy if exists "Admin update futsal media" on storage.objects;
create policy "Admin update futsal media" on storage.objects for update
using (bucket_id = 'futsal-media' and public.is_futsal_admin())
with check (bucket_id = 'futsal-media' and public.is_futsal_admin());

drop policy if exists "Admin delete futsal media" on storage.objects;
create policy "Admin delete futsal media" on storage.objects for delete
using (bucket_id = 'futsal-media' and public.is_futsal_admin());
