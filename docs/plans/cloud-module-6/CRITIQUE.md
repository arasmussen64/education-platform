# Critique of the Module 6 briefs

By the critic, 2026-12-15. Every problem found in the eight topic briefs, the base design and the checkpoint design, what was done about it in [MODULE-6-BRIEF.md](MODULE-6-BRIEF.md), what was rejected, what was re-checked, and the risks left.

## 0. What this review did and did not cover

Read this before trusting the rest.

- **Read in full:** Module 5's `MODULE-5-BRIEF.md` and `CRITIQUE.md`; Module 6's `DESIGNERS-BRIEF.md` and `README.md`; the base design (`lab-bases-m6.md`); the checkpoint design (`csa.m6.checkpoint.md`); ADR-0023 with its amendment; ADR-0018's fifth amendment; the spec's Module 6 section and its module map; `content/README.md`'s "Cloud Module 5's lab bases" and its copy-licence rule; the owner queue's opening, _Open_ list and recent _Decided for you_ entries.
- **Read in part, every brief:** sections 0 to 3 (what runs offline, skills, prerequisites and terms), the `<Story>` drafts, sections 8 (proofs) and 10 to 12 (platform work, cost, open questions) and "Not verified". The sdk brief's sections 4 and 7 in full; the cli, ci, containers, config-management, powershell and apis briefs' section 7 lab entries. **Not read:** any brief's section 5 (facts) and 6 (resources) except where a ruling needed them, most recall tables, review pools beyond their headings. So "as designed" in the plan means "not reviewed item by item" for ladders, multiple-choice lengths and resource licences: each wave's cold review does that.
- **ADRs 0002, 0004, 0012, 0014, 0024, 0027, 0031** were not re-read; the plan leans on them as Module 5's plan and `content/README.md` state them.
- **Prototypes:** none opened. Every prototype result is the designers' report.
- **Re-checked by the critic, as text (curl, tags stripped), 2026-12-15:** Azure DevOps' South Brazil review, Google's incident 16007, Cloudflare's R2 incident of 21 March 2025, Alpine's CVE-2019-5021 post and NVD's record, AWS's 12721 summary (to rule it out), OSV.dev's data-licence page, PyPI's wheel sizes and licences for the browser set, `tools/lab-seconds.json`'s totals, the content tree's `<Story>` titles and every incident name the briefs use (searched in `content/topics/`), the outlines' prerequisites and the track's order. Saved under `m6-plan-scratch/critic/sources/`.
- **No Docker run.** Nothing was built or started; no `m6critic-` image or container exists.

## 1. Problems that changed the design

