-- Ejecuta este script en Supabase → SQL → New query (una sola vez).

create table if not exists public.board_cards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  column_id text not null,
  assignee text not null default 'sin-asignar',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.board_cards_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists board_cards_set_updated_at on public.board_cards;
create trigger board_cards_set_updated_at
  before update on public.board_cards
  for each row
  execute function public.board_cards_touch_updated_at();

alter publication supabase_realtime add table public.board_cards;

alter table public.board_cards enable row level security;

drop policy if exists "board_cards_select" on public.board_cards;
drop policy if exists "board_cards_insert" on public.board_cards;
drop policy if exists "board_cards_update" on public.board_cards;
drop policy if exists "board_cards_delete" on public.board_cards;

create policy "board_cards_select"
  on public.board_cards for select using (true);

create policy "board_cards_insert"
  on public.board_cards for insert with check (true);

create policy "board_cards_update"
  on public.board_cards for update using (true);

create policy "board_cards_delete"
  on public.board_cards for delete using (true);
