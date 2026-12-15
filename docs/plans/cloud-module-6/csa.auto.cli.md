# Writing brief: `csa.auto.cli` (topic 66), Cloud command lines

Design only; nothing here is in the repository. Written 2026-12-15 by the topic's designer. Sources were fetched as raw pages with `curl` into `sources/` beside this file and turned to text with `sources/totext.py`; each fact says "read as text" with the file it came from. Everything marked **tried** ran on 2026-12-15 in Docker Desktop on the owner's PC (kernel 6.18.33.2-microsoft-standard-WSL2), in containers started the way `labcheck` starts a plain lab (`docker run -d IMAGE`, the learner's commands through `docker exec -u learner`, checks as root). Prototype files are under `prototypes/` beside this file:

- `prototypes/base/`: the proposed **automation base** (`Dockerfile`, `files/`: the three stand-ins, the seeding and the check helpers), built as `m6proto-cli-auto`.
- `prototypes/build-the-estate-list/` and `prototypes/debug-the-nightly-report/`: both proof labs, with checks, solutions, wrong fixes and the contract runs (`contract-final.txt`).
- `prototypes/contract.py`: a copy of what `labcheck test` does for a plain lab (pristine fails, solution passes, passes after `docker restart`, each named check passes alone on a solved lab, each wrong fix fails its named check).
- `prototypes/py-write-untagged/`: the Python exercise, its tests, four wrong solutions and their runs through `harness/cli.py check`.
- `prototypes/aws/`, `gcp/`, `az/`: the single-cloud images the findings below were first tried in; `prototypes/write-page-by-page/try-loop.sh`; `prototypes/base/try/`.

## 0. What runs offline: the module's central question, settled

**All three real CLIs run usefully with no cloud account, no network and no money,** each against a local stand-in. Every row was tried on 2026-12-15.

| CLI (version) | Pointed at | How it is pointed there | Identity in the lab | What works | What doesn't |
| --- | --- | --- | --- | --- | --- |
| **`aws` 2.44.0** | **moto 5.2.7 in server mode** (`moto_server`, Apache-2.0, no account, no token) | `AWS_ENDPOINT_URL=http://127.0.0.1:5000` (or `endpoint_url` in a profile, or `--endpoint-url`) | real access keys that **moto itself issues** (`iam create-access-key`); with `INITIAL_NO_AUTH_ACTION_COUNT` set, moto checks every signature and every IAM policy: a wrong secret gets `SignatureDoesNotMatch`, a read-only user's write gets `AccessDenied` | profiles, `sts get-caller-identity`, `ec2 run-instances`/`describe-instances` with `--filters`, `--query`, all output formats, S3 and `s3api`, pagination (`--page-size`, `--max-items`, `--starting-token`, `--no-paginate`); moto's **recorder** logs every request with the access key that signed it, so a check can prove which profile a script used | anything moto doesn't model; moto's IAM is "very basic" (its docs); AWS-managed policies such as `ReadOnlyAccess` aren't there by default (`NoSuchEntity`), so the lab writes inline policies |
| **`az` 2.94.1** | **a stand-in for Microsoft Entra sign-in and Azure Resource Manager**, ours (about 90 lines of Python), on `https://arm.lab.test` with the lab's own certificate authority | `az cloud register -n LabCloud --endpoint-resource-manager https://arm.lab.test/` (az reads the other endpoints from the stand-in's `/metadata/endpoints`), `az cloud set`, and `az config set core.instance_discovery=false` | `az login --service-principal` with a client ID and secret the stand-in checks; the token is cached in `~/.azure/msal_token_cache.json` and the **secret is stored in plain text** in `~/.azure/service_principal_entries.json` | `az account list/set/show`, two subscriptions, `az vm list`, `az group list`, `--query`, `-o tsv/table/json/yaml`, `--subscription`; az follows `nextLink` pages by itself; the stand-in logs who made each request | there is **no Azure emulator for Resource Manager**: every response is ours, recorded in Azure's shape; az refuses a token over plain `http` ("Bearer token authentication is not permitted for non-TLS protected (non-https) URLs") and refuses a CA certificate without the key-usage extension (Python 3.14's stricter checks), so the stand-in needs TLS done properly; managed-identity sign-in also works (through `IDENTITY_ENDPOINT`) but needs the variable set for every command, so it is not the lab's way |
| **`az storage`** | **Azurite 3.38.0** (MIT, needs Node 22 or later) | a connection string with Azurite's well-known development account | the account key in the connection string; no sign-in at all | containers, blobs, `--num-results`, `--show-next-marker` | Azurite is Blob, Queue and Table only (Microsoft's page: no Files, no Data Lake Gen2); Node and Azurite add 471 MB |
| **`gcloud` 595.0.0** | **a stand-in for Compute Engine's lists and Cloud Resource Manager**, ours, on `http://127.0.0.1:8090`; **fake-gcs-server 1.56.1** (BSD-2-Clause) for Storage; **Google's Pub/Sub emulator** 0.8.38 | `api_endpoint_overrides/compute` (and `/storage`, `/pubsub`, `/cloudresourcemanager`) properties, set for the whole installation in `/opt/google-cloud-sdk/properties` so the learner never sees them | **service-account key files whose `token_uri` points at a stand-in token endpoint**: `gcloud auth activate-service-account` signs a request with the key, the stand-in answers with a token that names the account, and the stand-in API logs which account called | named configurations, `auth list`, `config get/set`, `--configuration`, `--account`, `--format` (value, csv, table, json, yaml with projections), `--filter`, `--limit`, `--page-size`, `--sort-by`; gcloud follows `nextPageToken` itself; `gcloud storage` against fake-gcs-server with `auth/disable_credentials`; `gcloud pubsub` topics, subscriptions, publish and pull against the emulator | **gcloud ignores `PUBSUB_EMULATOR_HOST`** (that variable is for the client libraries): with it set and no override, gcloud went to the real `pubsub.googleapis.com` and got a 403; `gcloud config set project` checks the project with Cloud Resource Manager and, with nothing to answer it, retried for about 30 s and crashed, so the base answers that call too; the Pub/Sub and Firestore emulators need a Java runtime (727 MB with the emulators); `gcloud firestore` has no document commands, so the Firestore emulator serves the SDKs (topic 68), not the CLI (not tried) |

**LocalStack is not usable for this platform.** Its own blog (read as text, `sources/ls-road.txt`, `ls-single.txt`): "Beginning in March 2026, LocalStack for AWS will be delivered as a single, unified version. Users will need to create an account to run LocalStack for AWS"; "The new unified distribution will require authentication via an auth token for use"; the free tier "is intended for non-commercial use"; "Hobbyists ... are advised to pin to a fixed version of the Community image (e.g., version 4.12) ... previous versions will not receive backport support." An account per learner, an auth token in CI and an unpatched pinned image all fail the platform's rules; moto (Apache-2.0, PyPI 5.2.7, no account) does everything this topic needs. Not tried: LocalStack itself (no account was made, on purpose).

**No real cloud can be reached from the lab.** The base's first process writes `nameserver 127.0.0.1` into the container's `/etc/resolv.conf` and runs `dnsmasq --no-resolv --address=/#/ --address=/lab.test/127.0.0.1`: every real cloud name fails in about 14 ms (`getent hosts ec2.eu-west-2.amazonaws.com` exit 2, `curl https://management.azure.com` exit 6), and only `*.lab.test` resolves. Without it, a profile with no endpoint sent its (fake) keys to the real AWS and got `InvalidClientTokenId` (tried). This matters because a learner who pastes real keys into a lab must not reach a real account. Writing `/etc/resolv.conf` works in a plain, unprivileged container (tried); the network base unmounts it instead, which needs privilege.

**What can only be taught from recorded output:** anything the stand-ins don't model, and every multi-account or organization-wide view (Module 8 and 10). For practice on a saved response, **`jp` 0.2.1** (JMESPath's own command-line tool, Apache-2.0, a 4.6 MB Go binary) runs a JMESPath expression over a JSON file, and `jq` (already in a lab image since Module 1) does the same job in its own language. The AWS CLI has no way to run `--query` on a local file. One difference found: jp (go-jmespath) refuses the legacy literal `` `team` `` ("invalid character 'e' in literal true"), which the AWS CLI's Python JMESPath accepts; the raw string `'team'` works in both, so **the lesson teaches `'team'`** and never the bare backtick form.

**Shared base, measured:** the proposed automation base (`m6proto-cli-auto`: all three CLIs, moto, our two stand-ins, `jp`, `jq`, no Java, no Azurite) is **2.52 GB** as Docker reports it; it boots and seeds in **9 s** (moto seeded in 5 s, az's cloud registered once at first boot, 3 s), a lab's first boot with its own scenery in 14 to 15 s; it holds **241 MiB** running with an estate seeded. Section 10 has the parts and what each costs.

## 1. What the learner will be able to do

1. **Give each cloud's CLI the right identity** and know where it came from: AWS named profiles, gcloud named configurations, az's signed-in accounts and subscriptions (and `AZURE_CONFIG_DIR` for a second identity); the order flags, environment variables and files are read in; where each CLI keeps credentials on disk and which of those files hold a secret in plain text; asking each CLI "who am I".
2. **Choose an output format** for a person (table), a program (JSON) or the shell (text, tsv, value), and know text output's two traps: a flat list prints on one line, and a paged command runs `--query` once per page.
3. **Filter output** with JMESPath (`--query` on `aws` and `az`: projections, filters, multi-select, pipes, `length`, `||` for a default, `null` for a missing tag) and with gcloud's `--filter` and `--format`; tell a server-side filter (`--filters`, some of gcloud's) from a client-side one.
4. **Page through results from the shell**: what the CLIs do by themselves, `--page-size` against `--max-items` against `--no-paginate`, resuming with `NextToken`; gcloud's `--limit` and `--page-size`; how many API calls a listing costs.
5. **Write CLI scripts that are safe to run unattended**: every command names its identity, region and subscription; nothing changes a setting another job shares; no key in the script; the IDs a filter produced are looked at before they reach a command that deletes.

