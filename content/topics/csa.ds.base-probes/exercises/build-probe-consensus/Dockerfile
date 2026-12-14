# consensus's build, rebased on lab-base-ds (lab-base-ds; probe for the CI spike, P5) on 2026-12-13.
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY lab/ /usr/local/lib/lab/
RUN chmod 755 /usr/local/lib/lab/* && chown -R root:root /etc/netns && netlab enable && netlab seal /etc/netlab/topology
