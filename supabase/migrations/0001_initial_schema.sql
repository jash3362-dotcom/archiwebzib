-- ARCHIWEBZIB v1.1 — complete initial Supabase schema
-- Fresh-project migration. Run once in a NEW Supabase project after review.
-- This is a replacement for the previous 0001_initial_schema.sql, not an incremental patch.

create extension if not exists pgcrypto;

-- Roles are assigned only through trusted app_metadata by a project owner.
create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'platform_role') = 'admin', false);
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 80),
  country text not null check (char_length(country) between 2 and 80),
  discipline text not null check (char_length(discipline) between 2 and 80),
  bio text check (bio is null or char_length(bio) <= 500),
  languages text[] not null default '{}',
  portfolio_url text check (portfolio_url is null or portfolio_url ~ '^https?://'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Private verification queue. Evidence files belong in a private bucket.
create table if not exists public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  member_type text not null check (member_type in ('student','graduate','employed_professional','independent_professional','educator_researcher')),
  evidence_type text not null check (char_length(evidence_type) between 2 and 80),
  evidence_object_path text,
  status text not null default 'pending' check (status in ('pending','approved','rejected','needs_information')),
  reviewer_id uuid references auth.users(id),
  reviewer_note text check (reviewer_note is null or char_length(reviewer_note) <= 1000),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique (user_id, id)
);

create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 100),
  category text not null check (char_length(category) between 2 and 80),
  created_at timestamptz not null default now()
);

create table if not exists public.skill_listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  skill_id uuid references public.skills(id),
  skill_name text not null check (char_length(skill_name) between 2 and 100),
  skill_type text not null check (skill_type in ('teach','learn')),
  level text not null default 'Beginner' check (level in ('Beginner','Intermediate','Advanced','Expert')),
  details text check (details is null or char_length(details) <= 500),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.exchange_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  target_skill_id uuid not null references public.skill_listings(id),
  message text not null check (char_length(message) between 10 and 1500),
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled','completed','disputed')),
  agreed_objective text check (agreed_objective is null or char_length(agreed_objective) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> recipient_id)
);

