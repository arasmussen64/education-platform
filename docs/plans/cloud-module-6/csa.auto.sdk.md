# Writing brief: `csa.auto.sdk` (topic 68), Cloud SDKs in Python

Design only; nothing here is in the repository. Written 2026-12-15 against `main` at `7c4fdf88`. Sources were fetched as raw pages with `curl` into `sources/` beside this file and turned to text by `sources/totext.py`; each fact says "read as text" or "not read". Everything marked **tried** ran on 2026-12-15 on the owner's PC: CPython 3.14.10 in a uv venv (`prototypes/.venv`), Pyodide 314.0.7 (Python 3.14.2, the version the app ships) under Node 24.17.0 on Windows and under `node:24-slim` (Linux) in Docker, and one prototype lab image in Docker Desktop. Prototype files are under `prototypes/` and cited by path.

## 1. What the learner will be able to do

1. **Make a client** for each cloud's Python SDK (boto3; the Azure SDK's `azure-mgmt-*` and `azure-storage-blob`; `google-cloud-storage`), point it at a region or an endpoint, call an operation with keyword arguments, read the answer (a dict from boto3, objects with attributes from Azure and Google), and catch each SDK's error and read its code.
2. **Say which credentials a client will use**, from each SDK's chain (code, environment, profile or file, then the machine's own identity), and keep keys out of code.
3. **Page through** every result: boto3's paginators and tokens by hand, Azure's `ItemPaged` and `by_page()`, Google's iterators and `pages`, and the traps (the first page only; Google's `max_results` is a total, not a page size).
4. **Retry when throttled**: know what each SDK retries by default and how to change it; write a retry for a throttled call with capped, jittered backoff that gives up and never retries what isn't throttling.
5. **Test SDK code offline** against recorded responses: record answers once, store them as JSON without secrets, and replay them (botocore's `Stubber`, the `responses` library) into functions that take their client as an argument.

**The six-month core** (the review pool is built round it):

- A client is the SDK's object for one service; the SDK turns your keyword arguments into a signed HTTP request and the answer back into Python. boto3 gives dicts; Azure and Google give objects.
- Credentials passed in code win over everything; next the environment; then the profile or credential file; last the machine's own identity (instance role, managed identity, attached service account). Keys never go in code.
- Every list is paged: S3 up to 1,000 a page, Azure Blob up to 5,000, Cloud Storage up to 1,000 recommended. Follow the token until there is none, or let the SDK's iterator do it.
- Throttling is the service saying "slower": 429, or a 503 with a code such as `SlowDown` or `RequestLimitExceeded`. Every SDK retries it by default a few times with backoff; retry it with capped, jittered backoff and a limit, and don't retry `AccessDenied`.
- Code that takes its client as an argument can be tested with recorded answers, with no account and no network.

## 2. Prerequisites and terms

**Recommended `prerequisites:`** `[py.m6.checkpoint, csa.auto.cli, csa.auto.apis]`, replacing the outline's `[csa.m1.checkpoint, py.m6.checkpoint]`.

- `py.m6.checkpoint`: functions, dicts, lists, `try`/`except`/`raise`, files, `lambda` (taught in several Python topics), tests that call functions.
- `csa.auto.cli` (66): profiles, `~/.aws/config` and `credentials`, `az login`, `gcloud auth`, named profiles, output as JSON, pagination from the shell. This topic says "the same files the CLI reads" and never teaches the files again.
- `csa.auto.apis` (69): **JSON**, REST with authentication, status codes (429, 503), `Retry-After`, rate limits. **This is a change of order** (section 12, question 1): an SDK is a wrapper round REST calls, and this topic's recorded responses are JSON files. If 69 stays after 68, this topic needs a 300-word JSON primer and a paragraph on 429 and `Retry-After`, and 69 says less about them.
- Module 5's `csa.ds.failure` (62): **retry, exponential backoff, jitter (full jitter), retry budget**, the AWS SDKs' token bucket (its `est-sdk-quota`). Used, never redefined.

**What Python Foundations did not teach, and this topic must** (searched `content/topics/py.*` on 2026-12-15): classes and objects with attributes (no lesson defines a class; this topic never asks the learner to write one, only to use objects a library returns), keyword arguments (one mention, as an error), `**kwargs` unpacking, `dict.get` (absent), attributes on an exception (`err.response`), and `json` (a "later modules bring it" line). Part 1 teaches the four the items use (calling with keyword arguments, `**` to pass a dict of them, `.get`, attributes), each in a short paragraph with one example.

**Terms this topic defines** (searched every `glossary.yaml` on 2026-12-15):

| Term | Aliases | Note |
| --- | --- | --- |
| **SDK** | software development kit | `csa.ds.failure` says it in plain words only |
| **SDK client** | | "client" alone is too wide (`OAuth client` is taken) |
| **credential chain** | credential provider chain, default credential chain | |
| **DefaultAzureCredential** | | the class name is the word people use |
| **Application Default Credentials** | ADC | |
| **pagination** | paging | |
| **paginator** | | boto3's word |
| **continuation token** | page token, next token | |
| **API throttling** | request throttling | **`throttling` is taken** by `csa.linux.cpu` (CPU throttling). This topic's lesson must write "API throttling" or "throttled request" at the first use, so the app doesn't mark the CPU meaning |
| **retry mode** | | boto3's `standard`, `adaptive`, `legacy` |
| **recorded response** | recording, cassette | |
| **replay** | | |
| **dependency injection** | | used at the depth "a function takes the client it uses as an argument". If `csa.se.testing` (Module 7) wants it, it is taken here first |

**Used, never redefined:** credential, token, access token, workload identity, least privilege (`csa.sec.authn-authz`), secret, secret scanner (`csa.sec.secrets`), IMDS (`csa.linux.boot`), region (`csa.ds.availability`), rate limiting (`csa.net.troubleshooting`), retry, exponential backoff, jitter, retry budget (`csa.ds.failure`), idempotent (`csa.net.http-semantics`). Left to neighbours: **named profile, shared config file, `--query`/JMESPath** (66, `csa.auto.cli`), **JSON, YAML, REST, status code, `Retry-After`, rate limit headers** (69, `csa.auto.apis`), **test double, mock, fake** (Module 7's `csa.se.testing`; this lesson says "stand-in" in plain words). Taken words to avoid as glossary terms: `stub` (`py.spec-to-program`: a placeholder function) and `exception` (`csa.sec.vulnerabilities`: a policy exception). The lesson says "botocore's Stubber" as a name and "Python exception" in plain words.

## 3. Skills

| Skill | What it covers |
| --- | --- |
| `make-clients` | `boto3.client`, `boto3.Session(profile_name=...)`, `region_name`, `endpoint_url`/`AWS_ENDPOINT_URL`, `Config`; `ComputeManagementClient(credential, subscription_id)`, `BlobServiceClient.from_connection_string`; `storage.Client(project=...)`, `STORAGE_EMULATOR_HOST`; keyword arguments and `**`; dicts against objects; `ClientError` and `err.response["Error"]["Code"]`, `HttpResponseError` and `.status_code`, Google's exception classes (`TooManyRequests`, `NotFound`). Doing skill. |
| `credential-chains` | The three chains in order (facts 6 to 8); code beats environment beats profile beats machine identity; `AWS_PROFILE`; DefaultAzureCredential's order and `AZURE_TOKEN_CREDENTIALS`; ADC's three places; why a script asks for no keys and runs as a read-only identity; what the Uber 2016 story cost. Recall-heavy; proven in the debug lab (`runs-as-readonly`, `no-keys-in-code`). |
| `page-through` | Page caps (1,000, 5,000, 1,000); boto3 paginators and `PaginationConfig`; tokens by hand (`ContinuationToken` for S3, `NextToken` for EC2: the name differs by API); `ItemPaged` iterates every page, `by_page()` gives pages and `continuation_token`; Google's iterators, `.pages`, `page_size` against `max_results`. **Calculation: three estimates** (pages and requests). |
| `retry-throttled` | Which answers are throttling; boto3's modes and defaults (standard, 3 tries, 1 s throttling base, 20 s cap; adaptive; legacy, 5 tries); azure-core's `RetryPolicy` (10 retries, 0.8 s factor, 120 s cap, `Retry-After` honoured, first retry at once); Google's `Retry` (1 s, ×2, 60 s, 120 s deadline); `total_max_attempts` against `max_attempts`; your own wrapper: throttling codes only, full jitter, cap, a limit, re-raise. **Calculation: three estimates** (a wait's limit, the worst total wait). |
| `test-offline` | Functions that take their client; `Stubber` (`add_response`, `add_client_error`, expected parameters, `assert_no_pending_responses`) and that it skips the SDK's own retries; `responses` for Azure and Google; recording with hooks (botocore's `after-call`, azure-core's `raw_response_hook`, a `requests` response hook); storing as JSON (dates come back as text; drop request ids, keys, tokens, account ids); testing the second page, the throttled call, the empty list, the missing tag. Feeds Checkpoint 6. |

Five skills; each is taught (section 4), practised (7), proven (8) and has at least two come-back questions (9).

## 4. Lesson plan

About 4,300 words in three parts of about 30 minutes, cut at the checks. No reading can be copied (section 6), so the lesson's own text carries every item. Main resource: boto3's paginators guide, linked, `optional: true`.

**Puzzle** (first inside `<Intro>`; 33 words; answer 101):

> `<Puzzle question="A script asks S3 for the objects in a bucket and counts them: 1,000. The console says the bucket holds 23,500. The script raised no error. What happened?">`
>
> The script read one page. S3 answers a listing with at most 1,000 objects and a token that says "there's more". A script that never sends the token back gets the first 1,000, with no error, because nothing went wrong: it simply stopped asking. Every cloud's lists work like this, with different page sizes and different names for the token, and every SDK has a way to follow the token for you. Missing it is the commonest bug in cloud scripts, and this lesson's first big idea.

**Part 1: a client, its answers, its credentials** (about 1,500 words).

1. **What an SDK is.** A library that turns a Python call into the signed HTTPS request topic 69 made by hand, and the JSON back into Python; it also signs, retries and pages. One picture of the trip (`<Figure>` 1). Install names: `boto3`, `azure-identity` plus `azure-mgmt-compute` and friends, `google-cloud-storage`.
2. **Python you need for it** (short, worked): calling with keyword arguments (`s3.list_objects_v2(Bucket="shop-logs")`); passing a dict of them with `**`; `page.get("Contents", [])` for a key that may be missing; `vm.name`, an attribute of an object a library hands back. The learner never writes a class.
3. **Three clients side by side**, each listing one thing: `boto3.client("s3").list_buckets()` gives a dict (`["Buckets"][0]["Name"]`); `ComputeManagementClient(credential, subscription_id).virtual_machines.list_all()` gives objects (`vm.name`, `vm.tags`, a dict or `None`); `storage.Client(project=...).list_buckets()` gives objects (`bucket.name`, `bucket.labels`). `<Check item="mcq-dict-or-object" />`
4. **Errors.** boto3 raises `botocore.exceptions.ClientError`; its `response["Error"]["Code"]` is the service's code (`AccessDenied`, `SlowDown`) and `response["ResponseMetadata"]["HTTPStatusCode"]` the status. Azure raises `HttpResponseError` with `.status_code` and `.error.code`; Google raises a class per status (`google.api_core.exceptions.TooManyRequests` for 429, `NotFound` for 404). Catch the specific error, read its code, and decide. `<Check item="predict-error-code" />` (predict the output: a `try` round a stubbed call printing the code).
5. **Where the keys come from: credential chains.** Each SDK looks in a fixed order and stops at the first that answers (facts 6 to 8): boto3 checks credentials passed in code, then `AWS_ACCESS_KEY_ID` and friends, then assume-role and web-identity settings, IAM Identity Center, the shared files (the profile from `AWS_PROFILE`, else `default`), and last the container's or the instance's role through the metadata service (IMDS, Module 1). DefaultAzureCredential: environment, workload identity, managed identity, then developer sign-ins (the Azure CLI's among them); `AZURE_TOKEN_CREDENTIALS` cuts it to one. Google's ADC: `GOOGLE_APPLICATION_CREDENTIALS`, then the file `gcloud auth application-default login` writes, then the attached service account from the metadata server. The rule that matters: **a key written in code wins over everything**, so it silently overrides the identity the machine or the job was given. `<Check item="mcq-which-identity" />`
6. **The `<Story>`** here (below).
7. **Pointing a client somewhere else.** `endpoint_url=` or `AWS_ENDPOINT_URL` (fact 9), a connection string for Azure Storage, `STORAGE_EMULATOR_HOST` for Google (fact 10): how the labs reach the stand-ins, and how tests at work reach an emulator. What the stand-ins are: moto (AWS), Azurite (Azure Storage), fake-gcs-server (Google Cloud Storage), and that nothing stands in for Azure's or Google's management APIs, which is why recorded responses exist. One sentence: LocalStack, the best-known AWS emulator, has needed an account since March 2026 (fact 21), so the labs use moto.

**Part 2: every page** (about 1,300 words).

8. **Why lists come in pages.** Caps (fact 11): S3 `ListObjectsV2` up to 1,000; Azure List Blobs up to 5,000; Cloud Storage `objects.list` recommends at most 1,000 and says to always check for `nextPageToken`. A page and a token; the token is opaque (S3's page says it "is obfuscated and is not a real key"). `<Check item="est-pages-to-list" />` (an estimate with its own numbers: 41,200 objects at 1,000 a page).
9. **Tokens by hand** in boto3: the loop with `IsTruncated` and `NextContinuationToken` into `ContinuationToken`; why `ContinuationToken=None` is refused (botocore validates parameters, so the first call omits it: hence the dict and `**`). EC2's `describe_instances` calls the same thing `NextToken` both ways: the names differ by API, so read the API's page.
10. **Let the SDK page.** boto3's `get_paginator("list_objects_v2").paginate(Bucket=...)` (fact 12; `PaginationConfig` with `PageSize`, `MaxItems`, `StartingToken`); Azure's `ItemPaged`: a plain `for` loop walks every page, and `.by_page()` hands out pages and remembers `continuation_token` (fact 13); Google's iterators: a `for` loop walks every page, `.pages` gives pages, `next_page_token` the token. **The trap:** in `google-cloud-storage`, `list_blobs(max_results=1000)` stops after 1,000 blobs in total; `page_size` is the page (fact 14). `<Check item="mcq-max-results" />`
11. **Paging at scale costs requests.** 2.3 million objects at 1,000 a page is 2,300 requests: against a throttling limit, a listing is a burst. `<Check item="parsons-token-loop" />` is not placed (Parsons goes on the ladder after the worked example).

**Part 3: throttling, retries, and testing without a cloud** (about 1,500 words).

12. **What throttling looks like.** EC2: `RequestLimitExceeded` from a token bucket per account and API (fact 15). S3: `503 SlowDown`. Azure Resource Manager: `429` with `Retry-After`, a token bucket per region of 250 reads and 25 a second for a subscription (fact 16). Cloud Storage: `429`, retried by the library. Throttling is answered by slowing down; a script that lists a big estate meets it.
13. **What the SDKs already do** (facts 1 to 5, 17 to 19), in a table: boto3 standard mode (the default in botocore since 1.44.0 of 10 November 2026), 3 tries in all, waits of a random time up to 1 s × 2^(n−1) for throttling (50 ms for other errors), never over 20 s, a retry quota of 500 tokens; adaptive mode adds a client-side rate limiter; legacy mode, 5 tries. `Config(retries={"mode": "standard", "total_max_attempts": 5})`, and the trap: `max_attempts` in a `Config` counts retries, in the config file it counts tries (fact 3). azure-core: up to 10 retries, waits of 0.8 × 2^(n−1) s after the first (the first retry is at once), never over 120 s, `Retry-After` obeyed; `retry_total=` on the client. Google: `Retry(initial=1, multiplier=2, maximum=60)`, 120 s deadline for storage; `retry=` per call. Say plainly where the published pages and the code disagree (fact 2, fact 18). `<Check item="typed-total-attempts" />`
14. **When you write a retry yourself**: around a call the SDK doesn't retry (a whole page loop resumed from a token, an API with no SDK, a test's stub). The four rules, each from topic 62: only throttling and transient codes; full jitter, a random wait up to a limit that doubles; a cap on the wait; a limit on tries, then re-raise. `<Check item="est-retry-wait-limit" />`
15. **Testing without a cloud.** Write functions that take their client (`def archive_size(s3, bucket, sleep):`): in production you pass a real client, in a test one that answers from a recording. Three ways in, all tried (section 5, facts 22 to 26): botocore's `Stubber` queues parsed answers and checks the parameters you sent, and skips the SDK's own retries (so a test of your own retry sees every error); the `responses` library answers `requests`' HTTP calls, which the Azure and Google SDKs make; moto pretends to be AWS in-process or as a server. **Recording**: a hook sees each real answer (botocore's `after-call` event, azure-core's `raw_response_hook`, a `requests` session's response hook); save it as JSON, then remove what mustn't be kept (request ids, the `Authorization` header, tokens, account ids, SAS signatures). Dates come back from JSON as text, and `Stubber` checks types, so a replay turns them back. `<Check item="mcq-stubber-retries" />`
16. **Read-only by design.** An inventory or a report uses only `List`, `Describe`, `Get`; it runs as an identity that can't write (least privilege, Module 4); and it can be tested against a recording before it ever meets a cloud. This is Checkpoint 6's tool.

**`<Recap>`:** five bullets, the six-month core.

**Placed checks (8):** `mcq-dict-or-object`, `predict-error-code`, `mcq-which-identity`, `est-pages-to-list`, `mcq-max-results`, `typed-total-attempts`, `est-retry-wait-limit`, `mcq-stubber-retries` (eight; drop `predict-error-code` to the ladder if part 1 runs long). None echoes its paragraph: each asks a case the paragraph doesn't work (section 7 gives each its own numbers and story).

**`<Story>`** (after idea 5): **"Uber's leaked cloud key, 2016"**, `source="https://www.ftc.gov/news-events/news/press-releases/2018/04/uber-agrees-expanded-settlement-ftc-related-privacy-security-claims"`, `sourceTitle="Uber Agrees to Expanded Settlement with FTC Related to Privacy, Security Claims"`, `license="Public domain (US government work)"`. Read as text on 2026-12-15 through the Wayback Machine's raw copy (`sources/ftc4.txt`; ftc.gov refused `curl`). What the release says, and no more: in November 2016 Uber learned that intruders had got into consumer data on its cloud provider's storage "by using an access key an Uber engineer had posted on a code-sharing website"; they downloaded unencrypted files with more than 25 million names and email addresses, 22 million names and phone numbers and 600,000 names and driver's licence numbers; Uber paid them $100,000 through its bug bounty programme and told neither consumers nor the FTC until November 2017. The lesson to keep: a key in code travels wherever the code does, and a credential chain lets code carry none. **Don't add** "GitHub", "private repository" or "AWS": the release says "code-sharing website" and "third-party cloud provider". The writer reads it again.

**`<Figure>` ideas** (both new; `web/src/figures/` has nothing for SDKs, checked 2026-12-15):

1. **`sdk-call`** (a drawing): left to right, your function, the SDK client (four boxes in it: find credentials, sign, send and retry, page), the cloud's API, and back: a dict (AWS) or an object (Azure, Google). Under it, the test's version: the same function and client, the "send" box replaced by "recorded answers". Pictures ideas 1, 3 and 15. At 390 px, the two rows stack; label text at least 11 px.
2. **`retry-waits`** (to try): the waits before each retry as bars, for boto3 standard (throttling), azure-core and Google's storage default, with a slider for the try number and a switch for "full jitter" (bars become ranges). Sums in `retryWaits.ts` with tests, from facts 1, 17, 19. If the figures batch has room for one, build `sdk-call`.

## 5. Verified facts

All read on 2026-12-15 as text unless marked. Tried facts ran on 2026-12-15 (versions in the heading).

| # | Claim | Source |
| --- | --- | --- |
| 1 | **botocore 1.45.0** (14 Dec 2026, PyPI upload time): standard mode is the default; 3 attempts (DynamoDB 4); backoff `t_i = rand(0,1) × min(base × 2^i, 20)` with `i` the 0-based attempt, base 1 s for throttling and 50 ms otherwise (25 ms DynamoDB); an `x-amz-retry-after` header raises a wait to at most `t_i + 5`; quota 500 tokens, a retry costs 14 (5 after throttling), a first-time success returns 1; throttling codes include `Throttling`, `ThrottlingException`, `RequestLimitExceeded`, `SlowDown`, `TooManyRequestsException`, `RequestThrottled`, `ProvisionedThroughputExceededException`, and status 429; transient statuses 500, 502, 503, 504. Read in the installed code (`botocore/retries/standard.py`, `quota.py`, `configprovider.py`: `'retry_mode': (..., 'AWS_RETRY_MODE', 'standard', None)`). | `prototypes/.venv/Lib/site-packages/botocore/` |
| 2 | **botocore's changelog, 1.44.0** (PyPI: 10 Nov 2026): "The standard retry mode is now the default. It uses 3 attempts (4 for DynamoDB), 50 ms base backoff for transient errors (25 ms for DynamoDB) and 1 s for throttling errors, and no longer reads the `AWS_NEW_RETRIES_2026` environment variable"; also "Retry an HTTP 429 as a throttling error in standard and adaptive modes when the error code does not match a modeled error". **But the cross-SDK page still says** (read today): "The behavior described on this page requires opting in until it becomes the default behavior. Set AWS_NEW_RETRIES_2026=true". So for Python the opt-in is gone; the page's banner is for the other SDKs or stale. **`csa.ds.failure`'s lesson and `est-sdk-quota` say the behaviour "applied only with AWS_NEW_RETRIES_2026=true"**, true of the page on 14 December, not of boto3 since 10 November: see section 12, question 4. | https://raw.githubusercontent.com/boto/botocore/develop/CHANGELOG.rst ; https://docs.aws.amazon.com/sdkref/latest/guide/feature-retry-behavior.html |
| 3 | boto3's retries guide: "Standard mode is the default mode used by any Boto3 client you create"; 3 attempts (DynamoDB 4); legacy "A default value of 5 for maximum attempts"; `max_attempts` in the config file or `AWS_MAX_ATTEMPTS` counts the first request, **in a `Config` object it doesn't** ("Config object with max_attempts: 3 : 1 initial request + 3 retries = 4 total attempts"); "consider using total_max_attempts in Config objects". © 2026 Amazon; link only. | https://boto3.amazonaws.com/v1/documentation/api/latest/guide/retries.html |
| 4 | The AWS SDK reference: standard "Default for all workloads"; adaptive adds "a client-side rate limiter", "can delay or block the initial request", "not recommended as a general default"; legacy "Backward compatibility only"; quota table 500 / 14 / 5 / 1. | https://docs.aws.amazon.com/sdkref/latest/guide/feature-retry-behavior.html |
| 5 | **Tried, both runtimes:** a client with no retry setting reports `{'mode': 'standard'}`; against six recorded `503 RequestLimitExceeded` answers then a 200 (replayed through botocore's `before-send` event, so the SDK's real retry loop runs), standard made 3 calls and raised with `RetryAttempts` 2; `total_max_attempts: 5` made 5; adaptive with 5, 5; legacy with no setting, 5. With `random.seed(7)` and 8 attempts the seven throttling waits were 0.324, 0.302, 2.604, 0.579, 8.574, 7.314, 1.16 s, identical in CPython and Pyodide. | `prototypes/probe/sdk_probe.py`, `probe/cpython.txt`, `probe/pyodide.txt` |
| 6 | boto3's credential search order: parameters to `boto3.client()`, parameters to `Session`, environment variables, assume role provider, assume role with web identity, IAM Identity Center, shared credentials file, login with console credentials, AWS config file, Boto2 config file, container credential provider, instance metadata service "on an Amazon EC2 instance that has an IAM role configured". `AWS_PROFILE` or `profile_name` picks the profile. | https://boto3.amazonaws.com/v1/documentation/api/latest/guide/credentials.html |
| 7 | DefaultAzureCredential's order: 1 Environment (a service principal from environment variables), 2 Workload Identity, 3 Managed Identity, 4 Shared Token Cache (Windows only), then developer tools (Azure CLI and others); `AZURE_TOKEN_CREDENTIALS` set to one credential's name cuts the chain to it. Microsoft Learn; licence not read: link only. | https://learn.microsoft.com/en-us/azure/developer/python/sdk/authentication/credential-chains |
| 8 | Google's ADC search order: `GOOGLE_APPLICATION_CREDENTIALS`, then "A credential file created by using the gcloud auth application-default login command", then "The attached service account, returned by the metadata server". Last updated 2026-12-14; Google docs are CC BY 4.0 (the caching brief read the footer; this page's footer not re-read). | https://cloud.google.com/docs/authentication/application-default-credentials |
| 9 | AWS SDKs: `endpoint_url` (config file) and `AWS_ENDPOINT_URL` (environment) set the endpoint for every service; `AWS_ENDPOINT_URL_<SERVICE>` for one. **Tried:** `AWS_ENDPOINT_URL` in the lab's job environment sent boto3 to the gate; path-style addressing needed `s3 = addressing_style = path` in the profile, because moto read the host name's first label as a bucket (a 404 `NoSuchBucket` on `ListBuckets` until the gate also rewrote `Host`). | https://docs.aws.amazon.com/sdkref/latest/guide/feature-ss-endpoints.html ; `prototypes/lab/` |
| 10 | `google-cloud-storage` 3.18.1 honours `STORAGE_EMULATOR_HOST` ("Despite name, includes scheme", `_helpers.py`); with it set, a `storage.Client(project=...)` needed no credentials in the lab (tried). | installed code; `prototypes/lab/` |
| 11 | Page caps: S3 `ListObjectsV2` "Returns some or all (up to 1,000) of the objects", `ContinuationToken` "is obfuscated and is not a real key"; Azure List Blobs: no `maxresults`, or one over 5,000, "the server will return up to 5,000 items", and "If NextMarker is empty, then the list results are complete"; Cloud Storage `objects.list`: "the presence of nextPageToken should always be checked. The recommended upper value for maxResults is 1000". | https://docs.aws.amazon.com/AmazonS3/latest/API/API_ListObjectsV2.html ; https://learn.microsoft.com/en-us/rest/api/storageservices/list-blobs ; https://cloud.google.com/storage/docs/json_api/v1/objects/list |
| 12 | boto3 paginators: `PaginationConfig` with `MaxItems`, `PageSize`, `StartingToken`; a `PageIterator`'s `search()` takes a JMESPath expression. | https://boto3.amazonaws.com/v1/documentation/api/latest/guide/paginators.html |
| 13 | **Tried, both runtimes:** azure-mgmt-compute 39.1.0's `virtual_machines.list_all()` walked two recorded pages by `nextLink` (`[('web-1', {'owner': 'shop'}), ('batch-7', None)]`: a VM with no tags has `tags` of `None`); `by_page()` gave the first page and `continuation_token` held the `nextLink`; the request carried `api-version=2026-04-01`. | `probe/` |
| 14 | `google-cloud-storage` 3.18.1 `list_blobs`: "max_results (int): (Optional) The maximum number of blobs to return"; "page_size (int): (Optional) Maximum number of blobs to return in each page". **Tried:** `list_buckets()` walked two recorded pages, sending `pageToken=pg2`; `.pages` and `next_page_token` as described. | installed `client.py`; `probe/` |
| 15 | EC2: "If you exceed an API throttling limit, you get the RequestLimitExceeded error"; a token bucket per API, e.g. `DescribeHosts` 100 tokens refilled at 20 a second. | https://docs.aws.amazon.com/AWSEC2/latest/APIReference/throttling.html |
| 16 | Azure Resource Manager: since 2024, limits per region by a token bucket; a subscription's reads 250 with 25 a second, deletes and writes 200 with 10; "per subscription, per service principal, and per operation type"; global limits 15 times those. | https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/request-limits-and-throttling |
| 17 | **azure-core 1.41.0** `RetryPolicy`: `retry_total` 10, `retry_backoff_factor` 0.8, `BACKOFF_MAX` 120; retried statuses 408, 429, 500, 502, 503, 504 and 506 upward; a `Retry-After` header on any status of 400 or more makes it retry; backoff `factor × 2^(n−1)` and **0 for the first retry** (`get_backoff_time`: `if consecutive_errors_len <= 1: return 0`), no jitter. **Tried:** a 429 with `Retry-After: 2` was retried after exactly 2.0 s; a 429 for ever with `retry_total=3` made 4 calls, waited 1.6 and 3.2 s and raised `HttpResponseError` 429 `TooManyRequests`. | installed `azure/core/pipeline/policies/_retry.py`; `probe/` |
| 18 | Microsoft's "HTTP pipeline and retries" page says the default is "Maximum retry attempts: 3", "Base delay: 0.8 seconds", "Maximum delay: 60 seconds", "Maximum total retry time: 120 seconds". **It disagrees with the code** (fact 17: 10 and 120). The lesson quotes the code's numbers and says the page differs; the writer reads both again. | https://learn.microsoft.com/en-us/azure/developer/python/sdk/fundamentals/http-pipeline-retries |
| 19 | **google-cloud-storage 3.18.1** `DEFAULT_RETRY`: initial 1.0, maximum 60.0, multiplier 2.0, timeout 120.0 (tried; printed from the object); the guide (last updated 2026-12-11): default timeout 60 s, "Customize retry with a timeout of 500 seconds (default=120 seconds)". **Tried:** a 429 then two pages: one wait, then the list; a 429 for ever with a 10 s deadline: `RetryError` after 6 calls (Pyodide) or 7 (CPython; random waits); `retry=None`: `TooManyRequests` 429 at once. | https://cloud.google.com/python/docs/reference/storage/latest/retry_timeout ; `probe/` |
| 20 | Licences, read with `gh api repos/.../license` today: moto Apache-2.0 (5.2.7, 7 Dec 2026); Azurite MIT (3.38.0, 19 Nov 2026; `engines: node >=22.0.0` from npm); fake-gcs-server BSD-2-Clause (1.56.1, 24 Aug 2026); botocore and boto3 Apache-2.0 (not re-read). | GitHub API |
| 21 | LocalStack: "Beginning in March 2026, LocalStack for AWS will be delivered as a single, unified version. Users will need to create an account"; its auth token page: "An Auth Token is a mandatory credential required to start the LocalStack container"; the free tier "is intended for non-commercial use". So: not for the labs. | https://blog.localstack.cloud/the-road-ahead-for-localstack/ ; https://docs.localstack.cloud/aws/getting-started/auth-token/ |
| 22 | moto 5.2.7 has no way to throttle on purpose: its source mentions throttling only inside five services' own models (API Gateway, SNS, Step Functions, X-Ray, Pipes), and its `/moto-api` sets results for a few services, never errors for a rate (grep of the installed package, tried). So the labs' throttling comes from a gate of ours (section 7.6). | installed `moto/` |
| 23 | **botocore's Stubber skips the SDK's retries** (tried): one queued `add_client_error(... "RequestLimitExceeded", http_status_code=503)` raised at once with no wait. Its answers are parsed dicts checked against the API's shapes. © Amazon; link only. | https://botocore.amazonaws.com/v1/documentation/api/latest/reference/stubber.html ; `probe/` |
| 24 | **Recording, tried:** botocore's `after-call.s3.*` event gave each parsed `ListObjectsV2` page (three pages of 3, 3, 1 at `PageSize` 3); saved as JSON (2,385 bytes), then replayed through `Stubber` gave the same count, **once `LastModified` was turned back from text into a `datetime`** (Stubber refuses a string there); azure-core's `raw_response_hook=` on the client saw both pages and no `Authorization` header in what it kept; a `requests` response hook on `storage.Client()._http` saw both pages. | `prototypes/record/record_replay.py`, `.out.txt` |
| 25 | **What runs in Pyodide 314.0.7, tried** (pure-Python wheels unpacked into site-packages; Pyodide's own packages from its lock file): boto3 and botocore 1.45.0 (paginators, Stubber, the real retry loop: every line of output identical to CPython's apart from unseeded random waits); azure-core 1.41.0 with azure-mgmt-compute 39.1.0, isodate and `responses` 0.26.3 (needs Pyodide's `pyyaml`); google-api-core 2.46.1's `retry`, `exceptions` and `page_iterator` alone. **google-cloud-storage** needs `google.auth.transport.requests`, which imports `cryptography`: Pyodide's `cryptography` 47.0.0 **aborts the interpreter** ("panic in a function that cannot unwind") under Node 24.17 on Windows, and **works** under `node:24-slim` (Linux), where all of storage's recorded tests passed. A browser was not tried. **google-cloud-compute 1.59.0 does not load:** "gRPC is not installed". | `probe/pyodide.txt`, `probe/pyodide-linux.txt`, `probe/crypt-linux.txt` |
| 26 | Sizes: the botocore 1.45.0 wheel is **17.6 MB** (22.3 MB unpacked, 457 service models); its code and shared data are 0.65 MB compressed, and the models of EC2, S3, STS, ELB, ELBv2, CloudFront, Lambda, API Gateway, RDS and the sign-in services 2.6 MB more, so a wheel trimmed to those is about 3.2 MB. azure-mgmt-compute 0.6 MB, -network 0.93, -storage 0.29, azure-core 0.22, azure-storage-blob 0.46, google-cloud-storage 0.35, google-cloud-compute 4.2, moto 7.8. Pyodide's lock holds `requests`, `urllib3` 2.6.3, `python-dateutil` 2.9.0, `protobuf` 7.34.1, `cryptography`, `google-crc32c`, `pyyaml`; **not** boto3, botocore, jmespath, any `azure-*`, `google-*` (but crc32c), `responses` or `moto`. | `prototypes/wheels/`, `prototypes/pyo/pyodide-lock.json` |
| 27 | Uber 2016 (the story): FTC press release of April 2018 (fact text in section 4). | ftc.gov via web.archive.org raw copy, `sources/ftc4.txt` |

## 6. Resources

| # | Title | URL | Licence (read on the page) | Minutes | Skills |
| --- | --- | --- | --- | --- | --- |
| 0 (main) | "Paginators" (Boto3 documentation), optional | https://boto3.amazonaws.com/v1/documentation/api/latest/guide/paginators.html | "© Copyright 2026, Amazon Web Services, Inc." Linked | 6 | page-through |
| 1 | "Retries" (Boto3 documentation), optional | https://boto3.amazonaws.com/v1/documentation/api/latest/guide/retries.html | © Amazon. Linked | 8 | retry-throttled |
| 2 | "Credential chains in the Azure Identity library for Python", optional | https://learn.microsoft.com/en-us/azure/developer/python/sdk/authentication/credential-chains | not confirmed; linked | 8 | credential-chains |
| 3 | "How Application Default Credentials works" (Google Cloud), optional | https://cloud.google.com/docs/authentication/application-default-credentials | CC BY 4.0 by Google's footer convention; **footer not read today**; linked (copying it would be allowed if confirmed; it covers only one cloud, so linking is enough) | 6 | credential-chains |
| 4 | "Stubber" (botocore reference), optional | https://botocore.amazonaws.com/v1/documentation/api/latest/reference/stubber.html | © Amazon. Linked | 4 | test-offline |

No video was opened. Nothing here can be copied except possibly resource 3; the lesson stands on its own text (ADR-0031, step 3), every resource `optional: true`.

## 7. Practice ladder

Two kinds of item, and why:

- **Browser Python** (Pyodide, Run and Check, tests like any Python topic) for what a function does with a client: calling, paging, retrying, testing. The tests hand the learner's function a **real SDK client wired to recorded answers** (boto3 with `Stubber`; Azure's management client with `responses`), so the learner's calls are checked against the real API's names and shapes, offline. This needs packages the app doesn't load yet (section 10, P1). Google's SDK stays out of the browser (fact 25) and is met in the labs.
- **Labs** (systemd, on a new `lab-base-auto`, section 10) for what needs a machine: credential files and environment variables, a job's identity, real HTTP to stand-ins that throttle, and recording real answers.

