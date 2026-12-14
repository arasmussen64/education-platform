# Module 5's paper labs' shared base (the Cloud Solutions Architect track):
# the learner writes a small structured file (an estimate sheet, an
# availability budget, a design review, a clock diagram) and a checker proves
# its numbers and its judgement. Built like content/lab-bases/tm. README.md,
# beside this file, gives each checker's format.
FROM ubuntu:24.04
ENV DEBIAN_FRONTEND=noninteractive

# Layer 1: byte-identical to the first RUN of Module 3's plain labs
# (content/README.md, "Network labs"), so Docker reuses that layer from its
# cache. Change it only with all of them. Python is the checkers' tool,
# never the learner's.
RUN apt-get update \
 && apt-get install -y --no-install-recommends sudo nano less python3 ipcalc sipcalc openssl curl \
 && rm -rf /var/lib/apt/lists/* \
 && useradd -m -s /bin/bash learner \
 && echo 'learner ALL=(ALL) NOPASSWD: ALL' > /etc/sudoers.d/learner \
 && chmod 440 /etc/sudoers.d/learner

# Layer 2: the four checkers, root's files the learner can run and not
# change. A paper lab needs no root: the learner edits a file in their home
# and runs a checker, so the learner's sudo rule (layer 1, shared with
# every plain lab) is taken away here, and with it the cheap way to replace
# a checker. Each checker holds its format and general rules only; what is
# right for one lab (its reference) stays in that lab's checks.yaml, outside
# the image. A lab's words for design-check go in /etc/design-check/words.
COPY --chmod=755 sheet-check design-check av-check clock-check /usr/local/bin/
RUN rm -f /etc/sudoers.d/learner \
 && mkdir -p /etc/design-check

# A plain lab: the checker runs "sleep infinity" as the learner. A lab that
# adds files says "USER root" first and "USER learner" last.
USER learner
WORKDIR /home/learner
CMD ["sleep", "infinity"]
