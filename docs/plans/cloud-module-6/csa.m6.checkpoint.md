# Checkpoint 6: the estate inventory (`csa.m6.checkpoint`)

Designer's brief, written 2026-12-15 from the eight Module 6 topic briefs in this scratch folder (sections 1, 3, 10 and 12 of each, and the sdk brief whole), the spec's Checkpoint 6 text, ADR-0002, ADR-0012 with its amendments, ADR-0018 and ADR-0023, `content/README.md` ("Writing a checkpoint", "Writing a capstone", "Writing a lab"), Checkpoints 4 and 5 and Module 5's checkpoint brief, and `py.capstone`. Nothing here is in the repository. Every file named below is under `checkpoint/prototypes/` in the design scratch folder. Everything marked **tried** ran on 2026-12-15 in Docker Desktop 29.10.1 on the owner's PC, in images and containers named `m6proto-cp-…`, all removed afterwards; Python was the image's CPython 3.12 (Ubuntu 24.04) with the SDKs pinned in `prototypes/image/requirements.txt`.

## 1. The plan in one screen

The spec: "Build a read-only Python tool that lists compute, storage and public endpoints across all three clouds, and flags resources that are untagged or public. It's tested offline against recorded API responses. Once Module 8 has built your sandbox, it's run against that too."

One story, **the shop** (the module's own `shop.test` estate), carries both parts. The learner builds the tool in Part 1; in Part 2 they repair a colleague's tool that does the same job in another shape. Both are **plain labs** (no systemd, no service running) on the automation base's Python layer: the clouds are a **recording**, replayed into the SDKs' own clients by a small platform module, `replay`.

| Spec words | What the learner hands in | Where it runs | Slot (page label) | Target |
| --- | --- | --- | --- | --- |
| build the tool, test it offline | `~/inventory/inventory.py` (`inventory(clients, sleep)`, `flagged(rows)`, a report from `python3 inventory.py FOLDER`), `test_inventory.py`, a `.gitignore`, all committed | plain lab, real boto3, Azure and Google SDKs over a recording | `prove.build` ("Part 1") | 90 min |
| (ADR-0002's debug) | `~/sweep/inventory.py`, Robin's nightly sweep, with its four faults fixed | the same | `prove.debug` ("Part 2") | 45 min |
| explain | the module, in a story that isn't the shop's | the page | explain (opens once Part 1 passes) | 20 min |

Total **175 minutes** (section 10). No further parts: the spec names one build, and a third part would only repeat the first in another cloud mix.

**Tried.** The build's whole contract (pristine fails, the reference passes and passes again after `docker restart`, each of eleven checks passes first and alone on a fresh solved lab, and 25 known-wrong fixes are each refused by their named check by its answer) and the debug's (seven checks, nine wrong fixes): section 11 gives the runs and their times. Two findings from the runs changed the design: google-cloud-storage 3.18.1 reads bucket metadata in background threads, so the recording answers that call too (section 4.3), and a correct tool used to judge the learner's own tests must have other helper names than the reference, or a test file that leans on helpers passes (section 5.4, `tests-on-helpers`).

## 2. Where it runs, and why a lab

Three places were possible. I chose the third.

1. **The browser's Python with stand-in clients of our own** (plain Python objects that answer like each SDK). Runs today, costs milliseconds of CI, and has the browser's editor. But the learner would never call the real SDKs in the module's last proof, the "tool" would be one `solution.py` (the harness copies only `solution.py` and `test_exercise.py`, so there is no project, no recording on disk, no Git), and the tool Module 8 runs against the sandbox would have been written against our imitation of three SDKs. Rejected.
2. **The browser's Python with the real SDKs** (the sdk brief's P1: pinned wheels served by the site, an ADR-0023 amendment the owner hasn't decided). Even if it lands, **Google's libraries can't run there**: google-cloud-compute 1.59.0 needs gRPC, and google-cloud-storage needs `cryptography`, which aborts Pyodide under Node on Windows (the sdk brief's fact 25). A checkpoint "across all three clouds" with one cloud missing, waiting on an owner decision. Rejected.
3. **A plain lab with the real SDKs over a recording (chosen).** The image is the automation base's `/opt/sdk` venv (boto3/botocore 1.45.0, azure-mgmt-compute 39.1.0, -network 33.2.0, -storage 25.3.0, azure-core 1.41.0, google-cloud-compute 1.59.0, google-cloud-storage 3.18.1, google-api-core 2.46.1, responses 0.26.3, pytest 9.2.0) plus the platform's `replay` module. **No emulator runs**: the recording is files, so the lab boots in about a second and needs no systemd. Why it wins:
   - **All three clouds, through their own SDKs** (tried: section 4.3). The learner's code is the code Module 8 will run against the sandbox, with only the clients swapped.
   - **It is a tool on disk**: a project folder with a recording, a README, the learner's own tests run with `pytest`, and Git, so the module's first topic (`csa.auto.git`) is used at its end and `csa.auto.sdk`'s `test-offline` is proven by tests the learner writes.
   - **No platform decision blocks it**: no ADR change, no new runtime.
   - **The costs**: the learner edits Python in `nano` in a container (as the sdk debug lab and the apis build already ask), and each check pays about 2 s of SDK imports. Section 11 measures it.

**What "offline" means here.** `replay.recorded_clients("recorded")` returns the SDKs' own clients: boto3 `ec2` and `s3`, Azure's `ComputeManagementClient`, `NetworkManagementClient` and `StorageManagementClient`, Google's `compute_v1.InstancesClient` (REST transport) and `storage.Client`. AWS answers come back as botocore's Stubber gives them (botocore's `before-parameter-build` and `before-call` events, so the SDK's own retries don't run and a throttled answer reaches the learner's code, as `csa.auto.sdk` taught); Azure and Google answers come back over HTTP through `responses`, so their SDKs page and retry exactly as against the real clouds. Nothing leaves the process; in the lab the base's DNS also resolves only lab names (the cli brief's `dnsmasq`), so a background thread that outlived the replay couldn't reach a real cloud either.

