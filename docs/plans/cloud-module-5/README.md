# Plan: Cloud Solutions Architect, Module 5

The writing plan for Module 5, "Distributed systems for architects" (fifteen topics and Checkpoint 5), being made the way Modules [3](../cloud-module-3/README.md) and [4](../cloud-module-4/README.md) were: a designer briefs each topic without sight of the others' work, then the shared lab base and the checkpoint are designed from those briefs, and a critic checks them against each other and the house rules and writes one plan.

**This plan is not finished.** There is no `MODULE-5-BRIEF.md` yet, and until there is, nothing here decides anything: a designer's brief is one designer's proposal.

| File | What it is | State |
| --- | --- | --- |
| [DESIGNERS-BRIEF.md](DESIGNERS-BRIEF.md) | What every designer was told: who the learner is, how Module 5 topics are proven, what a brief must contain, the rules for prototypes, and a first cut of which topic owns what | Written 2026-12-12 |
| [csa.ds.estimation.md](csa.ds.estimation.md) | Topic 50. An estimate sheet the learner fills in and a checker that proves its sums follow from each other | Back 2026-12-12 |
| [csa.ds.latency.md](csa.ds.latency.md) | Topic 51. Real distances made with delay on the network base; percentiles, round trips, fan-out, a budget | Back 2026-12-12 |
| [csa.ds.concurrency.md](csa.ds.concurrency.md) | Topic 52. Workers and pools set on real servers and measured; the queueing curve measured against its formula | Back 2026-12-12 |
| [csa.ds.availability.md](csa.ds.availability.md) | Topic 53. The sums as estimates, a failover measured on a real pair, an availability budget | Back 2026-12-12 |
| [csa.ds.fallacies.md](csa.ds.fallacies.md) | Topic 54. Each fallacy made to bite on a real network, an outage for each, a design to review | Back 2026-12-12 |
| `csa.ds.consistency` to `csa.ds.capacity` | Topics 55 to 64 | Not briefed |
| The shared lab base, Checkpoint 5, the critique and `MODULE-5-BRIEF.md` | | Not started |

## What was decided before the briefs

Three things, by the coordinator, under the owner's rule (the best learning experience, then memory retention, then free). They are in the designers' brief, section 3:

- **Nothing in Module 5 asks the learner to program.** Python arrives in Module 6 of this track.
- **Estimates carry the arithmetic, and labs on real software carry the behaviour:** real servers, really failing, in containers on the learner's machine, built on the network base.
- **A written artefact can be a proof** where the skill is judgement on paper: the learner writes a small structured file and a checker proves its numbers, as Module 4's threat-model checker does.

## What the first five briefs found, for the critic

- **Every brief is 85 to 110 KB** against an aim of 35 to 70.
- **Four designers each built a checker for a paper proof** (`sheet-check`, `budget-check`, `conc-check`, `av-check`, and `fal-check` for a design review). The estimation designer recommends one base and one checker for all of the module's sheets; nobody has tried it on another topic's sheet.
- **No lab ran under the real `tools/labcheck.py`,** which reads labs only from the repository. Whole contracts were run by hand for five labs (estimation's build and debug, and the debugs or builds of latency, concurrency and availability); the rest were tried a mechanic at a time or not at all. Each brief's last section says which.
- **Most web sources were read through a tool that summarises a page,** not as the page's own text. A writer reads each again. Some were not reached at all.
- **Nobody timed a lab as a learner would do it.** Every lab minute is an estimate.
- **To rule on:** whether the app needs a "within a factor of 2" tolerance (estimation says no); who owns the glossary terms SLA, MTTR and SLO (two belong to a Module 4 topic already); `shop.test` or `shop.internal`; where "in progress = rate × time" is named (capacity owns Little's law); the overlap between availability and the later topic `csa.cloud.slas`; and a learner with `sudo` replacing a checker, which Module 4's threat-model labs allow too.

**The prototypes are not in the repository** (about 300 files: checkers, lab images' files, captured output). They were made in the design session's scratch folder and kept on the owner's PC; a base's builder or a topic's writer asks for them, and what a brief calls "tried" is run again when the real lab is built.
