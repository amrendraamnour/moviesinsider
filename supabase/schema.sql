-- ============================================================================
-- Movie Insider - Supabase Database Schema (Idempotent / Safe to Re-run)
-- Run this in your Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. Profiles table (extends auth.users with role-based access control & bio details)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  avatar_url text,
  bio text not null default '',
  website_url text not null default '',
  twitter_handle text not null default '',
  location text not null default '',
  role text not null default 'user' check (role in ('user', 'editor', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Add new profile columns safely if table already existed
alter table public.profiles add column if not exists bio text not null default '';
alter table public.profiles add column if not exists website_url text not null default '';
alter table public.profiles add column if not exists twitter_handle text not null default '';
alter table public.profiles add column if not exists location text not null default '';

alter table public.profiles enable row level security;

-- Helper function to check current user's role without infinite RLS recursion
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Profiles policies
drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Profiles are viewable by everyone"
  on public.profiles for select
  using (true);

drop policy if exists "Users can update own non-role profile fields" on public.profiles;
create policy "Users can update own non-role profile fields"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

drop policy if exists "Admins can update any profile" on public.profiles;
create policy "Admins can update any profile"
  on public.profiles for update
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- Auto-create profile when a new user registers via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_count integer;
  assigned_role text;
begin
  select count(*) into user_count from public.profiles;
  -- First registered user becomes admin automatically; subsequent users default to 'user'
  if user_count = 0 then
    assigned_role := 'admin';
  else
    assigned_role := 'user';
  end if;

  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    assigned_role
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Categories table (manageable blog categories)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text not null default '',
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;

drop policy if exists "Categories are viewable by everyone" on public.categories;
create policy "Categories are viewable by everyone"
  on public.categories for select
  using (true);

drop policy if exists "Editors and admins can manage categories" on public.categories;
create policy "Editors and admins can manage categories"
  on public.categories for all
  using (public.current_user_role() in ('admin', 'editor'))
  with check (public.current_user_role() in ('admin', 'editor'));

insert into public.categories (name, slug, description)
values
  ('News', 'news', 'Latest film and streaming industry news'),
  ('Reviews', 'reviews', 'In-depth movie and series reviews'),
  ('Features', 'features', 'Editorial deep dives and filmmaker spotlights'),
  ('Trailers', 'trailers', 'New trailer breakdowns and first looks'),
  ('Analysis', 'analysis', 'Cinematography, sound, and storytelling analysis'),
  ('Interviews', 'interviews', 'Conversations with directors, cast, and crew'),
  ('Box Office', 'box-office', 'Weekend box office numbers and trends')
on conflict (slug) do nothing;

-- 3. Posts table (structured block-based posts + per-post SEO metadata)
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text not null default '',
  excerpt text not null default '',
  cover_image_url text,
  cover_image_caption text,
  content_blocks jsonb not null default '[]'::jsonb,
  category text not null default 'News',
  tags text[] not null default '{}',
  meta_title text not null default '',
  meta_description text not null default '',
  meta_keywords text[] not null default '{}',
  canonical_url text not null default '',
  og_image_url text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  reading_time_minutes integer not null default 3,
  author_id uuid references public.profiles(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Add SEO columns safely if posts table already existed
alter table public.posts add column if not exists meta_title text not null default '';
alter table public.posts add column if not exists meta_description text not null default '';
alter table public.posts add column if not exists meta_keywords text[] not null default '{}';
alter table public.posts add column if not exists canonical_url text not null default '';
alter table public.posts add column if not exists og_image_url text not null default '';

create index if not exists posts_slug_idx on public.posts(slug);
create index if not exists posts_status_published_idx on public.posts(status, published_at desc);
create index if not exists posts_category_idx on public.posts(category);

alter table public.posts enable row level security;

-- Posts policies
drop policy if exists "Published posts are viewable by everyone" on public.posts;
create policy "Published posts are viewable by everyone"
  on public.posts for select
  using (
    status = 'published'
    or public.current_user_role() in ('admin', 'editor')
    or auth.uid() = author_id
  );

drop policy if exists "Editors and admins can insert posts" on public.posts;
create policy "Editors and admins can insert posts"
  on public.posts for insert
  with check (public.current_user_role() in ('admin', 'editor'));

drop policy if exists "Editors and admins can update posts" on public.posts;
create policy "Editors and admins can update posts"
  on public.posts for update
  using (public.current_user_role() in ('admin', 'editor'))
  with check (public.current_user_role() in ('admin', 'editor'));

drop policy if exists "Editors and admins can delete posts" on public.posts;
create policy "Editors and admins can delete posts"
  on public.posts for delete
  using (public.current_user_role() in ('admin', 'editor'));

-- Auto-update updated_at timestamp
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists posts_updated_at on public.posts;
create trigger posts_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

-- 4. Storage bucket for post images & media
insert into storage.buckets (id, name, public)
values ('post-images', 'post-images', true)
on conflict (id) do nothing;

drop policy if exists "Public can view post images" on storage.objects;
create policy "Public can view post images"
  on storage.objects for select
  using (bucket_id = 'post-images');

drop policy if exists "Authenticated users can upload post images" on storage.objects;
create policy "Authenticated users can upload post images"
  on storage.objects for insert
  with check (
    bucket_id = 'post-images'
    and auth.uid() is not null
  );

drop policy if exists "Editors and admins can delete post images" on storage.objects;
create policy "Editors and admins can delete post images"
  on storage.objects for delete
  using (
    bucket_id = 'post-images'
    and public.current_user_role() in ('admin', 'editor')
  );

-- 5. AdSense Global Settings & Dynamic Ad Placements
create table if not exists public.ad_settings (
  id text primary key default 'default',
  adsense_client_id text not null default '',
  auto_ads_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.ad_settings enable row level security;

drop policy if exists "Ad settings are viewable by everyone" on public.ad_settings;
create policy "Ad settings are viewable by everyone"
  on public.ad_settings for select
  using (true);

drop policy if exists "Admins and editors can manage ad settings" on public.ad_settings;
create policy "Admins and editors can manage ad settings"
  on public.ad_settings for all
  using (public.current_user_role() in ('admin', 'editor'))
  with check (public.current_user_role() in ('admin', 'editor'));

insert into public.ad_settings (id, adsense_client_id, auto_ads_enabled)
values ('default', '', false)
on conflict (id) do nothing;

create table if not exists public.ads (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  ad_type text not null default 'adsense' check (ad_type in ('adsense', 'custom')),
  adsense_slot_id text not null default '',
  ad_format text not null default 'auto' check (ad_format in ('auto', 'in-article', 'fluid', 'rectangle', 'horizontal', 'vertical')),
  image_url text not null default '',
  target_url text not null default '',
  placement text not null default 'within_post' check (placement in ('header', 'inline', 'within_post', 'sidebar', 'footer')),
  target_pages text[] not null default '{all}',
  max_per_page integer not null default 1,
  insert_after_block integer not null default 2,
  is_active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safely upgrade existing ads table if it already existed
alter table public.ads add column if not exists ad_type text not null default 'custom';
alter table public.ads add column if not exists adsense_slot_id text not null default '';
alter table public.ads add column if not exists ad_format text not null default 'auto';
alter table public.ads add column if not exists target_pages text[] not null default '{all}';
alter table public.ads add column if not exists max_per_page integer not null default 1;
alter table public.ads add column if not exists insert_after_block integer not null default 2;
alter table public.ads drop constraint if exists ads_placement_check;
alter table public.ads add constraint ads_placement_check check (placement in ('header', 'inline', 'within_post', 'sidebar', 'footer'));

alter table public.ads enable row level security;

drop policy if exists "Active ads are viewable by everyone" on public.ads;
create policy "Active ads are viewable by everyone"
  on public.ads for select
  using (
    is_active = true
    or public.current_user_role() in ('admin', 'editor')
  );

drop policy if exists "Editors and admins can manage ads" on public.ads;
create policy "Editors and admins can manage ads"
  on public.ads for all
  using (public.current_user_role() in ('admin', 'editor'))
  with check (public.current_user_role() in ('admin', 'editor'));

drop trigger if exists ads_updated_at on public.ads;
create trigger ads_updated_at
  before update on public.ads
  for each row execute function public.set_updated_at();

-- Reload PostgREST schema cache immediately
notify pgrst, 'reload schema';



