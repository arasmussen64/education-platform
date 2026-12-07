# ADR-0023: Packages beyond the standard library, in both Python runtimes

- **Status:** Accepted (by the owner on 2026-11-10: "I accept ADR-0023")
- **Date:** 2026-11-10

## Context

Learner Python runs in two places that must agree ([harness/README.md](../../harness/README.md)): the browser, inside Pyodide, and CPython on GitHub, where the content validator proves every reference solution passes and every known-wrong solution fails. Until now both used the standard library only.

The Machine Learning Foundations track's Module 3, linear algebra ([spec](../specs/ml-foundations.md)), is written in NumPy, as every ML library is. Module 1 taught vectors and matrices as lists on purpose, so the learner knows what the array is doing for them; from Module 3 on, the tool itself is the lesson. Later modules add more (plotting is its own question, left open here).

What's true of the runtimes:

- Pyodide ships NumPy as a package built for the browser, downloaded on request from the same CDN as Pyodide itself (about ten megabytes, cached by the browser afterwards; two seconds on a good connection). The exact version is pinned by the Pyodide release the app uses.
- CPython gets NumPy from PyPI through uv, where the same version is available.
- Loading a package takes longer than a learner's program is allowed to run (five seconds), so it can't hide inside a Run.
- Most topics don't need it. Python Foundations, the cloud track and the first two ML modules shouldn't pay the download.

## Decision

1. **A topic declares the packages its code imports:** `packages: [numpy]` in `topic.yaml`. The content model allows only names on a short list (NumPy, to start), and the validator refuses code that imports a package its topic doesn't declare, so a topic can't work on GitHub and fail in the browser.
2. **The browser loads a topic's packages on first use, before the first Run, Check or Step through on that topic,** with its own time limit (two minutes) separate from the program's. Once loaded, a worker keeps them; a worker replaced after a time-out loads them again on the next request. Topics without packages are untouched: nothing is downloaded.
3. **CPython pins the version Pyodide ships** (`numpy==2.4.6` for Pyodide 314.0.7, in the root `pyproject.toml`), the way the Python minor version is already pinned, so the two runtimes print the same arrays and raise the same errors. Bumping Pyodide means bumping the pin, and the Pyodide test (`content.pyodide.test.ts`) runs every ready solution with the packages loaded, so a mismatch shows up on the pull request.
4. **One package at a time.** Adding another name to the list is a small change, but it needs the same two checks: that Pyodide ships it, and that the version can be matched on PyPI.

## Alternatives considered

- **Pure-Python lists for Module 3,** as in Module 1: teaches the ideas, not the tool, and every later module (neural networks from scratch, transformers) needs arrays anyway. Rejected for Module 3 onward; kept for Module 1, where it was the point.
- **Load NumPy for every topic at start-up:** simplest, but ten megabytes for a learner on a phone doing Python Foundations, for nothing. Rejected.
- **Self-host the package files on Cloudflare** instead of the CDN: no advantage while the CDN is the same one Pyodide already comes from, and it would make every Pyodide bump a bigger change. Not now.
- **Let any PyPI package in through micropip:** pure-Python packages would work, compiled ones wouldn't, and nothing would pin versions between the runtimes. Rejected; the short list is the point.

## Consequences

- The ML track's Module 3 can be written in NumPy, and the first topic, NumPy arrays, proves the path end to end.
- A new field in the content model and the web types, a `load` message in the Python worker's protocol, and a longer time limit for it; the content validator gains a check that imports match declarations.
- The first Run on a NumPy topic takes a few seconds longer while the package downloads; the button shows it's working. The learner's answer and review logs are unchanged.
- CI's Pyodide test downloads NumPy from the CDN on each run (Node caches it in `node_modules` within a run). If that proves flaky, the wheel can be cached between runs like the other dependencies.
- The owner's choice was to accept NumPy in the browser on these terms, or to ask for Module 3 in plain Python. The owner accepted it on 2026-11-10. By then the ML track's Modules 3 to 8 had been written on it while it was still proposed: 39 ready topics declare `packages: [numpy]`.

## Amendment (2026-12-06): the site serves the packages itself

**Status:** Proposed. Built on under the owner's instruction of 2026-12-06 ("Start building all of these", [the top-tier plan](../plans/top-tier/README.md), item 9), and listed in [the owner queue](../owner-queue.md) under "Decided for you".

The decision above left the package files on Pyodide's CDN, jsDelivr, and set aside hosting them on Cloudflare: "no advantage while the CDN is the same one Pyodide already comes from". On 2026-12-06 Pyodide itself moved to the site, so that reason is gone, and two reasons to move the packages with it arrived:

- **The security policy.** Since item 8 the site sends a content security policy, the list of hosts a page may load from. With the packages on jsDelivr, that host stays on the list for requests. With them on the site, the list names no outside host for scripts or for requests except the database.
- **One thing fewer that can be down.** A learner on a NumPy topic needed jsDelivr reachable from their network. Now they need only the site they're already on.

**What changes.**

- The build downloads each package a topic declares, and whatever it depends on by Pyodide's lock file (`pyodide-lock.json`), from jsDelivr, once; checks it against the sha256 the lock file gives; and copies it into the built site beside Pyodide, at `/pyodide/v<version>/`. A file with the wrong checksum fails the build. A failed download is tried four times.
- Nothing binary is committed. The download is kept in `node_modules/pyodide/`, where Pyodide in Node already kept its own copy for the tests, so the tests and the build share it.
- Today that is one file: NumPy 2.4.6, 2,960,568 bytes, which depends on nothing. With Pyodide's five files the site serves 16.5 MB more, in six files, the largest 9.6 MB; Cloudflare's limits on the free plan are 25 MiB a file and 20,000 files (the site has about 6,000).
- A topic that declares a new package needs nothing else done: the build fetches and serves it. A test fails if the topics' packages come to more than ten files, so that a package which pulls in many others is a decision, not a surprise.

**What it costs.** The correction to "about ten megabytes" above: NumPy is about three. A Pyodide bump is no bigger a change than before: the version is one constant and one line of `package.json`, and the files follow. The build now needs jsDelivr reachable (Cloudflare's build, and CI's when the tests haven't already fetched the file); a learner no longer does. If a build ever fails for that, the answer in the last consequence above still stands: keep the file between runs.

**Not chosen.** Committing the `.whl` to git: three megabytes of binary in a public repository's history for every NumPy release, for the sake of a build that doesn't need the network. Leaving the packages on the CDN while Pyodide moved: it works, and keeps jsDelivr in the policy for no gain.