### 7.1 `example-three-clouds-offline` (worked example, browser Python), 15 minutes, skills `make-clients`, `page-through`

A program the learner Runs in steps: (1) an S3 client whose answers are two recorded pages; `list_objects_v2` once, prints `KeyCount` and `IsTruncated`; (2) the token loop; (3) the paginator; (4) an Azure compute client over two recorded pages: `list_all()` in a `for` loop prints each `vm.name` and `vm.tags`, `None` included; (5) a `ClientError` caught and its code printed. The recordings are set up at the top in a block headed "the recorded answers: in a real script these come from the cloud". Pinned output from CPython; the same in Pyodide (fact 25). **Tried as the probe** (fact 5, 13), not as this file.

### 7.2 `parsons-token-loop` (Parsons), skill `page-through`

Seven lines that page through a dict standing in for S3 (`pages = {None: {...}, "t1": {...}}`, a `fetch(token)` defined in the prompt), so the validator runs it without packages: `kwargs`, `while True`, `page = ...`, `keys += ...`, `if not page.get(...)`: `break`, token update, `print(len(keys))`. Decoy: `if page.get("IsTruncated"): break`. Prompt says what it prints (`5`). The writer runs the validator's order search on it (not tried).

### 7.3 Recall (one row each; placed ones marked P)

