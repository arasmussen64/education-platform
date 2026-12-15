# Writing brief: `csa.auto.config-management` (topic 71), Configuration management

Design only; nothing here is in the repository. Written 2026-12-15. Sources were fetched with `curl` into `sources/` and turned into text with `sources/t3.py` (block tags become line breaks, inline tags vanish, so sentences stay whole); each fact says "read as text" with its file. Everything marked **tried** ran on 2026-12-15 in Docker Desktop 29.10.1 (kernel 6.18.33.2-microsoft-standard-WSL2, 8 CPUs, shared all afternoon with other designers' contracts, so every time below is a busy machine's), in containers started as `labcheck` starts a systemd lab. Prototypes, under `prototypes/`: `base/` (the layer, `m6proto-cm-base`, with `files/cmlib.sh`, the checks' helpers); `build/`, `debug/`, `fill/`, `write/` (each lab's Dockerfile, scenery, `checks.yaml`, `solution.sh`, `wrong/*.sh`, the `make-wrong.py` that wrote the wrong fixes, and `contract-run*.txt`); `legacy/` (Puppet 8.4 and Cinc 19.4.46 run offline, their real output); `python/` (three browser exercises, run through a copy of `harness/cli.py`), `predict/`, `pyodide/` (all of them under the repository's Pyodide 314.0.7 in Node); `contract.py` (the git designer's copy of `labcheck test`: pristine fails, solution passes and again after `docker restart`, each named check alone on a fresh solved lab, each wrong fix refused by its named check).

## 0. Settled first: three real servers inside one lab container

Configuration management is learnt only against servers that differ. **The network base can't give that**: its machines share `/usr`, `/home`, users, the dpkg database and systemd (its README, "Machines"), so `apt install nginx` on "web1" installs it everywhere. Several containers per lab would need `labcheck` to start groups. **What works, tried:** inside one privileged systemd lab container, three `systemd-nspawn` containers (`web1`, `web2`, `db1`), each a whole Ubuntu 24.04 with its own systemd, `sshd`, `/etc`, users and dpkg database, on a bridge `lab0` (10.0.6.0/24); the lab container is the **control node** where the learner works. Checks reach in with `systemctl -M web1 ...`, `systemd-run -M web1 --wait -q -P CMD` or by reading `/var/lib/machines/web1/...`; the learner reaches the servers only over SSH as `deploy` (key, passwordless `sudo`, like a cloud image's default user).

| Measured (busy PC) | Value |
| --- | --- |
| Image | **877 MB**; the three servers and a pristine copy add **212 MB** in one layer, because their `/usr` is shared by hard links (dpkg replaces files by renaming, so an install on one server never reaches another: tried, nginx on web1 only) |
| Boot to every server answering SSH | **4.8 s** (`NotifyReady=yes` in each `.nspawn` file and a unit that waits on port 22 with bash's `/dev/tcp`, so `labcheck`'s `wait_for_boot` covers the servers) |
| First converge of the build (17 tasks, three servers) | 16 to 22 s; a run that changes nothing 9.7 s quiet, 18 to 29 s while other contracts ran |
| `docker restart` | passes; shutdown bounded (`DefaultTimeoutStopSec=5s` inside, `TimeoutStopSec=10s` outside): without it a server holding an SSH session took 35 to 90 s to stop |

**Ansible: which one.** Ubuntu 24.04's archive has `ansible-core` 2.16.3, an ended line (fact 1). The newest, 2.22.1, needs Python 3.13, which 24.04 lacks. **`ansible-core==2.21.7` pinned with pip in `/opt/ansible`** (control node Python 3.12 to 3.14; security fixes to May 2027, end of life November 2027: fact 2), with `cryptography==46.0.3` beside it (51.0.1 prints a `CryptographyDeprecationWarning` on every command: tried). GPL-3.0-or-later (fact 3). Only `ansible.builtin` modules (`authorized_key` and `sysctl` live in `ansible.posix`; the labs don't need them).

**Chef and Puppet: read in the labs, run once by the writer.** Both run offline, free, without an account (tried: Ubuntu's `puppet-agent` 8.4.0, 62 MB; Cinc Client 19.4.46, Chef's code under Apache-2.0 with no EULA, 205 MB, pinned by sha256: facts 15 to 21). Their real output feeds the recall items. In the build the learner **reads** a Puppet manifest and a Chef recipe and rebuilds their effect in Ansible; the checks prove the reading by the servers' state, for 0 MB in the image.

## 1. What the learner will be able to do

