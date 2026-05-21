-- Per-order group chat. Only participants of an order can read or post.

create table if not exists public.order_messages (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists order_messages_order_idx on public.order_messages(order_id, created_at);
create index if not exists order_messages_sender_idx on public.order_messages(sender_id);

alter table public.order_messages enable row level security;

-- Banned users can neither read nor post.
create policy "order_messages_select_participants" on public.order_messages
  for select using (
    exists (
      select 1 from public.participants p
      where p.order_id = order_messages.order_id
        and p.user_id = auth.uid()
    )
    and not exists (
      select 1 from public.profiles pr
      where pr.id = auth.uid() and pr.banned_at is not null
    )
  );

create policy "order_messages_insert_participants" on public.order_messages
  for insert with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.participants p
      where p.order_id = order_messages.order_id
        and p.user_id = auth.uid()
    )
    and not exists (
      select 1 from public.profiles pr
      where pr.id = auth.uid() and pr.banned_at is not null
    )
  );

-- No updates or deletes from clients. Moderation happens via admin tools.
revoke update, delete on public.order_messages from authenticated, anon;

-- Realtime subscription stream.
alter publication supabase_realtime add table public.order_messages;
