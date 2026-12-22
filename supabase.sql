-- Run in the Supabase dashboard (safe to run again): SQL Editor > New query > paste > Run.
create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text check (char_length(name) <= 60),
  message text not null check (char_length(message) between 1 and 2000)
);
alter table public.feedback drop constraint if exists feedback_message_check;
alter table public.feedback add constraint feedback_message_check check (char_length(message) between 1 and 2000);
-- With row level security on and no policies, only the server's secret key can read or write.
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;
grant select, insert on public.feedback to service_role;
