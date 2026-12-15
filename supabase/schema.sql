-- PyRover Akademi — Ücretsiz Supabase (PostgreSQL + RLS) Veritabanı Şeması
-- Kurulum: Supabase Dashboard -> SQL Editor -> New Query bölümüne yapıştırıp çalıştırın.

-- 1. Öğrenci Profilleri Tablosu (Kullanıcı başına 1 kayıt, yalnızca sahibi okuyabilir/güncelleyebilir)
create table if not exists public.student_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'PyRover Öğrencisi'
    check (char_length(display_name) between 1 and 60),
  grade_level text not null default '10. Sınıf'
    check (grade_level in ('9. Sınıf', '10. Sınıf', '11. Sınıf', '12. Sınıf', 'Diğer')),
  avatar_id text not null default 'rover'
    check (avatar_id in ('rover', 'saturn', 'chip', 'compass', 'prism', 'rocket')),
  completed_levels integer[] not null default '{}',
  earned_badges text[] not null default '{}',
  total_xp integer not null default 0
    check (total_xp >= 0 and total_xp <= 20000),
  hints_used_count integer not null default 0
    check (hints_used_count >= 0 and hints_used_count <= 500),
  total_play_seconds integer not null default 0
    check (total_play_seconds >= 0 and total_play_seconds <= 1000000),
  current_level_id integer not null default 1
    check (current_level_id between 1 and 20),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Bölüm Çözümleri Tablosu (Her öğrencinin her seviyedeki en son/en iyi Python kodu)
create table if not exists public.level_solutions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  level_id integer not null check (level_id between 1 and 20),
  code text not null check (char_length(code) <= 4000),
  line_count integer not null default 1 check (line_count between 1 and 200),
  attempts integer not null default 1 check (attempts between 1 and 500),
  used_hint boolean not null default false,
  stars integer not null default 1 check (stars between 1 and 3),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, level_id)
);

create index if not exists idx_level_solutions_user_id
  on public.level_solutions (user_id);

-- 3. Ortak Puan Tablosu (Kişisel veri içermeyen, herkese açık sıralama tablosu)
create table if not exists public.leaderboard (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'PyRover Öğrencisi'
    check (char_length(display_name) between 1 and 60),
  grade_level text not null default '10. Sınıf'
    check (grade_level in ('9. Sınıf', '10. Sınıf', '11. Sınıf', '12. Sınıf', 'Diğer')),
  avatar_id text not null default 'rover'
    check (avatar_id in ('rover', 'saturn', 'chip', 'compass', 'prism', 'rocket')),
  total_xp integer not null default 0
    check (total_xp >= 0 and total_xp <= 20000),
  completed_count integer not null default 0
    check (completed_count between 0 and 20),
  badge_count integer not null default 0
    check (badge_count between 0 and 15),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_leaderboard_total_xp_desc
  on public.leaderboard (total_xp desc);

-- updated_at otomatik güncelleme tetikleyicisi
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_student_profiles_updated_at on public.student_profiles;
create trigger trg_student_profiles_updated_at
  before update on public.student_profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_level_solutions_updated_at on public.level_solutions;
create trigger trg_level_solutions_updated_at
  before update on public.level_solutions
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_leaderboard_updated_at on public.leaderboard;
create trigger trg_leaderboard_updated_at
  before update on public.leaderboard
  for each row execute function public.handle_updated_at();

-- Row Level Security (RLS) Kuralları
alter table public.student_profiles enable row level security;
alter table public.level_solutions enable row level security;
alter table public.leaderboard enable row level security;

-- student_profiles politikaları
drop policy if exists "student_profiles_select_own" on public.student_profiles;
create policy "student_profiles_select_own"
  on public.student_profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "student_profiles_insert_own" on public.student_profiles;
create policy "student_profiles_insert_own"
  on public.student_profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "student_profiles_update_own" on public.student_profiles;
create policy "student_profiles_update_own"
  on public.student_profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- level_solutions politikaları
drop policy if exists "level_solutions_select_own" on public.level_solutions;
create policy "level_solutions_select_own"
  on public.level_solutions for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "level_solutions_insert_own" on public.level_solutions;
create policy "level_solutions_insert_own"
  on public.level_solutions for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "level_solutions_update_own" on public.level_solutions;
create policy "level_solutions_update_own"
  on public.level_solutions for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "level_solutions_delete_own" on public.level_solutions;
create policy "level_solutions_delete_own"
  on public.level_solutions for delete
  to authenticated
  using (auth.uid() = user_id);

-- leaderboard politikaları (herkese açık salt okunur, sadece kendi kaydını yazabilir)
drop policy if exists "leaderboard_select_public" on public.leaderboard;
create policy "leaderboard_select_public"
  on public.leaderboard for select
  to anon, authenticated
  using (total_xp >= 0);

drop policy if exists "leaderboard_insert_own" on public.leaderboard;
create policy "leaderboard_insert_own"
  on public.leaderboard for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "leaderboard_update_own" on public.leaderboard;
create policy "leaderboard_update_own"
  on public.leaderboard for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Tablo ve sequence erişim izinleri
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.student_profiles to authenticated;
grant select, insert, update, delete on public.level_solutions to authenticated;
grant select on public.leaderboard to anon, authenticated;
grant insert, update on public.leaderboard to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- PostgREST şema önbelleğini anında yenile
notify pgrst, 'reload schema';


