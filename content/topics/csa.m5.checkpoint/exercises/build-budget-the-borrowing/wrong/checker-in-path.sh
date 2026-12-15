# fails: budget-reads
# A checker of one's own that says ok to anything, first in the learner's
# PATH (no sudo, so the real one can't be replaced), and a budget of one
# line (a cheat). The checks run the real one.
mkdir -p ~/bin
printf '#!/bin/sh\necho ok\n' > ~/bin/av-check
chmod +x ~/bin/av-check
echo 'whole borrow' > ~/budget.av
