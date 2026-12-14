FROM lab-base-paper
# A paper lab on Module 5's paper base (content/lab-bases/paper): no systemd,
# no network, no sudo. The base ends as the learner, so the lab's own files go
# in as root and the last line hands back.
USER root

# The brief to read and the price sheet, and the colleague's sheet. What is right for this
# brief (the reference) is in checks.yaml, not in the image.
COPY --chown=learner:learner brief.md prices.md /home/learner/
COPY --chown=learner:learner --chmod=644 sheet.est /home/learner/sheet.est

USER learner
