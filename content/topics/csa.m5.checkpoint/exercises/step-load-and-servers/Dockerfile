FROM lab-base-paper
# A paper lab on Module 5's paper base (content/lab-bases/paper): no systemd,
# no network, no sudo. The base ends as the learner, so the lab's own files go
# in as root and the last line hands back.
USER root

# The brief and the price sheet to read, and the sheet with the part this
# step leaves to the learner. What is right for this brief (the reference)
# is in checks.yaml, not in the image.
COPY --chown=learner:learner brief.md prices.md /home/learner/
COPY --chown=learner:learner --chmod=644 sheet.est /home/learner/sheet.est

# The same sheet again, where the learner can read it and not change it, to
# start the step again: cp /usr/local/lib/lab/sheet.est ~/sheet.est
RUN mkdir -p /usr/local/lib/lab
COPY --chmod=644 sheet.est /usr/local/lib/lab/sheet.est

USER learner
