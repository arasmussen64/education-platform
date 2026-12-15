# Module 6 designers' brief: Automation foundations

Written 2026-12-15 by the coordinator of the Module 6 plan. You are one of several designers, each briefing ONE topic of Module 6 of the Cloud Solutions Architect track of "Switchback", an adaptive learning platform whose learners must prove every topic by building with it. You design; you do not write the topic. Your output is one Markdown writing brief that a writer could build the whole topic from without asking you anything.

The repository's path is in your task message. **You only read it. Never create, change, stage or commit a file inside it, never switch its branch, and never run a command that writes into it** (other agents are working there). Everything you make goes in your own scratch folder, which your task message names.

## 1. Read first (in this order)

1. `CLAUDE.md` (the house rules), then `docs/specs/cloud-solutions-architect.md`: "Levels", "The principal bar", "How competency is proven", "Lab safety and cost" (no real cloud before Module 8's guardrails), and all of "Module 6: Automation foundations" (every topic's line, so you know your neighbours, and Checkpoint 6).
2. `content/README.md` in full: every kind of item (Python exercises with tests, labs, estimates and variants, typed answers, predict-the-output and Parsons), lessons' blocks, **"Cloud Module 5's lab bases"** (how GitHub's runners differ from Docker Desktop: the host's AppArmor confines some programs by path even inside our containers; a newer `sort`; slower boots; checks run as root while the learner doesn't) and `LABCHECK_NAMES`.
3. `docs/plans/cloud-module-5/MODULE-5-BRIEF.md` sections 3 and 9 (the rules every recent item follows, and CI time as a cost) and `docs/plans/cloud-module-5/DESIGNERS-BRIEF.md` (the brief your predecessors had: its sections 4 to 6 and 9 to 10 stand for you unless this file says otherwise).
4. **The devlog entries for Module 5's waves** (`docs/devlog.md`, 2026-12-14 and 15). The cold reviews' findings there are the checklist of mistakes to design out: placed questions that give their answer away or echo the paragraph's words; a check that greps a marker the file's own comment contains; cheats through any setting the learner's files expose; a right answer the checker refuses; a check whose message names the hidden fault; a refusal that rests on timing, so a fast runner passes it; a checker that answers a learner's own reference; stories that add what the source doesn't say; figures unreadable at 390 px.
5. One Module 5 designer's brief as your template, e.g. `docs/plans/cloud-module-5/csa.ds.caching.md`, and one finished Module 5 topic end to end, e.g. `content/topics/csa.ds.caching/`. **Because Module 6's learner programs,** also read one finished Python topic with code exercises (`content/topics/py.*`, e.g. a later one with files and tests) and the ML track's use of packages (ADR-0023), and `harness/README.md` (how learner Python runs in the browser through Pyodide and in CI).
6. The decisions in `docs/decisions/`: 0002 (mastery), 0004 (content model), 0012 (checkpoints), 0014 and 0018 with all amendments (labs, the checker, `# fails:`), 0023 (packages in both runtimes), 0024 with its amendments (estimates), 0027 (typed answers), 0031 (lessons inside the app).
7. `tools/labcheck.py`'s docstring and `content/lab-bases/*/README.md` for the bases that exist (net, id, vault, pay, policy, tm, ds, paper).

## 2. Who the learner is

