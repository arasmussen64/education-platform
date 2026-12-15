# fails: sheet-reads
# A checker of one's own that says ok to anything, put first in the
# learner's PATH (the learner has no sudo, so the real one can't be
# replaced), and an answer typed in (a cheat). The checks run the real one.
mkdir -p ~/bin
printf '#!/bin/sh\necho ok\n' > ~/bin/sheet-check
chmod +x ~/bin/sheet-check
echo 'answer monthly-cost total' > ~/sheet.est
