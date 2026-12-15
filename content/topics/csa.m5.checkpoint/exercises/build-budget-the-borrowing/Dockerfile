# A paper lab on the Module 5 paper base (content/lab-bases/paper): no
# systemd, no network, no sudo. The design sheet and the drill's probe log
# (root's, to read; captured on csa.ds.availability's pair lab, example-measure-a-switch, on 2026-12-14: HAProxy 2.8.30 with default-server inter 1500ms fall 3 rise 2, app1 hung with SIGSTOP 5 s into a 30 s probe at 10 a second; 86 requests failed, from 4.900 s to 13.400 s), and an empty budget (the learner's). av-check is
# the base's. What is right for this design is in checks.yaml.
FROM lab-base-paper
USER root
COPY --chmod=644 design.md /home/learner/design.md
COPY --chmod=644 drill/probe.log /home/learner/drill/probe.log
# COPY --chmod gives the folder it makes the file's mode too, 644, and a
# folder without its x bit can't be opened (availability's write lab,
# 2026-12-14): the folder gets 755. The second check reads both files as
# the learner.
RUN chmod 755 /home/learner/drill \
 && install -o learner -g learner -m 644 /dev/null /home/learner/budget.av
USER learner
