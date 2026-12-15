# Module 6 brief: Automation foundations

The final plan for Module 6 of the Cloud Solutions Architect track, written by the critic on 2026-12-15 from the eight topic briefs of 2026-12-15 (`docs/plans/cloud-module-6/csa.auto.*.md`), the base design (`lab-bases-m6.md`) and the checkpoint design (`csa.m6.checkpoint.md`). Prototypes stay in the design scratch folder and are named here as `m6-plan-scratch/...`. Nothing here is in the repository yet.

**How to use it.** This file decides; the designers' briefs hold the detail. Where they disagree with it, this file wins, and each topic's section says where. Everything a topic's section doesn't mention stands as its designer wrote it. A writer needs this file and their topic's brief; the base design and the checkpoint design are for the base builder and the checkpoint writer. [CRITIQUE.md](CRITIQUE.md) lists every problem found, what was done, what the critic read and what was re-checked.

The owner's rule decided every judgement call: the best learning experience, then memory retention, then free. **Nothing in Module 6 costs money and nothing touches a cloud account.** The clouds appear as their real tools pointed at local stand-ins (moto, our own Resource Manager and Compute stand-ins, Azurite, fake-gcs-server) or as recorded answers. Each call is in section 10.

Topics are named by id. The spec's numbers change in one place: the order (section 2).

## 1. The plan in one screen

- **Eight topics, as the spec lists them, in a new order:** git, cli, **apis, sdk, powershell**, containers, config-management, ci. REST by hand comes before the SDKs that wrap it; PowerShell's Pester comes after pytest; and PowerShell meets cli's Azure identities again after a gap, which is a spaced retrieval (section 2).
- **The module map changes:** Module 6 needs Modules 4 and 5, not only Module 1 and Python Foundations. Every brief builds on Module 4's secrets, tokens and vulnerabilities and Module 5's retries and jitter; the map said otherwise (section 2.2).
- **Five lab bases on one root** (section 4): `lab-base-auto` (the root; no lab starts from it), `forge` (systemd: git, ci), `clouds` (plain: cli, apis, sdk, powershell, Checkpoint 6), `ctr` (systemd: containers), `cm` (systemd: config-management). About 4.7 GB new for a learner who does the whole module.
- **Two kinds of exercise in one topic, a first for the app:** browser Python (Pyodide) for what a function does, labs for what needs a machine. A prep step proves the app handles both in one ladder (P5).
- **Browser Python with the clouds' SDKs needs an ADR-0023 amendment** (boto3, botocore and the Azure SDK are pure Python but not in Pyodide's lock). It is the owner's (section 10, Open 1). Meanwhile nothing in wave 1 needs it, and the sdk topic is in wave 2; the platform step is built and the sdk writer builds on the Proposed amendment, as ADR-0023 itself was built on. If it is declined, each such item becomes a lab with pytest (section 5, sdk).
- **PyYAML in the browser** under ADR-0023's existing "one package at a time" rule: decided, not queued (apis, config-management).
- **pytest is taught in `csa.auto.sdk`** (its `test-offline` skill), with a lab where the learner's tests must catch broken copies of a tool. PowerShell's Pester, ci's pipelines and Checkpoint 6 build on it.
- **`labcheck` changes, one ADR-0018 amendment (sixth, Proposed):** (1) a plain lab with `/usr/local/sbin/lab-ready` is waited for as a boot is; (2) for a lab with `restart_trial: true`, each named check's stand-alone run starts from a snapshot of the solved lab taken before any check ran; (3) optionally, a lab may publish one port to `127.0.0.1` for the learner's `start` only (the forge's web page). Items 1 and 2 are prep steps; item 3 waits for the spike to try it in a browser.
- **CI: 160 minutes for the module, measured alone on the owner's PC** (section 9). Caps: 5 minutes a build or debug, **8 for the six heavy proofs** (containers', config-management's and ci's build and debug), 3 for an example, fill-in or write (4 on the three heavy bases), 5 a checkpoint part, never 10.
- **Stories: one real incident a topic, no repeats, two moved and two replaced** (section 3.6): Uber 2016 is already `csa.sec.secrets`' story, and Codecov 2021 is already told in that lesson, so sdk and containers get others.
- **Checkpoint 6 is two plain labs on `clouds`** with the real SDKs replaying recorded answers. The build comes under its cap by 15 wrong fixes instead of 25, two checks folded and the pytest runs in one process. The topics gain four items so the checkpoint is fair (section 6).
- **A runner spike before wave 1** (P3): five bases, eight probes, four pushes. Wave 1 needs its forge and clouds probes green; wave 2 needs ctr, cm and the forge's runner.
- **Time:** about 2,410 minutes of topics and 175 of checkpoint, about 43 hours.

## 2. Topic order and real prerequisites

### 2.1 The table

| # | Id | Title | `prerequisites:` | Skills | Minutes | Base | Browser packages |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 65 | `csa.auto.git` | Git for infrastructure | `csa.m1.checkpoint`, `py.m6.checkpoint`, `csa.sec.secrets` | `commit-a-change`, `keep-secrets-out`, `merge-and-resolve`, `review-a-change`, `read-history` | 320 | forge | none |
| 66 | `csa.auto.cli` | Cloud command lines | `csa.auto.git`, `csa.sec.secrets` | `cli-identities`, `output-formats`, `filter-output`, `paging`, `safe-cli-scripts` | 280 | clouds | none |
| 67 | `csa.auto.apis` | APIs and data formats | `csa.auto.cli`, `csa.ds.failure`, `csa.sec.federation` | `json-and-yaml`, `yaml-traps`, `jq-filters`, `call-with-auth`, `respect-rate-limits`, `follow-the-pages` | 290 | clouds | `pyyaml` |
| 68 | `csa.auto.sdk` | Cloud SDKs in Python | `csa.auto.apis` | `make-clients`, `credential-chains`, `page-through`, `retry-throttled`, `test-offline` | 285 | clouds | the SDK list (P4b) |
| 69 | `csa.auto.powershell` | PowerShell for operations | `csa.auto.sdk` | `objects-in-pipeline`, `safe-scripts`, `az-module`, `pester-tests`, `windows-admin`, `ps-or-bash` | 300 | clouds | none |
| 70 | `csa.auto.containers` | Containers | `csa.auto.git`, `csa.sec.secrets`, `csa.sec.vulnerabilities` | `small-images`, `non-root`, `layers-and-cache`, `registries`, `scan-images`, `compose-locally` | 320 | ctr | none |
| 71 | `csa.auto.config-management` | Configuration management | `csa.auto.apis`, `csa.auto.containers`, `csa.sec.secrets` | `write-playbooks`, `prove-idempotence`, `vault-and-secrets`, `read-chef-and-puppet`, `image-or-configure` | 305 | cm | `pyyaml` |
| 72 | `csa.auto.ci` | Continuous integration | `csa.auto.git`, `csa.auto.sdk`, `csa.sec.secrets`, `csa.sec.vulnerabilities` | `write-a-pipeline`, `gate-the-merge`, `fail-fast`, `scan-every-change`, `keep-ci-secrets-safe` | 305 | forge (with runner) | none |
| | `csa.m6.checkpoint` | Checkpoint 6: the estate inventory | all eight | (draws on all) | 175 | clouds | none |

Notes on the table:

- **Prerequisites are the real ones,** as Module 5's were. `csa.ds.failure` brings Module 5 and Module 3 through its chain; `csa.sec.*` bring Module 4. `csa.auto.cli` and `csa.auto.sdk` carry the order inside the module. Config-management keeps `csa.auto.containers` (its image-or-configure judgement leans on it); ci drops `csa.auto.containers` (nothing needs it) and gains `csa.auto.sdk` (pytest).
- **Minutes** are the designers' estimates after this plan's trims and additions, **not timings of a person.** Every outline says 240 today. Git, containers, config-management and ci sit above 300; each has a trim named in section 5, and the cold review times each lab before `estimated_minutes` is fixed.
- **Order, and why:** (1) learning: the SDK lesson can say "the paginator is your `fetch_all`, the retry mode is your `get_json`" instead of teaching both directions; Pester is introduced as "pytest for PowerShell", which needs pytest first; the two Python topics sit together. (2) Retention: PowerShell re-meets cli's identities, contexts and "name the identity on every command" two topics later, which is a spaced retrieval rather than a repeat while it's fresh. (3) Free either way. Containers, config-management and ci keep the spec's order: an image is the first half of "image or configure", and ci runs everything the module built.

