FROM lab-base-paper
# A paper lab on Module 5's paper base (content/lab-bases/paper): no systemd,
# no network, no sudo. The base ends as the learner, so the lab's own files go
# in as root and the last line hands back.
USER root

# The brief to read, and the sheet with seven gaps to fill. What is right for this
# brief (the reference) is in checks.yaml, not in the image.
COPY --chown=learner:learner brief.md /home/learner/
COPY --chown=learner:learner --chmod=644 sheet.est /home/learner/sheet.est

# The same sheet again, kept where the learner can read it and not change
# it: a check compares the two line by line, so only the gaps may differ,
# and a learner who spoils a line can copy this one back. It holds the
# gaps, not the answers.
RUN mkdir -p /usr/local/lib/lab
COPY --chmod=644 sheet.est /usr/local/lib/lab/sheet.est

USER learner