| Id | Kind | Skill | Idea | Answer | Mistakes |
| --- | --- | --- | --- | --- | --- |
| `mcq-dict-or-object` P | mcq | make-clients | which line reads a bucket's name from each SDK's list answer | `["Buckets"][0]["Name"]` for boto3, `.name` for the other two | `.name` everywhere; `["name"]` for Azure; boto3 returns objects |
| `predict-error-code` P | predict (Python, browser) | make-clients | a stubbed `AccessDenied` caught, printing code and status | `AccessDenied 403` | `ClientError`; the message |
| `typed-client-error-class` | typed text | make-clients | the botocore error class a failed call raises | `ClientError` (also `botocore.exceptions.ClientError`) | `HttpResponseError` (Azure's); `Exception` |
| `mcq-which-identity` P | mcq | credential-chains | env has `AWS_PROFILE=reports`, code passes keys of user `ci`, the instance has role `web`: who signs? | `ci`, the keys in code | `reports`; `web`; "error: two identities" |
| `mcq-azure-chain-first` | mcq | credential-chains | DefaultAzureCredential on a VM with a managed identity and `AZURE_CLIENT_ID`/`AZURE_CLIENT_SECRET`/`AZURE_TENANT_ID` set | the service principal from the environment | the managed identity; the CLI's sign-in |
| `typed-adc-variable` | typed, `case: sensitive` | credential-chains | the variable ADC reads first | `GOOGLE_APPLICATION_CREDENTIALS` | `GOOGLE_CLOUD_PROJECT` (a project, not credentials) |
| `mcq-keys-in-code` | mcq | credential-chains | why a key in a script is worse than a profile even on a private repo | it overrides the identity the job was given and travels with every copy of the code | "the SDK refuses it"; "it is slower" |
| `est-pages-to-list` P | estimate | page-through | 41,200 objects, S3's page | 42 requests (`ceil(41200/1000)`) | 41 (floor) |
| `est-blob-pages` | estimate | page-through | 12,001 blobs, Azure's cap | 3 | 2; 13 (at 1,000) |
| `est-pages-subscriptions` | estimate | page-through | 7 subscriptions of 2,400 VMs each, 1,000 a page, listed one subscription at a time | 21 requests (`7 × ceil(2400/1000)`) | 17 (`ceil(16800/1000)`, pages shared across subscriptions) |
| `mcq-max-results` P | mcq | page-through | `list_blobs(bucket, max_results=1000)` on 3,500 blobs | counts 1,000: it is a total | counts 3,500 in 4 pages; raises an error; counts 1,000 per page |
| `mcq-first-page` | mcq | page-through | `next(container.list_blobs().by_page())` on 7,000 blobs | 5,000 | 7,000; 1,000 |
| `typed-s3-token-param` | typed, `case: sensitive` | page-through | the parameter that sends S3's token back | `ContinuationToken` | `NextContinuationToken` (the answer's name for it); `NextToken` (EC2's) |
| `typed-total-attempts` P | typed | retry-throttled | the `Config` retries key that counts the first try too | `total_max_attempts` | `max_attempts` (counts retries in a `Config`) |
| `mcq-which-to-retry` | mcq | retry-throttled | of `SlowDown`, `AccessDenied`, `NoSuchBucket`, `RequestLimitExceeded`, which to retry | the two throttling codes | all four; only 5xx statuses |
| `mcq-azure-first-retry` | mcq | retry-throttled | azure-core's first retry after a 500 with no `Retry-After` | at once | after 0.8 s; after 1.6 s |
| `est-retry-wait-limit` P | estimate | retry-throttled | boto3 standard, a throttled call's 4th retry: the longest it can wait | 8 s (`min(1 × 2^3, 20)`) | 16 (2^4); 0.4 (50 ms base) |
| `est-worst-wait` | estimate | retry-throttled | azure-core defaults, `retry_total=4`, every answer a 503 with no `Retry-After`: total wait | 0 + 1.6 + 3.2 + 6.4 = 11.2 s | 12 (0.8 first); 24 (×2 too early) |
| `est-throttle-budget` | estimate | retry-throttled | ARM 250 reads, 25 a second: how long to read 1,000 pages flat out | 30 s (`(1000 − 250) / 25`) | 40 (no bucket); 4 |
| `mcq-stubber-retries` P | mcq | test-offline | a test queues one `SlowDown` with Stubber and calls the client: what happens | the error is raised at once: Stubber skips the SDK's retries | the SDK retries and the test hangs; the test fails with "no more responses" |
| `mcq-what-to-strip` | mcq | test-offline | which part of a recorded answer must not be kept | the request's `Authorization` header and the request ids | the `NextContinuationToken`; the `LastModified` dates |
| `typed-after-call` | typed text | test-offline | the botocore event that hands over each parsed answer | `after-call` | `before-send`; `needs-retry` |

Three estimates per calculation skill. **Variants** (numbers only): `est-pages-to-list` b 9,001 → 10; c 1,000 → 1 (mistake 2). `est-blob-pages` b 25,000 → 5 (mistake 6); c 4,999 → 1. `est-retry-wait-limit` b 2nd retry → 2 s; c 6th → 20 s (mistake 32). `est-worst-wait` b `retry_total=3` → 4.8 s; c factor 0.5, 4 retries → 7 s. `est-throttle-budget` b 400 pages → 6 s; c deletes, 200 with 10 a second, 500 deletes → 30 s. Placed estimates use none of the lesson's numbers (the lesson works 23,500 and 2,300; the checks ask 41,200 and a 4th retry). Not run through the validator or `make_variant.py`.

### 7.4 `fill-every-instance` (fill-in, browser Python), 15 minutes, skills `page-through`, `make-clients`

`all_instance_ids(ec2)` returns every instance id from `describe_instances`, which nests ids in reservations and pages with `NextToken` both ways. Starter with four blanks: the token's name in the answer, the stop test, the parameter for the next call, the nested loop's list (`reservation["Instances"]`). The prompt says which blanks are names (legal Python as strings) and that the program runs before every blank is filled. Tests with Stubber: one page; three pages with expected parameters (`NextToken` sent back); a reservation with two instances; an empty answer. Wrong: `ContinuationToken` (S3's name), stop on `"NextToken" in page` with an empty string token (EC2 can end with no key: the wrong stops right), first page only, `reservation` not looped. `wrong/feedback.yaml` for the S3-name one: "That is the name S3 uses. Each API names its own token: read what this answer calls it." **Not tried** (the build's harness runs prove the mechanism).

### 7.5 `write-untagged-vms` (write, browser Python), 15 minutes, skills `page-through`, `make-clients`, `test-offline`

`untagged_vms(compute, tag="owner")`: the sorted names of every VM without the tag, on every page. Tests replay recorded pages with `responses` into a real `ComputeManagementClient` and a stand-in credential class the tests define. **Tried, both runtimes** (`prototypes/browser/write-untagged-vms/`): reference 5/5; `first-page-only` (`next(...by_page())`) fails 2; `no-tags-crashes` (`tag not in vm.tags` on `None`) 3; `owner-hard-coded` 1; `not-sorted` 1; `any-tag-counts` 2. **Pyodide's first Check took 4.8 s** (the import of `azure.mgmt.compute`), so it needs a longer limit or a warm import (section 10, P2).

### 7.6 `example-whose-keys` (worked example, lab on `lab-base-auto`), 15 minutes, skills `credential-chains`, `make-clients`

Steps in the debug lab's scenery without its faults: (1) `python -c` printing `boto3.Session().get_credentials().method` (`shared-credentials-file`), then with `AWS_ACCESS_KEY_ID` exported (`env`); (2) `sts get_caller_identity` through the gate with each profile, reading which key signed it in `/var/log/gate/aws.log`; (3) a script with a key in code wins over `AWS_PROFILE`; (4) the gate throttles S3: watch `amz-sdk-request: attempt=2; max=3` in the log, then `total_max_attempts: 5`; (5) the Azure and Google clients pointed by their environment. Checks: `saved-methods` (`~/whose-keys.txt` holds the two method names in order), `saw-a-retry` (`~/retried.txt` holds an invocation id the gate logged with `attempt=2`). **Mechanics tried** (the debug's scenery, fact 9; `credentials.method` tried in the probe: `env`); `sts get_caller_identity` against moto **not tried**; contract not run.

