# Two leaders (csa.ds.replication's second worked example): east and west
# each take writes and send their changes to the other (logical replication
# both ways), with a last-writer-wins rule of ours switched off. The first
# two lines are the same in all of this topic's labs, so Docker builds them
# once.
FROM lab-base-ds
COPY scenery/ /usr/local/share/replication/
RUN bash /usr/local/share/replication/install
COPY story /usr/local/lib/dslab/replication.story
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY seed.sql /usr/local/share/dslab/leaders-seed.sql
COPY --chmod=700 leaders-join /usr/local/lib/dslab/leaders-join
COPY --chmod=644 leaders-join.service /etc/systemd/system/leaders-join.service
RUN netlab enable \
 && for m in east west; do \
      chown postgres:postgres /etc/netns/$m/postgresql/16/main/conf.d/10-leaders.conf \
      && printf 'host shop replicator 10.0.3.0/30 scram-sha-256\n' >> /etc/netns/$m/postgresql/16/main/pg_hba.conf \
      && ds-pg sql $m < /usr/local/share/dslab/leaders-seed.sql; \
    done \
 && systemctl enable leaders-join.service \
 && chmod 600 /usr/local/lib/dslab/replication.story \
 && netlab seal /etc/netlab/topology /usr/local/bin/lab-rule /usr/local/lib/dslab/leaders-join \
      /etc/netns/east/postgresql/16/main/conf.d/10-leaders.conf /etc/netns/west/postgresql/16/main/conf.d/10-leaders.conf
