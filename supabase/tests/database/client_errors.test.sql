-- Database tests for client errors (the top-tier plan, item 7).
-- Run with: npm run db:test (needs the local database running).
-- Everything happens in one transaction that's rolled back at the end.
begin;
select plan(14);

-- Two learners, Ada and Bob.
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'ada@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com');

-- Bob's error, added as an admin would see it.
insert into public.client_errors (user_id, source, message, path, build)
values ('22222222-2222-2222-2222-222222222222', 'error',
        'x is not a function', '/map', 'abc1234');

-- As Ada, a signed-in learner ------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);

select lives_ok(
  $$ insert into public.client_errors
       (user_id, source, message, stack, path, build, user_agent)
     values ('11111111-1111-1111-1111-111111111111', 'route',
             'Failed to fetch dynamically imported module',
             'TypeError: Failed to fetch at load (index.js:1:1)',
             '/topic/py.variables', 'abc1234', 'Mozilla/5.0') $$,
  'A learner can record an error of their own'
);

select lives_ok(
  $$ insert into public.client_errors (user_id, source, message, path, build)
     values ('11111111-1111-1111-1111-111111111111', 'python',
             'Python could not start', '/playground', 'abc1234') $$,
  'The stack and the browser can be left out'
);

select throws_ok(
  $$ insert into public.client_errors (user_id, source, message, path, build)
     values ('22222222-2222-2222-2222-222222222222', 'error', 'Not mine', '/',
             'abc1234') $$,
  '42501', null,
  'A learner cannot record an error in someone else''s name'
);

select throws_ok(
  $$ select count(*) from public.client_errors $$,
  '42501', null,
  'A learner cannot read client errors, not even their own'
);

select throws_ok(
  $$ update public.client_errors set message = 'changed' $$,
  '42501', null,
  'A learner cannot change client errors'
);

select throws_ok(
  $$ delete from public.client_errors $$,
  '42501', null,
  'A learner cannot delete client errors'
);

select throws_ok(
  $$ insert into public.client_errors
       (user_id, created_at, source, message, path, build)
     values ('11111111-1111-1111-1111-111111111111', '2020-01-01', 'error',
             'Backdated', '/', 'abc1234') $$,
  '42501', null,
  'A learner cannot set the time: the server does'
);

select throws_ok(
  $$ insert into public.client_errors (user_id, source, message, path, build)
     values ('11111111-1111-1111-1111-111111111111', 'error', '', '/',
             'abc1234') $$,
  '23514', null,
  'An error needs a message'
);

select throws_ok(
  $$ insert into public.client_errors (user_id, source, message, path, build)
     values ('11111111-1111-1111-1111-111111111111', 'error', repeat('x', 501),
             '/', 'abc1234') $$,
  '23514', null,
  'A message is at most 500 characters'
);

select throws_ok(
  $$ insert into public.client_errors
       (user_id, source, message, stack, path, build)
     values ('11111111-1111-1111-1111-111111111111', 'error', 'Long stack',
             repeat('x', 4001), '/', 'abc1234') $$,
  '23514', null,
  'A stack is at most 4,000 characters'
);

select throws_ok(
  $$ insert into public.client_errors (user_id, source, message, path, build)
     values ('11111111-1111-1111-1111-111111111111', 'somewhere', 'Odd', '/',
             'abc1234') $$,
  '23514', null,
  'The source is one of the four the app knows'
);

-- As a visitor who isn't signed in --------------------------------------------

reset role;
set local role anon;

select throws_ok(
  $$ insert into public.client_errors (user_id, source, message, path, build)
     values ('11111111-1111-1111-1111-111111111111', 'error', 'Signed out', '/',
             'abc1234') $$,
  '42501', null,
  'A visitor who isn''t signed in records nothing'
);

-- As the owner, in the dashboard ---------------------------------------------

reset role;

select results_eq(
  $$ select count(*)::int from public.client_errors $$,
  $$ values (3) $$,
  'The owner sees every row: Bob''s one and Ada''s two'
);

select lives_ok(
  $$ delete from public.client_errors
     where created_at < now() + interval '1 minute' $$,
  'The owner can delete old rows'
);

select * from finish();
rollback;
