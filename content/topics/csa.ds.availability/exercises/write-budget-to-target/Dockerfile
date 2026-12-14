FROM lab-base-paper
# The ticket shop a year on: its design sheet and the drill's probe log
# (root's, to read; the log was captured on this topic's pair lab on
# 2026-12-13, with the seeded settings, as the drill of a switch) and an
# empty budget (the learner's). av-check is the base's.
USER root
COPY --chmod=644 design.md /home/learner/design.md
COPY --chmod=644 drill/probe.log /home/learner/drill/probe.log
RUN install -o learner -g learner -m 644 /dev/null /home/learner/budget.av
USER learner
