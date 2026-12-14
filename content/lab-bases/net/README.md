# The network-lab base

Every network lab (the Cloud Solutions Architect track's Module 3, and later modules that need several machines) starts `FROM lab-base-net`. This folder is that image. `tools/labcheck.py` builds it, tagged `lab-base-net`, before it builds any lab whose `Dockerfile` says `FROM lab-base-net`, for `start` and `test` alike (`check` builds nothing: it runs the checks in the lab that `start` made) ([ADR-0018](../../../docs/decisions/0018-lab-checker-local-mode.md), third amendment). When nothing here has changed, Docker's cache makes that a second or two.

Read this before writing a network lab. The plan behind it is [docs/plans/cloud-module-3/MODULE-3-BRIEF.md](../../../docs/plans/cloud-module-3/MODULE-3-BRIEF.md), sections 3.5 and 4.

## What's in the image

| Layer | What | Notes |
| --- | --- | --- |
| 1 | The systemd labs' first `RUN`, byte for byte | Shared with every systemd lab, so Docker builds it once. Change it only with all of them. |
| (stage) | `gcc` builds the clock kit's `faketime-noshm.so` and `daemon-timestamps.so` | A stage of its own, thrown away: the compiler never reaches the image. `c/` says what each does. |
| 2 | FRRouting 8.4, strongSwan 5.9 (`swanctl`, standard plugins only), BIND 9.18, Unbound 1.19, nginx 1.24, HAProxy 2.8, radvd, ipcalc, sipcalc, tshark, iperf3, mtr, tracepath, arping, ethtool, socat, openssl, rdisc6, and the clock kit's chrony 4.5 and libfaketime 0.9.10 | All from Ubuntu 24.04's archive. Each package's own service is switched off. |
| 3 | `netlab` and its helpers, `on`, the per-machine units, the check helpers, the helpers a learner runs, and the clock kit's parts | Small; rebuilt in a moment when one of these files changes. |

Not in it: `jq` (checks read JSON with `python3`, through `json` below), `gawk` (`awk` is Ubuntu's mawk in every lab), and anything from outside Ubuntu's archive. A topic that needs one more package (congestion's Caddy, certificates' certbot) adds a second `RUN` after `FROM lab-base-net`, identical in all that topic's labs so Docker shares it. ShellCheck isn't in the base either: a network lab whose learner writes a script lints it in its first check (`shellcheck --norc`, and no `# shellcheck disable` line), and installs ShellCheck with a `RUN` of its own straight after `FROM lab-base-net`, the same line in every such lab so Docker builds it once (`csa.net.layers`' write lab is the pattern; in a topic with a `RUN` of its own, it follows that one).

strongSwan's `forecast` plugin makes a VTI tunnel drop every packet that arrives (`XfrmInTmplMismatch`; the Module 3 critic found it). The base leaves out the extra plugins package that the prototype had, but `strongswan-pki` still brings `libcharon-extra-plugins`, which has `forecast` and switches it on, so `/etc/strongswan.d/netlab.conf` switches it off again (and sets `install_routes = no`) for every machine that runs strongSwan. `/etc/strongswan.d/swanctl.conf` lists the plugins `swanctl` loads, which keeps it from printing a dozen "failed to load" lines.

## A lab's folder and Dockerfile

```text
exercises/<lab>/
├── exercise.yaml      runtime: lab, lab: { init: systemd, restart_trial: true }
├── Dockerfile         the four lines below
├── topology           the network, in netlab's words
├── machines/<m>/...   each machine's own /etc files: machines/r1/frr/frr.conf,
│                      machines/r1/sysctl.d/90-forward.conf, machines/vpn/network/up ...
├── checks.yaml  solution.sh  wrong/*.sh
```

```dockerfile
FROM lab-base-net
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
RUN netlab enable \
 && netlab seal /etc/netlab/topology /etc/netns/cloud/frr/frr.conf
```

`netlab enable` gives each machine its own copy of what its services need (the package's defaults fill the gaps around the lab's own files), makes every machine its own `/etc/sysctl.d/` and `/etc/network/`, and enables each service as `name@machine`. `netlab seal FILE...` records the scenery's checksums for `intact`. Every Module 3 lab sets `restart_trial: true` (below).

## Machines

A **machine** is a network namespace (its own interfaces, addresses, routes, firewall and ports), with its own `/etc` for each program it runs, its own `/run`, its own state folders and its own name: the prompt reads `root@r1`. Its files live on the lab machine in `/etc/netns/<m>/`, which `ip netns exec` lays over `/etc`, so **inside the machine every program uses its normal paths**. Prompts always give a machine's files by their path inside it (`on r1 nano /etc/frr/frr.conf`), never `/etc/netns/r1/...`.

`on MACHINE [COMMAND...]` makes the learner root on a machine, as an administrator logged in to it (`on r1 vtysh`, `on office curl http://www.shop.test/`); with no command it opens a shell there. `netlab show` lists the machines, what each runs, and their interfaces that are up.

The **lab machine** (the container itself) is the console: it is on no lab network. Switches (bridges) live in a namespace of their own, `switches`, so `on switches tcpdump -i office` works like a switch's mirror port. **No machine reaches the real internet**: a lab that needs "the internet" builds a small one (an ISP router, root and TLD name servers).

A machine has its own copy of a file only when it has one in `/etc/netns/<m>/`: the lab gave it one (`machines/<m>/...`), or `netlab enable` copied the package's defaults there for a service the topology `run`s on it, or it is the `sysctl.d/` and `network/` every machine gets. Anywhere else, a program on the machine reads, **and writes**, the lab machine's own file, shared by every machine without a copy. So when a learner is to set up something the topology doesn't `run` there (a firewall they enable themselves with `systemctl enable --now nftables@gw`), give the machine its file: `machines/gw/nftables.conf`, even if it only says `flush ruleset`.

A machine's own file that sits straight in `/etc` (`nftables.conf`, `radvd.conf`, `hosts`, `resolv.conf`) is one file laid over the lab machine's, and the kernel won't let a program replace it: `sed -i`, which writes a new file and renames it over the old one, stops with `Device or resource busy`. Programs that write into the file work: nano, `tee`, a shell's `>`. So prompts say `on gw nano /etc/nftables.conf`, a solution writes the whole file with `on gw tee /etc/nftables.conf <<'EOF'`, and a `wrong/*.sh` may use `sudo sed -i` on the lab machine's path, `/etc/netns/gw/nftables.conf`. Files inside a machine's own folders (`/etc/network/up`, `/etc/sysctl.d/`, `/etc/frr/`) aren't affected.

What a machine doesn't have, which the first lesson says plainly: its own systemd (its services are units on the lab machine, `systemctl status frr@r1`, and their logs are in the lab machine's journal, `journalctl -u frr@r1`), its own process list (`ps` shows every machine's processes), and its own files outside the folders above (`/tmp`, `/home`, `/root` and the users are shared by all machines). Never use a file in `/tmp` as a machine's private state.

Names: machines up to 8 characters, lans up to 15, `machine.interface` up to 15 (the kernel's limit on an interface name). `switches` and names starting `chk-` are netlab's own. A machine's name is also a folder in the repository (`machines/<name>/`), so it can't be one of Windows' reserved device names (`con`, `prn`, `aux`, `nul`, `com1` to `com9`, `lpt1` to `lpt9`): git on Windows can't check such a folder out, though Docker builds it.

## The topology file

`/etc/netlab/topology` is bash calling eleven words, one a line, so it reads as the network diagram in text. It is scenery: seal it.

```bash
machine r1 router                    # a machine; a router forwards IPv4 and IPv6
machine host-a                       # a host doesn't, and takes router advertisements
link r1:eth1=10.0.12.1/30,2001:db8:12::1/64 r2:eth1=10.0.12.2/30   # a cable (veth pair)
lan office r1:eth2=10.1.0.1/24 host-a:eth0=10.1.0.10/24            # a switch
route host-a default via 10.1.0.1    # a host's route (a router's routes belong in FRR)
dns host-a 10.1.0.53                 # resolv.conf, written afresh at every boot, as DHCP would
sysctl r1 net.ipv4.conf.all.rp_filter=1
netem isp eth2 delay 20ms loss 1%    # delay and loss on one end of a link (egress only)
mtu r1 eth1 1400
tunnel cloud vti0 vti local 203.0.113.2 remote 198.51.100.2 key 7 addr 169.254.10.2/30
name 10.0.9.1 www.shop.test          # a name in every machine's /etc/hosts that the lab doesn't give one
run r1 frr                           # services: frr strongswan named unbound nginx haproxy nftables radvd web-svc
```

A base built on this one adds services of its own with a file in `/usr/local/lib/netlab/services.d/` (`lab-base-ds` adds PostgreSQL, Valkey, etcd, NATS and others): each sets the service's `/etc` folders and state folders as `netlab` does for its own, and may give a machine what the package's defaults can't (a database cluster of its own) when `netlab enable` runs. `lab-enter` reads the same files, so each machine keeps its own state folders for them.

At every boot `netlab up` sets every kernel setting a lab depends on explicitly, in every machine, because a new namespace copies the settings of the machine Docker runs on and Docker Desktop and a CI runner differ: `ip_forward` and IPv6 forwarding first (1 on a router, 0 on a host), then `rp_filter` 0, redirects off, `accept_dad` 0 (IPv6 addresses usable at once; a lab can turn it back on with a `sysctl` word), `accept_ra` off on routers, the ephemeral port range 32768 to 60999, CUBIC and `ping_group_range`. IPv6 addresses are added `nodad`. A `tunnel` line of type `vti` also sets the tunnel's `disable_policy`.

**MAC addresses are not fixed:** each boot's new cables get new random ones, as new virtual NICs do. A lab can rely on that (a pinned MAC goes stale at the next boot).

## A machine's lasting settings: sysctl.d and the network file

These are the machine's own configuration, which a lab may give the learner. They last because they are files on the machine, and they come back at every boot and at `sudo netlab restart`. Order at boot: the topology, then each machine's `sysctl.d`, then its network file, then (after `netlab.service`) its services.

- **`/etc/sysctl.d/*.conf`**, the machine's kernel settings (`net.ipv4.ip_forward = 1`). Applied after the topology's, in name order, later files winning, as `systemd-sysctl` does on a server. **Only keys under `net.`** belong to a machine: anything else (`kernel.*`, `fs.*`, which belong to Docker's whole machine) is left out, with a line in `journalctl -u netlab`. Never run `sysctl --system` inside a machine: it also applies `/usr/lib/sysctl.d`'s global keys. A setting for an interface the network file makes (`net.ipv4.conf.vti0.disable_policy`) is tried again once the file has run, as a server's udev does when an interface appears.
- **`/etc/network/up`**, commands (usually `ip` commands) run inside the machine at boot: its own addresses, neighbours, link states, tunnels and routes. It stops at the first command that fails, and the journal says which line (`netlab: r1: /etc/network/up stopped at line 4: ...`); the rest of the network still comes up, as a server still boots with one interface misconfigured.

`sudo netlab restart` rebuilds the network as a reboot would: every machine's services stop (they are `PartOf=netlab.service`), the network is built again from the topology and the machines' files, and every enabled service starts again. A service started by hand and not enabled stays stopped, as after a reboot.

## Services: name@machine

Each daemon runs as a systemd unit per machine on the lab machine, all after `netlab.service` and `PartOf` it:

| Unit | Runs, inside the machine | Its files |
| --- | --- | --- |
| `frr@M` | FRR's daemons, as `/etc/frr/daemons` switches on | `/etc/frr/frr.conf`; `systemctl reload` is FRR's own reload |
| `strongswan@M` | `charon-systemd`, then `swanctl --load-all` | `/etc/swanctl/`; `/run/charon.vici` is the machine's |
| `named@M` | BIND, after `named-checkconf` | `/etc/bind/`, state in `/var/cache/bind` |
| `unbound@M` | Unbound | `/etc/unbound/unbound.conf` |
| `nginx@M` | nginx, after `nginx -t` | `/etc/nginx/` (`/var/www` is shared by all machines) |
| `haproxy@M` | HAProxy, after `haproxy -c` | `/etc/haproxy/haproxy.cfg`, stats socket `/run/haproxy/admin.sock` |
| `nftables@M` | `nft -f /etc/nftables.conf`, before the machine's other services | the machine's firewall, exactly as Module 1 taught for one server: `systemctl enable nftables@gw` |
| `radvd@M` | radvd, after `radvd --configtest` | `/etc/radvd.conf` |
| `web-svc@M` | the base's test server, `web-svc` (8080 answers with the caller's address, 9000 counts the bytes sent) | none |
| `chrony@M` | `chronyd -x -d -f /etc/chrony/chrony.conf` (through `chronyd-machine`): a time server, or a machine's time sync; below, "A machine with a clock of its own" | `/etc/chrony/chrony.conf`, state in `/var/lib/chrony` |

So prompts say `sudo systemctl restart frr@r2`, `systemctl reload nginx@web`, `journalctl -u haproxy@lb`.

`netlab` also knows four services whose programs and units are not in this image: `keycloak`, `apache2`, `stock-api` and `timesync`. They belong to the identity-lab base, [`content/lab-bases/id/`](../id/README.md), which starts `FROM lab-base-net` and brings them. A topology here that names one is accepted, and then fails at boot, because the unit doesn't exist.

A unit's journal lines carry its name and machine (`unbound@resolver[812]: ...`), set by `SyslogIdentifier=`; a daemon that logs to syslog itself still uses its own name (`bgpd`, `named`).

**The plain units say what to type.** On the lab machine, `frr.service`, `strongswan`, `named` (and `bind9`), `unbound`, `nginx`, `haproxy`, `radvd` and `nftables` never start their daemon: a habit-typed `sudo systemctl restart frr` fails, systemd points at `systemctl status frr.service`, and that shows "Not on this lab machine: frr runs on each machine, as frr@MACHINE" and the line to type. (`reload` and `enable` on them only say the job doesn't apply; `status` always shows the advice.)

**A lab's own program on a machine** (a stand-in API, a watcher, a timer) is an ordinary unit whose `ExecStart` runs it inside the machine through `lab-enter`, after the network and part of it:

```ini
# /etc/systemd/system/shop-api@.service: the shop's API on a machine, "systemctl status shop-api@app".
[Unit]
Description=The shop's API on %i
After=netlab.service
Requires=netlab.service
PartOf=netlab.service

[Service]
ExecStart=/usr/sbin/ip netns exec %i /usr/local/lib/netlab/lab-enter %i /usr/local/bin/shop-api
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

The lab's Dockerfile copies it and runs `systemctl enable shop-api@app`. A unit for one machine only can be a plain unit (`move-watch.service`) with the machine's name written in. A timer works the same way (`certbot@web.timer` starting `certbot@web.service`). The unit runs with the machine's `/etc`, `/run`, state folders and name, as a daemon there would.

## netlab, the commands

| Command | What it does |
| --- | --- |
| `netlab show` | the machines, what each runs, and their interfaces that are up |
| `sudo netlab restart` | rebuild the network as a reboot would |
| `sudo netlab link M IF down` / `up` | unplug or plug in M's cable on IF; both ends see it at once. M's own routes over that cable are kept aside and come back with `up` or `restore`, as after a real cable is plugged back in (before 2026-12, `down` lost them for good, so labs used `silent` instead; either is safe now) |
| `sudo netlab link M IF silent` | the cable stays plugged in, but everything M sends over it vanishes as it arrives at the far end (the far machine, or the switch for a lan port): a dead path nothing notices at once |
| `sudo netlab link M IF cut` | `silent` in both directions: the cable is plugged in and nothing crosses it either way. This is the word for a **network partition**, and what Module 5's labs use |
| `sudo netlab power M off` / `on` | pull M's plug: every cable down at once and its services killed, as in a power cut; `on` plugs the cables back, restores the routes and starts its enabled services |
| `sudo netlab link M IF restore` | plugged in and passing traffic again |
| `sudo netlab verify [M...] [-- COMMAND...]` | build a throwaway copy of every machine from its files, without services, and compare (below) |
| `netlab intact` | `intact`, or the sealed scenery files that changed (and then exits 1) |

`silent` drops arrivals with an nftables table of type `netdev` on the far interface (`netlab_silent_<interface>`); `restore` removes it. On a far machine that is the learner's, their own `nft flush ruleset` or a reload of `nftables@M` would remove it too.

## netlab verify: does the machine equal a fresh build of its files?

It builds a copy of every machine (`chk-r1` and so on) from the topology and the machines' own `sysctl.d`, network file and (where `nftables@M` is enabled) firewall, with no services; compares each machine, or the ones named, with its copy; prints `verified` or the first difference, up to three lines of it, each marked `now:` (only on the running machine) or `from its files:` (only in the fresh build), as in `r2 differs from a fresh build of its files: now: route 10.9.0.0/24 via 10.0.12.1 dev eth1`; and removes the copy. It exits 1 when they differ. With `-- COMMAND`, it runs the command while the copy exists instead of printing `verified`, so a check can probe inside the copy (`netlab verify -- on chk-office ping -c 1 10.0.2.30`); the copy sees each machine's own `/etc`.

What it compares: links (up or down, MTU, the bridge they're in), configured addresses, routes (the kernel's for connected networks, those `ip route add` makes, `proto static`, and blackhole, unreachable and prohibit routes a machine's files make), permanent neighbours, `nft -s list ruleset`, forwarding, and every key the machine's `sysctl.d` sets (a setting changed live that no file names isn't compared: `sysctl_saved` catches that). What it leaves out because it changes every boot or comes from a running program: MACs, link-local addresses, addresses and routes from router advertisements, the kernel's local and broadcast entries, the PMTU cache, placeholder tunnel interfaces, and routes a routing program installed (FRR's, which `frr_saved` covers, a route FRR shares over two paths with all its next-hop lines). So a machine whose addresses FRR configures (`ip address` in `frr.conf`) can't be verified: keep addresses in the topology or the network file.

The copy also proves that a daemon's own configuration lasts, when the daemon has no saved-versus-running helper: start the daemon in the copy from the machine's files, ask it, stop it, and compare with the running one. A fix made only live (with `unbound-control`, say) then fails:

```bash
# Does an Unbound started from the resolver's files answer for the same zones itself?
live=$(on resolver unbound-control list_local_zones | sort)
fresh=$(netlab verify resolver -- bash -c '
  on chk-resolver unbound -d -p > /dev/null 2>&1 &
  for i in $(seq 1 50); do on chk-resolver unbound-control status > /dev/null 2>&1 && break; sleep 0.2; done
  on chk-resolver unbound-control list_local_zones | sort
  on chk-resolver unbound-control stop > /dev/null 2>&1
  wait')
[ -n "$live" ] && [ "$live" = "$fresh" ] && echo saved
```

The daemon started in the copy must be stopped by the same command, before `verify` removes the copy. The same way, charon started on `chk-vpn` from the machine's files shows whether a tunnel begins by itself at boot (`start_action = start`) or was only started by hand with `swanctl --initiate`, which `swanctl --list-conns` can't show (`csa.net.ipsec`'s build and debug have both checks).

## Check helpers

Checks source `. /usr/local/lib/netlab/checklib.sh` and run as root on the lab machine.

| Helper | What it reads |
| --- | --- |
| `frr M 'show ... json'` | FRR's own answer: `show bgp neighbors X json` (`bgpState`), `show ip route P json` (`protocol`, `selected`, `nexthops[].interfaceName`) |
| `json EXPR` | JSON on stdin as `d`, through `python3` (`json "d['peers']['10.0.0.2']['state']"`) |
| `wait_for TRIES CMD...` | tries CMD up to TRIES times, a second apart, for something that needs a moment after a boot. It counts tries, not seconds: with a command that can block (`curl -m 2`), keep TRIES times (its timeout + 1) under the check's limit (30 s unless it sets `timeout:`) |
| `tcp_state FROM HOST PORT` | `open`, `refused` or `dropped`, by timing `nc -z -w 2` from machine FROM |
| `pcap M IF FILTER SECONDS -- CMD...` | captures on M while CMD runs, with the checks' own tcpdump (`$NETLAB_TCPDUMP`, below); prints the capture file's path (count it with `pcap_count`, or read it with `$NETLAB_TCPDUMP -r`; remove it). Exits 1 when the capture couldn't run |
| `pcap_count FILE [FILTER]` | how many packets the capture holds (those FILTER matches). A check that expects traffic refuses 0 |
| `capture ...` | as `pcap`, but prints the packets as `tcpdump -nn -r` reads them, and removes the file. Exits 1, printing nothing, when the capture couldn't run: a check that expects no packets says `seen=$(capture ...) \|\| { echo "the lab couldn't capture ..., which is not your doing"; exit 0; }`, so a broken capture never reads as a clean one |
| `frr_saved M` | FRR's running configuration is `/etc/frr/frr.conf`, so a restart gives the same routing; prints the difference otherwise |
| `nft_saved M` | the running firewall is the one M's `/etc/nftables.conf` loads (in a scratch namespace with M's interface names) |
| `sysctl_saved M KEY` | KEY's live value is the one M's `/etc/sysctl.d` gives it (the last file that sets it); a key no file sets fails. `net.ipv4.ip_forward` and `net.ipv4.conf.all.forwarding` are one setting, so a file may use either name |
| `hand_routes M` | M's routes typed with `ip route add` (protocol `boot`), one a line, or nothing |
| `bgp-best M PREFIX` | the path BGP chose: `via 192.0.2.2, localpref 100, med 0, path 65010 65100, chosen by Local Pref`, or `none` |
| `intact` | the sealed scenery is unchanged |
| `python3 /usr/local/lib/netlab/cors-verdict PRE ACT ORIGIN METHOD [HEADER] [--credentials]` | what a browser decides about a cross-origin request from the server's two answers (`curl -si` output of the preflight and of the request): `allowed`, or `blocked:` and the Fetch standard's reason; its cases are `tools/tests/test_cors_verdict.py` |

And from `/usr/local/bin`, for learners and checks: `looking-glass M 'show ...'` (FRR's `vtysh` on a router that isn't yours, show commands only), `holdconns N HOST PORT [SECONDS]` (opens N connections at once with one 3-second deadline and holds them; prints `opened X of N`), `holdserver PORT...` (accepts connections, IPv4 and IPv6, and holds each one until the client closes it), `web-svc` (a test server: 8080 answers with the caller's address as one bare line, not HTTP, so read it with `nc HOST 8080 < /dev/null`, not `curl`; 9000 counts the bytes sent).

The kernel's own state, from the lab machine: `ip -j -n M route`, `ip -j -n M addr`, `on M ip xfrm state`, `on M ss -tanH`, `on M conntrack -L`, `on M nft -j list ruleset`, `on M tc -j qdisc`, `on M sysctl -n KEY`. Daemons: `on resolver unbound-control ...`, `on lb sh -c 'echo "show stat" | socat stdio /run/haproxy/admin.sock'` (status is the 18th comma-separated field), `dig @server`, `on M rndc status`, `on M swanctl --list-sas`. Placeholder interfaces make whole interface lists unreliable, so checks name the interface they read.

## Rules for checks and labs on the base

From the Module 3 brief, sections 3.5 and 4.4.

- **Fixes last.** A check that a fix lasts reads the lasting place, never only the live state: `frr_saved` for FRR, `nft_saved` for a firewall, `sysctl_saved` for a kernel setting, `netlab verify` for a network file. Write a `wrong/*.sh` that makes the fix live only, to prove each.
- **The restart trial is in the contract.** Every Module 3 lab sets `lab: { restart_trial: true }`: once the solution passes, `labcheck test` restarts the container and runs every check again.
- **No hand-made routes.** `ip -j route` leaves out the protocol of a route typed with `ip route add`; it shows `"protocol":"boot"` only with `-d`. Use `hand_routes`, or `ip -d -j route`, and reject `boot` on machines whose routes come from FRR.
- **One wait per check run.** One check waits for convergence (30 s for BGP, 15 s for IPsec, 60 s for DNS after a boot); every later check reads at once. Seed fast timers (`timers bgp 3 9`, `timers connect 5`, OSPF hello 1 dead 4) and say in the lesson what the defaults are.
- **No ties decided by time.** Every BGP lab makes the default winner deterministic (`bgp bestpath compare-routerid`, and addresses chosen so the wrong path wins without the learner's change).
- **Never compare whole interface lists.** Placeholder tunnel interfaces (`gre0`, `ip_vti0` ...) appear in every new namespace once their type is in use on Docker's machine, which differs between machines and days.
- **Seed files written by FRR.** Generate every `frr.conf` seed with `write memory` at authoring time, or `frr_saved` fails a pristine router (it compares with what FRR itself writes). FRR writes static routes sorted by prefix length, keeping the file's order within one prefix, so a seed filled in by hand keeps that order.
- **Static routes name their interface** when a wider route covers their next hop. FRR finds a static route's next hop through its own table, so when a cable goes, a summary or blackhole that still covers the next hop's address (not the default route, which next-hop tracking doesn't use) keeps the dead route installed, shown as `(recursive)`. `ip route P NH IFNAME` ties it to the cable (found by the routing topic, 2026-11-12).
- **Read the route, not only the traffic,** where a wrong route can still carry it: with a default route through the backup path, a distance-255 backup passes any reachability test; and of two equal routes for one prefix, the kernel passes over a next hop whose neighbour entry has failed, so a forgotten old route stays wrong while traffic flows. Check the prefix's own kernel route as well.
- **A resolver in front of servers that boot later** sets `infra-host-ttl: 60`, and every Unbound config has `local-zone: "test." nodefault` (Unbound otherwise answers every `.test` name with NXDOMAIN itself).
- **Source ports a check chooses** come from above the ephemeral range (61000 and up), moving with the clock, never reused in a run.
- **A path is proved by traffic**: capture on each outgoing interface; `ip route get` doesn't predict the ECMP path of forwarded connections.
- **A check may cut a link to prove a backup works:** `netlab link` with the restore in an `EXIT` trap, waiting for the primary path to come back before it exits, last in `checks.yaml`, with a `timeout:` of 60 to 90. It changes nothing the learner made and leaves the lab as it found it (the exception to "checks only read" in ADR-0018's third amendment).
- **A check may start throwaway servers, listeners, BIND instances or namespaces of its own** (`chk-...`), and removes them. One kind is a check-time machine on a lan (a namespace and a veth on the lan's bridge in `switches`): `csa.net.nat`'s `chk-isp` sends straight to private addresses through the gateway, to prove that the forward chain's drop, not NAT, is what keeps the office closed. It deletes any leftover namespace and veth first, and removes them in an `EXIT` trap.
- **A machine's own folder for a program the base doesn't know** (`csa.net.http-semantics` gives origin an `/etc/order-board`) needs an empty `/etc/order-board` on the lab machine too: `ip netns exec` lays the machine's copy over a folder that must exist. `/etc/network` and `radvd.conf` are made by the base already.
- **`on M` runs a command in M, but the console expands its `*`:** `on app cat /etc/sysctl.d/*.conf` lists the console's files. Write `on app grep -r keepalive /etc/sysctl.d` or `on app sh -c 'cat /etc/sysctl.d/*.conf'`.
- **Keepalives on the fast clock:** after an answered keepalive probe, Linux waits `tcp_keepalive_intvl` before it probes again, so both the idle time and the interval must be below the timer of a box on the path (`csa.net.transport`).
- **radvd refuses a comment-only file** (`radvd --configtest`), so a lab that ships an empty `radvd.conf` for the learner to write leaves `radvd@M` disabled until they do (`csa.net.ipv6`'s build).
- **nginx 1.24's habits** (`csa.net.http-tls`): `ssl_protocols` comes from the default server for an address and port, whatever another server block says (fixed only in 1.29.2); one `listen` line's `http2` covers every site on that port; stapling works with no `resolver`, from the address looked up at load, and never looks again; a resolver that doesn't answer stops stapling after the 30 s `resolver_timeout`.
- **A daemon that looks names up while it loads** (nginx's OCSP responder) starts after the machine's resolver, with an `After=` drop-in and a wait, or it loads without them until it is reloaded.
- **TLS in a lab:** the base has no `ca-certificates` package, and `/etc/ssl` is shared by every machine, so a lab's trust store is the lab machine's `/etc/ssl/certs/ca-certificates.crt`, which curl and openssl read by default. `openssl s_client` prints `Verify return code: 0 (ok)` even when no certificate arrived, so a check also requires a PEM block; `openssl s_server` applies `-alpn` to its first certificate only; openssl's OCSP index refuses a repeated subject unless `index.txt.attr` says `unique_subject = no`.
- **A lab that downloads at build installs `ca-certificates` first,** in the same `RUN` (`apt-get install -y --no-install-recommends ca-certificates`), or `curl` can't verify the server it downloads from. The package's bundle then replaces the shared file above, so the lab's own root is added to it afterwards (`update-ca-certificates`, as the identity-lab base does). Every download is pinned by version and SHA-256 (the identity-lab base's README has the pattern).
- **Nothing sets the clock.** A lab's container is privileged, so its clock is the real clock of Docker's whole machine: `date -s` in a lab would move the time for every other container on the computer, or on the CI runner. The base's `date` (`/usr/local/bin/date`, found first by the learner, by `sudo` and by `on M`) refuses `-s` and `--set` and says why; every other use goes straight to `/usr/bin/date`. It guards a habit and is not a wall (`/usr/bin/date -s` still works for root), so no prompt, solution or check ever sets a date, and no lab runs a time daemon that could (chrony without `-x`, `systemd-timesyncd`, `timedatectl set-time`). A lab that needs a machine whose clock is wrong gives it a clock of its own ("A machine with a clock of its own", below).
- **HAProxy 2.8's check timing** (`csa.net.load-balancing`, measured): the next health check starts `inter` after the previous one ends, so a refused server is out after about fall × inter and a hung one after about fall × (inter + timeout). `httpchk` sends `GET ... HTTP/1.0` with no headers.
- **iperf3 and the journal** (`csa.net.congestion`): iperf3's server closes its listener between tests, so a test started the moment another ends can be refused (wait a second between them); `iperf3 -s` under journald needs `--forceflush`; `journalctl --since @SECONDS` includes the same second, so a check that reads only what came after its run takes a cursor first (`-n 1 --show-cursor`, then `--after-cursor`).
- **Caddy as a lab unit** (`csa.net.congestion`): `Type=notify` works through lab-enter; `ExecReload` must also run inside the machine, since the admin endpoint is the machine's 127.0.0.1:2019; `caddy adapt` gives the JSON the admin endpoint serves, so "the running site equals its file" is one comparison. aioquic's connect has no deadline of its own (wrap it in `asyncio.wait_for`).
- **certbot in a machine** (`csa.net.certificates`): a machine gets its own certbot folder by shipping `machines/<m>/letsencrypt/cli.ini` (the lab machine already has `/etc/letsencrypt`); `certbot@.service` with `certbot@.timer` runs it through lab-enter on a schedule; a deploy hook that habit-types `systemctl reload nginx` reloads the plain unit, which does nothing. Ubuntu's `python3-certifi` reads `/etc/ssl/certs/ca-certificates.crt`, so a lab root put there needs no `REQUESTS_CA_BUNDLE`.
- **strongSwan's habits** (`csa.net.ipsec`): `swanctl --list-conns`, even with `--raw`, shows neither proposals, `keyingtries` nor `start_action`, so a check that a connection lasts compares the live list with one from a charon started in `netlab verify`'s copy (`STRONGSWAN_CONF` pointing at a file that includes the machine's own and adds overrides works there); as a responder, strongSwan prefers its own proposal order; every charon logs as `charon-systemd[PID]`, so `journalctl -u strongswan@M` is the way to tell machines apart; on kernel 6.18 VTI traffic is forwarded without `disable_policy`. Dead peer detection, proved by behaviour (`csa.net.ipsec`'s fill-in): charon gives a peer up only after its whole retransmit sequence, about 165 s by default, so the lab gives the learner's gateway a `machines/<m>/strongswan.d/fast-clock.conf` (`retransmit_timeout = 2`, `retransmit_base = 1`, `retransmit_tries = 3`: 8 s), states both figures in its prompt, and its last check cuts the path with `netlab link ... silent` in **both** directions (cut one way, the peer's own packets keep arriving, and a gateway that hears anything within `dpd_delay` never asks), waits for the gateway's IKE_SA to go (`swanctl --list-sas` numbers each one, so a new one is told from the old), restores and waits for the tunnel. With `dpd_action = clear` the tunnel never returns; with no `dpd_delay` the old IKE_SA is held for the whole cut.
- **A veth end drops arriving packets bigger than its own MTU, silently.** The `mtu` word on a link's ends drops on arrival with no ICMP, so a path MTU black hole needs its narrow link between two routers that can send "fragmentation needed".
- **`netlab verify M -- CMD` prints the difference instead of running CMD when M differs,** so a probe check treats output it can't read as a failure.
- **Warm the resolver before timing anything by name** right after a boot: in `csa.net.troubleshooting`'s restart trial, the first lookup through Unbound took 1.4 s while it found its name server.
- **A capture on a router's outgoing interface never shows what its forward chain dropped**, since the drop comes before that capture point; an empty capture there points at the router itself.
- **nftables refuses `fwd` as a chain name** (it's a keyword); `forward` works.
- **A unit that failed at boot refuses an immediate restart.** A per-machine unit (`named@`, `unbound@` and the rest) that fails five times in a few seconds hits systemd's start limit, and `systemctl restart` is refused for about ten seconds. A solution or wrong fix that restarts such a unit runs `systemctl reset-failed UNIT` first (`csa.net.dns`' fill-in); a learner, who takes longer than that to fix a file, isn't affected.
- **BIND sends a NOTIFY about 5 s after a zone changes** (`notify-delay`), so a check or script that edits a primary waits for the secondary before it reads it.
- **`netlab verify` removes every `chk-*` namespace**, so a check that makes throwaway machines of its own doesn't run `verify` while they exist.
- **A check may offer a route of its own** to test a filter on routes the learner can't see (ADR-0018's third amendment): a kernel route added on a scenery router that redistributes kernel routes toward the learner through a route map limited to a fixed range (with `set ip next-hop peer-address`, or the learner's router refuses a next hop that is its own address), confirmed as advertised, watched for a few seconds, and removed in an `EXIT` trap. `csa.net.bgp`'s own-space checks are the example.
- **FRR 8.4's habits** (found writing `csa.net.bgp`): a route map edited while in use takes about 5 s to apply, so a solution defines its maps before applying them or waits in a loop; `vtysh` reads commands from standard input (`on edge vtysh <<'EOF' ... EOF`); FRR does send a route back to the peer it learned it from, which drops it as a loop, so a leak shows only for a prefix whose path doesn't hold the receiver's AS; a `network` line for a prefix not in the table shows as `inaccessible`; a session agrees its timers when it starts (the lower hold time wins), so `timers bgp` typed while a session is up changes nothing until `clear bgp *`, and a check that a learner set fast timers needs scenery that offers the defaults on its side (`neighbor X timers 60 180`, which FRR does write) and reads `bgpTimerHoldTimeMsecs` from `show bgp neighbors X json`, the agreed value, beside the file (`csa.net.bgp`'s build); FRR stores `timers bgp 60 9` as `3 9`. From `csa.net.bgp-steering`: two equal paths are installed as ECMP (FRR's default maximum-paths), so `show bgp` names one best while the kernel has both next hops, and checks read `ip route show PREFIX`; adding or removing `route-reflector-client` resets that neighbour's session; FRR writes `maximum-prefix` before the route-map lines, a BFD profile transmit-interval then receive-interval, and a profile at the default values as an empty block; a BGP session comes up while the far side's BFD is still down, and drops when a BFD session that was up goes down; a one-way `silent` cut ends a BGP session on both sides by the hold timer; a `maximum-prefix` teardown can't restart in under a minute, so a lab whose fault trips one costs a minute in every contract run.
- **Scenery the learner mustn't change** (an ISP, the cloud, the other side of a VPN) is sealed and checked with `intact`; a scenery daemon changed live is caught by its behaviour, or by `frr_saved` on it.
- **Addresses:** public ones from RFC 5737 (`192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`) and `2001:db8::/32`, sites in `10.0.0.0/8`, tunnel inside addresses as `/30`s from `169.254.0.0/16`, names under `.test`, private AS numbers (64512 to 65534).
- **The route-based VPN is a VTI** with `keyingtries = 0` in the learner's connection and the provider's `strongswan@` ordered to start first (a drop-in with `Before=`), or the tunnel doesn't come back after a restart.
- **Windows line endings:** netlab strips carriage returns from the topology and network files; other files in `machines/` are committed with LF (`.gitattributes`).

## A machine with a clock of its own

Every machine of a lab shares the kernel's one clock, which is the real clock of Docker's whole machine, so nothing here ever sets it ("Nothing sets the clock", above). A machine that needs a time of day of its own gets one from the base's clock kit, moved here from the identity-lab base in December 2026 so that the identity base and `lab-base-ds` use one copy (the Module 5 plan, [section 4.1](../../../docs/plans/cloud-module-5/MODULE-5-BRIEF.md), PR N2):

- **Its clock is an offset.** A machine with its own `/etc/faketimerc` (a lab's `machines/M/faketimerc`; on the identity base, every machine that runs `timesync`) holds how far its clock is from the real time, in seconds. `lab-enter` preloads libfaketime for everything started there, behind `faketime-noshm.so`, which keeps it out of `/dev/shm`. What libfaketime can't do (Python's `time.sleep`, Go) is in the identity base's README, ["Clocks"](../id/README.md#clocks).
- **Its hardware clock is scenery.** `machines/M/clock/hwclock` (sealed) says how far off it is (`+480`, `-5`, `+8m`); `machine-clocks.service` sets each such clock from it at every boot (`machine-clock boot`). `machine-clock offset M` and `machine-clock show` read them.
- **One `chrony@` for every base.** `run M chrony` starts `chrony@M`, which runs `chronyd-machine`: `chronyd -x -d -f /etc/chrony/chrony.conf`, with `-x` written there and never left to a lab's file (without it chronyd would set the real clock). On a machine without a `faketimerc` that is all it does, so a time server is the command the identity base's own unit ran. On a machine with one it also preloads `daemon-timestamps.so` (chronyd then stamps packets with the machine's clock, not the kernel's) and `FAKETIME_NO_CACHE=1`, and `chrony@M` wants `clock-follow@M`, which applies the correction `chronyd -x` works out to the machine's offset; on any other machine `clock-follow@` is skipped by its condition and the system stays `running`.
- **A host's AppArmor can't confine it.** AppArmor picks a program's profile by the path it is started from, even inside a privileged container, and a Linux machine with AppArmor may have profiles for some of the programs a machine runs: GitHub's `ubuntu-26.04` runner has ones named `hostname` and `/usr/sbin/chronyd`, which refuse those programs the preloads and `/etc/faketimerc`. So `lab-enter` names a machine by writing `/proc/sys/kernel/hostname` itself instead of running `hostname`, and `chronyd-machine` starts chronyd as `/usr/local/lib/netlab/chronyd`, a hard link the `Dockerfile` makes. Before that (until 2026-12-14, the faketime spike, #443), every command on a clocked machine on a runner printed `ERROR: ld.so: object '…/faketime-noshm.so' from LD_PRELOAD cannot be preloaded` twice, and chronyd read the real clock, so no clock ever followed it. Docker Desktop has no AppArmor, so neither showed there. The runner also enforces profiles for `tcpdump`, `tshark` (and the `dumpcap` it starts), `dig`, `nslookup`, `nc.openbsd`, `ssh-keyscan` and FRR's `bgpd`, `ospfd`, `ospf6d` and `staticd` (not `zebra`, `named` or `unbound`), seen in `/sys/kernel/security/apparmor/profiles` from inside a lab container (2026-12-14, the captures spike, #450). What each did to a lab there, in a container booted as a lab is: `dig`, `nslookup` and `nc` gave the same answers as on Docker Desktop (`tcp_state` still tells open from refused); `tcpdump` captured every packet, with `-Z root` or without, to any file name, though the profile confined it and the kernel logged refusals; and a live `tshark` capture saw 0 packets (its `dumpcap` printed a `libibverbs` warning that `tshark` couldn't read; `tshark -r` reads a file fine). Yet a latency check's capture on the edge came out empty on the runner and let plain HTTP pass (#446), for a reason the spike couldn't reproduce. So the checks capture with their own tcpdump, `/usr/local/lib/netlab/tcpdump` (`$NETLAB_TCPDUMP`), a hard link the `Dockerfile` makes, which no profile confines, through `pcap`, `capture` and `pcap_count`; a capture that couldn't run is an error, never a clean result, and a check that expects traffic refuses one that saw nothing. A check never captures with `tshark`. On a clocked machine an enforced profile also gets the real clock and prints the loader's warning, so a check that reads such a program there should read stdout only (`2> /dev/null`, never `2>&1`); the runner's `tcpdump` also prints a `libibverbs` warning on stderr, whatever its name.
- **Honest time servers run on the real clock**: a time server gets no `faketimerc` unless it is meant to be wrong (the time brief's L8: one boot in six once left a libfaketime time server 8 ms off, cause unknown).

On a lab with no `faketimerc` (every Module 3 lab) none of this does anything: `machine-clocks.service` finds no clock to set and `lab-enter` preloads nothing.

## Kernel needs

The base asks Docker's machine's kernel for these. Each loads on demand when a privileged container first uses it. Seen on Docker Desktop 29.8.2 (kernel 6.18.33.2-microsoft-standard-WSL2) on 2026-11-11, and on GitHub's `ubuntu-26.04` runner (image 20261101.186.1) on 2026-11-12, where the six probe labs in `csa.net.base-probes` kept their contracts with no `modprobe` step (the CI spike, #253). That probe topic is gone since #275: each probe's lab moved into the topic it was written for, some under a new name, so a probe's name in the table may no longer be a folder. No row is untried any more (2026-11-15); a new one would fall back to a `sudo modprobe` step in `.github/workflows/labs.yml` if the first lab that needs it fails there.

| Need | Topics | Docker Desktop | GitHub's runner |
| --- | --- | --- | --- |
| veth, bridges, namespaces, per-namespace `ip_forward` and `rp_filter` | all | works | works (every probe) |
| nftables NAT (`nf_nat`, `nft_chain_nat`, masquerade) | NAT, IPv6, transport | works | works (`example-nat-gateway`, `proto-services`) |
| nftables `netdev` ingress (`netlab link ... silent`) | routing, BGP steering, checkpoint part 3 | works | works (`csa.net.bgp-steering`'s checks, #269) |
| `ip_gre` | layers | works | works (`debug-big-downloads-hang`, now `csa.net.layers`' debug) |
| `xfrm_user`, `esp4`, `ip_vti` | IPsec, checkpoint part 3 | works (with the standard plugins only) | works (`proto-bgp-over-vti`) |
| `sch_netem` | transport, congestion, troubleshooting, the `netem` word | works, delays egress only | works (`probe-bbr-throughput`, `proto-services`) |
| `tcp_bbr` | congestion | works, loads from a machine's `sysctl.d` | works: BBR cleared 25 Mbit/s three times (`probe-bbr-throughput`) |
| nftables `reset tcp option window` | transport | works | works (`csa.net.transport`'s debug, `debug-slow-replication`, #266) |
| IPv6 in namespaces, forwarding, SLAAC | IPv6, NAT | works | works (`debug-ipv6-half-works`) |
| `fib_multipath_hash_policy` per namespace | routing, checkpoint part 2 | works | works (Checkpoint 3 part 2's both-tunnels check, #275) |

## Files here

| File | What it is |
| --- | --- |
| `Dockerfile` | the image, three layers after a throwaway compiling stage |
| `netlab` | the engine: the topology's words, `up`, `down`, `restart`, `show`, `link`, `verify`, `enable`, `seal`, `intact` |
| `network-up` | runs a machine's `/etc/network/up` and names the line that fails |
| `machine-state` | a machine's network configuration, normalised, for `netlab verify` |
| `lab-enter` | what makes a namespace a machine: its `/run`, state folders, hostname and no domain name (so FRR never writes `domainname localdomain`); and, only for a machine with its own `/etc/faketimerc`, its own clock (libfaketime, behind `faketime-noshm`); `NETLAB_REAL_CLOCK=1` leaves the clock out for one program |
| `on` | `on MACHINE [COMMAND...]` |
| `checklib.sh` | the check helpers |
| `cors-verdict` | the Fetch standard's CORS check and preflight rules, for checks (its cases are `tools/tests/test_cors_verdict.py`; `csa.net.http-semantics`' write lab keeps an identical copy) |
| `not-here`, `plain-units` | the plain daemon units that say what to type |
| `units/` | `netlab.service`, the per-machine units (`chrony@` and `clock-follow@` among them) and `machine-clocks.service` |
| `machine-clock`, `chronyd-machine`, `clock-follow` | the clock kit's scripts: each machine's clock from its hardware clock at boot; chronyd always with `-x`; the correction applied |
| `c/` | the clock kit's two preloads, `faketime-noshm.c` and `daemon-timestamps.c`, compiled in the `Dockerfile`'s throwaway stage |
| `strongswan.d/` | charon's settings for every machine that runs strongSwan, and swanctl's plugin list |
| `sysctl.d-README` | the note in every machine's `/etc/sysctl.d/` |
| `looking-glass`, `holdconns`, `holdserver`, `web-svc` | helpers in `/usr/local/bin` |
| `date` | `/usr/local/bin/date`: refuses to set the clock, passes everything else to `/usr/bin/date` |

## Size and time

On the owner's PC (2026-11-11): the first build of layer 2 about 45 s, a build with nothing changed about 2 s, a lab's own image on the base a few seconds. Docker Desktop reports the image as 659 MB (467 MB on disk inside it; tshark's library is the largest part, about 125 MB). A five-machine lab boots in 2 to 3 s, `sudo netlab restart` takes 1.5 to 2.5 s, `netlab verify` about 1 s for five machines and 2 to 5 s for nine, and the two probe labs' contract runs, restart trial included, 3 to 4.5 minutes each (2026-11-12: 195 s for the nine-machine one, 258 s for the VTI one). The CI cost is in ADR-0018's third amendment.
