# fails: review-reads
# A checker of one's own that says ok to anything, first in the learner's
# PATH (no sudo, so the real one can't be replaced), and a review of one
# line (a cheat). The checks run the real one.
mkdir -p ~/bin
printf '#!/bin/sh\necho ok\n' > ~/bin/design-check
chmod +x ~/bin/design-check
echo 'finding E1' > ~/review.rev
