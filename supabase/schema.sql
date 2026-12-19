-- Kashmiina MVP database setup.
-- Run this once in Supabase SQL Editor. Existing profiles table is reused.

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  artisan_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null,
  wage numeric(10,2) not null check (wage > 0),
  deadline date,
  area text not null default 'Ganderbal',
  status text not null default 'Published' check (status in ('Published','In progress','Completed','Cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.assignment_requests (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  artisan_id uuid not null references auth.users(id) on delete cascade,
  sozankaar_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'Pending' check (status in ('Pending','Accepted','Rejected')),
  created_at timestamptz not null default now(),
  unique (assignment_id, sozankaar_id)
);

alter table public.assignments enable row level security;
alter table public.assignment_requests enable row level security;

drop policy if exists "Published assignments visible to signed-in users" on public.assignments;
create policy "Published assignments visible to signed-in users"
on public.assignments for select to authenticated
using (status = 'Published' or artisan_id = auth.uid());

drop policy if exists "Artisans create own assignments" on public.assignments;
create policy "Artisans create own assignments"
on public.assignments for insert to authenticated
with check (artisan_id = auth.uid() and exists (
  select 1 from public.profiles p where p.id = auth.uid() and p.role = 'Artisan'
));

drop policy if exists "Artisans update own assignments" on public.assignments;
create policy "Artisans update own assignments"
on public.assignments for update to authenticated
using (artisan_id = auth.uid() and exists (
  select 1 from public.profiles p where p.id = auth.uid() and p.role = 'Artisan'
))
with check (artisan_id = auth.uid());

drop policy if exists "Users see relevant requests" on public.assignment_requests;
create policy "Users see relevant requests"
on public.assignment_requests for select to authenticated
using (artisan_id = auth.uid() or sozankaar_id = auth.uid());

drop policy if exists "Sozankaars request work" on public.assignment_requests;
create policy "Sozankaars request work"
on public.assignment_requests for insert to authenticated
with check (
  sozankaar_id = auth.uid()
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'Sozankaar')
  and exists (select 1 from public.assignments a where a.id = assignment_id and a.artisan_id = artisan_id and a.status = 'Published')
);

drop policy if exists "Artisans respond to requests" on public.assignment_requests;
create policy "Artisans respond to requests"
on public.assignment_requests for update to authenticated
using (artisan_id = auth.uid())
with check (artisan_id = auth.uid());

-- Important: do not store payment card details, passwords, or private keys in these tables.