| # | Problem | Where | What was done |
| --- | --- | --- | --- |
| 1 | **The map says Module 6 needs only Module 1 and Python Foundations** (`m1 --> m6`, `py --> m6`; the outlines gate on `csa.m1.checkpoint` and `py.m6.checkpoint`), but the designers' brief told every designer the learner "has passed Modules 1 to 5", and five briefs build labs on Module 4 (gitleaks, OAuth client credentials, vulnerabilities) and Module 5 (retries, full jitter). Module 5's critic found the same mistake about Module 4 | designers' brief, every topic | The map gains `m4 --> m6` and `m5 --> m6`; topics list their real prerequisites (`csa.sec.secrets`, `csa.sec.federation`, `csa.sec.vulnerabilities`, `csa.ds.failure`); Module 2 words are said in a sentence (plan 2.2). Kept as a decision for the owner, with the alternative named |
| 2 | **Two stories repeat Module 4.** Uber's leaked key (sdk) is `csa.sec.secrets`' `<Story>`, from the same FTC release. Codecov (containers) is told in the same lesson ("a coverage tool's uploader") and listed in its resources | sdk, containers | Azure DevOps 2023 moves from powershell to sdk (it is an SDK package swap that broke a rare, untested path); powershell gets Cloudflare R2 2025 (a command without its environment went to the default); containers gets Alpine's empty root password, 2015 to 2019. All three read as text by the critic (plan 3.6) |
| 3 | **pytest is taught nowhere** before the checkpoint asks the learner to write tests that fail a broken tool; `py.testing-with-assert` says "the tool comes later". The ci brief taught it in one paragraph, in the module's last topic, after PowerShell's Pester had leaned on it | sdk, ci, powershell, checkpoint | sdk teaches pytest (its `test-offline` skill) and gains `write-tests-that-catch`; Pester and ci build on it (plan 5) |
| 4 | **Checkpoint 6's build took 412 s,** over a 5-minute cap, with 25 wrong fixes and 11 checks | checkpoint | Two checks folded, the pytest runs in one process, 15 wrong fixes (the other nine as `tools/tests/` cases), a drop order if still over (plan 6) |
| 5 | **The checkpoint assumed things no topic practised:** tests that must fail a mutant, Google compute through its SDK, "public" from a policy or an unset setting, an empty page that carries a token in SDK code, a tag key spelled exactly with a non-empty value | sdk | Four additions to sdk: the pytest lab, `fill-public-buckets` with two recall items, two tests in `write-untagged-vms`, one in `fill-every-instance`, a Google step in `example-whose-keys` (plan 6's table) |
| 6 | **The checkpoint's SDK set wasn't in the base.** The base designer left out `google-cloud-compute` (gRPC) on purpose; the checkpoint needs it, and `azure-mgmt-network`, `azure-mgmt-storage`, `responses`; the two designs pinned pytest 9.0.2 and 9.2.0 | base, checkpoint | `/opt/sdk` gains them and one pytest pin; `replay` goes into the base (plan 4.2) |
| 7 | **Terms claimed three times:** `pagination` and `page token` (cli, apis, sdk), `rate limit` beside the existing `rate limiting`, `mock` (powershell) against sdk's deferral to Module 7, and bare `workflow`, `job`, `step`, `action`, `pipeline` (ci) that would mark Module 14's workflows and every "nightly job" | 5 briefs | One owner each; CI words become phrases; `rate limit` an alias of the existing entry; no `quota` alias (plan 3.4, 3.5) |
| 8 | **The order:** the spec has powershell, sdk, apis; the sdk brief needs REST first; Pester is introduced as "pytest for PowerShell" | spec | git, cli, apis, sdk, powershell, then the spec's order (plan 2) |
| 9 | **The cli debug's `settings-left-alone` refused by a 50 ms poll** (Module 5's rule forbids timing) | cli | Refusal by answer: the active-config file is read-only for the run (plan 5) |
| 10 | **cli's build let keys be read from `~/handover/` at run time** | cli | `no-keys-in-script` refuses naming the handover; a wrong fix proves it |
| 11 | **The cm build's servers were unreachable twice in four runs** right after boot under load | base | Readiness becomes a real SSH login; Ansible gets `timeout = 30` and three retries; twenty local boots before the spike (plan 4.2) |
| 12 | **The powershell brief recorded two files on the owner's Windows PC** | powershell | Nothing recorded there enters the public repository; labs use the generator (plan 3.8) |
| 13 | **Six heavy proofs can't fit 5 minutes** (cm, ci, containers builds and debugs: 330 to 350 s each with six wrong fixes and the snapshot) | three briefs, base | An 8-minute cap for those six, as Module 5 gave its clusters; 4 for the others on those bases; a 160-minute module budget (plan 9) |

## 2. The questions the coordinator asked