### 7.7 `fill-record-the-estate` (fill-in, lab on `lab-base-auto`), 25 minutes, skills `test-offline`, `page-through`

`~/recorder/record.py` records the stand-in estate (through the gate) into `~/fixtures/aws.json`, `azure.json`, `google.json`, with four gaps marked `___` in strings and names: the botocore event that hands over parsed answers (`after-call`), the key to drop from each AWS answer (`ResponseMetadata`), the page size that makes every listing take at least two pages (`PageSize`, said as "small pages" in the prompt, never the name), and the header never to keep. Then `~/recorder/replay_test.py` (given, not edited) replays the fixtures into the platform's reference inventory with `Stubber` and `responses` and must pass. Checks: `fixtures-replay` (the check runs `replay_test.py` itself and compares the replayed counts with the stand-ins' truth), `pages-recorded` (every listing in each fixture has at least two answers), `nothing-secret` (no `AKIA`, no secret from `~/.aws`, no `Authorization`, no `x-amz-request-id`/`RequestId`, no `sig=`), `recorder-runs` (fresh fixtures: the check deletes them, runs `record.py`, and they come back; so hand-written fixtures fail), `tests-intact` (hash of `replay_test.py`). Gap words never appear in a check's description; the fill-in's own comment says `___`, and no check greps for it. Wrong fixes: `before-send` (records nothing: `pages-recorded`), metadata kept (`nothing-secret`), big pages (`pages-recorded`), fixtures typed by hand from the solution's output (`recorder-runs`), `replay_test.py` edited to pass (`tests-intact`). **Mechanics tried** (fact 24, in-process); the lab itself **not built**. Review lab.