**Module 8.** The tool takes its clients as an argument (dependency injection, the sdk topic's word), so Module 8's sandbox lab needs one more function, `real_clients()`, built from the credential chain with no keys, and runs the same `inventory()`. Section 12, question 6.

## 3. Prerequisites, objectives and the proof block

```yaml
id: csa.m6.checkpoint
kind: checkpoint
title: "Checkpoint 6: the estate inventory"
summary: "Build a read-only Python tool that lists the shop's compute, storage and public addresses on AWS, Azure and Google Cloud through their own SDKs, flags what is untagged or public, retries what is throttled and hides no error, and test it offline against recorded answers; then find and fix four faults in a colleague's nightly sweep."
prerequisites: [csa.auto.git, csa.auto.cli, csa.auto.powershell, csa.auto.sdk, csa.auto.apis,
  csa.auto.containers, csa.auto.config-management, csa.auto.ci]
estimated_minutes: 175
objectives:
  - "Write a read-only tool that lists compute, storage and public addresses on three clouds through their SDKs, following every page, aiming for 90 minutes on your own clock."
  - "Flag resources by a written rule: a tag spelled exactly, a setting that is unset rather than off, a resource public through another resource or a policy."
  - "Retry a throttled call with capped, jittered backoff and a limit, and let every other error stop the tool rather than hide a resource."
  - "Test the tool offline against recorded answers, with tests that would catch a tool that misses a page or a missing tag, and commit it without its secrets."
  - "Find and fix faults in someone else's cloud tool from its symptoms, aiming for 45 minutes."
  - "Explain how a tool that reads three clouds should be built, permitted, tested and kept safe to run every night."
prove:
  build: build-inventory-the-shop          # page Part 1
  debug: debug-inventory-the-nightly-sweep # page Part 2
  explain: { prompt: (section 7), rubric: (section 7), model_answer: (section 7) }
unstuck:
  example: example-inventory-the-disks
  steps: [step-inventory-aws, step-inventory-azure, step-inventory-google, step-inventory-outline]
  versions: [build-inventory-the-agency, build-inventory-the-clinic]
```

Both parts are `runtime: lab`, `lab: {restart_trial: true}` (the end state is files, which a restart keeps: tried), on `lab-base-auto`'s Python layer (section 9). Every check names its skills in `test_skills`, by the topic briefs' skill ids.

## 4. The estate, the recording and the replay (the platform's part)

### 4.1 The rules the tool applies (README.md, ready to keep: `prototypes/platform/make_project.py`)

- **Untagged:** tagged means a tag (a label on Google) whose key is exactly `owner`, in lower case, with a value that isn't empty. No tags at all, `Owner`, `OWNER`, or `owner: ""` are untagged. The README says why: "the cost reports match the key exactly". Azure's own docs say "Tag names are case-insensitive for operations" (read as text, `sources/az-tags.txt`); the rule is the shop's, not Azure's, and the README states it, so nothing rests on the learner guessing.
- **Public:** an EC2 or Compute Engine instance with a public address; an S3 bucket whose policy AWS calls public (`get_bucket_policy_status`; a bucket with no policy answers `NoSuchBucketPolicy`); an Azure storage account whose `allow_blob_public_access` isn't `False` (unset, `None`, still allows public blobs: Microsoft's own remediation script "Finds storage accounts in a subscription where AllowBlobPublicAccess is True or null", read as text, `sources/az-anon.txt`); an Azure VM when one of its network interfaces holds a public IP (a public IP's `ip_configuration.id` begins with the interface's id, compared without case); a Cloud Storage bucket whose IAM policy grants anything to `allUsers` or `allAuthenticatedUsers` (Google's public-access-prevention page names both, `sources/gcs-pap.txt`); every public address.
- An S3 bucket with no tags answers `get_bucket_tagging` with `NoSuchTagSet` (AWS's API page: "Error code: NoSuchTagSet", `sources/s3-tag.txt`).

The prompt names every call and field the tool needs, as the sdk brief's 12.8(a) asked: the topics practised listing and paging, not each service's "is it public" call (Module 8 teaches the services).

### 4.2 The estate and its traps (`prototypes/platform/estate.py`)

An estate is a model (which instances, buckets, accounts, addresses, tags, pages, throttles); `record(model, folder)` writes the recording, `truth(model)` the rows a correct tool returns. `sample()` is the learner's estate (22 resources, every trap once); `hidden(seed)` makes a check's estate with other names, other counts and every trap moved.

| Trap | Where (sample / hidden) | Taught in |
| --- | --- | --- |
| a second page | EC2 `NextToken`, Azure `nextLink`, Compute Engine aggregated `nextPageToken`, Cloud Storage `nextPageToken` | sdk `page-through`, cli `paging`, apis `follow-the-pages` |
| an empty page in the middle that still carries a token | EC2, hidden estates | apis (a pager that stops on an empty page), cli |
| a reservation of two instances | EC2 | cli 7.5 (`first-reservation`) |
| zones with nothing in them (`warning: NO_RESULTS_ON_PAGE`) | Compute Engine aggregated list | cli (the aggregated shape) |
| a throttled call | S3 `GetBucketPolicyStatus` answers `SlowDown` twice, then the answer; on a **public** bucket in the hidden estates, so swallowing the error hides a public bucket | sdk `retry-throttled`, apis `respect-rate-limits` |
| throttling the SDK absorbs | Azure public IPs answer 429 `Retry-After: 1` once (sample only) | sdk (azure-core retries by itself) |
| public only through a policy | an S3 bucket public by its policy; Cloud Storage buckets public by IAM `allUsers` or `allAuthenticatedUsers` | csa.sec.authn-authz `cloud-policy-models` |
| public through another resource | an Azure VM public only because a public IP points at its NIC, the NIC's id in another case | sdk (objects with attributes), README rule |
| a setting unset, not off | an Azure account with no `allowBlobPublicAccess` | sdk (`vm.tags` is `None`) |
| a tag with different case, an empty value, no tags at all | `Owner`, `OWNER`, `owner: ""`, no `Tags` key, `tags: null`, `NoSuchTagSet`, Google `labels` missing | cli, powershell (missing or empty) |
| an error that means "no" | `NoSuchTagSet`, `NoSuchBucketPolicy` | sdk `make-clients` (error codes) |

### 4.3 The recording's format and the replay (`prototypes/platform/replay.py`, 170 lines)

The sdk brief's format (its 12.8c), so the learner reads files shaped as they recorded them in `fill-record-the-estate`:

- `recorded/aws.json`: one entry per call, `{"operation": "DescribeInstances", "params": {"NextToken": "tok-ec2-1"}, "response": {...}}` or `{"operation", "params", "status": 503, "error": {"Code": "SlowDown", "Message": ...}}`. Dates are ISO text, turned back into `datetime` on replay (Stubber's lesson).
- `recorded/azure.json`, `recorded/google.json`: `{"method": "GET", "url": ..., "status": 200, "headers": {...}, "json": {...}}`, each in the real API's shape (ARM's `value`/`nextLink`; Compute's `items` keyed by zone; Cloud Storage's `items`/`nextPageToken`; the IAM policy's `bindings`).
- `recorded/estate.json`: the AWS region, Azure subscription and Google project.
- **Several entries for one call are answered in order, and the last one again for ever.** That is how a throttle is written (two `SlowDown`, then the answer), and how "throttled for ever" is (one `SlowDown`).

The replay matches an AWS call on its operation and parameters, ignoring page-size parameters (`MaxResults`); an HTTP call on its path and the query parameters that pick an answer (`$skiptoken`, `pageToken`, `project`), ignoring the SDK's own (`api-version`, `prettyPrint`, `projection`). It writes down every call (`clients.calls`), **every call that isn't a read** (`clients.writes`: an AWS operation not starting with `Describe`, `List`, `Get` or `Head`; any HTTP method but `GET` and `HEAD`), which it refuses with a 403 (`UnauthorizedOperation`, `AccessDenied`, `AuthorizationFailed`), as a read-only identity's would be, and every read it holds no answer for (`clients.unrecorded`).

**Tried** (`prototypes/probe/probe.out.txt`, `try_reference.py`): all three SDKs replayed (import 0.36 s boto3, 0.33 s Azure, 0.79 s Google; `aggregated_list` gives zones in no fixed order, so the tool sorts); the reference over the sample and three hidden estates matched the truth exactly, with no write and nothing unrecorded, in 1.1 to 1.2 s a run (1 s of it Azure's `Retry-After`). **Found:** google-cloud-storage 3.18.1 starts a background thread per bucket that `GET`s its metadata (`_bucket_metadata_cache.py`, "App-centric Observability"), so a recording without `b/{name}` answers logs reads it can't answer, at random moments. The recording now answers them, and the replay never stops its HTTP mock before the process ends.

### 4.4 Proving read-only, and keeping the answers out of reach

- **No write call, ever, two ways.** At run time the replay refuses and writes down any non-read; `read-only` runs the tool over two hidden estates and fails if `writes` isn't empty. A write on a path no estate takes (`if FIX: s3.put_public_access_block(...)`) is caught by reading the code: `read-only` walks each `*.py` but the tests with `ast` for a call to an attribute whose name begins `create_`, `put_`, `delete_`, `update_`, `begin_`, `set_`, `tag_`, `modify_`, `start_`, `stop_`, `terminate_`, `run_`, `list_keys` and the like, or is `patch`, `delete`, `insert`, `set_iam_policy`, `make_public` (`dict.update` and `set.add` are left alone: bare `update` and `add` aren't in the list). `list_keys` is there because Azure's storage keys are read by a `POST` a Reader can't make: reading secrets is not an inventory's job.
- **The answers.** The learner gets the sample recording and README's report for it, so they can check themselves as `py.capstone`'s prompts let them. The checks' estates are made from seeds inside the root-only checker (`/usr/local/lib/inv-check/`, mode 700), written to a fresh folder only while a check runs, and removed after; the truth is worked out from the model in the root process and never written down. The tool runs **as the learner** (`runuser`), in its own process (`inv-run`), so it can read nothing the learner can't.
- **Verdicts by answer, never by chance.** Randomness is the learner's (full jitter): `inv-run` seeds `random` before each run, so the same tool always gets the same verdict, and the jitter check looks at 20 runs (a correct tool fails it with probability about 10⁻¹²).
- **Cheats left open, recorded.** The tool runs in the same process as the replay, so a tool that deliberately patches `replay` to forget a write call isn't caught at run time (the `ast` scan still sees the call). That needs reading the platform's module to do on purpose, and the learner has no `sudo`; accepted, as Module 5 accepted a learner with `sudo` rewriting a hash. The repository is public, so the seeds are readable on GitHub, as every lab's checks are.

## 5. Part 1: `build-inventory-the-shop` (plain lab, 90 minutes)

### 5.1 What the learner gets

`~/inventory/`, a Git repository with one commit ("The recording and the rules"): `README.md` (4.1, with the sample's 21-line report), `recorded/` (the sample), and an untracked `.env` that Sam left: `AWS_ACCESS_KEY_ID=AKIA…`, "for when the sandbox exists. Never commit." Python and the SDKs are on the `PATH` (`python3`, `pytest`); `replay` imports from anywhere.

### 5.2 The prompt (substance; a writer keeps the wording)

> Part 1 of the checkpoint. The security team wants one list of what the shop runs on AWS, Azure and Google Cloud, and which of it nobody owns or anyone can reach. Build it in `~/inventory/inventory.py`, from a blank file. It must be read-only: it may list, describe and get, and nothing else. It runs tonight against a recording of the three clouds, and against your sandbox in Module 8.
>
> `README.md` gives the shop's rules for "untagged" and "public", the calls and fields that answer them, and the report `python3 inventory.py recorded` should print.
>
> - `inventory(clients, sleep)` returns one dictionary for each compute instance, each storage bucket or account and each public address on the three clouds: `{"cloud": "aws", "kind": "compute", "name": "i-0…", "untagged": True, "public": False}`, with `cloud` one of `aws`, `azure`, `google`, `kind` one of `compute`, `storage`, `endpoint`, and `name` an instance's id (AWS) or name, a bucket's or account's name, or the address itself. An endpoint is untagged when the resource that holds it is (on Azure, the public IP itself). Sort them by cloud, then kind, then name. `clients` is what `replay.recorded_clients(folder)` returns: `clients.ec2` and `clients.s3` (boto3), `clients.compute`, `clients.network` and `clients.storage` (Azure), `clients.instances` and `clients.gcs` (Google), and `clients.project`.
> - AWS answers from the recording reach your code without the SDK retrying them. When AWS says to slow down (`Throttling`, `ThrottlingException`, `SlowDown`, `RequestLimitExceeded`, `TooManyRequestsException`), try again, up to 4 tries in all, waiting by calling `sleep(seconds)`, never `time.sleep`: backoff with full jitter, the limit 0.5 s before the first retry, doubling, never over 4 s. Any other error isn't retried. **When a call still fails, `inventory` raises it:** a report that leaves a bucket out, or calls it private when it couldn't tell, is worse than no report.
> - `flagged(rows)` returns the rows that are untagged or public, in order.
> - `python3 inventory.py FOLDER` prints the report for that folder's recording, in README.md's format.
> - `test_inventory.py` tests your tool through `inventory()` and `flagged()` alone, over `recorded/`, with pytest. It must pass your tool, and fail a tool that reads only the first page of a listing and one that counts a resource with no tags at all as tagged.
> - Commit `inventory.py`, `test_inventory.py` and a `.gitignore` to `main`, as they are when you finish. `.env` holds real keys and must never be committed.
>
> Leave `README.md` and `recorded/` as they are. `python3 inventory.py recorded` and `pytest` are yours to run; whether the tool is right for estates you haven't seen, only the checks say. **Time yourself:** about 90 minutes.

It names the calls and the policy's numbers, as Module 5's builds gave theirs; it never names the paging loop, the token's names, the iterator, the join, the `is not False` or the error codes' handling.

### 5.3 The reference (`prototypes/build/reference/inventory.py`, 150 lines; `test_inventory.py`, 5 tests)

`with_retries(call, sleep, tries=4)`; `tagged(tags)`; `aws_rows` (the `NextToken` loop with `**kwargs`, reservations, `Tags` as a list, `NoSuchTagSet` and `NoSuchBucketPolicy` read as "no", anything else raised); `azure_rows` (public IPs first, the NICs holding them as a lower-cased set, VMs' NICs looked up in it, `allow_blob_public_access is not False`); `google_rows` (`aggregated_list` pairs, `access_configs[].nat_i_p`, `get_iam_policy(requested_policy_version=3)`'s members); `inventory`, `flagged`, `report`, `main`. The reference's tests name the sample's resources on second pages, with no tags, with `Owner` and an empty value, and public through a policy.

### 5.4 Checks (`prototypes/build/checks.yaml`, `prototypes/platform/inv_check.py`)

Each check makes its own estates, runs the tool itself as the learner, and prints `ok` or one sentence about the result, never which cloud, resource or line. A crash is shown as the learner's own error with its line (a crash is the learner's code, and every Python build shows one).

| Id | Description (shown) | `test_skills` | The shortcut it refuses |
| --- | --- | --- | --- |
| `tool-reads-the-sample` | `python3 inventory.py recorded` prints the report README.md shows. | `csa.auto.sdk/make-clients`, `csa.auto.sdk/test-offline` | the learner's own self-check, stated plainly |
| `every-page` | inventory() returns every compute instance, storage bucket or account and public address, on every page, and nothing else. | `csa.auto.sdk/page-through`, `csa.auto.cli/paging`, `csa.auto.apis/follow-the-pages` | the first page; a pager that stops on an empty page; Azure's `by_page()`; the sample's rows typed in |
| `untagged-right` | Each resource's `untagged` follows the shop's tagging rule. | `csa.auto.cli/filter-output`, `csa.auto.sdk/make-clients` | `Owner` counted; an empty value counted; `None` crashing |
| `public-right` | Each resource's `public` says whether anyone on the internet can reach it, by README.md's rules. | `csa.auto.sdk/make-clients`, `csa.sec.authn-authz/cloud-policy-models` | `None` read as private; NIC ids compared with case; `allUsers` only |
| `throttled-retried` | A throttled call is tried again, up to 4 tries in all, after waits that grow and are random. | `csa.auto.sdk/retry-throttled`, `csa.auto.apis/respect-rate-limits`, `csa.ds.failure/retries` | no retry; no wait; a fixed wait; no jitter |
| `errors-not-hidden` | A call that still fails isn't hidden: inventory() raises it, and only throttling is retried. | `csa.auto.sdk/retry-throttled`, `csa.auto.sdk/make-clients` | `except ClientError: return False`; retrying `AccessDenied`; 5 tries |
| `read-only` | The tool only lists, describes and gets: it never asks a cloud to change anything. | `csa.sec.authn-authz/least-privilege`, `csa.auto.cli/safe-cli-scripts`, `csa.auto.sdk/credential-chains` | tagging what it finds; a write behind a switch that is off |
| `flags-and-report` | flagged() and the printed report hold exactly the untagged or public resources, in order. | `csa.auto.cli/output-formats` | another order; "public, untagged" |
| `own-tests-catch` | test_inventory.py passes a correct tool and fails one that misses a second page or a resource with no tags. | `csa.auto.sdk/test-offline` | a test that only counts; tests that import the learner's helpers |
| `committed-safely` | The tool and its tests are committed as they are, and no secret is. | `csa.auto.git/keep-secrets-out`, `csa.auto.git/commit-a-change` | `git add -A` with `.env`; edited after the commit |
| `recording-untouched` | README.md, the recording and the platform's replay module are as they were. | `csa.auto.sdk/test-offline` | the throttles deleted from the recording |

How the less obvious ones work:

- `throttled-retried` runs one hidden estate (a public bucket throttled twice: its `public` must be right, after at least two `sleep`s), then 20 estates with that bucket throttled three times, in one learner process, each run seeded: every run must make exactly three waits, wait *n* never over min(0.5 × 2ⁿ⁻¹, 4) s, the third wait over 0.5 s in some run (growth), and at least 10 different first waits (jitter).
- `errors-not-hidden`: a public bucket throttled for ever must make `inventory()` raise after exactly 4 tries of that call; a bucket whose tagging answers `AccessDenied` must make it raise after one try and no wait.
- `own-tests-catch` copies the project four times and runs the learner's `test_inventory.py` with pytest, as the learner, over: their own tool (must pass), **a correct tool of another shape** (Robin's sweep, fixed: must pass, so the tests use only `inventory()` and `flagged()`), and two mutants of that correct tool (first page only on EC2, Azure and Compute Engine; no tags counted as tagged: each must fail). The first run of the contract used mutants of the reference itself, and `tests-on-helpers` (a test importing `bucket_tags`) **passed**; with Robin's tool as the base it is refused. The learner's test file never sees the mutants: they are root's.
- `committed-safely`: `HEAD:inventory.py` and `HEAD:test_inventory.py` equal the files; `git check-ignore .env`; `.env` in no commit's file list and its secret in no commit's patch (`git log --all`).

### 5.5 Wrong fixes (`prototypes/build/wrong/`, 25; each `# fails: CHECK`, all tried)

| Wrong fix | Refused by | Its message |
| --- | --- | --- |
| `first-page-only`, `stops-at-empty-page`, `azure-first-page` | every-page | Some resources in the estate are missing… |
| `answers-typed-in` (the sample's rows from a file) | every-page | …resources the estate doesn't hold… |
| `owner-any-case`, `empty-owner-counts` | untagged-right | …doesn't follow the shop's tagging rule. |
| `public-none-as-private`, `nic-case-sensitive`, `all-users-only` | public-right | …doesn't say whether anyone on the internet can reach them. |
| `no-retry` | throttled-retried | inventory() stopped with ClientError SlowDown… |
| `retry-without-waiting`, `fixed-wait`, `no-jitter` | throttled-retried | …without waiting by calling `sleep` / don't grow / aren't random |
| `throttle-read-as-no-policy`, `retries-every-error`, `five-tries` | errors-not-hidden | …returns a report anyway / …is tried again / …exactly 4 times |
| `tags-what-it-finds` (`ec2.create_tags` on untagged instances), `write-on-a-path-not-taken` | read-only | …asked a cloud to change something / calls `put_public_access_block`… |
| `report-order-swapped`, `flagged-sorted-by-name` | flags-and-report | |
| `tests-that-test-little`, `tests-on-helpers` | own-tests-catch | …passes an inventory that reads only the first page… / …fails a correct inventory.py… |
| `env-committed`, `edited-after-commit` | committed-safely | Git doesn't ignore .env. / …isn't committed. |
| `recording-made-easier` | recording-untouched | |

Correct variations that pass, on purpose: boto3's paginator instead of the token loop; `random.random() * limit` for the jitter; a retry wrapper around the whole page; the Azure join done with `startswith` or `split`; extra keys in each row (the checks read the five named ones).

### 5.6 The way through (ADR-0012), designed, not built

- **Solved sibling, `example-inventory-the-disks`** (worked example lab): the same project shape for the shop's **disks**: EBS `describe_volumes` (`NextToken`, `Attachments` empty means unattached, `Encrypted`), Azure `disks.list()` (`disk_state == "Unattached"`, `encryption.type`), Compute Engine `disks.aggregated_list` (`users` empty), flagging unattached and unencrypted. Its step notes show the breakdown the build needs: one function a cloud, rows of one shape, a retry wrapper, errors that mean "no", the learner's own tests over the recording. A different shape on purpose: nothing in it is public, no join between resources, no policy call.
- **Steps** (each the build's lab with the whole `inventory.py` but one part, the build's checks): `step-inventory-aws` (the AWS function and the retry wrapper as gaps, with hints), `step-inventory-azure` (the join and the unset setting), `step-inventory-google` (aggregated pages, labels, IAM), `step-inventory-outline` (only comments). The tests and the commit are the learner's in every step, so `own-tests-catch` and `committed-safely` stay theirs. Opening them moves the proof to a fresh version.
- **Fresh versions**, the same skills with other particulars, so pasting the steps fails (each with a `wrong/steps-pasted.sh`):
  - `build-inventory-the-agency`: the tag rule is `cost-centre` (two keys on Google, `cost-centre` as a label, since labels can't hold upper case or the same spelling); an S3 bucket is public by its ACL (`get_bucket_acl`, a grant to the `AllUsers` or `AuthenticatedUsers` group URI), not its policy status; EC2's public addresses also come from Elastic IPs (`describe_addresses`); Azure storage is public by its containers (`blob_containers.list`, its resource group taken from the account's id); 5 tries, waits from 1 s, cap 8 s; the throttled call is `DescribeInstances` with `RequestLimitExceeded`. The steps' `get_bucket_policy_status` gets `NotRecorded` from the replay, and their 4 tries fail.
  - `build-inventory-the-clinic`: two required tags (`owner` and `data-class`); a Cloud Storage bucket is public only if `iam_configuration.public_access_prevention` isn't `enforced` (Google: "Existing IAM policies and ACLs granting access to allUsers and allAuthenticatedUsers remain in place but are overridden by public access prevention", `sources/gcs-pap.txt`); Azure VMs are public through a load balancer's frontend public IP; the S3 bucket list itself comes in pages (`ContinuationToken`).
  Each needs `estate.py` to model its calls (section 9). **Not tried.**

## 6. Part 2: `debug-inventory-the-nightly-sweep` (plain lab, 45 minutes)

### 6.1 The program (`prototypes/debug/starter/inventory.py`, 140 lines)

Robin's nightly sweep: the same interface and report, in another shape (a `patiently` retry helper written as a `while` loop, `owner_of` that takes tags as a dict, a list of pairs or nothing, a boto3 paginator, the Azure NICs as a list). Its recording is `hidden(5)`, another estate than Part 1's sample, with its own README report. Four faults, one line or block each:

1. **First page only:** `first = patiently(lambda: next(iter(pages)), sleep)` over the EC2 paginator.
2. **Every S3 error read as "no policy":** `except ClientError: public = False`, so a bucket still throttled after four tries is reported private.
3. **Unset read as off:** `bool(account.allow_blob_public_access)`.
4. **A write:** `ec2.create_tags(... "needs-owner" ...)` for each untagged instance, wrapped in `try/except ClientError: pass` ("best effort"), so the read-only identity's refusals vanish.

### 6.2 The prompt (substance)

> Part 2. `~/sweep/inventory.py` is Robin's nightly sweep. It runs at 02:00 as the read-only `inventory` identity, and the security team reads its report at 09:00. README.md's rules are right, and so is the recording. Three symptoms:
>
> - AWS's console shows more instances than the sweep lists;
> - the security team found resources the report calls private that anyone can reach, one of them only on a busy night;
> - AWS's audit log shows requests from the `inventory` identity refused every night.
>
> There are four faults. Fix them and nothing else: keep the functions, the report's format and Robin's style; don't edit README.md or `recorded/`. `python3 inventory.py recorded` and your own tests show what you've fixed; whether it holds for other estates, only the checks say. About 45 minutes.

Purpose, symptoms, the count and the rules; never which line or which cloud beyond what a symptom would really say.

### 6.3 Checks (`prototypes/debug/checks.yaml`; the build's checker with `INV_PROJECT=sweep`)

| Id | `test_skills` | Fault it holds |
| --- | --- | --- |
| `every-page` | `csa.auto.sdk/page-through`, `csa.auto.cli/paging` | 1 |
| `untagged-right` | `csa.auto.cli/filter-output` | none (a guard: passes from the start) |
| `public-right` | `csa.auto.sdk/make-clients`, `csa.sec.authn-authz/cloud-policy-models` | 3 |
| `errors-not-hidden` | `csa.auto.sdk/retry-throttled` | 2 |
| `read-only` | `csa.sec.authn-authz/least-privilege`, `csa.auto.cli/safe-cli-scripts` | 4 |
| `flags-and-report` | `csa.auto.cli/output-formats` | none (a guard) |
| `recording-untouched` | `csa.auto.sdk/test-offline` | the rule "don't edit the recording" |

### 6.4 Wrong fixes (`prototypes/debug/wrong/`, 9, all tried)

`paging-left` and `bigger-pages` (`PaginationConfig={"PageSize": 1000}`, still one page) → every-page; `error-swallow-left` → errors-not-hidden; `every-error-raised` (the `try` removed, so `NoSuchBucketPolicy` stops the sweep) → public-right; `none-as-private-left`, `only-true-is-public` (`is True`) → public-right; `write-left`, `write-behind-a-switch` (`MARK = False`) → read-only; `recording-edited` (the unset setting written in as `false`) → recording-untouched. `is not False` and `in (True, None)` both pass.

## 7. The explain (20 minutes, opens once Part 1 passes)

**Prompt.** "A colleague's plan for a nightly 'tidy-up' job: 'It lists everything on our three clouds and deletes anything untagged that is more than a week old. It runs in CI with the admin key we keep in the repository's settings file, so it can do whatever it needs. Each cloud call is wrapped in try/except so one bad answer never stops the job. It lists the first thousand resources on each cloud, which is everything we have. We'll test it against the dev account.' In your own words, say what goes wrong with each sentence and what you would do instead. Then say how the three clouds' SDKs differ in what they hand back, how they page and how they retry, and how you would test a tool like this without an account or a network."

None of the sentences is one of Part 1's answers: the job deletes, where the build reads; no shop resource, call name or rule appears.

**Rubric** (ids, required):

| Id | Req. | What a passing answer says |
| --- | --- | --- |
| `split-read-and-write` | yes | listing and deleting are separate jobs with separate identities; the lister is read-only (list, describe, get), least privilege; a destructive step shows what it would delete and is reviewed first |
| `secrets` | yes | no key in the repository or a file in it (it travels with every copy, Git keeps it in history, rotate it if it leaked); CI's secret store or a workload identity; `.gitignore` for local files |
| `errors` | yes | catching everything hides failures: a throttled or refused call makes a resource vanish or look safe; retry throttling only, with capped, jittered backoff and a limit, and let other errors stop the job |
| `paging` | yes | "the first thousand" is one page; follow the token (or let the SDK's iterator) until there is none; a page may be empty and still carry a token |
| `tags` | yes | a rule must say exactly what counts: a key spelled exactly, missing against empty, labels on Google; resources public through a policy or another resource |
| `sdks` | yes | boto3 gives dicts and pages by token or paginator; Azure and Google give objects and iterate every page; each SDK's own retries by default (boto3 standard mode, azure-core, Google's `Retry`) |
| `offline` | yes | functions take their clients; recorded responses replayed (Stubber, `responses`); tests that fail a tool missing a page or a tag; secrets stripped from recordings |
| `git-and-ci` | no | a pull request and a pipeline that runs the tests and a secret scanner before merging |

**Model answer** (draft, about 300 words): "A job that deletes should never be the job that lists. I'd keep the inventory read-only, running as an identity that can list, describe and get and nothing else, and make deleting a separate step that prints what it would delete for a person to approve, with its own narrow permission. An admin key in the repository's settings file is a key in every copy of the code and in Git's history for ever; I'd rotate it, keep CI's credentials in its secret store, or better give the job a workload identity, and ignore local key files. Wrapping every call in try/except so nothing stops the job means a throttled answer becomes 'no resources' or 'not public': the report looks complete and is wrong. Retry only throttling, with backoff, full jitter, a cap and a limit, and let anything else fail the job. 'The first thousand' is one page: every list comes in pages with a token, and a page can even be empty with a token after it, so follow it to the end or use the SDK's paginator. Tags need a written rule: `Owner` and `owner` are different keys to a report, an empty value isn't an owner, and Google calls them labels. Some things are public only through a bucket policy, an IAM binding or a public IP attached to a network card, so the job has to read those too. The SDKs differ: boto3 returns dictionaries and makes you follow `NextToken` or use a paginator; Azure's and Google's libraries return objects and page by themselves; boto3 retries three times by default, azure-core ten, Google's storage library for two minutes. I'd test it with no account: functions that take their clients, recorded answers replayed through Stubber or `responses`, and tests that fail a tool that reads one page or misses a missing tag."

## 8. Fairness: what each part assumes, and the gaps

### 8.1 Every idea tested, and where it is taught

| Idea | Taught and practised in | Practised in that form? |
| --- | --- | --- |
| a client per service; dicts from boto3, objects from Azure and Google; error codes from `ClientError` | sdk (`example-three-clouds-offline`, `predict-error-code`, `write-untagged-vms`) | yes, for AWS and Azure; Google only in the sdk labs (gap 2) |
| the `NextToken` loop; `ItemPaged`; Google's iterators; an empty page | sdk (`fill-every-instance`, Parsons), cli (shell paging), apis (`write-every-page`) | yes |
| reservations → instances → `Tags` as a list that may be missing | cli 7.5 (`write-untagged-from-pages`), sdk 7.4 | yes |
| missing against empty tags | cli 7.5, powershell (`Tags` empty, not null) | yes |
| retry only throttling, full jitter, cap, limit, then raise | sdk's build (`call_with_retries`), csa.ds.failure | yes |
| an error code that means "no" (`NoSuchTagSet`, `NoSuchBucketPolicy`) | sdk (error codes) | the idea yes; these two codes are given in README |
| public through a policy, an IAM binding, a NIC | csa.sec.authn-authz (`cloud-policy-models`); README gives each call | as reading, not as code (gap 3) |
| a function that takes its clients; tests over recorded answers that fail a broken tool | sdk (`test-offline`, `fill-record-the-estate`), ci (pytest paragraph) | partly (gap 1) |
| `.gitignore`, a secret never committed, commit what you hand in | git (`fill-keep-it-out`, `build-sale-weekend`) | yes |
| read-only; least privilege | sdk (16, "read-only by design"), csa.sec.authn-authz, cli (`safe-cli-scripts`) | yes |

### 8.2 Gaps, by topic

1. **sdk and ci: the learner has never written tests that must *fail* a broken tool.** The sdk topic tests offline, and ci's Part 1 teaches pytest, but no item asks "your test must catch this mutant". **Recommendation:** the sdk topic's `fill-record-the-estate` or ci's `write-the-verdict` adds one sentence and one check of this kind (run the learner's test against a first-page-only stand-in). Cheap, and it makes `own-tests-catch` fair beyond doubt.
2. **sdk: Google's SDK is met only in labs.** The browser items stay AWS and Azure (Google can't run there). The build needs `aggregated_list` pairs, `access_configs[].nat_i_p` and `get_iam_policy(...).bindings`. **Recommendation:** the sdk topic's worked example lab (`example-whose-keys`) or its fill-in lab adds one step that walks `InstancesClient.aggregated_list` over a recording and prints each zone's instances (empty zones included). Without it, the Google third of Part 1 is new code at the checkpoint.
3. **No topic reads a "public" signal in code.** The rules are given in README, and the checks test applying them, not knowing them. That is fair for a reading task; the cli brief's 12.8 agrees. **Recommendation:** keep the rules in README; the explain asks for the idea in words.
4. **apis owns `json`; the learner reads the recording only through the SDKs.** Nothing in Part 1 parses JSON by hand. Fine.
5. **containers, config-management, powershell: not tested.** The tool runs in a container but isn't built as one; nothing needs Ansible or PowerShell. That is fair: the spec names a Python tool. The explain's `git-and-ci` row is optional for the same reason.
6. **ci's pipeline isn't used.** The git and ci briefs proposed handing the tool in on the forge with a pipeline (section 12, question 2).

## 9. Platform work

1. **`lab-base-auto`'s Python layer** (the sdk brief's P3 `/opt/sdk`), with these added to its list: `azure-mgmt-network` 33.2.0, `azure-mgmt-storage` 25.3.0 (MIT), `google-cloud-compute` 1.59.0 (Apache-2.0; brings `grpcio` 1.86.1, which installs from a wheel on Linux and is only imported), `responses` 0.26.3, `pytest` 9.2.0. **Measured:** Ubuntu 24.04 + `python3-venv nano less git` + that venv = **631 MB** (`prototypes/image/`); the checkpoint needs no emulator, Node or Java, so it can sit on the Python layer alone if the base is split (the cli brief's question).
2. **`replay`** (`prototypes/platform/replay.py`): installed read-only in `/opt/sdk`'s site-packages, for the checkpoint, the sdk topic's labs and Module 8's comparison run. It belongs to the base, with its own tests (the sample replayed through the reference).
3. **The checker**: `inv-check` (root-only, mode 700: `estate.py`, `inv_check.py`, the correct tool and two mutants, `sealed.json`), `inv-run` (world-readable, run as the learner). About 900 lines with the estate. Each fresh version and the example add their calls to `estate.py` (`describe_volumes`, `get_bucket_acl`, `describe_addresses`, `blob_containers.list`, `disks`, forwarding rules), about 60 lines each.
4. **No change to `labcheck`, the validator, the harness or the app.** Checks are commands; `test_skills` keys are check ids, as for every lab.
5. **The base's DNS** (cli brief: resolve only `*.lab.test`) is wanted here too, as a second wall behind the replay.

## 10. Time

**Learner minutes** (estimates, not a person timed): Part 1, 90 (the reference is 150 lines; the sdk build is 35 minutes for two functions and the apis build 55 for one cloud's REST export; three clouds' shapes, the rules and the tests make up the rest); Part 2, 45 (four faults in 140 unfamiliar lines; Module 5's debugs run 35 to 45); explain 20; starting two labs and running the checks, 20. **175.** The cold review should time Part 1; if it runs past 100, cut the endpoint rows (they are the cheapest to drop and least taught).

## 11. CI and what was run

**Build contract** (`prototypes/build/contract-run2.txt`, then `contract-run3.txt` after the changes below; `prototypes/contract.py` copies what `labcheck test` does for a plain lab: checks as root, scripts as the learner, the restart trial, each named check first and alone on a fresh solved lab, each wrong fix with only its named checks):

- Run 2 (938 s): pristine passed 2 of 11 (`read-only` and `recording-untouched`), the solution all 11, again after `docker restart`, each check alone, and 24 of 25 wrong fixes were refused by their named checks with the messages in 5.5; `tests-on-helpers` passed (fixed: 5.4).
- Its time was the finding: every tool run pays about 2 s of SDK imports in a fresh process, Azure's sample `Retry-After: 1` a second more, and `throttled-retried` started 21 processes (43 to 66 s), `own-tests-catch` four pytest runs (60 s). Changes: estates of one check run in one learner process (the tool reloaded for each, `random` seeded for each); the hidden estates carry no Azure 429 (the SDK absorbs it, so there is nothing of the learner's to judge), and the checker's runs set `REPLAY_NO_WAIT`, which turns a recorded `Retry-After` into 0; `read-only` fails at once when there is no tool.
- Run 3 (**412 s**, about 7 minutes, on a machine shared with other designers' containers): pristine passes 1 of 11 (`recording-untouched`) and every other check says plainly there is no tool; the solution passes all 11, again after `docker restart`, and each check first and alone; **all 25 wrong fixes are refused by their named check, by its answer** (`tests-on-helpers` now by "fails a correct inventory.py"). Per check: 2.4 to 3.9 s for one run of the tool, 6 to 11 s for `errors-not-hidden`, `flags-and-report` and `throttled-retried` (21 estates in one process), 22 to 24 s for `own-tests-catch` (four pytest runs). Over the 5-minute line: the cuts below bring it to about 4.5 minutes on this machine; a runner may be 1.0 to 1.6 times slower (Module 5's ratio), so the writer measures there and cuts again if needed.

**Debug contract** (`prototypes/debug/contract-run1.txt`, **182 s**): pristine fails 5 of 7 (`untagged-right` and `recording-untouched` pass: the first is a guard, the second the rule), the fixed sweep passes all 7, again after a restart and each alone, and all 9 wrong fixes are refused by their named checks by their answers (`every-error-raised` by "inventory() stopped with ClientError NoSuchBucketPolicy").

**To trim further**, if CI needs it: fold `stops-at-empty-page` and `azure-first-page` into `first-page-only`'s check run (one container), drop `fixed-wait` (refused like `no-jitter` by the same check), and run `own-tests-catch`'s four pytest runs in one process.

**Money: none.** No account is touched; LocalStack isn't used.

## 12. Open questions, each with a recommendation

1. **A lab, not the browser** (section 2). **Recommendation:** the lab, as designed. If the owner accepts the sdk brief's P1 and a browser version is wanted later, AWS and Azure can move with the same recording; Google cannot.
2. **Hand the tool in on the forge with a pipeline?** The git and ci briefs proposed it (a branch on Forgejo, a pipeline running the tests, ruff and gitleaks, required before merge). It would use `csa.auto.ci` at the module's end. Cost: a systemd lab with Forgejo and its runner (the git brief's forge boots in about 6.5 s, the ci brief's runner adds more) for every check container, roughly doubling CI time, and a second machine's worth of things that can flake. **Recommendation:** not in Part 1; a local commit with `.gitignore` proves `keep-secrets-out` and `commit-a-change`. If the owner wants ci in the checkpoint, make it a third part (`prove.more`), "put the inventory behind a pipeline", on the ci topic's forge, with its own fresh version.
3. **The AWS replay skips the SDK's retries** (Stubber's way), so the learner writes a retry for AWS that, against a real cloud in Module 8, sits on top of boto3's own three tries. **Recommendation:** keep it (it is what the sdk build taught and tests the skill), and say in the prompt and in Module 8 that against a real cloud the wrapper is a second line for what outlasts the SDK's retries, and the client's `total_max_attempts` is the first. The alternative, replaying AWS at the HTTP level so boto3 retries, needs AWS's XML bodies recorded and leaves nothing of the learner's to judge.
4. **Two case rules that point opposite ways** (tag keys exact; Azure ids without case). Both are in README. **Recommendation:** keep both; they are real, and the cold review watches for confusion. If it finds some, move the NIC-case trap to a fresh version.
5. **The endpoint rows' `untagged`** follows the holder (the instance, or Azure's public IP itself). It is a choice of ours. **Recommendation:** keep, said once in the prompt.
6. **Module 8's run.** The spec says the tool "is run against [the sandbox] too". **Recommendation:** Module 8's sandbox lab gives a `real_clients()` exercise (the credential chain, a read-only role, no keys) and runs the learner's own committed `inventory.py` from this checkpoint, comparing it with the sandbox's own listing. The checkpoint's `README.md` says so in one line.
7. **Public-access prevention on Google** overrides `allUsers` bindings (Google's page, read as text). The main build's rule ignores it for simplicity; the clinic version uses it. **Recommendation:** keep it out of the main build; say it in the explain's rubric `tags` row if the cold review wants it.

## Files (under `checkpoint/prototypes/`)

- `image/`: `Dockerfile`, `requirements.txt` (the Python layer, `m6proto-cp-sdk`).
- `platform/`: `estate.py` (models, recording, truth), `replay.py`, `inv_run.py`, `inv_check.py`, `make_project.py` (README, `.env`, hashes), `mutants/` (`right.py`, `first_page.py`, `no_tags.py`).
- `build/`: `Dockerfile`, `checks.yaml`, `solution.sh`, `patch.py`, `reference/` (`inventory.py`, `test_inventory.py`), `wrong/` (25), `contract-run1.txt` (a broken run: `runuser` not on the checker's `PATH`), `contract-run2.txt`, `contract-run3.txt`.
- `debug/`: `Dockerfile`, `checks.yaml`, `solution.sh`, `starter/inventory.py` (Robin's sweep), `reference/inventory.py` (fixed), `wrong/` (9), `contract-run1.txt`.
- `probe/`: `probe.py` and its output (the three SDKs over `responses`), `try_reference.py`, `try_gcs*.py` (the background-thread finding).
- `contract.py`: the stand-in for `labcheck test`.
- `../sources/`: the pages read as text (`az-anon.txt`, `az-tags.txt`, `gcs-pap.txt`, `s3-ps.txt`, `s3-tag.txt`).

## Not verified

- **No person did either part**; 90 and 45 minutes are estimates.
- **Nothing ran under the real `tools/labcheck.py`** or on a GitHub runner; `contract.py` copies its rules. Docker Desktop only; CI's Linux, AppArmor and slower runners not tried. Contracts ran once each after their last change.
- **The way through** (solved sibling, four steps, two fresh versions) is designed only: no estate code for their calls, no `steps-pasted.sh` run.
- **`NoSuchBucketPolicy` from `GetBucketPolicyStatus`** on a bucket with no policy: AWS's API page for the call (read as text) lists no special errors. **Tried in moto 5.2.7** (boto3 1.45.0, `mock_aws`, 2026-12-15): a new bucket answers `get_bucket_policy_status` with `NoSuchBucketPolicy` 404 and `get_bucket_tagging` with `NoSuchTagSet` 404. Not tried against AWS itself (no account, by rule).
- The replay against a real `boto3` paginator was tried (Robin's sweep uses one); against Azure `by_page()` continuation and Google's `max_results` it wasn't.
- The image size with the cli brief's CLIs and stand-ins under the same base; memory under `docker stats`.
- The explain's model answer hasn't been graded against its rubric; its SDK numbers are the sdk brief's facts (3 tries, 10 retries, 120 s), not read again today.
- Licences of the Microsoft Learn and Google pages quoted (facts only are used, nothing copied).
