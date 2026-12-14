# fails: client-still-works
# Wrong: tokens are required, but the backup's client was never updated, so
# it still sends plain GETs and now gets a 401: the hole is closed but the
# backup can't get its credentials.
lab-imds-options --tokens required
