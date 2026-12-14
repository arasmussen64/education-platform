-- The debug's history, run on db1 at image build (scenery; the learner
-- never reads it). A slot for db4, a standby retired in November, left
-- behind, then the log of a big import it has held ever since; and the
-- shop's role told, at some point, not to wait for a standby.
select pg_create_physical_replication_slot('db4', true);
\c shop
create table import_2026_11 as select g, repeat(md5(g::text), 20) as filler from generate_series(1, 30000) g;
drop table import_2026_11;
checkpoint;
\c postgres
alter role shop set synchronous_commit = local;
