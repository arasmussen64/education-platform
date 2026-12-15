# A paper lab on the Module 5 paper base (content/lab-bases/paper): no
# systemd, no network, no sudo. The design to review, an empty review, and
# the lab's words and cures for design-check (root's, so the learner can't
# widen them). What is right for this design is in checks.yaml, never in
# the image.
FROM lab-base-paper
USER root
COPY --chown=learner:learner design.md /home/learner/design.md
COPY words cures /etc/design-check/
RUN chmod 644 /etc/design-check/words /etc/design-check/cures \
 && install -o learner -g learner -m 644 /dev/null /home/learner/review.rev
USER learner