1. **Write Ansible that describes a state**: an inventory with groups and per-host settings, `ansible.cfg`, plays of `ansible.builtin` modules (`apt`, `user`, `file`, `copy`, `template`, `service`), `become`, variables and which wins, Jinja2 templates, a role.
2. **Prove a playbook idempotent**: a second run reports `changed=0` and really changes nothing; read a recap; find the task that isn't (a `shell` step, two tasks owning one file, `changed_when: false` hiding a change); find drift with check and diff mode; restart a service only when its settings change (handlers), and know when a handler is lost.
3. **Keep secrets out of the project and the logs**: Ansible Vault, the password file outside the repository (Module 4's secret zero), `no_log`, and what `--diff` prints.
4. **Read Puppet and Chef** well enough to take over a legacy estate, and turn what they describe into Ansible.
5. **Judge configure-in-place against an image**, and say how fast and how safely a change reaches a fleet.

**The six-month core** (the review pool is built round it):

- A playbook says what must be true; each module looks first and acts only if the server differs. A second run that reports changes is a script in disguise: it restarts services for nothing and hides real drift.
- `ok` is "already so", `changed` is "made so"; `changed=0 failed=0 unreachable=0` on every host is the test. `--check --diff` shows drift without fixing it; `shell` and `command` do nothing in check mode.
- A handler runs once, at the end of the play, only when notified; if the play fails on that host first, it is lost and the service keeps its old settings.
- YAML 1.1 again: `mode: 644` is six hundred and forty-four, applied as octal 1204 (`--w----r-T`); `no` is `False`, which a template writes as `PermitRootLogin False`. Quote modes and words.
- Secrets live encrypted (`ansible-vault`), the password outside the project, and a task that writes one says `no_log: true`, because `--diff` prints file contents.
- Puppet and Chef describe the same resources and the same "restart when this changes" (`notify`, `notifies`); their agents pull every 30 minutes where Ansible pushes over SSH.
- Bake what every server shares into an image and replace servers; configure in place what lives long or can't be replaced; roll out a few servers at a time, the first alone.

## 2. Prerequisites and terms

**Recommended `prerequisites:`** `[csa.m1.checkpoint, py.m6.checkpoint, csa.sec.secrets, csa.auto.apis]`: Checkpoint 1 is everything the labs automate (packages, users, units, the SSH baseline); `csa.sec.secrets` taught secret zero, secret sprawl and "a pushed secret is revoked", which Vault builds on; `csa.auto.apis` owns YAML's traps, which this topic applies to Ansible and never re-teaches. Add `csa.auto.containers` if it comes first (recommended).

**Builds on (for the writer):**

| Topic | What this topic uses |
| --- | --- |
| `csa.linux.packages` | `apt`, `name=version` pins, the local repository pattern, and its terms **configuration drift**, **golden image**, **immutable server** ("later modules build it with Packer": this is the first). |
| `csa.linux.permissions`, `csa.linux.hardening`, `csa.linux.services` | **service user**, **SSH**, **private key**, `sudo`; **hardening** and the keys-only, no-root baseline; **unit file**, `enable`, restart against reload. The labs automate exactly these. |
| `csa.linux.scripting` | **idempotency** ("safe to repeat"): used, never redefined. A playbook is that idea made the tool's job. |
| `csa.net.http-semantics` | **idempotent** (said of a request): used in prose only. |
| `csa.linux.boot` | **cloud-init**, **user data**: the "configure at first boot" half of part 3. |
| `csa.sec.secrets` | **secret**, **secret sprawl**, **secret zero**, **secrets manager**: the vault password file is the project's secret zero. |
| `csa.auto.apis` (69), `csa.auto.git` (65) | **YAML**, **implicit typing**, **Norway problem** (this topic adds only Ansible's two traps, fact 9); a project in a repository, the password file in `.gitignore`. |

**Terms this topic defines** (searched every `content/topics/*/glossary.yaml` on 2026-12-15; none taken). Bare words that already mean something in the track get a phrase, because a glossary term marks every csa lesson that uses it: `module` (`HSM`'s alias), `role` (RBAC and IAM roles), `handler` (signal handlers in `csa.linux.processes`), `inventory` (Checkpoint 6's estate inventory), `resource` (OAuth's, the clouds'):

**configuration management**, **desired state**, **control node**, **managed node**, **Ansible inventory**, **playbook** (a play is defined inside its entry: "play" is too common a word), **Ansible module**, **Ansible handler**, **Ansible role**, **Ansible fact**, **ad-hoc command**, **Jinja2** (alias Jinja), **check mode** (alias dry run), **diff mode**, **Ansible Vault**, **vault password file**, **pull model** (one entry for the pair: the definition says push too), **Puppet manifest**, **Chef recipe** (alias cookbook), **noop mode** (aliases noop, why-run mode).

**Plain words, no entry:** task, play, `become` ("`sudo` for Ansible"), forks, `serial`, recap, `ok`/`changed`, `validate`, `no_log`, group_vars, host_vars, Hiera, ERB, agent, Puppet's catalog (one sentence), canary (Module 18's and 22's), Packer (named; `csa.compute.images` owns it), Salt and CFEngine (named once).

**Left to neighbours:** building images (`csa.auto.containers`, 70; golden VM images with Packer, `csa.compute.images`, 131); declarative state and drift of cloud resources (`csa.iac.concepts`, 97; `csa.iac.drift`, 198); playbooks and `ansible-lint` in a pipeline (`csa.auto.ci`, 72); canary releases as a practice (Modules 18, 22); YAML (69).

**Where I disagree with the first cut.** On ownership, nowhere. The spec line should say "write idempotent Ansible playbooks **and roles, with secrets in Vault**": Vault is half the build and the debug.

## 3. Skills

| Skill | What it covers |
| --- | --- |
| `write-playbooks` | Control node, managed nodes, SSH; INI inventory with groups and `[all:vars]`, `group_vars/`, `host_vars/`; `ansible.cfg` (the first of `ANSIBLE_CONFIG`, `./ansible.cfg`, `~/.ansible.cfg`, `/etc/ansible/ansible.cfg`, and no other); plays and tasks with `apt` (`name=version`, `update_cache`, `cache_valid_time`), `user`, `file`, `copy`, `template`, `service`; `become`; `ansible all -m ping`; Jinja2, `inventory_hostname`, `ansible_facts`; which variable wins (`-e` always, a host over its group, role defaults lowest); a role's folders. **Doing skill: the worked example, the build.** |
| `prove-idempotence` | Desired state against steps; `ok`, `changed`, the recap; the second run as the test; `command`/`shell` (always changed unless `creates`/`changed_when`; skipped in check mode); two tasks owning one file; `--check`, `--diff`; handlers (once, at the end, only if notified, lost when the host fails first, `--force-handlers`); `validate:`. **The Python write, the fill-in, the write lab, the build, the debug.** |
| `vault-and-secrets` | `ansible-vault encrypt`/`view`/`edit`; `$ANSIBLE_VAULT;1.1;AES256`; `vault_password_file` outside the project; a vaulted `group_vars` file needs the password on every run; `no_log`, `diff: false`; `--diff` prints a vaulted value in 2.21 and `$REDACTED$` from 2.22 (both tried). **The build, the debug.** |
| `read-chef-and-puppet` | Puppet: `type { 'title': attr => value }`, `ensure` (`present`, `running`, a version), `require`, `notify`/`subscribe`/`~>`, classes with parameters, `node` blocks, `lookup()`, `--noop`; a failed resource skips only what depends on it. Chef: `resource 'name' do ... end`, `notifies ... :delayed`, `node['hostname']`, ERB, why-run. Agents pull every 30 minutes (Puppet's default, tried). **The build (the legacy code is its specification), recall with real output.** |
| `image-or-configure` | Mutable and immutable servers (the packages topic's terms); bake what's shared, configure at boot what differs, configure in place what lives long; configuration management inside the image build; drift found by a scheduled `--check`; how long a change takes (forks, `serial` batches, a first server alone); the GCE 2016 story. **Calculation skill: four estimates; the explain.** |

## 4. Lesson plan

About 4,300 words in three parts of about 30 minutes, cut at the `<Check>` items. The main resource, the Ansible documentation's "Ansible playbooks" page, is copied (section 6) and placed in part 1; the lesson's own text carries everything the items ask.

**`<Puzzle>`** (first inside `<Intro>`; 45 words, answer 118):

> `<Puzzle question="The same Ansible playbook runs twice against the same three servers, a minute apart, and nobody touched them in between. The first run reports changed=9 on each. What should the second report, and what would changed=9 again tell you?">`
>
> Zero changes. A playbook describes how the servers should be, not steps to take: each task first looks, and acts only when the server differs. Run again on servers that already match, every task finds nothing to do and says `ok`. If the second run says `changed=9` again, some tasks don't look before they act: they are a shell script wearing a playbook's clothes. They rewrite files and restart services every night for nothing, and worse, a real change made by hand would hide among the noise. That second run is the test of a playbook, and the first idea of this topic.

**Part 1: from steps to a state** (about 1,450 words).

1. **Module 1, by hand, three times.** Checkpoint 1 set up one server by hand. Now there are three, next year thirty; by hand they drift (**configuration drift**, the packages topic's word); a script runs steps (`useradd` fails the second time, `echo >>` adds a line every night). **Configuration management** holds the **desired state** of many servers in files and makes each match it, as often as you like. Ansible, Puppet, Chef, Salt.
2. **How Ansible works.** A **control node** (the lab machine) and **managed nodes** over SSH, with nothing installed on them but Python and `sshd`. An **Ansible inventory** names them in groups; `ansible.cfg` in the project says which inventory and how. An **ad-hoc command** (`ansible all -m ping`) runs one **Ansible module** everywhere. `<Figure name="push-and-pull">` (left half, below).
3. **A playbook.** Plays map groups to tasks; a task calls one module with arguments that describe a state; `become: true` is `sudo`. Output per task: `ok`, `changed`, `failed`; the recap, a line a host. The second run is all `ok`. `<Check item="mcq-what-changed-means" />`
4. **Why modules can, and scripts can't.** `apt` asks dpkg, `user` reads `/etc/passwd`, `copy` compares checksums. `command` and `shell` can't know what a command did, so they report `changed` every time unless told (`creates:`, `changed_when:`). A module wherever one exists. This is `write-ensure-line`'s idea: look, act only if needed, say whether you acted. `<Check item="mcq-shell-every-run" />`
5. `<Resource index={0} />`, introduced as "the tool's own description of the same idea; its example installs Apache, ours nginx".
6. **Facts and variables.** **Ansible facts** (`ansible_facts['hostname']`) against `inventory_hostname`; variables from the play, `group_vars/`, `host_vars/`, `-e`; `-e` always wins, a host's own beats its group's, a role's defaults lose to all (fact 8). `<Check item="mcq-which-value-wins" />`

**Part 2: playbooks that stay true** (about 1,450 words).

7. **Templates.** **Jinja2**: `{{ variable }}` in a file, rendered per server. Chef's ERB is the same idea (part 3).
8. **Handlers.** An **Ansible handler** runs only when a task that `changed` names it in `notify:`, once, at the end of the play, however many tasks notified it (fact 10). Two traps, tried: a task without `notify:` puts the new file in place and the service keeps the old one (the build's `no-handler-for-site`); and a play that fails on a host after a notify skips that host's handlers, so the next run finds the file right, notifies nothing, and the service never picks it up (fact 11; `--force-handlers`). `<Check item="mcq-handler-lost" />`
9. **`validate:`.** `validate: /usr/sbin/sshd -t -f %s` runs sshd's own test on the new file and refuses it if sshd would; the SSH baseline is where it matters (a wrong `sshd_config` locks everyone out). Tried: a template rendering `PermitRootLogin False` fails the task with sshd's `unsupported option "False"`, and the server keeps its working file.
10. **YAML in Ansible.** One paragraph back to `csa.auto.apis`, then Ansible's own two traps, tried with 2.21.7 (fact 9): `mode: 644` gives 1204, `--w----r-T`, with no warning; `permit_root_login: no` renders `PermitRootLogin False`. The copy module's docs say quote the mode or give a leading zero (fact 12). `<Check item="predict-mode-644" />`
11. **Check mode and diff mode.** `--check` reports what would change and changes nothing; `--diff` shows each file's before and after; together they find drift. Modules without check-mode support, `shell` and `command` among them, do nothing and report nothing (fact 13), so a playbook of shell steps can't show drift. `<Check item="mcq-check-mode-shell" />`
12. **Roles.** A folder of fixed shape (`tasks/main.yml`, `handlers/main.yml`, `templates/`, `defaults/main.yml`) a play lists under `roles:`; its tasks print as `shop_web : nginx is installed`.
13. **Vault.** `ansible-vault encrypt group_vars/all/vault.yml` replaces the file with `$ANSIBLE_VAULT;1.1;AES256` and hex; Ansible decrypts it in memory with the **vault password file** named in `ansible.cfg` and kept outside the project (and in `.gitignore`): the project's secret zero. Then the logs: `--diff` prints a file's new contents, so a task that writes a secret says `no_log: true` (or `diff: false`). Tried: 2.21.7 printed the vaulted token in full; 2.22.1 printed `$REDACTED$`, and a token from a plain file in full; the docs call masking a complement to `no_log`, not a replacement (fact 14). `<Check item="mcq-diff-leaks" />`

**Part 3: other people's code, and the right tool** (about 1,400 words).

14. **Pull, not push.** Puppet and Chef run an agent on every server that asks a central server for its configuration on a schedule (Puppet's `runinterval`: 1800 s, tried, fact 17): the **pull model**. Ansible pushes when someone (or a pipeline) runs it. Pull corrects drift by itself; push needs its own schedule and SSH to every server. `<Figure name="push-and-pull">`, right half.
15. **Reading a Puppet manifest.** A manifest of the lesson's own, never the build's (that would hand the build over), line by line against Ansible: `package { 'x': ensure => '2.1' }` is `apt: name=x=2.1`; `file { ...: mode => '0640', notify => Service['x'] }` is `copy:` with a handler; `service { ...: ensure => running, enable => true }`; a class parameter is a role default, a `node` block's value is `host_vars`; `lookup()` reads Hiera, Puppet's Vault. A failed resource skips only what depends on it (tried: a missing package skipped the settings file and the service, and still created the user, fact 15). `--noop` is check mode; its notices read `current_value 'absent', should be 'present' (noop)` (fact 16). `<Check item="mcq-puppet-notify" />`
16. **Reading a Chef recipe.** Again the lesson's own: `notifies :reload, 'service[nginx]', :delayed` queues the reload to the run's end like a handler, `:immediately` doesn't wait (fact 19); `node['hostname']` is a fact; ERB's `<%= %>` is Jinja2's `{{ }}`; `--why-run` is check mode (fact 20). Cinc is Chef's client, free (fact 18); OpenVox, Puppet continued by its community (fact 21). A table: Ansible, Puppet, Chef, for package, templated file, service, restart on change, per-host value, secret, dry run, how it runs.
17. **Taking over a legacy estate.** Read it, run it in noop or why-run to see what it believes, write the Ansible, prove it on one server with `--check --diff` before the agent is switched off, then the rest. The build is that job.
18. **When configuration management is the wrong tool.** The immutable server, tool in hand, as a table: an autoscaled or often-replaced fleet (bake an image; per-instance values at first boot with cloud-init); containers (the image is the configuration: topic 70); long-lived servers you can't replace (configure in place, on a schedule, `--check` for drift); the image build itself (Packer runs a playbook: configuration management moves into the build). Costs: an image is a rebuild and a rollout per change; in place, servers drift and a run can fail halfway across a fleet. One sentence recalls the routing topic's Datadog story, a change made in place everywhere at once. `<Check item="mcq-image-or-playbook" />`
19. **How fast a change reaches a fleet.** Each task runs on all hosts before the next, five at a time by default (fact 22): 200 servers at 90 s each is 40 rounds, an hour. `serial:` makes batches that finish one after another: `"25%"` of 21 servers is 5, 5, 5, 5, 1; `[1, 5, "50%"]` is 1, 5, 10, 5, a first server alone (tried, fact 23); `max_fail_percentage` stops the rollout when a batch fails. `<Check item="est-serial-batches" />` Then the story.

**`<Story>`** (after idea 19): **"Google Compute Engine loses its addresses, 2016"**, `source="https://status.cloud.google.com/incident/compute/16007"`, `sourceTitle="Google Compute Engine Incident #16007"` (the page's heading; its `<title>` is only "Google Cloud Status Dashboard"), `license="linked, not copied"`. Read as text (`sources/gce16007.txt`, fact 24). In our words, at most 200: engineers removed an unused block of addresses from the network's configuration and told the automation to push it; the configuration management software found two files out of step, and a bug made it drop every Compute Engine block instead of keeping the last good configuration; the canary site saw the new configuration was unsafe, but a second bug never passed that verdict back, so the rollout went on site by site until no site announced the addresses: 18 minutes without external connectivity in every region. The engineers reverted before they knew the cause. The lesson: a first server alone protects you only if its verdict stops the push (`max_fail_percentage`), and a change that removes something deserves a check of what is left. No more detail than the report gives.

**`<Recap>`:** the seven bullets of section 1's core.

**Placed `<Check>`s** (eight, each its own case, none echoing its paragraph: the writer checks this against Module 5's finding): `mcq-what-changed-means`, `mcq-shell-every-run`, `mcq-which-value-wins`, `mcq-handler-lost`, `predict-mode-644`, `mcq-check-mode-shell`, `mcq-puppet-notify`, `est-serial-batches` (30 servers, not the paragraph's 21). If a part runs long, `mcq-which-value-wins` moves to the ladder.

**`<Figure>` ideas** (both new): **`push-and-pull`**, a drawing (two panels stacked at 390 px, text at least 11 px): a control node's arrows to three servers, "SSH, when you run it"; three agents' arrows to a Puppet server, "every 30 minutes". **`rollout`**, to try: batches over time for N servers, forks, `serial` (none, a number, a percentage, "1 then N") and minutes a server, with the total; sums in `rollout.ts` with tests (a batch takes `ceil(batch / forks) × minutes`; sizes `int(N × percent / 100)`, at least 1, the last list entry repeating, fact 23). If only one, this one.

## 5. Verified facts

Read or tried on 2026-12-15. Quotations are the page's own text. Numbers have gaps where facts were merged.

| # | Claim | Source |
| --- | --- | --- |
| 1 | Ubuntu 24.04: `ansible-core` 2.16.3-0ubuntu2, `ansible` 9.2.0, `puppet-agent` 8.4.0-1, `systemd-container` 255.4-1ubuntu8.19. | tried, `apt-cache policy` |
| 2 | Support matrix: 2.22 "GA: Nov 2026 ... Security: Nov 2027", EOL May 2028, control node "Python 3.13 - 3.15"; 2.21 "GA: May 2026 / Critical: Nov 2026 / Security: May 2027 / Nov 2027", control node "Python 3.12 - 3.14", target "Python 3.9 - 3.14". | read as text, https://docs.ansible.com/projects/ansible/latest/reference_appendices/release_and_maintenance.html (`rel-maint.txt`) |
| 3 | PyPI: `ansible-core` 2.22.1 needs Python `>=3.13`, licence `GPL-3.0-or-later`; 2.21.7 needs `>=3.12` (2026-11-30). | read, https://pypi.org/pypi/ansible-core/json (`ansible-core.json`) |
| 4 | 2.21.7 on Python 3.12 drives the servers (`cryptography` 51.0.1 warns on every command, 46.0.3 doesn't); nspawn boots in a privileged systemd container with `--cgroupns=private`, `PrivateUsers=no`, `Bridge=lab0`, and `NotifyReady=yes` holds the outer boot until each guest is up. | tried, `base/` |
| 6 | `apt`'s `cache_valid_time` judged a never-updated cache fresh (the lists folder had the build's time): "No package matching 'nginx' is available". | tried |
| 7 | "ANSIBLE_CONFIG (environment variable if set) / ansible.cfg (in the current directory) / ~/.ansible.cfg (in the home directory) / /etc/ansible/ansible.cfg ... use the first file found, all others are ignored." `DEFAULT_FORKS` default 5. | read as text, .../reference_appendices/config.html (`ans-config.txt`) |
| 8 | "Extra vars (for example, -e "user=my_user")(always win precedence)"; "Host or inventory variables override role defaults". | read as text, .../playbook_guide/playbooks_variables.html |
| 9 | 2.21.7: `mode: 644` → `1204 --w----r-T`, no warning; `0644`, `"0644"`, `u=rw,g=r,o=r` → `644`; `permit_root_login: no` → `PermitRootLogin False`; `"no"` → `no`; `22:30` → `1350`; `1.10` → `1.1`. `sshd -t` on `PermitRootLogin False`: `unsupported option "False".`, exit 255. | tried |
| 10 | "Handlers are executed in the order they are defined in the handlers section ... Notifying the same handler multiple times will result in executing the handler only once". | read as text, .../playbooks_handlers.html |
| 11 | "Handlers and failure ... another task fails later in the play, by default the handler does not run on that host ... --force-handlers ... force_handlers: True". Tried: template changed and notified, a later task failed, the next run reported the template `ok` and no handler ran. | read as text, .../playbooks_error_handling.html (`ans-error.txt`); tried |
| 12 | copy, `mode`: "add a leading zero ... (like 0644 or 01777) or quote it (like '644' or '1777') ... Giving Ansible a number without following one of these rules will end up with a decimal number which will have unexpected results." | read as text, .../collections/ansible/builtin/copy_module.html |
| 13 | "Modules that do not support check mode report nothing and do nothing." "Because the --diff option can reveal sensitive information, you can disable it for a task by specifying diff: false." | read as text, .../playbooks_checkmode.html |
| 14 | 2.21.7 `--diff` printed a vaulted value (`+tok-7f3a9c`); `no_log: true` and `diff: false` each hid it. 2.22.1: `+$REDACTED$` for the vaulted value, a plain one in full. Docs: "Starting with ansible-core 2.22, Ansible also masks known secrets ... it complements no_log rather than replacing it." No password: `Attempting to decrypt but no vault secrets found.` | tried (2.22.1 in `python:3.13-slim`); read as text, .../reference_appendices/logging.html |
| 15 | Puppet 8.4, package unavailable: `Package[shop-agent]/ensure: change from 'purged' to '1.0' failed`, yet `User[shop-agent]/ensure: created`; the file and the service: `Skipping because of failed dependencies`. Once converged, an apply changes nothing. | tried, `legacy/puppet-apply.txt` |
| 16 | Verbatim notices: `.../Package[shop-agent]/ensure: current_value 'purged', should be '1.0' (noop)`; `File[/etc/shop/agent.token]/mode: current_value '0644', should be '0600' (noop)`; `Service[shop-agent]: Would have triggered 'refresh' from 2 events`; the real run `Triggered 'refresh' from 2 events`. | tried, `legacy/puppet-noop.txt`, `puppet-apply.txt` |
| 17 | `puppet config print runinterval` → `1800`. "notify — Applies a resource before the target resource. The target resource refreshes if the notifying resource changes." | tried; read as text, https://docs.openvoxproject.org/openvox/latest/lang_relationships.html (`ov-rel.txt`) |
| 18 | Cinc: "Same code, same compatibility, no EULA — released under Apache 2.0." `cinc_19.4.46-2_amd64.deb` sha256 `e2c2f45f7b3f887918689eae8b139df41df25e90864a621266da5c5d0fcb8e0b`, 193 MB installed. Chef: "Chef Infra Client 19.x is the current LTS release." | read, https://cinc.sh/, downloads.cinc.sh's metadata (`cinc-meta.json`), https://docs.chef.io/versions/ |
| 19 | ":delayed Default. Specifies that a notification should be queued up, and then executed at the end of a Chef Infra Client run. :immediate, :immediately Specifies that a notification should be run immediately". | read as text, https://docs.chef.io/client/19/resources/bundled/ (`chef-bundled.txt`) |
| 20 | `cinc-client --local-mode` on `web.rb`: why-run `6/7 resources would have been updated`; converged, then `0/6 resources updated`; after drift, why-run showed the diff and `Would reload service service[nginx]`, and the run reloaded at the end. Chef warned `sites-enabled/default` "is really a symlink ... Managing the source file instead"; Ansible's `template` replaced the link with a file. | tried, `legacy/cinc-run*.txt` |
| 21 | OpenVox: "the community-maintained open source implementation of Puppet ... In late 2024, its corporate owner moved development behind closed doors ... That fork is OpenVox." Apache-2.0; releases 9.5.0 and 8.34.0. | read as text, https://openvoxproject.org/, https://github.com/OpenVoxProject/openvox |
| 22 | "By default, Ansible runs each task on all hosts affected by a play before starting the next task on any host, using 5 forks." `serial` "completes the play on the specified number or percentage of hosts before starting the next batch". `ansible-config dump`: forks 5, strategy linear. | read as text, .../playbooks_strategies.html; tried |
| 23 | 21 hosts: `serial: [1, 5, "50%"]` → batches 1, 5, 10, 5; `serial: "25%"` → 5, 5, 5, 5, 1. | tried, local-connection hosts |
| 24 | GCE 16007: "instances in all regions lost external connectivity for a total of 18 minutes"; the configuration management software "removed all GCE IP blocks from the new configuration"; "the canary step correctly identified that the new configuration was unsafe ... a second software bug ... did not propagate the canary step's conclusion back to the push process"; "detection to decision to revert to the end of the outage was thus just 18 minutes". | read as text, https://status.cloud.google.com/incident/compute/16007 (`gce16007.txt`) |
| 25 | The "Ansible playbooks" page's source, `docs/docsite/rst/playbook_guide/playbooks_intro.rst`, is in `ansible/ansible-documentation`, licence GPL-3.0 (`COPYING`); the page itself says only "Copyright Ansible project contributors." | read, GitHub's licence API; raw `.rst` (200) |

## 6. Resources

| # | Resource | Licence (as read) | Use |
| --- | --- | --- | --- |
| 0 | "Ansible playbooks", https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_intro.html (about 1,480 words) | GPL-3.0 by its repository's `COPYING` (fact 25); no licence on the page | **embed** if the owner's ruling on a page's repository licence (the CLI brief's question 5) allows; needs a `SITES` line for `docs.ansible.com`. Else link, optional. |
| 1 to 3 | The same docs' "Handlers: running operations on change", "Validating tasks: check mode and diff mode" and "Encrypting content with Ansible Vault" | as 0 | link, optional |
| 4 | OpenVox, "Language: Relationships and ordering" | openvoxproject.org's footer: Apache-2.0; the docs site's own not read | link, optional |
| 5 | Chef Infra Client 19, "All Infra Resources" | not found on the page | link, optional |
| 6 | Google Compute Engine Incident #16007 | linked, not copied | the `<Story>` |
| 7 | Martin Fowler, "ImmutableServer" (the packages topic links it) | all rights reserved | link, optional |

No video was found that teaches idempotence and handlers at this level without a product pitch; the writer may search Ansible's own channel once and check embedding with oEmbed.

## 7. Practice ladder

**Two kinds of item.** The browser runs the Python exercises and predict items (quick, no Docker, a module's idea in the learner's own Python); anything needing servers, SSH, `apt` or systemd is a lab on section 10's layer, `lab: { init: systemd, restart_trial: true }`, with the same scenery every time: `web1.shop.test`, `web2.shop.test`, `db1.shop.test` as `deploy`, the repository `repo.shop.test`, and `~/infra` on the control machine, where the learner has **no `sudo`**. Labs differ only in what `~/infra` and `~/handover` hold.

**`shop-agent`** (scenery, ours, 75 lines of Python; the lesson says so once) reads `/etc/shop/agent.conf` (refusing a key set twice or a missing `server`/`interval`) and `/etc/shop/agent.token` (refusing one that anyone but its owner can read, or with a special bit, as sshd refuses a loose key), then answers on port 9100 with what it **loaded** (`version`, `server`, `interval`, `tags`, the token's hash, `started`): checks read the running configuration, so a forgotten restart shows.

### 7.1 `example-first-run` (worked example, lab), 25 minutes

`~/infra` holds a working project: `ansible.cfg`, `inventory.ini`, `group_vars/all/main.yml`, a vaulted `group_vars/all/vault.yml` (`~/.vault-pass`), a role `roles/shop_agent/` and `site.yml` (the write lab's reference, as a role). Steps: (1) read the inventory, `ansible.cfg` and the role's `tasks/main.yml`; `ansible-inventory --graph`; (2) `ansible all -m ping`; (3) `ansible-vault view group_vars/all/vault.yml`; (4) `ansible-playbook site.yml`, reading each `changed` and the recap; (5) again, `| tee ~/second-run.txt`: all `ok`; (6) drift by hand: `ssh deploy@web2.shop.test`, `sudo nano /etc/shop/agent.conf` (interval 5), `sudo systemctl restart shop-agent`; (7) `ansible-playbook site.yml --check --diff --limit web2.shop.test`: the diff, nothing changed, `curl -s http://web2.shop.test:9100/` still 5; (8) the real run: `changed`, the handler, `curl` says 60. Checks: `agent-everywhere`, `second-run-saved` (`~/second-run.txt` has a recap with all three hosts at `changed=0 unreachable=0 failed=0` and `ok=` counts equal to the check's own quiet run), `web2-put-back`. Wrong fix: `saved-the-first-run.sh`. **Not run as a contract**; its mechanics are the write lab's and the build's.

### 7.2 Recall (P = placed in the lesson)

Multiple choice follows content/README.md's length and form rules; the writer writes each choice in full and measures.

| Id | Kind | Skill | Idea → right answer | Distractors / mistakes |
| --- | --- | --- | --- | --- |
| `mcq-what-changed-means` P | mcq | write-playbooks | `ok` on web1 and db1, `changed` on web2 → web2 didn't match the task and the module made it match | an error recovered from; ran on web2 only; web2's variables reloaded |
| `typed-ping-all` | typed, command | write-playbooks | the ad-hoc command running the ping module on every server → `ansible all -m ping`, `ansible all -m ansible.builtin.ping` | `ansible-playbook all -m ping` ("runs a playbook file"); `ping all` ("ICMP proves neither SSH nor Python") |
| `mcq-which-value-wins` P | mcq | write-playbooks | group says 60, `host_vars/db1` 15, run with `-e interval=30` → 30 (fact 8) | 15; 60; the run stops on three values |
| `mcq-which-config-file` | mcq | write-playbooks | `~/.ansible.cfg` sets forks 20, `~/infra/ansible.cfg` only the inventory, run from `~/infra` → 5: only the first file found counts (fact 7) | 20, merged; 20, home wins; the run stops |
| `mcq-become` | mcq | write-playbooks | writing `/etc/shop/agent.conf` fails `Permission denied` everywhere though SSH works → the play lacks `become: true` | `deploy` not in the inventory; the task's `mode`; a read-only key |
| `typed-role-tasks` | typed, text | write-playbooks | a role's tasks file, from the role's folder → `tasks/main.yml`, `tasks/main.yaml` | `main.yml` ("a role has several"); `handlers/main.yml` |
| `mcq-shell-every-run` P | mcq | prove-idempotence | `shell: useradd --system shop-agent \|\| true` where the user exists → `changed`, every run | `ok` thanks to `\|\| true`; `failed`; `skipping` |
| `predict-ensure-twice` | predict (Python) | prove-idempotence | `prototypes/predict/ensure-twice.py`: a line appended twice without looking → prints the line twice and `4 lines` (CPython and Pyodide, tried) | `3 lines` |
| `mcq-two-tasks-one-file` | mcq | prove-idempotence | `copy` writes two lines, a later `lineinfile` adds `tags`, both `changed` every run → two tasks own one file (tried, the debug's `two-tasks-one-file`) | `lineinfile` isn't idempotent; `copy` always reports changed; the handler rewrites it |
| `typed-changed-when` | typed, text | prove-idempotence | the keyword holding a test that decides "changed" → `changed_when` | `failed_when`; `creates` ("skips when a file exists") |
| `mcq-handler-lost` P | mcq | prove-idempotence | web2's template changed (notifies a reload), a later task failed on web2, the next night is all `ok` → nginx serves the old settings (fact 11) | new settings, handlers run on failure; new settings, the second run reloaded; nothing, nginx stopped |
| `mcq-check-mode-shell` P | mcq | prove-idempotence | `agent.conf` edited by hand; the playbook writes it with `shell: echo ... >`; `--check` shows no change on db1 → shell does nothing and reports nothing in check mode (fact 13) | the edit matched; check mode compares packages only; db1 skipped |
| `typed-force-handlers` | typed, text | prove-idempotence | the option running notified handlers after a failure → `--force-handlers` | `--diff`; `--check` |
| `mcq-validate` | mcq | prove-idempotence | `validate: /usr/sbin/sshd -t -f %s` on a file sshd refuses → the task fails and the old file stays (tried) | written, sshd keeps old settings; written, then restored; skipped, run carries on |
| `predict-mode-644` P | predict (Python, PyYAML) | prove-idempotence | `prototypes/predict/mode-644.py` → `644 0o1204` (tried both runtimes); explanation: `--w----r-T`, quote it | `644 0o644` |
| `mcq-diff-leaks` P | mcq | vault-and-secrets | the lab's 2.21, a vaulted token copied without `no_log`, `--diff` pasted in a ticket → the token in plain text (fact 14) | the `$ANSIBLE_VAULT` lines; `$REDACTED$` (2.22's, not the lab's); nothing |
| `typed-vault-encrypt` | typed, command | vault-and-secrets | encrypt `group_vars/all/vault.yml` in place (password file in `ansible.cfg`) → `ansible-vault encrypt group_vars/all/vault.yml` | `ansible-vault create ...` ("a new file in an editor"); `ansible-vault view ...` |
| `mcq-vault-password-where` | mcq | vault-and-secrets | the password file → outside the project and its repository, owner-only | inside, vaulted itself; in `ansible.cfg` as text; beside the vault file |
| `typed-no-log` | typed, text | vault-and-secrets | the keyword keeping a task's values and diff out of the output → `no_log`, `no_log: true` | `diff: false` ("the diff only"); `become` |
| `mcq-puppet-notify` P | mcq | read-chef-and-puppet | its own manifest (`/etc/ntp.conf`, `notify => Service['ntp']`), content changed → Puppet writes the file, then restarts the service once, in that run | every run; before the file; only with `subscribe` too |
| `mcq-puppet-ensure-version` | mcq | read-chef-and-puppet | `package { 'metricsd': ensure => '2.3' }` with 2.4 available → exactly 2.3; in Ansible `name: metricsd=2.3` (the build's package and version are not used here) | 2.4; 2.3 or newer; any installed version |
| `mcq-noop-notice` | mcq | read-chef-and-puppet | a notice in fact 16's form, re-captured by the writer from the lesson's own manifest (say `File[/etc/ntp.conf]/mode: current_value '0644', should be '0640' (noop)`) → 0644 now, would become 0640, nothing changed yet | changed 0640 to 0644; should be 0644; tried and failed |
| `mcq-puppet-failure` | mcq | read-chef-and-puppet | a package fails in `puppet apply` → the user is still created; the file and service that depend on it are skipped (fact 15) | everything after skipped, as in Ansible; retried at the end; nothing applied |
| `mcq-chef-delayed` | mcq | read-chef-and-puppet | two templates `notifies :reload, 'service[nginx]', :delayed`, both changed → one reload, at the end (fact 19) | twice; once, after the first; next run |
| `typed-puppet-noop` | typed, text | read-chef-and-puppet | `puppet apply`'s report-only option → `--noop` | `--check` ("Ansible's"); `--why-run` ("Chef's") |
| `mcq-erb-to-jinja` | mcq | read-chef-and-puppet | `<%= node['hostname'] %>` for Ansible's `template:` → `{{ ansible_facts['hostname'] }}` | `{% node['hostname'] %}`; `<%= ansible_facts['hostname'] %>`; `{{ node.hostname }}` |
| `mcq-pull-or-push` | mcq | read-chef-and-puppet | a hand change under a default Puppet agent and under Ansible → Puppet within 30 minutes (fact 17); Ansible at the next run someone starts | both within 30 minutes; neither; Ansible at once |
| `mcq-image-or-playbook` P | mcq | image-or-configure | 40 autoscaled web servers replaced daily need one nginx setting → bake it into the image and replace; the playbook runs in the image build | playbook on all 40 every 30 minutes; by hand; change the running ones, keep the image |
| `mcq-where-config-mgmt-fits` | mcq | image-or-configure | configuration management in place → a database server with its own disks, never replaced | a container image's settings; an autoscaled group; a serverless function |
| `mcq-find-drift` (review-only) | mcq | image-or-configure | learning of hand changes on long-lived servers → a scheduled `--check --diff` that alerts on any change | the last run's recap; `ansible all -m ping`; the next image build |
| `est-forks-wall-time` | estimate, min, exactly | image-or-configure | 200 servers, 5 forks, 90 s a server, tasks equal everywhere: `servers / forks * seconds / 60` = **60** | 300 (`servers * seconds / 60`); 1.5 (`seconds / 60`) |
| `est-serial-batches` P | estimate, min, exactly | image-or-configure | 30 servers, `serial: "20%"`, 4 min a batch: `ceil(servers / floor(servers * pct / 100)) * minutes` = **20** | 4 (`minutes`); 120 (`servers * minutes`) |
| `est-canary-batches` | estimate, batches, exactly | image-or-configure | 21 servers, `serial: [1, 5, "50%"]`: `2 + ceil((servers - first - second) / floor(servers * pct / 100))` = **4** (fact 23) | 3 (`2 + floor(...)`); 21 |
| `est-replace-fleet` | estimate, min, exactly | image-or-configure | 40 instances, 4 at a time, 6 min each to boot and pass health checks: `instances / at_once * minutes` = **60** | 6; 240 |

**Variants** (to make with `tools/make_variant.py`; not run): forks b 120/20/150 s → **15**, c 45/15/240 s → **12**; serial b 50/10%/3 → **30**, c 24/25%/6 → **24**; canary b 41, `[1, 10, "25%"]` → **5**, c 30, `[1, 4, "20%"]` → **7** (rule of fact 23; the writer runs both against local hosts); replace b 60/6/8 → **80**, c 24/3/5 → **40**. The placed `est-serial-batches` and its variants use numbers the paragraph doesn't (it uses 21).

### 7.3 `fill-read-the-recap` (fill-in, browser Python), 15 minutes, skills `prove-idempotence`, `write-playbooks`

`prototypes/python/fill-read-the-recap/`: a recap as text and two functions with four gaps: `if " : " ... line:` (an operator's place: Python can't run the program until it's filled), `line.split(...)`, `numbers[name] = ...` and `... or numbers["failed"] or ...:` (value gaps: it runs, then goes wrong); the prompt says which is which. `read_recap(text)` → `{host: {"ok": 8, "changed": 0, ...}}`; `quiet(text)` is True when no host changed, failed or was unreachable (topic 72's gate on a second run). Six tests. Wrong solutions, each failing its own tests: `text-not-numbers`, `keeps-padding`, `forgets-unreachable`, `only-changed`. **Tried** in CPython (harness) and Pyodide (4 to 6 ms).

### 7.4 `write-ensure-line` (write, browser Python), 20 minutes, skill `prove-idempotence`

"Write `ensure_line(path, line)`, the heart of an idempotent module: afterwards the file holds `line` as a whole line of its own. It returns `True` if it had to change the file and `False` if the line was already there, and then leaves the file exactly as it was. A missing file is created. Only a whole line counts: `Port 2222` doesn't hold the line `Port 22`, nor does `#PermitRootLogin no`." Five tests (create; add; second call False and unchanged; whole lines; a last line without a line break). Wrong solutions: `always-appends`, `always-reports-change` (both fail only the second-call test: one `feedback.yaml` entry), `substring-match`, `glued-to-last-line`, `rewrites-every-time`. **Tried** both runtimes.

### 7.5 `fill-ssh-baseline` (fill-in, lab), 20 minutes, skills `prove-idempotence`, `write-playbooks`

`~/infra/baseline.yml` puts Module 1's SSH baseline (`templates/baseline.conf.j2`: no passwords, no keyboard-interactive, `PermitRootLogin {{ permit_root_login }}`) into `/etc/ssh/sshd_config.d/10-baseline.conf` on every server, with five gaps: `hosts: ...`, `become: ...`, `validate: ...`, `notify: ...`, the handler's `state: ...` (`prototypes/fill/`). The prompt says each gap's purpose in plain words, never the word. Checks: `no-gaps-left` (no `...`, `--syntax-check` passes); `baseline-in-force` (from the control machine as root with `PubkeyAuthentication=no`, the running server offers only keys; `sshd -T` inside says `permitrootlogin no`; ssh's `StateChangeTimestamp` is later than every file under `/etc/ssh`); `guard-holds` (runs the playbook with `-e permit_root_login=sometimes`, and no server may then hold that line; runs it again plain). Wrong fixes: `no-validate`, `validate-true` (`/bin/true %s`) → `guard-holds`; `web-only`, `no-notify`, `handler-started` (`state: started` never reloads a running server) → `baseline-in-force`.

### 7.6 `write-make-it-idempotent` (write, lab), 20 minutes, skill `prove-idempotence` (the review lab)

`~/infra/agent.yml` is the old setup script copied task by task into `shell:` and `command:` (`apt-get install`, `useradd ... || true`, `echo > agent.conf`, the token by `echo`/`chown`/`chmod`, `systemctl enable`, `systemctl restart`: `prototypes/write/infra/agent.yml`). It works, and every run reports changes and restarts the agent everywhere. Prompt: "Rewrite `agent.yml` so it leaves the servers exactly as now, a second run changes and reports nothing, a change made by hand shows in a check-mode run and is put back by the next run, and the agent restarts when, and only when, its settings or token change. Keep the token in its vaulted file." Checks: `agent-in-place`; `second-run-quiet` (recap at 0 on every host; nothing under the servers' `/etc`, `/usr`, `/var/www`, `/var/lib/shop-agent` changed after a stamp; the agent's `MainPID` the same); `drift-reaches-agent` (hand changes on db1 and web2; `--check` counts them and changes nothing; the real run puts them back and db1's running agent reports the file's interval). Wrong fixes: `changed-when-false`, `restart-kept` → `second-run-quiet`; `no-handler`, `settings-guarded-by-creates` → `drift-reaches-agent`.

### 7.7 Ladder order

`example-first-run`, `mcq-what-changed-means`, `typed-ping-all`, `mcq-shell-every-run`, `predict-ensure-twice`, `write-ensure-line`, `mcq-which-value-wins`, `mcq-which-config-file`, `mcq-become`, `typed-role-tasks`, `mcq-handler-lost`, `typed-force-handlers`, `mcq-validate`, `predict-mode-644`, `fill-ssh-baseline`, `mcq-check-mode-shell`, `typed-changed-when`, `mcq-two-tasks-one-file`, `fill-read-the-recap`, `write-make-it-idempotent`, `mcq-diff-leaks`, `typed-vault-encrypt`, `mcq-vault-password-where`, `typed-no-log`, `mcq-puppet-notify`, `mcq-puppet-ensure-version`, `mcq-noop-notice`, `mcq-puppet-failure`, `mcq-chef-delayed`, `mcq-erb-to-jinja`, `typed-puppet-noop`, `mcq-pull-or-push`, `mcq-image-or-playbook`, `mcq-where-config-mgmt-fits`, `est-forks-wall-time`, `est-serial-batches`, `est-canary-batches`, `est-replace-fleet`: 33 quick items (eight placed; 21 multiple choice, 6 typed, 4 estimates, 2 predict), a worked example, two Python exercises, two labs. Review-only: `mcq-find-drift`, `review-ensure-absent`.

**Practised before proven:** every part of the build has a ladder item or lab first. **Gap left on purpose:** no practice lab has the learner create a role's folders (the worked example shows one, `typed-role-tasks` asks its shape); if the cold review finds the jump too big, the fill-in's `baseline.yml` becomes a role with the same gaps.

## 8. Proofs

### 8.1 Build: `build-take-over-the-estate` (systemd lab), 55 minutes, skills `read-chef-and-puppet`, `write-playbooks`, `prove-idempotence`, `vault-and-secrets`

**Prompt** (what must be true; no module, keyword or command). The shop is retiring its Puppet and Chef servers. Three fresh servers replace the old ones; the old code is in `~/handover/legacy/`: `shop_agent.pp` and `site.pp` (Puppet: the agent on every server), `web.rb` and `shop-site.erb` (Chef: the web servers). The token is in `~/handover/report-token.txt`, a vault password in `~/.vault-pass`. In `~/infra`, write an Ansible project that, run as `ansible-playbook site.yml` from `~/infra` with no other options:

1. has an inventory with a group `web` (web1.shop.test, web2.shop.test) and a group `db` (db1.shop.test), logging in as `deploy`;
2. leaves every server as the Puppet code did, with the settings `site.pp` gives each;
3. leaves the web servers as the Chef code did, that part being a role called `shop_web` that only the web servers get;
4. makes every server's SSH take keys only and refuse root;
5. keeps the token in `~/infra` only encrypted with Ansible Vault, using that password, which stays outside `~/infra`; no run's output shows the token, even with `--diff`;
6. run again, changes nothing anywhere; a setting changed by hand shows in a check-mode run, is put back by the next run, and the service concerned picks it up.

"The legacy files are what the old servers did, not lines to copy: how you say it in Ansible is up to you."

**The legacy code** (`prototypes/build/handover/legacy/`; `puppet parser validate` passes; run under Puppet 8.4 and Cinc 19.4.46): a version pin, a system user with home and shell, owner, group and mode of two files, `notify` on both, `ensure => running, enable => true`, db1's `interval => 15`, Chef's `notifies :reload ... :delayed`, `node['hostname']` in the page and the ERB, nginx on web servers only. Reading all of it is the proof of `read-chef-and-puppet`.

**Checks** (`prototypes/build/checks.yaml`, helpers `base/files/cmlib.sh`):

| Id | What it does | Shortcut refused (wrong fix) |
| --- | --- | --- |
| `fleet-matches-legacy` | Per server, from root's side: `shop-agent` exactly 1.0 (the server's dpkg); user `shop-agent` uid < 1000, home, shell (its `/etc/passwd`); `/etc/shop` 755; `agent.conf` `root:shop-agent 640`, exactly two lines, db1's 15; `agent.token` `shop-agent` 600 with the token; enabled, and the **running** agent reporting version, interval, server, token hash; nginx installed, enabled, 755/644/644, page and `X-Served-By` naming the server on web1 and web2, **none on db1**; the running SSH server offering only keys, `sshd -T` refusing root, ssh newer than `/etc/ssh`. Names read through the server's own `/etc/passwd` (from outside, uid 999 reads `shop`: tried). | `newest-agent`, `decimal-mode` (1130), `role-everywhere`, `same-interval-everywhere` |
| `second-run-quiet` | Runs the playbook (converging), stamps, runs again: every host `changed=0 unreachable=0 failed=0`; nothing under the servers' `/etc`, `/usr`, `/var/www`, `/var/lib/shop-agent` with a newer change time (`find -cnewer`, so `chmod` counts); `MainPID` of `shop-agent`, `nginx`, `ssh` unchanged. | `shell-steps` (`changed_when: false`: recap 0, files and PIDs move) |
| `drift-put-back` | By hand: web2's header to `hotfix`, page to `maintenance`, nginx reloaded; db1's interval 99, agent restarted; web1's token stale, mode 644. `--check`: all three count a change, none fails, **no token in the output**. A real run with `--diff`: no token; web1's token and 600 back; web2's page back and the **running** nginx serving `web2`; db1's **running** agent on 15. Leaves the servers as a correct playbook would. | `by-hand` (state made by hand, playbook manages nothing), `diff-shows-token`, `no-handler-for-site` |
| `token-only-encrypted` | Under `~/infra`: neither the token nor the vault password as text in any file (nor in `.git` history if present); some `$ANSIBLE_VAULT;` file decrypts with `~/.vault-pass` to text holding the token. | `token-in-plain-text`; also the password copied in, or a `lookup` from `~/handover` never vaulted |
| `web-is-a-role` | `ansible-playbook site.yml --list-tasks` (as the learner) shows `shop_web : ...` tasks. | `no-role` |

**Solution** (`prototypes/build/solution.sh`, about 150 lines as typed): `ansible.cfg` (inventory, `vault_password_file = ~/.vault-pass`, `interpreter_python`, `pipelining`), inventory, `group_vars/all/main.yml`, `host_vars/db1.shop.test.yml`, vaulted `group_vars/all/vault.yml`, the SSH baseline template with `validate`, the agent's tasks with a `restart shop-agent` handler and `no_log: true` on the token, and role `shop_web` (tasks, handler, `shop-site.j2` from the ERB). The agent as a second role passes too.

**Wrong fixes:** ten tried; keep eight, dropping first `same-interval-everywhere` (a second reading slip, like `newest-agent`), then `role-everywhere`. Third cut if CI needs it: fold `web-is-a-role` into `token-only-encrypted` as one "project shape" check.

**Tried.** `contract-run1.txt` (863 s): pristine fails all five; the solution passes, and after `docker restart`; each check passes alone first on a fresh solved lab; eight wrong fixes refused by their named check. Two findings, fixed: **`diff-shows-token` passed** the first `drift-put-back`, whose web1 change was only a `chmod`, which prints no content diff and so no token (the check now writes a stale token too); `no-role.sh` exited 1 (my generator broke it), so its "refusal" proved nothing (rewritten). `contract-run2.txt`: **the contract holds, 672 s**: pristine fails all five; the solution passes, and after a restart; every check passes alone; all ten wrong fixes are refused by their named check (13 to 54 s each).

### 8.2 Debug: `debug-the-nightly-run` (systemd lab), 40 minutes, skills `prove-idempotence`, `vault-and-secrets`, `write-playbooks`

**Prompt** (purpose, symptoms, count, rules; never what or where). Sam's `~/infra` gives every server the SSH baseline (role `baseline`) and the agent (role `shop_agent`), the token vaulted, db1 reporting every 15 s; it runs nightly as `ansible-playbook site.yml`. Every part is described (inventory, `group_vars/all/`, `host_vars/`, both roles and each task's purpose, port 9100, `systemctl status`/`journalctl -u shop-agent` over SSH). Run it and you'll see: the run stops with an error on one server; on the others it finishes, but `shop-agent` isn't running there; every run reports changes on every server it reaches, though nobody touched them. Three faults; fixing one can change what you see. Rules: fix them in `~/infra`, not on the servers (the checks run the playbook again); `permit_root_login` still decides root's way in and no server lets root in; keep the test sshd makes before a setting is put in place; the token stays vaulted; the agent's settings stay as they are.

**Faults** (`prototypes/debug/infra/`): (1) `host_vars/db1.shop.test.yml`: `permit_root_login: no` unquoted → `PermitRootLogin False` → `validate` stops db1 with sshd's own message; (2) the token's `mode: 600` (1130, `---x-wx--T`), which `shop-agent` refuses, so systemd restarts it in a loop; (3) `shell: echo "tags = ..." >> /etc/shop/agent.conf` after a `copy` that rewrites the file: both change every run, and the handler restarts the agent.

**Checks** (`prototypes/debug/checks.yaml`):

| Id | What it does | Shortcut refused (wrong fix) |
| --- | --- | --- |
| `agent-runs-everywhere` | Two runs, as two nights; then each token file `shop-agent` 600, and the running agent reports server, interval (60, 60, 15), `tags` (`role=web`/`role=db`), token hash. | `chmod-by-hand` (the run puts 1130 back); `append-guarded-by-creates` (never runs: no tags) |
| `second-run-quiet` | As the build's, for `shop-agent` and `ssh`. | `append-not-changed` (`changed_when: false`); `two-tasks-one-file` (`lineinfile` after `copy`) |
| `ssh-guard-kept` | Converges; root and passwords refused everywhere; run with `-e permit_root_login=prohibit-password` → every `sshd -T` says so (OpenSSH 9.6 prints `without-password`: both accepted); run with `-e permit_root_login=sometimes` → no server gets it; plain run; every baseline file as at first. | `validate-removed`; `root-hard-coded` (the variable decides nothing); `root-allowed-on-db1` |
| `token-still-vaulted` | As the build's, without history. | `vault-decrypted` |

**Solution:** `permit_root_login: "no"`; `mode: "0600"`; the tags line into the `copy`'s content, the `shell` task deleted; one run. **Wrong fixes:** the eight above; drop first `root-allowed-on-db1`, then `append-guarded-by-creates`.

**Tried.** Pristine symptoms: db1 `fatal: ... "msg": "failed to validate" ... line 4: unsupported option "False"`; web1 and web2 `changed=10` every run; `shop-agent` `activating (auto-restart) (Result: exit-code)` beside `---x-wx--T ... agent.token`. Check messages name hosts and end states only ("the playbook stops with an error on db1.shop.test"); the first version quoted Ansible's error and was cut back (Module 5's "a message that names the hidden fault"). `contract-run1.txt` (728 s): pristine fails three checks (`token-still-vaulted` passes, rightly); **the solution failed `ssh-guard-kept`** because `sshd -T` prints `prohibit-password` as `without-password` (fixed); `root-hard-coded` and `validate-removed` exited 2 (their edits came after a run that stopped on db1), so proved nothing (fixed); the other six were refused by their named checks. `contract-run2.txt`: **the contract holds, 447 s**: pristine fails three; the solution passes, and after a restart; every check passes alone; all eight wrong fixes are refused by their named check (9 to 34 s each).

### 8.3 Explain

**Prompt.** "The shop runs fifty servers: thirty web servers that autoscale, a database pair that has run for three years, and some old ones still managed by a Puppet agent. Explain to a new colleague, in your own words: what makes a playbook idempotent and how you'd prove yours is; what a handler is for, and one way its restart can be lost; how you keep the agent's token out of the repository and out of the logs; what you'd read in the Puppet code before switching its agent off, and how you'd check your Ansible gives the same result; and for each of the three groups, whether you'd configure in place or build an image, and why."

| Rubric id | Required | Description |
| --- | --- | --- |
| `idempotence` | yes | modules look before acting; `ok` against `changed`; a second run at `changed=0` is the proof; `shell`/`command` need a guard or a module; `--check --diff` shows drift without changing it |
| `handlers` | yes | restart only on change, once, at the end; lost when the play fails on that host first or a task doesn't notify; `--force-handlers` |
| `secrets` | yes | Vault for the value, the password file outside the project; `no_log`, because `--diff` and logs print values |
| `legacy` | yes | resources, versions, owners and modes, notify relationships, per-node values; prove with `--check --diff` on one server (or noop) before the agent goes |
| `image-or-configure` | yes | autoscaled web servers: an image built with configuration management, per-instance values at first boot; the database pair: in place, scheduled drift checks; the Puppet servers: migrated, then decided; rollouts a few at a time, the first alone |

## 9. Review pool

- write-playbooks: `typed-ping-all`, `typed-role-tasks`, `mcq-which-value-wins`, `mcq-which-config-file`.
- prove-idempotence: `typed-changed-when`, `typed-force-handlers`, `predict-mode-644`, `predict-ensure-twice`, `mcq-two-tasks-one-file`, and **`review-ensure-absent`** (`review_code`, browser Python, hidden tests: `ensure_absent(path, line)` removes every whole-line copy and says whether it changed anything; four tests; wrong `removes-first-only`, `substring`, `always-true`, `creates-missing`, each failing its own test: **tried** both runtimes).
- vault-and-secrets: `typed-vault-encrypt`, `typed-no-log`, `mcq-diff-leaks`.
- read-chef-and-puppet: `typed-puppet-noop`, `mcq-noop-notice`, `mcq-chef-delayed`, `mcq-puppet-failure`.
- image-or-configure: `est-forks-wall-time`, `est-canary-batches`, `est-replace-fleet` (variants), `mcq-find-drift`.

`review_labs`: `write-make-it-idempotent` (20 minutes), then `fill-ssh-baseline`.

## 10. Platform work needed first

**P1. A configuration-management layer** (`content/lab-bases/cm/`, `lab-base-cm`), as prototyped in `prototypes/base/`. It must be a **systemd** base (the servers are nspawn machines booted by the lab's systemd), so it can't sit on the plain `lab-base-auto` the CLI brief proposes; it starts `FROM ubuntu:24.04` with the systemd labs' first `RUN` byte for byte, as the vault base does, and needs none of the clouds' CLIs.

| Layer | What | Version, source, licence | Size |
| --- | --- | --- | --- |
| 1 | the systemd labs' first `RUN` | Ubuntu 24.04 | 153 MB, shared |
| 2 | `systemd-container`, `python3-venv`, `git`; `/opt/ansible` venv: `ansible-core==2.21.7`, `cryptography==46.0.3` (and Jinja2 3.1.6, PyYAML 6.0.5, packaging, resolvelib 1.2.1, MarkupSafe, cffi as resolved), linked into `/usr/local/bin` | Ubuntu (systemd-container 255.4, LGPL-2.1+); PyPI (GPL-3.0-or-later; Apache-2.0 or BSD); the writer pins every wheel by hash (`--require-hashes`) | 216 MB |
| 3 | the repository `/srv/repo` (nginx and nginx-common 1.24.0-2ubuntu7.23 by `apt-get download` at build; `shop-agent` 1.0 and 1.1, ours) and `lab-repo.service` (`python3 -m http.server 80 --bind 10.0.6.1`) | Ubuntu (nginx BSD-2-Clause); ours | 0.6 MB |
| 4 | the servers `/var/lib/machines/{web1,web2,db1,.pristine}`, made in **one `RUN --mount=type=bind,from=node`** from a `node` stage (`ubuntu:24.04` + `systemd systemd-sysv dbus openssh-server python3 python3-apt sudo nano less iproute2 iputils-ping`; `deploy` with `NOPASSWD`; only the shop's apt source; `DefaultTimeoutStopSec=5s`; the lists folder dated 1970), `/usr` hard-linked; per server a hostname, `/etc/hosts`, a networkd address on `host0`, its own host key, the learner's key for `deploy`; `.nspawn` files (`PrivateUsers=no`, `NotifyReady=yes`, `PrivateUsersOwnership=off`, `Bridge=lab0`); `lab-net.service`, `lab-servers-ready.service`, `TimeoutStopSec=10s` for `systemd-nspawn@.service`; the learner's key pair and `known_hosts` | ours | 212 MB |
| 5 | `cmlib.sh`: `in_m`, `owner_mode`, `pkg_version`, `play`, `recap`, `agent`, `main_pid`, `changed_since`, `lab_token` | ours | small |

**877 MB** in all; boot to SSH on every server 4.8 s; a lab adds kilobytes. **Rules for the content guide:**

- A server is a machine of its own: the learner reaches it over SSH, checks with `systemctl -M`, `systemd-run -M M --wait -q -P CMD` or its files under `/var/lib/machines/M`; owners are named through the server's own `/etc/passwd`.
- A check that runs the learner's playbook runs it as the learner, from `~/infra`, by full path, with `ANSIBLE_STDOUT_CALLBACK=ansible.builtin.default` (so the recap reads the same whatever the learner's `ansible.cfg` says) and a `timeout`; it adds only `--check`, `--diff`, `--list-tasks`, or `-e` of a variable the scenery names.
- Idempotence is checked by effects too: change times under the servers' `/etc`, `/usr`, `/var/www` and the service's folder, and `MainPID`s. A recap alone is passed by `changed_when: false`.
- A drift check changes servers as an administrator would, then runs the learner's playbook, leaving the servers as a correct playbook would (content/README.md's rule for a check that resets its scenario).
- Nothing else may listen on the control machine's port 80 (the repository is there).

**Not tried: GitHub's runner.** nspawn, three nested systemd instances with four labs at once on 4 CPUs, a second cgroup level under `--cgroupns=private`, and the runner's AppArmor (which confines programs by path in our containers; `systemd-nspawn` and `sshd` aren't on the README's list, but nobody has run them there). **The first platform step is a CI spike**: the layer and the build's contract on a draft pull request, as Module 5's P5.

**P2. The validator and `labcheck`: nothing required.** Ordinary systemd labs; standard-library Python. Optional saving (section 11): `labcheck test` commits the solved container once and starts each "named check alone" run from it.

**P3. Pyodide:** `packages: [pyyaml]` for `predict-mode-644` only, the same ADR-0023 step the apis brief asks (Pyodide 314.0.7 ships PyYAML 6.0.3; 233 to 517 ms to load in Node, tried). If declined, that item becomes a multiple choice with the output shown.

**P4.** A `tools/import_reading.py` `SITES` line for `docs.ansible.com`, if resource 0 is copied. **P5.** The two figures, `push-and-pull` and `rollout` (with `rollout.ts` and tests).

## 11. Cost and time

**Money: none.** Puppet and Cinc ran once on the PC, and are in no image.

**Learner minutes** (estimated; nobody did a lab from its prompt): lesson 33, reading 12, 33 quick items 50, worked example 25, `write-ensure-line` 20, `fill-read-the-recap` 15, `fill-ssh-baseline` 20, `write-make-it-idempotent` 20, build 55, debug 40, explain 20: **about 310**, over Module 5's 300 line. Cut first: `mcq-become`, `mcq-erb-to-jinja`, `mcq-where-config-mgmt-fits` to review-only (5 minutes); if the build times over 60 minutes, give the role's empty folders.

**CI container time, measured on the owner's busy PC** (with `contract.py`, which runs checks one after another as `labcheck test` does):

| Lab | Named checks / wrong fixes | Run 1 | Run 2 |
| --- | --- | --- | --- |
| build | 5 / 10 | 863 s (two wrong fixes proved nothing, fixed) | **672 s, holds** |
| debug | 4 / 8 | 728 s (the solution failed one check; two wrong fixes proved nothing; fixed) | **447 s, holds** |
| fill-in | 3 / 5 | | **103 s, holds** (pristine fails two; `guard-holds` passes on it, rightly: a playbook with gaps can't run) |
| write | 3 / 4 | | **214 s, holds** (pristine fails two: `changed=6` on a second run, no drift seen in check mode) |

**Every proof is over Module 5's 5-minute cap, for a structural reason:** each container pays a boot (5 s) and a converge of three servers (16 to 22 s) before its check, and a check proving idempotence or drift runs the playbook two or three times (20 to 45 s); with the amendment the build is about 17 containers. In order, what brings it down:

1. **Cut as sections 8.1 and 8.2 say**: the build to eight wrong fixes (about 9.5 minutes left), the debug to six (about 6.5).
2. **`labcheck test` starting "alone" runs from a committed solved container** (P2): saves the solution's converge on each, about 1.5 minutes a proof.
3. **Ask for an 8-minute cap for these two proofs**, as Module 5 gave its real clusters: three real servers are a cluster in that sense. Keep the refusals that matter (`by-hand`, `diff-shows-token`, `shell-steps`, `validate-removed`) whatever else goes.

**Python exercises:** a few milliseconds a Check in CPython and Pyodide; `npm run time:content` not run (the topic isn't in the repository). **Image:** 877 MB for the layer, kilobytes a lab.

## 12. Open questions, each with a recommendation

1. **nspawn servers in one lab container.** *Recommendation:* keep them (tried; section 0 says why not the alternatives). If the runner spike fails, try two servers before any `labcheck` change.
2. **Chef and Puppet: run or read?** *Recommendation:* read in the labs, run once by the writer for real output. Running them costs 62 MB and 205 MB for a skill whose job is reading other people's code, and a Puppet server is a JVM. The build makes the reading a proof. The lesson says once that Cinc and OpenVox are free for a learner who wants to try them at home.
3. **Which Ansible.** *Recommendation:* 2.21.7 on Ubuntu 24.04's Python 3.12, pinned by hash. 2.22 needs Python 3.13; a layer on `ubuntu:26.04` would give it but every other base is 24.04. When 2.21 ends (November 2027) and the base moves, **`diff-shows-token` must change**: 2.22 prints a vaulted value as `$REDACTED$`, so that wrong fix would pass; a token read from a plain file still leaks (tried), and that becomes the wrong fix. The lesson already teaches `no_log` as the rule and masking as a backstop.
4. **Order.** *Recommendation:* the spec's order (70, containers, before this topic); `csa.auto.apis` and `csa.sec.secrets` in `prerequisites:`.
5. **The build's size.** *Recommendation:* keep it whole, the module's one real configuration-management proof; over 60 minutes in the cold review, give the role's empty folders.
6. **Resource 0's licence**: the page says only "Copyright Ansible project contributors"; its source is in a GPL-3.0 repository. *Recommendation:* the CLI brief's ruling (its question 5) for both: copy when the page's source file is in a repository whose licence is on the list, and say so in `license` and `changes`; else link it, optional.
7. **The story.** *Recommendation:* GCE 2016, configuration management in Google's own words and told nowhere else in the module; Datadog 2023 would suit part 3 better but is the routing topic's, so part 3 points back to it in a sentence.
8. **Overlaps:** containers (70) owns images, this topic the judgement and a pointer; CI (72) owns running `--check` or `ansible-lint` on pull requests, and can reuse `quiet()` and this layer; apis (69) owns YAML's traps, and this topic's fact 9 answers its "Not verified" (Ansible's YAML behaves as PyYAML's 1.1: tried with Ansible); git (65): `token-only-encrypted` reads `.git` if the learner made one; `csa.iac.concepts` (97) and `csa.iac.drift` (198) take the same ideas to cloud resources and can point back; `csa.compute.images` (131) owns Packer, named here once.
9. **Checkpoint 6** needs little from this topic: the habit that a second run changes nothing (a read-only tool changes nothing at all) and `fill-read-the-recap`'s parsing of a tool's output. *Recommendation:* none of this topic's skills in its tests.
10. **`sudo` on the servers** (the learner has it, as `deploy`): every check that matters reruns their playbook, so a hand fix is undone or exposed; on the control machine they have none. *Recommendation:* accept, as Module 5 did.

## Not verified

- No lab was done by a person from its prompt; every learner minute is an estimate.
- Nothing ran on a GitHub runner (section 10's risks).
- The worked example's contract; memory under `docker stats`.
- The estimates through `tools/make_variant.py` and the validator; `est-canary-batches`' variants on Ansible.
- The Chef docs' licence (its licence links are about product licences); the OpenVox docs site's own licence line; Chef's default daemon interval (the lesson states only Puppet's, which was tried).
- That `no_log` hides a task's diff was tried (2.21.7); that it hides `-v` output too was not.
- `python:3.13-slim`, used for the 2.22.1 trial, was either already on the machine or pulled by that run; I couldn't tell which, so I left it there.
