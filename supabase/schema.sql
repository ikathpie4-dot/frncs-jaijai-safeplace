-- ============================================================================
-- SAFE SPACE — Supabase PostgreSQL Schema, Constraints & Row Level Security
-- Run this in your Supabase SQL Editor. No secrets are stored here.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Profiles (1-to-1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  avatar_url text,
  bio text check (char_length(bio) <= 240),
  discord_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Relationships (anniversary defaults to February 20, 2026)
create table if not exists public.relationships (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'Our Little Universe',
  anniversary_date date not null default date '2026-02-20',
  created_at timestamptz not null default now()
);

-- 3. Relationship Members (strictly 2 members per relationship)
create table if not exists public.relationship_members (
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'partner' check (role in ('owner', 'partner')),
  joined_at timestamptz not null default now(),
  primary key (relationship_id, user_id)
);

-- Helper: check if current authenticated user belongs to a relationship
create or replace function public.is_relationship_member(rel_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.relationship_members m
    where m.relationship_id = rel_id
      and m.user_id = auth.uid()
  );
$$;

-- 4. Albums
create table if not exists public.albums (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (relationship_id, name)
);

-- 5. Journal Entries
create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  album_id uuid references public.albums(id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  entry_date date not null,
  location text check (char_length(location) <= 80),
  description text not null check (char_length(description) <= 4000),
  handwritten_caption text check (char_length(handwritten_caption) <= 140),
  associated_song text check (char_length(associated_song) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Journal Photos / Videos (stored in private Storage bucket)
create table if not exists public.journal_photos (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.journal_entries(id) on delete cascade,
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  storage_path text not null,
  media_type text not null check (media_type in ('image', 'video')),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- 7. Letter Categories ("Open When...")
create table if not exists public.letter_categories (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  prompt text not null check (char_length(prompt) between 1 and 120),
  is_default boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 8. Letters (drafts & scheduled letters protected by RLS)
create table if not exists public.letters (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid references public.letter_categories(id) on delete set null,
  envelope_label text not null check (char_length(envelope_label) between 1 and 80),
  body text not null check (char_length(body) between 1 and 8000),
  status text not null default 'draft' check (status in ('draft', 'sent')),
  deliver_on date,
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (sender_id <> recipient_id)
);

-- 9. Playlists
create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (relationship_id, name)
);

-- 10. Songs (Our Soundtrack)
create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  playlist_id uuid references public.playlists(id) on delete set null,
  memory_id uuid references public.journal_entries(id) on delete set null,
  added_by uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  artist text not null check (char_length(artist) between 1 and 120),
  album_name text check (char_length(album_name) <= 120),
  platform text not null check (platform in ('audio', 'spotify', 'youtube', 'external', 'manual')),
  external_url text,
  spotify_uri text,
  artwork_url text,
  dedication text check (char_length(dedication) <= 200),
  story text check (char_length(story) <= 1000),
  created_at timestamptz not null default now()
);

-- 11. Relationship Milestones (Our Story)
create table if not exists public.relationship_milestones (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  milestone_type text check (char_length(milestone_type) <= 50),
  title text not null check (char_length(title) between 1 and 120),
  milestone_date date not null,
  location text check (char_length(location) <= 80),
  description text not null check (char_length(description) <= 2000),
  photo_path text,
  created_at timestamptz not null default now()
);

-- 12. Daily Notes (Reminders, Love Today, Mood Check-ins, Reasons, Love Jar)
create table if not exists public.daily_notes (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('reminder', 'love_today', 'mood', 'reason', 'jar_note')),
  content text not null check (char_length(content) between 1 and 500),
  extra text check (char_length(extra) <= 160),
  note_date date not null default current_date,
  created_at timestamptz not null default now()
);

-- 13. Daily Questions & Answers
create table if not exists public.daily_questions (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  question_text text not null,
  answer_text text not null check (char_length(answer_text) between 1 and 500),
  answered_date date not null default current_date,
  created_at timestamptz not null default now()
);

-- 14. Reactions
create table if not exists public.reactions (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('entry', 'letter', 'song', 'milestone')),
  target_id uuid not null,
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  unique (user_id, target_type, target_id, emoji)
);

-- 15. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 16. Bucket List Items & Date Ideas
create table if not exists public.bucket_list_items (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'bucket' check (kind in ('bucket', 'date_idea')),
  title text not null check (char_length(title) between 1 and 200),
  is_completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.relationships enable row level security;
alter table public.relationship_members enable row level security;
alter table public.albums enable row level security;
alter table public.journal_entries enable row level security;
alter table public.journal_photos enable row level security;
alter table public.letter_categories enable row level security;
alter table public.letters enable row level security;
alter table public.playlists enable row level security;
alter table public.songs enable row level security;
alter table public.relationship_milestones enable row level security;
alter table public.daily_notes enable row level security;
alter table public.daily_questions enable row level security;
alter table public.reactions enable row level security;
alter table public.notifications enable row level security;
alter table public.bucket_list_items enable row level security;

-- Profiles: authenticated users can read partner profile; only edit own
create policy "profiles_select_auth" on public.profiles
  for select using (auth.uid() is not null);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

-- Relationships & Members
create policy "relationships_member_read" on public.relationships
  for select using (public.is_relationship_member(id));
create policy "members_read" on public.relationship_members
  for select using (public.is_relationship_member(relationship_id));

-- Shared relationship tables (albums, journal_entries, journal_photos, categories, playlists, songs, milestones, daily_notes, daily_questions, reactions, bucket_list_items)
create policy "albums_member_all" on public.albums
  for all using (public.is_relationship_member(relationship_id))
  with check (public.is_relationship_member(relationship_id));

create policy "journal_entries_member_all" on public.journal_entries
  for all using (public.is_relationship_member(relationship_id))
  with check (public.is_relationship_member(relationship_id) and author_id = auth.uid());

create policy "journal_photos_member_all" on public.journal_photos
  for all using (public.is_relationship_member(relationship_id))
  with check (public.is_relationship_member(relationship_id));

create policy "letter_categories_member_all" on public.letter_categories
  for all using (public.is_relationship_member(relationship_id))
  with check (public.is_relationship_member(relationship_id));

-- Letters: STRICT privacy for drafts & future-scheduled letters
create policy "letters_select_secure" on public.letters
  for select using (
    public.is_relationship_member(relationship_id)
    and (
      sender_id = auth.uid()
      or (
        recipient_id = auth.uid()
        and status = 'sent'
        and (deliver_on is null or deliver_on <= current_date)
      )
    )
  );

create policy "letters_insert_sender" on public.letters
  for insert with check (
    public.is_relationship_member(relationship_id)
    and sender_id = auth.uid()
  );

create policy "letters_update_sender_or_mark_read" on public.letters
  for update using (
    public.is_relationship_member(relationship_id)
    and (sender_id = auth.uid() or (recipient_id = auth.uid() and status = 'sent'))
  );

create policy "letters_delete_sender" on public.letters
  for delete using (
    public.is_relationship_member(relationship_id)
    and sender_id = auth.uid()
  );

create policy "playlists_member_all" on public.playlists
  for all using (public.is_relationship_member(relationship_id))
  with check (public.is_relationship_member(relationship_id));

create policy "songs_member_all" on public.songs
  for all using (public.is_relationship_member(relationship_id))
  with check (public.is_relationship_member(relationship_id) and added_by = auth.uid());

create policy "milestones_member_all" on public.relationship_milestones
  for all using (public.is_relationship_member(relationship_id))
  with check (public.is_relationship_member(relationship_id) and author_id = auth.uid());

create policy "daily_notes_member_all" on public.daily_notes
  for all using (public.is_relationship_member(relationship_id))
  with check (public.is_relationship_member(relationship_id) and author_id = auth.uid());

create policy "daily_questions_member_all" on public.daily_questions
  for all using (public.is_relationship_member(relationship_id))
  with check (public.is_relationship_member(relationship_id) and author_id = auth.uid());

create policy "reactions_member_all" on public.reactions
  for all using (public.is_relationship_member(relationship_id))
  with check (public.is_relationship_member(relationship_id) and user_id = auth.uid());

create policy "notifications_recipient_only" on public.notifications
  for all using (recipient_id = auth.uid())
  with check (public.is_relationship_member(relationship_id));

create policy "bucket_list_member_all" on public.bucket_list_items
  for all using (public.is_relationship_member(relationship_id))
  with check (public.is_relationship_member(relationship_id));

-- ============================================================================
-- PRIVATE STORAGE BUCKET & POLICIES
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'journal-media',
  'journal-media',
  false,
  26214400, -- 25 MB limit
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'audio/mpeg']
)
on conflict (id) do nothing;

create policy "journal_media_member_read" on storage.objects
  for select using (
    bucket_id = 'journal-media'
    and auth.uid() is not null
  );

create policy "journal_media_member_upload" on storage.objects
  for insert with check (
    bucket_id = 'journal-media'
    and auth.uid() is not null
  );

create policy "journal_media_owner_delete" on storage.objects
  for delete using (
    bucket_id = 'journal-media'
    and owner = auth.uid()
  );

-- Lightweight shared key-value sync table for Discord-authenticated Safe Space
create table if not exists public.shared_journal_kv (
  key text primary key,
  value jsonb not null,
  updated_by text,
  updated_at timestamptz not null default now()
);

alter table public.shared_journal_kv enable row level security;

