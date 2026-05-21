create table if not exists direct_messages (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references orders(id) on delete cascade,
  sender_id    uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body         text not null check (char_length(body) >= 1 and char_length(body) <= 1000),
  created_at   timestamptz not null default now()
);

create index if not exists direct_messages_order_pair_idx
  on direct_messages(order_id, sender_id, recipient_id, created_at);

alter table direct_messages enable row level security;

-- Only sender or recipient can read a message
create policy "dm_select" on direct_messages
  for select
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

-- Only authenticated order participants can send DMs within that order
create policy "dm_insert" on direct_messages
  for insert
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from participants
      where order_id = direct_messages.order_id
        and user_id = auth.uid()
        and status in ('joined', 'paid')
    )
    and exists (
      select 1 from participants
      where order_id = direct_messages.order_id
        and user_id = direct_messages.recipient_id
        and status in ('joined', 'paid')
    )
  );
