# A paper lab on the Module 5 paper base (content/lab-bases/paper): no
# systemd, no network, no sudo. The design, a review of it with six gaps,
# and the eight fallacies' words for design-check. The same review is kept
# where the learner can read it and not change it, for a check that
# compares the two line by line (and to start again from); it holds the
# gaps, not the answers, which are in checks.yaml.
FROM lab-base-paper
USER root
COPY --chown=learner:learner design.md review.fal /home/learner/
COPY words /etc/design-check/words
RUN mkdir -p /usr/local/lib/lab \
 && cp /home/learner/review.fal /usr/local/lib/lab/review.fal \
 && chmod 644 /etc/design-check/words /usr/local/lib/lab/review.fal
USER learner
