# Module 6's lab bases: `auto`, `forge`, `clouds`, `ctr` and `cm`

Written 2026-12-15 by the base designer of the Module 6 plan, from the eight topic briefs in `m6-plan-scratch/` (sections 0, 10 and 12 of each, and their prototypes), `tools/labcheck.py`, `content/README.md` ("Writing a lab", "Cloud Module 5's lab bases", `LABCHECK_NAMES`), the eight existing bases' READMEs and `docs/plans/cloud-module-5/lab-base-ds.md`. Everything here was built and run on the owner's PC (Docker Desktop 29.10.1, 8 CPUs, 15.5 GiB, kernel 6.18.33.2-microsoft-standard-WSL2, with other designers' containers running beside it) unless a line says otherwise. Section 11 says what was not verified.

The files are in `base/prototypes/`:

| Folder | What it is | Becomes |
| --- | --- | --- |
| `content/lab-bases/auto/` | the root base: `Dockerfile`, `bin/lab-cert`, `osv/` (the merged frozen records) | `content/lab-bases/auto/` |
| `content/lab-bases/forge/` | Forgejo, tea, Forgejo Runner (off), ruff, the actions mirror, the git and ci briefs' units, colleagues, seed and helpers | `content/lab-bases/forge/` |
| `content/lab-bases/clouds/` | the three CLIs, the SDK venv, PowerShell and Az, moto, our stand-ins, Azurite, fake-gcs-server, the stock API, `lab-boot` and `services.d/` | `content/lab-bases/clouds/` |
| `content/lab-bases/ctr/` | rootless Podman, the TLS registry seeded by digest, Compose, `ctr-image` | `content/lab-bases/ctr/` |
| `content/lab-bases/cm/` | three `systemd-nspawn` servers and Ansible | `content/lab-bases/cm/` |
| `content/topics/csa.auto.*/exercises/*` | one prototype lab from each brief, moved onto these bases (section 7) | stays in scratch; the writers start from it |
| `tools/labcheck.py` | a copy of the repository's, with three scratch-only changes: every name starts `m6proto-base-`, each contract prints how long each phase took, and `LABCHECK_SNAPSHOT=1` runs the named checks alone on a snapshot (section 8) | the snapshot part becomes a proposed `labcheck` change |
| `tools/bootprobe.py`, `tools/run-series.sh`, `tools/merge_osv.py` | the boot and memory probe, the contract series runner, the OSV merge | stay in scratch |
| `spike/` | the runner spike's facts script and probe list (section 9) | the spike's draft pull request |
| `runs/` | every build log and contract output quoted here | stays in scratch |

## 1. The decisions in one screen

1. **Four bases a lab can start from, on one root.** `lab-base-auto` is the root: the systemd labs' first `RUN` (already in every learner's and runner's cache), Module 6's common tools, Node, OSV-Scanner with one set of frozen records, and the lab's certificate authority. No lab starts from it. On it: **`forge`** (systemd: git, ci), **`clouds`** (plain: cli, apis, sdk, powershell, Checkpoint 6), **`ctr`** (systemd: containers) and **`cm`** (systemd: config-management). The briefs asked for six things (an `auto` base, a forge, `ctr`, `cm`, a PowerShell layer, the stock API); the PowerShell layer and the stock API fold into `clouds`, and the git and ci asks are one forge.
2. **Why a root, not one base and not eight.** A learner takes the whole module in order, so what they download is the union of the bases: shared layers make it smaller, and splitting a base along a branch costs nothing. The root holds only what two branches need (Node: the forge's JavaScript actions and the clouds' Azurite; OSV-Scanner and its records: containers and CI; the CA: every HTTPS stand-in), and nothing that changes often, since a change to the root rebuilds every base. The first topic, git, waits for the root and the forge (about 0.9 GB new), not for the clouds' 3 GB.
3. **Plain or systemd is decided by what runs.** A forge with a runner, a container engine with a registry and a user session, and three booted servers need systemd. The clouds base runs only stand-ins, so it is plain: no privilege and nothing new for the runner's AppArmor. The sdk brief prototyped systemd; its debug lab moved to the plain base with no change to its checks (section 7). **One `labcheck` change is needed for it, and the cli brief's "no change needed" was wrong:** `labcheck` waits for a systemd lab's boot but starts a plain lab's work at once, so the cli build's `solution.sh` ran while `lab-boot` was still seeding and failed (`runs/cli-build-snapshot-run1-no-ready-wait.txt`; the brief's own runner waited for `lab-ready`, `labcheck` doesn't). The change: a plain lab whose image has `/usr/local/sbin/lab-ready` is waited for as a boot is, after `docker run`, `docker start` and `docker restart` (about 15 lines, in the scratch copy; it also makes a learner's `start` wait). It is an ADR-0018 amendment, so the owner's; if refused, `clouds` becomes a systemd base whose `lab-boot` is a oneshot unit (not tried).
4. **`clouds` starts only what a lab names.** `/etc/lab/services` lists the stand-ins in order (`estate moto arm gce gcs azurite shopapi az-cloud az-pwsh`, or a lab's own in `services.d/`); an apis lab names `shopapi` and boots in under a second, a cli lab names five, and a lab with all of them is ready in 8 s and holds 366 MiB.
5. **Each HTTPS stand-in has a loopback address of its own.** The cli brief's Resource Manager stand-in and the apis brief's stock API both bound `127.0.0.1:443`; on one base the second one failed to start (found here, `runs/`). `arm.lab.test` is `127.0.0.2`, `api.shop.test` and `auth.shop.test` `127.0.0.3`, apicheck's impostor `127.0.0.9`, every other `.test` name `127.0.0.1`.
6. **One `fakearm.py`.** The PowerShell brief's (roles, tag writes, locks, the richer VM shape, threading), with its apps and denied groups in `/etc/lab/arm-apps.json` and the cli brief's managed-identity endpoint; the tenant is `...0000000000f1` (the cli brief's `...t1` is not hexadecimal, and Az rejects it). Both topics' labs ran on it (section 7). The two `estate.py` files stay two until a writer merges them (section 10).
7. **One frozen OSV set, one CA, one Node.** The containers brief's records (161 Debian, 30 PyPI) and the CI brief's (110 PyPI) merge into 161 Debian and 114 PyPI records: the 26 they share are identical, and the 4 only the containers brief has are `idna`'s, which no CI scenery names. Every HTTPS name gets its certificate from `lab-cert` at build; the CA's key stays root's.
8. **The learner never has `sudo`** in any Module 6 base: the root removes it in its second layer (the first stays byte-identical), and every check reads what only root writes.
9. **CI time: snapshots for the stand-alone runs, but they are not the big lever.** Starting each named check's stand-alone run from a `docker commit` of the solved lab (labs with `restart_trial: true` only) saved 56, 29 and 88 s on the three heavy proofs (cm, ci, containers: 8%, 5% and 5 to 20% of their contracts) and cost 1 to 7 s for the commit; on the cheap apis build it cost 9 s net. It also **caught a real bug the restart trial missed** (the containers build's `recipe` check leaned on the learner's sign-in, which a reboot empties). What dominates a heavy proof is the wrong fixes: their own work (a converge, an image build, 10 to 16 s each) in cm and containers, and the check (a real pipeline run, 22 to 29 s) in ci. Recommendation in 8.4: adopt the snapshot for its stronger stand-alone test, and meet the cap by fewer wrong fixes and an 8-minute cap for the three heavy proofs.
10. **The runner spike is one draft pull request** with the five bases, eight probe labs and a diagnostic `labcheck`, four runs (section 9). It settles rootless Podman under the runner's AppArmor, `systemd-nspawn` there, the plain base's own name server, and the snapshot on a runner.

## 2. The tree

```
ubuntu:24.04
└─ [the systemd labs' first RUN, byte for byte: in every cache since Module 1]
   └─ lab-base-auto      root; no lab starts here; CMD /sbin/init
      ├─ lab-base-forge   systemd   csa.auto.git, csa.auto.ci
      ├─ lab-base-clouds  plain     csa.auto.cli, apis, sdk, powershell, Checkpoint 6
      ├─ lab-base-ctr     systemd   csa.auto.containers
      └─ lab-base-cm      systemd   csa.auto.config-management
```

`tools/labcheck.py` already builds a base's parent first (ADR-0018, fourth amendment) and maps `FROM lab-base-<name>` with `--build-context` under `LABCHECK_NAMES`; no change is needed for a two-level tree (tried: every lab in section 7 was built by the scratch copy from nothing but these folders).

**What each topic gets** (sizes are Docker's uncompressed layer sizes; "new" is what a learner who has done Modules 1 to 5 builds):

| Topic | Base | What it uses | New to build when it is the learner's first Module 6 topic |
| --- | --- | --- | --- |
| 65 git | forge | Forgejo, tea, Rowan, Kit, gitleaks | root 0.60 GB + forge 0.31 GB |
| 66 cli | clouds | aws, az, gcloud, jp, jq, moto, `fakearm`, `fakegce`, the estate | root + clouds 3.07 GB |
| 67 powershell | clouds | pwsh, Az, Pester, `fakearm` | (clouds, as cli) |
| 68 sdk | clouds | the `/opt/sdk` venv, moto, Azurite, fake-gcs-server | (clouds) |
| 69 apis | clouds | the stock API, python3 with requests and PyYAML, jq | (clouds) |
| 70 containers | ctr | Podman, the registry, Compose, OSV-Scanner | root + ctr 0.35 GB |
| 71 config-management | cm | nspawn servers, Ansible | root + cm 0.38 GB |
| 72 ci | forge | the runner, Node, ruff, shellcheck, yamllint, pytest, OSV-Scanner, gitleaks | (forge, as git) |
| **Module 6, all of it** | | | **about 4.7 GB** new (the root's first two Ubuntu layers, 0.24 GB, are already there) |

The briefs' own images, standalone, were: forge 0.64 GB (git) and 1.33 GB (ci, with a 0.18 GB copy layer), clouds 2.52 GB plus Azurite 0.47 and PowerShell 0.2 to 0.78, sdk 1.2 GB, apis 0.21 GB, ctr 0.95 GB, cm 0.88 GB: about 7.5 GB had every topic carried its own.

## 3. What is in each image, with every pin

Versions read in the built images on 2026-12-15 (`dpkg-query`, `--version`, `pip freeze`). "Archive" is Ubuntu 24.04's, as of that day: an archive package's version can move with a security update, as in every existing base.

### 3.1 `lab-base-auto` (root): 840 MB, of which 600 MB new

| Layer | What | Version, source | Licence | Size |
| --- | --- | --- | --- | --- |
| 0 | `ubuntu:24.04` | | | 88 MB |
| 1 | the systemd labs' first `RUN`, byte for byte (systemd 255.4-1ubuntu8.18, dnsmasq 2.91, python3 3.12.3, curl, sudo, ...) | archive | various | 153 MB (cached) |
| 2 | `ca-certificates openssl git gitleaks jq unzip xz-utils libatomic1 inotify-tools python3-venv python3-yaml python3-requests python3-pytest`; then `rm /etc/sudoers.d/learner` | archive: git 2.43.0, gitleaks 8.16.0, jq 1.7.1, openssl 3.0.13, inotify-tools 3.22.6, PyYAML 6.0.1, requests 2.31.0, pytest 7.4.4 | GPL-2, MIT, MIT, Apache-2.0, GPL-2, MIT, Apache-2.0, MIT | 158 MB |
| 3 | **Node v26.15.0** (`bin/node`, npm and the licence only: `include/` and `share/` left out) | nodejs.org tarball, sha256 `8cca2e7a67e8e7d21ba7929638b18c5ad1c77a3229c1105b687dd1522b7c3fc6` (the ci brief's T7) | MIT | 165 MB |
| 3 | **OSV-Scanner 2.7.1** | GitHub release `osv-scanner_linux_amd64`, sha256 `fb7dab19a8bd9bbe5c3189f09d4b7ee1820c9553a23bac202648a56efd2f6ee8` | Apache-2.0 | 56 MB |
| 4 | the frozen OSV records at `/usr/local/share/osv/osv-scalibr/{Debian,PyPI}/all.zip`; `ENV OSV_SCANNER_LOCAL_DB_CACHE_DIRECTORY=/usr/local/share/osv` | ours, merged by `tools/merge_osv.py`: Debian 161 records (sha256 `a2ae8a83...5e8c67`), PyPI 114 (`70791ab5...caf4b`) | GHSA and PYSEC records CC BY 4.0 by their databases' statements (not read today, as both briefs say); Debian's records: licence not read | 0.35 MB |
| 4 | the lab CA (EC P-256, `CN=Shop lab CA`, ten years) at `/usr/local/lib/lab/ca/` (folder 700, key 600), in the system store; **`lab-cert OUT NAME...`**, which issues a server certificate with the key-usage extensions Python 3.14's and .NET's checks ask for | ours | | 0.03 MB |

Node lives here because two branches run it: the forge's JavaScript actions (`actions/checkout`, `actions/cache`) and the clouds' Azurite. OSV-Scanner lives here because the containers and CI topics both scan, and their answers must come from one record set (below).

**The merged records.** `merge_osv.py` reads both briefs' zips, keeps one copy of each record id, and reports any id whose two copies differ: none did. The four PyPI records only the containers brief had (`GHSA-65pc-fj4g-8rjx`, `GHSA-jjg7-2v4v-x38h`, `PYSEC-2024-60`, `PYSEC-2026-215`) are all `idna`'s; the CI scenery's `requirements.txt` names only PyYAML and requests, so its answers can't change (and section 7's CI contract held on the merged set). **Rule for the README:** the set is cut once for the whole module, from every package any Module 6 scenery names, on one date; a lab that adds a package to its scenery recuts it for everyone and re-reads every lesson number that came from a scan (the containers brief's 112, 125, 60 and 30).

### 3.2 `lab-base-forge` (systemd): +312 MB

| Layer | What | Version, source, sha256 | Licence | Size |
| --- | --- | --- | --- | --- |
| 1 | `shellcheck yamllint` | archive: 0.9.0, 1.33.0 | GPL-3, GPL-3 | in 218 MB |
| 1 | Forgejo 15.0.12 (LTS to 2027-07-15) | codeberg.org release `.xz`, `5919d4558a09dab76cae90156aefe09dadbb2d8705324f21df394ca277c925a1` | GPL-3.0-or-later | 117 MB |
| 1 | tea 0.16.0 | gitea.com release `.xz`, `92e0c966c98be0c6ca4c80b1912d08ff7887c7cb55e123542fa541842d875149` | MIT | 29 MB |
| 1 | Forgejo Runner 13.3.0 | code.forgejo.org release `.xz`, `47f061e07a783f9e7f324b510616ef0d8fe74a69acf60b48be1d27284a2383aa` | GPL-3.0-or-later | 20 MB |
| 1 | ruff 0.17.7 | GitHub release tarball, `1dedddb9cf7cf14b1e15192a5b8fc916a0fcab9517ada3a1a861f9cbcdd3a3cf` | MIT | 30 MB |
| 1 | `actions/checkout` v7.0.1, `actions/cache` v6.1.0 | GitHub's tag archives, `03ff5a6d7c5bdee7e3c1d9eee1453a3e980a9ef6666cee3687a427e9ec913af9` and `1def10d1c1a4cf37ec7be2f607853e9a7c1d45909c7da53f2d7b0d203861b5bd` (re-downloaded today: the same bytes as the ci brief's, so GitHub's archives held steady) | MIT | 3.4 MB |
| 1 | users `git` and `runner` | | | |
| 2 | `app.ini` (the ci brief's: Actions **on**, `DEFAULT_ACTIONS_URL` the forge itself, `REQUIRE_SIGNIN_VIEW = false`), the runner's `config.yml` (host labels `ubuntu-latest`, `shop-runner`; capacity 2), units (`forgejo` with `Type=notify`, `lab-hosts`, `forgejo-runner`, `rowan`, `kit`), `rowan.py`, `kit.py`, `seedlib.sh`, `forgelib.sh`, `ci`; the seed (accounts `forge-admin`, `learner`, `rowan`, `kit` with tokens in `/etc/lab/*.token`, the admin's password in `/etc/lab/forge-admin.password`, organisation `shop` and team `engineers` with `repo.actions`, organisation `actions` with the two mirrors and their tags, the runner registered offline) | ours | | 8.7 MB |

**On by default:** `forgejo` and `lab-hosts`. **Off until a lab enables them:** `forgejo-runner` (a ci lab's Dockerfile runs `systemctl enable forgejo-runner.service`), `rowan` and `kit` (as the git brief's labs already enable them). So a git lab runs no CI and a ci lab has no colleague it didn't ask for. The git brief's settings differ in two lines, Actions off and `REQUIRE_SIGNIN_VIEW = true`; with the ci brief's values, the git brief's write lab kept its contract (section 7), since every shop repository is private and none holds a workflow.

### 3.3 `lab-base-clouds` (plain): +3.07 GB

| Layer | What | Version, source, sha256 | Licence | Size |
| --- | --- | --- | --- | --- |
| 1 | AWS CLI v2 | 2.44.0, `awscli-exe-linux-x86_64-2.44.0.zip`, `69a1b056e16e7900df1995097187c658e3ecc4230f69592933537e4e027baade` | Apache-2.0 | 306 MB |
| 2 | `/opt/sdk`, one venv for the stand-ins, the checks and the learner's SDK programs: `moto[server]==5.2.7`, `boto3==1.45.0`, `botocore==1.45.0`, `azure-storage-blob==12.31.1`, `azure-identity` (1.27.1 resolved), `azure-mgmt-compute==39.1.0`, `google-cloud-storage==3.18.1`, `pytest==9.0.2`, `requests` (2.34.2), `pyyaml` (6.0.5); 93 packages in all (`runs/` has the freeze). **The writer turns `requirements.txt` into a lock with hashes** (`pip install --require-hashes`), as the cm brief does for Ansible | PyPI | Apache-2.0 (moto, boto3, google-cloud-storage), MIT (azure-*, pytest, PyYAML), Apache-2.0 (requests) | 378 MB |
| 3 | Azure CLI | `azure-cli=2.94.1-1~noble`, Microsoft's apt repository (signed by its key) | MIT | 718 MB |
| 4 | Google Cloud CLI | 595.0.0, versioned archive, `74261a128caf8741c2b6aefff463cc452d2d39c0ece612b8d105a50526853134` | Apache-2.0 | 562 MB |
| 5 | PowerShell 7.6.11 (LTS) | `powershell_7.6.11-1.deb_amd64.deb`, `dba28fb5352c8f4a305ef5bdcbfac321419adb11183197e8a33b5aaf0b75c6e2` | MIT | in 265 MB |
| 5 | Az.Accounts 5.5.5, Az.Compute 11.12.0, Az.Resources 10.2.3, Pester 6.3.0 | PowerShell Gallery nupkgs, sha256 each in `modules.txt` (the PowerShell brief's) | Apache-2.0 | in 265 MB |
| 6 | jp 0.2.1 | GitHub release, `f3c5d4cd38a971d9c1666555deb208f080b62708b89d0f5f615e4ae605a0cb8e` | Apache-2.0 | 4.6 MB |
| 6 | fake-gcs-server 1.56.1 | GitHub release tarball, `0f2f9f6884417acd5cc27126a9aa237ccc627372a4aa5008b399641de6db9469` (read today) | BSD-2-Clause | 34 MB |
| 6 | Azurite 3.38.0 on the root's Node | `npm install --omit=dev azurite@3.38.0`; **the writer commits its `package-lock.json` and uses `npm ci`** (the prototype resolved afresh) | MIT | 239 MB |
| 7 | ours: `lab-boot` (the first process), `services.d/` (`estate`, `moto`, `arm`, `gce`, `gcs`, `azurite`, `shopapi`, `az-cloud`, `az-pwsh`), `fakearm.py` (merged), `fakegce.py`, `faketoken.py`, `estate.py` (cli's), `estate_arm.py` (PowerShell's), `seed_aws.py`, the handover files, `lab-ready`, `lab-truth`, `lab-change`, `lab-estate`, the stock API (`/usr/local/lib/shopapi/`, user `shopapi`, its clients made at build), `api-ctl`, `apicheck` (root, 700); certificates for `arm.lab.test` and `api.shop.test`/`auth.shop.test` from `lab-cert`, the CA also appended to az's own `certifi/cacert.pem`; gcloud's `api_endpoint_overrides` for compute, cloudresourcemanager and storage in the installation's `properties`; `AWS_ENDPOINT_URL` and the telemetry switches three ways (below) | ours | | 0.3 MB |

Left out, on purpose: **PSScriptAnalyzer** (no item uses it and the ci brief doesn't ask for it), **Java with the Pub/Sub and Firestore emulators** (727 MB; no brief's lab uses them: the sdk brief's labs use storage only), **`google-cloud-compute`** (gRPC).

**Two trims not tried, for the writer:** `moto[server]` brings `cfn-lint`, `sympy`, `networkx` and `aws-xray-sdk` (moto's CloudFormation and X-Ray), which no lab uses; `moto[ec2,iam,s3,sts]` plus `flask` and `flask-cors` may save about 100 MB. And `az` is 674 MB on disk because Microsoft's package carries every command module; nothing smaller exists in that repository.

### 3.4 `lab-base-ctr` (systemd): +350 MB

| Layer | What | Version | Licence | Size |
| --- | --- | --- | --- | --- |
| 1 | `podman buildah skopeo uidmap fuse-overlayfs crun passt slirp4netns docker-registry apache2-utils podman-compose netavark aardvark-dns libpam-systemd iptables` (iptables added here: netavark needs it, section 7); their own units disabled | archive: podman 4.9.3+ds1-1ubuntu0.2, buildah 1.33.7, skopeo 1.13.3, uidmap 4.13, fuse-overlayfs 1.13, crun 1.14.1, passt 2024-02-20, slirp4netns 1.2.1, docker-registry (distribution) 2.8.2, podman-compose 1.0.6, netavark 1.4.0, aardvark-dns 1.4.0 | as the containers brief lists, from each package's `copyright` | 280 MB |
| 2 | the containers brief's settings (`storage.conf` with `mount_program = /usr/bin/fuse-overlayfs`, `containers.conf`, `registries.conf.d/50-lab.conf`), the registry's config and drop-in, `lab-ctr-boot` and its unit, `seed-registry` (three images by digest from `mirror.gcr.io` and `gcr.io/distroless`: `python@sha256:e123d49d...2168d`, `python3-debian13@sha256:288f4040...6969` and `@sha256:127e8d2a...62cf`), `ctr-image`, the wheelhouse (1.1 MB), linger for the learner, `ENV XDG_RUNTIME_DIR DBUS_SESSION_BUS_ADDRESS`; **the registry's certificate from `lab-cert`** (the brief made a CA of its own and deleted its key) | ours; images Apache-2.0 (distroless) and the python image's own | | 68 MB |

The only change from the brief's prototype: the CA and the OSV records come from the root (the scanner's `ENV` is set there, so a check needs no `export`).

### 3.5 `lab-base-cm` (systemd): +379 MB

| Layer | What | Version | Licence | Size |
| --- | --- | --- | --- | --- |
| 1 | `systemd-container`; `/opt/ansible`: `ansible-core==2.21.7`, `cryptography==46.0.3` (the writer pins every wheel by hash) | archive 255.4-1ubuntu8.19; PyPI | LGPL-2.1+; GPL-3.0-or-later; Apache-2.0 or BSD | 80 MB |
| 2 | the shop's apt repository (`/srv/repo`: nginx 1.24.0 by `apt-get download`, `shop-agent` 1.0 and 1.1) from a `repo` stage; the servers `web1`, `web2`, `db1` and `.pristine` from a `node` stage in **one** `RUN --mount=type=bind`, sharing `/usr` by hard links; units `lab-net`, `lab-repo`, `lab-servers-ready`; `cmlib.sh` | ours | | 213 MB |

As the brief built it, on the root instead of `ubuntu:24.04` (the root brings `python3-venv` and `git`). One thing to watch: the cached first layer has systemd 8.18, and this layer's `apt-get install systemd-container` took 8.19 from the archive, so the two parts of systemd differ by a patch release. The servers boot and every check passed (section 7); every base that installs a systemd package on top of the cached first layer will meet this as the archive moves, and the day it breaks, the fix is the first layer's line changed in every lab at once (the README's existing rule).

## 4. How a clouds lab starts: `lab-boot` and `services.d`

The image's `CMD` is `/usr/local/sbin/lab-boot`, run by Docker as root (the image has no `USER` line); `labcheck` opens the learner's shell with `-u learner` and runs checks as root, so a plain lab whose first process is root runs as it is; what it needs from `labcheck` is the wait for `/usr/local/sbin/lab-ready` (section 1, item 3). At every boot, in order:

1. `rm -f /run/lab-ready` (in a plain lab `/run` is not a tmpfs, so the old flag survives `docker restart`).
2. **Names.** `127.0.0.2 arm.lab.test`, `127.0.0.3 api.shop.test`, `127.0.0.3 auth.shop.test` and the lab's own `ADDRESS NAME` lines from `/etc/lab/names` go into `/etc/hosts`; `/etc/resolv.conf` becomes `nameserver 127.0.0.1`; `dnsmasq` answers those names, every other name under `.test` with `127.0.0.1`, and **nothing else** (`--address=/#/`). A real cloud's name fails at once (tried: `getent hosts management.azure.com` finds nothing), so a learner who pastes real keys reaches nothing. Docker writes `/etc/hosts` and `/etc/resolv.conf` afresh for every new container, which is why this happens at every boot (and why the snapshot in section 8 works).
3. **The stand-ins** named in `/etc/lab/services`, one per line, in order: each is a script in `/usr/local/lib/lab/services.d/` that starts its program with `setsid` and waits (10 s at most) until it answers. A lab adds its own the same way (the sdk debug's `gate`).

   | Service | What | Address | Notes |
   | --- | --- | --- | --- |
   | `estate` | writes `/var/lib/lab/estate/{aws,gce,arm}.json` and the truth from the seed in `/etc/lab-seed` (default `shop`), **once** | | a restart keeps what the learner and the checks changed; `lab-estate SEED` (Azure, the PowerShell brief's shape) replaces `arm.json` |
   | `moto` | moto's server | `127.0.0.1:5000` | with an estate: IAM and signatures checked after three free actions, seeded from `aws.json` at every boot, the handover rewritten; without one: plain moto that takes any key, for labs that seed it themselves |
   | `arm` | Entra sign-in and Resource Manager, ours | `https://arm.lab.test` (`127.0.0.2:443`) | apps and denied groups from `/etc/lab/arm-apps.json` |
   | `gce` | Compute Engine's lists and project lookup; Google's token endpoint | `127.0.0.1:8090`, `:8091` | gcloud reaches it through the installation's `api_endpoint_overrides` |
   | `gcs` | fake-gcs-server | `127.0.0.1:4443` | loads `/var/lib/lab/gcs` (folders are buckets); `GCS_URL` in `/etc/lab/gcs.env` sets the address it gives in answers |
   | `azurite` | Azurite's Blob service | `127.0.0.1:10000` | data on disk in `/var/lib/azurite`, so a lab may seed it at build |
   | `shopapi` | the apis brief's stock API | `https://api.shop.test`, `https://auth.shop.test` (`127.0.0.3:443`) | its clients and keys made at build |
   | `az-cloud` | `az cloud register` LabCloud for the learner, once | | about 1 s |
   | `az-pwsh` | `Add-AzEnvironment` and `Update-AzConfig` for the learner, once | | about 1 s |

4. The lab's `/etc/lab/boot.d/*.sh`, as root, at every boot (the sdk debug re-seeds moto there; the PowerShell build writes its estate there once).
5. At the first boot only, the lab's `/etc/lab/first-boot.d/*.sh` as the learner (`runuser -l`), then `/var/lib/lab/first-boot-done`.
6. `touch /run/lab-ready`; `exec sleep infinity`. Checks begin with `lab-ready` (waits up to 60 s).

**The environment, three ways.** `AWS_ENDPOINT_URL=http://127.0.0.1:5000`, the telemetry and update switches and `PATH` with `/opt/sdk/bin` first are in the image's `ENV` (for `docker exec`'s shells: the learner's and the checks'), in `/etc/profile.d/lab-clouds.sh` (for `runuser -l`, which the checks use to run the learner's work, and which resets the environment) and in `/etc/environment`. Found by trying: with only `ENV`, `runuser -l learner -c 'echo $AWS_ENDPOINT_URL'` printed nothing, and the cli brief's checks would have sent the learner's report to the real AWS names (which the name server then refuses).

**So `python3` is the SDK venv's for everyone** in a clouds lab (`/opt/sdk/bin/python3`, Python 3.12 with boto3, the Azure and Google libraries, requests, PyYAML, pytest). The apis brief's labs ran on it unchanged; Ubuntu's own `/usr/bin/python3` (with the archive's requests 2.31 and PyYAML 6.0.1) is still there for a check that wants it.

**Measured** (`tools/bootprobe.py`, a fresh container to `/run/lab-ready`, then `docker stats`): every service named, **8.1 s and 366 MiB**; the cli build's five (`estate moto arm gce az-cloud`) with its first-boot scenery **5.7 s, 242 MiB**; the apis build (`shopapi` alone) **0.9 s, 13 MiB**; in the contracts, a PowerShell lab's first boot (`arm az-pwsh` and a sign-in) took about 9 s and the sdk debug's (`moto azurite gcs gate`, its seeding hook) 4.4 s. Most of a full boot is moto's seeding (4 s) and the stock API's start (2 s).

## 5. The systemd bases: boots and memory

Measured with `tools/bootprobe.py` (privileged, `--cgroupns=private`, `/run` a tmpfs, `/sbin/init`, as `labcheck` starts them), to `systemctl is-system-running` = `running` or `degraded`, then `docker stats` 5 s later:

| Base | Boot | Memory, idle | Notes |
| --- | --- | --- | --- |
| forge (runner off) | 2.8 s | 140 MiB | `Type=notify` holds the boot until Forgejo answers |
| forge with the runner (the ci build) | 1.7 s | 123 MiB | the runner declares itself a few seconds after boot; the ci brief's checks wait for it |
| ctr | 1.7 s (the base), 0.9 s (the build lab, rebooted image cache warm) | 23 to 25 MiB | registry and the learner's systemd session; a build in progress peaks higher (the brief saw 260 MiB) |
| cm | 2.3 s | 57 MiB | the three servers answer SSH (`lab-servers-ready` waits for port 22); `docker stats` reads the lab's own cgroup, so the machines' memory may be under-counted |

## 6. Rules for the five READMEs (what a writer reads first)

Every Module 6 base:

- **No `sudo` for the learner.** Checks read what only root writes (tokens in `/etc/lab/`, the stand-ins' logs, moto's recorder, the registry through the checker's password, the servers' files under `/var/lib/machines`). A wrong fix that "edits the checker" doesn't exist; one that puts a fake tool first in the learner's `PATH` is refused because checks run root's tools by full path.
- **Names at every boot, never only at the first.** Docker writes `/etc/hosts`, `/etc/resolv.conf` and `/etc/hostname` for each new container. Every base here writes its names at every boot (`lab-boot`, `lab-hosts.service`, `lab-ctr-boot`, `lab-net.service`); a lab's own names go through the same mechanism. This is also what lets a snapshot boot (section 8).
- **Secrets made at first boot** (`/etc/lab/first-boot.d/`), never committed and never at build when a learner could find them in the image's history; root's copy beside them.
- **Certificates come from `lab-cert`** while a base or lab is built; never a CA of a lab's own (one CA means one trust store, and az's `certifi` bundle already has it in `clouds`).
- **A scan's answer comes from the module's one frozen OSV set** (3.1); recut it for everyone when scenery adds a package.
- **Checks run root's programs by full path** and run the learner's work as the learner: `runuser -l learner -c` in `clouds` (a login shell, so `/etc/profile.d/lab-clouds.sh` applies), `runuser -u learner --` elsewhere, as the briefs did.
- **File modes:** no `COPY --chmod` for a file in a new folder (it gave `/etc/lab/first-boot.d/` mode 644 in the cli brief); files copied from a Windows checkout arrive 755 (ruff reports `EXE002`): `chmod` in the Dockerfile.

Per base, beyond the briefs' own lists (the git brief's six, the ci brief's six, the cli brief's six, the containers brief's seven, the cm brief's five, the sdk and apis briefs' lessons, which all stand):

- **forge:** the runner is off; a ci lab enables it. Forgejo dismisses approvals asynchronously (the git brief's T4); checks read the server's repository in place or through `git archive`, never `git clone` as root.
- **clouds:** a lab names its stand-ins in `/etc/lab/services` and nothing else starts; each HTTPS stand-in has its own loopback address, and a lab's new HTTPS name takes the next free one (`127.0.0.4` on) in `/etc/lab/names`; `estate` writes once, `moto` re-seeds every boot, so a check that changes AWS with `lab-change` must compute the truth from moto, as `lab-truth` does; a check that runs `pwsh` starts it once (Az's first call costs 7 to 8 s).
- **ctr:** checks read the registry and run images in root's own store (`/var/lib/lab-check/store`), never the learner's; the learner's `XDG_RUNTIME_DIR` is in the image's `ENV`, so a check that runs Podman as root passes `--creds` or `--authfile`.
- **cm:** a server is a machine of its own (SSH for the learner, `systemctl -M` and `/var/lib/machines/M` for checks); nothing else may listen on the control node's port 80.

## 7. A prototype lab from each brief, on these bases

Each brief's lab was copied into `prototypes/content/topics/<topic>/exercises/<lab>/`, its `FROM` changed to the base, its checks turned into `checks.yaml` where they weren't, and an `exercise.yaml` added; then the scratch `labcheck.py test` ran its whole contract (pristine fails, solution passes, restart trial, each named check alone, each wrong fix refused by its named check). The changes each needed are section 10's.

| Brief | Lab, on | Contract | The brief's own runner | What trying it on the shared bases found |
| --- | --- | --- | --- | --- |
| git | `write-merge-both-ways`, forge | **holds**, 51 s (6 wrong fixes) | not run as a contract by the brief | nothing: the ci brief's `app.ini` (Actions on, sign-in to view off) changes no git check |
| ci | `build-stock-pipeline`, forge + runner | **holds**, 430 s (408 s with the snapshot) | 663 s, busy PC, without the stand-alone runs | its checks' timeouts added to 630 s, over `labcheck`'s 600: refused at load until one was cut; the runner must be enabled by the lab |
| cli | `build-the-estate-list`, clouds | **holds**, 202 s (snapshot) | 181 s | **the plain lab's work must wait for `lab-ready`** (first run: the solution ran mid-seeding, `runs/cli-build-snapshot-run1-no-ready-wait.txt`); the log check reads the merged `fakearm.py`'s format; `runuser -l` reset the environment until `/etc/profile.d/lab-clouds.sh` existed |
| powershell | `build-owner-tags`, clouds | **holds**, 360 s (snapshot) | 653 s, under load | the merged `fakearm.py` serves Az unchanged; the estate through a `boot.d` hook |
| sdk | `debug-the-nightly-inventory`, clouds (from systemd to plain) | **holds**, 194 s (snapshot) | 323 s | units became `services.d`; moto without IAM when the lab has no estate (the cli brief's IAM rule had to become per-lab) |
| apis | `build-nightly-export`, clouds | **holds**, 127 s (136 s with the snapshot) | 201 s | **port 443 clash** with `fakearm.py` (section 1, item 5); **the SDK venv's `requests` trusts `certifi`, not the system store**, so the lab CA must be in `/opt/sdk`'s `certifi/cacert.pem` too (first run: `CERTIFICATE_VERIFY_FAILED`, `runs/apis-build-*-run1-certifi.txt`) |
| containers | `build-ship-stock`, ctr | **holds**, 405 s (383 s with the snapshot, after a fix) | 934 s, busy PC | **`iptables` missing**: netavark 1.4 needs it for a root container's network, so the `recipe` check's root build failed ("netavark: No such file or directory"); `lab-ctr-boot` failed when a lab had no first-boot script; **`recipe` leaned on the learner's sign-in** (below, 8.3) |
| containers (probe) | `write-probe-compose`, ctr (new, section 9) | **broken, as a finding**: the two services find each other by name after `podman-compose up`, and come back after a reboot (`restart: always` and the user's `podman-restart.service`), but **after the reboot `front` can't resolve `stock`**: aardvark-dns, Compose's name server, doesn't come back | not tried by the brief (its question 3 and "Not verified") | the containers brief's Compose lab needs either `restart_trial: false` with a reason, or a user unit that runs `podman-compose up -d` at boot (not tried) |
| config-management | `build-legacy-fleet`, cm | **holds**, 468 s (429 s with the snapshot) | 672 s | **twice in four runs, under other designers' load, a playbook run right after boot found one server unreachable** (`runs/cm-build-baseline-run1-flake.txt`, `-run2-flake.txt`: `web1`, then `web2`, `unreachable=1` on the first task), so `labcheck` gave up on the contract; six boots in a row on a quiet PC never reproduced it. `lab-servers-ready` waits only for port 22 to open; the base should wait for a real login (`ssh -o BatchMode=yes deploy@M true` as the learner) and set Ansible's `timeout = 30` and `[ssh_connection] retries = 3` in the base's `ansible.cfg` (not tried) |

Every contract here ran once in its final form (cm, ci and containers twice: snapshot and baseline). Times are on the owner's PC with one or two other designers' containers busy beside them; every one is faster than the brief measured on the busier PC earlier in the day, so compare a brief's number with caution.

## 8. CI time: the snapshot experiment

### 8.1 What was changed (scratch copy only)

Under ADR-0018's fifth amendment, each check a wrong fix names must also pass "first and alone on a fresh solved lab": today `labcheck test` starts a fresh container and applies `solution.sh` again for each such check. In a Module 6 proof the solution is the expensive part (a converge of three servers, a pipeline run, an image built and pushed), so every named check pays for it again.

`LABCHECK_SNAPSHOT=1` in the scratch `labcheck.py` (`prototypes/tools/labcheck.py`, `test_lab` and `named_checks_stand_alone`): for a lab with `restart_trial: true`, right after `solution.sh` is applied and **before any check runs**, `docker commit` saves the solved container as an image; each named check's stand-alone run then starts a container from that image (the same `docker run` arguments, `/sbin/init` for a systemd lab) and runs the check, with no solution applied. The image is removed at the end. Nothing else changes: the pristine run, the solution's run, the restart trial and every wrong fix are as today.

**Why only with `restart_trial: true`:** a container started from a committed image is the solved lab rebooted. Its files are all there, but nothing that lived only in memory or on a tmpfs: no process the solution started by hand, no `/run`, no moto state. The restart trial has already proved that every check passes on the solved lab after a reboot; a lab without it hasn't, so it keeps today's runs.

### 8.2 The numbers

Each heavy proof ran twice back to back, with and without the snapshot (`runs/<lab>-snapshot.txt`, `-baseline.txt`); seconds, from the phases `labcheck` printed:

| Lab | Named checks / wrong fixes | Contract, today's way | With the snapshot | The stand-alone runs: today / snapshot | Commit | Saved |
| --- | --- | --- | --- | --- | --- | --- |
| cm build | 5 / 10 | 468 | 429 | 123.6 / 68.0 | 4.7 | 39 s (8%) |
| ci build | 3 / 8 | 430 | 408 | 90.5 / 61.5 | 1.2 | 22 s (5%) |
| containers build | 6 / 9 | 405 | 383 | 134.8 / 47.0 | 5.4 | 22 s (5%; the stand-alone runs alone saved 88 s, and the wrong fixes ran 49 s slower in that run, noise from the PC's other load) |
| apis build (cheap solution) | 2 / 9 | 127 | 136 | 25.0 / 24.6 | 6.7 | -9 s |

A snapshot's stand-alone run costs its boot (1 to 4.5 s) and the check; today's costs a boot, the solution (10 to 18 s in these labs) and the check. So the snapshot saves about one solution per named check, minus one commit: worth it when the solution takes longer than the commit (5 to 7 s for a clouds lab, whose image layer holds the SDK venv's writes; 1 to 5 s for systemd labs). **It is not the big lever** these briefs hoped (the containers brief expected it to take each proof under 5 minutes): the solutions are 15 to 25 s here, not the 35 s the briefs measured under load.

### 8.3 What a snapshot can't keep, and what it caught

A container from the snapshot is the solved lab rebooted, plus one difference a `docker restart` doesn't have: it is a **new container**, so Docker writes its `/etc/hosts`, `/etc/resolv.conf` and `/etc/hostname` afresh. So it loses: every process the solution started (a service the learner ran by hand), everything on a tmpfs (`/run`, including the learner's `XDG_RUNTIME_DIR` and Podman's sign-in in it), in-memory state (moto's), anything a base writes only at first boot into Docker's three files (every base here writes them at every boot, section 6), and anonymous volumes (none here). The restart trial, which a lab must pass to use the snapshot, already requires a check to survive all of these but the last two.

What changes in the test: today a named check alone proves "passes first on a fresh solved lab, without a reboot"; with the snapshot it proves "passes first on a solved lab after a reboot". The restart trial covers the reboot but only after every check has run once in order, so a check can lean on an earlier one there; the solution's own run covers "without a reboot" in the same way. A check that passes in order but not first and alone after a reboot is caught only by the snapshot. **It happened:** the containers build's `recipe` check failed on the snapshot (`runs/ctr-build-snapshot-run1-recipe-leaned-on-learner-login.txt`). Root's `podman build` pulls the base image named in the learner's `Containerfile`; `--creds` doesn't reach a build's `FROM` pulls, so podman used the learner's sign-in from `$XDG_RUNTIME_DIR/containers/auth.json` (the image's `ENV` points root's shell there). On a fresh lab the learner had just signed in; in order after a restart, an earlier run of `recipe` had already pulled the base into root's store; first after a reboot, neither, and the check refused a right answer. A learner who restarts Docker and then presses check would have met it. The fix (root signs in with `--authfile` to a file of the check's own) passed the snapshot run (383 s, `runs/ctr-build-snapshot.txt`), and is a rule for the ctr README: **a check that builds as root uses `--authfile`, never `--creds`.**

The other direction, a check that passes after a reboot but would fail first on a fresh lab without one, is still covered by the solution's in-order run only when that check happens to be first. No such case was seen: of the 30 stand-alone snapshot runs here (cm 5, ci 3, containers 6, cli 4, PowerShell 3, sdk 4, apis 3, git 2), the only failures were `recipe` (above) and the Compose probe's check, which failed after the restart trial's reboot too (section 7).

### 8.4 What else dominates, and the recommendation

The wrong fixes (sums over each contract's, seconds; for plain labs "boot" includes waiting for `lab-ready`):

| Lab | Wrong fixes | Start and boot | Applying the wrong fix | The named check |
| --- | --- | --- | --- | --- |
| cm build | 10 | 28 | **123** (a converge of three servers each) | 65 |
| ci build | 8 | 20 | 74 | **192** (each probe runs a real pipeline through the runner: 22 to 29 s) |
| containers build | 9 | 19 | **134** (an image built and pushed each) | 49 |
| PowerShell build | 9 | **83** (Az's environment and the first sign-in at first boot, 9 s a container) | 61 | 66 |
| cli build | 9 | 58 (moto's seeding, 6.4 s) | 35 | 25 |
| sdk debug | 7 | 31 | 1 | 26 |

Boots are not the cost in the systemd bases (2 to 3 s). In order of what they save:

1. **Fewer wrong fixes in the three heavy proofs:** six each, as the briefs' own trims propose (cm 10 to 6 saves about 85 s, ci 8 to 6 about 60 s, containers 9 to 6 about 55 s).
2. **The ci brief's own proposal:** probe several wrong workflow files in one solved container, since the cost is the pipeline run, not the container (a contract change; not tried).
3. **The snapshot, for every lab with `restart_trial: true`** (ADR-0018 amendment, owner's decision): 20 to 90 s on a heavy proof, a few seconds lost on a cheap one, and a stand-alone test that is "first after a reboot", which caught a bug the current contract couldn't. **Recommended for its correctness as much as its time.** A writer must then make every first-boot-only step idempotent across a new container (all five bases already are).
4. **Not tried, for the clouds labs:** start each wrong fix from a snapshot of the booted pristine lab, skipping first-boot work (the PowerShell build's 9 s a container): it changes "a wrong fix on a fresh lab" to "on a rebooted one", so the same restart-trial condition would apply.
5. **The caps:** with (1) and (3), cm about 345 s, ci about 350 s, containers about 330 s on this PC: all over the 5-minute cap. **Ask for the 8-minute cap Module 5 gave its real clusters for these three** (three servers, a forge and runner, an engine and registry are each a cluster in that sense); everything else measured here is under 5 minutes, the git write lab at 51 s.

## 9. The runner spike (for the coordinator to run)

Nothing here ran on a GitHub runner. What is new to the runner in Module 6, and why each is a risk:

| New | Base | Why it may fail on a runner |
| --- | --- | --- |
| an unprivileged user making user namespaces (rootless Podman: `newuidmap`, `crun`, `fuse-overlayfs` with `/dev/fuse`, `slirp4netns`) inside a privileged container | ctr | Ubuntu since 23.10 restricts unprivileged user namespaces through AppArmor (`kernel.apparmor_restrict_unprivileged_userns=1`), and the runner's AppArmor applies inside our containers **by a program's path** (content README). Ubuntu's own profiles for `/usr/bin/podman`, `crun`, `slirp4netns` and `buildah` allow `userns`, so a host profile with the same path may be what makes it work; or the restriction may refuse it. Docker Desktop's kernel has no AppArmor, so nothing here can tell |
| a user systemd session (linger, `systemd-run --user`) for aardvark-dns, in the lab's systemd | ctr | never run on a runner; the vault base's podman is root's and has no session |
| three `systemd-nspawn` machines, each with its own systemd and `sshd`, on a bridge, with four labs at once on four CPUs | cm | nested systemd under `--cgroupns=private` one level deeper than any lab today; no host profile is known for `systemd-nspawn`, but none is known to be absent |
| a forge with a host-mode runner starting Node actions, OSV-Scanner offline | forge | programs never run on a runner (`forgejo`, `forgejo-runner`, `node`, `osv-scanner`); the job's processes are the runner user's |
| a **plain** lab that runs `dnsmasq` on port 53 and writes `/etc/resolv.conf` | clouds | a plain container on a runner gets Docker's `docker-default` AppArmor profile (a privileged one doesn't); the paper base and the scripting labs run plain there, but none binds a port or runs `dnsmasq`; `pwsh` (.NET) has never run there |
| `docker commit` of a running lab, and a container from it | all | the snapshot (section 8): the runner's Docker may use the containerd image store, and commit time there is unknown |

**The draft pull request.** One branch, as #441 was: the five bases under `content/lab-bases/`, a probe topic `content/topics/csa.auto.base-probes/` in no track (CI's content check then says "isn't in any track's modules", on purpose), eight probe labs, and **`tools/labcheck.py` changed on that branch only**. It never merges. Four pushes, so each probe runs four times in the Labs job as it is (ten shards, `--jobs 4`; the probe topic's labs share one shard with about 30 others).

**`labcheck.py` on the branch** (built on this scratch copy):

1. prints what a passing check printed (the facts, below), each phase's seconds (built, pristine, solution, restart trial, the named checks alone, the wrong fixes; the copy in `prototypes/tools/` already does this), each container's start and boot time, and `docker stats` memory after the solution's checks;
2. runs each named check alone **both ways**, on a fresh container with the solution applied and on a snapshot (section 8), and prints both verdicts and both times: the spike proves on the runner whether the two always agree, and what the snapshot saves there;
3. adds a check id `facts`, if a lab has one, to the output however it ends: each probe has a `facts` check (always passes, named by no wrong fix) that runs `spike/runner-facts.sh` and prints the machine's AppArmor state, `kernel.apparmor_restrict_unprivileged_userns`, `/dev/fuse`, the host profile (if any) attached to each program the base runs, whether the learner can `unshare -Ur`, and `podman info` as the learner.

**The probes, and what each proves**:

| Probe lab | From (on these bases, section 7) | Proves on the runner, if its contract holds four times |
| --- | --- | --- |
| `build-probe-ctr` | containers' `build-ship-stock` | rootless Podman as the learner: user namespaces, `newuidmap`, `fuse-overlayfs`, a two-stage build, a push over TLS with sign-in; root's checking store beside it; the snapshot of a lab whose learner's store holds images |
| `write-probe-compose` | new, small (`prototypes/content/topics/csa.auto.containers/exercises/write-probe-compose/`, with the `facts` check): the learner's `podman-compose up -d` of two services; the check asks one for the other by name | the user session (linger, `XDG_RUNTIME_DIR`) and aardvark-dns. On the PC it passes before a reboot and fails after one (section 7): fix that first, then probe |
| `build-probe-cm` | config-management's `build-legacy-fleet` | three `systemd-nspawn` machines boot and answer SSH, a converge of three servers, idempotence and drift checks, `docker restart` with the machines inside; four such labs at once on four CPUs |
| `build-probe-ci` | ci's `build-stock-pipeline` | Forgejo and its runner in host mode, `actions/checkout` from the mirror on the root's Node, required checks blocking a merge, ruff, gitleaks and OSV-Scanner on the merged records |
| `write-probe-git` | git's `write-merge-both-ways` | the forge without the runner, with the ci brief's `app.ini` |
| `build-probe-cli` | cli's `build-the-estate-list` | the plain base under `docker-default`: `dnsmasq` on 53, `/etc/resolv.conf`, moto with IAM, `az` over TLS with the lab CA in its `certifi`, gcloud's overrides, the merged `fakearm.py` |
| `build-probe-ps` | PowerShell's `build-owner-tags` | `pwsh` and .NET under `docker-default`, Az signing in to `fakearm`, `inotifywait`, and Az's 7 to 8 s first call on a runner's CPU |
| `debug-probe-sdk` | sdk's `debug-the-nightly-inventory` | Azurite on the root's Node, fake-gcs-server, the gate, moto without IAM, a lab's own `services.d` and `boot.d`, and the throttled run's length on a runner |

**What to read in the logs, and what to do if a probe fails:**

- **`build-probe-ctr` fails with `newuidmap: write to uid_map failed` or `cannot clone: Operation not permitted`** and `facts` shows `restrict_unpriv_userns=1` with no profile for `/usr/bin/podman`: the runner refuses. Fallback A (keeps the learner without `sudo`): the Labs workflow sets `sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0` on the runner before the contracts (one line in `labs.yml`; a workflow file, so it merges by the gh-token rule in the memory notes). Fallback B, the containers brief's: root Podman with `vfs` for the learner through one `sudoers` line, which weakens "no `sudo`" (root Podman can mount `/`): the coordinator's decision. **Fallback A also says something about learners:** a learner running Docker Engine on Ubuntu 23.10 or later (not Docker Desktop) has the same restriction on their own machine, so the lab's "Before your first lab" note would need the same `sysctl` (an owner-queue item if it comes to that).
- **`build-probe-cm` fails at boot** (a machine never answers SSH; `lab-servers-ready` times out): read `facts` and `journalctl -u systemd-nspawn@web1` in the failure output; first try two machines (the cm brief's question 1), then the cgroup: `--cgroupns=private` is already what `labcheck` uses.
- **`build-probe-cli` fails** with `dnsmasq: failed to create listening socket` or a `resolv.conf` write refused: move the name server to a port above 1024 and point `/etc/resolv.conf`... which can't name a port; the fallback is `/etc/hosts` alone for the lab's names and no name server (real names then fail by "no such host" from `nsswitch` instead, the same effect).
- **A snapshot run disagrees with its fresh run** on any probe: the snapshot is not proposed until the disagreement is understood (section 8 lists what a snapshot can't keep).
- **Timings:** each probe's contract on the runner against its time on the PC (section 8's table), and the restart trial's length (Module 5's spike saw 10.7 to 11.5 s on a runner against 5 s on the PC).

**Cost of the spike:** eight probes, about 37 minutes of contracts in all per push on this PC's numbers (sections 7 and 8), all on one shard since they share a topic; split them into two probe topics if that shard's wall time matters, four pushes.

## 10. What each topic's writer changes from its prototype

| Topic | Starts `FROM` | Changes, all tried in section 7 unless marked |
| --- | --- | --- |
| 65 git | `lab-base-forge` | none to the labs; the base's `app.ini` has Actions on and `REQUIRE_SIGNIN_VIEW = false` (the brief's fact T3: `/api/v1/version` now answers without a token; nothing in the labs reads it); labs keep enabling `rowan` and `kit` themselves |
| 72 ci | `lab-base-forge` | every lab adds `systemctl enable forgejo-runner.service` to its `RUN`; the build's checks' timeouts added to 630 s, over `labcheck`'s 600 (the brief's runner wasn't `labcheck`): `lint-before-tests` is cut from 300 to 270 here, and the writer sets them by measurement; the OSV records are the merged set at the same path |
| 66 cli | `lab-base-clouds` | `/etc/lab/services` = `estate moto arm gce az-cloud`; the tenant is `00000000-0000-0000-0000-0000000000f1` in the solution, the wrong fixes and the handover (the base's); `report-reads-as-reader` reads the caller from the merged `fakearm.py`'s log, whose lines are `METHOD APPID AGENT PATH ...` (field 2, ignoring `-`), not `OID PATH`; checks become `checks.yaml` (the brief's `checks/*.sh` with `# description:` and `# expect:` turn into `description`, `expect: {contains: ...}` and `command`, as `prototypes/content/topics/csa.auto.cli/` shows) |
| 67 powershell | `lab-base-clouds` | `/etc/lab/services` = `arm az-pwsh`; the Azure estate is written by a `boot.d` hook (`lab-estate shop` once), as the brief's `lab-clouds` did; checks to `checks.yaml` the same way; `modules.txt` loses PSScriptAnalyzer |
| 68 sdk | `lab-base-clouds` (plain, not systemd) | units become `services.d` entries: `moto azurite gcs gate` (`gate` is the lab's own script), the per-boot `seed.py aws` a `boot.d` hook, `GCS_URL` in `/etc/lab/gcs.env`; `check.py` and `seed.py` run with `/opt/sdk/bin/python3`; the learner's interactive shells have the base's `AWS_ENDPOINT_URL` (moto direct, past the gate): the job itself runs with `env -i` and its own `job.env`, so the checks are unaffected, but the prompt should say which address the job uses |
| 69 apis | `lab-base-clouds` | `/etc/lab/services` = `shopapi`; the API listens on `127.0.0.3`, the impostor in `apicheck` on `127.0.0.9` (both changed in the base's copies); certificates from `lab-cert` (the API's own CA is gone); `python3` is the SDK venv's (requests 2.34.2 and PyYAML 6.0.5 rather than the archive's 2.31 and 6.0.1) |
| 70 containers | `lab-base-ctr` | the base gains `iptables` (netavark needs it for root's builds); `lab-ctr-boot`'s first-boot loop failed the unit when a lab had no first-boot script (`[ -e "$s" ] && bash "$s"` as the last command under `set -e`): fixed in the base's copy; every check that builds or pulls as root signs in with `--authfile` to a file of its own (the build's `checks.sh` here shows it); the Compose lab's names don't survive a reboot (section 7) |
| 71 config-management | `lab-base-cm` | none to the labs; the base's readiness should be a real SSH login and Ansible should retry connections (section 7: a server found unreachable twice under load) |
| Checkpoint 6 | `lab-base-clouds` for any lab; its Python is the browser's | one `estate.py` for all three clouds with the PowerShell brief's Azure shape, grown with storage accounts, NSGs, public IPs, firewalls and buckets (the cli brief's question 1 and 8); its recorded responses come from it |

## 11. Not verified

- **Nothing ran on a GitHub runner** (section 9 is the plan for it): rootless Podman, the user session and Compose, `systemd-nspawn`, the forge's runner and Node, `dnsmasq` and `pwsh` under `docker-default`, `docker commit` there, and every time in this file on a runner's CPU.
- **Each contract here ran once or twice**, on a PC shared with other designers' containers (two to three busy containers of theirs at most moments, `docker stats`); Module 5's writers ran three times before `ready`. The timings are upper bounds for a quiet machine.
- **Not built:** the `facts` check in the probe labs other than `write-probe-compose`; the spike's both-ways `labcheck`; the README files themselves (section 6 is their core); the fixes proposed but not applied (the cm base's SSH readiness and Ansible retries, Compose names after a reboot).
- **Not tried:** the two size trims in 3.3 (`moto` extras, nothing smaller for `az`); `npm ci` from a committed lock for Azurite; a hash-locked `requirements.txt`; two different Module 6 labs at once on the PC beyond the contracts' own; a learner's Docker Engine on native Linux (only Docker Desktop on Windows).
- **Licences not read today:** the OSV records' (GHSA and PYSEC believed CC BY 4.0, Debian's unknown: both briefs say the same); everything else is as the briefs read it, from each project's licence file or package `copyright`.
- **The two `estate.py` files** were not merged; both ran (the cli lab with the cli brief's, the PowerShell lab with the PowerShell brief's through `lab-estate`).
- **Memory of the cm base's machines:** `docker stats` read 57 MiB for the lab container with three booted servers inside, which looks low; the machines' processes may be counted elsewhere. Not investigated.