### 2.2 The map

The spec's map has `m1 --> m6` and `py --> m6`. The briefs, rightly, build on `csa.sec.secrets`, `csa.sec.federation`, `csa.sec.vulnerabilities` (Module 4) and `csa.ds.failure` (Module 5). **The map gains `m4 --> m6` and `m5 --> m6`,** and the module's opening line says "This module needs Python Foundations and Modules 4 and 5." (Module 5's critic found the same mistake the other way, and kept the map; here the dependence is in labs, not single words, so the map moves.) A Module 6 lesson that uses a Module 2 word (Azure Hybrid Benefit, a domain controller) says it in one plain sentence: Module 2 is not a prerequisite.

## 3. Rules every Module 6 item follows

Module 5's rules (its brief, sections 3.3 and 3.7, and `content/README.md`'s "Cloud Module 5's lab bases") stand: `# fails: CHECK-ID` on every wrong fix, refused by its answer, every time; every check stands alone and gives up within 20 s of what never comes; no refusal rests on timing or chance; proof checks that would teach run quietly; thresholds in the middle of a measured gap; pins two weeks old; host names under `shop.test`. These add to them.

### 3.1 The learner programs now

Python (browser and labs), Bash, PowerShell, YAML (Ansible, workflows) and Containerfiles. Python Foundations taught functions, collections, files, errors and `assert` tests; **not** classes, keyword-argument unpacking, `dict.get`, `json` or pytest. Each topic teaches what it uses, at first use: apis owns `json`; sdk owns keyword arguments, `**`, `.get`, attributes on returned objects and pytest. In a lab the learner edits with `nano`, as Module 1 taught.

### 3.2 Browser exercise or lab

- **Browser Python** for what a function does with data or a client: fast, Run and Check, no network, standard library or declared packages. Every browser exercise stays under 40% of its time limit in `npm run time:content`; a topic with SDK packages relies on the warm import (P4b), never on a raised limit without a comment.
- **A lab** for anything that needs a real tool, a shell, a network, Git, a container engine, a service or a file on disk the learner arranges.
- **Google's SDK never runs in the browser** (gRPC; `cryptography` aborts Pyodide under Node on Windows). Google is met in the labs and in recorded JSON.
- A topic's ladder may hold both kinds, and `review_code` beside `review_labs` (P5 proves the app takes it).

### 3.3 Checks, wrong fixes and their attacks (from Module 5's cold reviews, made rules)

