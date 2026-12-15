# Writing brief: `csa.auto.powershell` (topic 67), PowerShell for operations

Design only; nothing here is in the repository. Written 2026-12-15 by the topic's designer. Sources were fetched as raw text with `curl` into `sources/` beside this file (PowerShell's own docs as the Markdown files of `MicrosoftDocs/PowerShell-Docs`, `psd-*.md`); each fact says which file. Everything marked **tried** ran on 2026-12-15 in Docker Desktop 29.10.1 on the owner's PC, in containers started the way `labcheck` starts a plain lab (`docker run -d IMAGE`, the learner's commands through `docker exec -u learner`, checks as root). Prototypes are under `prototypes/` beside this file:

- `base/`: the PowerShell layer, tried alone as `m6proto-ps-base` (section 10); `build-owner-tags/`, `debug-licence-report/`: the proofs with contract runs (`contract-*.txt`); `write-service-tests/`, `write-missing-update/`: the two write labs; `try/`: one-off trials quoted below, and two files recorded on the owner's Windows 11 (names replaced); `contract.py`: the cli brief's copy of `labcheck test`, container name from `CNAME`.

## 0. What runs offline, settled

**Az PowerShell signs in and works against the cli brief's own Resource Manager stand-in, unchanged in shape.** Tried, first time: `Add-AzEnvironment -Name LabCloud -ARMEndpoint https://arm.lab.test/` reads the stand-in's `/metadata/endpoints` and registers the cloud (kept in `~/.Azure`), then `Connect-AzAccount -Environment LabCloud -ServicePrincipal -Credential $cred -Tenant <id>` signs in with client credentials (one `POST /<tenant>/oauth2/v2.0/token`, no instance-discovery call, no request outside `*.lab.test`), lists `/subscriptions` and `/tenants`, and saves a context. The lab CA in the system store is enough: .NET on Linux reads `/etc/ssl/certs`, unlike az's own certifi bundle.

| Az cmdlet (module version) | Proven against the stand-in | Notes, tried |
| --- | --- | --- |
| `Connect-AzAccount -ServicePrincipal`, `-ContextName`, `-Subscription`, `-Scope Process` (Az.Accounts 5.5.5) | yes | 5.9 s cold. It warns, and it's true: the **secret is saved in plain text** in `~/.Azure/keystore.cache` (mode 600) |
| `Get-AzContext [-ListAvailable] [-Name]`, `Select-AzContext [-Scope Process]`, `Set-AzContext -Subscription [-Scope Process]`, `Rename-AzContext`, `Remove-AzContext`, `Get-AzContextAutosaveSetting` | yes | Without `-Scope Process`, `Select-AzContext` and `Set-AzContext` **change the default for every later session of that user** (tried: a second `pwsh` started in `shop-sandbox`) |
| `Get-AzSubscription`, `Get-AzTenant` | yes | |
| `Get-AzVM`, `Get-AzVM -ResourceGroupName`, `-Name` (Az.Compute 11.12.0) | yes | follows `nextLink` by itself (9 VMs from pages of 4); objects are `PSVirtualMachine` with `.StorageProfile.OsDisk.OsType`, `.LicenseType`, `.HardwareProfile.VmSize`, `.Tags` (a dictionary, empty, not null, for an untagged VM) |
| `Get-AzResourceGroup` (Az.Resources 10.2.3) | yes | |
| `Update-AzTag -Operation Merge/Replace/Delete`, `New-AzTag -ResourceId`, `Get-AzTag -ResourceId` | yes | Merge sends `PATCH .../providers/Microsoft.Resources/tags/default`; `New-AzTag` sends a `PUT` that **replaces every tag** (tried: an `env` tag lost); `-WhatIf` sends nothing |
| an error from Resource Manager (403 `AuthorizationFailed`, 409 `ScopeLocked`) | yes | surfaces as a non-terminating error (`ComputeCloudException`, etc.); without `-ErrorAction Stop` a script carries on and `pwsh -File` ends with status 0 (tried) |
| `Get-AzResource`, `Get-AzVM -Status`, `Get-AzVMSize`, storage, networking | **no** | the stand-in answers only the calls above; anything else gets `404 NotInLab`. Grow `fakearm.py` per topic, in the API's real shape (the cli brief's Q1) |

**Windows administration from Linux PowerShell: what exists and what doesn't** (tried, `Get-Command` in pwsh 7.6.11 on Ubuntu): `Get-Service`, `Restart-Service`, `Get-CimInstance`, `Get-WinEvent`, `Get-ScheduledTask`, `Get-HotFix`, `Get-LocalUser`, `Get-Acl`, `Get-Counter`, `Get-ADUser` are **absent**; the providers are only Alias, Environment, FileSystem, Function and Variable (**no registry, no certificate store**); `Get-Process`, `Test-Connection`, `Invoke-Command` and `New-PSSession` exist (remoting over SSH only). And **recorded Windows objects only partly come across**: `Import-Clixml` of `Get-CimInstance Win32_Service` output from Windows fails on Linux ("Unable to load shared library 'libmi'"), and `Get-Service` output imports but its `Status` comes back as the number 4, so `-eq 'Running'` is `$false` (tried with the owner's own recording, names replaced). **CSV exported on Windows comes across cleanly** (`Export-Csv` writes enum names, "Running", "Automatic": tried in Windows PowerShell 5.1). So:

