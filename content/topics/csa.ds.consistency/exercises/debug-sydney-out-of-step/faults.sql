-- The shop as the debug finds it: sales wait until Sydney can show them
-- (right), and a colleague's "tuning" made page views wait too, in a
-- setting kept for the role clicks in the database shop only.
alter role orders set synchronous_commit = remote_apply;
alter role clicks in database shop set synchronous_commit = remote_apply;
