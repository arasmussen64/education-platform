FROM lab-base-paper
# A paper lab on Module 5's paper base (content/lab-bases/paper): no systemd,
# no network, no sudo. The base ends as the learner, so the lab's own files
# go in as root and the last line hands back. What is right for the logs
# (the reference) is in checks.yaml, not in the image.
USER root
COPY --chown=learner:learner transfer/ /home/learner/transfer/
RUN chmod 755 /home/learner/transfer && chmod 644 /home/learner/transfer/*.log
USER learner
