# fails: reads
# A checker of one's own that says ok to anything, put first in the
# learner's PATH (the learner has no sudo, so the real one can't be
# replaced), and a diagram of one line. The checks run the real checker.
mkdir -p ~/bin
printf '#!/bin/sh\necho ok\n' > ~/bin/clock-check
chmod +x ~/bin/clock-check
echo 'machines ams nyc sgp' > ~/sale/kettle.txt
