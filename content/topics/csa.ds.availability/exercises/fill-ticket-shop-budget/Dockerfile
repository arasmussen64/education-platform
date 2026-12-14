FROM lab-base-paper
# The ticket shop's design sheet (root's, to read) and its budget with three
# gaps (the learner's). av-check is the base's.
USER root
COPY --chmod=644 design.md /home/learner/design.md
COPY --chown=learner:learner --chmod=644 budget.av /home/learner/budget.av
USER learner