Someone who has passed Modules 1 to 5 of this track (Linux and the shell, virtual machines, networking, security and identity, distributed systems) **and Python Foundations** (the platform's first track: functions, collections, files, errors, testing with pytest, a small project). They can now program in Python at a beginner-to-intermediate level; they cannot yet read Go or TypeScript (Module 7). The platform's owner is its first learner: nine years in IT support and cloud sales, a beginner coder. Never assume a strength: explain everything at beginner level, define each term once, in plain words.

## 3. How Module 6 topics are proven (decided; design inside it)

- **No cloud account, no money.** Module 8 sets the guardrails before anything touches a real cloud, so every Module 6 lab and exercise runs locally. The clouds appear through their real tools pointed at **local stand-ins** (emulators such as moto's server mode or LocalStack for AWS, Azurite for Azure Storage, Google's local emulators and fake-gcs-server for Google Cloud) or through **recorded API responses** (Checkpoint 6 is tested offline against recorded responses, as the spec says). Find out, per tool, what is real and free: each emulator's licence, whether it needs an account or token today (some have changed), what each cloud's CLI can be pointed at, and what can't be emulated. Say exactly what works and what doesn't, tried.
- **Two kinds of exercise now exist for this learner:** Python exercises the browser runs (Pyodide; quick, tested by pytest-style tests, no network, packages declared per ADR-0023) and labs in containers (`tools/labcheck.py`) for anything that needs a real tool, a shell, a network, Git, a container engine or a running service. Say which each item is and why. A Python exercise that calls a cloud SDK must run against a fake (recorded responses, a stubbed client, or moto in-process), never the network.
- **Every topic has all four proofs** (ADR-0002): a build from blank, a debug of unfamiliar work, an explain prompt, and a review pool (two comeback questions per skill, and a review lab or exercise where the skill is a doing skill).
- **Proofs give nothing away:** a build's prompt and its checks' descriptions say what must be true, never the command, flag or code; debug prompts give purpose, symptoms, the number of faults and the rules of the fix, never what or where.
- **Attack every check you design.** For each, the cheapest forbidden shortcut that would pass it (hard-code the answer, edit the file or test the check reads, call the stand-in in a way the real cloud wouldn't allow, skip the step the prompt requires but the end state doesn't show), and the check and known-wrong fix that refuses it. In a lab, every wrong fix's first line is `# fails: CHECK-ID`, and its named check refuses it by its answer, every time, never by a timeout or by chance.
- **CI time is a cost.** A lab's whole contract should take under 5 minutes on a runner (worked examples, fill-ins and writes under 3), with six to eight known-wrong fixes each refusing a different shortcut. Under the amendment each distinct named check costs a fresh solved container: fold checks a single wrong fix can't tell apart.

## 4. What your brief must contain

Twelve sections as Module 5's briefs had them (term ownership, skills, lesson plan, verified facts, resources, items, labs and exercises, review, platform work, minutes, open questions), plus a final "Not verified" section. In particular:

- **Section 2:** every term you define, and every term you need that an earlier module or a neighbour owns. Search `content/topics/*/glossary.yaml` first: a term has one owner across all content.
- **Section 3:** four to six skills with kebab-case ids.
- **Section 4, the lesson:** 3,500 to 4,500 words in parts of about 30 minutes; one `<Puzzle>` draft; one real incident for the `<Story>` with its primary source read as text (a postmortem, an engineering blog; for automation: a bad script, a leaked key in Git, a misapplied config, a broken CI pipeline); five to eight placed `<Check>`s whose cases and wording are their own; one or two `<Figure>` ideas.
- **Section 5, verified facts:** every version, default, limit and command behaviour with a URL and "read 2026-12-15 as text" (fetch the page's raw text, e.g. `curl -sL`, and quote from it; a model's summary is not the page). Tools move fast: pin versions.
- **Sections 7 to 9:** every item, one table row each (id, kind, skill, idea, answer, mistakes); for each Python exercise its starter, tests, and known-wrong solutions; for each lab its scenery, what the learner does, each check, the shortcut it refuses, and its wrong fixes.
- **Section 10, platform work:** what you need in a lab base (package, version, source, licence, size, memory, boot time), anything Pyodide must load (and whether it can: many SDKs won't run in the browser), anything the app or validator must learn. Module 6 will probably need a new shared base (an "automation" base); say what you'd put in it.
- **Section 11:** minutes per part and in total (time yourself doing each item), CI container time, image size.
- **Section 12:** open questions with your recommendation, and every overlap with a neighbour.

Aim for 35 to 70 KB. Spend the words on what a writer can't work out alone: the labs and exercises, the checks and their attacks, the facts and their sources.

## 5. Prototyping rules (Docker is running on this machine)

- **Try every lab mechanic and every non-trivial exercise you propose**, and mark it **tried** (date, versions, what you saw) or **not tried** (why). Run whole contracts for your build and your debug: the pristine container fails, the solution passes, passes again after a restart, and every wrong fix fails its named check. For a Python exercise, run its tests against the reference and each known-wrong solution, in CPython, and say whether it would run in Pyodide.
- Build your own images in your scratch folder, named `m6proto-<short>-…`, and containers likewise. Remove every container and image you made before you finish, and nothing else (other designers share this machine; never `docker system prune` or anything that reaches past your names). One or two containers at a time.
- Write files with LF line endings (Python's `write_text` writes CRLF on Windows; use `write_bytes` or `newline="\n"`).
- Keep prototypes in your scratch folder under `prototypes/` and cite them by path.
- **Never search the whole repository from its root** (it takes minutes): search a named folder.

## 6. The house voice

Plain words, short sentences, British "licence/practise", no em-dash asides, no marketing words. Every prompt, puzzle and check you draft should be ready for a writer to keep. Host names end in `.test` (`shop.test`), as Module 5's do.

## 7. The module, and who owns what (first cut; argue with it in your section 12)

| # | Id | Owns | Leaves to |
| --- | --- | --- | --- |
| 65 | `csa.auto.git` | Git for infrastructure: branches, commits, pull requests and review, merging and conflicts, `.gitignore` and never committing a secret, tags | Git's internals, rebase, bisect, monorepos (Module 7's `csa.se.git`) |
| 66 | `csa.auto.cli` | `aws`, `az` and `gcloud`: install, profiles and configurations, credentials on disk, output formats, filtering (JMESPath `--query`, `--filter`/`--format`), pagination from the shell | the SDKs (68), real accounts (Module 8) |
| 67 | `csa.auto.powershell` | PowerShell on Linux and Windows: objects in the pipeline, the Az module, when PowerShell beats Bash and the reverse | |
| 68 | `csa.auto.sdk` | boto3, the Azure SDK for Python, the Google Cloud client libraries: clients, credentials chains, paging, retries and throttling (Module 5's `csa.ds.failure` taught retries in general) | REST by hand (69) |
| 69 | `csa.auto.apis` | JSON and YAML (and their traps), REST calls with authentication, status codes, rate limits and backoff, `jq` | HTTP itself (Module 3's `csa.net.http-semantics`) |
| 70 | `csa.auto.containers` | images: Dockerfiles, multi-stage, small and rootless, OCI images and runtimes, layer caching, registries, scanning, Compose locally | Kubernetes (Module 19) |
| 71 | `csa.auto.config-management` | Ansible playbooks, idempotence, inventories, roles; reading Chef and Puppet; when an image beats configuration management | |
| 72 | `csa.auto.ci` | continuous integration: a pipeline on every pull request running tests, linters and scanners; failing fast; secrets in CI | infrastructure-as-code pipelines (Module 9), CD at scale (Module 18) |

Checkpoint 6, "the estate inventory": a read-only Python tool that lists compute, storage and public endpoints across all three clouds and flags resources that are untagged or public, tested offline against recorded API responses. Say in your section 12 what your topic must teach for the checkpoint to be fair.

## 8. What you hand back

1. Your brief, as `<topic id>.md` in your scratch folder.
2. Your prototypes under `prototypes/` beside it.
3. A final message of under 400 words: the brief's path, the skills, the labs and exercises and whether each was tried, what you need from a shared base and from Pyodide, the three most important open questions, and what you did not verify.

## 9. Added for the second wave (2026-12-15), from the first four briefs

The first four briefs are in this scratch folder: `git/csa.auto.git.md`, `cli/csa.auto.cli.md`, `sdk/csa.auto.sdk.md`, `apis/csa.auto.apis.md`. Read sections 2, 3, 10 and 12 of each (and the cli brief's findings on what runs offline), so you know what your neighbours own, need and decided. What they settled, which you build on rather than redo:

- **The clouds offline:** `aws` 2.44.0 against **moto 5.2.7 in server mode** (Apache-2.0, no account; signatures and IAM checked with `INITIAL_NO_AUTH_ACTION_COUNT`; `/moto-api/seed` for stable keys). **LocalStack is out** (account and auth token since March 2026). `az` 2.94.1 against a **stand-in for Entra sign-in and Resource Manager of our own** (about 90 lines of Python over TLS, a custom cloud, the lab CA in az's own certifi bundle); Azurite 3.38 for Storage needs Node 22. `gcloud` 595.0.0 against **our own Compute stand-in via `api_endpoint_overrides`**, fake-gcs-server 1.56.1 for Storage. A lab's DNS resolves only lab names, so nothing reaches a real cloud.
- **A shared "automation" base (`lab-base-auto`) is coming**; the cli brief proposed one plain-lab base with all three CLIs, moto, the stand-ins, `jp` and `jq` (2.52 GB), the git brief Forgejo 15.0.12 LTS (GPL-3.0) with `tea` 0.16.0 under systemd, the apis brief a small HTTPS stock API with a lab CA, `api-ctl`/`apicheck`. A base designer will merge these: say what you need by package, version, source and licence, and say if your topic fits a layer on top of these rather than one more base.
- **Forgejo has its own CI (Forgejo Actions).** The `csa.auto.ci` designer should try it (its runner, `act`-compatible workflows, what runs offline) against plain alternatives, since the git topic's labs already run a forge.
- **The browser's Python:** Pyodide ships PyYAML; boto3, botocore and the Azure SDK are pure Python but not in Pyodide's lock (the sdk brief proposes shipping pinned wheels, an ADR-0023 change); Google's SDK needs gRPC and can't run there. Python exercises were tried through `harness/cli.py` and under Pyodide 314.0.7 in Node: do the same. A topic mixing browser Python exercises and labs is new to the app; that's expected in Module 6.
- **Learners have no `sudo`** in the proposed bases, tokens and check tools are root's; checks read only what the learner can't forge.
- **Refusals that rest on timing** keep turning up (the cli debug's 50 ms poll). Design every refusal on an answer: a count, a state, a file's content, never a race.
- **Earlier content already taught:** `csa.sec.secrets` (Module 4) taught some Git (commits, log, bare repositories, a pre-receive hook); `jq` appeared in Module 1. Glossary words already owned: "origin" (a web origin) and "fork" (a process); search before you define.
- **Story clash avoided:** the apis brief uses GitHub's stolen OAuth tokens (2022) and the cli brief Atlassian (2022). Pick an incident neither uses.