create table if not exists public.exchange_sessions (
  id uuid primary key default gen_random_uuid(),
  exchange_id uuid not null references public.exchange_requests(id) on delete cascade,
  created_by uuid not null references public.profiles(id),
  starts_at timestamptz,
  duration_minutes integer check (duration_minutes is null or duration_minutes between 15 and 240),
  objective text not null check (char_length(objective) between 5 and 500),
  status text not null default 'proposed' check (status in ('proposed','confirmed','completed','cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  exchange_id uuid not null references public.exchange_requests(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  feedback text check (feedback is null or char_length(feedback) <= 1000),
  created_at timestamptz not null default now(),
  unique (exchange_id, author_id),
  check (author_id <> subject_id)
);

create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table if not exists public.member_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_user_id uuid references public.profiles(id) on delete set null,
  exchange_id uuid references public.exchange_requests(id) on delete set null,
  category text not null check (category in ('harassment','impersonation','spam','intellectual_property','safety','other')),
  description text not null check (char_length(description) between 20 and 3000),
  status text not null default 'open' check (status in ('open','under_review','resolved','dismissed')),
  created_at timestamptz not null default now()
);

create table if not exists public.audit_events (
  id bigint generated always as identity primary key,
  actor_id uuid,
  event_type text not null,
  target_table text not null,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- SECURITY DEFINER helper permits verification checks without exposing the private queue.
create or replace function public.is_verified_member(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.verification_requests v
    where v.user_id = target_user_id and v.status = 'approved'
  );
$$;
revoke all on function public.is_verified_member(uuid) from public, anon;
grant execute on function public.is_verified_member(uuid) to authenticated;

-- Checks blocks in either direction without exposing another member's block list.
create or replace function public.users_are_blocked(user_a uuid, user_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_blocks b
    where (b.blocker_id = user_a and b.blocked_id = user_b)
       or (b.blocker_id = user_b and b.blocked_id = user_a)
  );
$$;
revoke all on function public.users_are_blocked(uuid, uuid) from public, anon;
grant execute on function public.users_are_blocked(uuid, uuid) to authenticated;

-- Public view exposes only explicitly public profile fields.
create or replace view public.public_profiles
with (security_invoker = true)
as
select p.id, p.display_name, p.country, p.discipline, p.bio, p.languages,
       p.portfolio_url, p.created_at,
       public.is_verified_member(p.id) as is_verified
from public.profiles p
where public.is_verified_member(p.id);

create or replace view public.public_skill_listings
with (security_invoker = true)
as
select l.id, l.owner_id, l.skill_id, l.skill_name, l.skill_type, l.level,
       l.details, l.created_at,
       p.display_name, p.country, p.discipline, p.languages,
       public.is_verified_member(p.id) as owner_is_verified
from public.skill_listings l
join public.profiles p on p.id = l.owner_id
where l.is_active = true and public.is_verified_member(p.id);

grant select on public.public_profiles to authenticated;
grant select on public.public_skill_listings to authenticated;

-- Updated timestamp helper.
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
drop trigger if exists skill_listings_updated_at on public.skill_listings;
create trigger skill_listings_updated_at before update on public.skill_listings
for each row execute function public.set_updated_at();
drop trigger if exists exchange_requests_updated_at on public.exchange_requests;
create trigger exchange_requests_updated_at before update on public.exchange_requests
for each row execute function public.set_updated_at();

-- Foreign-key and common-filter indexes.
create index if not exists verification_requests_user_status_idx on public.verification_requests (user_id, status);
create index if not exists skill_listings_owner_active_idx on public.skill_listings (owner_id, is_active);
create index if not exists skill_listings_skill_type_idx on public.skill_listings (skill_id, skill_type);
create index if not exists exchange_requests_requester_created_idx on public.exchange_requests (requester_id, created_at desc);
create index if not exists exchange_requests_recipient_created_idx on public.exchange_requests (recipient_id, created_at desc);
create index if not exists exchange_sessions_exchange_idx on public.exchange_sessions (exchange_id);
create index if not exists reviews_subject_created_idx on public.reviews (subject_id, created_at desc);
create index if not exists member_reports_status_created_idx on public.member_reports (status, created_at desc);
create index if not exists user_blocks_blocked_idx on public.user_blocks (blocked_id);

-- Prevent members from changing another person's identity or verification state.
alter table public.profiles enable row level security;
alter table public.verification_requests enable row level security;
alter table public.skills enable row level security;
alter table public.skill_listings enable row level security;
alter table public.exchange_requests enable row level security;
alter table public.exchange_sessions enable row level security;
alter table public.reviews enable row level security;
alter table public.user_blocks enable row level security;
alter table public.member_reports enable row level security;
alter table public.audit_events enable row level security;

-- Profiles: public profile data only; a user edits only their own row.
create policy "Verified members read verified profiles; users read own profile"
on public.profiles for select to authenticated
using (
  id = auth.uid()
  or (
    public.is_verified_member(auth.uid())
    and public.is_verified_member(id)
  )
);
create policy "Users create own profile"
on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "Users update own profile"
on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Verification: users can submit and view their own request; only admin can review.
create policy "Users view own verification"
on public.verification_requests for select to authenticated
using (user_id = auth.uid() or public.is_platform_admin());
create policy "Users submit own verification"
on public.verification_requests for insert to authenticated
with check (user_id = auth.uid() and status = 'pending' and reviewer_id is null and reviewed_at is null);
create policy "Admins manage verification"
on public.verification_requests for all to authenticated
using (public.is_platform_admin()) with check (public.is_platform_admin());

-- Skills catalogue: authenticated members can read; only admin can curate.
create policy "Authenticated read skills"
on public.skills for select to authenticated using (true);
create policy "Admins manage skills"
on public.skills for all to authenticated
using (public.is_platform_admin()) with check (public.is_platform_admin());

-- Listings: only verified members can publish. The existence check reads private verification table.
create policy "Verified members read active listings"
on public.skill_listings for select to authenticated
using (
  (is_active = true and public.is_verified_member(owner_id) and public.is_verified_member(auth.uid()))
  or owner_id = auth.uid()
  or public.is_platform_admin()
);
create policy "Verified members create own listings"
on public.skill_listings for insert to authenticated
with check (
  owner_id = auth.uid()
  and public.is_verified_member(auth.uid())
);
create policy "Owners update own listings"
on public.skill_listings for update to authenticated
using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "Owners delete own listings"
on public.skill_listings for delete to authenticated using (owner_id = auth.uid());

-- Exchange requests: only the two participants can see them.
create policy "Participants read exchange requests"
on public.exchange_requests for select to authenticated
using (requester_id = auth.uid() or recipient_id = auth.uid() or public.is_platform_admin());
create policy "Verified members create exchange requests"
on public.exchange_requests for insert to authenticated
with check (
  requester_id = auth.uid()
  and requester_id <> recipient_id
  and public.is_verified_member(auth.uid())
  and public.is_verified_member(recipient_id)
  and not public.users_are_blocked(requester_id, recipient_id)
  and exists (select 1 from public.skill_listings l where l.id = target_skill_id and l.owner_id = recipient_id and l.is_active = true)
);
-- Exchange state changes are deliberately admin/server-mediated in v1.
-- Add narrowly scoped RPCs/Edge Functions for accept/decline/complete after transition tests.
create policy "Admins update exchange requests"
on public.exchange_requests for update to authenticated
using (public.is_platform_admin())
with check (public.is_platform_admin());

-- Sessions are visible only to exchange participants.
create policy "Participants read sessions"
on public.exchange_sessions for select to authenticated
using (exists (
  select 1 from public.exchange_requests e
  where e.id = exchange_id and (e.requester_id = auth.uid() or e.recipient_id = auth.uid())
));
create policy "Participants create sessions"
on public.exchange_sessions for insert to authenticated
with check (
  created_by = auth.uid()
  and exists (
    select 1 from public.exchange_requests e
    where e.id = exchange_id and e.status = 'accepted'
      and (e.requester_id = auth.uid() or e.recipient_id = auth.uid())
      and not public.users_are_blocked(e.requester_id, e.recipient_id)
  )
);
create policy "Admins update sessions"
on public.exchange_sessions for update to authenticated
using (public.is_platform_admin())
with check (public.is_platform_admin());

-- Reviews: participants can read; only participants can review a completed exchange.
create policy "Exchange participants read reviews"
on public.reviews for select to authenticated
using (
  author_id = auth.uid()
  or subject_id = auth.uid()
  or public.is_platform_admin()
);
create policy "Participants review completed exchanges"
on public.reviews for insert to authenticated
with check (
  author_id = auth.uid()
  and exists (
    select 1 from public.exchange_requests e
    where e.id = exchange_id and e.status = 'completed'
      and (e.requester_id = auth.uid() or e.recipient_id = auth.uid())
      and (e.requester_id = subject_id or e.recipient_id = subject_id)
      and subject_id <> auth.uid()
  )
);

-- Blocks: users manage their own block list.
create policy "Users view own blocks"
on public.user_blocks for select to authenticated using (blocker_id = auth.uid());
create policy "Users block others"
on public.user_blocks for insert to authenticated with check (blocker_id = auth.uid());
create policy "Users unblock others"
on public.user_blocks for delete to authenticated using (blocker_id = auth.uid());

-- Reports: submitter can create open reports and view own report; admins can review all.
create policy "Users submit reports"
on public.member_reports for insert to authenticated
with check (
  reporter_id = auth.uid()
  and status = 'open'
  and (reported_user_id is null or reported_user_id <> auth.uid())
  and (reported_user_id is not null or exchange_id is not null)
);
create policy "Users view own reports"
on public.member_reports for select to authenticated using (reporter_id = auth.uid() or public.is_platform_admin());
create policy "Admins update reports"
on public.member_reports for update to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());

-- Audit log is admin-only; populate via trusted server-side functions in production.
create policy "Admins read audit events"
on public.audit_events for select to authenticated using (public.is_platform_admin());

-- Private bucket for verification evidence. Upload path must begin with the member UUID.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('verification-private', 'verification-private', false, 5242880,
        array['application/pdf','image/jpeg','image/png'])
on conflict (id) do nothing;

create policy "Members upload own verification evidence"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'verification-private'
  and (storage.foldername(name))[1] = auth.uid()::text
);
create policy "Members cannot read verification evidence"
on storage.objects for select to authenticated
using (bucket_id = 'verification-private' and public.is_platform_admin());
create policy "Admins manage verification evidence"
on storage.objects for delete to authenticated
using (bucket_id = 'verification-private' and public.is_platform_admin());

-- IMPORTANT:
-- 1) Do not expose service_role keys in frontend code.
-- 2) Configure platform_role=admin only through trusted Supabase Auth app_metadata.
-- 3) Before production, add server-side state-transition validation for exchanges,
--    reviewer assignment, report moderation and audit-event insertion.
-- 4) Do not store government ID numbers or unnecessary sensitive data.
-- 5) Configure Auth email confirmation, redirect URLs, rate limits and SMTP.
-- 6) Add tested server-side RPCs/Edge Functions before enabling exchange status changes.
-- 7) Review Storage policies and test with separate unverified, verified and admin accounts.


