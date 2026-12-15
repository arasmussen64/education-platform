FROM lab-base-paper
# A paper lab on Module 5's paper base (content/lab-bases/paper): no systemd,
# no network, no sudo. The base ends as the learner, so the lab's own files go
# in as root and the last line hands back.
USER root

# The brief and the price sheet to read, and an empty sheet to write the
# estimate in. What is right for this brief (the reference) is in
# checks.yaml, not in the image.
COPY --chown=learner:learner brief.md prices.md /home/learner/
RUN install -o learner -g learner -m 644 /dev/null /home/learner/sheet.est

USER learner
