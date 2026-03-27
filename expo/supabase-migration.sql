-- ============================================
-- Supabase Migration: Auth + Profiles
-- Run this in the Supabase SQL Editor
-- ============================================

-- 1. Create profiles table linked to auth.users
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  username text unique not null,
  first_name text not null,
  last_name text not null,
  email text not null,
  default_instrument text default 'alto_sax',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. Enable Row Level Security
alter table public.profiles enable row level security;

-- 3. RLS Policies

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

drop policy if exists "Anyone can check username availability" on public.profiles;
create policy "Anyone can check username availability"
  on public.profiles for select
  using (true);

-- 4. Auto-update updated_at on profile changes
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists on_profile_updated on public.profiles;
create trigger on_profile_updated
  before update on public.profiles
  for each row execute procedure public.handle_updated_at();

-- 5. Auto-create profile on user signup (trigger)
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, first_name, last_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', ''),
    coalesce(new.raw_user_meta_data->>'first_name', ''),
    coalesce(new.raw_user_meta_data->>'last_name', ''),
    coalesce(new.email, '')
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 6. Songs table (for future cloud sync)
create table if not exists public.songs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  artist text not null default '',
  source_instrument text not null default 'alto_sax',
  lines jsonb not null default '[]'::jsonb,
  folder_ids text[] not null default '{}',
  is_public boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.songs enable row level security;

drop policy if exists "Authenticated users can view all songs" on public.songs;
create policy "Authenticated users can view all songs"
  on public.songs for select
  using (auth.role() = 'authenticated');

drop policy if exists "Users can insert own songs" on public.songs;
create policy "Users can insert own songs"
  on public.songs for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own songs" on public.songs;
create policy "Users can update own songs"
  on public.songs for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own songs" on public.songs;
create policy "Users can delete own songs"
  on public.songs for delete
  using (auth.uid() = user_id);

-- 7. Folders table
create table if not exists public.folders (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  name text not null,
  is_public boolean default false,
  created_at timestamptz default now()
);

alter table public.folders enable row level security;

drop policy if exists "Authenticated users can view all folders" on public.folders;
create policy "Authenticated users can view all folders"
  on public.folders for select
  using (auth.role() = 'authenticated');

drop policy if exists "Users can insert own folders" on public.folders;
create policy "Users can insert own folders"
  on public.folders for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own folders" on public.folders;
create policy "Users can update own folders"
  on public.folders for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own folders" on public.folders;
create policy "Users can delete own folders"
  on public.folders for delete
  using (auth.uid() = user_id);

-- 8. Updated_at triggers for songs and folders
drop trigger if exists on_song_updated on public.songs;
create trigger on_song_updated
  before update on public.songs
  for each row execute procedure public.handle_updated_at();
