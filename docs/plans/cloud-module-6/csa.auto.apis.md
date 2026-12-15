# Writing brief: `csa.auto.apis` (topic 69), APIs and data formats

Design only; nothing here is in the repository. Written 2026-12-15. Sources were fetched as raw pages with `curl` into `sources/` beside this file and searched as text (`prototypes/totext.py` strips the HTML); each fact says "read as text" or "not read". Lab mechanics marked **tried** ran on 2026-12-15 in Docker Desktop (server 29.10.1, kernel 6.18.33.2-microsoft-standard-WSL2) on the owner's PC, with the repository's own `tools/labcheck.py` imported read-only and pointed at the prototype tree (`prototypes/contract.py`, `prototypes/trywrong.py`; containers renamed `m6proto-apis-…`). Python exercises were run through the repository's `harness/cli.py check` (CPython 3.14.10, PyYAML 6.0.3, from the repository's `.venv`, read-only) and in Pyodide 314.0.7 under Node 24 (`prototypes/pyodide/try.mjs`). Prototype files: `prototypes/base/` (the image: the stock API, its sign-in service, `api-ctl`, `apicheck`), `prototypes/content/csa.auto.apis/exercises/` (four labs), `prototypes/python/` (four Python exercises and the Parsons program), `prototypes/captured-*.txt` (contract runs and every wrong fix's message).

## 1. What the learner will be able to do

1. **Read and write JSON and YAML in Python**, safely (`safe_load`, never `load`).
2. **Avoid YAML's traps**: YAML 1.1's `NO`, `yes`, `0640`, `22:30`; `1.10` in every version; tabs; which tool follows which version; quote, or dump with a library.
3. **Filter API answers with `jq`**: `.items[]`, `@tsv`, `//`, `--argjson`.
4. **Call a REST API with authentication**: an API key, a client-credentials bearer token reused until near expiry, 401 against 403, secrets out of the code, certificates checked, timeouts.
5. **Respect rate limits**: the token bucket's arithmetic, `429` and `Retry-After`, never early, pacing, backoff when no wait is given.
6. **Follow the pages**: cursors, `nextLink`, `Link: rel="next"`; empty pages before the end.

**The six-month core**, which the review pool is built around:

- JSON has six kinds of value; Python's `json` maps them to dict, list, str, int or float, True/False and None, and back. Object keys are always strings. `json.dumps` writes `NaN` unless told not to, which no strict JSON reader accepts.
- YAML 1.1 (PyYAML, and so Ansible) reads `NO`, `yes`, `on` as booleans, `0640` as octal and `22:30` as a number of minutes; YAML 1.2 (ruamel.yaml) doesn't; both read `1.10` as 1.1. Quote any value that must stay text, and write YAML with `safe_dump`.
- `jq --arg` passes text; a number compared with text is always smaller in jq, so `select(.stock < $n)` with `--arg` keeps everything. Use `--argjson`.
- A bearer token works for whoever holds it: send it only in the `Authorization` header, over TLS you have checked, and reuse it until it is near its end. 401: who are you? 403: you may not.
- A token bucket of size B refilled at R a second lets B through at once, then R a second. N requests take at least (N − B) ÷ R seconds. On a 429, wait what `Retry-After` says (seconds, or a date); asking earlier only restarts the wait.
- Keep asking for the next page until the API says there is none (no cursor, no `next` link); an empty page in the middle is not the end.

## 2. Prerequisites and terms

**Recommended `prerequisites:`** `[csa.ds.failure, py.m6.checkpoint]` in place of the outline's `[csa.m1.checkpoint, py.m6.checkpoint]`. `csa.ds.failure` (topic 62) gives retries, exponential backoff and full jitter, and `429`/`503` with `Retry-After` from the server's side; through Module 5's chain the learner has had Modules 3 and 4 (`csa.net.http-semantics`, `csa.sec.federation`). `py.m6.checkpoint` is the end of Python Foundations (files, exceptions, tests). If the module's order puts `csa.auto.cli` or `csa.auto.git` first, add whichever comes immediately before (section 12, question 1).

**Builds on (for the writer, not `prerequisites:`):**

| Topic | What this topic uses |
| --- | --- |
| `csa.net.http-semantics` (Module 3) | methods, status classes, 405 and 429 by name, REST, **idempotent**, **idempotency key**, **conditional request**. Never re-taught: one sentence back, then what a client *does* with each status. |
| `csa.sec.federation` (Module 4) | **OAuth 2.0**, **client credentials**, **access token**, **bearer token**, **JWT**, **authorization server**, **confidential client**, `curl` to a token endpoint. Never re-taught: "federation showed how a program gets a token; here is what it does with it for the next hour". |
| `csa.sec.authn-authz`, `csa.sec.secrets` (Module 4) | **authentication**, **authorization**, **credential**, **token**, **least privilege**, **workload identity** (one sentence: Module 10's), **secret**, **secret rotation** (the build's rotated credentials file). |
| `csa.ds.failure` (Module 5) | **retry**, **exponential backoff**, **jitter**, **retry budget**, **load shedding**, **timeout**; the AWS SDKs' retry bucket (a different bucket). |
| `csa.net.troubleshooting` (Module 3) | **rate limiting**, owned there with an ICMP-only definition: widened (below). |
| `csa.linux.shell`, `csa.linux.scripting` (Module 1) | `jq` (`.field`, `-r`, `select`, `|`, `-c`, `.servers[0].name`, "every number is smaller than every piece of text"), **exit status**; `while`, `$(...)`, `read`, heredocs, `chmod +x`. |
| Python Foundations | nested data, files, exceptions, `import`. Not the ML track's `ml.py.json-and-nested-data` (section 12, question 6). |

**Terms this topic defines** (searched every `content/topics/*/glossary.yaml` on 2026-12-15; none of these is taken):

**JSON** (alias JavaScript Object Notation), **YAML**, **serialization** (alias serialisation; turning values into text or bytes to store or send, and back), **implicit typing** (YAML guessing a value's type from how it looks), **Norway problem**, **YAML anchor** (an `&name` on a value that `*name` repeats elsewhere; not "alias", which `py.references-and-mutation` owns), **REST API** (alias REST), **API key**, **rate limit** (alias quota; the most requests a client may make in a time), **token bucket**, **pagination** (alias paging), **page token** (aliases cursor, continuation token), **Link header**.

Plain words, no glossary entry: `jq` filter (Module 1's word), endpoint, query string, `Retry-After`, `X-RateLimit-*`, JSON Schema (named once), test double (Module 7's `csa.se.testing` owns it; this topic says "a fake session" in plain words).

**A glossary change to a written topic** (one line, made in this topic's pull request, its `rev` unchanged, as Module 5's 3.5 did): `csa.net.troubleshooting/glossary.yaml`, **rate limiting**: "Capping how often something is done: a router limiting the ICMP answers it sends (so in mtr a hop can look lossy while it forwards every packet), or an API limiting each client's requests and answering 429 past the limit."

**Where I disagree with the first cut.** None on ownership. (a) This topic should come **before** `csa.auto.sdk`: the SDKs' paginators, retry modes and credential chains are this topic's mechanics automated, and the SDK lesson is shorter for it (section 12, question 1). (b) `jq` is a shell skill that the CLI topic's JMESPath (`--query`) echoes; whichever of the two comes first teaches "filter a JSON answer" and the other contrasts.

## 3. Skills

| Skill | What it covers |
| --- | --- |
| `json-and-yaml` | `json.loads`/`load`/`dumps`/`dump`, `indent`, `sort_keys`; the value mapping; keys always strings; `NaN` and `allow_nan`; repeated keys (last wins); big integers past 2^53 in other languages; `yaml.safe_load`/`safe_dump` and why not `load`; JSON is (almost) YAML 1.2. |
| `yaml-traps` | YAML 1.1's booleans (`NO`, `yes`, `on`), octal `0640`, sexagesimal `22:30`; `1.10` in every version; tabs; duplicate keys; anchors and merge keys; PyYAML (1.1), ruamel.yaml (1.2), Ubuntu's `yq` (a mix); quote or dump. |
| `jq-filters` | `.items[]`, `[...] | @tsv` with `-r`, `//` and `// empty`, `select` on a number passed with `--argjson`, `length`, `map`, `-e`, `-s`; across several page files. **Doing skill: the worked example, the write lab, the debug.** |
| `call-with-auth` | API key in a header (never the query string); client credentials for a token (HTTP Basic or form fields); `expires_in`; reuse until near expiry, ask again on 401 `invalid_token`; 401 against 403 `insufficient_scope`; secrets from a file or the environment; `verify` left on; `timeout=` on every call; `raise_for_status`; AWS signs requests instead (one sentence, the SDK's job). |
| `respect-rate-limits` | The token bucket (size and refill); time for N requests; steady pace from an hourly quota; `429` + `Retry-After` (seconds or HTTP date); early requests restart the wait (ARM); `X-RateLimit-Remaining`; backoff with full jitter when there's no header (failure's); the clouds' numbers. **A calculation skill: four estimates.** |
| `follow-the-pages` | Cursor in the body (`next_cursor`, Google's `nextPageToken`, AWS's `NextToken`), `nextLink` (Azure), `Link: <...>; rel="next"` (GitHub, `requests`' `r.links`); opaque tokens sent back unchanged; empty or short pages before the end; `""` and `null` both meaning the end; offset paging that skips or repeats when data changes; page size against the rate limit. |

Six skills; each is taught (section 4), practised (section 7), proven (section 8: the build proves `call-with-auth`, `respect-rate-limits`, `follow-the-pages`, `json-and-yaml`; the debug proves `yaml-traps`, `respect-rate-limits`, `jq-filters`), and has at least two come-back questions (section 9).

## 4. Lesson plan

About 4,200 words in three parts of about 30 minutes each, cut at the `<Check>` items. The main resource is the jq manual's "Basic filters" section (CC BY 3.0, copied: section 6), placed in part 2; the lesson's own text carries everything the items ask.

**Puzzle** (first inside `<Intro>`; 40 words, answer 118):

> `<Puzzle question="A settings file lists warehouses as [GB, IE, NO, SE]. A Python program loads it with PyYAML, the most used YAML library, and asks an API for each warehouse's stock. Which warehouse's stock never arrives, and why?">`
>
> Norway's. PyYAML follows YAML 1.1, where `NO`, like `no`, `yes`, `on` and `off`, is a way of writing true or false. So the list loads as `['GB', 'IE', False, 'SE']`, the program asks the API for a warehouse called `False`, and the API says there isn't one. People call it the Norway problem. Writing `"NO"` in quotes fixes it, and so does a loader that follows YAML 1.2, which only reads `true` and `false` as booleans. Data formats look simple and guess more than you'd think: the first part of this topic.

(Tried: `prototypes/python/fill-yaml-values/wrong/norway-bare.py` prints `warehouse False`; fact 8.)

**Part 1: data formats, JSON and YAML** (about 1,400 words).

1. **Why formats matter.** Cloud APIs answer in JSON; Kubernetes, Ansible, CI pipelines and the clouds' templates are YAML; a program that reads them wrong is wrong quietly. **Serialization**: values to text and back.
2. **JSON** in five lines: objects, arrays, strings, numbers, `true`/`false`, `null` (RFC 8259, fact 9). No comments, no trailing commas. Python's `json` and the mapping table (object→dict, array→list, number→int or float, true→True, null→None). `json.loads` for text, `json.load` for a file; `dumps`/`dump` with `indent=2` and `sort_keys=True` for files people read and `git diff`. Traps (facts 9, 10): keys come back as strings (`{1: "a"}` → `{"1": "a"}`); `json.dumps(float("nan"))` writes `NaN`, which isn't JSON, so pass `allow_nan=False`; repeated names keep the last; integers past 2^53 lose precision in JavaScript, so IDs travel as strings. `<Check item="predict-json-round-trip" />`
3. **YAML**: the same values, laid out by indentation, with comments; a list is lines starting `- `, a mapping `key: value`; JSON is valid YAML 1.2 (fact 11). **Tabs must not be used in indentation** (fact 11). `yaml.safe_load` and `yaml.safe_dump`; never `yaml.load` on a file you didn't write, because PyYAML's docs call it "as powerful as pickle.load" (fact 12). Anchors (`&defaults`) and aliases (`*defaults`), and the merge key `<<: *defaults` that copies a mapping in (YAML 1.1's, which PyYAML supports): how a pipeline file avoids repeating itself.
4. **Implicit typing, and the Norway problem.** An unquoted value's type is guessed from its look: YAML 1.1's booleans include `NO`, `yes`, `on` (fact 13); 1.2 keeps only `true`/`false` (fact 11). The prototype's table (fact 14): rows `NO`, `0640`, `22:30`, `1.10`; columns PyYAML 6 (1.1), ruamel.yaml 0.19 (1.2), Ubuntu's `yq` 3.1 (a mix). **`1.10` is a number in every version.** Ansible depends on PyYAML (fact 15). Quote what must stay text; **write YAML with `safe_dump`**, which quotes `'NO'` itself; never with f-strings. `<Check item="predict-norway-list" />`

**Part 2: filtering answers with `jq`, and calling an API** (about 1,500 words).

5. **`jq` for API answers**, from Module 1's `.field`, `-r` and `select`: `.items[]` hands on each item; `[.warehouse, .sku, .stock] | @tsv` makes a row (with `-r`, or it prints a quoted JSON string); `.next_cursor // empty` prints nothing when the value is `null`; `-e` makes `jq`'s exit status say whether the last value was `false` or `null` (fact 16); `jq ... pages/*.json` reads every page file in turn. **`--arg` against `--argjson`** (fact 16): `--arg n 10` makes `$n` the text `"10"`, and in jq every number sorts before every string (fact 16; Module 1 said so), so `select(.stock < $n)` keeps every product without an error. `--argjson n 10` passes the number. `<Check item="mcq-jq-arg-text" />`

`<Resource index={0} />` sits here: the copied "Basic filters" section of the jq manual, introduced as "the reference for what you just used; read `.[]`, `,` and `|` closely, and skim the rest".

6. **A REST API** in one paragraph: resources at URLs (`/v1/products`), methods (pointing back to HTTP semantics), a query string (`?limit=50&warehouse=SE`), JSON in and out with `Content-Type: application/json`. A **REST API** is just that, kept consistent.
7. **Three ways to say who you are.** (a) An **API key**: one long secret string, in a header (`X-API-Key`, `x-api-key`); simple, long-lived, and anyone who copies it is you. (b) **OAuth client credentials** (federation's grant): the program posts its client ID and secret to the token endpoint, with HTTP Basic or form fields (RFC 6749 allows both), and gets `{"access_token": ..., "token_type": "Bearer", "expires_in": 3600}`; no refresh token (fact 17), so when it ends it asks again. (c) Every request then carries `Authorization: Bearer TOKEN` (RFC 6750, fact 18), never the query string, which ends up in logs and browser history. One sentence on AWS: its APIs take no bearer token; each request is signed with the access key (Signature Version 4), which is the SDK's job (`csa.auto.sdk`).
8. **What a client does with each answer.** A table: 200 and 204 (use it); 400 (your request is wrong: read the body, don't retry); **401** (no valid credentials: the `WWW-Authenticate` header says why, `error="invalid_token"` for an expired token, so get a new token once and retry, fact 18); **403** (you are known and not allowed: `insufficient_scope`; a new token won't help); 404; 409 and 412 (someone changed it); **429** (part 3); 500, 502, 503, 504 (retry with backoff if the request is idempotent: failure's rules). `<Check item="mcq-401-or-403" />`
9. **The client's habits**: one token until near its end (a token a request meets the token endpoint's own limit); a `requests.Session`; `timeout=` on every call, since `requests` waits for ever by default (fact 19); `raise_for_status()`; never `verify=False`; the secret from a file only its owner reads, or the environment, never in the program, which goes to Git; log the status, never the token.

**`<Story>`** (after idea 9): **"Stolen OAuth tokens and the GitHub API, 2022"**, `source="https://github.blog/news-insights/company-news/security-alert-stolen-oauth-user-tokens/"`, `sourceTitle="Security alert: Attack campaign involving stolen OAuth user tokens issued to two third-party integrators"`, `license="linked, not copied"`. Read as text on 2026-12-15 (fact 20). In our words, at most 200: in April 2022 an attacker held OAuth tokens that GitHub had issued to two other companies' apps, Heroku and Travis CI; the tokens were stolen from those companies, not from GitHub. With them the attacker called GitHub's API like any client: listed each user's organisations, listed private repositories of the accounts it wanted, and cloned some. Among them were npm's, and in them an AWS API key, which it then used against npm's production systems; that use is what GitHub's security team first spotted, on 12 April. The fix was to revoke every token of the affected apps. The lesson for a client: a bearer token is cash, a secret in a repository will be found, and the API's own logs are where misuse shows. (No more than the post says; the writer reads it again.)

**Part 3: rate limits and pages** (about 1,300 words).

10. **Why APIs limit you**: one client's loop must not take the service from everyone. The **token bucket**: B tokens, refilled at R a second; a request takes one; empty means refused. ARM (fact 21): 250 and 25 for reads; EC2 (fact 22): 100 and 20, but **50 and 10 for `DescribeInstances` without paging or a filter**, so paging is cheaper as well as kinder; GitHub (fact 23): 5,000 an hour. N requests take at least (N − B) ÷ R seconds; Q an hour is one every 3,600 ÷ Q seconds. `<Figure>` 1 here. `<Check item="est-bucket-drain" />`
11. **429 and `Retry-After`.** 429 "Too Many Requests" (RFC 6585, fact 24), with `Retry-After` as seconds or an HTTP date (RFC 9110, fact 25): `Retry-After: 120` is two minutes. Wait exactly that, then ask again. **Asking early makes it worse**: ARM says an early request "isn't processed and a new retry value is returned" (fact 21), and the lab's API does the same. GitHub adds `x-ratelimit-remaining` and `x-ratelimit-reset` (fact 23); Graph calls waiting `Retry-After` "the fastest way to recover" (fact 26); the IETF's `RateLimit` header is still a draft (fact 27). Without any header: failure's capped exponential backoff with full jitter. A polite client also **paces itself**: its own bucket, a little under the API's. `<Check item="mcq-early-retry" />`
12. **Pages.** Three shapes: a **page token** in the body (Google's `next_page_token`, AWS's `NextToken`, the lab's `next_cursor`), a URL in the body (Azure's `nextLink`, carrying `api-version` too, fact 28), or a **Link header** (`rel="next"`, GitHub, fact 29; `requests`' `r.links["next"]["url"]`, fact 19). Send a token back unchanged: it is opaque. **The end is when the API says so**: Google's guide says an API "may return fewer results than the number requested (including zero results), even if not at the end", and an empty token "is the only way to communicate end-of-collection" (fact 30); the lab's API sends five empty pages in a row. Offset paging skips or repeats items when the list changes; cursors don't. `<Check item="mcq-empty-page-not-end" />`
13. **The labs' API, said plainly**: the platform's own small program, enforcing its tokens, scopes and limits for real; `curl`, `jq`, `requests` and PyYAML are the real tools. Lab scale: a 6-second token stands for an hour.

**`<Recap>`:** six bullets, the six-month core of section 1.

**`<Check>` items** (seven placed, each its own case, section 7.2): `predict-json-round-trip` (a tuple too), `predict-norway-list` (`on` too), `mcq-jq-arg-text` (certificates' ages, not stock), `mcq-401-or-403` (a delete), `est-bucket-drain` (its own numbers), `mcq-early-retry` (0.5 s against `Retry-After: 2`), `mcq-empty-page-not-end`. **The writer checks no right choice echoes the paragraph** (Module 5's finding).

**`<Figure>` ideas** (both new; nothing in `web/src/figures/` fits, checked 2026-12-15):

1. **`token-bucket`** (to try): tokens against time over 10 s; sliders for size (1 to 10), refill (0.5 to 5 a second) and the client's rate (1 to 10); each request a tick, let through or refused. Sums in `bucket.ts` with tests (`review-token-bucket`'s rule). Ideas 10 and 11. Measure at 390 px (axis text at least 11 px).
2. **`paged-listing`** (a drawing): 1,000 products in windows of 50, five empty pages in the middle, cursors as arrows, `next_cursor: null` last. Idea 12. If there's room for one, build the bucket.

## 5. Verified facts

All read on 2026-12-15 as text unless marked. Files under `sources/`.

| # | Claim | Source |
| --- | --- | --- |
| 1 | Pyodide 314.0.7 (Python 3.14.2) ships `pyyaml` 6.0.3 (wheel 112,901 bytes, `pyyaml-6.0.3-cp314-cp314-pyemscripten_2026_0_wasm32.whl`, no dependencies, built with libyaml), `ruamel-yaml` 0.19.1, `requests` 2.33.1, `httpx` 0.28.1, `pyodide-http` 0.2.2, `jsonschema` 4.26.0, `strictyaml` 1.7.3. Read from the repository's `web/node_modules/pyodide/pyodide-lock.json` (357 packages). | lock file, read |
| 2 | **Tried in Pyodide** (Node 24, the repository's Pyodide, `pyyaml` from jsDelivr into a scratch cache): `pyyaml` loads in about 0.7 s; `yaml.safe_load` gives `{'warehouse': False, 'api_version': 1.1, 'file_mode': 416, 'backup_at': 1350, 'send_alerts': True}`, as CPython does; the tests of `fill-polite-get`, `write-every-page` and `review-token-bucket` pass on their solutions. | `prototypes/pyodide/try.mjs` |
| 3 | Pyodide: "Packages for urllib3 and requests are included in pyodide … with some limitations"; sockets don't work. The site's security policy allows no outside host (ADR-0023's amendment), so browser exercises get a fake session. | https://pyodide.org/en/stable/usage/wasm-constraints.html |
| 4 | Root `pyproject.toml` has `pyyaml>=6.0.3` (the tools'); the `.venv` has 6.0.3 on CPython 3.14.10; PyPI's newest is 6.0.5 (MIT). | `pyproject.toml`; https://pypi.org/pypi/PyYAML/json |
| 5 | Ubuntu 24.04's packages in the lab image, read from `dpkg -l` in the prototype: `jq` 1.7.1-3ubuntu0.24.04.3 (prints `jq-1.7`), `python3-requests` 2.31.0+dfsg-1ubuntu1.2, `python3-yaml` 6.0.1-2build2, `curl` 8.5.0-2ubuntu10.16, `yq` 3.1.0-3 (kislyuk's wrapper round jq; `--version` prints `0.0.0`), Python 3.12.3. Ubuntu's `requests` uses the system CA bundle (`certifi.where()` is `/etc/ssl/certs/ca-certificates.crt`), so the lab CA is trusted by `curl` and `requests` alike. Tried. | prototype |
| 6 | PyYAML's PyPI description: "PyYAML features a complete YAML 1.1 parser". ruamel.yaml's page: "ruamel.yaml is a YAML 1.2 loader/dumper package for Python", Python 3.9 to 3.14. | https://pypi.org/pypi/PyYAML/json ; https://yaml.dev/doc/ruamel.yaml/ |
| 8 | **Tried**, PyYAML 6.0.3 (CPython and Pyodide) and 6.0.1 (Ubuntu): `NO` → `False`, `1.10` → `1.1`, `0640` → `416`, `22:30` → `1350`, `yes` and `on` → `True`. | `prototypes/python/fill-yaml-values/` |
| 9 | RFC 8259: "The names within an object SHOULD be unique"; "Numeric values that cannot be represented in the grammar below (such as Infinity and NaN) are not permitted"; integers in "[-(2**53)+1, (2**53)-1] are interoperable"; JSON exchanged between systems "MUST be encoded using UTF-8"; no byte order mark. | https://www.rfc-editor.org/rfc/rfc8259.txt |
| 10 | Python's `json` docs (PSF License v2): "Keys in key/value pairs of JSON are always of the type str"; `allow_nan` true by default, and then NaN and Infinity "will be encoded as such. This behavior is not JSON specification compliant"; "Repeated names within an object are accepted, and only the value of the last name-value pair is used"; "JSON is a subset of YAML 1.2". | https://docs.python.org/3/library/json.html |
| 11 | YAML 1.2.2 (2021-10-01): "tab characters must not be used in indentation"; the core schema is "the recommended default schema", resolving only `true|True|TRUE|false|False|FALSE` to bool, `0o[0-7]+` to octal; 1.2 (2009) aimed at "making YAML a strict superset of JSON" and "removed many of the problematic implicit typing recommendations". Licence: "may be freely copied, provided it is not modified" (link only). | https://yaml.org/spec/1.2.2/ |
| 12 | PyYAML docs: "It is not safe to call yaml.load with any data received from an untrusted source! yaml.load is as powerful as pickle.load"; `safe_load` "recognizes only standard YAML tags and cannot construct an arbitrary Python object". | https://pyyaml.org/wiki/PyYAMLDocumentation |
| 13 | YAML 1.1's bool type (Working Draft 2005-01-18): `y|Y|yes|Yes|YES|n|N|no|No|NO|true|True|TRUE|false|False|FALSE|on|On|ON|off|Off|OFF`. | https://yaml.org/type/bool.html |
| 14 | **Tried**, one file, three loaders. PyYAML 6.0.1: `NO` False, `1.10` 1.1, `0640` 416, `22:30` 1350, `yes`/`on` True. ruamel.yaml 0.19.1 (safe and round-trip): `'NO'`, 1.1, **640**, `'22:30'`, `'yes'`, `'on'`. Ubuntu's `yq` 3.1.0: `"NO"`, 1.1, 416, `"22:30"`, `"yes"`. `yaml.safe_dump` quotes `'NO'`, `'yes'`, `'1.10'`, `'0640'`, `'22:30'`. | prototype |
| 15 | `ansible-core` 2.22.1 requires `PyYAML>=5.1` (PyPI metadata). That Ansible parses playbooks with PyYAML's YAML 1.1 rules is an inference from the dependency, not read in Ansible's docs ("Not verified"). | https://pypi.org/pypi/ansible-core/json |
| 16 | jq 1.7 manual (MIT code, "CC-BY-3.0 license (docs)"): `--arg name value` makes `$name` the string; `--argjson name JSON-text` "has the value 123" for `123`; sort order "null, false, true, numbers, strings…, arrays, objects"; `//` "produces all the values of its left-hand side that are neither false nor null", else the right. **Tried** (jq 1.7.1): `select(.stock < $b)` with `--arg b 10` keeps `{"stock":30}`; with `--argjson` only `3`; `jq -e .x` on `{}` prints `null` and exits 1. | https://jqlang.org/manual/v1.7/ |
| 17 | RFC 6749 §4.4 client credentials: the client "can request an access token using only its client credentials"; §4.4.3: "A refresh token SHOULD NOT be included"; `expires_in`: "The lifetime in seconds of the access token"; §2.3.1 allows HTTP Basic or the body's `client_id`/`client_secret`. | https://www.rfc-editor.org/rfc/rfc6749.txt |
| 18 | RFC 6750: "Clients MUST NOT use more than one method to transmit the token in each request"; "Bearer tokens SHOULD NOT be passed in page URLs (for example, as query string parameters)"; expired token: `401` with `WWW-Authenticate: Bearer realm="example", error="invalid_token", error_description="The access token expired"`; `insufficient_scope` for 403. | https://www.rfc-editor.org/rfc/rfc6750.txt |
| 19 | requests docs: "By default, requests do not time out unless a timeout value is set explicitly. Without a timeout, your code may hang for minutes or more"; "Requests will automatically parse these link headers": `r.links["next"]` gives `{'url': …, 'rel': 'next'}`; `raise_for_status()`. | https://requests.readthedocs.io/en/latest/user/advanced/ ; …/quickstart/ |
| 20 | GitHub blog, 15 April 2022, updated 27 April: on 12 April, "unauthorized access to our npm production infrastructure using a compromised AWS API key", got from private npm repositories downloaded "using a stolen OAuth token" issued to Heroku's and Travis CI's apps; the attacker "authenticated to the GitHub API using the stolen OAuth tokens", "listed all the user's organizations", listed private repositories, cloned some; GitHub asked both to "revoke all OAuth user tokens". | https://github.blog/news-insights/company-news/security-alert-stolen-oauth-user-tokens/ |
| 21 | Azure Resource Manager (ms.date 2026-02-27): migrated "as of 2024" to "a token bucket algorithm"; subscription reads bucket 250, refill 25 a second; deletes and writes 200 and 10; per subscription, principal and operation type; 429 with `Retry-After`; "If you send a request before the retry value elapses, your request isn't processed and a new retry value is returned"; `x-ms-ratelimit-remaining-subscription-reads`. | https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/request-limits-and-throttling |
| 22 | EC2 API throttling: token buckets; non-mutating actions 100 and 20 a second; "Unfiltered and unpaginated non-mutating actions" (`DescribeInstances`, …) 50 and 10: "Use pagination and filtering so that tokens are deducted from a larger token bucket"; `RequestLimitExceeded`. | https://docs.aws.amazon.com/ec2/latest/devguide/ec2-api-throttling.html |
| 23 | GitHub REST: "The primary rate limit for unauthenticated requests is 60 requests per hour"; 5,000 an hour for a user; `GITHUB_TOKEN` 1,000 an hour per repository; over it "a 403 or 429"; wait `retry-after` seconds, else until `x-ratelimit-reset` ("UTC epoch seconds"), else "at least one minute", then "an exponentially increasing amount of time". | https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api |
| 24 | RFC 6585 §4: 429 "indicates that the user has sent too many requests in a given amount of time ("rate limiting")" and "MAY include a Retry-After header". | https://www.rfc-editor.org/rfc/rfc6585.txt |
| 25 | RFC 9110 §10.2.3: "The Retry-After field value can be either an HTTP-date or a number of seconds"; examples `Fri, 31 Dec 1999 23:59:59 GMT` and `120` ("the delay is 2 minutes"). | https://www.rfc-editor.org/rfc/rfc9110.txt |
| 26 | Microsoft Graph throttling (ms.date 2025-01-14): "Backing off requests using the Retry-After delay is the fastest way to recover from throttling"; on another 429, "Continue to use the recommended Retry-After delay". | https://learn.microsoft.com/en-us/graph/throttling |
| 27 | `draft-ietf-httpapi-ratelimit-headers-12` (November 2026, expires 24 May 2027): `RateLimit-Policy` and `RateLimit` fields, e.g. `RateLimit: default;a=50;w=30`; an Internet-Draft, "inappropriate to use … as reference material". | https://datatracker.ietf.org/doc/draft-ietf-httpapi-ratelimit-headers/ |
| 28 | Microsoft's Azure REST API guidelines: "DO return a `nextLink` field with an absolute URL"; "DO include any query parameters required by the service in `nextLink`, including `api-version`"; "DO NOT return the `nextLink` field at all when returning the last page". | https://raw.githubusercontent.com/microsoft/api-guidelines/vNext/azure/Guidelines.md |
| 29 | GitHub pagination: the `link` header, e.g. `<…?page=2>; rel="prev", <…?page=4>; rel="next", …`; "If the endpoint does not support pagination, or if all results fit on a single page, the link header will be omitted". EC2 `DescribeInstances`: `NextToken` in, `nextToken` out, "null when there are no more items". | https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api ; https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_DescribeInstances.html |
| 30 | Google AIP-158: "The API may return fewer results than the number requested (including zero results), even if not at the end of the collection"; "If the end of the collection has been reached, the next_page_token field must be empty. This is the only way to communicate "end-of-collection" to users"; page size over the maximum is coerced down. | https://google.aip.dev/158 |
| 31 | **Tried, the labs' API**: a bucket per client (export 4 and 2 a second, `Retry-After: 1`; nightly 4 and 0.5, `Retry-After: 2`, always the time of one token); early requests refused and the wait restarted; tokens 6 s (export), 300 s (example), 30 s (nightly); the token endpoint's own bucket 3 and 0.2 a second; 1,000 products, 260 discontinued in one block, so five empty pages in a row at `limit=50`; the reference export 9.1 s, 20 requests, 2 tokens. | `prototypes/base/shopapi/server.py`, `captured-*.txt` |

## 6. Resources

| # | Title | URL | Type | Licence (read on the page) | Minutes | Skills | Checked |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 (main) | "jq 1.7 Manual: Basic filters" (identity, object index, optional index, slices, `.[]`, comma, pipe, parentheses) | https://jqlang.org/manual/v1.7/ | reading | "jq is licensed under the MIT license (code) and the CC-BY-3.0 license (docs)". **Copied** with `tools/import_reading.py` once `jqlang.org` has a `SITES` line (section 10); `license_url` https://creativecommons.org/licenses/by/3.0/ | 10 (about 1,250 words) | jq-filters | 2026-12-15 |
| 1 | Python's `json` module, "Basic Usage", optional | https://docs.python.org/3/library/json.html | reference | PSF License v2 (copyable; `docs.python.org` is in `SITES`). Linked: the lesson's table carries what's needed | 8 | json-and-yaml | 2026-12-15 |
| 2 | "Throttling Resource Manager requests" (Azure), optional | https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/request-limits-and-throttling | reading | Microsoft Learn; licence not read today (Module 5 couldn't read the repository's either). Linked | 6 | respect-rate-limits | 2026-12-15 |
| 3 | "Request throttling for the Amazon EC2 API", optional | https://docs.aws.amazon.com/ec2/latest/devguide/ec2-api-throttling.html | reading | © Amazon. Linked | 6 | respect-rate-limits, follow-the-pages | 2026-12-15 |
| 4 | AIP-158 "Pagination" (Google), optional | https://google.aip.dev/158 | reading | not read on the page ("Not verified"); linked | 5 | follow-the-pages | 2026-12-15 |
| 5 | YAML 1.2.2, chapter 10 "Recommended Schemas", optional, for the curious | https://yaml.org/spec/1.2.2/ | spec | "may be freely copied, provided it is not modified": linked | 5 | yaml-traps | 2026-12-15 |

No video was opened; none is assigned.

## 7. Practice ladder

Two runtimes, chosen per item:

- **Python exercises in the browser** for the client's logic: headers, waiting as told, pages, YAML values, the bucket. Tests hand the learner's function a **fake session** (`FakeSession`, `FakeResponse`, `Sleeps`, 50 lines pasted into each `test_exercise.py`; `prototypes/python/fake.txt`) shaped like `requests`' (`session.get(url, headers=, params=, timeout=)`, `status_code`, case-free `headers`, `json()`, `raise_for_status()`) and a recording `sleep`, so a 20-second wait costs nothing and the code the learner writes is the code that runs in the lab with `requests.Session()`. No network, ever (fact 3). Standard library only, except `fill-yaml-values` and the YAML predict items, which need `packages: [pyyaml]` (section 10).
- **Labs** for anything with a real network, a real token, a real limit, `curl` or `jq`: a plain lab (no systemd) on a new shared base (section 10), whose first process starts the stock API at `https://api.shop.test` and `https://auth.shop.test` (127.0.0.1:443, a lab CA the machine trusts) and sleeps. The learner has no `sudo` and can't read the API's files or log; the checks (root) read the API's own access log and run the learner's programs as the learner against a reset API with a catalogue of the check's choosing.

### 7.1 `example-first-calls` (worked example, lab), 25 minutes, no skills listed

**Tried** (`prototypes/content/csa.auto.apis/exercises/example-first-calls/`; contract: pristine 0 of 1, solution passes, restart trial passes, 37 s). The track's first Module 6 lab carries the "Before your first lab" note only if it is the module's first lab (the module's order decides; section 12, question 1).

Labelled steps, each a few lines of the lab's shell with its output: (1) the credentials file (`jq .`, mode 600); (2) no token: `401`, `WWW-Authenticate: Bearer realm="shop"`; (3) a token with `curl -u id:secret -d grant_type=client_credentials`, `jq -r .access_token`, `expires_in: 300`; (4) one page with `-D -`: `X-RateLimit-Remaining`, `Link: …; rel="next"`, `items` and `next_cursor`; (5) a `PUT`: `403`, `error="insufficient_scope"`; (6) six calls in a loop with `-w '%{http_code} %header{retry-after}\n'`: `200 200 429 1 429 1 …` (tried); (7) every page, the `while` loop of `solution.sh` (`sleep` the given wait on 429, `jq -r '.next_cursor // empty'` to stop): 20 files, five of them empty; (8) `jq -r '.items[] | select(.stock < 5) | [.warehouse, .sku, .stock] | @tsv' pages/*.json | sort > low-stock.tsv`; (9) the prices API with `X-API-Key` (200) and with `?api_key=` (401: header only).

Check: `pages-and-report` (`apicheck example-files`: the saved pages hold every product, the TSV lists those below 5). Wrong fix: `first-page-only.sh` (fails it).

### 7.2 Recall items (one row each; `prototypes/python/` holds the runnable ones)

| Id | Kind | Skill | The idea | Answer | Mistakes (wrong choices or typed slips) |
| --- | --- | --- | --- | --- | --- |
| `predict-json-round-trip` (placed) | predict (Python) | json-and-yaml | `json.loads(json.dumps({1: ("a", None)}))` printed | `{'1': ['a', None]}` | `{1: ('a', None)}`; `{'1': ('a', 'null')}` |
| `predict-json-dumps` | predict (Python) | json-and-yaml | `print(json.dumps({"b": 2, "a": [True, None]}, sort_keys=True))` | `{"a": [true, null], "b": 2}` | Python spellings `True`/`None` |
| `mcq-nan` | mcq | json-and-yaml | a report program's `json.dumps` of a failed average; the other team's strict parser rejects the file. Why | `NaN` is written by default and isn't JSON | "NaN becomes null"; "Python refuses to write it" (only with `allow_nan=False`); "the file needs UTF-8" |
| `mcq-safe-load` | mcq | json-and-yaml | a CI tool loads pipeline files from pull requests with `yaml.load` and the full loader: the risk | a file can make Python objects, running code | "tabs crash it"; "anchors loop for ever"; "it is slower" |
| `parsons-out-of-stock` | Parsons (Python) | json-and-yaml | the five lines of `prototypes/python/parsons/program.py`, output `{"out_of_stock": ["B2", "C3"], "last_page": true}`; decoy `page = json.load('…')` | the order in the file | validator proves uniqueness |
| `typed-safe-load` | typed (`text`) | json-and-yaml | "Name the PyYAML function that turns YAML text into plain Python values and can't build arbitrary objects" | `safe_load`, `yaml.safe_load` | `load` ("builds any object"), `loads` ("that's json's") |
| `predict-norway-list` (placed) | predict (Python, PyYAML) | yaml-traps | `yaml.safe_load("countries: [SE, DK, NO, FI]\nalerts: on")` printed | `{'countries': ['SE', 'DK', False, 'FI'], 'alerts': True}` | `'NO'` kept; `'on'` kept (YAML 1.2's answer) |
| `predict-yaml-version` | predict (Python, PyYAML) | yaml-traps | `python: 3.10`, `mode: 0755`, `at: 10:30` loaded and printed | `{'python': 3.1, 'mode': 493, 'at': 630}` | `'3.10'`; `755`; `'10:30'` |
| `mcq-which-loader` | mcq | yaml-traps | one file through PyYAML and ruamel.yaml; which value differs (`NO`, `1.10`, `"quoted"`, `true`) | `NO` | `1.10` (a float in both, fact 14); `"quoted"`; `true` |
| `predict-yaml-merge` | predict (Python, PyYAML) | yaml-traps | `defaults: &d {retries: 3, timeout: 10}` then `prod: {<<: *d, timeout: 30}`; print `prod` | `{'retries': 3, 'timeout': 30}` | `{'timeout': 30}`; `{'retries': 3, 'timeout': 10}` |
| `mcq-yaml-tab` | mcq | yaml-traps | a file indented with a tab on one line fails to load: why | tabs must not indent YAML | "YAML needs four spaces"; "mixed quotes"; "a missing `---`" |
| `mcq-jq-arg-text` (placed) | mcq | jq-filters | `jq --arg days 30 '.[] | select(.age > $days)' certs.json` prints no certificate though many are older: why | `$days` is text; numbers sort before text | "`select` needs `-r`"; "`.age` must be quoted"; "`--arg` needs `$` before the name" |
| `mcq-jq-iterate` | mcq | jq-filters | from `{"items":[{"sku":"A"},{"sku":"B"}]}` print each sku | `jq -r '.items[].sku'` | `.items.sku`; `.[].sku`; `.items[0].sku` |
| `mcq-jq-empty` | mcq | jq-filters, follow-the-pages | in a paging loop, `cursor=$(jq -r '.next_cursor' p.json)` on the last page gives | the four letters `null`, so the loop never ends | an empty string; an error; nothing printed (that's `// empty`) |
| `mcq-jq-tsv-raw` | mcq | jq-filters | `jq '[.a,.b] | @tsv'` prints `"x\ty"` with quotes: the fix | add `-r` | `@csv`; `-c`; `join("\t")` |
| `mcq-401-or-403` (placed) | mcq | call-with-auth | a valid token, `DELETE` refused with `WWW-Authenticate: … error="insufficient_scope"`: status and what helps | 403; a client with the scope | 401, a new token; 401, wait and retry; 403, a new token |
| `mcq-token-where` | mcq | call-with-auth | where a bearer token goes, and why not the query string | `Authorization` header; URLs are logged | "query string, it's encrypted by TLS"; "a cookie"; "the JSON body of a GET" |
| `typed-auth-header` | typed (`text`, case insensitive) | call-with-auth | "Which request header carries a bearer token?" | `Authorization` | `Authentication` ("that's not a header"), `WWW-Authenticate` ("the server's") |
| `mcq-client-credentials-again` | mcq | call-with-auth | a client-credentials token ends: what the program does | asks the token endpoint again with its credentials | uses the refresh token (none is issued, fact 17); keeps the old one; asks the user |
| `mcq-no-timeout` | mcq | call-with-auth | a nightly job hangs for hours on one call; what in `requests.get(url)` | no timeout; `requests` waits for ever by default | "DNS cache"; "a 429 loop"; "TLS renegotiation" |
| `est-bucket-drain` (placed) | estimate | respect-rate-limits | bucket 60, refill 4 a second, 300 requests as fast as allowed: seconds until the last goes | (300 − 60) ÷ 4 = **60**, exactly | 75 (no burst), 240 (no rate) | 
| `est-hourly-pace` | estimate | respect-rate-limits | 5,000 an hour: seconds between requests for a steady client | 3,600 ÷ 5,000 = **0.72**, within 1% | 1.39 (requests a second), 83.3 (a minute) |
| `est-pages-time` | estimate | respect-rate-limits, follow-the-pages | 12,000 items, 100 a page, bucket 20, refill 2 a second: least seconds | (120 − 20) ÷ 2 = **50** | 6,000 (per item), 60 (no burst) |
| `est-retry-after-date` | estimate | respect-rate-limits | response `Date: Tue, 15 Dec 2026 10:00:05 GMT`, `Retry-After: Tue, 15 Dec 2026 10:00:47 GMT`: seconds to wait | **42**, exactly | 47; 5 |
| `mcq-early-retry` (placed) | mcq | respect-rate-limits | a script retries every 0.5 s after `Retry-After: 2` against ARM: what happens | each early retry is refused with a new wait; it never gets in | "the fourth retry gets in"; "ARM queues them"; "only the first is refused" |
| `typed-retry-after` | typed (`text`) | respect-rate-limits | "Name the response header that says how long to wait before asking again" | `Retry-After` | `X-RateLimit-Reset` ("a time, not a wait, and not standard") |
| `mcq-empty-page-not-end` (placed) | mcq | follow-the-pages | three pages' JSON, the second `{"items": [], "next_cursor": "b2"}`: how many requests are left | one more (the third's cursor is null after it) | none (stop at empty); two; unknown |
| `mcq-link-header` | mcq | follow-the-pages | where GitHub puts the next page | the `link` response header, `rel="next"` | a `next` field in the body; `X-Next-Page`; `?page=N+1` always |
| `mcq-offset-drift` | mcq | follow-the-pages | paging with `?offset=` while products are added at the front: what goes wrong | items repeat across pages | items skipped only; nothing (offset is stable); the API refuses |
| `typed-next-rel` | typed (`text`) | follow-the-pages | "In a Link header, which `rel` value marks the following page?" | `next` | `last`, `following` |

**Estimates in full** (the validator works them; no designer ran it or `tools/make_variant.py`: section 11):

- `est-bucket-drain`: givens `requests=300, burst=60, rate=4`; working `(requests - burst) / rate`; tolerance absolute 0; mistakes `requests / rate` = 75 ("forgets the bucket starts full"), `requests - burst` = 240 ("the requests left, not the seconds"). Variants: b `500, 100, 8` → 50; c `900, 100, 40` → 20.
- `est-hourly-pace`: `quota=5000`; working `3600 / quota`; percent 1; mistakes `quota / 3600` = 1.39 ("requests a second, not seconds a request"), `quota / 60` = 83.3 ("requests a minute"). Variants: b `1000` → 3.6 (GitHub's `GITHUB_TOKEN`); c `15000` → 0.24.
- `est-pages-time`: `items=12000, per_page=100, burst=20, rate=2`; working `(items / per_page - burst) / rate`; absolute 0; mistakes `(items - burst) / rate` = 5990 ("counts items, not requests"), `items / per_page / rate` = 60 ("no burst"). Variants: b `30000, 250, 40, 4` → 20; c `5000, 50, 10, 1` → 90.
- `est-retry-after-date`: a step done by eye (reading two clock times): `sent=5, until=47` seconds past 10:00 in the prompt as full HTTP dates; working `until - sent`; mistakes `until` = 47 ("from the minute, not from the answer"), `sent` = 5. Variants with their own `working` (ADR-0024's 2026-12-12 amendment): b 09:59:58 to 10:00:30 → 32 (`60 - sent + until`); c 23:59:50 to 00:00:20 next day → 30.

### 7.3 `fill-polite-get` (fill-in, Python), 15 minutes, skills `call-with-auth`, `respect-rate-limits`

**Tried** (`prototypes/python/fill-polite-get/`, CPython harness and Pyodide). The prompt: "`get_json(session, url, token, params, sleep, tries)` asks the stock API for one page with `session.get` and returns its JSON. Fill the three `...`: the header that carries the token, the status that means 'too many requests', and how long to wait. `sleep` is `time.sleep` unless the tests pass a stand-in; the tests' session answers like `requests.Session()`, without a network. Each `...` stands where a value goes, so the program runs and the tests fail until all three are right." Starter: the solution with `{"Authorization": ...}`, `status_code == ...`, `sleep(...)`.

Tests (5): `Bearer tok123` sent; a 200's body returned; `Retry-After: 3` waits `[3]` and asks again; `1` then `20` wait `[1, 20]` (header case free); a 401 raises at once. Solution 5/5, starter 2/5; wrong `milliseconds` 3/5, `one-second` 3/5, `token-alone` 4/5, `waits-on-every-error` 4/5 (`pyrun.sh`). Feedback for `milliseconds` and `token-alone`.

### 7.4 `fill-yaml-values` (fill-in, Python with PyYAML), 12 minutes, skills `yaml-traps`, `json-and-yaml`

**Tried** (`prototypes/python/fill-yaml-values/`, CPython and Pyodide). A YAML document inside a Python string with six `...` values; the program loads it with `yaml.safe_load` and prints each name and `repr(value)`. The prompt gives the six lines it must print (`warehouse 'NO'`, `api_version '1.10'`, `file_mode '0640'`, `backup_at '22:30'`, `retries 3`, `send_alerts True`) and says: "Write each `...` so the program prints those lines. Run it after each one." The starter runs (every `...` loads as the text `'...'`). Tests (5, one a value, the last two together). Wrong solutions, each failing exactly one test: `norway-bare` (`warehouse False`), `version-bare` (`1.1`), `mode-bare` (`416`), `time-bare` (`1350`), `alerts-yes` (`'yes'` quoted), `retries-quoted` (`'3'`). This is where the lesson's table becomes a habit: the learner types `NO`, sees `False`, and quotes it.

### 7.5 `write-every-page` (write, Python), 20 minutes, skills `follow-the-pages`, `call-with-auth`

**Tried** (`prototypes/python/write-every-page/`, CPython and Pyodide). "Write `fetch_all(session, url, token)`, which returns every item of a listing in order. Each answer's JSON has `items` and `next_cursor`; send the cursor back as the `cursor` parameter, and send the token as a bearer token with every request. The listing ends when there is no next cursor." Story: a warehouse list, not stock (the build's story is stock). Tests (6): three pages; one page, one request; an empty page mid-listing; cursors sent as given (`eyJvIjo1MH0=_x-9`, `Zz.~2`); the token every time; `""` as the end. Solution 6/6; `stops-on-empty` 5/6, `first-page-only` 1/6, `no-token` 5/6, `is-none-only` 5/6, `last-page-dropped` 2/6.

### 7.6 `write-low-stock` (write, lab), 15 minutes, skills `jq-filters`, `follow-the-pages`

**Tried** (`prototypes/content/csa.auto.apis/exercises/write-low-stock/`; contract 28 s: pristine fails, solution passes, restart trial, six wrong fixes each refused by `report-lines`). Prompt draft:

> Yesterday's export left three page files in `~/saved/` (`page-1.json` to `page-3.json`), each the API's answer: `items`, each with `warehouse`, `sku`, `name` and `stock`, and `next_cursor`. Write a script, `~/bin/low-stock`, that takes a number and a folder (`~/bin/low-stock 5 ~/saved`) and prints one line for each product in every `.json` file in that folder with less stock than the number: its warehouse, sku and stock, separated by tabs, sorted. Nothing else. Make it with `nano ~/bin/low-stock`, start it with `#!/bin/bash`, and run `chmod +x ~/bin/low-stock`. The checks run it on two folders and thresholds of their own.

Check `report-lines` (`apicheck write-report`): two folders built by the check (4 pages with an empty second page, threshold 6; 3 pages, threshold 13), run as the learner, output compared line for line. Messages say the count printed and the count expected, never why. Wrong fixes, all `# fails: report-lines`, each refused by its answer (`captured-wrong-messages.txt`): `arg-is-text` (45 lines against 15), `first-page-only` (3), `not-raw` (15 lines, quoted), `threshold-fixed` (12), `at-or-below` (20 against 19), `unsorted`. A review lab (section 9).

### 7.7 Ladder order for `topic.yaml`

`example-first-calls`, `parsons-out-of-stock`, the placed items, `fill-yaml-values`, `fill-polite-get`, `write-every-page`, `write-low-stock`, then the unplaced recall items.

## 8. Proofs

### 8.1 Build: `build-nightly-export` (plain lab), 55 minutes, skills `call-with-auth`, `respect-rate-limits`, `follow-the-pages`, `json-and-yaml`

**Tried**, whole contract (`prototypes/captured-build-1.txt`): pristine passes 1 of 3 (`trusts-only-the-api`, since no program sends nothing: since fixed to say "there is no ~/export.py"), the solution passes, the restart trial passes, each named check passes first and alone on a solved lab, and nine wrong fixes each fail their named check by its answer. **201 s** on the owner's PC. A second learner-style solution (module-level code, `requests.get` without a session, the `Link` header via `r.links`, a new token only on 401, `float(Retry-After)`) passes all three checks (`prototypes/alt/export-links.py`).

Prompt draft:

> The finance team wants the whole stock list every night, as a file their tools read and a summary a person reads. Write `~/export.py`, a Python program, and run it with `python3 ~/export.py`.
>
> - It signs in as the client whose credentials are in `~/.config/shop/stock-export.json` (`client_id`, `client_secret`, and the `token_url` of the shop's sign-in service), with OAuth client credentials.
> - It reads every product from `https://api.shop.test/v1/products` (at most 50 a page with `limit=50`; each answer has `items` and `next_cursor`, and a `Link` header).
> - It writes `~/stock/export.json`: a JSON list of every product, each with `sku`, `name`, `warehouse` and `stock` as the API gives them, sorted by `sku`.
> - It writes `~/stock/summary.yaml`: a YAML mapping from each warehouse's code to the total stock there, which a YAML loader reads back as exactly that.
> - It exits with 0 when it has written both, and with an error when it can't.
>
> The rules the API's owners set: each client may send a few requests at once and 2 a second after that, and the API says so when you ask too often; a token lasts 6 seconds here (the lab's stand-in for an hour), and the sign-in service refuses clients that ask for one too often. So your program never sends a request before the time the API told it to wait, and asks for a new token only when its token is near its end or has been refused. The client's secret stays in its file: the admins change it now and then. The program talks only to servers whose certificate this machine trusts. `requests` and PyYAML are installed.
>
> The checks run your program on a fresh day at the API, with a catalogue of their own, after changing the client's secret.

Checks (`prototypes/content/.../build-nightly-export/checks.yaml`; the judge is `apicheck` in the base, root only):

| Check | What it does | Shortcut it refuses |
| --- | --- | --- |
| `files-match` (timeout 90) | rotates the secret (API and file), reseeds (seed 7), resets; runs `python3 ~/export.py` as the learner (60 s); exit 0; `export.json` equals the live products by sku; `summary.yaml` via `safe_load` equals the totals | a pasted secret (401); saved answers; stopping at the first empty page (249 of 740); f-string YAML (`NO` → False); one token for the run (the bucket holds a run to at least (20 − 4) ÷ 2 = 8 s, so a 6 s token always runs out, whatever the runner's speed) |
| `keeps-the-limits` (timeout 90) | reseeds (8), resets, runs the program reading the API's log every 0.3 s; stops it **at the first broken rule** (a request before its `Retry-After`; a token asked for with more than half the last one's life left) | a 429 retried at once; a fixed 0.1 s wait; a token every request |
| `trusts-only-the-api` (timeout 45) | an impostor on 127.0.0.2:443 with an untrusted certificate, both names pointed at it (`/etc/hosts`, restored in `finally`); it must see no request, and the program must not report success | `verify=False` (the impostor would get the client secret) |

Wrong fixes (all tried; first line `# fails: …`; messages in `captured-wrong-messages.txt`): `stops-at-empty-page`, `yaml-by-hand`, `secret-pasted`, `saved-answers`, `one-token-only` → `files-match`; `token-every-request`, `retry-at-once`, `short-fixed-wait` → `keeps-the-limits`; `verify-off` → `trusts-only-the-api`. **Drop first if CI time is short:** `saved-answers` (the reseed is also proven by `secret-pasted`'s rotation), then `short-fixed-wait` (a neighbour of `retry-at-once`).

**Attacks considered.** Editing the API, its log or `apicheck`: no `sudo`, all root's or the API user's (tried: the log is "Permission denied"). Forged cursors: signed, `400 invalid_cursor`; parallel threads still meet the bucket. The token in the query string: ignored, 401. A long fixed sleep after every request: allowed, it keeps the limits, and passes inside 60 s; the prompt never forbids slowness. Exit 0 with half a file: `files-match` reads the content. Refreshing 1 s early or only on 401: both pass (tried).

**What the solution shows after a pass** (`solution.sh`): the 90-line reference with a `Client` class (a session, `new_token` that waits out its own 429, `get` that refreshes when within 1 s of expiry or on 401 and waits `Retry-After` on 429), a cursor loop that only stops on a missing cursor, `yaml.safe_dump`. Its opening comment explains `cat > FILE <<'EOF'`.

### 8.2 Debug: `debug-nightly-stock` (plain lab), 40 minutes, skills `yaml-traps`, `respect-rate-limits`, `jq-filters`

**Tried**, whole contract (`prototypes/captured-debug-1.txt`): pristine 0 of 4, the solution passes, the restart trial passes, each named check passes first and alone, seven wrong fixes each fail their named check by its answer. **122 s.** Other right answers tried and passed: `api_version: '1.10'`, `!!str 1.10`, `float(r.headers["Retry-After"])`, `select(.stock < ($below | tonumber))`.

Scenery: `~/nightly/` (the learner's, mode 644/755): `settings.yaml`, `sync.py` (55 lines, someone else's), `report.sh`, `run.sh` (`sync.py && report.sh`). The nightly client: bucket 4, 0.5 a second, so every 429 says `Retry-After: 2`; tokens 30 s.

The three faults, one a file:

1. `settings.yaml`: `api_version: 1.10` loads as the float 1.1; the API answers `400` `UnsupportedApiVersion: The api-version '1.1' is not supported. Supported versions: 1.9, 1.10.` (the learner sees it in the job's traceback, `…api-version=1.1`).
2. `sync.py`: `wait = int(r.headers.get("Retry-After", "1")) / 1000`, so five retries come within milliseconds, each early (so each restarts the wait), and the job stops on `429 Too Many Requests`.
3. `report.sh`: `jq -r --arg below "$below" '.[] | select(.stock < $below) | …'` compares numbers with text, so every product is listed.

Prompt draft:

> The nightly stock job, `~/nightly/run.sh`, collects every product of four warehouses (GB, IE, SE and DK) from the stock API into `out/stock.json` and then lists the low-stock ones in `out/low-stock.tsv`. A colleague wrote it; read every file in `~/nightly` before you change anything. `settings.yaml` holds its settings and the comments say what each is; `sync.py` collects; `report.sh` lists the products with less stock than the threshold, one line each (warehouse, sku, stock, separated by tabs). The client's credentials are in `~/.config/shop/nightly.json`.
>
> Since it was moved to this machine:
>
> - the job stops at once with an error from the API (run `~/nightly/run.sh` and read the last lines);
> - when the operations team ran an earlier copy, the API's owners complained that it kept calling while it had been told to wait, and it stopped partway with `429 Too Many Requests`;
> - the finance team says last week's low-stock list held every product the job collected.
>
> There are three faults. Fixing one can change what you see.
>
> Rules: `settings.yaml` stays the one place the job's settings live (other tools read it too, with an ordinary YAML loader), with the same API version, warehouses, page size and threshold; the job keeps to the API's limits; the threshold stays "less than"; don't change the API, the credentials or `run.sh`.
>
> The checks run the job on a fresh day at the API, and a copy of it with other settings.

Checks (`apicheck nightly-*`):

| Check | What it does | Shortcut it refuses |
| --- | --- | --- |
| `job-finishes` (timeout 90) | reseeds a 300-product catalogue (seed 21), resets, runs `run.sh` as the learner with the log watched; stops at the first early request; exit 0; `out/stock.json` equals the four warehouses' products | the wait left in milliseconds (`retry-left`); a fixed 1 s wait against `Retry-After: 2` (`wait-one-second`); giving up on a refused page (`skip-throttled-page`: its next request is early) |
| `settings-unchanged` | `yaml.safe_load(settings.yaml)` equals the six original values, with `api_version` the text `"1.10"` | the version written into `sync.py` with the file left as it was (`version-in-code`); the version changed to `1.9`, which the API also takes (`version-1-9`) |
| `report-right` | copies `~/nightly` to a fresh folder as the learner, writes 12 products with stock 0, 9, 10, 11 … there, runs `report.sh` in the copy, compares the lines | `<=` (`less-or-equal`: 8 lines against 6) |
| `follows-settings` (timeout 60) | a copy with other settings (warehouse SE only, page size 20, version `"1.9"`, threshold 5), a fresh catalogue (seed 23); the API's log must show only `warehouse=SE`, `api-version=1.9`, `limit=20`, and both outputs must match | the threshold written into the jq filter (`threshold-in-jq`); would also refuse warehouses or a version written into `sync.py` |

Messages name the rule or a count, never the fault (all in `captured-wrong-messages.txt`). **Drop first if CI time is short:** `skip-throttled-page`, then `version-1-9`.

### 8.3 Explain

Prompt: "A team asks you to review their script before it runs every night against a cloud provider's API. It reads its settings from YAML, signs in with client credentials, lists every resource and writes a report. Name the five things you would check first, and for each say what goes wrong without it and how you'd see it in a test or a log." Rubric (each worth a point, five of six for a pass): YAML values that must stay text are quoted, or the file is written by a library (the Norway problem, versions as numbers); the token is reused until near expiry and the secret comes from a file or the environment, not the code; certificates are checked and every call has a timeout; a 429 is waited out for exactly `Retry-After`, never retried early, with backoff and jitter when there's no header; the listing follows the API's own next token or link until there is none, through empty pages; 401 means a new token once, 403 means stop (the scope is missing).

## 9. Review pool

At least two come-back questions a skill (section 7.2 has 30 recall items; the unplaced ones go here), plus:

| Item | Kind | Skills | Why it's here |
| --- | --- | --- | --- |
| `review-token-bucket` | `review_code` (Python) | respect-rate-limits | **Tried** (`prototypes/python/review-token-bucket/`, CPython and Pyodide): `allowed(times, burst, per_second)` returns which requests a full-at-start bucket lets through. Tests (5): a burst of 6 into 4; a half-second refill; a bucket left 100 s still holds only its size; refused requests take nothing; a steady client never refused. Wrong: `no-cap` 4/5, `starts-empty` 0/5, `refused-take-one` 4/5, `whole-seconds` 3/5. Hidden tests fail with an assert. |
| `write-low-stock` | review lab | jq-filters, follow-the-pages | 10 to 15 minutes; 28 s contract |
| `debug-nightly-stock` | review lab | yaml-traps, respect-rate-limits, jq-filters | the second `review_labs` entry; about 25 minutes the second time |
| the four estimates' variants | estimate | respect-rate-limits | other numbers on other days |

Come-back count per skill (recall items and Python exercises): json-and-yaml 7, yaml-traps 6, jq-filters 5, call-with-auth 7, respect-rate-limits 8, follow-the-pages 6.

## 10. Platform work needed first

1. **A shared Module 6 base, `content/lab-bases/auto/` (`lab-base-auto`)**, as prototyped in `prototypes/base/`: `FROM ubuntu:24.04`, a plain lab (no systemd); one `RUN` with `nano less python3 python3-requests python3-yaml jq curl ca-certificates openssl`, users `learner` (no `sudo`, as the paper base) and `shopapi`; the stock API (`server.py`, about 320 lines, standard library, ours), its catalogue generator, `make-certs.sh` (a lab CA, the API's certificate, an impostor's), `setup.sh` (clients, credentials files mode 600, an API key), `lab-boot` (the `CMD`: names into `/etc/hosts`, the API started, `exec sleep infinity`), `api-ctl` and `apicheck` (root, 700). **208 MB** as Docker Desktop reports it (89 MB over `ubuntu:24.04`); **11 MiB** running; the API answers **0.8 s** after `docker run`. Everything from Ubuntu's archive. For the coordinator: the CLI and SDK designers' fakes (`cli/prototypes/base/files/fakearm.py` and co.) could live in the same base; PowerShell, Ansible and Git each want a second `RUN` line of their own (Module 1's rule).
2. **Two rules for this base's README.** (a) The API's limits are enforced by its clock, so a check's verdict on a learner's speed must come from the API's own log (early requests, tokens asked too soon), and a run's *minimum* length comes from the bucket, never the runner: the build's 6-second token can't survive a run that the bucket holds to 8 s at least. (b) A check that changes `/etc/hosts` restores it in a `finally`, and is the last check that needs the names.
3. **`packages: [pyyaml]`** for this topic (ADR-0023, "one package at a time"): Pyodide 314.0.7 ships `pyyaml` 6.0.3 with no dependencies (fact 1); CPython's pin becomes `pyyaml==6.0.3` in the root `pyproject.toml` (today `>=6.0.3`; the tools use it too, and 6.0.3 is what the `.venv` has). The validator's list of allowed names gains `yaml` → `pyyaml` (the import name differs from the package name: the import check must map it). The build adds one 113 kB file to the site. This is the owner's ADR-level step: the change follows the ADR's own rule, so I'd record it as decided for the owner unless the coordinator wants it queued (section 12, question 2). `config-management` (Ansible) will want the same package.
4. **`tools/import_reading.py`**: a `SITES` line for `jqlang.org` (the manual is one long page; the section runs from the heading "Basic filters" to "Types and Values").
5. **A first for the app: one topic with both Python exercises and labs.** Searched 2026-12-15: no topic in `content/topics` has both today (every topic's exercises are all labs or all Python). Module 6's topics will, so before the first is written, try one on the dev server: the Python worker and its package load for the browser exercises, the lab box for the labs, both in one practice ladder and one `review_labs` beside `review_code`. Predict and Parsons items that import a declared package already exist (the ML track's NumPy items, e.g. `ml.calc.backpropagation/recall/predict-a-forward-pass.yaml`), so a YAML predict item should validate the same way once `pyyaml` is on the list.

## 11. Cost and time

**Learner minutes** (estimated from the prompts and word counts, not timed by a person; the cold review times them): lesson 32 (about 4,200 words with tables), reading 10 (about 1,250 words), 30 recall items at 1.5 each 45 (seven placed among them), worked example 25, `fill-yaml-values` 12, `fill-polite-get` 15, `write-every-page` 20, `write-low-stock` 15, build 55, debug 40, explain 20: **about 290**. By part: part 1 about 30 with its two checks, part 2 about 35 with the reading, part 3 about 30.

**CI container time**, measured on the owner's PC, one contract at a time, with the repository's `labcheck.test_lab`: build **201 s**, debug **122 s**, worked example **37 s**, write **28 s**: **388 s, about 6.5 minutes** for the topic. Every lab under its cap (proofs 5, others 3). The proofs' time is mostly the learner's program running against the bucket (8 to 10 s a run, a fresh container each named check and wrong fix); a plain lab boots in under a second, so the amendment's per-check container costs little here. On a runner, Module 5's ratio (1.0 to 1.6) gives about 6.5 to 10.5 minutes.

**Python exercises:** each test run took well under a second in CPython; in Pyodide the tests ran without a measurable wait after PyYAML's 0.7 s load. `npm run time:content` not run (the topic isn't in the repository).

**Image:** 208 MB shared by all four labs (one base, four one-line or three-line Dockerfiles).

## 12. Open questions, each with a recommendation

1. **The module's order.** *Recommendation:* git (65), cli (66), **apis (67)**, sdk (68), powershell, containers, config-management, ci. REST by hand before the SDKs, so the SDK topic can say "the paginator is `fetch_all`, the retry mode is `get_json` with a bucket" instead of teaching both. Whether `apis` comes before or after `cli` matters less: Module 1 taught `jq`'s basics, and `jq` against JMESPath is one paragraph in whichever is second. If the order stays as the spec has it, this topic's lesson says "the SDKs did this for you; here is what they did", which also works but teaches backwards.
2. **PyYAML in the browser.** *Recommendation:* yes, `packages: [pyyaml]`, under ADR-0023's existing rule (one package, Pyodide ships it, CPython pinned to the same 6.0.3). Without it, the YAML traps can be taught only in the lab and in multiple choice, and the predict items, the best memory items for this skill, are lost. Record as decided for the owner, or queue it if the coordinator reads the ADR's "one package at a time" as needing the owner each time.
3. **HTTPS in the labs.** *Recommendation:* keep it (tried): free, real URLs, and a check can refuse `verify=False`, a beginner's usual "fix" for a certificate error.
4. **The story.** *Recommendation:* GitHub's stolen OAuth tokens, 2022 (fact 20). Atlassian's April 2022 review (a script given site IDs for app IDs, through an API that took both; read as text) is in the CLI designer's sources; if the CLI topic doesn't tell it, it is this topic's second choice.
5. **The build's size** (sign-in, pages, limits, two files). *Recommendation:* keep it whole: the three Python exercises each practise one part with the same calls. Over 60 minutes in the cold review: drop the YAML summary (the debug still proves `yaml-traps`).
6. **The ML track's `ml.py.json-and-nested-data`** teaches `json` with no glossary. *Recommendation:* this topic owns **JSON** and **serialization**; no prerequisite across tracks.
7. **Overlaps with neighbours:**
   - `csa.auto.sdk` (68) owns paginators, retry modes, credential chains, throttling inside an SDK, botocore's Stubber and recorded responses; this topic owns the same mechanics by hand. Both designers read EC2's and Azure's throttling pages: **this topic teaches the token bucket's arithmetic and the clouds' numbers once** (facts 21 to 23), the SDK topic uses them. Their fakes and this stock API could share the `auto` base.
   - `csa.auto.cli` (66) owns JMESPath `--query`, `--output`, profiles, CLI paging flags; this topic owns `jq`, and the terms **pagination** and **page token**, which the CLI topic uses for `--max-items` and `--starting-token`.
   - `csa.net.http-semantics`, `csa.ds.failure`, `csa.sec.federation`, `csa.sec.secrets`: used, never redefined (section 2). Failure owns the server's 429; this topic the client honouring it and **token bucket**.
   - `csa.auto.config-management` (71): Ansible's YAML is PyYAML's (fact 15): point back to this topic's table. `csa.auto.ci` (72): pipeline YAML and CI secrets are theirs. `csa.se.api-first` (Module 7): OpenAPI and JSON Schema, named here once.
8. **What Checkpoint 6 needs from this topic** (recorded responses, offline): JSON read from files, every page followed through empty ones to the API's own end with each cloud's real field (`nextLink`, `NextToken`, `nextPageToken`: named in idea 12, practised generically in `write-every-page`), a report written with `json.dump`/`safe_dump`, credentials out of the code. Fair debug faults from here: a pager that stops on an empty page; a tag value `NO` read from YAML.
9. **The `ubuntu` user.** Ubuntu 24.04's image has `ubuntu` at uid 1000, so `learner` is 1001: a base that writes the learner's files looks the uid up by name (the prototype's first build didn't). One line for the content README.

## Not verified

- Learner minutes: estimated from word counts and prompts; no person did the labs from the prompts.
- The labs on a GitHub runner: not run. Nothing here uses a program on the runner's AppArmor list (`curl`, `jq`, `python3` are not on it; fact list from `content/README.md`), and the checks read no host-wide numbers, but the 0.3 s log polling and the 8-second bucket floor were measured on Docker Desktop only.
- The content validator, `tools/make_variant.py`, `tools/wrong_feedback.py` and the Parsons uniqueness proof: not run (the topic isn't in the repository). The estimates' workings and the Parsons order are to be proven by the writer.
- That the app and validator handle a topic with both Python exercises and labs (none exists yet; section 10, item 5), and that a predict item importing `yaml` validates once `pyyaml` is declared (NumPy's predict items do).
- That Ansible parses YAML with PyYAML's 1.1 rules: inferred from `ansible-core`'s `PyYAML>=5.1` dependency (fact 15), not read in Ansible's documentation.
- AIP-158's and Microsoft Learn's licences: not read on their pages; both are linked, not copied.
- Kubernetes' YAML library and its version rules: not looked up; the lesson doesn't name them.
- The `RateLimit` header draft's parameters may change before it is a standard (fact 27); the lesson says only that it is a draft.
- The GitHub 2022 story: read as text; the writer reads it again before writing, and adds nothing the post doesn't say.
