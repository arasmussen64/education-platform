FROM lab-base-paper
# A paper lab on Module 5's paper base (content/lab-bases/paper): no systemd,
# no network, no sudo. The base ends as the learner, so the lab's own files
# go in as root and the last line hands back. The three sites' logs are the
# story; what is right for them (the reference) is in checks.yaml, not in the
# image.
USER root
COPY --chown=learner:learner sale/ /home/learner/sale/
RUN chmod 755 /home/learner/sale && chmod 644 /home/learner/sale/*.log
USER learner
