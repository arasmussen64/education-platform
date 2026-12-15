# Plan: Cloud Solutions Architect, Module 6

The writing plan for Module 6, "Automation foundations" (eight topics and Checkpoint 6), being made the way Modules [3](../cloud-module-3/README.md) to [5](../cloud-module-5/README.md) were: a designer briefs each topic without sight of the later ones' work, then the shared lab bases and the checkpoint are designed from those briefs, and a critic checks them against each other and the house rules and writes one plan.

**Status (2026-12-15):** the eight topic briefs are back. The base design, the checkpoint design and the critic's merged plan come next; until that plan exists, nothing here is decided.

| File | What it is | Back |
| --- | --- | --- |
| [DESIGNERS-BRIEF.md](DESIGNERS-BRIEF.md) | What every designer was asked to do, with section 9 added for the second wave from what the first four found | 2026-12-15 |
| [csa.auto.git.md](csa.auto.git.md) | Topic 65. Git for infrastructure on a real forge (Forgejo) in the lab, with scripted reviewers and a protected `main` | 2026-12-15 |
| [csa.auto.cli.md](csa.auto.cli.md) | Topic 66. `aws`, `az` and `gcloud` offline: moto for AWS, stand-ins of ours for Azure Resource Manager and Compute Engine | 2026-12-15 |
| [csa.auto.powershell.md](csa.auto.powershell.md) | Topic 67. PowerShell 7 and the Az module against the Azure stand-in; Pester; what of Windows only recorded output can teach | 2026-12-15 |
| [csa.auto.sdk.md](csa.auto.sdk.md) | Topic 68. boto3 and the Azure SDK in the browser with stubbed responses, the three clouds' SDKs in a lab, recorded responses for Checkpoint 6 | 2026-12-15 |
| [csa.auto.apis.md](csa.auto.apis.md) | Topic 69. JSON, YAML and its traps, `jq`, a real HTTPS API with tokens, rate limits and cursor pages | 2026-12-15 |
| [csa.auto.containers.md](csa.auto.containers.md) | Topic 70. Rootless Podman in a lab, a registry inside it, an offline scanner | 2026-12-15 |
| [csa.auto.config-management.md](csa.auto.config-management.md) | Topic 71. Ansible over SSH to three `systemd-nspawn` servers in one lab; Chef and Puppet read from captured output | 2026-12-15 |
| [csa.auto.ci.md](csa.auto.ci.md) | Topic 72. Forgejo Actions with its runner in host mode: required checks, fail-fast, scanners, secrets in CI | 2026-12-15 |

## What the eight briefs found, for the base designer and the critic

- **No cloud account is needed.** LocalStack is out (an account and an auth token since March 2026); moto 5.2.7's server mode serves the AWS CLI and SDK; no emulator exists for Azure Resource Manager or Compute Engine, so the cli brief wrote small stand-ins, which the powershell brief extended. A lab's DNS resolves only lab names.
- **Three or four lab bases are asked for:** a plain `lab-base-auto` (the three CLIs, moto, the stand-ins, `jq`, 2.5 GB), a systemd forge layer (Forgejo, `tea`, Forgejo Runner for CI), `lab-base-ctr` (rootless Podman, a registry, OSV-Scanner) and `lab-base-cm` (three `systemd-nspawn` servers). The base designer merges them.
- **The browser's Python:** PyYAML is in Pyodide; boto3, botocore and the Azure SDK are pure Python but not in Pyodide's lock (the sdk brief proposes shipping pinned wheels, a change to ADR-0023); Google's SDK can't run there. A topic mixing browser Python exercises and labs is new to the app.
- **CI time is the shared problem.** Most proofs ran 6 to 15 minutes on a busy PC against a 5-minute cap. Five briefs, and several Module 5 topics before them, point at the same cost: each named check's stand-alone run replays the solution in a fresh container. A `labcheck` change (start those runs from a committed solved container) is asked for by several.
- **Runner spikes needed:** rootless Podman and `systemd-nspawn` under GitHub's runner and its AppArmor are untried.
- **Gaps in what came before:** Python Foundations never teaches pytest (the ci brief); `csa.sec.secrets` taught some Git, and nothing else did (the git brief).
- **Found outside the module:** `csa.ds.failure` called the AWS SDKs' new retries opt-in; botocore made them the default on 10 November 2026 (fixed in #490).