- **Taught and proven on Linux, honestly:** the language (objects, pipeline, functions, parameters, errors, `-WhatIf`), the Az module, Pester, and **scripts over data exported from Windows** (CSV), which is how a fleet report really works: each server exports, one script reads.
- **Taught from recorded output, not proven:** `Get-Service`, `Get-CimInstance`, `Get-WinEvent`, the registry provider, `Invoke-Command` against Windows, the ActiveDirectory module. Pester can still **test** a script that calls them, on Linux, by giving Pester a stand-in function to mock (tried: section 8, `write-service-tests`).
- **Optional, on the learner's own Windows 11** (not checked, not recorded): a short list of read-only commands that ran without administrator rights in Windows PowerShell 5.1 on the owner's PC (tried; section 4 part 3). Windows 11 has PowerShell 5.1 and **Pester 3.4.0** built in (tried), which is too old for the lab's Pester 6 syntax.
- **Never on a runner:** a Windows container (GitHub's Linux runners and Docker Desktop's Linux engine can't run one). Not attempted.

## 1. What the learner will be able to do

The six skills of section 3, each as "you will be able to" in `topic.yaml`'s objectives.

**The six-month core:** everything in the pipeline is an object until something turns it into text; format last. `Get-Member` tells you what you have. `$ErrorActionPreference = 'Stop'` or errors don't stop anything, and `pwsh -File` ends 0. `SupportsShouldProcess` gives `-WhatIf` for free. `-Scope Process` or you've changed tomorrow's default. `~/.Azure/keystore.cache` holds a service principal's secret. A CSV value is a string. PowerShell for Windows, Azure and structured data; Bash for Linux, text streams, small glue and anywhere `pwsh` isn't installed.

## 2. Prerequisites and terms

**Recommended `prerequisites:`** `[csa.auto.cli, csa.linux.scripting, py.testing-with-assert]` (the outline's `csa.m1.checkpoint` and `py.m6.checkpoint` come through them). The cli topic gives the Resource Manager stand-in, service principals, subscriptions, "who am I" and "name the identity on every command"; this topic is the same Azure from a second tool and never re-teaches those ideas. Scripting gives strict mode, exit status, shebang, stderr. Python Foundations' testing topic gives tests, `assert` and the idea of a stub, so Pester is "pytest for PowerShell".

**Builds on (for the writer):**

| Topic | What this topic uses |
| --- | --- |
| `csa.auto.cli` | **service principal**, **endpoint**, **pagination**, **JMESPath** (compared once with `Where-Object`), the lab's `arm.lab.test` stand-in, `~/.azure/service_principal_entries.json` (az's plain-text secret, set beside Az's `keystore.cache`) |
| `csa.linux.scripting` | **strict mode**, **idempotency**, **shebang**, `set -euo pipefail` (compared with `$ErrorActionPreference`) |
| `csa.linux.shell` | **exit status**, **stderr**, pipes of text, `jq` |
| `csa.hw.windows-licensing` | **Azure Hybrid Benefit**, **licence included**, the 8-core minimum: the debug's report is the list a licensing decision starts from |
| `csa.hw.windows-ad`, `csa.hw.domain-join` | **Active Directory**, **domain controller**, **Group Policy object**; `Add-Computer`, `Invoke-GPUpdate`, `gpupdate`, the optional Azure extra's PowerShell (`Install-WindowsFeature`, `New-ADUser`): this topic finally explains the language those lines were written in |
| `csa.sec.authn-authz` | **RBAC**, least privilege (the reader can't write tags; the tagger can) |
| `csa.sec.secrets` | **secret**, secret sprawl |
| `py.testing-with-assert`, `py.references-and-mutation` | a test, `assert`, **stub** (theirs: Pester's stand-in function is described with it), **alias** (theirs, a Python variable: so a PowerShell alias is written "command alias" in plain words, no entry) |
| `py.csv-data`, `py.dictionaries` | CSV rows as dictionaries; `Import-Csv` is the same idea with objects |

**Terms this topic defines** (searched every `content/topics/*/glossary.yaml` on 2026-12-15; none is taken):

- **PowerShell** (alias pwsh): Microsoft's shell and scripting language for Windows, Linux and macOS, whose commands pass objects, not text. Version 7 is the one that runs everywhere.
- **Windows PowerShell**: the older PowerShell 5.1 built into Windows, which gets fixes but no new features; scripts mostly run in both, with differences.
- **cmdlet**: a PowerShell command named verb-noun, such as `Get-Service`, built into PowerShell or a module.
- **PowerShell module** (alias module): a package of cmdlets and functions loaded with `Import-Module` and shared through the PowerShell Gallery. ("module" bare would clash with the track's "Module 6"; the entry's alias is matched only by the app's whole-word rule, so the writer checks the mark-up in a lesson that says "Module 6".)
- **object pipeline**: PowerShell's `|`, which hands each command's output objects, with their properties, to the next command.
- **property**: a named value an object carries (`Status`, `Name`), read as `$obj.Status`.
- **calculated property**: a property made in `Select-Object` from an expression, `@{Name='Size'; Expression={...}}`.
- **Az module** (aliases Az PowerShell, Azure PowerShell): Microsoft's PowerShell modules for Azure, which call Resource Manager as `az` does.
- **Azure context**: Az's saved choice of account, tenant and subscription; the default one is used by every later session unless a script picks its own.
- **non-terminating error**: an error PowerShell reports while the command carries on; a script doesn't stop for it unless told to.
- **terminating error**: an error that stops the command or script, which `try`/`catch` can catch.
- **ShouldProcess**: PowerShell's built-in way for a command to ask before changing anything, which gives it `-WhatIf` and `-Confirm`.
- **Pester**: PowerShell's test framework: `Describe`, `It`, `Should`, and `Mock`.
- **mock**: a stand-in a test puts in place of a real command, which returns made-up output and records how it was called.
- **PowerShell remoting** (alias PSRP): running commands on other machines with `Invoke-Command`, over WinRM (Windows) or SSH, with objects coming back as copies.
- **execution policy**: Windows PowerShell's setting for which scripts may run (Restricted by default on a Windows client); not a security boundary, and absent in effect on Linux.

**Plain words, no entry:** pipeline object types (`PSVirtualMachine`), splatting (not taught), hash table (said as "a list of name and value pairs in `@{ }`"), script block, WinRM (one sentence inside remoting), CIM and WMI (one sentence: Windows' management database that `Get-CimInstance` reads), the PowerShell Gallery, resource lock (one sentence, from the story and the build: "a lock on an Azure resource that refuses changes"), tag (already used without an entry by `csa.hw.domain-join` and the cli topic; Module 8 should own it: section 12).

**Left to neighbours:** profiles and credentials on disk for `az` (66); JSON's traps and `ConvertFrom-Json` against `jq` beyond one example (69); the Azure SDK for Python (68); running Pester and PSScriptAnalyzer on every pull request (72); Desired State Configuration (71 may name it beside Ansible; this topic doesn't teach it).

## 3. Skills

| Skill | What it covers |
| --- | --- |
| `objects-in-pipeline` | `Get-Member`, `Select-Object` (with `-First`, `-ExpandProperty`, calculated properties), `Where-Object`, `Sort-Object`, `Group-Object`, `Measure-Object`, `ForEach-Object`; `[pscustomobject]`; `Import-Csv`/`Export-Csv`, `ConvertFrom-Json`/`ConvertTo-Json`; format right (`Format-Table` makes formatting objects); `Write-Host` isn't output; comparison operators (`-eq` ignores case, `-contains` is for lists, `-like` and `-match`, a CSV value is a string). **Doing: the worked example, the write lab `write-missing-update`, the debug.** |
| `safe-scripts` | `param()`, `[Parameter(Mandatory)]`, types; `[CmdletBinding(SupportsShouldProcess)]` and `$PSCmdlet.ShouldProcess`; terminating and non-terminating errors, `$ErrorActionPreference`, `-ErrorAction`, `try`/`catch`/`throw`, `exit`; everything not captured is output (`[void]`, `Out-Null`); exit status of `pwsh -File`. **Doing: the fill-in, the build, the debug.** |
| `az-module` | `Connect-AzAccount -ServicePrincipal`, named contexts, `Select-AzContext`/`Set-AzContext` with and without `-Scope Process`, `-DefaultProfile`; `Get-AzVM` and its properties; `Update-AzTag` Merge against `New-AzTag`; `~/.Azure/keystore.cache`; the same Resource Manager as `az`. **Doing: the worked example, the fill-in, the build.** |
| `pester-tests` | `Describe`/`Context`/`It`, `BeforeAll`/`BeforeEach`, `Should -Be`/`-BeNullOrEmpty`/`-Throw`, `Mock -ModuleName`, `Should -Invoke`, a stand-in function for a command Linux lacks; what a good test catches. **Doing: the write lab `write-service-tests` (also a review lab).** |
| `windows-admin` | `Get-Service`, `Get-CimInstance` (WMI's successor), `Get-WinEvent`, the registry provider, `Get-HotFix`; `Invoke-Command` and remoting (WinRM, SSH); 5.1 against 7 (`-ComputerName` removed from `*-Service`, the WMI v1 cmdlets removed); execution policy; inventory exported to CSV and read centrally. **Recall plus the write lab `write-missing-update`; the optional on-your-PC list.** |
| `ps-or-bash` | a judgement: PowerShell for Windows estates, Azure, structured data, objects with types, `-WhatIf`; Bash for Linux hosts, text tools, tiny glue, start-up time, images where `pwsh` isn't installed (a 179 MB package); `az` with `--query` against Az. **Recall (scenario MCQs), the explain.** |

Six skills; each is taught (section 4), practised (section 7), proven (section 8) and has at least two come-back questions (section 9).

## 4. Lesson plan

About 4,300 words in three parts of about 30 minutes, cut at the `<Check>` items. Main resource: **PowerShell 101, "Chapter 4 - One-liners and the pipeline"** by Mike F. Robbins on Microsoft Learn (CC BY 4.0, copied with `tools/import_reading.py`: section 6), placed after part 1. It is Windows-flavoured (`Get-Service` throughout), which is the point: the learner reads real Windows administration while the labs run on Linux.

### `<Puzzle>` (first inside `<Intro>`)

> **question:** "A script exports a list of servers with `Get-AzVM | Format-Table Name, Location | Export-Csv servers.csv`. It runs without an error. What does the finance team find in the file?"
>
> **answer:** "Not server names. Columns with names like `ClassId2e4f51ef21dd47e99d3c952918aff9cd` and rows that say `Microsoft.PowerShell.Commands.Internal.Format...`. In PowerShell, every command hands the next one objects, not text, and `Format-Table` turns the servers into instructions for drawing a table on the screen. `Export-Csv` faithfully saved those instructions. The rule this lesson starts from: keep everything an object until the very end, and format last, if at all."

(39 words in the question; the answer 80. The columns were seen, tried, in the debug's pristine run.)

### Part 1 (about 30 minutes, 1,450 words): objects, not text

1. **What PowerShell is, and which one** (one paragraph): Windows PowerShell 5.1 built into every Windows since 2016, and PowerShell 7 (`pwsh`), which runs on Windows, Linux and macOS and is the one to write for; the lab runs 7.6, the long-term support release (supported to 14 November 2028, section 5). Why an architect needs it: Windows estates and Azure are run with it, and Microsoft's own documentation shows PowerShell beside `az` for most tasks.
2. **Verb-noun.** Cmdlets (`Get-Service`, `Stop-Process`), `Get-Command -Noun Service`, `Get-Help` (in the lab it shows syntax only: help files aren't installed offline, tried), approved verbs (`Get`, `Set`, `New`, `Remove`), parameters with `-Name value`, tab completion. Command aliases (`ls`, `dir`, `gci`) exist; scripts use full names.
3. **The object pipeline.** Bash's `ps aux | sort -k3 -nr | head -3` cuts text by column; `Get-Process | Sort-Object CPU -Descending | Select-Object -First 3 Name, Id, CPU` sorts by a property, whatever the column widths. `Get-Member` shows what an object holds (properties, methods, its type). What you see on the screen is a formatted view, not the object (Get-AzVM shows six columns of an object with dozens of properties).
4. **The everyday cmdlets:** `Where-Object` (filter left: ask the source for less when it can, `Get-AzVM -ResourceGroupName`), `Select-Object` (pick, `-First`, `-ExpandProperty`, a calculated property `@{n='Size'; e={$_.HardwareProfile.VmSize}}`), `Sort-Object`, `Group-Object`, `Measure-Object -Sum`, `ForEach-Object`. `$_` is "the object in the pipeline now".

`<Check item="mcq-what-get-member-shows" />`

5. **Comparison operators.** `-eq`, `-ne`, `-gt`, `-lt`, `-like` with wildcards, `-match` with a regular expression, `-contains`/`-in` for "is this value in the list". `-eq` ignores case (`-ceq` doesn't). `-contains` is about lists, not text: `'KB50344410','KB5036909' -contains 'KB5034441'` is `False`, and `-match 'KB5034441'` finds `KB50344410` (tried, section 5).

`<Check item="predict-contains-or-match" />`

6. **Format right.** `Format-Table` and `Format-List` make formatting objects for the screen; anything after them gets those, not your data (the puzzle). Keep `Format-*` last, or leave it off in a script. `Write-Host` writes to the screen only: nothing after it, and no file, gets it (tried: a script that "printed" with `Write-Host` passed nothing down the pipeline). A script's output is its objects.
7. **Data in and out.** `Import-Csv` gives one object per row, every value a string; `Export-Csv` writes objects' properties as columns; `ConvertFrom-Json` and `ConvertTo-Json -Depth`. **A CSV value is a string:** `'16' -gt 8` compares as text and is `False` (tried), so cast first, `[int]$_.Cores -gt 8`. Beside `jq` (Module 1): the same question as `ConvertFrom-Json | Where-Object`.

`<Check item="mcq-csv-number" />`

`<Resource index={0} />` sits here (PowerShell 101 chapter 4: filter left, the pipeline by value and by property name, which this lesson doesn't repeat).

### Part 2 (about 30 minutes, 1,450 words): scripts that are safe to leave running, and Azure

1. **A script file.** `.ps1`, `param()` first, `[Parameter(Mandatory)]`, a type (`[string]`, `[int]`, `[string[]]`); run as `pwsh -File script.ps1 -Name x` from Bash or cron, or `& ./script.ps1` from PowerShell. A shebang `#!/usr/bin/env pwsh` works on Linux. Functions in a script, the same `param()`.
2. **Everything not captured is output.** A function returns every value it doesn't capture, not only what follows `return`. `$list.Add($x)` on an `ArrayList` returns the new index, which joins the output (tried: a report's count doubled); `[void]`, `| Out-Null` or `$null =` swallow it.
3. **Two kinds of error.** A non-terminating error is reported (red text, `$Error`) and the command and script carry on; a terminating error stops them. `$ErrorActionPreference = 'Stop'` at the top, or `-ErrorAction Stop` on one command, makes every error stop the script: PowerShell's `set -e`. `try { } catch { }` handles one; `throw` raises one; `exit 1` sets the status. **Tried:** a script whose `Get-AzVM` failed with 403 carried on and `pwsh -File` ended with status 0; with `Stop`, status 1. Never `-ErrorAction SilentlyContinue` on a call whose failure matters.

`<Check item="mcq-silent-failure" />`

4. **`-WhatIf` for free.** `[CmdletBinding(SupportsShouldProcess)]` above `param()` gives a script `-WhatIf` and `-Confirm`; wrap each change in `if ($PSCmdlet.ShouldProcess($target, $action)) { ... }`, and cmdlets called inside also see `-WhatIf` (Update-AzTag printed "What if: Performing the operation..." and sent nothing, tried). A hand-made `[switch]$WhatIf` does nothing unless you check it yourself. Bash has no such convention; each tool has its own `--dry-run` or none.
5. **The Az module.** Az is many modules (`Az.Accounts` for sign-in, `Az.Compute`, `Az.Resources`...), installed with `Install-Module Az` from the PowerShell Gallery; the lab has three, pinned. It calls the same Resource Manager as `az` (one sentence back to topic 66), so the lab's stand-in serves both. Signing in a service principal: `Connect-AzAccount -ServicePrincipal -Credential (Get-Credential) -Tenant <id>`; in the lab `-Environment LabCloud`, said once like the cli topic's stand-in sentence.
6. **Contexts.** A sign-in saves an **Azure context** (account, tenant, subscription) in `~/.Azure/AzureRmContext.json`, and the **secret** in `~/.Azure/keystore.cache` in plain text (Az says so in a warning, tried). `Get-AzContext -ListAvailable`; `-ContextName tagger` names one; `Select-AzContext tagger` and `Set-AzContext -Subscription shop-prod` change **the default for every later session** of that user (tried), so a script uses `-Scope Process`, or passes `-DefaultProfile $ctx` to each cmdlet. This is the cli topic's rule (name the identity, never change a shared setting) in Az's words.

`<Check item="mcq-scope-process" />`

7. **VMs and tags.** `Get-AzVM` follows pages by itself; `.StorageProfile.OsDisk.OsType`, `.LicenseType` (`Windows_Server` when Azure Hybrid Benefit is on, from `csa.hw.windows-licensing`), `.HardwareProfile.VmSize`, `.Tags['owner']`. `Update-AzTag -ResourceId $vm.Id -Tag @{owner='web-team'} -Operation Merge` adds a tag and keeps the rest; `-Operation Replace` and `New-AzTag` replace every tag (tried: an `env` tag lost).

`<Check item="mcq-merge-or-replace" />`

### Part 3 (about 30 minutes, 1,400 words): testing, Windows estates, and PowerShell or Bash

1. **Pester.** The test framework every PowerShell project uses (Apache-2.0; version 6.3 in the lab). A test file `Name.Tests.ps1`: `BeforeAll { Import-Module ./Name.psm1 }`, `Describe 'Get-StoppedAutoService' { It 'finds...' { ... | Should -Be ... } }`, `Invoke-Pester`. The same idea as `assert` in Python Foundations.
2. **Mock.** `Mock Get-Service -ModuleName ServiceCheck { [pscustomobject]@{Name='Spooler'; Status='Stopped'; StartType='Automatic'} }` makes the module's `Get-Service` return made-up objects, and `Should -Invoke Get-Service -Times 2 -Exactly` checks the calls. On Linux there is no `Get-Service` to replace, so the test first defines a stand-in function (a stub, the Python track's word) and mocks that (tried: two tests pass on Linux for a Windows-only function). That is how a team tests its Windows scripts on a Linux build server.
3. **What a good test catches.** A test that only checks "it runs" passes a broken function; tests are worth what they would catch. (The write lab measures exactly this, with six broken copies.)

`<Check item="mcq-test-that-catches" />`

4. **Windows estates.** Services (`Get-Service`, `Restart-Service`), management data (`Get-CimInstance Win32_OperatingSystem`, the successor to `Get-WmiObject`), event logs (`Get-WinEvent -LogName System -MaxEvents 20`), the registry as a drive (`Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion'`), updates (`Get-HotFix`), Active Directory (`Get-ADUser`, the RSAT module; Module 2's labs did the same with `samba-tool`). Each shown with a short recorded output block, marked "recorded on Windows".
5. **Remoting.** `Invoke-Command -ComputerName app01, app02 -ScriptBlock { Get-Service Spooler }` runs on each server, in parallel, and the results come back as copies with a `PSComputerName` property (methods gone). WinRM on Windows (ports 5985/5986), SSH on Linux and between platforms (`-HostName`). PowerShell 7 removed `-ComputerName` from the service cmdlets to push everyone to `Invoke-Command` (section 5). Not tried: remoting into Windows (no Windows machine in a lab).
6. **Inventory at scale.** Each server exports (`Get-HotFix | Select-Object CSName, HotFixID, Description | Export-Csv`), one script reads every file (`Get-ChildItem *.csv | ForEach-Object { Import-Csv $_ }`): the write lab's shape.
7. **Execution policy.** Windows clients default to Restricted (no scripts), servers to RemoteSigned; `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` lets your own scripts run; on Linux it is Unrestricted and can't be changed. It is a safety catch against running a script by accident, not a security boundary (section 5).
8. **Try it on your own Windows (optional, not checked).** In Windows PowerShell, read-only, no administrator needed (each ran on the owner's PC, tried): `Get-Service | Where-Object Status -eq Stopped | Select-Object -First 5`, `Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Version, LastBootUpTime`, `Get-WinEvent -LogName System -MaxEvents 5`, `Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 3`, `Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion' | Select-Object ProductName, DisplayVersion`. Nothing here changes the machine. Don't run `Enable-PSRemoting` or `Set-ExecutionPolicy` on a work machine.

`<Check item="mcq-ps7-remote-services" />`

9. **PowerShell or Bash.** A table, each row a job and the better tool, with the reason: inventory of Windows servers (PowerShell: the data is objects, remoting exists); a Linux box's log (Bash: text, `grep`, everything is already a file); Azure changes with a preview (PowerShell: `-WhatIf`; or `az` with `--what-if` where it exists); a container image's entrypoint (Bash: no 179 MB runtime, starts in milliseconds against `pwsh`'s 0.2 s and Az's 7 s, tried); JSON from an API (either: `ConvertFrom-Json` or `jq`); a team that only knows one. Neither is "better"; the judgement is what the data and the machines are.

`<Story title="Azure DevOps deletes its own database server, 2023" source="https://status.dev.azure.com/_event/392143683" sourceTitle="Azure DevOps Outage in South Brazil" license="linked, not copied">`

Draft, 170 words, from the post-incident review read as text (`sources/ado-2023.txt`): Azure DevOps runs a job every day that deletes old snapshot databases its engineers make for investigations. In a large change that swapped one Azure management library for its successor, one line was wrong: the job's call to delete a database became a call to delete the database server that held it. The case was rare and the tests didn't reach it, and in the first ring of the rollout no snapshot was old enough for the job to act. In the next ring, on 24 May 2023, a snapshot in South Brazil was, and the job deleted the server and with it all seventeen production databases of that scale unit. The outage lasted from 12:10 to 22:31 UTC; no data was lost, but restoring took hours. Among the fixes: a test that runs the deletion against real Azure resources, and Azure Resource Manager locks on key resources, so that a mistaken delete is refused.

`</Story>` (placed after part 2's "VMs and tags", or after part 3's Pester; the writer chooses, the story serves both: a test that would have caught it, a lock that refuses a change, and a script whose scope was one level too wide.)

`<Check item="mcq-what-would-have-stopped-it" />`

### `<Figure>` ideas

1. **`objects-vs-text`** (new drawing): two rows. Top, Bash: `ps aux` → a block of text lines → `sort -k3` → `head` (labels: "columns by position"). Bottom, PowerShell: `Get-Process` → three small cards each with `Name`, `Id`, `CPU` → `Sort-Object CPU` → `Select-Object -First 3`, and a dashed box at the end, `Format-Table`, labelled "last, if at all". Readable at 390 px: two rows of three boxes, labels at least 11 px, the cards stack on a phone.

### `<Recap>`

One point per idea of the six-month core (section 1), in its words.

## 5. Verified facts

Each read as text on 2026-12-15 from the file named, or tried that day as stated.

**Versions, packages, licences**

1. **PowerShell 7.6.11**, released 2026-12-08 with 7.7.1 (`sources/ps-releases.json`, GitHub's releases API). 7.6 is the **LTS** release: "PowerShell 7.6 (LTS) 18-Mar-2026 14-Nov-2028 .NET 10.0"; 7.7 is a stable (non-LTS) release (`sources/ps-lifecycle.txt`; the page's text still says "The current LTS release is PowerShell 7.6.6", out of date against the releases list). The base uses `powershell_7.6.11-1.deb_amd64.deb` from the GitHub release, sha256 `dba28fb5352c8f4a305ef5bdcbfac321419adb11183197e8a33b5aaf0b75c6e2` (GitHub's published digest; matched on download, tried). Size 54,060,294 bytes; Installed-Size of the same family in Microsoft's apt repository about 174 MB (`sources/ms-noble-Packages.txt`, 7.6.5: 173,897 KB). Microsoft's apt repository for noble had `powershell` up to 7.7.0 and `powershell-lts` to 7.6.10 on the day (same file), so the GitHub `.deb` is the pin. Licence **MIT** (`sources/ps-license.txt`). Ubuntu 24.04 is supported "until ... 2029-05-31" (`sources/ps-lifecycle.txt`).
2. **Az.Accounts 5.5.5, Az.Compute 11.12.0, Az.Resources 10.2.3** (PowerShell Gallery, `sources/psg-*.xml`; the roll-up `Az` 17.1.0, published 2026-11-30, depends on exactly these: `sources/psg-az-17.1.0.xml`). Package sha256 (computed): Az.Accounts `53a3bef4...498f`, Az.Compute `32697724...6ea9`, Az.Resources `1f2f6b18...701c` (full values in `prototypes/base/modules.txt`). Licence: Microsoft's terms wrapping **Apache-2.0** (`sources/az-license.txt`, from `https://aka.ms/azps-license`).
3. **Pester 6.3.0** (2026-12-05), "PowerShellVersion: 5.1", Apache-2.0 (`sources/psg-pester-6.3.0.xml`, the repository's `LICENSE`); sha256 `cb60972a...a3a2`. **PSScriptAnalyzer 1.25.0**, MIT, sha256 `14e634c8...5d60` (in the base; not yet used by an item: section 12 Q6).
4. **The base layer** (`m6proto-ps-base`, Ubuntu 24.04, `nano less python3 curl unzip ca-certificates jq openssl dnsmasq-base procps inotify-tools`, PowerShell, the five modules, the stand-in): **930 MB** as Docker reports it; boot to ready **3 s** (tried: "ready at 3 s" in the seed log, including `Add-AzEnvironment`); 15 MiB idle; `pwsh -NoProfile -c 1` in **0.17 to 0.25 s**, the first `Get-AzVM` of a process in **7.0 to 7.9 s** (module loading; tried three times).
5. Windows 11 (the owner's) has **Windows PowerShell 5.1.26100** and **Pester 3.4.0** built in (tried); its execution policy there was `CurrentUser RemoteSigned`, the rest Undefined (tried).

**Language behaviour (all tried in pwsh 7.6.11 unless said)**

6. "format commands can't be piped to most other commands ... This is why you want to perform any formatting at the very end of the line (format right)" (`sources/psd-05-formatting-aliases-providers-comparison.md`). Tried: `Format-Table ... | Export-Csv` wrote the header `"ClassId2e4f51ef21dd47e99d3c952918aff9cd","formatEntryInfo","outOfBand","writeStream"`.
7. `$ErrorActionPreference`: "Determines how PowerShell responds to a non-terminating error, an error that doesn't stop the cmdlet processing"; "When set to **Stop**, it escalates non-terminating errors to script-terminating errors" (`sources/psd-about_Preference_Variables.md`). Tried: a 403 from `Get-AzVM` inside a script: without `Stop`, `pwsh -File` status 0 and the group's VMs silently missing; with `Stop`, status 1.
8. `ArrayList.Add` output: tried in the debug: a report of three VMs printed "6 Windows VMs without Hybrid Benefit" until `[void]` was added.
9. `'KB50344410','KB5036909' -contains 'KB5034441'` is `False`; `-match 'KB5034441'` returns `KB50344410` (tried in the write lab's wrong fix `substring-match`, which reported a server as patched).
10. `-WhatIf` propagation: with `[CmdletBinding(SupportsShouldProcess)]` on the script, `Update-AzTag` inside printed `What if: Performing the operation "Updating the entire set of tags with 'Merge' operation" on target "..."` and the stand-in logged no write (tried). The deep dive: `sources/psd-everything-about-shouldprocess.md`.
11. Execution policy: "the effective execution policy is **Restricted** for Windows clients and **RemoteSigned** for Windows Server"; "On non-Windows computers, the default execution policy is **Unrestricted** and can't be changed" (`sources/psd-about_Execution_Policies.md`).
12. PowerShell 7's service cmdlets: "In order to encourage the consistent use of PSRP, the `-ComputerName` parameter was removed from `*-Service` cmdlets. Use `Invoke-Command` to run the cmdlets on remote computers instead"; the WMI v1 cmdlets (`Get-WmiObject` and four more) "were removed from PowerShell", replaced by CimCmdlets (`sources/psd-differences-from-windows-powershell.md`; also `sources/psd-Get-Service.md`).
13. **Tried, every MCQ output shown as code** (pwsh 7.6.11 in the base image): `'16' -gt 8` is `False`; `Where-Object Cores -gt 8` on CSV rows of 4, 16 and 8 returns **none**, and `[int]$_.Cores -gt 8` returns the 16; the `ArrayList` function's `.Count` is `4` and its output `0,1,a,b`; `$ids -contains 'KB5034441'` is `False` and `[bool]($ids -match 'KB5034441')` is `True`; `@('a','B') -contains 'b'` is `True`, `-ccontains` `False`; `"Name: $vm.Name"` prints `Name: @{Name=web-01}.Name`; the first object out of `Format-Table` is a `FormatStartData`; `Get-ItemProperty HKLM:\...` on Linux: "Cannot find drive. A drive with the name 'HKLM' does not exist."; `Get-ExecutionPolicy` on Linux: `Unrestricted`.

**Az behaviour (tried against the stand-in)**

14. The secret warning, word for word: "The provided service principal secret or certificate password will be included in the 'keystore.cache' file found in the user profile ( /home/learner/.Azure ). Please ensure that this directory has appropriate protections." The file held `"keyStoreValue":"\"lab-secret-inventory-reader\""`, mode 600. `Get-AzContextAutosaveSetting`: `ContextDirectory /home/learner/.Azure`, `ContextFile AzureRmContext.json`, `CacheDirectory /home/learner/.local/share/.IdentityService`, `CacheFile msal.cache.cae`, `KeyStoreFile keystore.cache`. `AzureRmContext.json` starts with a UTF-8 byte-order mark (a check reading it uses `utf-8-sig`).
15. `Connect-AzAccount` with two subscriptions picks the first and warns "contains more than one active subscription. First one will be selected for further use"; `-Subscription shop-prod` avoids it.
16. `Set-AzContext -Subscription shop-sandbox` in one `pwsh` made the next `pwsh` start in `shop-sandbox`; with `-Scope Process` it didn't. A correct script (`Select-AzContext -Scope Process`, `Get-AzVM`, `Update-AzTag`) caused **no** write to `AzureRmContext.json` (inotify, tried); a script that switched and switched back caused four (tried). That count is what the build's `leaves-shell-alone` reads.
**Not verified against real Azure:** whether a reader with access to some resource groups only gets a filtered subscription-wide `GET .../virtualMachines` or a 403 (the stand-in filters; no item depends on it), and the exact `ScopeLocked` message wording (modelled on Azure's documented code).

**The incident:** section 4's story, `sources/ado-2023.txt` (from the status page's own JSON, author Eric Mattingly; the next steps quoted there include "We have created a new test for the snapshot deletion job which fully exercises the snapshot database delete scenario against real Azure resources" and "We are adding Azure Resource Manager Locks to key resources to prevent accidental deletion").

## 6. Resources

| # | Resource | Licence (read on the source) | Use |
| --- | --- | --- | --- |
| 0 | Microsoft Learn, PowerShell 101, "Chapter 4 - One-liners and the pipeline", `https://learn.microsoft.com/en-us/powershell/scripting/learn/ps101/04-pipelines` (source `reference/docs-conceptual/learn/ps101/04-pipelines.md` in `MicrosoftDocs/PowerShell-Docs`, `ms.date 01/08/2025`) | **CC BY 4.0**: the repository's `LICENSE.md` is "Attribution 4.0 International", code samples MIT (`LICENSE-CODE.md`) (`sources/psd-LICENSE.md`) | **copied** (`use: embed`), `tools/import_reading.py` (its `SITES` has `learn.microsoft.com`); about 2,520 words of prose (code blocks not counted, `sources/psd-04-pipelines.md`); the writer cuts at "Filter Left" or takes the whole chapter and counts |
| 1 | PowerShell 101, "Chapter 5 - Formatting, aliases, providers, comparison" (same repository) | CC BY 4.0 | linked, `optional: true` (format right, comparison operators) |
| 2 | "Everything you wanted to know about ShouldProcess" (Kevin Marquette, same repository, `learn/deep-dives/`) | CC BY 4.0 | linked, optional |
| 3 | "Differences between Windows PowerShell 5.1 and PowerShell 7.x" (same repository) | CC BY 4.0 | linked, optional |
| 4 | Pester's documentation, `https://pester.dev/docs/quick-start` | the site's licence not read | linked, optional; the writer checks before copying anything |

No video found that is current (PowerShell 7.6, Pester 6) and on topic (not searched deeply: section 13).

## 7. Practice ladder

Labs run on the automation base with the PowerShell layer (section 10) as **plain labs** whose first process is root's `lab-clouds`; the learner has no `sudo`. There is **no browser Python exercise** in this topic: PowerShell can't run in Pyodide, and a Python exercise would practise the wrong language. Every item below is a lab or a quick question.

### 7.1 `example-objects-and-azure` (worked example, plain lab), 20 minutes, no skills

Steps shown, each with its command and output: (1) `pwsh`; `Get-Process | Get-Member` (abridged), then `Get-Process | Sort-Object CPU -Descending | Select-Object -First 3 Name, Id, CPU` beside `ps aux --sort=-%cpu | head -4`; (2) `Import-Csv ~/inventory/app01.csv | Group-Object HotFixID | Measure-Object` and `Where-Object` on it; (3) `Connect-AzAccount -Environment LabCloud -ServicePrincipal ... -ContextName reader`, the warning, `Get-Content ~/.Azure/keystore.cache`: the secret on disk; (4) `Get-AzVM | Select-Object Name, ResourceGroupName, @{n='Os';e={$_.StorageProfile.OsDisk.OsType}}, LicenseType`; (5) the same with `Format-Table` last, then `Format-Table | Export-Csv` and the garbage it writes; (6) `Get-AzVM ... | ConvertTo-Json -Depth 2` beside `az vm list --query` (one line; `az` is in the shared base). **Checks** (two, folded): `signed-in-as-reader` (a context for `inventory-reader` exists), `listed-and-exported` (the stand-in logged a `GET .../virtualMachines` by the reader since boot, and `~/vms.csv` exists with a `Name` column). **Wrong fixes:** `skipped-sign-in.sh`, `format-table-export.sh`. **Not tried as written;** every command ran in the trials (`prototypes/try/`). Contract expected under 2 minutes.

### 7.2 Recall (one row each)

| Id | Kind | Skill | The idea | Answer | Mistakes |
| --- | --- | --- | --- | --- | --- |
| `mcq-what-get-member-shows` (placed, part 1) | mcq | `objects-in-pipeline` | `Get-AzVM | Get-Member` lists what | the object's type, its properties and methods | "the columns you see on screen"; "the VMs' names"; "the command's parameters" |
| `predict-contains-or-match` (placed) | mcq, shows code | `objects-in-pipeline` | `$ids = 'KB50344410','KB5036909'`; `$ids -contains 'KB5034441'`; `[bool]($ids -match 'KB5034441')` prints | `False`, `True` | `True True`; `False False`; an error (`-contains` on text) |
| `mcq-csv-number` (placed) | mcq | `objects-in-pipeline` | rows from `Import-Csv` with `Cores` 4, 16, 8: `Where-Object Cores -gt 8` returns | none of them (`'16' -gt '8'` compares text) | the 16; 16 and 8; an error |
| `typed-get-member` | typed, `kind: command`, `case: insensitive` | `objects-in-pipeline` | the cmdlet that lists an object's properties and methods | `Get-Member` (answers `Get-Member`, `gm`) | `Get-Help` ("help about a command, not an object"), `Select-Object` ("picks properties; doesn't list them") |
| `typed-format-right` | typed, `kind: text` | `objects-in-pipeline` | "Where in a pipeline does `Format-Table` belong?" one word | `last` (answers `last`, `at the end`, `the end`) | `first` ("anything after it gets formatting objects") |
| `parsons-stopped-auto` | parsons | `objects-in-pipeline` | lines of `Import-Csv services.csv | Where-Object { ... } | Sort-Object Name | Select-Object -ExpandProperty Name` to print stopped automatic services by name, one decoy (`Format-Table Name |` before `Sort-Object`) | the one order | **not validator-run**: the validator's Parsons runs Python only (section 10.3); make it an MCQ "which order" if the validator can't learn PowerShell |
| `mcq-silent-failure` (placed, part 2) | mcq | `safe-scripts` | a nightly script's `Get-AzVM -ResourceGroupName legacy` gets 403; no `ErrorAction` set; what does `pwsh -File` end with | status 0, the rest of the report written without that group | status 1; the script stops at that line; PowerShell retries |
| `mcq-arraylist-output` | mcq, shows code | `safe-scripts` | `function f { $l = [Collections.ArrayList]::new(); $l.Add('a'); $l.Add('b'); return $l }; (f).Count` | `4` | `2`; `1`; an error |
| `typed-stop-preference` | typed, `kind: command`, `case: insensitive` | `safe-scripts` | the line at the top of a script that makes every error stop it | `$ErrorActionPreference = 'Stop'` (spellings with double quotes, no spaces) | `Set-StrictMode -Version Latest` ("catches mistakes in the code, not failed commands"), `$ErrorActionPreference = 'SilentlyContinue'` |
| `mcq-whatif-attribute` | mcq | `safe-scripts` | what gives a script a working `-WhatIf` | `[CmdletBinding(SupportsShouldProcess)]` and `ShouldProcess` around each change | `param([switch]$WhatIf)` alone; `$WhatIfPreference = $true` at the top; `-WhatIf` works on every script |
| `mcq-scope-process` (placed) | mcq | `az-module` | a nightly script starts with `Set-AzContext -Subscription shop-prod`; tomorrow a colleague's `pwsh` session | starts in shop-prod: the default was changed for that user | only the script's session changed; nothing changed (contexts aren't saved); Az asks which one |
| `mcq-where-az-secret` | mcq | `az-module` | after `Connect-AzAccount -ServicePrincipal`, where is the secret | `~/.Azure/keystore.cache`, plain text | `AzureRmContext.json`; nowhere, only a token; an encrypted Windows store on Linux too |
| `mcq-merge-or-replace` (placed) | mcq | `az-module` | a VM tagged `env=prod`; which adds `owner=web` and keeps `env` | `Update-AzTag -ResourceId $id -Tag @{owner='web'} -Operation Merge` | `New-AzTag -ResourceId $id -Tag @{owner='web'}`; `-Operation Replace`; `Set-AzResource -Tag @{owner='web'}` (also replaces) |
| `typed-connect-cmdlet` | typed, `kind: command`, `case: insensitive` | `az-module` | the cmdlet that signs PowerShell in to Azure | `Connect-AzAccount` (also `Login-AzAccount`, its alias) | `az login` ("the Azure CLI's, not Az PowerShell's"), `Connect-AzureAD` ("the retired AzureAD module") |
| `mcq-test-that-catches` (placed, part 3) | mcq | `pester-tests` | which `It` would fail if a colleague's change made the function return running services too | one whose mock returns a running automatic service and checks the names returned | `{ Get-StoppedAutoService } | Should -Not -Throw`; checks the function exists; checks `Get-Service` was called |
| `mcq-mock-on-linux` | mcq | `pester-tests` | `Mock Get-Service` fails on Linux with "Could not find Command Get-Service": why, and the fix | Linux PowerShell has no `Get-Service`; define a stand-in function first, then mock it | Pester can't run on Linux; add `-ModuleName`; install the Windows compatibility module |
| `typed-mock-keyword` | typed, `kind: command`, `case: insensitive` | `pester-tests` | the Pester command that replaces a real command during a test | `Mock` | `Should` ("checks a value"), `BeforeAll` ("runs set-up") |
| `mcq-ps7-remote-services` (placed) | mcq | `windows-admin` | in PowerShell 7, the stopped services on `app01` | `Invoke-Command -ComputerName app01 { Get-Service | Where-Object Status -eq 'Stopped' }` | `Get-Service -ComputerName app01` (removed in 7); `Get-WmiObject` (removed); `Enter-PSSession` in a script |
| `typed-cim-cmdlet` | typed, `kind: command`, `case: insensitive` | `windows-admin` | the PowerShell 7 cmdlet that reads WMI classes such as `Win32_OperatingSystem` | `Get-CimInstance` | `Get-WmiObject` ("removed from PowerShell 7"), `Get-ItemProperty` ("reads the registry") |
| `mcq-registry-on-linux` | mcq | `windows-admin` | `Get-ItemProperty HKLM:\Software\...` in pwsh on Linux | fails: no registry provider on Linux | works the same; returns nothing; asks for administrator rights |
| `mcq-execution-policy` | mcq | `windows-admin` | a new Windows 11 laptop, a script you wrote: what happens and the usual fix | refused under Restricted; `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` | it runs; only administrators can run scripts; `Unblock-File` on your own file |
| `mcq-ps-or-bash-entrypoint` | mcq | `ps-or-bash` | a container's start-up script that waits for a port and starts a program | Bash: already in the image, starts instantly; `pwsh` adds a 174 MB runtime | PowerShell, because `Test-Connection`; PowerShell, because objects; Python |
| `mcq-ps-or-bash-inventory` | mcq | `ps-or-bash` | weekly list of 200 Windows servers' stopped automatic services | PowerShell with `Invoke-Command` (objects back from every server, in parallel) | Bash over SSH with `grep`; a Bash loop calling `sc.exe`; copying event logs by hand |
| `mcq-what-would-have-stopped-it` (placed, after the story) | mcq | `ps-or-bash` (also `pester-tests`) | which would have stopped the 2023 deletion before it reached customers | a test of the deletion against a real (or stand-in) server, or a lock on the server | a faster rollout; Bash instead of C#; turning off the job's logs |

### 7.3 `fill-sign-in-and-tag` (fill-in, plain lab), 20 minutes, skills `az-module`, `safe-scripts`

**Scenery:** `~/bin/Add-EnvTag.ps1` with five gaps (`...`): the attribute line (`[CmdletBinding(...)]`), `$ErrorActionPreference = ...`, `Select-AzContext -Name tagger -Scope ...`, the filter (`$_.Tags['env']` missing), `-Operation ...`. The tagger is already signed in as context `tagger` (first boot). **Prompt:** the script adds `env=prod` to every shop-prod VM without an `env` tag, keeps other tags, supports `-WhatIf`, stops on an error, and leaves the shell's default alone. **Checks:** `env-tags-right` (fresh estate, run, state compared), `whatif-and-default` (a `-WhatIf` run sends no write; inotify sees no context write). **The marker trap** (Module 5): the checks never grep for `...`; they run the script. A gap where a value stands (`-Scope ...`) is legal PowerShell that fails at run time, not a parse error; the prompt says which gaps stop the script parsing and which don't (the README's fill-in rule), and the writer runs the starter. **Wrong fixes:** `replace-operation.sh`, `no-process-scope.sh`. **Not tried** (built from the build's checks, which were).

### 7.4 `write-missing-update` (write, plain lab), 15 minutes, skills `objects-in-pipeline`, `windows-admin`

**Why a lab:** PowerShell needs a container. **Scenery:** `~/inventory/*.csv`, one per Windows server, as `Get-HotFix | Select-Object CSName, HotFixID, Description | Export-Csv` writes them on Windows PowerShell 5.1 (quoted, CRLF), made by `inventory.py SEED DIR KB` (`prototypes/write-missing-update/inventory.py`); five to eight servers; one server always has `KB50344410` but not `KB5034441`. **Prompt:** "Write `~/bin/Find-MissingUpdate.ps1`. Given `-HotFixId` (required), it outputs one object for each server whose inventory doesn't list exactly that update, with the server's name in a property `ComputerName`, in name order. It must work for any update and for the inventory as it is when it runs." **Check** `finds-missing` (one, two runs): regenerates the inventory from a fresh seed for `KB5034441` (the near-name trap) and then `KB5036909`, runs the script as the learner with `6>$null` (Write-Host's stream dropped) piped into `ForEach-Object { "OUT:" + $_.ComputerName }`, compares the `OUT:` lines in order; restores the seed-`shop` inventory after. **Wrong fixes** (each `# fails: finds-missing`): `substring-match` (`-match` finds `KB50344410`), `format-table`, `strings` (outputs names, not objects), `write-host`, `reverse-order`, `fixed-kb`. **Tried:** pristine fails, the solution passes (2 s), each of the six fails. **Found by trying:** `write-host` passed the first version of the check, because `pwsh -Command` sends the host's text to stdout too; the check now drops stream 6 and reads only pipeline output marked `OUT:`. Contract not run whole (expect under 90 s: boot 3 s, check 2 s).

### 7.5 `write-service-tests` (write, plain lab), 20 minutes, skill `pester-tests` (and `windows-admin`)

**Why a lab:** Pester needs PowerShell. **Scenery:** `~/shop/ServiceCheck.psm1` with `Get-StoppedAutoService [-Exclude <wildcards>]`: the automatic services on this Windows server that aren't running, as objects (Name, Status, StartType), leaving out any whose name matches `-Exclude`. It calls `Get-Service`, which Linux doesn't have. **Prompt:** "Write `~/shop/ServiceCheck.Tests.ps1`: Pester tests that pass on this Linux machine without asking Windows for anything, and that would fail if a colleague broke the function. You will be told how many broken copies your tests let through." **Checks** (`prototypes/write-service-tests/checks/`):

| Id | What it does | The shortcut it refuses |
| --- | --- | --- |
| `tests-pass` | copies the learner's test file beside the **check's own copy** of the module (so editing the module doesn't help) into a fresh folder; `Invoke-Pester` as the learner; at least three tests, all pass | tests that call the real `Get-Service` (`no-mock`), no stand-in function (`no-stub`) |
| `tests-catch-mistakes` | first the same run must pass (else "not yet: your tests don't all pass..."); then the test file beside each of six **mutants** (`manual-too`, `running-too`, `first-only`, `exclude-ignored`, `exclude-exact`, `names-only`), each must give at least one failure; prints how many mutants survived | tests that test nothing (`tests-nothing`: "runs", "has a parameter"), a test file with its own pasted copy of the function (`own-copy`), no test of `-Exclude` (`no-exclude-test`) |

**Tried:** the reference tests pass (7 s) and catch all six (31 to 39 s); `no-exclude-test` lets 2 mutants through, `tests-nothing` and `own-copy` all 6; `no-mock` and `no-stub` fail `tests-pass` (3 of 3 tests fail). **Found by trying:** the first `tests-catch-mistakes` passed a suite that failed everywhere (every mutant "caught"); it now requires the suite to pass on the real module first. Messages say how many mutants survive, never which: that is practice feedback, and naming the mutant would hand over the test. The mutants live root-owned under `/usr/local/lib/lab/mutants/`, readable (a learner reading them learns what to test, which is the lesson; it is a practice item). Wrong fixes in the prototype read a hidden reference file for brevity; the writer makes each self-contained. Contract not run whole (expect about 2.5 minutes: the mutant check is 35 s and runs in four places).

### 7.6 Ladder order for `topic.yaml`

`example-objects-and-azure`, `mcq-what-get-member-shows`, `predict-contains-or-match`, `mcq-csv-number`, `typed-get-member`, `typed-format-right`, `write-missing-update`, `mcq-silent-failure`, `mcq-arraylist-output`, `typed-stop-preference`, `mcq-whatif-attribute`, `mcq-scope-process`, `mcq-merge-or-replace`, `typed-connect-cmdlet`, `fill-sign-in-and-tag`, `mcq-test-that-catches`, `mcq-mock-on-linux`, `write-service-tests`, `mcq-ps7-remote-services`, `mcq-what-would-have-stopped-it`. Review-only: `mcq-where-az-secret`, `typed-mock-keyword`, `typed-cim-cmdlet`, `mcq-registry-on-linux`, `mcq-execution-policy`, `mcq-ps-or-bash-entrypoint`, `mcq-ps-or-bash-inventory`, `parsons-stopped-auto` (if the validator can run it).

Placed checks: eight (`mcq-what-get-member-shows`, `predict-contains-or-match`, `mcq-csv-number`, `mcq-silent-failure`, `mcq-scope-process`, `mcq-merge-or-replace`, `mcq-test-that-catches`, `mcq-ps7-remote-services`) plus the story's, nine: **one over the rule's eight**. Drop `mcq-merge-or-replace` from placement (it stays on the ladder). Each placed question's wording is its own: none repeats the paragraph's example (the paragraph's `-contains` example uses `KB5034441`; the item may keep it only if the paragraph's example is changed to other IDs: the writer changes the paragraph).

## 8. Proofs

### 8.1 Build: `build-owner-tags` (plain lab), 45 minutes, skills `az-module`, `safe-scripts`, `objects-in-pipeline`

**Story and prompt** (what must be true; never the cmdlet or the parameter). Finance wants every production VM to carry an `owner` tag. The platform team's `~/handover/owners.csv` says which team owns each resource group of subscription `shop-prod`, and `~/handover/tagger.txt` holds the tenant, client ID and secret of the **tagger** app, which may read every VM and change tags and nothing else. This shell is signed in to Azure as the read-only **reader** app, and the nightly reports that run as this user rely on that.

1. Make the tagger app's sign-in available to scripts you run as this user, without changing which identity this shell uses by default.
2. Write `~/bin/Set-OwnerTag.ps1`. For every VM in `shop-prod` that has no `owner` tag, it adds `owner` with its resource group's team from `owners.csv`, keeping every other tag the VM has; it leaves VMs that already have an owner alone; for each VM it tags it outputs one object with the properties `Name`, `ResourceGroup` and `Owner`.
3. It runs as the tagger app in `shop-prod` whatever identity or subscription the session that runs it is using, and running it doesn't change which identity or subscription a later session starts with.
4. Run with `-WhatIf`, it changes nothing and says what it would do. If Azure refuses any change, it stops at once and ends with a status that isn't 0.
5. It holds no secret, and doesn't read one from a file. The estate changes every week; the script must not.

**Checks** (`prototypes/build-owner-tags/checks/`; three after folding):

| Id | What it does | The shortcut it refuses |
| --- | --- | --- |
| `leaves-shell-alone` | Az's saved default (read from `AzureRmContext.json` by `ctx-default.py`, no `pwsh` start-up) is the reader; then the script runs while `inotifywait` (as the learner) watches `~/.Azure`, and a sentinel file written after the run marks the end of the events, so the count is an answer, not a race: **zero writes to `AzureRmContext.json`**; the default is still the reader afterwards | the tagger left as the default after sign-in (`tagger-left-default`); a script that selects the tagger without `-Scope Process` and switches back at the end (`switch-in-script`: four writes counted) |
| `tags-right` | refuses a script containing `lab-secret`, `AsPlainText`, `ConvertTo-SecureString` or `keystore`; `lab-estate week<N>` (the estate moves on; every seed from 2 to 41 has 6 to 12 VMs to tag, at least 4 with other tags, at least 3 already owned: computed); moves `~/handover/tagger.txt` out of reach for the run; runs the script in one `pwsh` session that has first selected the reader in `shop-sandbox` with `-Scope Process`, piping its output to `ConvertTo-Json`; `owner-truth.py` compares the estate's tags (each VM: old tags plus the owner where due), the number of write requests (exactly one per VM tagged), and the printed objects; on failure says which of "objects", "tags", "writes" differ | the default context used, so sandbox is read (`default-context`); `-Operation Replace` (`replace-tags`); every VM tagged again (`tags-everything`: right tags, too many writes); `Write-Host` lines for objects (`format-table-output`); a secret written in the script (`secret-in-script`); a VM list typed in (`hardcoded-vms`, dropped as a repeat of `default-context`'s refusal) |
| `safe-to-run` | (a) fresh estate, `-WhatIf` run: status 0, no write logged, the estate's hash unchanged; (b) fresh estate, a read-only lock (`/var/lib/lab/locked`) on the first VM in Resource Manager's order that needs an owner, run: the stand-in refused it (`REFUSED ... ScopeLocked`), the status isn't 0, and **no write request after the refusal** | a hand-made `[switch]$WhatIf` that isn't honoured (`whatif-ignored`); no `Stop`, so the script carries on and ends 0 (`keeps-going`) |

**Solution** (`solution.sh`): sign in the tagger with `Connect-AzAccount ... -ContextName tagger -Subscription shop-prod` then `Select-AzContext -Name reader`; the script: `[CmdletBinding(SupportsShouldProcess)]`, `$ErrorActionPreference = 'Stop'`, `Select-AzContext -Name tagger -Scope Process`, `Set-AzContext -Subscription shop-prod -Scope Process`, a hash table from `Import-Csv owners.csv`, `Get-AzVM | Where-Object { -not $_.Tags['owner'] -and $owners.ContainsKey($_.ResourceGroupName) } | ForEach-Object { if ($PSCmdlet.ShouldProcess(...)) { Update-AzTag ... -Operation Merge | Out-Null; [pscustomobject]@{...} } }`. Other correct answers pass: `-DefaultProfile $ctx` on each cmdlet; any name for the tagger's context (no check names it); `-Operation Replace` with the old tags plus the owner (end state and write count right).

**Wrong fixes** (nine in the final run; each `# fails: CHECK-ID`): `tagger-left-default`, `switch-in-script`, `default-context`, `replace-tags`, `tags-everything`, `format-table-output`, `secret-in-script`, `whatif-ignored`, `keeps-going`. **Drop first if CI time is short:** `format-table-output` (the write lab refuses the same mistake), then `tags-everything`. Never drop `switch-in-script`, `keeps-going` or `whatif-ignored`: each is the only refusal of a rule the prompt states.

**Tried: the whole contract holds, twice.** Run 1 with five unfolded checks and ten wrong fixes (`contract-run1.txt`): pristine fails all five, the solution passes all five and again after `docker restart`, each passes alone on a solved lab, each of the ten wrong fixes fails its named check by its answer; **750 s** on the PC, far over the 5-minute cap (each check started `pwsh` and Az two or three times, 7 to 8 s each). Run 2 (`contract-final.txt`), after folding to three checks, reading the default context from the file instead of `pwsh`, and setting the session's context inside the one `pwsh` that runs the script: **the contract holds again** (pristine fails all three; the solution passes, and again after `docker restart`; each check passes alone on a solved lab; all nine wrong fixes fail their named checks by their answers) in **653 s**, but run beside the debug's contract and four other designers' containers, so slower than alone. Per step in that run: checks 0 to 28 s (`leaves-shell-alone` 15 to 20, `tags-right` 14 to 16, `safe-to-run` 23 to 28), the solution 11 s, a fresh container's boot 3 to 5 s. **Still over the 5-minute cap.** To get under it: keep six wrong fixes (drop `format-table-output`, `tags-everything`, `tagger-left-default`: the last because `leaves-shell-alone` refuses it in 0 s on the pristine-plus-setup state, and the writer can fold that refusal into the restart trial's first check), which takes off about 90 s; and ask `labcheck` (Module 5's author note) to apply a wrong fix to the solved container's snapshot instead of a fresh boot plus sign-in. Measured alone this needs a rerun (section 13).

**Attacks considered and not refused:** a script that reads the tagger's secret from `keystore.cache` by another name (`Get-Content ~/.Azure/k*`) passes the grep but holds no secret in its text and is still "reading one from a file"; the check could move `keystore.cache` away, but Az needs it to renew the tagger's token, so that would fail every correct script too. The lesson calls it what it is. A script that sets `$env:AZURE_...` variables: Az PowerShell doesn't read them for sign-in (not tried).

### 8.2 Debug: `debug-licence-report` (plain lab), 35 minutes, skills `objects-in-pipeline`, `safe-scripts`

**Prompt** (purpose, symptoms, count, rules; never what or where). Every part described: this shell is signed in as the read-only reader app (the default) and the job runs as it. A colleague's `~/bin/Get-LicenceReport.ps1` runs every night (`pwsh -File ~/bin/Get-LicenceReport.ps1`) and writes `~/reports/hybrid-benefit.csv`: one row, with the columns `Name`, `ResourceGroup` and `Size`, for each Windows VM in the resource groups listed in `~/reports/groups.txt` that doesn't use Azure Hybrid Benefit, which the finance team uses to count the licences they'd need (`csa.hw.windows-licensing`). Its last line of output says how many there are: `3 Windows VMs without Hybrid Benefit`. Since it was added:

- the finance team can't use the CSV: its column names are long strings of letters and numbers;
- the count in the job's log is higher than the number of VMs the finance team counts in the portal (count them yourself with `Get-AzVM`);
- last week the reader lost access to one listed group by mistake, and the job ended with status 0 every night, the group's VMs missing from the report without a word.

There are **three faults**. Rules: the job runs as the reader app; don't change `groups.txt`, the sign-in or the column names; a group the job can't read must make the job end with a status that isn't 0; the report must be right for any estate.

**Faults** (`first-boot.sh`): (1) `Format-Table ... | Export-Csv` (tried: the header `ClassId2e4f51ef...`); (2) `$found.Add($vm)` in the function, whose indexes join the output (tried: "6 Windows VMs without Hybrid Benefit" for 3; after fault 1 is fixed, blank rows in the CSV); (3) `Get-AzVM -ResourceGroupName $group -ErrorAction SilentlyContinue` (tried: status 0 with an unreadable group).

**Checks** (`prototypes/debug-licence-report/checks/`):

| Id | What it does | The shortcut it refuses |
| --- | --- | --- |
| `report-right` | `lab-estate night<N>`, `groups.txt` written as given, the old CSV removed; runs the job as the learner; `licence-truth.py` compares the CSV's rows (as a set of Name, ResourceGroup, Size) and the last output line with the estate; status must be 0; on failure says "the CSV", "the count" or both | fault 1 or 2 left (`csv-left`, `pollution-left`); `Out-String` into the file (`out-string-csv`); a CSV and a line typed in from tonight (`hardcoded`); `exit 1` at the end to pass the next check (`exit-always-1`) |
| `fails-when-unreadable` | `groups.txt` with `shop-legacy` (which the reader can't read) between the two; runs the job; status must not be 0, **and the stand-in's log since the start must show a `GET` by `inventory-reader` for `shop-legacy`** (the group was really asked for, as the reader); restores `groups.txt` | fault 3 left (`silence-left`); `try`/`catch` that warns and carries on (`catch-and-continue`); the job switched to the tagger app, which can read the group (`tagger-context`) |

**Solution** (`solution.sh`, as `sed` for replay; the learner uses `nano`): `-ErrorAction Stop`; `[void] $found.Add($vm)`; `Select-Object` for `Format-Table`.

**Wrong fixes** (eight): `csv-left`, `pollution-left`, `out-string-csv`, `hardcoded`, `exit-always-1`, `silence-left`, `catch-and-continue`, `tagger-context`. **Drop first:** `out-string-csv` (same check, same kind of miss as `csv-left`), then `hardcoded` (any estate change refuses it). **Tried: the whole contract holds** (`contract-run1.txt`): pristine fails both checks with the symptoms above; the solution passes both, and again after `docker restart`; each passes alone on a solved lab; each of the eight wrong fixes fails its named check by its answer. **390 s** beside the build's contract and other designers' containers (checks 9 to 13 s each). Dropping `out-string-csv` and `hardcoded` brings it to about 5 minutes under that load, less alone.

### 8.3 Explain

**Prompt.** "A colleague who writes Bash every day has to take over a set of PowerShell scripts that manage the company's Windows servers and its Azure subscription. Explain, in your own words: what it means that PowerShell passes objects rather than text, with one mistake that comes from forgetting it; how you make a script stop when something fails and show what it would change before it changes anything; how a script signed in to Azure should choose its identity and subscription without affecting anyone else, and where Az keeps secrets; how you would test a script that manages Windows services when your build server runs Linux; and which jobs you'd keep in Bash and which you'd write in PowerShell, with a reason for each."

| Id | Required | Description |
| --- | --- | --- |
| `objects` | yes | properties and types travel down the pipeline; `Get-Member`; format last, `Write-Host` isn't output, or a CSV value is a string |
| `safety` | yes | `$ErrorActionPreference = 'Stop'` or `-ErrorAction Stop`, `try`/`catch`, exit status; `SupportsShouldProcess` and `-WhatIf` |
| `azure` | yes | named contexts; `-Scope Process` or `-DefaultProfile`; the default changes for later sessions otherwise; `keystore.cache` holds a service principal's secret |
| `testing` | yes | Pester with `Mock`, a stand-in for a Windows-only command; tests that would catch a real mistake |
| `choice` | yes | at least one job for each, with a reason tied to the data, the machines or start-up and image size |
| `windows` | no | `Invoke-Command` for many servers; 5.1 against 7; CIM, event logs, registry named |

## 9. Review pool

- `objects-in-pipeline`: `typed-get-member`, `typed-format-right`, `predict-contains-or-match`, `mcq-csv-number`, `write-missing-update` (lab).
- `safe-scripts`: `typed-stop-preference`, `mcq-arraylist-output`, `mcq-whatif-attribute`, `mcq-silent-failure`.
- `az-module`: `mcq-where-az-secret`, `mcq-scope-process`, `typed-connect-cmdlet`, `mcq-merge-or-replace`.
- `pester-tests`: `typed-mock-keyword`, `mcq-mock-on-linux`, `mcq-test-that-catches`, `write-service-tests` (lab).
- `windows-admin`: `typed-cim-cmdlet`, `mcq-registry-on-linux`, `mcq-execution-policy`, `mcq-ps7-remote-services`.
- `ps-or-bash`: `mcq-ps-or-bash-entrypoint`, `mcq-ps-or-bash-inventory`, `mcq-what-would-have-stopped-it`.

`review_labs`: `write-missing-update` (15 minutes) and `write-service-tests` (20). No estimates: the topic has no calculation skill (the start-up times are facts, not sums).

## 10. Platform work needed first

### 10.1 What the automation base needs for this topic

**A layer on the cli brief's `lab-base-auto`, not a base of its own.** Everything below was tried in a standalone image only because the shared base doesn't exist yet; on the shared base, drop the duplicated parts (dnsmasq, the CA, `fakearm.py`).

| Part | Version, source, pin | Licence | Size | Running |
| --- | --- | --- | --- | --- |
| PowerShell | 7.6.11 (LTS), `powershell_7.6.11-1.deb_amd64.deb` from the GitHub release, sha256 `dba28fb5...c6e2` | MIT | about 180 MB installed (the layer; the image grew from about 150 MB of Ubuntu and tools to 930 MB with everything below) | 0.2 s to start; 120 MB resident in a session (tried, `Get-Process`) |
| Az.Accounts, Az.Compute, Az.Resources | 5.5.5, 11.12.0, 10.2.3; nupkg from `https://www.powershellgallery.com/api/v2/package/<name>/<version>`, sha256 each (`prototypes/base/modules.txt`), unzipped into `/usr/local/share/powershell/Modules/<name>/<version>/` with the NuGet files removed | Apache-2.0 under Microsoft's terms | 20 MB packed | first Az call of a process 7 to 8 s |
| Pester | 6.3.0, the same way | Apache-2.0 | 0.5 MB | a test run 1 to 2 s |
| PSScriptAnalyzer | 1.25.0 | MIT | 15 MB | (not used yet; section 12 Q6, and 72's) |
| `inotify-tools` | Ubuntu 24.04's archive | GPL-2.0 | under 1 MB | the build's `leaves-shell-alone` |
| Environment | `POWERSHELL_TELEMETRY_OPTOUT=1`, `POWERSHELL_UPDATECHECK=Off`; at first boot, as the learner, `Add-AzEnvironment -Name LabCloud -ARMEndpoint https://arm.lab.test/` and `Update-AzConfig -DisplayBreakingChangeWarning $false -EnableDataCollection $false -EnableLoginByWam $false -LoginExperienceV2 Off -Scope CurrentUser` (prints one warning about WAM; harmless) | | | |

**Changes to the cli brief's `fakearm.py`** (all in `prototypes/base/files/fakearm.py`, which keeps the cli's paths and shapes; the two should be merged into one by the base designer):

- **Apps with roles:** `inventory-reader` reads; `shop-tagger` reads and writes tags; any other client ID is refused at sign-in. A per-role list of groups it may not read (`shop-legacy` for the reader), answered with Azure's `AuthorizationFailed` 403 wording.
- **Tag writes:** `PATCH` (Merge, Replace, Delete) and `PUT` on `{resourceId}/providers/Microsoft.Resources/tags/default`, and `GET` of it; everything else that writes is 403 "This lab changes tags only".
- **A read-only lock**, `/var/lib/lab/locked` (VM names), answered with 409 `ScopeLocked`, logged as `REFUSED`.
- **VMs in the shape `Get-AzVM` reads:** `storageProfile` (`imageReference`, `osDisk.osType`), `osProfile`, `networkProfile`, `licenseType` on some Windows VMs (`files/estate.py`). The cli's `estate.py` writes a thinner VM; the merged estate should write this shape for both topics (az prints it too).
- **Single VM `GET`**, `/subscriptions` and `/tenants` with the fields Az reads, `ThreadingHTTPServer` (Az opens parallel connections), `HTTP/1.1`.
- **The log** names the method, the app (`appid` from the token), the user agent, the path, and the body of a write.
- `lab-estate SEED` (a new estate in place; clears locks) and `lab-ready`; the estate is seeded only at first boot (`[ -e arm.json ] ||`), so a restart keeps the learner's tag changes.

Rules this topic adds to the base's README: **a check that runs a learner's PowerShell starts `pwsh` once** (each start with Az costs 7 to 8 s; set the session's context inside the same command); **read Az's saved default from `~/.Azure/AzureRmContext.json`** (`utf-8-sig`) rather than starting `pwsh`; **count writes with inotify and a sentinel**, never by file times; **capture pipeline output, not the host's**: `pwsh -Command '& script 6>$null | ForEach-Object { "OUT:" + ... }'`, since `Write-Host` text reaches stdout too.

### 10.2 Pyodide

Nothing: the topic has no browser Python exercise. **PowerShell can't run in the browser** (no WebAssembly build of PowerShell or .NET's runtime is in use by the app; not investigated further).

### 10.3 The validator and the app

- **Typed items** with `kind: command` and `case: insensitive` for cmdlets already exist (the README names PowerShell). Check that `$ErrorActionPreference = 'Stop'` survives the typed-answer normaliser's quote rule ("quotes round it don't count" is for `kind: text`; for `kind: command` the writer lists the double-quote spelling as a second answer).
- **No `predict_shell` for PowerShell:** the validator runs `predict_shell` in bash; a PowerShell prediction is an MCQ with the code shown, and the writer pins each shown output by running it in the lab image (the base has `pwsh`). Same for the Parsons item: ADR-0016's validator runs Python, so `parsons-stopped-auto` is either dropped to an MCQ or waits for a validator change (section 12 Q3).
- **Code blocks:** lessons use ` ```powershell ` fences (`csa.hw.domain-join` already does).
- **CI:** labs run in the container; the runner's own `pwsh` (GitHub's images have one) is never used. Not tried on a runner: `pwsh` and .NET under the runner's AppArmor (not in the list the README gives), inotify inside a container on a runner, Az's 7 to 8 s first call on a runner.

## 11. Cost and time

| Part | Minutes (learner) |
| --- | --- |
| Lesson part 1, three placed checks | 30 |
| Lesson part 2, three placed checks | 30 |
| Lesson part 3, two placed checks and the story's | 30 |
| Copied main resource (about 2,520 words of prose at 130 a minute, plus its examples) | 20 |
| `example-objects-and-azure` | 20 |
| Recall on the ladder (12 not placed, about 1.5 each) | 18 |
| `write-missing-update` | 15 |
| `fill-sign-in-and-tag` | 20 |
| `write-service-tests` | 20 |
| Build | 45 |
| Debug | 35 |
| Explain | 15 |
| **Total** | **about 300 (5 hours)** |

My own timings: the build's solution took me about 20 minutes from the prompt knowing the stand-in (the trap is `-Scope Process`, which a learner meets in the lesson; 45 is a guess); the debug's three faults took me 5 minutes knowing them; the Pester tests about 10.

**CI container time, on the PC** (the prototype runner checks sequentially, like `labcheck test`): build run 1, 750 s with five checks and ten wrong fixes; run 2 after folding, 653 s with three checks and nine wrong fixes; debug 390 s with eight; both final runs side by side with other designers' labs, so upper bounds. The write lab's single check takes 2 s; the Pester lab's mutant check 31 to 39 s. **Estimated topic total: about 18 minutes** (worked example 2, fill-in 3, two writes 1.5 and 2.5, build about 5 after the trims in 8.1, debug about 4); measured so far 17.4 minutes for the two proofs alone, under load. A runner was 0.7 to 1.07 times the PC in Module 5's spike.

**Image:** the PowerShell layer adds about 780 MB to Ubuntu (930 MB standalone); on the shared base, about 200 MB (PowerShell and modules only). A learner's laptop: 15 MiB idle, about 120 MB per `pwsh` running.

## 12. Open questions, each with a recommendation

1. **A layer or a base.** *Recommendation:* add PowerShell and the five modules to the one `lab-base-auto` (about 200 MB on 2.52 GB), not a second base: the fill-in and build use `az` next to Az in the worked example, and topic 72 will run Pester and PSScriptAnalyzer in CI. If size matters more, a `lab-base-auto-ps` on top of it.
2. **`fakearm.py` has two authors now.** *Recommendation:* the base designer merges mine into the cli's (roles, tags, locks, the richer VM shape, threading) and keeps one `estate.py` that writes the richer VM shape for both topics; checkpoint 6 grows it again.
3. **Parsons for PowerShell.** The validator proves Parsons items by running Python. *Recommendation:* no Parsons in this topic (make `parsons-stopped-auto` an MCQ "which order prints..."); a validator that runs `pwsh` belongs with a later topic that needs many PowerShell items.
4. **Pyodide-free topic.** The module brief says Module 6 mixes browser Python and labs; this topic has none, on purpose. *Recommendation:* keep it so; `csa.auto.sdk` and `csa.auto.apis` carry Python.
5. **Order in the module.** The sdk brief proposes git, cli, apis, sdk, then this topic. *Recommendation:* this topic straight after cli works best: it reuses cli's stand-in, sign-in and "name the identity" ideas while fresh, and needs nothing from apis or sdk (`ConvertFrom-Json` is one example). If the order is git, cli, apis, sdk, powershell, the lesson's one `jq` comparison can lean on 69.
6. **PSScriptAnalyzer.** It's in the layer but no item uses it. *Recommendation:* `csa.auto.ci` (72) runs it with Pester in a pipeline; this topic mentions it in one sentence. Drop it from the layer if 72 doesn't want it.
7. **Windows honestly.** No Windows machine can run in a lab. *Recommendation:* as section 0: prove the language and the data handling on Linux, teach Windows-only cmdlets from recorded output, mark each "recorded on Windows", and offer the read-only list for the owner's own PC (not checked, not recorded). Don't build a fake `Get-Service` the learner believes is real; Pester's stand-in is plainly a test device.
8. **`tag` has no glossary owner.** Domain-join and cli use it in bold without an entry; this topic's build is all about tags. *Recommendation:* Module 8's first topic owns `tag` (alias resource tag) across clouds; until then the lesson says it in plain words.
9. **`module` as an alias** would mark every "Module 6" in the track's lessons if it matched. *Recommendation:* define `PowerShell module` with no bare alias.
10. **Overlaps.** 66 (cli): service principal, endpoint, "name the identity", plain-text secrets on disk (this topic adds Az's two files and `-Scope Process`); both topics' stand-in. 68 (sdk): the Azure SDK for Python against the same stand-in; it can reuse the roles and tags. 69 (apis): JSON; this topic converts with `ConvertFrom-Json` once and leaves its traps. 71 (config management): DSC named only. 72 (ci): Pester and PSScriptAnalyzer in a pipeline; this topic writes the tests. Module 2: its PowerShell lines are finally explained here; nothing there changes.
11. **What Checkpoint 6 needs from this topic:** nothing required (the checkpoint is a Python tool). Two things help: the richer Azure VM shape (`osType`, `licenseType`, `tags` missing or empty) in the recorded responses, and "untagged" meaning both a missing key and an empty dictionary, which `Get-AzVM`'s `Tags` showed (empty, not null).

## 13. Not verified

- The build's contract ran twice and the debug's once, the final runs side by side and under other designers' load; neither was measured alone, and neither was run with the trims proposed. Module 5's writers ran three times before `ready`.
- Nothing ran on a GitHub runner: `pwsh`, Az and inotify under the runner's AppArmor; boot and Az timing there.
- The worked example and the fill-in were not built; both write labs' checks were run against their solutions and wrong fixes by hand, not through the contract runner with restarts.
- The MCQ outputs were run once (fact 13); the writer pins them again with the final wording.
- Real Azure: a subscription-wide VM list for a reader limited to some groups; `ScopeLocked`'s exact message; `Set-AzResource -Tag` replacing tags (an MCQ distractor, from memory of the docs, not read).
- `Invoke-Command` over SSH between two lab names was not tried (needs `sshd` and a `powershell` subsystem); remoting is taught, not proven.
- The Pester site's licence; no video was searched for properly.
- The story was read once as text from the status page's embedded JSON; the writer reads it again on the page.
