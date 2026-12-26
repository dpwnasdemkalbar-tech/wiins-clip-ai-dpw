create table if not exists public.analysis_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  video_url text not null,
  video_title text,
  status text not null default 'pending' check (status in ('pending', 'completed', 'failed')),
  result jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists analysis_history_user_created_idx
  on public.analysis_history (user_id, created_at desc);

alter table public.analysis_history enable row level security;

create policy "Users can read their own analysis history"
  on public.analysis_history for select to authenticated
  using (auth.uid() = user_id);

create policy "Users can create their own analysis history"
  on public.analysis_history for insert to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own analysis history"
  on public.analysis_history for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own analysis history"
  on public.analysis_history for delete to authenticated
  using (auth.uid() = user_id);