1. **Order and waves.** Decided as problem 8. Waves: 1 git, cli, apis, powershell; 2 sdk, containers, config-management, ci; 3 the checkpoint. PowerShell is written in wave 1 though it is learnt after sdk, so wave 1 waits on no owner decision and sdk has time for ADR-0023's answer.
2. **SDK wheels in the browser.** Recommended (best learning: Run and Check in the page; best retention: `review_code` beats a lab as a refresher). It needs the owner (Open 1). Meanwhile wave 1 doesn't need it; the platform step is built; sdk builds on the Proposed amendment in wave 2, as ADR-0023 was itself built on; the lab fallback is named. **Botocore untrimmed:** its wheel is 17.6 MB, under Cloudflare's 25 MiB a file (checked on PyPI); trimming adds a modified redistribution and a validator rule for little gain now.
3. **The snapshot.** Adopted, for `restart_trial: true` labs only, mainly for its test: a check that passes first after a reboot before any other check ran, which caught the containers build's `recipe` leaning on the learner's sign-in. It needs ADR-0018's sixth amendment (item 2), Proposed. The spike proves fresh and snapshot runs agree on a runner before it is relied on.
4. **The plain-lab ready-wait.** A prep step (P1), the same amendment's item 1. Without it the cli build's solution ran mid-seeding.
5. **Caps and budget.** 5 / 8 / 3 (4 on heavy bases) / never 10; 160 minutes measured on the PC; shares from about 22 to about 26 minutes; twelve shares only if one passes 30.
6. **pytest.** In sdk (problem 3).
7. **The forge's web page.** Adopted as an option, item 3 of the amendment, built after the spike tries it: `127.0.0.1:3000` for `start` only, nothing for `test`, nothing required by any check, `ROOT_URL = http://localhost:3000/` so links work inside and outside. Best learning experience for review and CI; free.
8. **Licences.** Plan section 11. All allow use. LocalStack is rejected (an account and auth token since March 2026; its free tier is non-commercial). The OSV records' licence, which two briefs left unread, is CC BY 4.0 for all three sources used (OSV.dev's data page, read as text): attribution in a `SOURCES.md`.
9. **Stories.** Problem 2. Git has one (GitHub's RSA host key, 2023); checkpoints have no lesson and so no `<Story>` (Checkpoints 4 and 5 have none). Searched `content/topics/` for every incident the module now uses: none is told elsewhere.
10. **Checkpoint 6's time and what it assumes.** Problems 4 and 5.
11. **The runner.** The spike's must-pass list is in plan section 7 (P3) and 4.3; wave 1 needs forge and clouds; wave 2 needs ctr, cm and the runner. Fallbacks: rootless Podman first by a `sysctl` line in the Labs workflow, then root Podman through `sudo` (a recorded weakening); nspawn by two machines, then other variants, the topic unwritten until a probe passes four times; `dnsmasq` by `/etc/hosts` alone.

## 3. What was rejected, and why

- **Codecov and Uber as stories** (problem 2).
- **Several wrong fixes in one container** (ci brief): it breaks "each wrong fix on a fresh lab" to save a boot and an apply (about 12 s), when the probe (22 to 29 s) is the cost.
- **Handing the checkpoint in on the forge with a pipeline** (git and ci briefs): about double the checkpoint's CI and a second kind of lab for a skill ci already proves.
- **A browser checkpoint:** Google can't run there.
- **Starting wrong fixes from a booted pristine snapshot** (base design 8.4, item 4): untried, and it changes "a fresh lab" for every wrong fix.
- **Bare-word glossary entries** for CI's words and `module` (problem 7).
- **PSScriptAnalyzer, the Pub/Sub and Firestore emulators, Puppet and Cinc in an image:** no item uses them.
- **Merging the stand-ins' estate with the checkpoint's recording estate:** they do different jobs (live answers, recordings); only the two live estates merge.
- **The checkpoint's `test_skills` naming Module 4 and 5 skills:** Checkpoint 5 named only its own module; credit to prerequisites comes from implicit credit.

## 4. Risks left

- **Nothing has run on a GitHub runner.** Rootless Podman under the runner's AppArmor and nspawn with four labs at once are the two that could cost a topic. Disk in one share with five more bases is unmeasured.
- **ADR-0023's answer.** If no, sdk's seven browser items move to labs: a worse first meeting with the SDKs and about 15 more CI minutes.
- **ADR-0018's sixth amendment.** If declined, plain labs need a systemd `lab-boot` (untried) or the ready-wait alone; the budget moves to about 165.
- **Untried additions:** sdk's `write-tests-that-catch`, `fill-public-buckets` and the Google compute step against `fakegce.py`; the checkpoint at 15 wrong fixes; Compose names after a reboot; `umoci` scenery; the published port.
- **Learner minutes are estimates,** about 43 hours; four topics sit at 305 to 320.
- **The map change** gates Module 6 (and so Module 7) behind Modules 4 and 5 for any learner who wanted automation early. It is honest about what the labs use; the owner can overturn it.
- **A beginner meets many tools in one module** (three CLIs, PowerShell, Podman, Ansible, Forgejo Actions); each topic's worked example carries its tool's introduction, and the cold review watches for overload.
