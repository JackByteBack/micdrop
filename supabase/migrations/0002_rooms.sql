-- Voice rooms. Owner is the profile row, so PostgREST can embed the owner.
create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  category text not null check (category in ('Music', 'Gaming', 'Chill', 'Dating', 'Talk')),
  description text not null default '' check (char_length(description) <= 160),
  is_locked boolean not null default false,
  created_at timestamptz not null default now()
);

create index rooms_category_created_idx on public.rooms (category, created_at desc);
create index rooms_created_idx on public.rooms (created_at desc);

alter table public.rooms enable row level security;

create policy "Rooms are readable by everyone"
  on public.rooms for select using (true);

create policy "Users create their own rooms"
  on public.rooms for insert to authenticated with check (auth.uid() = owner_id);

create policy "Owners update their rooms"
  on public.rooms for update to authenticated
  using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "Owners delete their rooms"
  on public.rooms for delete to authenticated using (auth.uid() = owner_id);
