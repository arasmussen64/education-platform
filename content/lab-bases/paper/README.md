# The paper lab base

Every Module 5 lab of the Cloud Solutions Architect track whose proof is a file the learner writes starts `FROM lab-base-paper`: estimation's sheets, availability's budgets, the review labs of fallacies, consistency, time, partitioning, failure and degradation, capacity's N+2 sheet, and Checkpoint 5's three parts. This folder is that image. `tools/labcheck.py` builds it, tagged `lab-base-paper`, before any lab whose `Dockerfile` says `FROM lab-base-paper` ([ADR-0018](../../../docs/decisions/0018-lab-checker-local-mode.md), third amendment). A lab that runs software uses [`lab-base-ds`](../ds/README.md) instead; a lab never needs both.

The plan behind it is [docs/plans/cloud-module-5/MODULE-5-BRIEF.md](../../../docs/plans/cloud-module-5/MODULE-5-BRIEF.md), sections 3.3 and 4.3, with the base design beside it, [`lab-base-ds.md`](../../../docs/plans/cloud-module-5/lab-base-ds.md), section 7. It is built like [the threat-model base](../tm/README.md), and replaces the four plain bases the topic briefs proposed.

## What's in the image

| Layer | What | Notes |
| --- | --- | --- |
| 1 | Module 3's plain labs' first `RUN`, byte for byte | Shared with every plain lab, so Docker builds it once. Change it only with all of them (`tools/tests/test_module5_bases.py` holds it equal to the threat-model base's). |
| 2 | The four checkers in `/usr/local/bin/` (root's, mode 755), an empty `/etc/design-check/`, and `/etc/sudoers.d/learner` removed | Each checker is one Python file, standard library only, on Ubuntu 24.04's Python 3.12. |

Nothing is downloaded from outside Ubuntu's archive. It is a plain base: no systemd, no network, no privilege. It ends with `USER learner`, `WORKDIR /home/learner` and `CMD ["sleep", "infinity"]`; a lab's own lines run between `USER root` and `USER learner`.

## The base's rules

- **The learner has no `sudo`.** A paper lab needs no root: the learner edits a file in their home and runs a checker. The first layer creates the `sudo` rule (it must stay byte-identical with every plain lab's), so the second removes it. Tried: `sudo -n true` says a password is required, and `cp /bin/true /usr/local/bin/sheet-check` is refused.
- **Every paper lab's first check is `tool_intact`** on its checker and its words files, with each SHA-256 in `checks.yaml`, by Python's `hashlib` (not `sha256sum`, which a learner could shadow): `python3 -c 'import hashlib,sys; sys.exit(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest() != sys.argv[2])' /usr/local/bin/sheet-check SHA`. With no `sudo` it fails only if the learner reaches in from the host (`docker exec -u root`), which no lab can stop; it costs a line, and catches the day a paper lab needs `sudo`. A wrong fix that "replaces the checker" stays, as one line, to prove it.
- **A checker holds the format and the general rules only.** What is right for one lab (its reference) is a JSON object in the lab's `checks.yaml`, handed to the checker on standard input (`-`), so it is never a file the learner can read. A checker without a reference says only the lab's checks hold the answers.
- **Every checker prints `ok` or one sentence, and ends with status 0 either way**, so a check is `expect: { equals: ok }` and the learner always sees the reason. Status 2 means the lab is at fault (a wrong reference, a missing words file, a wrong command) and says so: "which is not your doing".
- **Proof checks that would teach go `--quiet`** (the plan, 3.3): a `facts`, `answer`, `design` or per-flaw check in a proof prints one fixed sentence, never which part of the answer is wrong. `reads` and `sums` stay the learner's own self-checks and speak plainly; a lab never passes `--quiet` to them.
- **A checker's grammar is tested in `tools/tests/`, not by wrong fixes.** A lab keeps the wrong fixes that test its own reference; the attacks on a checker's format run once, in a second, in the tests below.

## The four checkers

Each one's `--help` prints its format in the lab, where there are no manual pages; the docstring at the top of each file is that text.

| Checker | The learner's file | Parts | `--quiet` |
| --- | --- | --- | --- |
| `sheet-check` | an estimate sheet: `given`, `assume`, `measured` and `calc` lines with units, and an `answer` line for each question | `reads`, `sums`, `facts`, `answer` (with `--only WHAT`), `agree A B PCT` | `facts` and `answer` say one sentence each |
| `design-check` | a design review: one verdict an element (`finding E3 WORD because ...` or `sound E3 because ...`), with `sum` and `cure` lines for a finding | `reads`, `complete`, `covered`, `found`, `sound`, `sums`, `cures` (with `--only ELEMENT`) | `found`, `sums` and `cures` all say "not yet: the word, the number or the cure" |
| `av-check` | an availability budget: `part`, `series`, `parallel`, `failover`, `whole`, `downtime`, `first` | `reads`, `sums`, `design`, `first`, `target` | every part says one fixed sentence of its own |
| `clock-check` | an event diagram: `machines`, `event` lines stamped with a Lamport time and a vector, `order`/`concurrent` pairs, `wall-winner`, `causal-last` | `reads`, `same`, `lamport`, `vector`, `pairs`, `winners` | every part but `reads` says one fixed sentence |

**`sheet-check`** is the estimation brief's, as the capacity brief extended it: `ceil`, `max` and `min` in a sum (`ceil` only for counted things, and its line's number is the whole number, exactly), a `measured` line kind, `ms` among the units, and the `agree` part, which compares a worked-out line with a measured one within a percentage (Little's law: `sheet-check agree SHEET in_flight seen 20`). Plus the checkpoint designer's gap 5, added here: **an assumption is matched to the reference's slot by name** when two slots share a dimension (a peak factor in `x` and a hit ratio in `%` are both plain numbers). The line goes to the slot with its own name; failing that, to a slot not yet filled whose range holds its number; failing that, to the first not yet filled. Before, it always went to the first slot of its dimension, so a sheet with both assumptions was refused however right it was. So Checkpoint 5's fresh version B may make the hit ratio an assumption again, once it is built and tested. Concurrency's two sheets (Amdahl's speedup and the queueing curve) are rewritten in this format by concurrency's writer; if a sum can't be written, the writer adds a line kind with its test, never a second checker.

**`design-check`** is the checkpoint designer's version of the fallacies brief's `fal-check`: `cure` lines and their words file, the `cures` part, `--only`, "flaw" in its sentences, and `--quiet` for `found`, `sums` and `cures`. **No word is built in.** A finding's words are the lab's, one a line, in `/etc/design-check/words` (or the file `DESIGN_CHECK_WORDS` names), and a cure's in `/etc/design-check/cures` (or `DESIGN_CHECK_CURES`); a word that starts with `#` begins a comment. With no words file every part stops with status 2 and says the lab is at fault. The fallacies labs ship the eight fallacies' words; Checkpoint 5's part 3 one file with failure's, partitioning's and availability's.

**`av-check`** is the availability prototype with `--quiet`, tried by the checkpoint designer on every wrong budget. Run as the lab's `learner`, a part given a reference (`design`, `target`) always says its `--quiet` sentence: everything in an availability reference can be copied off the design sheet, so a learner could write one and read the plain sentences as a guide to the answer (found by the time topic's cold review in `clock-check`, 2026-12-14). `clock-check` has the same rule for every part given a REF (`same`, `lamport`, `vector`, `pairs`, `winners`), since a REF's shape is in its `--help`. The lab's checks run as root and are unchanged. `sheet-check` and `design-check` don't need the rule: their references hold the answers' workings and verdicts, which a learner can't copy from the brief. A list of sums could hold the arithmetic but not the tree, and `first` (the part whose perfection gains most, worked out on the tree) is the skill.

**`clock-check`** is the time brief's prototype, unchanged but for formatting: nothing else checks a diagram.

A lab's folder and `Dockerfile` (an estimation lab):

```dockerfile
FROM lab-base-paper
USER root
COPY --chown=learner:learner brief.md prices.md /home/learner/
RUN install -o learner -g learner -m 644 /dev/null /home/learner/sheet.est
USER learner
```

A review lab adds its words: `COPY words cures /etc/design-check/` (root's, so the learner can't widen the list; its `tool_intact` check covers them).

## Editing a checker

**Format for Python 3.12.** The lab's Python is older than the repository's, and `ruff format` at the repository's own target once wrote `except A, B:`, which 3.12 refuses. From the repository's root:

```bash
python -m uv run ruff format --target-version py312 content/lab-bases/paper/sheet-check
python -m uv run ruff check --target-version py312 content/lab-bases/paper/sheet-check
```

The repository's own `ruff` run leaves `content/` alone, so nothing else formats these. Each file turns off the line-length rule for itself (`# ruff: noqa: E501`), so every sentence a learner reads stays whole on one line and a search finds it. A test parses each checker as Python 3.12 and checks its first line is `#!/usr/bin/python3`.

## What the tests hold

Each checker's cases are its designers' own, in `tools/tests/paper_cases/`, and each test runs the checker in-process against every case the way the lab's checks run it:

| Test | Cases | What it holds |
| --- | --- | --- |
| `test_sheet_check.py` | the estimation build's reference and 42 sheets (`sheet/bikes`); the capacity build's reference and 13 (`sheet/tracker`); Checkpoint 5 part 1's reference and 17 (`sheet/pagewell`) | each reference passes every check; each wrong sheet is refused by exactly the checks its designer recorded (the estimation and capacity designers' verdict lists, the checkpoint's contract run); `--quiet`; the assumption matched by name, by range, and two lines for one slot still refused; `agree`; a sum in `ms` without its conversion; a wrong reference is status 2; every line cut short at every word never crashes |
| `test_design_check.py` | the fallacies brief's 16 reviews with the eight words (`design/fallacies`); Checkpoint 5 part 3's reference and 20 reviews with its words and cures (`design/holds`) | each review fails exactly the parts, with the sentences, its designer recorded; `--quiet` gives one sentence for the word, the number and the cure, and leaves `reads` and `complete` plain; no words file is status 2; a words file may carry comments; no word is in the program |
| `test_av_check.py` | Checkpoint 5 part 2's reference and 15 budgets (`av/libraries`) | each budget is refused by exactly the checks the contract run recorded; `--quiet`'s sentence for each part |
| `test_clock_check.py` | the time build's reference and 14 diagrams (`clock/kettle`) | each diagram fails exactly the checks, with the sentences, its contract run recorded |
| `test_module5_bases.py` | the two bases' files | the first layer is the plain labs'; the `sudo` rule is removed; each checker is Python 3.12 with Unix line endings |

The cases that edit a file or replace a checker (`brief-edited.sh`, `checker-replaced.sh`, `words-edited.sh` and the like) are the lab's to test in its contract, not these files'.

## Size and time

On the owner's PC, 2026-12-13 (Docker Desktop 29.10.1): the image is 268 MB as Docker reports it, all but about 80 kB of it the layer every plain lab shares; it builds in a second or two once that layer is cached. Tried in the built image, as the learner: `sudo` refused, the checkers root's and not replaceable, and each checker's reference answer passing every part (Checkpoint 5's sheet, review and budget, and the time build's diagram); `design-check` with no words file stopped with status 2. Nothing here has run on a GitHub runner, and no lab uses the base yet, so CI doesn't build it (`labcheck` builds a base only for a lab that names it).

## Files here

| File | What |
| --- | --- |
| `Dockerfile` | The two layers. |
| `sheet-check`, `design-check`, `av-check`, `clock-check` | The checkers. Each one's docstring is what its `--help` prints. |
| `README.md` | This file. |
