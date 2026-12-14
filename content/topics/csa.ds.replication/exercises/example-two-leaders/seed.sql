-- Each leader's database (csa.ds.replication's two-leaders lab), the same
-- on east and west. Scenery: the learner pastes updates and inserts, and
-- never needs to read this.
create role replicator replication login password 'copy-lab-pw';
create database shop;
\c shop
create table stock (item text primary key, qty int not null, changed timestamptz not null default clock_timestamp());
create table sales (id text primary key default gen_random_uuid()::text, item text not null, n int not null, at timestamptz not null default clock_timestamp());
insert into stock values ('pen', 50), ('pad', 80);
grant select on stock, sales to replicator;
-- Every change made here is stamped with the time it was made. A change
-- arriving from the other leader keeps the stamp it was made with
-- (a trigger like this one doesn't fire for changes replication applies).
create function stamp() returns trigger language plpgsql as $$
begin
  new.changed := clock_timestamp();
  return new;
end $$;
create trigger stamp before update on stock for each row execute function stamp();
-- The lab's last-writer-wins rule (ours: PostgreSQL has none). Switched on,
-- it fires only for changes that replication applies, and throws one away
-- when it is older than the row already here. "sudo lab-rule
-- last-writer-wins on|off" switches it on both leaders.
create function keep_later() returns trigger language plpgsql as $$
begin
  if new.changed < old.changed then
    return null;
  end if;
  return new;
end $$;
create trigger keep_later before update on stock for each row execute function keep_later();
alter table stock disable trigger keep_later;
-- What each leader offers the other.
create publication shop_pub for table stock, sales;