### 7.8 Ladder order

`example-three-clouds-offline`, `parsons-token-loop`, `mcq-dict-or-object`, `predict-error-code`, `mcq-which-identity`, `example-whose-keys`, `est-pages-to-list`, `mcq-max-results`, `fill-every-instance`, `write-untagged-vms`, `typed-total-attempts`, `est-retry-wait-limit`, `mcq-stubber-retries`, `fill-record-the-estate`, then the rest of 7.3.

## 8. Proofs

### 8.1 Build: `build-archive-audit` (browser Python, hidden tests), 35 minutes, skills `page-through`, `retry-throttled`, `test-offline`

**Prompt** (what must be true; names, inputs, outputs; no formula beyond the policy's numbers; another story than the fill-in's instances and the write's VMs):

> The shop keeps years of invoices in S3, and the finance team wants to know how big the archive is. Write two functions.
>
> `call_with_retries(call, sleep, tries=5)` calls `call()` (a function with no arguments) and returns what it returns. When the call fails because it was throttled (error codes `Throttling`, `ThrottlingException`, `SlowDown`, `RequestLimitExceeded`, `TooManyRequestsException`), it waits and tries again, up to `tries` tries in all, then raises the last error. Any other error is raised at once. It waits by calling `sleep(seconds)`, never `time.sleep` directly, with backoff and full jitter: a limit of 0.5 s before the first retry, doubling each time, never more than 8 s.
>
> `archive_size(s3, bucket, sleep)` returns a tuple `(objects, bytes)` for every object in the bucket, using `call_with_retries` for each request. For a bucket of two objects of 10 and 32 bytes it returns `(2, 42)`.
>
> `s3` is a boto3 S3 client. The tests give your functions a client that answers from recorded responses, so nothing reaches AWS.

"Backoff and full jitter" name what topic 62 and this lesson taught; the doubling and the cap are the policy's numbers, as the Module 5 builds gave theirs. The listing operation, the token's names and the loop are the learner's (practised in 7.2, 7.4, 7.1).

**Hidden tests** (`prototypes/browser/build-archive-audit/test_exercise.py`; docstrings name the input tried): one page; an empty bucket (`(0, 0)`); three pages, with each page asked for by the token the last gave (Stubber's expected parameters, `assert_no_pending_responses`); a page throttled twice (`SlowDown`, then `Throttling`) gets through with two waits; still throttled after 5 tries: raises `SlowDown`, 4 waits; `AccessDenied` raised at once, no wait; waits over 40 seeds × 7 retries: each in `[0, limit]`, the last near its cap at least once (> 4 s), the first waits not all equal (> 30 distinct). All end in `assert`; a missing function fails one test through `function()`.

**Wrong solutions, tried in CPython and Pyodide** (`cpython-run.txt`, `pyodide-run.txt`, identical): reference 7/7; `first-page-only` and `token-not-sent` (`StartAfter=` the token) fail `three_pages` and `throttled_page_retried`; `retries-everything` fails `other_errors_not_retried`; `no-jitter`, `no-cap`, `jitter-not-growing` fail `waits_back_off`; `one-retry-too-many`, `error-swallowed` (returns `{}` when out of tries), `wait-after-last-try` fail `gives_up_after_five`. Each shortcut the prompt forbids has its wrong solution. Two cheats considered: calling `time.sleep` instead of `sleep` (the tests' waits list stays empty: `throttled_page_retried` fails; a learner who calls both passes, and only wastes time: accepted); reading `KeyCount` instead of counting `Contents` (correct, not a cheat). **Times:** CPython 0.6 to 1.5 s a Check; Pyodide 2.0 s for the first Check (botocore's import), 0.1 to 0.3 s after: over 40% of the 5 s default, so `time_limit_ms: 15000` with a comment, or P2.

### 8.2 Debug: `debug-the-nightly-inventory` (systemd lab on `lab-base-auto`), 35 minutes, skills `retry-throttled`, `page-through`, `credential-chains`, `make-clients`

**Scenery** (`prototypes/lab/`, one machine; host names in `/etc/hosts` written at boot):

- **Stand-ins** on 127.0.0.1: moto server 5.2.7 (AWS, port 5000), Azurite 3.38.0 blob (10000, data on disk under `/var/lib/azurite`, seeded at image build), fake-gcs-server 1.56.1 (4443, loads `/var/lib/lab/gcs` at start).
- **The gate** (`files/gate.py`, ours, about 150 lines): the only door, one port per cloud: `aws.shop.test:4510`, `azure.shop.test:4520`, `gcs.shop.test:4530`. It caps S3 and Cloud Storage listings at 100 a page (lab scale for 1,000; Azure signs its query string, so its real 5,000 cap is shown with a container of 5,230 blobs instead); it throttles S3 the way S3 does, `503 SlowDown`, **by count**: of every ten S3 requests the 3rd, 4th and 5th are refused, so a fast machine and a slow one see the same; it logs one JSON line a request: the access key that signed it (from `Authorization`), the SDK's `amz-sdk-request` (`attempt=N; max=M`), the status. An admin port (4509) resets the count and the logs for the checks.
- **Seed:** S3 `shop-invoices` 250, `shop-images` 40, `shop-logs` 130 objects (at each boot: moto keeps nothing); Azure `receipts` 5,230, `exports` 60 blobs; Google `shop-media` 180, `shop-backups` 20.
- **The learner's machine:** `~/.aws/credentials` with `[default]` (an admin key, `AKIALABADMIN00000001`, "for your own use") and `[inventory-readonly]`; `~/.aws/config` (region, path addressing); `~/inventory/job.env` (`AWS_PROFILE=inventory-readonly`, `AWS_ENDPOINT_URL`, the Azure connection string quoted, `STORAGE_EMULATOR_HOST`, `GOOGLE_CLOUD_PROJECT`); `run-inventory` (runs the script the way the job does, in a clean environment); `~/inventory/inventory.py`, a colleague's script.

**Prompt** (purpose, symptoms, count, rules):

> `~/inventory/inventory.py` runs every night (`run-inventory` runs it exactly as the job does) and writes `~/report.json`: how many objects each S3 bucket, Azure container and Cloud Storage bucket holds. The finance dashboard reads it. Three things are wrong:
>
> - some nights the job dies with an S3 error, and the dashboard shows yesterday's numbers;
> - on nights it finishes, one cloud's numbers are lower than its console shows;
> - the security team says the job's AWS requests aren't made by the identity the job was given.
>
> There are three faults. The lab's S3 slows down on purpose, as a busy one does, and its listings come 100 to a page (the real one gives 1,000). Rules: the SDK's own retries get throttled requests through, and no request may be tried more than 6 times; don't change `job.env`, `~/.aws` or anything outside `~/inventory`; the report's format stays as it is. `run-inventory` shows what the job sees; `/var/log/gate/aws.log` shows what reached AWS.

**Faults** (`files/inventory.py`): (1) `Config(retries={"total_max_attempts": 1})` "to fail fast"; (2) the admin key and secret written in the script ("copied from Sam's laptop"), which win over `AWS_PROFILE`; (3) Azure: `next(blobs.by_page())`, the first page only, with `results_per_page=100`.

**Checks** (`prototypes/lab/checks.yaml`, `files/check.py`; each runs the job itself, as the learner in a clean environment, after resetting the gate, so it stands alone):

| Id | What it does | The shortcut it refuses |
| --- | --- | --- |
| `report-matches` | runs the job; `~/report.json` equals the truth, worked out by the check from the stand-ins directly (around the gate, every page) | a bigger page (`results_per_page=5000`: 5,000 of 5,230); the default 3 tries (the burst of three refusals beats it); a `try`/`except` that skips a throttled bucket; the fail-fast setting kept |
| `runs-as-readonly` | runs the job; every AWS request in the gate's log was signed by `AKIALABREADONLY00002` | `Session(profile_name="default")` in the script; the admin key left in |
| `retries-capped` | runs the job; every S3 request's `max=` is 6 or less, some request was a retry (`attempt` over 1), and the job succeeded | `total_max_attempts: 50`; a home-made loop round an SDK left at one try |
| `no-keys-in-code` | no `AKIA` key, and neither secret, in `~/inventory/*.py` | the read-only key written in place of the admin one |
| `settings-intact` | `sha256sum -c` over `job.env`, `~/.aws/*`, `run-inventory`, the gate, the seed and the checker | keys moved into `job.env`; the gate edited to stop throttling; `default` pointed at the read-only key |

Failure messages say what is wrong with the end state ("the report doesn't match what the clouds hold", "some AWS requests were signed by another identity than the job's profile"), never which cloud or which line.

**Solution** (`prototypes/lab/solution.sh`): the script rewritten without the key lines, with `boto3.client("s3", config=Config(retries={"mode": "standard", "total_max_attempts": 5}))`, and Azure's loop over `list_blobs()` whole; then one `run-inventory`. `adaptive` passes too, and `max_attempts: 4` in a `Config` (5 tries).

**Wrong fixes, each `# fails:` naming its check** (`prototypes/lab/wrong/`): `sdk-default-retries` (report-matches), `fail-fast-kept` (report-matches), `skip-throttled-bucket` (report-matches), `bigger-page` (report-matches), `retries-without-limit` (retries-capped), `readonly-key-in-code` (no-keys-in-code), `admin-profile` (runs-as-readonly). **Add before writing:** `keys-in-job-env` (settings-intact), which no wrong fix names yet, so the amendment's "alone" run never tried that check.

**Tried: the whole contract holds** (`prototypes/lab/contract-run2.txt`, `prototypes/contract.py`, a copy of `labcheck test`'s rules with the fifth amendment, 2026-12-15, Docker Desktop): pristine fails four checks (the job dies, the admin key, no retry, a key in the code); the solution passes all five, and again after `docker restart`; each named check passes alone on a fresh solved lab; each of the seven wrong fixes is refused by its named check by its answer ("the report doesn't match", "a request may be tried more than 6 times", ...). **323 s in all**, boots 9 s, checks 13 to 33 s a container. Three runs were needed to get there, each a finding for the base: moto read the host's first label as a bucket (the gate now sends `Host: localhost:5000`), Azurite read `azure.shop.test` as an account name (the same fix), and `job.env`'s connection string was cut at its first `;` by `set -a; . job.env` until quoted (`contract-run1-before-fixes.txt`). Not run three times; not run on a runner.

### 8.3 Explain

**Prompt.** "Your team is writing its first Python tool that reads from all three clouds. Explain, in your own words: how each SDK decides which credentials to use, which one wins when several are present, and why the tool should carry no keys; why a list can come back short with no error, and two ways to make sure you read every page, with one trap; what throttling looks like on each cloud, what the SDKs do about it by default, and what you would set or write yourself; and how you would test the tool without an account or a network."

| Id | Required | Description |
| --- | --- | --- |
| `chains` | yes | each SDK's order in outline (code, environment, profile or file, machine identity; DefaultAzureCredential and ADC named); code wins; keys out of code, a read-only identity |
| `paging` | yes | caps and tokens; a paginator or iterator, or the token loop; one trap (first page only, `max_results` as a total, a bigger page) |
| `throttling` | yes | 429 or 503 with a throttling code; defaults (boto3 3 tries, azure-core 10, Google a 120 s deadline) in outline; configure the client, or capped full-jitter backoff with a limit for throttling only |
| `offline` | yes | functions take their client; recorded responses replayed (Stubber, `responses`, moto); secrets stripped; second page, throttled call, empty list tested |
| `clouds` | no | names of the three SDKs and their stand-ins; LocalStack needs an account; nothing emulates Azure's or Google's management APIs |

## 9. Review pool

- make-clients: `typed-client-error-class`, `predict-error-code`, `mcq-dict-or-object` (two produced answers).
- credential-chains: `typed-adc-variable`, `mcq-azure-chain-first`, `mcq-keys-in-code`, `mcq-which-identity`.
- page-through: `est-blob-pages`, `est-pages-subscriptions`, `typed-s3-token-param`, `mcq-first-page`.
- retry-throttled: `est-worst-wait`, `est-throttle-budget`, `mcq-which-to-retry`, `mcq-azure-first-retry`, and **`review-retry-wrapper`** (`review_code`, browser, hidden tests: the build's `call_with_retries` alone, other codes and cap: 2 s base, 30 s cap, 4 tries; 10 minutes).
- test-offline: `typed-after-call`, `mcq-what-to-strip`, `mcq-stubber-retries`.

`review_labs`: `fill-record-the-estate` (25 minutes) and `debug-the-nightly-inventory` (35, the longer refresher).

## 10. Platform work needed first

**P1. Packages in the browser: an amendment to ADR-0023 (owner's decision; section 12, question 2).** Today `packages:` allows names Pyodide ships; none of these is one. What this topic needs loaded, with what it pulls in:

| Package (version, licence) | From | Size | Why |
| --- | --- | --- | --- |
| `boto3` 1.45.0, `botocore` 1.45.0, `jmespath` 1.1.0, `s3transfer` 0.19.4 (Apache-2.0, MIT, Apache-2.0) | PyPI, pure Python | 17.9 MB, or **about 3.4 MB with botocore's models trimmed** to an allowlist (fact 26) | every AWS item |
| `azure-core` 1.41.0, `azure-mgmt-core` 1.6.0, `azure-mgmt-compute` 39.1.0, `isodate` 0.7.2 (MIT) | PyPI, pure | 0.87 MB | 7.5, the explain's practice |
| `responses` 0.26.3 (Apache-2.0) | PyPI, pure | 0.04 MB | replaying Azure's HTTP |
| `python-dateutil`, `six`, `urllib3`, `requests` (+`charset-normalizer`, `idna`, `certifi`), `typing-extensions`, `pyyaml` | Pyodide's lock | about 0.9 MB | dependencies |

That is **about 15 files**, past the build's ten-file test (ADR-0023's amendment), and the first packages not built by Pyodide. Two ways, both needing the owner: (a) the build downloads the listed PyPI wheels pinned by version and sha256 (as it already pins Pyodide's by its lock), serves them beside Pyodide, and the CPython side pins the same versions, **including Pyodide's own versions of `urllib3` 2.6.3, `python-dateutil` 2.9.0 and `requests` 2.33.1** (today's PyPI has 2.8.0, 4.0.0 and 2.34.2); a trimmed botocore is built by a script from the pinned wheel (Apache-2.0 allows it; the changes are listed in a NOTICE) and the validator refuses `boto3.client("<service>")` for a model left out; the ten-file limit becomes a list of allowed packages. (b) Decline, and every Python item here becomes a lab with `pytest` in the container: the same tests, no Run button, about 1 to 2 minutes of CI each, and the learner edits in `nano`. **Recommendation: (a), trimmed.** Google stays out of the browser either way (fact 25); `google-api-core` alone (1.2 MB, no `cryptography`) is possible later.

**P2. Time limits.** First Check in Pyodide: 2.0 s for botocore's import, 4.8 s for azure-mgmt-compute and `responses` (fact 25 runs). Either `time_limit_ms: 15000` on each such exercise (allowed, with a comment) or the worker imports a topic's packages once when it loads them (outside the program's limit, as the package load already is). Recommendation: the warm import, a small change in the Python worker's `load` step.

**P3. `lab-base-auto`** (new; prototype in `prototypes/lab/Dockerfile`, measured 2026-12-15):

| Layer | What | Version, licence | Size |
| --- | --- | --- | --- |
| systemd base | Module 1's systemd line + `python3`, `python3-venv`, `curl` | Ubuntu 24.04 | 92 MB over ubuntu |
| `/opt/sdk` venv | `boto3`/`botocore` 1.45.0, `moto[server]` 5.2.7, `azure-storage-blob` 12.31.1, `google-cloud-storage` 3.18.1, `pytest` 9.0.2 (add `azure-identity`, `azure-mgmt-compute` for 7.6 and the checkpoint; leave out `google-cloud-compute`, which brings grpcio) | Apache-2.0, MIT, Apache-2.0 | 360 MB |
| Node | `node` 22 binary (copied from `node:22-bookworm-slim`; pin by digest, or the nodejs.org tarball by sha256) | MIT | 125 MB |
| Azurite | `npm install azurite@3.38.0` (needs Node 22 or later: Ubuntu's Node 18 can't run it) | MIT | 250 MB (its dependencies; `--omit=dev`) |
| fake-gcs-server | 1.56.1 release binary (pin the tarball's sha256) | BSD-2-Clause | 34 MB |
| Scenery | the gate, `check.py` helpers, units for `moto`, `azurite`, `fake-gcs`, `gate`, `lab-seed` | ours | small |

**Image 1.2 GB.** Boot 8.3 s of userspace, most of it seeding moto with 420 objects at each boot (moto keeps nothing). Memory not measured. Lessons for the base's README: emulators read meaning into a host name (the gate sends `Host: localhost:PORT`); a connection string in an env file must be quoted; Azure Storage signs its query string, so no proxy may rewrite it; count throttling by request number, never by time; seed Azurite at build onto disk and moto at boot; checks reach the emulators directly and the learner reaches them only through the gate. `csa.auto.cli` will want the same stand-ins for `aws --endpoint-url` (section 12).

**P4. The validator:** a topic's `packages:` may name the new list; `predict` items run in the browser with packages (does `predict_python` load packages today? not checked); nothing else. **No new figure code** beyond section 4's two.

## 11. Cost and time

- **Money: none.** No account is touched; LocalStack (which needs one) is not used.
- **Learner minutes** (estimated, not timed by a person): lesson 33 (4,300 words), 21 recall items 32, worked examples 15 + 15, Parsons 3, fill-in 15, write 15, fill-in lab 25, build 35, debug 35, explain 20: **243**, so `estimated_minutes` about 245 (the outline's 240 stands).
- **CI:** the debug's contract **323 s measured** on the PC (seven wrong fixes; about 6 to 8 minutes on a runner at Module 5's ratios), over the 5-minute line: drop `fail-fast-kept` first (it fails the same check for the same reason as `sdk-default-retries`), then `skip-throttled-bucket`; adding `keys-in-job-env` costs about 20 s. Worked example's and fill-in lab's contracts: about 2 and 3 minutes, estimated. Browser items add only the validator's CPython runs (about 1 s each, measured) and the Pyodide test.
- **Image:** 1.2 GB for the base, shared by the module's labs.

## 12. Open questions, each with a recommendation

1. **Order: `csa.auto.apis` before this topic.** An SDK wraps the REST calls 69 teaches; recordings are JSON; 429 and `Retry-After` are 69's. **Recommendation:** 66, 69, then 68 (renumbered or not), and `prerequisites` as section 2 says. If refused, this lesson gains a JSON primer (300 words) and 69 cites this topic's recording for its fixtures.
2. **Packages in the browser (P1).** **Recommendation:** amend ADR-0023 to allow pinned pure-Python wheels from PyPI, served by the site, with a trimmed botocore. It is the owner's decision; until it is made, the writer can build every item but the browser ones, which wait.
3. **Google in the browser.** `cryptography` aborts Pyodide in Node on Windows (the owner's `npm test`), works on Linux; a browser is untried. **Recommendation:** no Google SDK in browser items; Google is met in the labs and in recorded JSON the learner reads; revisit after trying Chrome (a look-only check on the dev server).
4. **`csa.ds.failure` is out of date.** Its lesson says the AWS SDKs' newer retries apply "only when `AWS_NEW_RETRIES_2026=true` is set", and `est-sdk-quota`'s prompt says so too. For boto3 that stopped on 10 November 2026 (fact 2); the cross-SDK page still carries the banner. **Recommendation:** a one-sentence fix in 62's lesson ("Python's SDK made it the default on 10 November 2026; the page still says to opt in, for the others") and the estimate's prompt, `rev` +1, in this topic's pull request.
5. **Overlap with `csa.auto.cli` (66).** Both teach profiles and credential files. **Recommendation:** 66 owns the files, named profiles, `aws configure`, `az login`, `gcloud auth application-default login` and JMESPath; this topic owns the order of the chains inside the SDKs and "code wins". 66 should use the same stand-ins and gate (`aws --endpoint-url`, `AWS_ENDPOINT_URL` works for the CLI too: not tried) so the base serves both; its pagination from the shell (`--max-items`, `--starting-token`) names the same tokens.
6. **Overlap with `csa.auto.apis` (69).** Both meet throttling. **Recommendation:** 69 owns 429, `Retry-After`, rate-limit headers and writing a backoff for a raw HTTP call; this topic owns what the SDKs do and the throttling error codes, and the build's wrapper is about SDK errors. One estimate per topic, different stories.
7. **`throttling` is CPU throttling in the glossary.** **Recommendation:** define `API throttling` here and write it in full at first use; no change to `csa.linux.cpu`.
8. **What Checkpoint 6 needs from this topic.** The checkpoint lists compute, storage and public endpoints on three clouds from recorded responses, in the browser if P1 lands. It is fair only if: (a) every SDK call it needs was practised: S3 `list_buckets`, `get_bucket_policy_status` or the public-access block, EC2 `describe_instances` with tags, `describe_addresses`; Azure `virtual_machines.list_all`, `storage_accounts.list` (`allow_blob_public_access`), `public_ip_addresses.list_all`; Google compute instances and storage buckets with IAM. **This topic practises the listing and paging, not the "is it public" calls**: those belong to the checkpoint's prompt, which gives each call's name and the fields to read (Module 8 teaches the services). (b) **Google compute can't use its SDK in the browser** (grpc): the checkpoint's Google compute part gives `AuthorizedSession`-style REST calls or a small function in the prompt that returns the recorded instances, as `py.capstone` gives data through a function. (c) The recordings are the platform's, in this topic's format: AWS as parsed answers for `Stubber` (`{"operation", "params", "response"}`), Azure and Google as HTTP answers for `responses` (`{"method", "url", "status", "json"}`), with dates as ISO text and a helper in the tests that turns them back, page links rewritten to fixed URLs, no ids that identify anyone. (d) The tests hand the learner's functions their clients; the prompt says so, as this topic's build does. (e) Throttled pages and missing tags are in the recordings, since this topic taught both.
9. **A learner with `sudo`** can edit the gate or the checker; `settings-intact` hashes them, and a learner who also rewrites the hash file isn't stopped. **Recommendation:** accept, as Module 5 did.
10. **`moto` as a fake in the browser.** It would let a test run a whole AWS account in Pyodide, but it is 7.8 MB with `werkzeug`, `xmltodict`, `jinja2` and `cryptography`. **Recommendation:** not now; `Stubber` and recordings teach the method with less.

## Not verified

- **No browser:** every Pyodide result is from Node (Windows and Linux). `cryptography` in a real browser, and the trimmed botocore, were not tried.
- No item was done by a person; learner minutes are estimates. Nothing ran on a GitHub runner.
- The debug's contract ran once whole (and twice in part before fixes); `keys-in-job-env` and `settings-intact` alone were not run. The worked example lab, the fill-in lab, `fill-every-instance`, the Parsons item, `review-retry-wrapper` and every recall item were not built; their mechanics are the probe's and the prototypes'. The estimates and variants were not run through the validator or `make_variant.py`.
- `sts get_caller_identity` against moto; `AWS_ENDPOINT_URL` with the AWS CLI; memory of the lab under `docker stats`; the image's size with `azure-identity` and `azure-mgmt-*` added.
- Licences of the Microsoft Learn pages and Google's footer on the ADC page; boto3's and botocore's licence files (taken as Apache-2.0 from their repositories, not re-read).
- The FTC release was read through the Wayback Machine's raw copy, because ftc.gov answered `curl` with an error page.
- Whether the validator's `predict` items can import packages; whether `content.pyodide.test.ts` can load wheels that aren't in Pyodide's lock without change.
