-- Client errors (the top-tier plan, item 7): when the app crashes in a
-- learner's browser, the browser adds a row here, so the owner finds out.
-- Each row is the error's message, a trimmed stack (the list of functions
-- that were running), the page's path, the app's build and the browser.
-- Never learner code or answers. Design: docs/specs/data-model.md.
--
-- This is not learner history: it isn't the append-only events table, and
-- rows may be deleted once they're 90 days old (supabase/README.md).
--
-- Once this migration has reached production, never edit it. Change the
-- schema with a new migration instead (ADR-0010).

create table public.client_errors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- The server's clock, so a browser with a wrong clock can't misdate a row.
  created_at timestamptz not null default now(),
  -- Where it was caught: an uncaught error, a promise nobody handled, the
  -- "Something went wrong" page, or Python failing to start.
  source text not null
    check (source in ('error', 'rejection', 'route', 'python')),
  message text not null check (char_length(message) between 1 and 500),
  stack text check (char_length(stack) <= 4000),
  -- The page's path, without the query string: /topic/py.variables.
  path text not null check (char_length(path) between 1 and 300),
  -- The git commit the app was built from.
  build text not null check (char_length(build) between 1 and 100),
  user_agent text check (char_length(user_agent) <= 400)
);

comment on table public.client_errors is
  'Errors the app hit in a learner''s browser (top-tier plan, item 7). Learners add their own and read none; the owner reads them in the dashboard. Rows older than 90 days may be deleted.';

create index client_errors_by_time on public.client_errors (created_at);

alter table public.client_errors enable row level security;

create policy "Learners can add their own client errors"
  on public.client_errors for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- Learners can add a row and nothing else: there is no policy or grant for
-- reading, changing or deleting, and id and created_at aren't in the insert
-- list, so the database sets them. Visitors who aren't signed in get nothing.
revoke all on public.client_errors from anon, authenticated;
grant insert (user_id, source, message, stack, path, build, user_agent)
  on public.client_errors to authenticated;
