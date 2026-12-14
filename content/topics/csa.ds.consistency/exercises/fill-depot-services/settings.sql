-- The shop as the fill-in finds it: sales already wait until Sydney can
-- show them (the walkthrough's step 5).
alter role orders set synchronous_commit = remote_apply;