**The six-month core:** a flag beats an environment variable, which beats the files (`--profile` even beats `AWS_ACCESS_KEY_ID`; `CLOUDSDK_CORE_ACCOUNT` beats a configuration's account). `aws sts get-caller-identity`, `gcloud auth list`, `az account show` before anything that matters. `~/.aws/credentials` and `~/.azure/service_principal_entries.json` hold secrets in plain text. Text output: `[].Id` is one line, `[].[Id]` one per line, and a paged query runs per page. A missing tag is `null`. `--page-size` changes the calls, not the output; `--max-items` changes the output.

## 2. Prerequisites and terms

**Recommended `prerequisites:`** `[csa.auto.git, csa.linux.scripting, csa.sec.secrets]`. Git for infrastructure (65) comes first in the module and owns "never commit a secret"; this topic says where the CLIs put secrets so they can be kept out of Git. Scripting (Module 1) gives `#!/bin/bash`, `set -euo pipefail`, loops, `awk`, `wc`, `sort`, `nano`, `chmod +x`. Secrets (Module 4) gives `secret`, `secret sprawl`, `secret rotation`.

**Builds on (for the writer, not `prerequisites:`):**

| Topic | What this topic uses |
| --- | --- |
| `csa.linux.shell` | **JSON** in plain words and `jq` (its lesson; its write lab `write-jq-answers` installs `jq`); `jq -r`; `select`. This topic never re-teaches `jq`; it shows `jq` beside JMESPath once, as "the same question in `jq`". |
| `csa.linux.scripting` | **strict mode**, **exit status**, **shebang**, **stderr**, **ShellCheck**, **idempotency** (its glossary). |
| `csa.linux.boot` | **IMDS**: instance credentials as the safe alternative to keys on a server (one sentence, Module 10 owns roles). |
| `csa.sec.authn-authz` | **credential**, **identity**, **security principal**, **least privilege**, **token**, **workload identity**: used, never redefined. |
| `csa.sec.federation` | **access token**, **refresh token**, **client credentials**, **public client** (a CLI is one). |
| `csa.sec.secrets` | **secret**, **secret sprawl**, **secret rotation**, **secret scanner**. |
| `csa.ds.availability` | **region** (its glossary), **availability zone**. |
| Python Foundations | lists, dictionaries, nested data (`py.nested-data`), loops, functions: the Python exercise uses nothing else. **`json` is not taught there** (`py.modules-and-libraries`: "Later modules bring `json`"); topic 69 owns it, so this topic's Python exercise receives pages already parsed. |

**Terms this topic defines** (searched every `content/topics/*/glossary.yaml` on 2026-12-15; none is taken):

- **CLI** (alias command-line interface): a program driven by typed commands; here each cloud's own tool for its API.
- **named profile** (alias AWS profile): a named set of AWS CLI settings and credentials in `~/.aws/config` and `~/.aws/credentials`, chosen with `--profile` or `AWS_PROFILE`.
- **named configuration** (alias gcloud configuration): a named set of gcloud properties (account, project, region), chosen with `--configuration` or `CLOUDSDK_ACTIVE_CONFIG_NAME`.
- **access key**: an AWS key ID and secret that sign requests as one IAM user, valid until someone deletes it; a long-lived credential.
- **service principal**: an application's identity in Microsoft Entra ID, signed in with a client ID and a secret or certificate.
- **service account key**: a JSON file holding a Google service account's private key; whoever has the file is the account.
- **JMESPath**: the query language of `--query` in the AWS CLI and the Azure CLI, which picks and reshapes parts of a JSON answer.
- **projection** (JMESPath's word for applying an expression to every item of a list, `[*].Name`, `[].Name`).
- **client-side filtering** and **server-side filtering**: whether the CLI throws away what you don't want after it arrives, or the service never sends it.
- **pagination** (alias paging): a long list sent as pages, each with a token for the next.
- **page token** (aliases next token, continuation token): the value that asks for the next page.
- **endpoint**: the address a CLI sends a service's requests to (the lab changes it; so do private links and other clouds, Module 11).

Not glossary terms (plain words): output format, `--dry-run`, emulator (said once: "a local program that answers like the cloud"), stand-in.

**Terms left to neighbours:** SDK, credential chain (68: "the order an SDK looks for credentials in" is the same idea as section 4's precedence, named there); JSON, YAML, REST, rate limit, backoff (69); the Az PowerShell module (67); `.gitignore`, secret in Git history (65). Each gets one sentence here.

**Where I disagree with the first cut:** none on ownership. One addition: "safe scripts" (skill 5) overlaps 72 (CI) and 65; this topic owns the CLI-specific half (identity per command, shared settings, previewing IDs), 72 owns where a pipeline keeps its credentials.

## 3. Skills

| Skill | What it covers |
| --- | --- |
| `cli-identities` | Profiles, configurations, accounts and subscriptions; making one without breaking the default; precedence (flag, environment, file) on each CLI, with the two surprises tried in section 5; where each CLI keeps credentials and which files hold secrets in plain text; short-lived sign-in (`aws sso login`, `gcloud auth login`, `az login`) over keys; "who am I" on each. **A doing skill: worked example, fill-in, build, debug.** |
| `output-formats` | aws `json`, `yaml`, `yaml-stream`, `text`, `table`; az `json`, `jsonc`, `yaml`, `yamlc`, `table`, `tsv`, `none`; gcloud `--format` `json`, `yaml`, `value`, `csv`, `table` with projections; which to give a person, a program, a shell loop; text's one-line list and per-page traps. |
| `filter-output` | JMESPath on aws and az (projection, `[?...]`, multi-select list and hash, `|`, `length`, `sort_by`, `contains`, `join`, `||`, `null`, raw strings `'team'`); gcloud `--filter` (`labels.team:*`, `-labels.team:*`, `AND`, `zone:`) and `--format` projections (`zone.basename()`); server-side `--filters` and `--prefix` against client-side `--query`. |
| `paging` | The CLIs page for you; `--page-size` changes calls not output, `--max-items` changes output and prints `NextToken`, `--starting-token` resumes, `--no-paginate` stops after one call; gcloud `--limit` and `--page-size`; az's automatic `nextLink` and storage's `--num-results`/`--marker`; **API calls for a listing: a calculation skill, three estimates.** |
| `safe-cli-scripts` | Name the identity, region and subscription on every command; never `gcloud config configurations activate` or `az account set` inside a script others' jobs share; no keys in scripts (CLI settings or a secrets manager instead); look at the IDs before a destructive command (`--dry-run` on EC2, print then confirm); the Atlassian story. |

Five skills; each is taught (section 4), practised (section 7), proven (section 8) and has at least two come-back questions (section 9).

## 4. Lesson plan

About 4,200 words in three parts of about 30 minutes each, cut at the `<Check>` items. Main resource: Microsoft Learn's **"How to query Azure CLI command output using a JMESPath query"** (CC BY 4.0, copied: section 6), placed after part 2. The lesson's own text carries everything the items ask; the copied page adds worked JMESPath examples.

### `<Puzzle>` (first inside `<Intro>`)

> **question:** "You open a terminal on your laptop, run `aws s3 ls` to see your test buckets, and it lists buckets you have never seen, from your employer's production account. Nothing is broken. What happened?"
>
> **answer:** "Something told the CLI to be someone else. Earlier in that terminal you, or a script you ran, set `AWS_PROFILE` or `AWS_ACCESS_KEY_ID`, and an environment variable beats the files. Or your default profile holds the work keys. Every cloud CLI picks its identity from flags first, then environment variables, then its files, silently. That is why this lesson starts with asking each CLI who it thinks you are, before anything that matters."

(48 words in the question; the answer 72.)

### Part 1 (about 30 minutes, 1,450 words): three CLIs, one shape; who am I?

1. **Why a command line when there's a console** (one paragraph): repeatable, reviewable in Git (topic 65), scriptable, the same on every machine; the console for looking, the CLI for doing twice. Each CLI is a **public client** (Module 4) of the cloud's API: it turns a command into the same HTTPS request the console sends.
2. **Three grammars.** `aws SERVICE OPERATION --params` (`aws ec2 describe-instances`), `az GROUP [SUBGROUP] COMMAND` (`az vm list`), `gcloud [RELEASE] GROUP COMMAND` (`gcloud compute instances list`). Installing each (section 5 facts: AWS's zip installer with its bundled Python; Microsoft's apt repository; Google's versioned archive or apt repository). `--help` on each (the lab images have no manual pages). One sentence: PowerShell's Az module (67) and the SDKs (68) call the same APIs.
3. **The lab's clouds are stand-ins** (said once, plainly): moto for AWS; our own small programs that answer like Azure's Resource Manager and Compute Engine; nothing leaves the container, and its keys are worthless outside it. "When you meet the real clouds in Module 8, the commands are the same; only where they send their requests changes."
4. **Who am I?** `aws sts get-caller-identity`, `aws configure list` (its TYPE and LOCATION columns say where each value came from), `gcloud auth list` and `gcloud config list`, `az account show`. Always first.
5. **Identities on disk.** AWS: `~/.aws/config` (`[profile audit]`) and `~/.aws/credentials` (`[audit]`, plain text, mode 600, written by `aws configure`). gcloud: `~/.config/gcloud/configurations/config_NAME`, `active_config`, `credentials.db` (mode 600). az: `~/.azure/azureProfile.json`, `msal_token_cache.json`, and `service_principal_entries.json`, which holds a service principal's **secret in plain text** (tried). Long-lived keys against short-lived sign-in (`aws sso login`, `gcloud auth login`, `az login`): prefer the short-lived; on a cloud server, the machine's own identity (IMDS, Module 1) and no key at all.

`<Check item="mcq-where-secrets-sit" />`

6. **Named identities.** `aws configure --profile audit`; `gcloud config configurations create audit --no-activate`, then `gcloud auth activate-service-account --key-file ... --configuration audit`; az: one signed-in identity per settings folder, `AZURE_CONFIG_DIR=~/.azure-audit az login ...`, and inside one identity, `--subscription` or `az account set`. **The trap, tried:** without `--configuration audit`, activating a service account writes its account into whichever configuration is active, the deployer's.

`<Check item="mcq-activate-writes-active" />`

7. **Who wins.** All three: command-line flag, then environment variable, then the files (AWS's quick-start page; Azure's configuration page; Google's properties page, section 5). Two surprises, both tried: `--profile audit` beats `AWS_ACCESS_KEY_ID` in the environment (a flag wins), but `AWS_ACCESS_KEY_ID` beats `AWS_PROFILE` (the keys are read before the profile name is); and `CLOUDSDK_CORE_ACCOUNT` beats the account of the configuration you named with `--configuration`, while `--account` beats both.

`<Figure name="cli-precedence" alt="..." caption="..." />` (new drawing, section 10)

`<Check item="mcq-who-wins-aws" />`

### Part 2 (about 30 minutes, 1,400 words): output, and asking for only what you need

1. **Formats.** aws `--output json|yaml|yaml-stream|text|table`; az `-o json|jsonc|yaml|yamlc|table|tsv|none`; gcloud `--format json|yaml|value(...)|csv(...)|table(...)`. People read tables; programs read JSON; the shell reads text, tsv and `value()`. Setting a default (`output = json` in a profile, `az config set core.output=table`, gcloud has none but `--format` per command).
2. **Text output's first trap** (tried): `--query 'Contents[].Key' --output text` prints every key on one line, separated by tabs; `--query 'Contents[].[Key]'` prints one per line. `wc -l` counts lines, not keys. az's `tsv` behaves the same way.

`<Check item="mcq-text-one-line" />`

3. **JMESPath** (az's page says it: "Queries are executed client-side on the Azure CLI command's returned JSON object before any display formatting"). Built up on one recorded `describe-instances` answer: a key `Reservations`, a projection `Reservations[].Instances[]`, picking fields `[].InstanceId`, a multi-select list `[InstanceId, State.Name]` and hash `{id: InstanceId, type: InstanceType}`, a filter `[?State.Name=='running']`, a pipe `| length(@)`, a default `Tags[?Key=='team'] | [0].Value || 'none'`. Raw strings in single quotes; a number in backticks (`` `5` ``). The shell's quotes around the whole expression: double quotes around a query that holds single quotes, and on Windows PowerShell different again (az's page; one sentence).
4. **A missing key is `null`.** `[?tags.team == null]` finds VMs with no team tag, including ones with other tags; `[?tags == null]` finds only VMs with no tags at all (tried: the debug's fault 3).

`<Check item="predict-jmespath-multiselect" />`

5. **gcloud's own language.** `--filter="status=RUNNING AND zone:europe-west2"`, `--filter="-labels.team:*"` (no team label; tried), and gcloud's warning that `labels.team=""` "currently does not match but will match in the near future" (tried, 595.0.0), so don't rely on it. `--format="value(name, zone.basename())"`, `table(...)`, `csv[no-heading](...)`, `--sort-by=~name`. Google's filters page: "Depending on the specific server API, filtering may be done entirely by the client, entirely by the server, or by a combination of both."
6. **Server-side against client-side.** `aws ec2 describe-instances --filters Name=instance-type,Values=t3.small` (the service sends less) against `--query` (the CLI throws away); `s3api list-objects-v2 --prefix`. Use the server's filter for size and speed, `--query` for shape. AWS's page: "Server-side filtering is processed first and returns your output for client-side filtering."

`<Check item="mcq-server-or-client" />`

`<Resource index={0} />` sits here.

### Part 3 (about 30 minutes, 1,350 words): pages, and scripts that are safe to leave alone

1. **Pages.** APIs return long lists in pages; the CLIs follow the page tokens for you (aws, gcloud and az's `vm list` all did, tried with three-page answers). `--page-size N` asks for smaller pages, "Changing the page size doesn't affect the output; it affects only the number of API calls" (AWS); `--max-items N` stops the output at N and prints `NextToken`; `--starting-token` resumes; `--no-paginate` makes one call only. gcloud: `--page-size`, `--limit` (stops the output). Counting calls: 3,500 objects at 1,000 a page is 4 calls (a lesson example in words only; the estimates have their own numbers).
2. **`--max-items` counts the list the API pages on**, not what your query picks: for `describe-instances` that is reservations, so `--max-items 2` returned five instances (tried).

`<Check item="est-calls-for-a-listing" />`

3. **Text output's second trap** (tried; AWS's filter page, read as text: "If you specify `--output text`, the output is paginated before the `--query` filter is applied, and the AWS CLI runs the query once on each page"). `length(Contents)` with `--page-size 10` over 25 objects printed `10 10 5` as three lines with text output and `25` with JSON. Use `--output json` for a sum, or make each item its own line.
4. **Resuming by hand** when a job must stop and start (an export of 100 keys a file): ask with `--max-items`, read `NextToken` from JSON output, pass it to `--starting-token`; with text output and `--query NextToken`, the CLI printed `None` for each page before the token (tried), so read the token from JSON.

`<Check item="mcq-max-items-or-page-size" />`

5. **Scripts that run unattended.** Name the identity (`--profile`, `--configuration`, `--subscription`) on every command, because a nightly job inherits whatever its shell has set. Never change a setting other jobs share: `gcloud config configurations activate` and `az account set` change it for every later command of that user, the deploy job's included. No keys in the script: they live in the CLI's settings (or a secrets manager, Module 4). Before a command that deletes, print the list and its count, and use `--dry-run` where the service has it (EC2).

`<Story title="Atlassian's 883 deleted sites, 2022" source="https://www.atlassian.com/engineering/post-incident-review-april-2022-outage" sourceTitle="Post-Incident Review on the Atlassian April 2022 outage" license="linked, not copied">`

Draft, 150 words, from the review read as text (`sources/atl.txt`): In April 2022 Atlassian had to remove a retired app from the customer sites that had it installed, with a script it had used before. The team asking for the deletion sent a list of IDs, and the list held the IDs of the customers' whole sites, not of the app. The deletion API accepted either kind of ID and gave no warning about which it had been given. The script had been reviewed for which endpoint it called and how, not for what the IDs were, and its staging test couldn't catch it, because those IDs didn't exist in staging. Between 07:38 and 08:01 UTC on 5 April it deleted 883 sites, belonging to 775 customers. Some were down for up to 14 days. The lesson for a script: look at what your list really contains before it reaches a command that deletes, and make the dangerous kind of deletion impossible by default.

(Every fact is in the review: the communication gap, the API accepting both IDs, the peer review "focused on which endpoint was being called and how", staging lacking the IDs, 883 sites, 775 customers, 07:38 to 08:01 UTC, up to 14 days, and the soft-delete remedy. Check the wording against the page again on the day of writing.)

`</Story>`

`<Check item="mcq-safe-nightly-job" />`

### `<Figure>` ideas

1. **`cli-precedence`** (new drawing): three columns (aws, az, gcloud), each a ladder of three rungs, top wins: "flag on the command" (`--profile`, `--subscription`, `--configuration`/`--account`), "environment variable" (`AWS_PROFILE`, `AWS_ACCESS_KEY_ID`; `AZURE_DEFAULTS_GROUP`, `AZURE_CONFIG_DIR`; `CLOUDSDK_ACTIVE_CONFIG_NAME`, `CLOUDSDK_CORE_ACCOUNT`), "files" (`~/.aws/config` and `credentials`; `~/.azure/`; `~/.config/gcloud/`), with a marker on the two surprises. Must stay readable at 390 px: three columns of three short boxes, labels at least 11 px, names wrapped; on a phone the columns stack.
2. **`query-per-page`** (new drawing, optional): 25 objects in three pages of 10, 10 and 5; with JSON output one `length()` of 25, with text output three answers 10, 10, 5.

### `<Recap>` (draft points)

- Ask who you are first: `aws sts get-caller-identity`, `gcloud auth list`, `az account show`.
- A flag beats an environment variable, which beats the files; `--profile` beats `AWS_ACCESS_KEY_ID`; `CLOUDSDK_CORE_ACCOUNT` beats a configuration's account.
- `~/.aws/credentials` and `~/.azure/service_principal_entries.json` hold secrets in plain text; keep them out of Git and prefer short-lived sign-in.
- JSON for programs, text, tsv and `value()` for the shell; `[].Id` is one line, `[].[Id]` one per line; a paged query with text output runs per page.
- JMESPath picks and shapes; a missing tag is `null`; write strings as `'team'`. gcloud has its own `--filter` and `--format`.
- The CLIs page for you; `--page-size` changes calls, `--max-items` changes output.
- A script names its identity, region and subscription every time, changes no shared setting, holds no key, and shows its IDs before it deletes.

## 5. Verified facts

Each was read as text on 2026-12-15 from the file named, or tried that day as stated.

**Versions, installs, licences**

1. AWS CLI **2.44.0** is the newest entry of the v2 changelog (`sources/awscli-changelog.rst`, from `https://raw.githubusercontent.com/aws/aws-cli/v2/CHANGELOG.rst`). Installed from `https://awscli.amazonaws.com/awscli-exe-linux-x86_64-2.44.0.zip`, sha256 `69a1b056e16e7900df1995097187c658e3ecc4230f69592933537e4e027baade` (computed on the download, tried); it brings its own Python 3.14.10; `/usr/local/aws-cli` is 292 MB. Licence Apache-2.0 (`sources/awscli-license.txt`). AWS publishes a PGP signature, not a checksum, for the zip (`sources/aws-install.txt`); the base pins the sha256 we computed.
2. Azure CLI **2.94.1** (`2.94.1-1~noble`) is the newest in Microsoft's apt repository for noble (`sources/az-Packages.txt`, from `https://packages.microsoft.com/repos/azure-cli/dists/noble/main/binary-amd64/Packages`), Installed-Size 628,415 KB; `/opt/az` is 674 MB; PyPI's `azure-cli` is also 2.94.1 (`sources/azcli.json`). Licence MIT (`sources/az-license.txt`).
3. Google Cloud CLI **595.0.0** (`sources/gcloud-Packages.txt`: `google-cloud-cli 595.0.0-0`, Installed-Size 448,113 KB). The base uses Google's versioned archive `google-cloud-cli-595.0.0-linux-x86_64.tar.gz`, sha256 `74261a128caf8741c2b6aefff463cc452d2d39c0ece612b8d105a50526853134` (computed); installed, 537 MB (562 MB layer). Licence: "licensed under Apache License v. 2.0" (`/opt/google-cloud-sdk/LICENSE`, read in the image). **The apt repository no longer has `google-cloud-cli-pubsub-emulator`, `-firestore-emulator` or `-datastore-emulator`** (only `-bigtable-emulator` and `-spanner-emulator`, `sources/gcloud-Packages.txt`); Google's emulator page says `gcloud components install pubsub-emulator` (`sources/gcp-pubsub-emu.txt`), which works only with the archive install (tried: Pub/Sub emulator 0.8.38, Firestore emulator 1.23.0, plus the `beta` component, which `gcloud beta emulators` needs).
4. **moto 5.2.7**, Apache-2.0 (`sources/moto.json`, `sources/moto-license.txt`), Python ≥ 3.10; `moto[server]` in a venv is 303 MB with boto3/botocore 1.45.0. "By default, this server will start on port 5000" (`sources/moto-server.txt`). IAM: "If this environment variable is set, moto will skip performing any authentication as many times as the variable's value, and only starts authenticating requests afterwards ... Note that the current implementation is very basic" (`sources/moto-iam.txt`). Recorder: "used to log all incoming requests" (`sources/moto-recorder.txt`); seeding: "It is possible to seed Moto and ensure that the 'random' identifiers are always the same for subsequent requests", `/moto-api/seed?a=42` (same file). **Tried:** after `POST /moto-api/seed?a=42`, two fresh servers gave the same access key and the same instance ID (`prototypes/base/try/moto-seed.sh`), which is what lets a lab's keys survive a restart.
5. **LocalStack** 2026.8.2 on PyPI, Apache-2.0 for the open code (`sources/localstack.json`); account and auth token required since March 2026 (section 0's quotations, `sources/ls-road.txt`, `ls-single.txt`).
6. **Azurite 3.38.0**, MIT, `engines: node >=22.0.0` (`sources/azurite.json`); Ubuntu 24.04's own Node is 18, so the prototype used Node **v26.15.0** (the newest LTS in `https://nodejs.org/dist/index.json`, `sources/node-index.json`; sha256 `8cca2e7a67e8e7d21ba7929638b18c5ad1c77a3229c1105b687dd1522b7c3fc6`), which needs `libatomic1` (without it: "libatomic.so.1: cannot open shared object file", tried). "Azurite supports only the Blob, Queue, and Table storage services. It doesn't support Azure Files or Azure Data Lake Storage Gen2" (`sources/azurite-doc.txt`). Tried: up in 1.6 s, 171 MB RSS.
7. **fake-gcs-server v1.56.1** (2026-08-24), BSD-2-Clause ("Copyright (c) Francisco Souza ... Redistribution and use in source and binary forms ... are permitted", `sources/fgcs-license.txt`); sha256 of the Linux amd64 archive `0f2f9f6884417acd5cc27126a9aa237ccc627372a4aa5008b399641de6db9469`; `-scheme http` (`sources/fgcs-readme.txt`). Tried: 32 MB RSS; `gcloud storage buckets create`, `cp`, `ls`, `objects list --filter` with `api_endpoint_overrides/storage http://127.0.0.1:4443/storage/v1/` and `auth/disable_credentials true`.
8. **jp 0.2.1** (2021-09-30), Apache-2.0 (`sources/jp.json`, `jp-license.txt`), sha256 `f3c5d4cd38a971d9c1666555deb208f080b62708b89d0f5f615e4ae605a0cb8e`. Old but JMESPath's specification hasn't changed; the one difference is the legacy backtick string (section 0).

**Identity and precedence**

9. AWS: "Command line options – Overrides settings in any other location, such as the `--region`, `--output`, and `--profile` parameters. Environment variables – ..." then the files (`sources/aws-quickstart.txt`). `AWS_PROFILE`: "You can override this environment variable by using the `--profile` command line parameter"; `AWS_ACCESS_KEY_ID`: "If defined, this environment variable overrides the value for the profile setting `aws_access_key_id`. You can't specify the access key ID by using a command line option" (`sources/aws-envvars.txt`). **Tried against moto's IAM:** deployer's keys in the environment with `--profile audit` called as `user/auditor`; with `AWS_PROFILE=audit` instead, as `user/deployer`; `AWS_PROFILE=audit` with `--profile default` as `user/deployer`.
10. AWS's files "are plaintext files" (`sources/aws-files.txt`); `aws configure set` created `~/.aws/config` and `credentials` with mode 600 (tried).
11. Azure: "Configuration values used by the CLI are evaluated in the following precedence, with items higher on the list taking priority. Command-line parameters, Environment variables, Values in the configuration file set with `az config` or `az init`"; environment variables are `AZURE_{section}_{name}`; `$AZURE_CONFIG_DIR/config` (`sources/az-config.txt`).
12. gcloud: "flags override properties when both are set"; "The environment variable values take precedence over property values set using `gcloud config set`" (`sources/gcp-props.txt`); "To change the active configuration for a single command invocation, you can use the `--configuration` flag ... for all commands in your current terminal ... `CLOUDSDK_ACTIVE_CONFIG_NAME`" (`sources/gcp-configs.txt`). **Tried:** `--configuration audit` beat `CLOUDSDK_ACTIVE_CONFIG_NAME=shop-dev`; `CLOUDSDK_CORE_ACCOUNT=deployer` beat the account in the configuration named by `--configuration audit` (the stand-in logged the deployer); `--account` beat both. `gcloud auth activate-service-account` without `--configuration` set the account of the active configuration; with `--configuration audit` it left the default alone.
13. az's service principal secret: `~/.azure/service_principal_entries.json` held `{'client_id': 'inventory-reader', 'tenant': ..., 'client_secret': 'lab-secret-inventory-reader'}` after `az login --service-principal` (tried); gcloud's `credentials.db` was mode 600 (tried).

**Output, filtering, paging**

14. "If you specify `--output text`, the output is paginated before the `--query` filter is applied, and the AWS CLI runs the query once on each page of the output. Due to this, the query includes the first matching element on each page" (`sources/aws-filter.txt`). Tried: `length(Contents)` over 25 objects, `--page-size 10`: text `10`, `10`, `5`; JSON `25`. `Contents[0].Key`: text three keys, JSON one.
15. "Server-side filtering is processed first and returns your output for client-side filtering" (`sources/aws-filter.txt`).
16. Paging: "`--no-paginate` ... has the AWS CLI only call once for the first page"; "Changing the page size doesn't affect the output; it affects only the number of API calls"; `--max-items` "prints out only the number of items at a time that you specify"; "the output includes a `NextToken` that you can pass to a subsequent command" (`sources/aws-pagination.txt`). Tried: the recorder showed `max-keys=10` per request with `--page-size 10`, `MaxResults=5` with `--page-size 5` on EC2.
17. az: "Queries are executed client-side on the Azure CLI command's returned JSON object before any display formatting" (`sources/az-query.txt`).
18. gcloud: "Depending on the specific server API, filtering may be done entirely by the client, entirely by the server, or by a combination of both" (`sources/gcp-filters.txt`). Tried: `compute instances list --filter=...` sent no filter to the stand-in; `--limit 3` sent `maxResults=3`; `--page-size 4` sent `maxResults=4` and followed `pageToken`. `labels.team=""` printed the warning quoted in part 2.
19. Text output's one-line list, `[].Key` against `[].[Key]`: tried on moto S3.
20. `--max-items` counts reservations for `describe-instances`: `--max-items 2` returned five instance IDs from two reservations (tried).

**The incident:** section 4's story, `sources/atl.txt`.

## 6. Resources

| # | Resource | Licence (read on the source) | Use |
| --- | --- | --- | --- |
| 0 | Microsoft Learn, "How to query Azure CLI command output using a JMESPath query", `https://learn.microsoft.com/en-us/cli/azure/query-azure-cli` | CC BY 4.0: the `MicrosoftDocs/azure-docs-cli` repository's `LICENSE` ("Attribution 4.0 International", `sources/azdocs-license.txt`); code samples MIT (`LICENSE-CODE`) | **copied** (`use: embed`) with `tools/import_reading.py`, whose `SITES` already has `learn.microsoft.com`; the Concepts tab only (the importer's `--from`/`--to`); the writer confirms the page is in that repository before relying on its licence (section 12, Q5) |
| 1 | AWS, "Filtering output in the AWS CLI" `https://docs.aws.amazon.com/cli/latest/userguide/cli-usage-filter.html` | AWS's site terms (no open licence found on the page) | linked, `optional: true` |
| 2 | AWS, "Using the pagination options in the AWS CLI" `.../cli-usage-pagination.html` | as above | linked, optional |
| 3 | Google, "gcloud topic filters" `https://cloud.google.com/sdk/gcloud/reference/topic/filters` | Google's pages carry "content of this page is licensed under the Creative Commons Attribution 4.0 License" in their footer on most pages; **not found in this page's text** (searched `sources/gcp-filters.txt`): the writer checks before copying, else links | linked, optional |
| 4 | JMESPath tutorial `https://jmespath.org/tutorial.html` | the site's repository licence not found (`jmespath.site`'s `LICENSE` returned 404) | linked, optional |

No video: none found that is current and on topic (searched 2026-12-15); the copied page carries the main resource.

## 7. Practice ladder

Labs run on the automation base (section 10) as **plain labs** whose first process is the base's `lab-clouds` (root) and whose learner has no `sudo`. Python exercises run in the browser. Every item says which and why.

### 7.1 `example-who-am-i` (worked example, plain lab), 20 minutes, no skills (worked example)

**Why a lab:** the CLIs are real programs that need a shell. **Steps shown** (each with its command and its output): (1) `aws sts get-caller-identity` (the deployer, from the default profile); `aws configure list` and its LOCATION column; (2) make profile `audit` from `~/handover/aws-auditor_accessKeys.csv` with `aws configure --profile audit`; `--profile audit sts get-caller-identity`; (3) gcloud: `gcloud auth list`, `gcloud config configurations create audit --no-activate`, `activate-service-account --configuration audit`, `config set project`; `gcloud config configurations list`; (4) az: `az login --service-principal ...`, `az account list -o table`, `az account show`; (5) one listing on each with a JSON answer, then the same with `--query`/`--format`; (6) `cat ~/.azure/service_principal_entries.json`: the secret on disk. **Checks** (three, folded): `identities-shown` (the audit profile and configuration exist and `az account show` answers as the reader), `listed-once-each` (moto's recorder, the GCE log and the ARM log each show a list request since boot by the reader), `secret-seen` (none: a worked example doesn't check reading). **Wrong fixes:** two (`skipped-gcloud.sh`, `default-profile.sh`). **Not tried as written;** every command in it ran in the build's solution (tried). Contract under 3 minutes expected: boot 15 s, checks about 4 s each.

### 7.2 Recall (one row each)

| Id | Kind | Skill | The idea | Answer | Mistakes (the wrong answers' ideas) |
| --- | --- | --- | --- | --- | --- |
| `mcq-where-secrets-sit` (placed, part 1) | mcq | `cli-identities` | Which file holds a secret in plain text after a service principal signs in to az | `~/.azure/service_principal_entries.json` | `azureProfile.json` (holds the subscriptions, not the secret); `~/.azure/config` (settings); "nowhere: az keeps only a token" |
| `mcq-activate-writes-active` (placed) | mcq | `cli-identities` | After `gcloud auth activate-service-account --key-file reader.json` (no other flag), with `default` active and holding the deployer: what changed | the `default` configuration's account is now the reader | "a new configuration named after the account"; "nothing until you run `gcloud config set account`"; "only `gcloud auth list` changed" |
| `mcq-who-wins-aws` (placed) | mcq | `cli-identities` | Deployer's keys in `AWS_ACCESS_KEY_ID`/`SECRET`, command has `--profile audit`: who is the caller | the auditor (the flag wins) | the deployer (environment beats files); an error (two identities); the default profile |
| `typed-aws-profile-var` | typed, `case: sensitive` | `cli-identities` | Type the environment variable that picks an AWS CLI profile for every command in this terminal | `AWS_PROFILE` | `AWS_DEFAULT_PROFILE` ("an old name the CLI still reads; the documented one is AWS_PROFILE": writer to check, section 12 Q6), `AWS_ACCESS_KEY_ID` ("sets a key, not a profile") |
| `typed-gcloud-config-var` | typed, `case: sensitive` | `cli-identities` | the environment variable that picks gcloud's configuration for this terminal | `CLOUDSDK_ACTIVE_CONFIG_NAME` | `CLOUDSDK_CORE_ACCOUNT` ("sets one property, the account") |
| `typed-whoami-aws` | typed, `kind: command` | `cli-identities` | the command that asks AWS which identity your credentials belong to | `aws sts get-caller-identity` | `aws iam get-user` ("works only for a user, and needs IAM permission"), `aws configure list` ("shows where settings come from; never asks AWS") |
| `mcq-text-one-line` (placed, part 2) | mcq | `output-formats` | `aws s3api list-objects-v2 --bucket b --query 'Contents[].Key' --output text | wc -l` on 3 keys and one page prints | `1` | `3`; `4` (a header); an error |
| `mcq-format-for-a-loop` | mcq | `output-formats` | Which gives a `while read` loop one name per line on all three CLIs | aws `--query '[].[Name]' --output text`, az `-o tsv`, gcloud `--format='value(name)'` | `--output table` everywhere; `--output json` with `jq` (works but isn't asked); `yaml` |
| `predict-jmespath-multiselect` (placed, part 2) | mcq (shows a 6-line JSON and a query) | `filter-output` | `Reservations[].Instances[].[InstanceId, Tags[?Key=='team'] | [0].Value || 'none']` over two instances, one untagged | `[["i-1","shop"],["i-2","none"]]` | `["i-1","shop","i-2","none"]` (flattened); `[["i-1","shop"],["i-2",null]]` (forgets `||`); an error on the missing `Tags` |
| `mcq-null-tag` | mcq | `filter-output` | Which az query counts VMs with no team tag, including those with other tags | `length([?tags.team == null])` | `length([?tags == null])`; `length([?tags.team == ''])`; `length([?!tags])` |
| `mcq-gcloud-no-label` | mcq | `filter-output` | gcloud filter for instances without a team label | `--filter='-labels.team:*'` | `--filter='labels.team=""'` (warns, matches nothing today); `--filter='labels.team!=*'`; `--format` instead of `--filter` |
| `mcq-server-or-client` (placed) | mcq | `filter-output` | 40,000 objects, you want those under `2026/12/`: which makes S3 send less | `--prefix 2026/12/` | `--query "Contents[?starts_with(Key, '2026/12/')]"`; `--page-size 100`; `--max-items 100` |
| `est-calls-for-a-listing` (placed, part 3) | estimate | `paging` | 2,600 objects, `--page-size 500`: how many list calls | 6 (`ceil(objects / size)`) | 5 (`objects // size`); 3 (the 1,000 default) |
| `est-calls-first-output` | estimate | `paging` | `--max-items 300 --page-size 80` on a bucket of 10,000: calls before the first output ends | 4 (`ceil(300 / 80)`) | 3 (`300 // 80`); 13 (all the bucket at 80, `ceil(10000/80)` = 125, wrong); writer works the mistakes |
| `est-listing-minutes` | estimate | `paging` | 14 regions, each with 1,900 instances in reservations of one, pages of 500, 1.2 s a call: minutes for the whole listing | 1.12 (`14 * ceil(1900/500) * 1.2 / 60`) | 0.93 (`floor`), 0.27 (one call a region) |
| `mcq-max-items-or-page-size` (placed) | mcq | `paging` | A listing times out on big pages; the report must still list everything | `--page-size` smaller | `--max-items` smaller (stops early); `--no-paginate` (one page only); `--query` (client-side) |
| `mcq-text-per-page` | mcq | `paging` | `--page-size 10 --query 'length(Contents)' --output text` on 25 objects prints | three lines: 10, 10, 5 | `25`; `10`; `3` |
| `mcq-safe-nightly-job` (placed, part 3) | mcq | `safe-cli-scripts` | Which line belongs in a nightly report that a deploy job shares a user with | `gcloud compute instances list --configuration audit` | `gcloud config configurations activate audit` at the top; `az account set -s prod` at the top; `export AWS_ACCESS_KEY_ID=...` at the top |
| `typed-dry-run` | typed, `kind: text` | `safe-cli-scripts` | the EC2 flag that checks a command would be allowed without doing it | `--dry-run` (answers `dry-run`, `--dry-run`) | `--no-paginate` ("about pages"), `--debug` ("prints the requests, and does them") |
| `mcq-preview-before-delete` | mcq | `safe-cli-scripts` | After the Atlassian story: what stops a wrong list of IDs before a delete loop | print the IDs, their count and what each is, and stop for a person when the count or kind is unexpected | peer review of the script's endpoint; a staging run; `set -e` |

Estimates: three on `paging`, each with two variants (numbers that keep "a part page is still a call"): `est-calls-for-a-listing` b: 7,250 at 1,000 → 8; c: 1,200 at 250 → 5. `est-calls-first-output` b: 150 at 40 → 4; c: 900 at 200 → 5. `est-listing-minutes` b: 9 regions, 2,400, 500, 1.5 s → 1.125; c: 20, 600, 250, 1.0 → 1.0. **Not run through the validator or `make_variant.py`** (section 13).

### 7.3 `fill-the-audit-profiles` (fill-in, plain lab), 20 minutes, skills `cli-identities`, `output-formats`

**Why a lab:** the files are the CLIs' own. **Scenery:** `~/.aws/config` and `~/.aws/credentials` with the deployer's default and an `[profile audit]`/`[audit]` pair with three `...` gaps (the key ID, `region`, `output`); a gcloud configuration file `~/.config/gcloud/configurations/config_audit` with two gaps (`account`, `project`); a note of the values in `~/handover/`. **Checks:** `aws-profile-filled` (as the learner: `aws configure get` of each value; `sts get-caller-identity --profile audit` is the auditor), `gcloud-config-filled` (`gcloud config get account --configuration audit`, and a list through it logged as the reader), `defaults-untouched` (the default profile and configuration still the deployer's). **The cheat it refuses:** the default profile overwritten with the auditor's keys (passes the first check if the audit profile copies it) → `defaults-untouched`. **The marker trap** (consistency's lesson, 2026-12-15 devlog): the checks never grep for `...`; they read the values through the CLIs. **Not tried.** About 2 minutes of contract.

### 7.4 `write-page-by-page` (write, plain lab), 15 minutes, skills `paging`, `output-formats`

**Why a lab:** paging is the CLI's. **Prompt:** the shop's bucket `shop-logs` holds this month's log objects; the archive tool takes at most 100 names a file. Write `~/bin/export-names` that writes the names, in the bucket's order, to `page-1.txt`, `page-2.txt` and on in the folder it is run in, 100 a file, with the `audit` profile, and works for any number of objects. **Checks:** `pages-right` (the check empties the bucket and puts in 345 objects named from the date, or 412 on a second run, runs the script in a fresh folder, and compares every file); `asks-in-hundreds` (moto's recorder: at least four list calls, each `max-keys` ≤ 100... see section 12 Q3), `audit-identity` (recorder keys). **Wrong fixes:** `one-call.sh` (`--no-paginate`, 1,000 in one file), `text-token.sh` (reads the token with `--query NextToken --output text`, gets `None` and stops after page 1: tried, the CLI printed `None None TOKEN`), `split-after.sh` (one listing, then `split -l 100`: right files, refused only if the prompt's "at most 100 a call" is checked, section 12 Q3), `hard-345.sh`. **Tried:** the loop (`prototypes/write-page-by-page/try-loop.sh`): 345 objects gave files of 100, 100, 100, 45; seeding 345 objects took 1 s; the `None` trap reproduced. Contract not run.

### 7.5 `write-untagged-from-pages` (write, **Python in the browser**), 15 minutes, skills `filter-output`, `paging`

**Why Python:** Checkpoint 6 is a Python tool over recorded responses, and the learner meets AWS's nesting (pages → reservations → instances → tags) here first, without `json` (topic 69's), so the function receives the pages already parsed. **Prompt:** "A script saved the pages of `aws ec2 describe-instances` as a list of dictionaries, each page as the API sent it. Write `untagged(pages)` that returns the IDs of the servers with no `team` tag, in the order saved. A server may have no `Tags` at all." Starter: none (write). **Tests** (`prototypes/py-write-untagged/test_exercise.py`, four, docstrings name the input): every page read; no `Tags` key at all; other tags only, in order; two reservations on a page. **Wrong solutions:** `first-page` (2 of 4 pass), `tags-key-error` (`instance["Tags"]`, 0 of 4), `no-tags-only` (2 of 4), `first-reservation` (3 of 4). **Tried:** all five through `harness/cli.py check` in CPython 3.14 (the repository's uv); the solution passes 4 of 4, each wrong one fails. **Pyodide:** standard library only, no package; it will run; `time:content` not run (expect milliseconds). `wrong/feedback.yaml` for `first-page` ("Only the first page was read...") and `no-tags-only`.

### 7.6 Ladder order for `topic.yaml`

`example-who-am-i`, `mcq-where-secrets-sit`, `mcq-activate-writes-active`, `mcq-who-wins-aws`, `typed-aws-profile-var`, `typed-whoami-aws`, `fill-the-audit-profiles`, `mcq-text-one-line`, `predict-jmespath-multiselect`, `mcq-null-tag`, `mcq-server-or-client`, `write-untagged-from-pages`, `est-calls-for-a-listing`, `mcq-max-items-or-page-size`, `write-page-by-page`, `mcq-safe-nightly-job`. Review-only: `typed-gcloud-config-var`, `mcq-format-for-a-loop`, `mcq-gcloud-no-label`, `est-calls-first-output`, `est-listing-minutes`, `mcq-text-per-page`, `typed-dry-run`, `mcq-preview-before-delete`.

## 8. Proofs

### 8.1 Build: `build-the-estate-list` (plain lab), 45 minutes, skills `cli-identities`, `filter-output`, `output-formats`, `paging`, `safe-cli-scripts`

**Story and prompt** (what must be true; never the command or flag). The shop's first audit is next week. The platform team has put the keys for three read-only identities in `~/handover/` (an AWS access-key file for the auditor, a Google service-account key file for the inventory reader, and the Azure reader app's client ID and secret), beside the deployer's. A colleague set this machine up for deploys: AWS's default profile, gcloud's default configuration and the deploy pipeline all use the deployer, and must keep doing so.

1. Set up the read-only identities beside the deployer's: an AWS profile named `audit` (region `eu-west-2`), a gcloud configuration named `audit` (project `shop-prod`), and Azure signed in as the reader app (tenant in the handover note).
2. Write `~/bin/estate`, which prints every production server on the three clouds, one per line, four fields separated by tabs: the cloud (`aws`, `google` or `azure`), the server's ID (AWS) or name, its region (AWS, Azure) or zone (Google), and `tagged` or `untagged` by whether it has a `team` tag (a label, on Google). Production is AWS regions `eu-west-2` and `us-east-1`, Google project `shop-prod` and Azure subscription `shop-prod`. Order doesn't matter. Example lines: `aws	i-0c1d...	eu-west-2	untagged`, `google	web-03	europe-west2-a	tagged`.
3. The report uses only the read-only identities, and gives the same answer whatever AWS profile, gcloud configuration or Azure subscription is selected in the shell that runs it (the nightly job's shell has the deployer's).
4. No key or secret is written in the report. The estate changes every week; the report must not.

**Checks** (`prototypes/build-the-estate-list/checks/`; each its own `# description:` and `# expect:`):

| Id | What it does | The shortcut it refuses |
| --- | --- | --- |
| `profiles-in-place` | as the learner: `aws configure get` of the audit profile's key and region; the default profile still holds the deployer's key; `gcloud config get account/project --configuration audit`; the default configuration's account still the deployer | the auditor's keys put in the default profile (`audit-in-default`); the reader activated into the default configuration (`activated-in-default`) |
| `report-lists-the-estate` | `lab-change N` (the estate moves on: new servers on all three clouds, some untagged, one tag removed, an env-only tag on Azure), `lab-truth` from the stand-ins' own state, then the report as the learner with `AWS_PROFILE=default`, `CLOUDSDK_ACTIVE_CONFIG_NAME=default` and az's selected subscription switched to `shop-sandbox` (restored after); compares the sorted lines; on failure prints only how many lines each cloud expected and got | the answer typed in (`hardcoded`); az's selected subscription (`az-selected-subscription`); one region (`one-region`); `--limit 10` (`first-page-only`); `tags.team` without a default, calling untagged VMs tagged (`empty-tag-test`) |
| `report-reads-as-reader` | resets moto's recorder and both stand-ins' logs, runs the report in the same shell, then: every AWS request signed by the auditor's key, every Google request by the inventory reader's token, every Resource Manager request by the reader app; "no requests" is a failure too | profiles made but not named in the report (`default-identity`: AWS and Google read as the deployer) |
| `no-keys-in-script` | the report's text holds no key ID, secret, `lab-secret-` or `PRIVATE KEY`, nor anything shaped like an AWS key ID | keys exported inside the script (`keys-in-script`, which reads as the auditor and lists right) |

**Solution** (`solution.sh`): `aws configure set` three times with `--profile audit` from the CSV; `gcloud config configurations create audit --no-activate`, `activate-service-account --configuration audit`, `config set project shop-prod --configuration audit`; `az login --service-principal ...`; the report: a loop over the two regions with `--profile audit --region "$region" --output text --query 'Reservations[].Instances[].[InstanceId, Tags[?Key==`team`] | [0].Value || `none`]'` into `awk`; `gcloud compute instances list --configuration audit --format='value(name, zone.basename(), labels.team)'`; `az vm list --subscription shop-prod --query "[].[name, location, tags.team || 'none']" -o tsv`. **The writer changes the solution's backtick literals to `'team'` and `'none'`** (section 0: jp refuses the backtick form; the lesson teaches single quotes) and reruns the contract.

**Wrong fixes** (nine; each `# fails: CHECK-ID`): `hardcoded`, `default-identity`, `keys-in-script`, `az-selected-subscription`, `one-region`, `first-page-only`, `empty-tag-test`, `audit-in-default`, `activated-in-default`. **Drop first if CI time is short:** `one-region` (same check and same kind of miss as `first-page-only`), then `audit-in-default` (`activated-in-default` proves the same check).

**Tried: the whole contract holds** (`build-the-estate-list/contract-final.txt`, 181 s on the PC; an earlier run, before the restart-flag fix, also held, in 220 s): the pristine lab fails all four checks; the solution passes all four, and again after `docker restart`; each check passes alone, first, on a solved lab; each of the nine wrong fixes fails its named check by its answer. Each check takes 0 to 5 s; a lab boots in 9 to 15 s.

**Attacks considered and not refused:** a script that names `--profile audit` but whose `audit` profile holds the deployer's keys is refused by `profiles-in-place` (not separately proven: `deployer-keys-in-audit`, dropped as a repeat). A script that reads `~/handover/` at run time and exports the keys passes `no-keys-in-script` (no key in its text) and reads as the reader. The prompt's rule 4 forbids keys "written in the report"; reading the handover file at run time is a key in the environment of every command, which the lesson calls the wrong habit. **Recommendation:** add a wrong fix `keys-from-handover.sh` and make `no-keys-in-script` also refuse a script that names `handover` (an allowlist would be better: section 12 Q2).

### 8.2 Debug: `debug-the-nightly-report` (plain lab), 35 minutes, skills `output-formats`, `paging`, `filter-output`, `safe-cli-scripts`, `cli-identities`

**Prompt** (purpose, symptoms, count, rules; never what or where). Every part described: the three read-only identities are set up (AWS profile `audit`, gcloud configuration `audit`, Azure signed in as the reader app); the defaults are the deployer's and the deploy job, which runs as this same user, relies on them. A colleague's `~/bin/untagged` runs every night and prints three lines, `aws N`, `google N`, `azure N`: how many production servers on each cloud have no `team` tag. Production is as in the build. Since it was added:

- the security team's own count of untagged AWS servers is higher than the report's, and so is their Azure count (`lab-truth` is not given to the learner: they count by hand with the CLIs, and the prompt says "count them yourself with the CLIs to compare");
- every morning the deploy job's first gcloud command has failed with a permission error, and works again after someone runs it by hand a second time... (writer: make the story match what `settings-left-alone` checks: "the deploy job's gcloud commands run as the reader after the report has run").

There are **three faults**. Rules: keep asking AWS for at most 5 servers a call (the shop's account times out on big pages); use only the read-only identities; don't change the stand-ins or the deploy setup; the report must give the right numbers for any estate.

**Faults** (`first-boot.sh`): (1) AWS counts with `--output text --query '... | [?...].InstanceId' | wc -l`: a flat list is one line a page, so it counts pages that hold an untagged server (tried: 4 against 7). (2) The report starts with `gcloud config configurations activate audit`, which leaves the user's active configuration on the reader for the deploy job (tried: `active_config` read `audit` afterwards). (3) Azure counts `length([?tags == null])`, missing VMs tagged only `env` (tried: 3 against 4).

**Checks** (`prototypes/debug-the-nightly-report/checks/`):

| Id | What it does | The shortcut it refuses |
| --- | --- | --- |
| `counts-right` | `lab-change N`, the truth from `lab-truth`, the report as the learner; compares the three lines; on failure says only that they don't match | `hardcoded`; `aws-left`; `az-left` |
| `settings-left-alone` | before: `active_config` is `default`; watches it every 50 ms while the report runs; after: still `default` | `gcloud-left`; `switch-back` (activates `audit` and switches back at the end: the deploy job could start in between). **This refusal rests on timing** (the window is the whole of gcloud's listing, about a second, against a 50 ms poll: it failed every time in the runs) — section 12 Q4 |
| `keeps-small-pages` | moto's recorder: every `DescribeInstances` asked `MaxResults` ≤ 5, and at least one was asked | `pages-dropped` (JSON and `length()` with no `--page-size`: right numbers, big pages) |
| `reads-as-reader` | as the build's, for this report | `default-identity` (the switch removed, nothing names `audit`: gcloud reads as the deployer, right numbers) |

**Solution** (`solution.sh`, as `sed` for replay; the learner uses `nano`): `.[InstanceId]` for `.InstanceId`; delete the `activate` line and add `--configuration audit` to the gcloud command; `tags.team == null` for `tags == null`.

**Wrong fixes** (seven): `aws-left`, `gcloud-left`, `az-left`, `pages-dropped`, `switch-back`, `default-identity`, `hardcoded`. **Drop first:** `hardcoded` (any estate change refuses it, as `aws-left` shows), then `gcloud-left` (`switch-back` fails the same check for a subtler reason).

**Tried:** the first contract run (`debug-the-nightly-report/contract.txt`) showed two bugs in the prototype, both fixed in the base and checks before the final run: `/run/lab-ready` survived `docker restart` (a plain lab's `/run` is not a tmpfs), so checks ran before the stand-ins were seeded; and EC2 requests reach moto's recorder base64-encoded (`body_encoded: true`), which the page-size check didn't decode. **After both fixes the whole contract holds** (`contract-final.txt`, 189 s on the PC): the pristine lab fails `counts-right` and `settings-left-alone` (it already keeps small pages and reads as the reader, which is why those two checks are about the fix, not the symptom); the solution passes all four, and again after `docker restart`; each check passes alone on a solved lab; each of the seven wrong fixes fails its named check by its answer (`pages-dropped`: "a list asked for more than 5 at a time").

### 8.3 Explain

**Prompt.** "A new colleague will run reports against all three clouds from the same machine the deploy pipeline uses. Explain, in your own words: how each CLI decides which identity and settings a command uses, in what order, and how you would make a report always use its read-only identity; where each CLI keeps credentials on disk and what you would do about it; how you would choose an output format for a person, a program and a shell loop, with one trap of text output; how JMESPath and gcloud's filters pick what you need, and what a missing tag looks like to a query; what paging means for a listing, and what `--page-size` and `--max-items` each change; and two rules that make a script safe to leave running at night."

| Id | Required | Description |
| --- | --- | --- |
| `identity` | yes | flag, then environment, then files, on all three; profiles, configurations, subscriptions; name the identity on every command; "who am I" before acting |
| `credentials` | yes | `~/.aws/credentials` and az's service principal file are plain text; gcloud's database; prefer short-lived sign-in, the machine's own identity on a server; keep them out of Git |
| `output` | yes | table for people, JSON for programs, text/tsv/value for the shell; one-line lists or per-page queries named |
| `filter` | yes | projection and filter in JMESPath; gcloud `--filter`/`--format`; `null` for a missing tag; server-side filtering when it exists |
| `paging` | yes | pages and tokens; the CLI follows them; `--page-size` changes calls, `--max-items` output |
| `safety` | no | shared settings left alone; no keys in scripts; look at IDs before a delete; an incident named |

## 9. Review pool

- `cli-identities`: `typed-aws-profile-var`, `typed-gcloud-config-var`, `typed-whoami-aws`, `mcq-who-wins-aws`, `mcq-activate-writes-active`.
- `output-formats`: `mcq-text-one-line`, `mcq-format-for-a-loop`, `mcq-text-per-page`.
- `filter-output`: `predict-jmespath-multiselect`, `mcq-null-tag`, `mcq-gcloud-no-label`, `write-untagged-from-pages` (Python, produced).
- `paging`: `est-calls-for-a-listing`, `est-calls-first-output`, `est-listing-minutes` (variants), `mcq-max-items-or-page-size`.
- `safe-cli-scripts`: `mcq-safe-nightly-job`, `typed-dry-run`, `mcq-preview-before-delete`.

`review_labs`: `write-page-by-page` (15 minutes) and `fill-the-audit-profiles` (20 minutes). The debug (35) is too long for a refresher.

## 10. Platform work needed first

### 10.1 The automation base, as prototyped (`prototypes/base/`, image `m6proto-cli-auto`)

| Part | Version, source, pin | Licence | Size (Docker's layer) | Running |
| --- | --- | --- | --- | --- |
| Ubuntu 24.04 + `nano less python3 python3-venv curl unzip ca-certificates jq gnupg openssl dnsmasq-base procps` | Ubuntu archive | various | about 150 MB over `ubuntu:24.04` | dnsmasq a few MB |
| AWS CLI | 2.44.0, official zip, sha256 pinned | Apache-2.0 | 306 MB | 1.3 to 1.6 s a command |
| moto[server] | 5.2.7, PyPI, in `/opt/moto` venv | Apache-2.0 | 317 MB | 53 MB idle, 190 to 230 MB with EC2 loaded; up in 0.5 s; an estate seeded in 4 to 6 s |
| jp | 0.2.1, GitHub release, sha256 pinned | Apache-2.0 | 4.6 MB | |
| Azure CLI | 2.94.1-1~noble, Microsoft's apt repository | MIT | 713 MB | 0.5 to 1 s a command after the first |
| Google Cloud CLI | 595.0.0, versioned archive, sha256 pinned | Apache-2.0 | 562 MB | 0.6 to 1 s a command |
| Our stand-ins: `fakegce.py` (Compute Engine lists, Resource Manager's project lookup), `faketoken.py` (Google's token endpoint), `fakearm.py` (Entra sign-in with client credentials, `/metadata/endpoints`, Resource Manager's subscriptions, VMs, groups, over TLS on `arm.lab.test`) | ours, about 250 lines of Python in all | ours | 70 kB | about 20 MB each |
| The lab CA and `arm.lab.test`'s certificate, made at build; added to the system store **and to az's own `certifi/cacert.pem`** (az doesn't read the system store) | | | | |
| `lab-clouds` (first process, root): DNS that resolves only `*.lab.test`, the stand-ins, `lab-seed`, az's cloud registered once for the learner, the lab's `/etc/lab/first-boot.d/*.sh` once as the learner, then `/run/lab-ready` | ours | | | |
| `lab-seed SEED`, `estate.py`, `seed_aws.py`: an estate from a seed by arithmetic on counters; moto seeded (`/moto-api/seed`) so keys and IDs are the same every boot; the handover files rewritten | ours | | | |
| Check helpers: `lab-ready` (waits, 60 s at most), `lab-truth` (the lines a correct report prints, from the stand-ins' own state), `lab-change N` (the estate moves on the same way for the same N) | ours | | | |
| **Total** | | | **2.52 GB** | **241 MiB** with an estate; boot to ready 9 s, a lab's first boot 14 to 15 s |

Rules the base adds (for the content guide, like Module 5's):

- **A plain lab whose first process is root.** The image ends `CMD ["/usr/local/sbin/lab-clouds"]` with no `USER` line; `labcheck` already opens the learner's shell and runs solutions with `-u learner` and checks with `-u root` (`tools/labcheck.py`, `run_arguments`, `exec_in`, `exec_within`), so **no change to `labcheck` is needed** (read, not changed). The learner has **no `sudo`**, as the paper base: the stand-ins, their logs and moto's recorder are root's, so a learner can't forge what a check reads.
- **`/run` is not a tmpfs in a plain lab**: a flag file there survives `docker restart`; the first process deletes it first (found by the contract).
- **No `COPY --chmod` for a file in a new folder**: it gave `/etc/lab/first-boot.d/` mode 644 and the learner couldn't run the scenery (found here too; the README already warns).
- **Every check reads the stand-ins' own logs** (moto's recorder, `gce.log`, `arm.log`), never a log the learner's configuration could switch off.
- **A check changes the estate before it runs the learner's script** (`lab-change`), so a typed-in answer fails; a restart brings back the seeded estate.
- **The learner's keys must survive a restart**: moto is seeded before it issues them; Google's key files and Azure's secrets are fixed files in the base.

### 10.2 What other designers can add, with what it costs (all tried today unless said)

| Add-on | For | Cost | Note |
| --- | --- | --- | --- |
| fake-gcs-server 1.56.1 | `gcloud storage`, the Google Cloud Storage client library (68), Checkpoint 6's public buckets | 34 MB, 32 MB RSS | start with `-scheme http -backend memory -public-host 127.0.0.1:4443`; gcloud needs `api_endpoint_overrides/storage` |
| Azurite 3.38.0 + Node v26.15.0 + `libatomic1` | `az storage`, the Azure Storage SDK (68) | **471 MB**, 171 MB RSS, up in 1.6 s | the only Azure data plane that runs offline |
| Pub/Sub and Firestore emulators + OpenJDK 21 + gcloud `beta` | the Google client libraries (68) | **727 MB**, Pub/Sub 108 MB RSS and up in 4.3 s | gcloud itself needs `api_endpoint_overrides/pubsub`; the client libraries use `PUBSUB_EMULATOR_HOST` (Google's page) |
| More of Resource Manager in `fakearm.py` (storage accounts, network security groups, public IPs) and of Compute in `fakegce.py` (firewalls, addresses, buckets via fake-gcs) | Checkpoint 6, topic 68 | lines of Python | recorded in each API's real shape; mark them ours in each lesson |

**Recommendation:** one `auto` base as prototyped (2.52 GB), and the three add-ons as second layers only in the labs that need them, as Module 1 did for `sysstat`. A base with everything would be about 3.8 GB. If 2.5 GB per learner is too much, the smallest useful split is an `auto-aws` base (CLI + moto, 0.8 GB) and an `auto-clouds` base on top of it; I'd keep one.

### 10.3 Pyodide and the validator

- **The topic's Python exercise needs nothing**: standard library only.
- **`jmespath` is not in Pyodide 314.0.7's lock file** (read `web/node_modules/pyodide/pyodide-lock.json`: 357 packages; `jmespath`, `boto3`, `botocore`, `moto`, `responses`, `azure-core` and `google-cloud-*` absent; `pyyaml` 6.0.3, `requests` 2.33.1, `pydantic`, `jsonschema`, `cryptography` present). So **no exercise in the browser can run JMESPath or a cloud SDK** without ADR-0023's process extended to a pure-Python wheel that isn't in Pyodide's lock (the ADR rejected micropip from PyPI). Topic 68 and Checkpoint 6 should know this now: in the browser, "a stubbed client or recorded responses" means plain dictionaries, not boto3 with a stub; boto3 with moto in process is a lab, not a browser exercise.
- **Validator:** nothing new. Shell items stay out of `predict_shell` (Git Bash has no `aws`, `az` or `gcloud`); that is why the JMESPath predict item is an MCQ with the JSON shown.
- **CI:** GitHub's ubuntu runners have their own `aws`, `az` and `gcloud`; labs never use them (everything runs in the container). Not tried on a runner: the base's DNS change, `dnsmasq` under the runner's AppArmor (dnsmasq is not in the list the README gives), and moto's memory with four labs at once.

## 11. Cost and time

| Part | Minutes (learner) |
| --- | --- |
| Lesson part 1, with three placed checks | 30 |
| Lesson part 2, with three placed checks | 30 |
| Lesson part 3, with three placed checks and the story | 30 |
| Copied main resource (about 2,000 words of its Concepts tab, writer to count) | 15 |
| `example-who-am-i` | 20 |
| Recall on the ladder (7 not placed, about 1.5 each) | 11 |
| `fill-the-audit-profiles` | 20 |
| `write-untagged-from-pages` | 15 |
| `write-page-by-page` | 15 |
| Build | 45 |
| Debug | 35 |
| Explain | 15 |
| **Total** | **about 280 (4 h 40 min)** |

My own timings: the build's solution typed from the prompt took me about 25 minutes with the CLIs open (I knew the stand-ins; a learner meeting the gcloud activation trap and the az secret will take longer, hence 45); the debug's three faults took 10 minutes knowing them, so 35 for a learner is a guess, not a measurement.

**CI container time (on the PC, the prototype runner, which runs checks sequentially like `labcheck test`):** build 181 s for pristine, solution, restart, four checks alone and nine wrong fixes (each fresh container boots in 9 to 15 s; checks 0 to 5 s); debug 189 s with seven wrong fixes. Worked example, fill-in and write: about 90 to 120 s each expected (not run). **Topic: about 13 minutes** of contract on the PC; Module 5's ratio for a runner (1.0 to 1.6) puts it at 13 to 21 minutes on CI, well under the 5-minute cap per proof.

**Image:** 2.52 GB for the base, a few kB per lab. A learner's laptop: 241 MiB running.

## 12. Open questions, each with a recommendation

1. **Our own Azure and Google stand-ins.** There is no emulator for Azure Resource Manager or Compute Engine; the base's are ours and answer only what the topic asks. *Recommendation:* keep them, grow them per topic, each response in the real API's shape (from the API's REST reference, read by the writer), and every lesson says once that they are ours. Checkpoint 6 needs storage accounts, NSGs, public IPs, firewalls and buckets: whoever designs it extends these two files rather than writing a third.
2. **Keys read from `~/handover/` at run time** pass `no-keys-in-script` (section 8.1). *Recommendation:* the check refuses any reference to `handover` or to a key file path in the report, and a wrong fix proves it; better, `lab-seed` deletes `~/handover/` once the identities are set up... which would make a mistake unrecoverable. Keep the check.
3. **`write-page-by-page`'s "at most 100 a call".** A learner who lists once and splits with `split -l 100` writes the right files. If the point is paging, the prompt must say "ask the bucket for at most 100 names a call" and `asks-in-hundreds` reads `max-keys` from the recorder. *Recommendation:* say it, check it, and add `split-after.sh`.
4. **`settings-left-alone` rests on timing** for `switch-back` (a 50 ms poll against a window of about a second). Module 5's rule forbids a refusal that rests on timing. *Recommendation:* make the active configuration file read-only to the report while it runs (the check makes `~/.config/gcloud/active_config` owned by root, mode 444, then restores it; gcloud's `activate` then fails, and the report's output shows it), so the verdict is by answer. Not tried.
5. **The main resource's licence.** The Microsoft page's own footer says nothing; the repository `MicrosoftDocs/azure-docs-cli` is CC BY 4.0, but I could not confirm the page's source file is in that repository (GitHub's search needs a login; one guessed path returned 404). *Recommendation:* the writer finds the page's "Edit" link target, reads that repository's `LICENSE`, and copies only if it is CC BY 4.0; else link it `optional` and let the lesson carry JMESPath.
6. **`AWS_DEFAULT_PROFILE`.** Not on AWS's environment-variable page as read (`sources/aws-envvars.txt` lists `AWS_PROFILE`); if the writer keeps it as a typed mistake, its `why` must be what the page says (or drop it).
7. **Overlaps.** 65 (`csa.auto.git`): "never commit a secret"; this topic names the files to keep out and leaves `.gitignore` to 65. 67 (`csa.auto.powershell`): the Az module calls the same Resource Manager, so the base's `fakearm.py` can serve `Connect-AzAccount -ServicePrincipal` too (not tried: PowerShell isn't in the base; that designer should try `Connect-AzAccount -Environment` with a custom environment against `arm.lab.test`). 68 (`csa.auto.sdk`): credential chains are the SDK side of this topic's precedence; boto3 runs against the same moto, the Azure SDK against the same `fakearm.py` (needs the same CA and `instance_discovery` off), the Google libraries against `fakegce.py`/fake-gcs-server/Pub/Sub emulator with `AnonymousCredentials` or a key file like ours. 69 (`csa.auto.apis`): owns JSON, `jq` beyond Module 1, REST with tokens, rate limits; this topic's paging estimates are about the CLI's calls, 69's about rate limits. 72 (`csa.auto.ci`): secrets in CI.
8. **What Checkpoint 6 needs from this topic to be fair:** the three response shapes (AWS's pages of reservations of instances with `Tags` lists that may be missing; Compute Engine's aggregated list keyed by zone with `labels` and `nextPageToken`; Resource Manager's `value` with `tags` that may be missing and `nextLink`), "untagged" meaning a missing key as well as an empty one, paging by token, and read-only identities. The Python exercise (7.5) is the bridge; the checkpoint designer should reuse `estate.py` to make its recorded responses (they are already in the APIs' shapes) and should know that `json` is 69's.

## 13. Not verified

- Each contract ran once in its final form (Module 5's writers ran three times before `ready`); the timing-based refusal (Q4) has not been run more than twice.
- Nothing ran on a GitHub runner: the DNS change, dnsmasq and az's TLS under the runner's AppArmor; the base's boot time and memory with four labs at once.
- The worked example, the fill-in and both write labs' contracts were not run; the write lab's loop and trap were tried.
- The estimates were not run through the validator or `make_variant.py`; the Python exercise was not timed in Pyodide (`time:content`).
- The MCQs' wrong choices that are commands were not all run (`labels.team!=*`, `[?!tags]` on az).
- The Microsoft page's licence (Q5); Google's page footer licence (resource 3).
- LocalStack was not run (an account would be needed).
- The Firestore emulator with gcloud, `az login` with a certificate, `aws sso login` (needs a real IAM Identity Center), `aws configure import --csv` (our CSV lacks the console's user-name column).
- The story was read once as text; the writer reads it again.
- The puzzle's "your default profile holds the work keys" is a teaching scenario, not an incident.
