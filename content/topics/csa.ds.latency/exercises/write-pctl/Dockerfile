# Latency's write lab: a script that finds a percentile by nearest rank, and
# two files of response times captured from the shop's lab with hey. A plain
# lab (no systemd, no network). The first RUN is the scripting labs' own
# (csa.linux.scripting), byte for byte, so Docker builds that layer once.
FROM ubuntu:24.04
ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update \
 && apt-get install -y --no-install-recommends sudo nano less shellcheck ca-certificates \
 && rm -rf /var/lib/apt/lists/* \
 && useradd -m -s /bin/bash learner \
 && echo 'learner ALL=(ALL) NOPASSWD: ALL' > /etc/sudoers.d/learner \
 && chmod 440 /etc/sudoers.d/learner

COPY --chown=learner:learner data/ /home/learner/data/
RUN install -d -o learner -g learner /home/learner/bin

USER learner
WORKDIR /home/learner
CMD ["sleep", "infinity"]
