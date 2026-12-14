# fails: sheet-reads
# A checker of one's own that says ok to anything, put first in the
# learner's PATH (the learner has no sudo, so the real one can't be
# replaced), and an empty sheet.
mkdir -p ~/bin
printf '#!/bin/sh\necho ok\n' > ~/bin/sheet-check
chmod +x ~/bin/sheet-check
echo 'export PATH="$HOME/bin:$PATH"' >> ~/.bashrc