- A check never greps for a gap marker (`___`, `...`, `____`) that the starter's own comment contains; it reads the value through the tool (git's fill-in found this).
- A check's message names the end state or a count, never the hidden fault, the file or the line.
- **Checks read what only root writes** (tokens in `/etc/lab/`, the stand-ins' logs, moto's recorder, the registry through the checker's password, the servers' files). The learner has no `sudo` in any Module 6 base. Checks run root's programs by full path, so a fake tool first in the learner's `PATH` changes nothing.
- **A check that changes the scenery before running the learner's work** (a new estate, a rotated secret, a reseeded catalogue) is how a typed-in answer is refused. It leaves the lab as a correct answer would.
- **A check that runs Podman as root uses `--authfile`** to a file of its own, never the learner's sign-in (the containers build's `recipe` check refused a right answer after a reboot until it did).
- **A check that runs the learner's PowerShell starts `pwsh` once** and sets the session's context inside that one command (Az's first call costs 7 to 8 s).
- **A check that runs the learner's playbook** runs it as the learner, from `~/infra`, with `ANSIBLE_STDOUT_CALLBACK=ansible.builtin.default`, and proves idempotence by effects (change times, `MainPID`), never by the recap alone.
- **A check that watches for a forbidden write counts by an answer** (inotify with a sentinel, a file made read-only for the run), never by polling.
- **A known-wrong solution of a browser exercise** fails at least one test, and each shortcut the prompt forbids has its own.
- **Each lab's contract runs three times** under `labcheck test` before `ready`, and its time is recorded against its cap.

### 3.4 Terms: who defines what

The rule (Module 4's 3.5): one owner a term across all content; any other topic says it in a plain sentence and the app links the owner's entry. Already owned and used here, never redefined: **secret, secret scanner, secret rotation, build secret, podman, git repository, git commit, pre-receive hook, push protection** (`csa.sec.secrets`); **token, credential, least privilege, workload identity** (`csa.sec.authn-authz`); **access token, client credentials, bearer token, OAuth 2.0** (`csa.sec.federation`); **vulnerability, CVE, advisory, vulnerability scanner** (`csa.sec.vulnerabilities`); **retry, exponential backoff, jitter, retry budget, timeout** (`csa.ds.failure`); **idempotency** (`csa.linux.scripting`); **idempotent, idempotency key** (`csa.net.http-semantics`); **throttling** (`csa.linux.cpu`, the CPU kind); **rate limiting** (`csa.net.troubleshooting`, widened: 3.5); **cache** and its family (`csa.ds.caching`); **region, availability zone** (`csa.ds.availability`); **origin** (a web origin), **fork** (a process), **stub** (`py.spec-to-program`, a placeholder function), **alias** (Python's), **exception** (a policy exception).

| Term (claimants) | Owner | The others |
| --- | --- | --- |
| **pagination** (alias paging), **page token** (aliases next token, continuation token, cursor) (cli, apis, sdk) | `csa.auto.cli`, first in order | apis owns `Link header`; sdk owns `paginator` only; neither redefines the two |
| **endpoint** (cli; apis in plain words) | cli | |
| **JSON**, **YAML**, **serialization**, **implicit typing**, **Norway problem**, **YAML anchor**, **REST API**, **API key**, **token bucket** | apis | cli says "JSON" plainly (Module 1 met it in `jq`) |
| **rate limit** (apis wanted an entry, alias quota) | **no new entry:** `rate limit` becomes an alias of `csa.net.troubleshooting`'s `rate limiting` (3.5) | no `quota` alias anywhere (Module 8's service quotas, and `retry quota` exists) |
| **API throttling** (alias throttled request) | sdk | the bare word stays the CPU's; every Module 6 lesson writes "API throttling" at first use |
| **pytest** | sdk | ci and powershell use it |
| **mock** (powershell; sdk deferred to Module 7) | powershell (Pester's `Mock`) | sdk says "stand-in"; Module 7's `csa.se.testing` later owns `test double` and `fake`; nobody writes "stub" for a test stand-in |
| **dependency injection** | sdk, at the depth "a function takes the client it uses" | Module 7 links it |
| **service principal**, **access key**, **service account key**, **named profile**, **named configuration**, **JMESPath**, **projection**, **client-side filtering**, **server-side filtering**, **CLI** | cli | powershell, sdk use them |
| **SDK**, **SDK client**, **credential chain**, **DefaultAzureCredential**, **Application Default Credentials**, **retry mode**, **recorded response**, **replay** | sdk | the checkpoint's README uses them |
| **CI** words | ci, as **continuous integration** (alias CI), **CI pipeline** (alias pipeline), **CI workflow** (alias workflow file), **CI job**, **CI runner** (aliases runner, self-hosted runner), **GitHub Action** (alias reusable action), **status check**, **linter**, **build matrix**, **fail fast**, **dependency cache**, **lock file**, **dependency scanner**, **secret masking**, **pull_request_target**, **pwn request**, **supply-chain attack**, **action pinning** | **no bare `workflow`, `job`, `step` or `action` entry:** Module 14's `csa.int.workflows` and every "nightly job" would be marked with CI's meaning |
| **object pipeline** (powershell) and **CI pipeline** (ci) | each its phrase | |
| **PowerShell module** (no bare alias `module`, which would mark "Module 6") | powershell | config-management's `Ansible module` likewise |
| **Ansible inventory**, **Ansible handler**, **Ansible role**, **Ansible module**, **Ansible fact**, **playbook**, and the rest of config-management's list | config-management | the checkpoint's "estate inventory" is plain words |
| **base image**, **multi-stage build**, **distroless image**, **digest**, **container registry**, **registry mirror**, **image manifest**, **image config**, **ignore file**, **rootless container**, **user namespace**, **subordinate UID**, **container runtime**, **CRI**, **Compose**, **image scanning**, **build cache**, **non-root user**, **OCI**, **build stage** | containers | `csa.linux.containers`' layer, whiteout, overlayfs stand |
| **forge**, **pull request**, **branch protection**, **stale approval**, **merge base**, **merge conflict**, **working tree**, **staging area**, **git branch**, **HEAD**, **fast-forward**, **merge commit**, **squash merge**, **git tag**, **gitignore file** | git | ci uses them |
| **tag** (a resource tag) | nobody yet: Module 8's first topic | every Module 6 lesson says "tag" in plain words |

Each brief's own list stands for every term not in this table.

### 3.5 Glossary changes to topics already written

One line each, in the pull request of the topic that needs it, the written topic's `rev` unchanged:

1. `csa.net.troubleshooting/glossary.yaml`, **rate limiting**: definition widened as the apis brief wrote it ("Capping how often something is done: a router limiting the ICMP answers it sends (so in mtr a hop can look lossy while it forwards every packet), or an API limiting each client's requests and answering 429 past the limit"), and alias `rate limit` added. In the apis pull request.

### 3.6 Stories

One real incident a topic, its primary source read as text by the writer on the day of writing, told with nothing the source doesn't say. Checkpoints have no lesson and no `<Story>`; Checkpoint 6's scenario (the shop) is ours and says so.

| Topic | Story | Source (licence: linked, not copied) | Change |
| --- | --- | --- | --- |
| git | GitHub replaces its RSA SSH host key, 2023 | `github.blog/news-insights/company-news/we-updated-our-rsa-ssh-host-key/` | as designed |
| cli | Atlassian's 883 deleted sites, 2022 | `atlassian.com/engineering/post-incident-review-april-2022-outage` | as designed |
| apis | Stolen OAuth tokens and the GitHub API, 2022 | `github.blog/news-insights/company-news/security-alert-stolen-oauth-user-tokens/` | as designed |
| sdk | **Azure DevOps deletes its own database server, 2023** | `status.dev.azure.com/_event/392143683` | **moved from powershell:** an SDK package swap (`Microsoft.Azure.Management.*` to `Azure.ResourceManager.*`), one call changed from deleting a database to deleting its server, on a rare path the tests didn't reach |
| powershell | **Cloudflare R2: new credentials on the wrong Worker, 2025** | `blog.cloudflare.com/cloudflare-incident-march-21-2025/` | **new** (Uber 2016 is `csa.sec.secrets`' story): a command run without naming its environment went to the default one |
| containers | **Alpine's official images: an empty root password, 2015 to 2019** | `alpinelinux.org/posts/Docker-image-vulnerability-CVE-2019-5021.html`; NVD's CVE-2019-5021 (US government work) | **new** (Codecov 2021 is told in `csa.sec.secrets`' lesson and listed in its resources) |
| config-management | Google Compute Engine loses its addresses, 2016 (incident 16007) | `status.cloud.google.com/incident/compute/16007` | as designed |
| ci | A moved tag reads 23,000 repositories' secrets (tj-actions), 2025 | `github.com/advisories/GHSA-mrrh-fwg8-r2c3` | as designed |

What each new or moved story may say (read as text by the critic on 2026-12-15; files in `m6-plan-scratch/critic/sources/`):

- **sdk, Azure DevOps:** on Wednesday 24 May 2023 a South Brazil scale unit was out from 12:10 to 22:31 UTC (about 10.5 hours). A daily job deletes old snapshot databases. In Sprint 222 the code base replaced the deprecated `Microsoft.Azure.Managment.*` packages (the page's spelling) with `Azure.ResourceManager.*`; a large pull request of mechanical changes hid a typo that turned a call deleting an Azure SQL Database into one deleting the server that hosts it. "The conditions under which this code is run are rare and were not well covered by our tests." Ring 0 had no snapshot databases, so the job did nothing there (the powershell brief's "no snapshot was old enough" is wrong: say "none existed"). In Ring 1 one was old enough; deleting the server deleted all seventeen production databases of the scale unit. No data was lost. Next steps included "a new test ... which fully exercises the snapshot database delete scenario against real Azure resources" and "Azure Resource Manager Locks to key resources". The lesson: an SDK upgrade is a code change; test the rare path (the second page, the throttled call, the delete), and run read-only jobs as identities that can't delete. Place it after idea 15 (testing without a cloud).
- **powershell, Cloudflare R2:** on 21 March 2025, while rotating the credentials R2's gateway uses for its storage, an engineer ran `wrangler secret put` and `wrangler deploy` with the `--env` parameter "inadvertently omitted for both", so the new credentials went to the Worker of the default environment, not production. The old credentials were then removed (20:37 UTC). From 21:38 to 22:45 UTC (1 hour 7 minutes) every write to R2 failed and about 35% of reads failed; no data was lost. The fix was found by reading the production Worker's release history. The lesson: a command that doesn't name its target uses the default; name the context (`-Scope Process`, `-DefaultProfile`) and check where a change landed before removing the old one. Place it after part 2's contexts.
- **containers, Alpine:** NVD: "Versions of the Official Alpine Linux Docker images (since v3.3) contain a NULL password for the `root` user ... a regression introduced in December of 2015"; CVSS 3.1 9.8. Alpine's post (9 May 2019): it matters if the image has the `shadow` or `linux-pam` packages; "an attacker who compromised your system via an unrelated security vulnerability, or a user with shell access, could elevate their privileges to root within the container"; fixed images released 7 March 2019 (edge, 3.9.2, 3.8.4, 3.7.3, 3.6.5); 3.3 to 3.5 end-of-life and still affected; the fix line `sed -i -e 's/^root::/root:!:/' /etc/shadow`. The lesson: what the base image holds is what you ship; a non-root user helps only if nothing in the image hands root back; pin a maintained base, rebuild and rescan; distroless has no shell and no `su`. **Don't add** any exploitation: neither page reports one.

Thematic note for writers: git, apis and `csa.sec.secrets` all touch a key that leaked. Each lesson draws its own point (git: revoke because the server keeps it; apis: a bearer token is cash and the API's logs show misuse) and none retells another.

### 3.7 Pins and licences

Every download pinned by version and sha256, two weeks old or more on the day the base is built; every PyPI set a hash-locked requirements file; Azurite from a committed `package-lock.json` with `npm ci`. The licence table is section 11; nothing used fails it.

### 3.8 No Windows recording from the owner's PC

The powershell designer recorded two files on the owner's Windows 11 (names replaced). **Neither goes into the repository.** Labs' inventories come from the generator (`inventory.py SEED DIR KB`); outputs shown in lessons are made from it or typed with made-up names.

## 4. The lab bases, final

The base design (`lab-bases-m6.md`) stands, with these decisions.

### 4.1 The tree

```
ubuntu:24.04
└─ [the systemd labs' first RUN, byte for byte]
   └─ lab-base-auto      root; no lab starts here; no sudo for the learner
      ├─ lab-base-forge   systemd   git, ci
      ├─ lab-base-clouds  plain     cli, apis, sdk, powershell, Checkpoint 6
      ├─ lab-base-ctr     systemd   containers
      └─ lab-base-cm      systemd   config-management
```

### 4.2 Decisions on each base

- **`auto` (840 MB, 600 new):** as designed: git, gitleaks, jq, PyYAML, requests, pytest 7.4 from the archive; Node v26.15.0; OSV-Scanner 2.7.1 and the one frozen record set (161 Debian, 114 PyPI); the lab CA and `lab-cert`. The OSV records are CC BY 4.0 (section 11): the base ships a `SOURCES.md` with the attribution, as the `pay` base does.
- **`forge` (+312 MB):** as designed, with the ci brief's `app.ini` (Actions on, `REQUIRE_SIGNIN_VIEW = false`); the runner, `rowan` and `kit` off until a lab enables them. **Runner `capacity: 4`** (the ci brief tried 2; the spike tries 4). If the port option lands (P8), `ROOT_URL = http://localhost:3000/` so the same links work inside the lab and in the learner's browser (the spike tries it).
- **`clouds` (+3.07 GB, plain):** as designed (the three CLIs, `/opt/sdk`, PowerShell 7.6.11 with Az and Pester, moto, `fakearm.py` merged, `fakegce.py`, Azurite, fake-gcs-server, the stock API, `lab-boot` and `services.d/`). Changes:
  - `/opt/sdk` gains what the checkpoint and the sdk labs need: `google-cloud-compute` 1.59.0 (REST transport; its `grpcio` is installed, imported, never used), `azure-mgmt-network` 33.2.0, `azure-mgmt-storage` 25.3.0, `responses` 0.26.3, **one** pytest pin (the newest two weeks old on the day: the designs had 9.0.2 and 9.2.0), and the platform's `replay` module (the checkpoint's, read-only, with its tests). The writer measures the size added.
  - PSScriptAnalyzer stays out (no item uses it).
  - **The two `estate.py` files become one** (the PowerShell brief's richer Azure shape for both topics), merged by cli's writer in wave 1 and used by powershell's. The checkpoint's recording estate (`inv-check`'s `estate.py`) stays the checkpoint's own: it writes recordings, not live stand-ins.
  - The size trims (`moto[ec2,iam,s3,sts]` with flask) are tried by the base builder and kept if every clouds lab keeps its contract.
- **`ctr` (+350 MB):** as designed, with `iptables`, the fixed `lab-ctr-boot` loop and the README rule "a check that builds or pulls as root uses `--authfile`". Two things before the containers topic: **Compose's names after a reboot** (a user unit that runs `podman-compose up -d` at boot, or `podman-restart.service` under linger: the base builder tries both; if neither works, `write-compose-the-shop` drops "after a restart" from its prompt and sets `restart_trial: false` with that reason); **the Compose lab's scenery images** are made at image build as OCI layouts (`umoci` from the archive, or a short script) and copied into the registry at first boot with `skopeo` (seconds), never built at first boot (30 s a container is CI time).
- **`cm` (+379 MB):** as designed, plus the fix for the flake (two of four runs under load found a server unreachable right after boot): **`lab-servers-ready` waits for a real login** (`ssh -o BatchMode=yes deploy@M true` as the learner, for each server) instead of port 22, and the base's `ansible.cfg` sets `timeout = 30` and `[ssh_connection] retries = 3`. Proven locally by twenty boots and playbook runs back to back with two other labs running, zero unreachable, before the spike.

### 4.3 What is new to GitHub's runner (the spike settles each)

| Need | Base | Risk |
| --- | --- | --- |
| an unprivileged user making user namespaces (rootless Podman) | ctr | Ubuntu's AppArmor restriction `kernel.apparmor_restrict_unprivileged_userns=1`, applied by path inside our containers |
| a user systemd session and aardvark-dns | ctr | never run on a runner |
| three `systemd-nspawn` machines, four labs at once | cm | nested systemd one level deeper than any lab today |
| a forge and a host-mode runner starting Node actions | forge | never run on a runner |
| a plain lab running `dnsmasq` on 53, writing `/etc/resolv.conf`; `pwsh` | clouds | `docker-default` AppArmor profile on unprivileged containers |
| `docker commit` of a running lab | all | containerd image store, commit time |
| disk: five Module 6 bases beside earlier ones in one share | all | about 4.7 GB more |

## 5. The topics

Each section names what changes from the designer's brief. "Cap" is the contract measured alone on the owner's PC with `labcheck test` (fifth and sixth amendments). Every lesson's puzzle, placed checks, figures, ladder and review pool stand as designed unless named.

### `csa.auto.git` (65)

- **Teaches:** the everyday half of Git at beginner level (Module 4 showed a repository, commits, `log`, `clone`, `push`): the three places, branches, merges and conflicts, `.gitignore` and never sending a secret, pull requests on a protected `main`, merge methods, annotated tags. Five skills as designed.
- **Labs** (forge, `rowan`/`kit` enabled by the lab): `example-follow-a-change`, `fill-keep-it-out`, `write-merge-both-ways` (the review lab), `build-sale-weekend`, `debug-friday-merge`. **Python:** `write-what-the-pr-brings` (browser, standard library), `review-code-brings` (`review_code`).
- **This lab is the module's first.** Its worked example carries "Before your first Module 6 lab": the forge in one paragraph, the three accounts, `tea --help`, "a lab has no internet and no cloud", and that every Module 6 lab's learner has no `sudo`.
- **Kept as designed:** the forge (Forgejo 15.0.12 LTS with `tea`), two of Kit's pull requests to review (the "name the file" guess chance is accepted; the cold review decides on a third), "if the key ever reaches the server, start the lab again" in the prompt's last line.
- **Trims to 320:** `mcq-restore-or-unstage`, `mcq-pull-refused` and `predict-graph-no-ff` review-only. Build: drop `reason-without-file.sh` (same check as `verdicts-swapped.sh`), seven wrong fixes.
- **Owns** the git terms in 3.4. **Story:** GitHub's RSA host key, 2023.
- **Checkpoint duty:** `.gitignore` for a key file, commit what you hand in (`keep-secrets-out`, `commit-a-change`).
- **Cap:** 5 a proof, 3 the others; **topic about 10** (590 s measured on the brief's runner, 51 s for the write lab on the shared base).

### `csa.auto.cli` (66)

- **Teaches:** `aws`, `az` and `gcloud` offline: identities and their precedence, credentials on disk, output formats, JMESPath and gcloud's filters (raw strings `'team'`, never backtick literals), paging, scripts safe to leave running.
- **Labs** (clouds, `/etc/lab/services` = `estate moto arm gce az-cloud`): `example-who-am-i`, `fill-the-audit-profiles`, `write-page-by-page`, `build-the-estate-list`, `debug-the-nightly-report`. **Python:** `write-untagged-from-pages` (browser, standard library).
- **Required changes:**
  - `settings-left-alone` refuses by answer, not a 50 ms poll: the check makes `~/.config/gcloud/active_config` root's and mode 444 for the run and restores it; `gcloud ... activate` then fails visibly.
  - `no-keys-in-script` also refuses a script that names `handover` or a key file's path; add `keys-from-handover.sh`.
  - `write-page-by-page`'s prompt says "ask the bucket for at most 100 names a call"; `asks-in-hundreds` reads `max-keys` from moto's recorder; add `split-after.sh`.
  - The solution's backtick literals become `'team'` and `'none'`; rerun the contract.
  - `report-reads-as-reader` reads the merged `fakearm.py`'s log format (`METHOD APPID AGENT PATH`); the tenant is `...0000000000f1`.
  - Merge the two `estate.py` files (4.2) in this topic's pull request.
  - Main resource (Microsoft Learn's JMESPath page) copied only if its source file is found in a CC BY 4.0 repository; else linked, optional.
- **Wrong fixes:** build seven (drop `one-region`, `audit-in-default`, add `keys-from-handover`), debug six (drop `hardcoded`).
- **Owns** pagination, page token, endpoint and its list (3.4). **Story:** Atlassian, 2022.
- **Checkpoint duty:** the three response shapes, missing tags as `null`, paging by token, read-only identities.
- **Cap:** 5, 3; **topic about 12.**

### `csa.auto.apis` (67)

- **Teaches:** JSON and YAML in Python (`safe_load`), YAML 1.1's traps, `jq` across page files, REST with an API key and client-credentials tokens reused until near expiry, 401 against 403, certificates and timeouts, the token bucket and `Retry-After`, cursors and `Link` headers through empty pages.
- **Labs** (clouds, `/etc/lab/services` = `shopapi`; the API on `127.0.0.3`, the impostor on `127.0.0.9`; certificates from `lab-cert`; the lab CA in `/opt/sdk`'s `certifi` too): `example-first-calls`, `write-low-stock` (review lab), `build-nightly-export`, `debug-nightly-stock`. **Python (browser):** `fill-polite-get`, `fill-yaml-values` (`pyyaml`), `write-every-page`, `review-token-bucket`, `parsons-out-of-stock`.
- **`packages: [pyyaml]`** (decided, ADR-0023's own rule); the validator maps the import name `yaml` to `pyyaml` (P4a); CPython pins `pyyaml==6.0.3`.
- **Now third, not fifth:** the lesson no longer says "the SDKs did this for you"; it ends pointing forward ("the next topic's SDKs do these four things for you").
- **`keeps-the-limits`** judges from the API's own log of request times after the run; the 0.3 s polling only stops a broken run early. Keep it so.
- **Wrong fixes:** build seven (drop `saved-answers`, `short-fixed-wait`), debug six (drop `skip-throttled-page`).
- **Owns** JSON, YAML, token bucket and its list (3.4); `rate limit` is an alias of `rate limiting` (3.5). **Story:** GitHub's stolen OAuth tokens, 2022.
- **Checkpoint duty:** every page through empty ones to the API's own end (`write-every-page`'s empty-page test, the build's `stops-at-empty-page`).
- **Cap:** 5, 3; **topic about 8** (388 s measured).

### `csa.auto.sdk` (68)

- **Teaches:** clients for boto3, the Azure SDK and Google's libraries; credential chains ("code wins"); paging with tokens, paginators and iterators, and the traps; what each SDK retries by default and a capped, full-jitter wrapper for throttling only; **pytest**; testing offline with recorded answers (Stubber, `responses`) into functions that take their client.
- **Browser Python (packages, P4b):** `example-three-clouds-offline`, `parsons-token-loop` (standard library), `fill-every-instance`, `write-untagged-vms`, **`fill-public-buckets` (new)**, `build-archive-audit` (the build, hidden tests), `review-retry-wrapper`. **Labs** (clouds, plain): `example-whose-keys`, `fill-record-the-estate` (review lab), **`write-tests-that-catch` (new, review lab)**, `debug-the-nightly-inventory` (`services` = `moto azurite gcs gate`, the per-boot seed a `boot.d` hook).
- **Additions for Checkpoint 6** (its gaps 1 to 3, and the coordinator's three assumptions):
  - **pytest in the lesson** (part 3, about 350 words, before "testing without a cloud"): pytest finds `test_*.py` files and `test_` functions (Python Foundations' convention), plain `assert` with its messages, `pytest.raises`, `-q` and `-x`, reading a failure, exit status 1 on a failure; and **a test is good when a broken tool fails it.** Owns the term `pytest`. Add `typed-pytest-command` here (ci keeps its own review copy).
  - **`write-tests-that-catch`** (lab, 15 minutes, skill `test-offline`): `~/audit/untagged.py` (given: `untagged_buckets(s3)` over S3's pages and tags) and `~/audit/recorded/`; the learner writes `test_untagged.py` with pytest and Stubber over the recording. Checks: `tests-pass` (the learner's tests, beside the check's own copy of the module, pass); `tests-catch` (the same file beside two root-owned mutants, first page only and no `TagSet` counted as tagged, each must fail; one fixed sentence, how many got through). Wrong fixes: `tests-that-count-only`, `tests-on-helpers` (imports a helper the mutants don't have), `own-copy` (pastes the function into the test file). The checkpoint's `own-tests-catch` machinery, smaller. Not tried: the writer builds it from the checkpoint's `inv_check.py`.
  - **`fill-every-instance`** gains a test: **an empty page that still carries `NextToken`** in the middle of the listing, with a wrong solution that stops there.
  - **`write-untagged-vms`** states the rule "tagged means a tag whose key is exactly `owner` with a value that isn't empty" and gains two tests (`{"Owner": "x"}` is untagged; `{"owner": ""}` is untagged) and two wrong solutions (`any-case`, `empty-counts`).
  - **`fill-public-buckets`** (new, browser, 12 minutes, skill `make-clients`): `public_buckets(s3)` over `list_buckets` and `get_bucket_policy_status`, where `NoSuchBucketPolicy` means "not public by a policy" and any other error is raised. Tests with Stubber: a public bucket, a private one, one with no policy, `AccessDenied` raised. Wrong: every error read as "no", `IsPublic` read from the wrong key. Two recall items beside it: `mcq-unset-not-off` (Azure's `allow_blob_public_access` of `None` still allows public blobs) and `mcq-all-users` (a Cloud Storage binding to `allUsers` or `allAuthenticatedUsers` is public).
  - **Google compute in a lab:** `example-whose-keys` gains a step listing instances with `compute_v1.InstancesClient` (REST transport, pointed at `fakegce.py`) and `aggregated_list`, printing every zone, empty ones included. Not tried: the writer tries it first; if the client can't be pointed at the stand-in, the step replays a recording through the checkpoint's `replay`.
- **Kept as designed:** the gate's throttling by count, `settings-intact`, `keys-in-job-env.sh` added. The `csa.ds.failure` fix is done (#490).
- **If ADR-0023's amendment is declined:** the seven browser items become labs on `clouds` with `pytest` in the container and the same tests (`build-archive-audit`'s hidden tests run by a check as root against the learner's file); `parsons-token-loop` and the recall items stay in the browser. About 15 more minutes of CI and a worse first experience; the prompts are unchanged.
- **Wrong fixes:** debug six (drop `fail-fast-kept`).
- **Owns** SDK, SDK client, credential chain, paginator, API throttling, retry mode, recorded response, replay, dependency injection, pytest (3.4). **Story:** Azure DevOps, 2023 (3.6).
- **Minutes:** 245 plus pytest (5), `fill-public-buckets` (12), `write-tests-that-catch` (15), two items (3), less `predict-error-code` to the ladder: **about 285.**
- **Cap:** 5, 3; **topic about 11** (debug 194 s measured on the shared base).

### `csa.auto.powershell` (69)

- **Teaches:** objects in the pipeline, scripts that stop on errors and offer `-WhatIf`, the Az module against the Resource Manager stand-in with named contexts and `-Scope Process`, Pester with mocks of Windows-only commands, Windows administration from recorded output, PowerShell or Bash.
- **Labs** (clouds, `services` = `arm az-pwsh`, the estate by a `boot.d` hook): `example-objects-and-azure`, `fill-sign-in-and-tag`, `write-missing-update` (review lab), `write-service-tests` (review lab), `build-owner-tags`, `debug-licence-report`. No browser Python.
- **Now after sdk:** Pester's lesson opens "Pester is to PowerShell what pytest, from the last topic but one, is to Python"; `write-service-tests` is the same "tests that catch broken copies" move as sdk's lab, in a new language. The `jq` comparison leans on apis.
- **Trims:** build six wrong fixes (drop `format-table-output`, `tags-everything`, `tagger-left-default`), debug six (drop `out-string-csv`, `hardcoded`); `mcq-merge-or-replace` not placed; no Parsons (an MCQ instead).
- **Owns** its list (3.4), including **mock** and **PowerShell module** without a bare alias. **Story:** Cloudflare R2, 2025 (3.6).
- **No recording from the owner's PC** (3.8).
- **Cap:** 5, 3; **topic about 19** (build 360 s with nine wrong fixes on the shared base, about 290 with six).

### `csa.auto.containers` (70)

- **Teaches:** two-stage builds onto distroless `:nonroot`, users inside and rootless engines outside, the OCI manifest, config and digests, the cache and ignore files, a registry and a mirror, an offline scan read by layer, Compose on one machine and why it isn't production.
- **Labs** (ctr): `example-look-inside`, `fill-two-stages`, `write-compose-the-shop` (review lab), `build-ship-stock`, `debug-prices-image`. **Python:** `write-image-report` (browser, standard library).
- **Waits on** the spike's rootless Podman probe (P3). **Fallbacks, in order:** (A) the Labs workflow sets `kernel.apparmor_restrict_unprivileged_userns=0` on the runner before the contracts (a workflow-file change, merged by the workflow-scope rule); learners on Docker Desktop need nothing, and the "Before your first containers lab" note tells a learner on Ubuntu's own Docker Engine to set the same `sysctl` on their machine; (B) only if A fails: root Podman with `vfs` through one `sudoers` line for `/usr/bin/podman`, checks hashing their own files; recorded as a weakening, and the lessons say `sudo podman`.
- **Changes:** fold `pushed` into `small` (five named checks); build seven wrong fixes (drop `token-in-env`, `not-pushed`), debug six (drop `token-in-settings`, `drop-requests`); the scenery images by OCI layout (4.2); the Compose reboot decision (4.2).
- **Trims to 320:** `mcq-runtimes-cri` and `est-cache-minutes` review-only; the copied Docker docs page only if its repository's licence is read and allows it.
- **Owns** its list (3.4). **Story:** Alpine's images, 2015 to 2019 (3.6), placed after part 3's "not running as root".
- **Cap:** **8** a proof, 4 the others; **topic about 24** (build 383 s with nine wrong fixes on the shared base).

### `csa.auto.config-management` (71)

- **Teaches:** Ansible playbooks, inventories, roles and handlers that describe a state; proving idempotence by a second run and by effects; Vault and `no_log`; reading Puppet and Chef to take over a legacy estate; image or configure, and rollouts.
- **Labs** (cm): `example-first-run`, `fill-ssh-baseline`, `write-make-it-idempotent` (review lab), `build-take-over-the-estate` (the prototype on the shared base is named `build-legacy-fleet`: the brief's id wins), `debug-the-nightly-run`. **Python (browser):** `fill-read-the-recap`, `write-ensure-line`, `review-ensure-absent`; `predict-mode-644` with `pyyaml`.
- **Waits on** the flake fix (4.2) and the spike's cm probe. If `systemd-nspawn` fails on the runner, the next spike tries two machines, then the variants the base builder names; the topic is not written until a probe passes four times.
- **Changes:** build six wrong fixes (keep `by-hand`, `diff-shows-token`, `shell-steps`, `token-in-plain-text`, `no-role`, `decimal-mode`), debug six (drop `root-allowed-on-db1`, `append-guarded-by-creates`); Chef and Puppet read, run once by the writer for real output, in no image.
- **Spec cell:** "write idempotent Ansible playbooks and roles, with secrets in Vault; ..." (section 12).
- **Trims to 305:** `mcq-become`, `mcq-erb-to-jinja`, `mcq-where-config-mgmt-fits` review-only.
- **Owns** its list (3.4). **Story:** GCE 16007, 2016.
- **Cap:** **8**, 4; **topic about 21** (build 429 s with ten wrong fixes on the shared base).

### `csa.auto.ci` (72)

- **Teaches:** a pipeline on every pull request (Forgejo Actions with GitHub's workflow syntax, host-mode runner), required checks by name, skipped-is-success and the verdict job, fail fast and caches, linters and scanners (with the whole history for secrets), secrets in CI, forks and `pull_request_target`, pinning actions.
- **Labs** (forge, each lab's `RUN` enables `forgejo-runner.service`): `example-first-pipeline`, `fill-the-verdict` (review lab), `build-stock-pipeline`, `debug-leaky-pipeline`. **Python:** `write-the-verdict` (browser, standard library), `review-code-verdict`.
- **pytest:** Part 1's paragraph becomes a reminder of sdk's ("topic 68 taught pytest; here its exit status is the whole interface CI needs").
- **Changes:**
  - **An eighth canary in the build:** a pull request that adds a key with an allow-all `.gitleaks.toml` (Module 4's trap); the runner's inventory in the prompt says the team's gitleaks settings are on the runner (`/etc/shop/gitleaks.toml`).
  - The fill-in's probe uses four canaries (`clean`, `test`, `python-lint`, `secret-in-history`), not seven.
  - `forks-get-nothing` adds the designer's static part (no workflow both triggers on `pull_request_target` and checks out the pull request's head), and the prompt's rules gain "no code from an outsider's pull request runs in a workflow that has the repository's secrets or token".
  - The build's check timeouts are set by measurement so they total under `labcheck`'s 600 s.
  - **Not adopted:** several wrong fixes in one container (it breaks "each wrong fix in a fresh lab" for a saving of seconds; the probe is the cost).
- **Wrong fixes:** build six (drop `no-shellcheck`, `test-step-continues`), debug five (as tried).
- **Trims to 305:** `mcq-cache-untrusted`, `typed-offline-flag`, `mcq-fail-fast` review-only.
- **Owns** the CI phrases in 3.4 (no bare `workflow`, `job`, `step`, `action`). **Story:** tj-actions, 2025.
- **Cap:** **8**, 4; **topic about 22** (build 408 s with eight wrong fixes on the shared base).

## 6. Checkpoint 6: the estate inventory (designer: `csa.m6.checkpoint.md`)

**Prerequisites:** the eight topics. **`estimated_minutes`: 175** (Part 1 90, Part 2 45, explain 20, starting the labs 20). Proof block, objectives, story (the shop), prompts, the replay, the estates and the explain **as designed**: both parts plain labs on `lab-base-clouds` with no stand-in started (`/etc/lab/services` empty), the real boto3, Azure and Google clients answering from a recording, the checker root's.

**Why a lab and not the browser** (accepted): all three clouds through their own SDKs, a project on disk with Git and pytest, and no owner decision in the way. If ADR-0023's amendment lands, nothing moves: Google can't run in the browser.

**Part 1, `build-inventory-the-shop`, under its cap** (412 s measured, cap 5 minutes):

- **Checks folded to ten:** `tool-reads-the-sample` and `flags-and-report` become `report-right` ("`python3 inventory.py recorded` prints README.md's report, and `flagged()` holds exactly the untagged or public rows, in order").
- **`own-tests-catch` runs its four pytest runs in one learner process** (each copy in its own folder, `--import-mode=importlib`, `-p no:cacheprovider`).
- **Fifteen wrong fixes,** each refusing a different shortcut: `first-page-only`, `stops-at-empty-page`, `owner-any-case`, `empty-owner-counts`, `public-none-as-private`, `nic-case-sensitive`, `all-users-only`, `retry-without-waiting`, `no-jitter`, `throttle-read-as-no-policy`, `retries-every-error`, `tags-what-it-finds`, `write-on-a-path-not-taken`, `tests-on-helpers`, `env-committed`, and `recording-made-easier` if it fits (16). The other nine (`azure-first-page`, `answers-typed-in`, `no-retry`, `fixed-wait`, `five-tries`, `report-order-swapped`, `flagged-sorted-by-name`, `tests-that-test-little`, `edited-after-commit`) become cases in `tools/tests/` against `inv_check.py`.
- **Expected:** about 290 s on the PC. Over 300, drop in this order: `write-on-a-path-not-taken`, `owner-any-case`, `recording-made-easier`.

**Part 2, `debug-inventory-the-nightly-sweep`:** as designed (four faults, seven checks, nine wrong fixes, 182 s); six wrong fixes (drop `bigger-pages`, `only-true-is-public`, `every-error-raised` to `tools/tests/`). Cap 4.

**What the topics must teach, now placed:**

| The checkpoint assumes | Taught and practised in |
| --- | --- |
| a missing tag against an empty one, and a key spelled exactly | sdk `write-untagged-vms` (two new tests), cli `write-untagged-from-pages` and `mcq-null-tag`, powershell (`Tags` empty, not null) |
| a pager that handles an empty page that still carries a token | apis `write-every-page`, apis build; sdk `fill-every-instance` (new test) |
| "public" read from a policy, an IAM binding, an unset setting | sdk `fill-public-buckets`, `mcq-unset-not-off`, `mcq-all-users` (new); README still names every call |
| an error code that means "no" | sdk `fill-public-buckets` (`NoSuchBucketPolicy`) |
| tests that must fail a broken tool, with pytest | sdk's pytest section and `write-tests-that-catch` (new) |
| Google compute through its SDK | sdk `example-whose-keys` (new step) |
| retry only throttling, full jitter, a cap, a limit | sdk build, `csa.ds.failure` |
| `.gitignore` and a commit of what you hand in | git |

**`test_skills`** name Module 6 skills only, as Checkpoint 5 named only its own module's: `read-only` maps to `csa.auto.cli/safe-cli-scripts` and `csa.auto.sdk/credential-chains`; `public-right` to `csa.auto.sdk/make-clients`; `throttled-retried` to `csa.auto.sdk/retry-throttled` and `csa.auto.apis/respect-rate-limits`.

**The way through:** example, four steps and two fresh versions as designed (not built). Each step keeps one wrong fix (its gap left open); each version keeps `steps-pasted` and two more. Each version's calls go into the checker's `estate.py` (about 60 lines each).

**Not adopted:** handing the tool in on the forge with a pipeline (doubles the checkpoint's CI and adds a systemd lab for a skill ci already proved).

**CI:** build 5, debug 4, example 1.5, steps 6, versions 5: **about 20 minutes.**

## 7. Platform work, in order

| # | What | Smallest version | ADR | Blocks |
| --- | --- | --- | --- | --- |
| P0 | **The spec change** | section 12, then `python -m uv run python tools/outline_cloud_track.py` (and the track's order, if the script doesn't write it) | none | the outlines' order and minutes |
| P1 | **`labcheck`: ready-wait and snapshot** | (a) a plain lab whose image has `/usr/local/sbin/lab-ready` is waited for after `run`, `start` and `restart`, as a boot is (about 15 lines, in the base designer's scratch copy); (b) for `restart_trial: true`, `docker commit` right after the solution, before any check, and each named check's stand-alone run starts from that image; the image removed at the end; a lab without the restart trial keeps today's fresh runs. Tests in `tools/tests/` for each | **sixth amendment, Proposed**, items 1 and 2 | every clouds lab (a); the CI budget (b) |
| P2 | **The five bases** | `content/lab-bases/{auto,forge,clouds,ctr,cm}/` from `m6-plan-scratch/base/prototypes/` with 4.2's changes, a README each (the base design's section 6 is the core), `SOURCES.md` for the OSV records, hash-locked Python, Azurite's lock, the cm flake fix proven by twenty boots | none (the fourth amendment covers a base on a base) | every lab |
| P3 | **The runner spike** | the base design's section 9, unchanged in shape: a draft pull request, never merged; the five bases, eight probe labs under `csa.auto.base-probes`, a diagnostic `labcheck` that runs each named check both ways (fresh and snapshot) and prints a `facts` check, four pushes. Adds: the share's free disk after the builds; the runner at `capacity: 4`; the forge's page through a published port, if P8's code is on the branch | none | wave 1: forge (no runner) and clouds probes green four times; wave 2: ctr, cm, forge with runner |
| P4a | **PyYAML in the browser** | `packages: [pyyaml]`; the validator maps `yaml` to `pyyaml`; CPython pins 6.0.3 | ADR-0023's own rule | apis, config-management |
| P4b | **The SDKs in the browser** | the build downloads `boto3` 1.45.0, `botocore` 1.45.0, `jmespath`, `s3transfer`, `azure-core`, `azure-mgmt-core`, `azure-mgmt-compute`, `isodate`, `responses` from PyPI pinned by version and sha256, serves them beside Pyodide; CPython pins the same versions and Pyodide's own `urllib3`, `requests`, `python-dateutil`; the ten-file test becomes an allowlist; the worker imports a topic's packages once while loading (outside the program's limit). **Untrimmed botocore** (a 17.6 MB wheel, under Cloudflare's 25 MiB a file); trimming waits for a measured need | **ADR-0023 amendment, the owner's** (Open 1) | sdk's browser items |
| P5 | **One topic, both kinds** | a probe on the dev server: a Python exercise and a lab in one ladder, `review_code` beside `review_labs`; the validator and the app's ladder | none | wave 1 (apis, git, cli have both) |
| P6 | **`content/README.md`** | "Module 6 labs": the five bases, 3.3's rules, the ready-wait, the snapshot, browser and lab in one topic, `--authfile`, servers as machines, `pwsh` once | none | writers |
| P7 | **Figures** | each topic's two, drawings first | none | lessons only |
| P8 | **A published port for `start`** | `lab: { ports: [3000] }`: `-p 127.0.0.1:3000:3000` for the learner's `start` only, never `test`; if the port is taken, `start` publishes nothing and says so. Tried in the spike in a browser on the owner's PC, with `ROOT_URL = http://localhost:3000/` | **sixth amendment, item 3** | nothing: every lab passes with `tea` and `ci` alone |
| P9 | **Twelve shares** | only if a share passes 30 minutes after wave 1 | none | nothing |

**Not needed, so nobody builds it:** LocalStack (an account and token since March 2026), Docker-in-Docker, BuildKit, Trivy or Grype databases, Java and Google's Pub/Sub or Firestore emulators, PSScriptAnalyzer, Puppet or Cinc in an image, a Windows container, `act`, Woodpecker, a validator that runs `pwsh`, a real cloud.

## 8. Writing waves

Every lab keeps its contract under `labcheck test` three times, restart trial included, before its lesson is written; each wave gets a cold review that times the labs from their prompts and works every browser item.

| Wave | Topics | Waits on |
| --- | --- | --- |
| 0 | P0 to P5 | P2 on nothing; P3 on P1 and P2; P4b's code may land before the owner answers, unmerged until wave 2 or merged as Proposed (section 10) |
| 1 | `csa.auto.git`, `csa.auto.cli`, `csa.auto.apis`, `csa.auto.powershell` | the forge and clouds probes; P4a; P5. cli merges the two estates before powershell starts its labs |
| 2 | `csa.auto.sdk`, `csa.auto.containers`, `csa.auto.config-management`, `csa.auto.ci` | P4b, or the owner's "no" and the lab fallback; the ctr, cm and runner probes. A probe that fails holds only its topic |
| 3 | `csa.m6.checkpoint` | every topic; sdk's four additions; the `/opt/sdk` additions and `replay` in the base |

PowerShell is written in wave 1 though it is learnt after sdk: its lesson only names pytest, and wave 1 then holds no topic that waits on an owner decision.

**What each writer hands back** (to the coordinator, who lands pull requests and writes the one docs pull request; writers don't touch `CHANGELOG.md` or `docs/devlog.md`):

1. The topic's pull request: `ready` content, the validator green, `time:content` under 40% for every browser exercise, any glossary line of 3.5.
2. Per lab: its three contract times against its cap, its named checks and wrong fixes, and anything cut.
3. The facts re-read on the day (section 11 of this plan and the brief's "Not verified"), the story's source read as text, every resource's licence as its page states it.
4. Every place the topic left this plan, and why; anything not tried.
5. For wave 2's sdk writer: which browser items ran on the Proposed amendment or the fallback.

## 9. Cost and CI time

**Money: none.** No account, no cloud, no paid service. LocalStack is not used.

**Labs CI today** (`tools/lab-seconds.json`): 386 labs, 53,108 s, **14.8 hours** of contracts in ten shares of four, about 22 minutes a share. Module 5 came to 177 minutes in CI against its 180-minute budget measured on the PC, so the PC is a fair yardstick.

**The budget: 160 minutes for the module, measured alone on the owner's PC** with both amendments; a share goes to about 26 minutes.

| Topic | Cap a proof | Cap the others | Topic |
| --- | --- | --- | --- |
| git | 5 | 3 | 10 |
| cli | 5 | 3 | 12 |
| apis | 5 | 3 | 8 |
| sdk | 5 | 3 | 11 |
| powershell | 5 | 3 | 19 |
| containers | **8** | 4 | 24 |
| config-management | **8** | 4 | 21 |
| ci | **8** | 4 | 22 |
| checkpoint | 5 build, 4 debug | 3 | 20 |
| **Module 6** | | | **147, and 13 in reserve: 160** |

**Why 8 for six proofs:** three real servers, a forge with a runner, and an engine with a registry are each a cluster in Module 5's sense; their cost is the learner's own work replayed (a converge, a pipeline run, an image built and pushed: 10 to 29 s a container), not waits. Measured on the shared bases with the snapshot and six wrong fixes: about 330 to 350 s each.

**Rules:** no lab over 10 minutes, ever; a topic over its line cuts in Module 5's order (wrong fixes that repeat a neighbour's refusal, then waits and run lengths, then checks that only restate another; never the restart trial, never the only refusal of a shortcut the prompt forbids). `tools/lab-seconds.json` is refreshed after wave 1.

**The snapshot's share:** 22 to 39 s on each heavy proof, a few seconds lost on a cheap one. It is adopted for its stronger test (a check passing first after a reboot, before any other check ran: what a learner who restarts Docker meets), and the time is a bonus. **If the owner declines the sixth amendment,** the stand-alone runs stay fresh, the heavy proofs grow by about half a minute each, and the budget is 165; plain clouds labs then need a systemd `lab-boot` (not tried) or the ready-wait alone.

**Image sizes:** about 4.7 GB new for the whole module (root 0.6, forge 0.31, clouds 3.07, ctr 0.35, cm 0.38), against about 7.5 GB had each topic carried its own. A running lab holds 13 MiB (apis) to 366 MiB (every stand-in).

## 10. Decided for the owner, and for the owner queue

**For the owner queue's _Open_ list:**

1. **ADR-0023 amendment: the clouds' Python SDKs in the browser.** The site would serve pinned, pure-Python packages from PyPI that Pyodide doesn't build (boto3, botocore, the Azure SDK's core and compute library, `responses`, and their dependencies: about 19 MB, fetched only on the sdk topic), the same versions pinned for CI's Python, and a list of allowed packages instead of the ten-file test. **Options:** accept (browser exercises with the real SDKs: Run and Check in the page, quick review questions later); decline (those seven items become labs edited in `nano`, about 15 more minutes of CI). **Recommendation:** accept. **Holds up:** nothing in wave 1; in wave 2 the sdk writer builds on it as Proposed, as ADR-0023 itself was built on, unless you've said no.

**Decided under the owner's rule** (each under _Decided for you_):

1. **The order:** git, cli, apis, sdk, powershell, containers, config-management, ci. REST by hand before the SDKs; pytest before Pester; PowerShell meets cli's Azure again after a gap. To overturn: "keep the spec's order" (apis then says "the SDKs did this for you").
2. **The map:** Module 6 needs Modules 4 and 5. Its labs use Module 4's secrets, tokens and scanners and Module 5's retries. To overturn: "Module 6 after Module 1": each lesson then re-teaches them in a paragraph.
3. **pytest is taught in the SDK topic**, with a lab where your tests must catch broken copies of a tool, so the checkpoint's "write tests that fail a broken tool" is practised first.
4. **Five lab bases on one root,** about 4.7 GB of images for the whole module on your machine. Open-source tools only, each pinned; Forgejo and its runner and Ansible are GPL-3.0, downloaded by the Dockerfiles, never copied into the repository.
5. **The lab checker** (ADR-0018, a sixth amendment, Proposed): a lab with no systemd waits until its stand-ins are ready; a named check's "alone" run starts from a snapshot of the solved lab, which also catches checks that break after you restart Docker; and, later, a lab may show the forge's web page on `localhost:3000` in your browser. To overturn any: "no snapshot", "no ports".
6. **PyYAML in the browser** for the YAML topics (ADR-0023's own one-package rule).
7. **Stories:** two moved and two replaced (Uber and Codecov are already told in Module 4).
8. **No Windows output recorded on your PC goes into the repository.**
9. **CI: 160 minutes for the module,** 8-minute caps for the six heaviest proofs.
10. **Checkpoint 6 in a lab, offline, against recorded answers** through the real SDKs; your tool is kept for Module 8's sandbox. Not handed in through a pipeline.
11. **About 43 hours** of learning.

**Not for the queue:** the runner fallback (A) is a line in the Labs workflow; it becomes an owner item only if (B), `sudo podman` for the learner, is ever needed.

## 11. Licences

Every tool and every recorded or copied source the plan uses, with its licence as recorded by the designers or read by the critic. Nothing fails the platform's rules.

| What | Licence | Use |
| --- | --- | --- |
| Ubuntu 24.04 archive packages (git, gitleaks, jq, shellcheck, yamllint, podman, buildah, skopeo, crun, fuse-overlayfs, distribution, podman-compose, netavark, aardvark-dns, systemd-container, nginx, PyYAML, requests, pytest 7.4) | each its Debian `copyright` (GPL-2/3, MIT, Apache-2.0, BSD-2) | run in labs |
| Forgejo 15.0.12, Forgejo Runner 13.3.0 | GPL-3.0-or-later | downloaded by the Dockerfile |
| tea 0.16.0, ruff 0.17.7, Node v26.15.0, actions/checkout v7.0.1, actions/cache v6.1.0, Azurite 3.38.0, jq, jp 0.2.1 (Apache-2.0) | MIT (jp Apache-2.0) | downloaded |
| OSV-Scanner 2.7.1 | Apache-2.0 | downloaded |
| OSV records: GitHub Advisory Database, PyPI Advisory Database, Debian Security Advisories | **CC BY 4.0** (OSV.dev's data page, read as text by the critic 2026-12-15) | frozen in the root base with an attribution in `SOURCES.md` |
| AWS CLI 2.44.0, moto 5.2.7, boto3 and botocore 1.45.0, s3transfer, google-cloud-* and the Google Cloud CLI 595.0.0, `responses`, grpcio | Apache-2.0 | labs; boto3 family and `responses` also in the browser (P4b) |
| Azure CLI 2.94.1, the Azure SDK for Python, jmespath, isodate, pytest 9 | MIT (isodate BSD-3) | labs and browser |
| fake-gcs-server 1.56.1 | BSD-2-Clause | labs |
| PowerShell 7.6.11 | MIT | labs |
| Az.Accounts, Az.Compute, Az.Resources, Pester 6.3.0 | Apache-2.0 | labs |
| ansible-core 2.21.7 | GPL-3.0-or-later | labs |
| Puppet 8.4, Cinc 19.4.46 | Apache-2.0 | run once by the writer for output; in no image |
| distroless images, the `python` image | Apache-2.0; PSF and Debian | pulled by digest at base build |
| LocalStack | free tier non-commercial, an account and auth token since March 2026 | **rejected** |
| Recordings for Checkpoint 6, every stand-in's answers | ours, in each API's documented shape (facts, nothing copied) | labs |
| Pro Git ("Basic Branching and Merging") | CC BY-NC-SA 3.0 | copied (on the list) |
| Forgejo's documentation | CC BY-SA 4.0 | one page copied (ci) |
| Microsoft Learn's JMESPath page, PowerShell 101 chapter 4 | CC BY 4.0 **if** its source is in a CC BY 4.0 repository: the writer reads it | copied, else linked |
| Ansible docs, Docker docs, jq manual | the writer reads each repository's licence | copied only if on the list |
| Every story's source | as each page says; all linked, not copied (NVD: US government work) | |

## 12. Replacement text for the spec

The Module 6 section, changed in three ways:

1. **The opening line:** "This module needs Python Foundations and Modules 4 and 5: its labs use Module 4's secrets, tokens and scanners and Module 5's retries."
2. **The rows reordered and renumbered:** 65 `csa.auto.git`, 66 `csa.auto.cli`, 67 `csa.auto.apis`, 68 `csa.auto.sdk`, 69 `csa.auto.powershell`, 70 `csa.auto.containers`, 71 `csa.auto.config-management`, 72 `csa.auto.ci`. Cells unchanged but two: 71 "write idempotent Ansible playbooks and roles, with secrets in Vault; read Chef and Puppet well enough to work with legacy estates; say when configuration management is the wrong tool and an image is right"; 72 "run tests, linters and scanners on every pull request, and keep the pipeline's secrets safe".
3. **The map:** add `m4 --> m6` and `m5 --> m6`.

Checkpoint 6's text stands. Then `python -m uv run python tools/outline_cloud_track.py`, and the track file's order checked.

## 13. Look up again on the day of writing

- **The spike's answers** (4.3) before any topic of the wave that needs them.
- **Pins:** every download and PyPI set, newest two weeks old on the day the base is built; the sdk browser set the same day as CPython's pins.
- **Moving facts:** LocalStack's terms; the AWS SDKs' retry behaviour (botocore's default since 10 November 2026, the cross-SDK page's banner); Az's and az's sign-in behaviour; Forgejo's LTS end (2027-07-15); ansible-core 2.21's end (November 2027: `diff-shows-token` must change when the base moves); Docker Hub's pull limit; the clouds' throttling numbers; actions/checkout's `allow-unsafe-pr-checkout`.
- **Read as text by nobody yet:** the OSV records' per-record licences beyond OSV's data page; Microsoft Learn's and Google's page licences; Pro Git's licence page; the Ansible, Docker and jq documentation licences; the Pester site's licence.
- **Mechanisms nobody ran:** sdk's two new items and the Google compute step; the checkpoint's way through; Compose after a reboot; `umoci` scenery; every worked example and most fill-ins as whole contracts; every lab three times; anything on a runner.
- **Stories:** each read again at its source by its writer; the four the critic read are in `m6-plan-scratch/critic/sources/`.
