# Content

Everything learners see: tracks, topics, lessons and exercises, as plain files in git. The formats are defined in the [data model](../docs/specs/data-model.md#content-files). [`tools/validate_content.py`](../tools/validate_content.py) checks all of it on every pull request.

## Layout

```text
content/
├── tracks/<track-id>.yaml           modules, and which topics are in each; one file per track
├── diagnostics/<id>.yaml            a ladder the placement test walks, e.g. math (ADR-0021)
├── lab-bases/<name>/                a base image labs can start FROM: net, id, vault, pay, policy, tm (below)
└── topics/<topic-id>/
    ├── topic.yaml                   metadata, prerequisites, resources, which items to use
    ├── lesson.mdx                   the AI-written intro and recap around the main resource
    ├── glossary.yaml                the terms this topic teaches, defined in a line each (ADR-0026)
    ├── readings/<name>.html         a copy of a reading, shown inside the lesson, where its licence allows (ADR-0031)
    ├── recall/<item>.yaml           multiple-choice, predict-the-output (Python or shell), Parsons, estimate and typed items
    └── exercises/<item>/
        ├── exercise.yaml
        ├── starter.py               fill-in and debug exercises (must fail the tests)
        ├── solution.py              the reference solution (must pass)
        ├── test_exercise.py         the tests
        └── wrong/*.py               known-wrong solutions (each must fail)
    └── exercises/<lab>/             a lab (runtime: lab in exercise.yaml, ADR-0018)
        ├── exercise.yaml
        ├── Dockerfile               the scenario: a base image, a learner user, seed.sh
        ├── checks.yaml              the checks: a command each, run inside the container
        ├── solution.sh              the reference fix (must pass every check)
        └── wrong/*.sh               known-wrong fixes (each must fail a check)
```

## Three tracks

- **Python Foundations** (`py.*`) was written by hand, topic by topic. All 36 of its topics are `ready`.
- **Machine Learning Foundations** (`ml.*`, [docs/specs/ml-foundations.md](../docs/specs/ml-foundations.md)) has Modules 1 to 8 `ready` and Module 9, transformers, outlined as `planned` topics; Module 10 is prose in the spec. Its topics build on Python Foundations topics by name (`prerequisites: [py.strings-and-input]`), so they unlock as the learner's Python does; the map reads those topics' progress along with the track's own. Its topics were not written file by file: all but one (`ml.math.vectors-and-matrices`) were first written by a generator, a script that holds a whole topic as text and writes the topic's files (from Module 4 on it also runs every program in the topic first, to capture its real output). Those scripts are archived in [tools/generators/](../tools/generators/README.md) as history. The files here in `content/topics/` are the source of truth: change a topic by editing them, never by re-running a generator, because most of the generators no longer match the content and would undo later fixes.
- **Cloud Solutions Architect** (`csa.*`) has Module 1, Linux and the command line, Module 2, virtualization, hardware and Windows, and Module 3, networking, `ready`; the rest is an outline, where a topic is `planned` until it's written. The outlines are generated from the track's spec, [docs/specs/cloud-solutions-architect.md](../docs/specs/cloud-solutions-architect.md), by `tools/outline_cloud_track.py`. To change an outline, change the spec and run the script again (`python -m uv run python tools/outline_cloud_track.py`). Once a topic is being written, its `topic.yaml` loses the generated marker and the script leaves it alone from then on.

## A topic's life

| `status`  | Meaning                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------- |
| `planned` | An outline: title, summary, prerequisites. It shows on the map, but there's nothing to learn yet. |
| `draft`   | Being written. Whatever exists is checked, but the topic isn't shown to learners.                 |
| `ready`   | Complete: learners see it. It must meet the content definition of done (below).                   |

## Writing a topic

1. Set `status: draft` and fill in `topic.yaml`: objectives, resources (each with its license, and whether we embed or link it), the explain prompt and rubric. If the topic's code imports a package beyond the standard library (NumPy, so far), list it under `packages:` ([ADR-0023](../docs/decisions/0023-packages-in-both-runtimes.md)); the browser loads it on first use, and the checker refuses an import the topic doesn't declare.

   Record each resource's license as its own source states it, read on the day you add it. Two licenses were recorded wrongly before, and one kind of link led to the wrong page. OpenStax books are CC BY-NC-SA 4.0: each book's preface says so, and the record reads `CC BY-NC-SA 4.0 (linked, not copied)`. Chapters of Python for Everybody are CC BY-NC-SA 3.0 by the book's copyright page, whatever the site's footer says. A video plays inside the lesson whenever YouTube allows it (`use: embed`), so the learner doesn't have to leave the page: record it by its YouTube address (`youtube.com/watch?v=...`), one record for each video, and check that it may be embedded by asking YouTube's oEmbed address for it (`https://www.youtube.com/oembed?format=json&url=<the video's address>` answers 200 when it may, 401 when its owner has switched embedding off; such a video stays `use: link`). A video under the standard YouTube licence is recorded as `Standard YouTube licence (official embed)`: YouTube's own player shows it, and nothing is copied. Videos beyond the main one play under "More resources". A 3Blue1Brown series page (`/topics/...`) redirects to the homepage, so never record one.

   Before a topic goes `ready`, fetch each resource and check that its title says what the page covers: a title is a claim the learner acts on (one Shell essentials resource was titled as covering `iostat` and `vmstat`, and mentioned neither). Work out `estimated_minutes` rather than guessing: the lesson and the assigned parts of each reading at about 130 words a minute, more where the learner types along, about a minute and a half for each recall item, and each lab and the explain check on top. The app never shows a lesson as shorter than what's in it (its words, its questions, and its main resource: a clip from `start` to `end`, a copy by its `words`), so the total must hold that and at least half of what the app guesses for the practice and proofs ([ADR-0025](../docs/decisions/0025-topics-in-parts.md), amended 2026-12-06). A test in `web/` (`lessonParts.content.test.tsx`) fails when it doesn't, and says the least total the topic needs. For a main video played whole, write `end:` (its length in seconds), or its time counts for nothing.

   **Bring the resource into the lesson** ([ADR-0031](../docs/decisions/0031-lessons-inside-the-app.md)), in this order: a video that plays in the page (above); else a copy of the reading's text; else a link, with the lesson's own text carrying the topic. A reading may be copied only under a licence on the list in `tools/reading_html.py` (Creative Commons BY, BY-SA, BY-NC and BY-NC-SA, the Python docs' licence, BSD, MIT, Apache, the GPL family, US government work). "No derivatives" and "all rights reserved" stay links. To make a copy:

   ```
   python -m uv run python tools/import_reading.py <topic id> <resource number> --name <file name> --from "<heading or #id>" --to "<heading or #id>"
   ```

   It writes `readings/<name>.html` and prints the `text:` lines to add to the resource, with `use: embed`. Copy exactly the part the title assigns (`--from` and `--to`; `--url` with `--append` adds a book's next section). Then read the file: the words must be the source's, in order, with no menus, adverts or "edit" links left in. Fill in `by` as the source credits itself, `license_url`, and `changes` (which sections, and anything the importer altered). `words` is the copy's length, which the importer prints and the validator checks against the file: after `--append` or an edit, write the new number. Some sources ask for set words: OpenStax's "Access for free at ..." goes in `notice`. Drop "linked, not copied" from the licence. A site the importer hasn't met needs a line in its `SITES` table saying where the article is and what to leave out.

   When a topic's reading can be neither played nor copied, the lesson's own text has to teach everything the topic's items ask (ADR-0031, step 3). Mark each linked page `optional: true`: the app then offers the main one under "Go deeper (optional)". Leave optional pages out of `estimated_minutes`, and have the lesson say what each adds instead of telling the learner to go and read it.

2. Write `lesson.mdx`: `<Intro>` (what to watch for), `<Resource index={0} />`, then `<Recap>`. The first resource in `topic.yaml` is the main one, shown in the lesson; any others are listed after the lesson as "More resources". Write your own explanations; never copy or paraphrase a resource's text. Inside it you can ask the topic's own quick questions, open with a puzzle and tell a real incident: see [Lesson building blocks](#lesson-building-blocks), below.
3. Add the practice ladder: a worked example with labeled steps, then 2–3 recall items, a fill-in exercise, and a write exercise. Everything the build in step 4 needs appears here first: if the build uses a construct (`*args`, an attribute on a function, `argmin`), a practice item or the recap has already shown it.

   A Parsons problem (`type: parsons`: a short program's lines to put back in order, with a decoy or two) goes right after the worked example, where it does the most good. Write a prompt that says what the program prints, and make every line need the one before it, so there's exactly one right order. The validator proves it ([ADR-0016](../docs/decisions/0016-parsons-problems.md), amended): it tries the other orders of the lines (every order up to 7 lines; beyond that, every swap of two lines and every move of a run of lines) and each decoy in place of each line, and fails the item if any of them runs and prints the same output. Two shapes can always trade places, so avoid them: two set-up lines that don't use each other (join them, `a, b = ..., ...`, or build one from the other), and an import or a `def` beside a line that doesn't use it yet (make the line after an import use the module; a `def` whose own line doesn't use the import can always go above it, and two methods in one class can always trade places). An `assert` that passes can sit anywhere after the names it reads, so nothing may follow one in its block. If joining lines brings in syntax the learner hasn't met, the prompt says what it means.

   A fill-in's prompt may say "Until every `...` is replaced, Python can't run the program at all" only when that's true of every blank. A `...` in place of an operator, a keyword, a parameter or the name being assigned is a syntax error, which does stop Python before the program starts. A `...` where a value can stand (`len(...)`, `if ...:`, `x * ...`) is legal Python: the program runs, then stops with a `TypeError` that mentions `ellipsis`, or carries on and gives a wrong answer. Run the starter, and say in the prompt which blanks are which.

   A shell topic (the cloud track's Module 1) asks "what will it print?" with `predict_shell` items instead ([ADR-0017](../docs/decisions/0017-shell-in-the-browser.md)): a few small files, a command over them, and the output, which the validator proves by running the command in real bash. The command runs on Linux in CI and in Git Bash on the owner's PC, so keep it portable: no `jq`, `rev` or `man` (Git Bash has none of them), no `ls -l`, `date`, `du`, `df` or `stat` (their output differs by machine), nothing that shows a path outside the folder, and `find` piped through `sort`. A command that writes to stderr fails the check; redirect an error you want shown with `2>&1`.

   A quick calculation is an `estimate` item ([ADR-0024](../docs/decisions/0024-estimate-questions.md)): the learner types a number, and it's right within the item's tolerance. The fields are in the [data model](../docs/specs/data-model.md#recall-items). Write the prompt with every number the learner needs, in digits, and end it by saying how exact to be ("Exactly." or "Within 15%."). Put each number the prompt states in `given`, by name and as the prompt writes it (30 for "30%"), and write `working`, the sum over those names that gives the answer. A number the learner must know rather than read, like the 8-core minimum, goes into the working as a plain number, so the prompt never has to give the rule away. Give one to three `mistakes`: the wrong answers a learner is likely to reach, each with its value, the wrong sum and a `why` sentence the page shows when an answer matches it. The validator works every sum out exactly (it never runs them as code) and checks that the working gives the answer, that each mistake's sum gives its value, that the tolerance accepts the answer and none of the mistakes, and that every given number is in the prompt. Sums may use numbers, the given names, `+ - * / // % **`, brackets and `min`, `max`, `round`, `ceil`, `floor` and `abs`; `round` sends a half away from zero. A given can't be named after one of those functions or a word Python keeps for itself (`in`, `if`, `and`), and no number in a sum may grow past about 300 digits. The tolerance is `absolute` (within so much either side; 0 means exactly) or `percent` (at most 30). An availability target like "within 0.01%" is `absolute: 0.01` with unit `%`, not `percent: 0.01`. Write money with a currency sign or code (`$0.10` or `0.10 USD`, not "0.10 dollars"), because that's how the validator sees a price, and a prompt with prices needs `prices_as_of` and `prices_source`. Money made up for the question (a savings balance, a loan, a made-up price list, as in the Finance and Markets track) is no one's price: write `amounts: made-up` instead, and the page shows no "prices were read on" note. Write numbers as plain digits: `10000`, not `10_000` or `"10000"`, which the browser reads as text. A `working` that is a bare number, as a mistake's often is, needs quotes (`working: "8"`), because YAML would read it as a number. Give every calculation skill at least three estimate items with different numbers and stories, and never reuse a practice or review item's numbers in a proof.

   A command, a term, a value or a short phrase the learner should remember is a `typed` item ([ADR-0027](../docs/decisions/0027-typed-answers.md)): they type it from memory, which builds memory better than picking it from a list. Use it when the skill is remembering the answer; keep multiple choice for telling options apart. The fields are in the [data model](../docs/specs/data-model.md#recall-items). How to write one:

   - Set `kind: command` for a shell or PowerShell command (its case matters, and a learner may type it after a copied `$ `), or `kind: text` for anything else (case doesn't matter, quotes round it don't count, and one slip of the fingers among the letters of a word of five or more characters is forgiven). Add `case:` only to say otherwise: `case: insensitive` for a PowerShell cmdlet, `case: sensitive` for something like an environment variable's name.
   - Write the prompt so there is one short answer, and say what form it takes: "Type the command", "Name the record type", "Which port?" Never write the answer in the prompt; the validator refuses a prompt that shows a command as code or says a term in so many words.
   - List every answer that should count in `answers`, the usual one first (the page shows it as "the answer"). Think of the spellings a learner who knows it would type: `docker ps` and `docker container ls`; `VNet` and `virtual network`; `443` alone. Spaces, curly quotes, a trailing full stop and (for text) case are already forgiven, so don't list those variants: the validator refuses two answers that read the same. Quote any answer YAML would read as a number or as yes/no: `"443"`, `"yes"`.
   - Give `mistakes` for the wrong answers learners are likely to type, each with the ways of typing it and a `why` sentence the page shows: `docker ps -a` ("lists stopped containers too"), `TCP 80` for HTTPS. A mistake may be one letter away from an answer (`Ingres` beside `Ingress`): the page checks the mistakes before it forgives a slip, so that one is named, not forgiven.
   - Keep each answer to one line and under 120 characters. A command with many equivalent spellings (flags in any order, several options) isn't a good typed item: ask it as multiple choice or a `predict_shell` item instead.
   - In the review pool, a typed item counts as an answer the learner produces.

4. Add the proof: a build exercise (hidden tests, no starter), a debug exercise (a buggy starter), and the explain prompt. A debug's prompt gives what the program should do, the symptom the learner will see, and how many bugs there are. It never says what the bugs are or where they are: finding them is the exercise. This has been the rule since 2026-11-10, and on 2026-11-11 the earlier prompts that named their bugs were rewritten to it in all three tracks ([owner queue](../docs/owner-queue.md), "Decided for you"). The rest of the page mustn't give the bugs away either: a title, a check description or test docstring (shown before the first attempt), or a comment in the file the learner opens states the end state or the purpose, never the bug or the fix. A debug's hints are never shown, because every debug is a proof, so the prompt, a Run and the Check messages must be enough to find every bug.
5. Add a review pool: at least 3 items, at least one whose answer the learner produces: predict-the-output, Parsons, an estimate, a typed item, or a `review_code` exercise. A topic with labs also names one or two of them in `review_labs`: labs short enough to be a 10 to 15 minute refresher weeks later, preferably a debug or a write, never a worked example. A review sometimes asks one in place of a quick question ([ADR-0009](../docs/decisions/0009-reviews.md), amended 2026-11-16). Use `tools/lab-seconds.json` and the prompt's length to keep them short.
6. List the topic's **skills** in `topic.yaml`, and give every item `skills: [...]` with the skills it mainly tests. A worked example may leave them out: it shows its answer as it goes, so it never opens or closes a follow-up, and any skills it lists are ignored. A missed question comes back later as a different question on the same skill ([ADR-0011](../docs/decisions/0011-mistakes-come-back.md)), and getting the missed one right again doesn't count towards relearning it unless the skill has no other question (the ADR's amendment of 2026-11-11). So each skill needs at least 2 questions that can come back: recall items, or fill-in, write and `review_code` exercises. Aim for 3. Extra questions can go in the review pool.
7. Run the checker until it's clean, time the topic's Python exercises in the browser's Python (`npm run time:content -- <topic id>` in `web/`; see _Time limits_, below), then go through the topic once as a learner. The dev server (`npm run dev` in `web/`) shows drafts, so you can try it at `http://localhost:5173/topic/<topic-id>`. Then set `status: ready`. While the owner is the only learner, a topic can go straight to `ready`: their first pass, on the live site, is the review ([v1 spec](../docs/specs/v1.md#content-definition-of-done)).

**Topics that use NumPy** ([ADR-0023](../docs/decisions/0023-packages-in-both-runtimes.md)) declare `packages: [numpy]` in `topic.yaml`, and every printed result must be identical in the browser's Python and in CPython. The browser's NumPy is a 32-bit build, so don't print the `dtype` of a whole-number array (`int32` there, `int64` on a laptop). Trigonometry leaves `6e-17` where `0` was meant and sometimes `-0.`, so print `np.round(v, 6) + 0.0`. An eigenvector's sign and `eig`'s order differ between LAPACK builds, so use `eigh` for symmetric matrices (ascending, real), fix signs by hand before printing a vector, sort complex values, and otherwise print booleans from `np.allclose`. Pin every expected output by running the program under CPython before writing its test, and run every fill-in starter, as step 3 says.

A NumPy number inside a tuple, list or dictionary prints with its type around it, `np.float64(0.845)` (NumPy 2), which `ml.la.numpy-arrays` teaches once. When an exercise's expected output is a tuple or a list of numbers, the reference solution converts each one with `float()` (or `int()`, or `.tolist()` for a whole array), and the exercise carries a hint saying so. To check, run the solution with those conversions taken out and see what a learner who forgets them would be shown. Keep a whole-number NumPy number out of expected output in that form: it reads `np.int32(3)` in the browser and `np.int64(3)` on a laptop.

**Time limits.** The app stops a Run or a Check after an exercise's `time_limit_ms`: 5000 (5 seconds) when `exercise.yaml` doesn't set it, and 30000 at most. The validator can't tell you an exercise is too slow for the browser: it runs ordinary Python (CPython), which is faster than the browser's, and allows each program 20 seconds. So before marking a topic `ready`, run `npm run time:content -- <topic id>` in `web/` and keep every exercise under 40% of its limit. The start of an id works too (`ml.nn.` times every topic that begins that way), and the command marks each exercise that is over and ends with an error. Only Python exercises are timed. A lab runs in a container, not in the browser, so for a topic whose exercises are all labs (the cloud track's Module 1) the command says "No exercises found" and there is nothing to time. CI fails when a reference solution's Check, or a worked example's Run, takes more than 100% of the limit; the gap between 40% and 100% is the room a slower machine gets. The timing leaves out the first `import numpy` on a page, about half a second, which a learner's first Run or Check does pay inside the limit. The 40% margin covers it.

To bring a time down:

- If the solution does slow work as it loads (training a network, say), have the tests load it once per Check instead of calling `function()` in every test, which runs the file from the top each time. See `from_solution` in `content/topics/ml.nn.convolution/exercises/build-a-convolutional-layer/test_exercise.py`.
- Shrink the tests' data or step counts, then check that every known-wrong solution still fails.
- For a program that honestly needs longer, set `time_limit_ms` in its `exercise.yaml`, with a comment saying why.

If a prompt mentions the limit, it must state the real one.

## Lesson building blocks

A lesson can do more than explain ([ADR-0026](../docs/decisions/0026-lesson-building-blocks.md)). Three building blocks go inside `lesson.mdx`, and a fourth, the glossary, in a file beside it, beside `<Intro>`, `<Resource index={0} />` and `<Recap>`. Those six are the only tags a lesson may use; the validator reads every tag outside code and fails a lesson with any other, because the page can't draw a tag it doesn't know.

A whole lesson that uses all three:

```mdx
<Intro>

<Puzzle question="A server has 16 GB of memory and `free -m` says only 300 MB is free. Is it about to run out?">

Probably not. The kernel fills memory nothing else is using with copies of recently read files, the page cache, and gives it back the moment a program asks. The number to read is `available`, which counts that cache as free.

</Puzzle>

Memory is the resource servers run out of most suddenly...

**Why `free` looks scary.** ...

<Check item="mcq-free-column" />

**Swap and paging.** ...

<Story title="The pods that were killed with memory to spare" source="https://example.com/postmortem" sourceTitle="How we lost the checkout service for an hour" license="linked, not copied">

In our own words: what happened, what the operators saw, why it happened in this topic's terms, and what fixed it.

</Story>

</Intro>

<Resource index={0} />

<Recap>

- ...

</Recap>
```

Leave a blank line before and after each block, and inside a block that wraps text, as above, so the Markdown inside is read as Markdown. Write attribute values in double quotes; when the text holds a double quote, use single quotes around it instead (`question='Why does "free" lie?'`). Inside quotes, Markdown such as `` `code` `` works in a puzzle's question; an attribute can't hold a line break.

### Feedback from a known-wrong solution

A practice exercise (`fill_in`, `write`) can tell a learner what went wrong when their code fails the way one of its known-wrong solutions does. Add `wrong/feedback.yaml` beside the wrong solutions:

```yaml
simple-interest:
  why: "Every year adds the same amount, which is simple interest: the rate on the starting savings only. Compound interest works each year's interest out on the balance so far."
  fingerprint: ""
```

- The key is the wrong solution's file name without `.py`. Not every wrong solution needs an entry.
- `why` says what went wrong, to the learner, in at most 60 words, and stops short of the fix: it's a hint, not the answer.
- Then run `python -m uv run python tools/wrong_feedback.py <topic id>`, which runs each wrong solution and writes its `fingerprint`. Run it again after changing the exercise's tests; the validator says when a fingerprint is stale.
- Two wrong solutions that fail in exactly the same way can't both have an entry, since the page couldn't tell them apart.
- Proofs (`build`, and anything under hidden tests) can't have feedback: naming the mistake there would be help.

The page shows the `why` only when a learner's Check gives the same result, test for test, as the wrong solution's.

### Variants: an estimate with other numbers

A typed number can be remembered, so an estimate may hold `variants` ([ADR-0024](../docs/decisions/0024-estimate-questions.md), amended 2026-12-06): the same question with other numbers, which the app asks in turn, a day each.

```
python -m uv run python tools/make_variant.py content/topics/<topic>/recall/<item>.yaml b present=4000 rate=5 years=20
```

prints a variant with its answer and every mistake's value worked out. Paste it under `variants:` at the end of the item, then rewrite its prompt, each `why` and the explanation so that every number in them is the variant's (the tool copies the item's text for you to change). Add 1 to the item's `rev`.

- Give two variants where you can, with numbers that keep what the question tests: if the point is "four doublings", the variant's years are four doublings at its rate too.
- Change the story a little as well as the numbers (an aunt for a grandparent), so the prompt doesn't read as the same sentence.
- The validator proves each variant from the item's workings, checks that its givens are in its own prompt, and refuses one whose answer another set already has.
- An item with `prices_as_of` asks about real prices, so it can't have variants.

### `<Check>`: a question inside the lesson

`<Check item="<item id>" />` asks one of the topic's practice quick questions where it stands, right after the part of the lesson it tests. Questions placed between the parts of a lesson keep the reader's mind on it and improve what they learn from it (Szpunar, Khan & Schacter 2013).

- The item is one of the topic's own recall items (multiple-choice, predict the output, predict the shell, Parsons, estimate, or any quick-question type added later). Exercises and labs can't be placed.
- It stays in `topic.yaml`'s `practice:` list, where it counts towards the ladder's minimums and comes back like any other practice item. The page shows it once, in the lesson; the practice ladder leaves it out.
- Place each item once. Pick questions that check the paragraph just read, one after each big idea, and leave the questions that pull several ideas together for the ladder.
- It's graded and saved exactly as in practice, as a practice answer.

### `<Puzzle>`: an opening puzzle

`<Puzzle question="...">answer</Puzzle>` opens the intro with a question the lesson is about to answer. The learner types a guess, then presses "Show the answer". Wanting to know makes the answer stick (Gruber, Gelman & Ranganath 2014), and a guess made first helps even when it's wrong (Richland, Kornell & Kao 2009). The guess isn't graded or saved anywhere. The question is also asked on its own, before the lesson is opened: a session ends on the next topic's puzzle, and keeps the learner's guess on their device until they see the answer here ([ADR-0030](../docs/decisions/0030-reasons-to-come-back.md)). So write a question that makes sense with nothing around it.

- It goes first inside `<Intro>`, before any text, and a lesson has one at most.
- The question is at most 50 words; the answer, between the tags, at most 150.
- Pick a question a beginner can guess at but would probably get wrong or only half right, whose answer is the lesson's first big idea: a surprising number, a symptom with a cause they wouldn't expect, a "why" with a short answer. Never one that needs a term the lesson hasn't taught yet.

### `<Story>`: a real incident

`<Story title="..." source="https://..." sourceTitle="..." license="...">story</Story>` tells a real public outage or incident that the topic explains, with a link to where it's documented.

- **A real, public source you have opened.** Every story comes from a public postmortem or a reputable report (the company's own write-up, a status page's incident history, a reputable news account), and the writer reads it before writing the story. Never write a story from memory, and never invent or embellish a detail; if the source doesn't say it, the story doesn't either.
- **In our own words.** Never copy or closely paraphrase the source's text (ADR-0004's licence rule): read it, close it, and tell what happened as you would to a colleague, in this topic's terms. Short facts (a date, a duration, a number) are fine.
- **Record the licence** in `license`: the source's own licence where it states one (`CC BY 4.0`), otherwise `linked, not copied`. The page shows it beside the link.
- `title` names the incident in a few words ("Cloudflare's regex outage, 2019"); `sourceTitle` is the source page's own title, the link's text; `source` is its `https://` address.
- At most 200 words. A good story says what users saw, what happened underneath in this topic's terms, how it was found and fixed, and the one lesson worth keeping.
- Place it where the topic has taught enough to understand it: inside `<Intro>` after the idea it illustrates, or between `<Resource>` and `<Recap>`.

### `<Figure>`: a drawing, or a chart to try

`<Figure name="while-loop" alt="..." caption="..." />` shows one of the app's figures ([ADR-0032](../docs/decisions/0032-figures-in-lessons.md)). Words with a picture are remembered better than words alone, and a chart whose values the learner can change shows what a formula does.

- `name` is a file in `web/src/figures`, without `.tsx`. The figures so far: `while-loop`, `name-tags`, `compound-growth`. A new picture is built there first, as a React component that takes nothing and is drawn with the page's own colours; a chart's lines use `series-1` to `series-3`, in order.
- `alt` says what the figure shows to someone who can't see it, in at most 80 words. Screen readers hear it in place of the drawing.
- `caption` is the line under the figure, for everyone. Backticks mark code.
- Put it right after the paragraph it pictures, inside `<Intro>` or `<Recap>`, on a line of its own. A question about it is a `<Check>` after it.
- Show the lesson's own example and numbers, so the picture and the words say one thing.

### `glossary.yaml`: the terms a topic teaches

A topic lists the terms it teaches in `content/topics/<id>/glossary.yaml`. Where a lesson of another topic in the same track (topic IDs starting the same way: `csa.`, `ml.`, `fin.`) first uses one, the page marks the word with a dotted underline, and pressing it (or hovering with a mouse) shows the definition and "Taught in: <this topic>", with a link here. A learner who has forgotten a word from three topics ago gets it back without leaving the page. `/glossary` lists every term.

```yaml
# content/topics/csa.net.nat/glossary.yaml
- term: NAT
  aliases: [network address translation]
  definition: Network address translation. A gateway rewrites the addresses (and often the ports) in packets as they pass, and connection tracking rewrites the replies back.
- term: source NAT
  aliases: [SNAT]
  definition: NAT that rewrites a packet's source, usually so many private machines can share one public address, told apart by port. Done after the routing decision, on the way out.
- term: port exhaustion
  definition: A NAT running out of source ports for one destination, so new connections to it fail or time out while connections elsewhere still work.
```

- **The topic that teaches a term owns it.** A term, or an alias, may be defined in one topic only, across all content, ignoring case. If another topic already defines it, use theirs; if the two meanings differ, define yours as a phrase the lessons really use (`sampling bias` beside another topic's `bias`).
- **List what this lesson teaches,** the words it puts in bold and explains: the ready topic's lesson must use each term (or one of its aliases). Not every word in bold: the ones a learner will meet again in later topics and might forget.
- **`term`** as it appears in prose, a word or a short phrase: letters, digits and spaces, with `- . + # / & '` inside (`5-tuple`, `C++`, `TCP/IP`), at most 60 characters. Never code: text in `` `code` `` is never marked, so `free -m` can't be a term.
- **`aliases`** (optional): other spellings with the same meaning, such as an abbreviation (`SNAT`) or the words it stands for. A plural made with `s` or `es` needs no alias; `processes` matches `process`.
- **`definition`**: one line, at most 40 words, in our own words, readable by someone who has forgotten the topic. Inline `` `code` `` is fine.
- **How words are matched.** The first letter's case doesn't matter (`Page cache` matches `page cache`), the rest must be exact (`NAT` never matches `nat`), and only whole words count (`NAT` isn't found in `NATIVE` or `pre-NAT`). The longest term wins (`source NAT` before `NAT`).
- **Where words are marked:** only the first use on the page of each term, only in a lesson's prose: never in a heading, a link, code, a `<Puzzle>` or a quick question, where a definition could give an answer away. A topic's own terms aren't marked on its own page. Only ready topics' terms are marked.
- The build copies each definition into the lessons that use it. After changing a `glossary.yaml`, restart the dev server to see the change there.

### What the validator checks

- Only `Intro`, `Resource`, `Recap`, `Check`, `Puzzle`, `Story` and `Figure`; every tag finished, every wrapping tag closed. `<Term>` is never written by hand.
- Each `<Check>`, `<Puzzle>`, `</Puzzle>`, `<Story>` and `</Story>` on a line of its own: in the middle of a line of text, MDX would put the box inside a paragraph.
- `<Check>`: stands alone (`/>`), has only `item`, in quotes; the item exists in this topic, is a quick question and not an exercise, is listed in `practice:`, and isn't placed twice.
- `<Puzzle>`: has `question`, in quotes, and an answer between its tags; first inside `<Intro>`; one per lesson; at most 50 and 150 words; nothing placed inside it.
- `<Story>`: has `title`, `source`, `sourceTitle` and `license`, none empty, in quotes; `source` is an `https://` link; the story is between its tags, at most 200 words; nothing placed inside it.
- `<Figure>`: stands alone (`/>`), on a line of its own; has only `name`, `alt` and `caption`, none empty, in quotes; `name` is a file in `web/src/figures`; `alt` is at most 80 words; not inside a `<Puzzle>` or `<Story>`.
- Each problem names the lesson's line.
- `glossary.yaml`: its shape and limits, as above; no term or alias defined twice across all content (ignoring case); a ready topic's lesson uses each of its terms; a checkpoint has none.

## Writing a lab

A lab is an exercise that runs in a container on the learner's machine instead of in the browser ([ADR-0018](../docs/decisions/0018-lab-checker-local-mode.md)); the cloud track's Linux module uses them for every stage. Its `exercise.yaml` is the usual one plus `runtime: lab`, and its folder holds, instead of Python files:

- `Dockerfile`: start `FROM ubuntu:24.04`, add a `learner` user with passwordless `sudo`, copy in a `seed.sh` that builds the scenario deterministically (arithmetic on a loop counter, never randomness, so the checks can compute the truth from the data), run it, and end with `USER learner`, `WORKDIR /home/learner` and `CMD ["sleep", "infinity"]`. Keep the first `RUN` line (the packages and the users) identical across a topic's labs, so Docker builds that layer once for all of them.
- **A lab that needs systemd** (services, limits, boot) sets `lab: { init: systemd }` in `exercise.yaml`. The checker then starts the container privileged with `/sbin/init` and waits for the boot to finish. Its `Dockerfile` installs `systemd systemd-sysv dbus openssh-server` (D-Bus is what lets `systemctl` work for a user who isn't root; a real `sshd`, because every server has one and the permissions labs log in through it), puts the learner in the `adm` and `systemd-journal` groups so `journalctl` shows everything, as a cloud image's default user can, and ends with `CMD ["/sbin/init"]` and no `USER` line, since systemd must run as root; the learner's shell is opened as `learner` by `docker exec`. Every systemd lab starts from the same first `RUN` line, so Docker builds that layer once for all of them; when a topic needs another package, add it there and make the same edit in every systemd lab's `Dockerfile` (some seventy files), so the line stays identical in all of them. A tool only one topic needs (the triage labs' `sysstat` and `strace`) goes in a second `RUN` line that only that topic's labs carry, so the shared layer and the other labs don't change. These files were first put together from shared parts by a script, `tools/generators/cloud-labs/assemble.sh`. It is now an archive, one file behind the content, and must not be run against `content/`; [its README](../tools/generators/README.md#the-cloud-lab-parts) says what it would take to make it a tool again. Services and logs' labs are the pattern. Two things to know: a service that crashes at once and is restarted is "active" for a moment each time, so a check that a service runs should read `is-active` twice a couple of seconds apart with the same `MainPID`; and a `wrong/*.sh` that runs a `systemctl` command expected to fail must end that line with `|| true`, or the checker reports the script as broken rather than wrong.
- **The restart trial in the contract:** `lab: { restart_trial: true }` in `exercise.yaml` (beside `init`, the other lab option) makes `labcheck test` restart the container once the solution passes (`docker restart`, then the wait for the boot) and run every check again; a check that fails then breaks the contract as "the fix didn't survive a restart" ([ADR-0018](../docs/decisions/0018-lab-checker-local-mode.md), third amendment). It is strictly `true` or `false`, and off by default, because some labs lose by design what a real server loses in a reboot (below). Every network lab (Module 3 on) sets it, and since 2026-11-15 so does every systemd lab of Modules 1 and 2 and their checkpoints whose end state a reboot keeps: 77 of the 88 that were written before it. The eleven that leave it off each say why in a comment beside `init: systemd` (a counter or a flag that a reboot clears, a cgroup made by hand, a process stopped by a signal, a storage lab's fstab mount, Checkpoint 1's debug, whose data area is rebuilt full at every boot). A new systemd lab sets it unless it can give such a reason.
- **A lab that attaches things to Docker's machine** (the storage labs' disks are loop devices) puts a `teardown.sh` at `/usr/local/lib/lab/teardown.sh` that lets go of them (unmount, `losetup -d`); the checker runs it before removing the container, because removing a container leaves its loop devices attached. A container that goes away without its teardown (removed from the Docker Desktop window, or stopped by a restart of Docker) leaves them attached; the next `start` of a lab that ships a `teardown.sh` lets go of them, and only of disks whose image file is under `/var/lib/lab/`, so keep a lab's disk images there. The storage labs' `disks.sh`, `teardown.sh` and `lab-grow` are the pattern: disks are image files attached at boot by a oneshot unit and labelled under `/dev/lab/`, so prompts and checks never depend on which loop number a disk got. A lab container also sees Docker's own disks (`lsblk` lists `sda` to `sde` beside the lab's), so every prompt that touches a disk says that only the disks under `/dev/lab/` are the lab's. After a restart, an fstab mount doesn't come back by itself (a container has no udev, so systemd waits 90 seconds for the disk and gives up) and the learner runs `sudo mount -a`; `x-systemd.device-timeout=5` on the line shortens the wait.
- **A disk whose own counters show the wait** (Performance triage's saturated-disk lab). A write cap in `io.max` holds a request back before it reaches the loop device, so `iostat` shows a capped loop disk as nearly idle however long its writers wait. That lab puts a device-mapper `linear` device on top of the loop device (`dmsetup create --noudevsync`, under a name no other lab has, with its `/dev/dm-N` node made by hand) and caps the loop device underneath, labelled `/dev/lab/data-backing`, with `IOWriteIOPSMax=` on a slice the shop's services run in. Requests then wait inside the top device, and `iostat -x` shows it 100% busy with a queue, as a cloud disk at its limit looks. Two things decide where the limit goes. It must be a systemd setting on a slice or a service, never a write to the container's own top-level `/sys/fs/cgroup/io.max`: Docker Desktop allows that write and GitHub's runners refuse it ("Operation not permitted", 2026-11-15), since a container may not change the limits of the cgroup it was put in. And the services sit one slice below the one with the limit (`shop-services.slice` inside `shop.slice`): the kernel takes turns between the direct children of a limited cgroup, so two services placed straight in it don't queue behind each other (an order took 400 ms that way, and 1,300 ms behind the other service's 32 writers one level down). Its `disks.sh` and `teardown.sh` are the pattern: both devices' names are kept in `/var/lib/lab/state`, a restart removes the last boot's pair before making a new one, and teardown removes the top device before it detaches the loop device. A container that goes away without its teardown leaves both attached until Docker restarts: the checker's sweep can't detach a loop device that a device-mapper device holds open (an LVM volume left active on a lab disk would hold it the same way). The blocked writers also raise the whole machine's load average and `wa`, one more reason no check may read those.
- **A lab that builds LVM volumes on its disks** (Disks and filesystems' `write-lvm-volume`) has more to let go of. An active logical volume is a device-mapper device in the kernel of Docker's machine: it outlives its container as a loop device does, and its name (`GROUP-VOLUME`) is shared by every container on that machine, so give the group a name no other lab uses. That lab's `disks.sh` and `teardown.sh` are the pattern. The lab machine keeps its disk images in a folder of its own, `/var/lib/lab/ID/`, made at first boot, so after a restart the boot script can find its own loop devices from before (by backing file), remove the volumes that sit on them (`/sys/block/loopN/holders`) and detach them before attaching afresh; it also removes a leftover volume with the lab's group name that nothing has open, and then runs `vgchange -ay` and `vgscan --mknodes`, standing in for what a server's boot and udev do. `lvm.conf` gets a `filter` that accepts only `/dev/lab/` (so LVM never reads Docker's disks or another lab's) and `preferred_names` so `pvs` prints those names. The teardown unmounts, runs `vgchange -an`, then removes whatever volume is still on its disks with `dmsetup remove`, or `dmsetup remove --deferred` when a file is still open, and detaches the disks. After a run, a fresh privileged container should show nothing of the lab's in `dmsetup ls` and `losetup -a`. Two containers of that one lab at once on one machine (a learner's and a contract run's) would share the volume's name; CI runs each lab once.
- **A lab that runs a scanner** (Hardening's `write-lynis-scan`) checks named findings and the state each fix leaves, never the scanner's total score. Lynis's findings were the same from run to run and across a restart, once two things were pinned in the image: the SSH server runs from boot (Lynis skips its SSH tests when no `sshd` is running, and Ubuntu starts it only at the first connection), and a profile sets `refresh-repositories=no` (by default a scan runs `apt-get update`). What still differs between machines is the kernel's settings and the name servers, which is why the index is left alone. A check may run the scanner itself on a few tests (`lynis audit system --tests "..."`, with `--logfile` and `--report-file` in a folder of its own and a `timeout:`), so an edited report doesn't pass; name the tests a test builds on as well (`SSH-7408` runs only after `SSH-7402`, `SSH-7404` and `SSH-7406`), and read `tests_executed=` to be sure it ran, which also catches a `skip-test` line in a profile.
- **A lab with a network** (the networking labs) gets an "office" at boot: a network namespace joined to the lab machine by a veth pair, so `ip netns exec office COMMAND` (wrapped as `from-office`) is a connection from another machine arriving on `eth1`, and a firewall can be proved from outside without a second container. The lab machine runs its own name server (dnsmasq) and asks it, so names work on both sides; the container's `/etc/resolv.conf` is a mount Docker makes, which the boot script unmounts before writing its own. The networking labs' `network.sh`, `lab-network.service` and `from-office` are the pattern. A check that must tell _dropped_ from _refused_ times a `nc -z -w 2` attempt: a reset comes back in milliseconds, a drop takes the whole timeout.
- **A lab that stands in for a cloud instance** (the boot labs) runs cloud-init itself at the container's first boot, from a NoCloud seed under `/var/lib/cloud/seed/nocloud` that stands in for what a cloud's metadata service would hand over, with `ds-identify.cfg` set so cloud-init doesn't switch itself off as it does in a container. Three scripts stand in for the cloud console (`lab-launch` for a fresh instance, `lab-reboot` for the same one, `lab-imds-options` for the metadata options), and a small Python server (`lab-imds`) answers at `169.254.169.254`. The boot labs' `cloud.sh`, `lab-launch` and `lab-imds` are the pattern. Two things to know: the instance's own hostname must be in `/etc/hosts` or `sudo` and cloud-init stall for tens of seconds on a name lookup that can't succeed; and the console stand-ins must always exit 0, because whether an instance came up configured is for `cloud-init status` to report, not the wrapper's exit code (a `wrong/*.sh` that launches a still-broken config would otherwise be reported broken rather than wrong).
- **A plain lab** (`runtime: lab` with no `lab: { init: systemd }`) is the lighter kind: the checker runs the image's `sleep infinity` as the learner and execs the checks in, with no boot to wait for. The scripting labs are the pattern, and the first in the cloud track to use it: a small Ubuntu image with `shellcheck`, a `seed.sh` that lays down the scenery and the learner's starter or buggy script, and an identical first `RUN` across the five so Docker caches it. Their checks run `shellcheck` on the learner's script directly, so "run the linter" becomes something the contract enforces rather than advises.
- **A checkpoint's labs** (`csa.m1.checkpoint`) follow ADR-0012 in lab form: the build's and the debug's checks name the module skills they test in `test_skills` (check ids, not test functions); the solved sibling is a worked example in another story; each step is the build with the _other_ parts already done in the image, so the learner completes one part, and the last step is the whole build from an outline; the fresh versions are the same skills on servers whose particulars differ from the build's in every part, with their own images. The checks of the build, the steps and the worked example are the same end state with the service and port swapped, so they're copies. A fresh version's are its own, because once a learner has opened the steps a fresh version is the only proof left (ADR-0012), and a version that is the build with a name and a port changed is passed by pasting the steps. So each part of a version asks for something the steps' commands don't do, taken from what the module's labs practised: Checkpoint 1's gateway has a unit that binds to `127.0.0.1`, two ports to let in and a group rule that turns away a named person with a good key; its ledger has a unit with no restart policy, a service only this machine may reach and a public key to install before passwords go off. The version's `exercise.yaml` says in a comment what differs and which step would fail, and `wrong/steps-pasted.sh`, the build's solution with only the names changed, proves it in the contract. A version stays about as hard as the build: change the particulars, don't add parts. Three things to know: `systemctl enable` makes systemd read its unit files again, so a known-wrong fix that "forgot `daemon-reload`" has to write its drop-in after the last `enable`, or it isn't wrong; a unit that's meant to fail on a bad config shouldn't carry `Restart=`, because a unit that can't exec only flaps between "activating" and a millisecond of "active" until systemd's start limit trips, which both hides the symptom and makes a plain `is-active` check racy (read it twice, a second apart); and give every rule a prompt states a known-wrong fix of its own. Besides one for each part left out or fault left unfixed (a part left out, a port missing, a file in the wrong folder), write one for each shortcut the prompt forbids (the firewall opened wide or for ports nobody asked for, a rule loaded but not saved, passwords back on, `StrictModes no`, a service stopped but still enabled, a limit removed or set with `--runtime`, the service's program edited to do less). Then CI proves the checks enforce what the prompt promises. Checkpoint 1's debug is the pattern: 20 known-wrong fixes, 13 of them shortcuts.
- **Programs found by name** (`pgrep -x worker`, `ps -o comm`) need a direct shebang, `#!/bin/bash`: with `#!/usr/bin/env bash`, `env` runs bash a second time and the process is called `bash`, not `worker`. And a check that runs `pgrep -f some/path` matches its own command line, which contains that text; write the pattern as `some/pat[h]` so it doesn't. This holds for every check, even one whose whole command is a bare `pgrep -f`, because the checker runs each check under `timeout`, whose own command line holds the pattern too.
- **A debug lab's prompt** follows the rule for every debug (_Writing a topic_, step 4), and also says what the repair must not break, with the command that shows the symptom. Describe every part of the system, not only the broken ones. Its check descriptions state the end state, as step 4 says ("shop-api still has a CPU cap, of at most two CPUs", never "not 5%"); when the lab starts by finding which service is at fault, they say "the service at fault", not its name; and what a check prints on failure doesn't say which part is missing. In a fill-in lab, a check description never holds the word a gap asks for.
- **The prompt and the checks match.** A prompt promises only what a check tests: if the checks ignore spacing, it doesn't ask for an exact layout. And every rule it states, and every step the lesson calls essential, has a check that fails without it and a `wrong/*.sh` to prove it (Shell essentials' write lab checks the shebang it asks for). If a lab is about a limit, a check fails when the limit is taken away (`MemoryMax=infinity`, an empty `CPUQuota=`) and when it is dodged (a 32 MB limit with swap allowed keeps a 100 MB program alive). If the prompt says "stopped for good", check `is-enabled` as well as `is-active`. If it says the disks are fine, a check fails when one is reformatted. A check that reads only the running system (`ps`, a cgroup file, `/proc/PID/oom_score_adj`) is passed by a fix made on the spot (`renice`, writing to `cpu.max` or `oom_score_adj`) that the next restart undoes, so read systemd's own setting too (`systemctl show NAME -p ...`). If a lab is about a program fitting a limit, check that the program still holds its working set (`memory.current`), or editing the program to use less passes. If the prompt says ShellCheck must be quiet, refuse `# shellcheck disable` lines and run `shellcheck --norc`.
- **`sshd -T` reads the files, not the server.** A running SSH server keeps the settings it started with until it is reloaded, so a check that decides SSH is hardened also asks the running server: connect with no key (`ssh -o BatchMode=yes -o PubkeyAuthentication=no ...`) and read the ways in it lists in `Permission denied (...)`, and compare `systemctl show ssh -p StateChangeTimestamp --value --timestamp=us` with the newest change under `/etc/ssh`. The reference solution reloads, and one `wrong/*.sh` edits the file and never does. Give an image with an `sshd` a drop-in with `RuntimeDirectoryPreserve=yes` for `ssh.service`: systemd otherwise removes `/run/sshd` when the service stops or fails, and `sshd -t` then says only `Missing privilege separation directory`. The hardening labs are the pattern, and every Checkpoint 1 image has the drop-in too.
- **A firewall is proved by what gets through,** from the office: the allowed ports answer, and listeners of the check's own on several ports nobody asked for (Checkpoint 1's build uses 80, 443, 3306, 8081 and 9999; its fresh versions use fourteen, the ports most often opened in advance, and a port outside the sample still gets by) get no answer for the whole timeout. That fails an accept-everything rule beside `policy drop`, and a port opened "for later", which no reading of the rules can rule out. Print the result last: a `kill` of a listener the office already reached fails, and would hide the check's message. "Saved to the file" is proved by loading `/etc/nftables.conf` into a throwaway network namespace and comparing `nft -s list ruleset` there with the running rules, so every correct spelling passes. The hardening build has the office too.
- **A check with several steps** prints the reason and exits 0 when it finds something wrong (`... || { echo "port 22 does not answer from the office"; exit 0; }`), and prints the expected text only at the end. A non-zero exit shows the learner only `exit status 1`.
- **Run every command a prompt names, in the lab, as the learner.** Three didn't do what the prose said: `lsblk -f` prints empty filesystem columns in a lab container, with `sudo` or without (there is no udev; use `sudo blkid`); `lsof +L1` without `sudo` shows only the learner's own processes; and `mount -a` says nothing about an fstab line with `nofail` whose disk can't be found. To try a fill-in or write lab the way a learner does, without a person at the keyboard, pipe nano's key codes into `script -qec "nano FILE" /dev/null` inside the container (Ctrl+O is `\017`, Ctrl+X is `\030`).
- **Assume only what an earlier lesson taught.** A prompt that asks for an edit names the editor and the file (`nano ~/bin/report`); one that asks for a new script says how to create it and gives the whole `chmod +x` command. The lab images have no manual pages (`man` prints a notice), and Git Bash has none either, so a lesson teaches `--help`. One lab image has `jq`: Shell essentials' `write-jq-answers` installs it in a second `RUN` line of its own. Git Bash has no `jq`, so a `predict_shell` item still can't use it.
- **A track's first lab** carries a "Before your first lab" note at the top of its prompt: what a lab is, what must be installed and running, and that the page lists the commands. Describe the page's commands by what they do; never quote them, since the page fills them in. Shell essentials' worked example is the pattern. Later labs don't repeat it.
- **A scenario a person has to watch** must still be happening a minute or more after boot, when they first have a shell: a leak that climbs and starts again, not one that reaches its cap in twenty seconds.
- **`ps --sort=-%cpu` is not steady.** `ps` works out %CPU as CPU time over lifetime, so on a busy machine a process born milliseconds ago (`ps` itself) can show 100% and top the list. A check that wants a script's "busiest process" line to name a worker takes the first of a few runs that does, as the CPU report lab's does.
- `checks.yaml`: a list of checks, each with an `id`, a `description` the learner sees, and a `command` run inside the container as root. Without an `expect`, exit status 0 is a pass; with one, compare the output (`equals`, `contains`, `not_contains`, `matches`, numeric `lt`/`lte`/`gt`/`gte`) or the exit status (`exit`). Checks only read. Where the right answer comes from the data, compute it in the check (`[ "$(cat the-learner's-file)" = "$(the pipeline over the data)" ]`) rather than hard-coding it. A check has 30 seconds. One that has to run something slow to see it (booting a VM, a service's first start) may give itself more with `timeout:`, a whole number of seconds up to 300, such as `timeout: 120` ([ADR-0018](../docs/decisions/0018-lab-checker-local-mode.md), second amendment of 2026-11-11). Never use it to wait out a race (a short retry loop does that), and leave a check that only reads what the learner made at the usual 30. A lab's limits may add up to 600 seconds in all, a check without `timeout:` counting 30, because a learner whose lab is still broken waits for every one. At its limit a check is stopped inside the container, with what it started, and fails saying it ran out of time. In a plain lab what it stopped can linger as a zombie (a process that has ended but that nothing has collected, since the lab's first process is `sleep infinity`), and `pgrep -x` and `pgrep -f` still list a zombie, so a check that a program is gone asks `pgrep -r R,S,D,T`, which lists only processes that can still run.
- `solution.sh`: the reference fix, as the learner would type it, run by `labcheck test` as the learner in a fresh container. It's shown after a pass, so keep it to commands the lesson teaches, and when it writes a file with `cat > FILE <<'EOF'`, explain that form in its opening comment.
- `wrong/*.sh`: one file per likely mistake; each must leave at least one check failing. If a wrong fix passes, change the data until the mistake shows (the first lab's `uniq -c` without `sort` passed until `/home` stopped arriving in runs). When the number a check reads belongs to the whole machine rather than the container (`vmstat`'s columns, the load average, `free`: a container sees the host's), the data can't be changed and a busy CI runner will one day make the wrong column look right. Put a stand-in command with fixed numbers in the image and run the learner's script with that directory first in `PATH`, as the triage report's run-queue check does with `vmstat`.

Prove the contract with `python -m uv run python tools/labcheck.py test <topic> <lab>`: the pristine container must not pass, the solution must, every wrong fix must fail, and with `restart_trial: true` the solution must pass again after a restart. CI's Labs workflow runs it for every lab, split by topic across eight machines with four labs at a time on each (`test --all --jobs 4 --shard I/8`); the job named Labs is the one that must pass, and it does when every share did. A lab the checker gave up on in that crowd (a boot that didn't finish, a build that ran out of time) is retried once on its own afterwards; a check that fails or a wrong fix that passes never is. A check may wait a few seconds for something to happen (a line to reach the journal, a server to start listening) with a small retry loop, and it may start a throwaway process of its own when that's the only way to exercise the learner's script (a worker to stop, a runner to interrupt), cleaning up after itself; it must never change the learner's work. When what's being proved is how the learner's script behaves on a fresh state (a patch script on a fresh night), the first check may reset the scenario to that state before running it, as the Packages labs do, and must leave the machine as a correct script would.

Then try it as a learner, with the commands the lab page lists (`python -m uv run python tools/labcheck.py COMMAND <topic> <lab>` from the repository root): `start`, `shell`, do the work, `check`, paste the result into the lab's box on the dev server, `stop`. `shell` opens the lab's shell as the learner (`exit` leaves it, and the lab keeps running). It also runs commands sent to it on standard input, so in Git Bash `shell <topic> <lab> < content/topics/<topic>/exercises/<lab>/solution.sh` applies the solution; text piped from Windows PowerShell 5.1 starts with a byte-order mark, which breaks the first command. Running `start` again keeps the container and the work in it, and `start --fresh` begins again, so a change to a lab's files only reaches a container you already started when you use `--fresh`. `status` lists every lab container the tool started, and `stop --all` removes them. Before a lab is `ready`, give it the **restart trial**, because `start` keeps a lab across a restart of Docker or the computer (a lab with `restart_trial: true` gets it in every contract run; for the others, by hand): apply the solution, restart the container (`docker restart lab-<topic>-<lab>`, or, as a learner's reboot does it, `docker stop` it and run `start`, which starts it again and waits for systemd to boot), and run `check` again. A check may fail afterwards only on what a real server also loses in a reboot and the learner can do again (a program started by hand, a mount), which `start` tells them. A check that reads something a restart resets for good, such as a counter, reads a file the learner saved instead.

## Network labs

A lab of several machines (routers, name servers, VPN gateways, load balancers: the cloud track's Module 3 and later) starts from the shared **network-lab base**, `content/lab-bases/net/`, and **[its README](lab-bases/net/README.md) is what to read before writing one**: the topology file's words, `on MACHINE`, services as `name@machine` (`frr@r1`, `nginx@web`), a machine's own `/etc/sysctl.d/` and `/etc/network/up`, `netlab verify`, `netlab link`, the check helpers, the rules every check on the base follows, and the kernel features it needs. The lab's own `Dockerfile` is four lines (`FROM lab-base-net`, its topology, its machines' files, `netlab enable`); `tools/labcheck.py` builds the base first, and the validator refuses a lab that names a base that doesn't exist ([ADR-0018](../docs/decisions/0018-lab-checker-local-mode.md), third amendment). Every network lab sets `lab: { init: systemd, restart_trial: true }`. Module 1's single-machine pattern ("A lab with a network", above) stays as it is for Module 1's labs.

### The security module's lab bases

Cloud Module 4's labs start from five more bases, built from [its plan](../docs/plans/cloud-module-4/README.md). **Read the base's own README before writing a lab on it,** and the plan's [build notes](../docs/plans/cloud-module-4/BUILD-NOTES.md), which list where a base as built differs from the plan's briefs.

| Base | For | What it holds | Read |
| --- | --- | --- | --- |
| `id` | **Identity labs:** single sign-on, strong authentication, zero trust, Checkpoint 4 part 2 | Keycloak (an open-source identity provider) on the network base, at `login.shop.test`; a scripted browser (`signin`); token tools (`jwt`, `mint-token`); a clock for each machine (`clock`) | [lab-bases/id/README.md](lab-bases/id/README.md) |
| `vault` | Cryptography, secrets, Checkpoint 4 part 3 | OpenBao (keys and secrets), PostgreSQL, git, gitleaks, podman | [lab-bases/vault/README.md](lab-bases/vault/README.md) |
| `pay` | Audit logging, vulnerabilities, compliance | A payments server with a sealed audit journal, OSV-Scanner with frozen records, OpenSCAP | [lab-bases/pay/README.md](lab-bases/pay/README.md) |
| `policy` | Authentication and authorization | The Cedar command-line tool and helpers that try a policy against made-up requests | [lab-bases/policy/README.md](lab-bases/policy/README.md) |
| `tm` | **Threat-model labs:** threat modeling, Checkpoint 4 part 1 | `tm-check`, which reads a threat model written as plain lines of text | [lab-bases/tm/README.md](lab-bases/tm/README.md) |

Three rules these bases add:

- **A base may start from another base.** `id` is `FROM lab-base-net`; `tools/labcheck.py` builds the parent first ([ADR-0018](../docs/decisions/0018-lab-checker-local-mode.md), fourth amendment).
- **In an identity lab the realm file is the configuration.** A change made only in the running identity provider is lost when the realm is applied again, and a check compares the two, so a fix has to be in the file.
- **A lab never sets the real clock.** A machine's clock is shifted with the base's `clock` tool; `date -s` is refused.

A script that runs inside a lab is formatted for the lab's Python 3.12, not the repository's 3.14 (the build notes say why).

Module 3's **plain labs** (address plans, reports and casebooks with no network to build) share one first `RUN`, Module 1's plain line plus the tools their checks use. Python is the checks' tool, never the learner's, and a throwaway server in a plain lab listens on 127.0.0.1, since a plain lab has no privilege to make namespaces:

```dockerfile
RUN apt-get update \
 && apt-get install -y --no-install-recommends sudo nano less python3 ipcalc sipcalc openssl curl \
 && rm -rf /var/lib/apt/lists/* \
 && useradd -m -s /bin/bash learner \
 && echo 'learner ALL=(ALL) NOPASSWD: ALL' > /etc/sudoers.d/learner \
 && chmod 440 /etc/sudoers.d/learner
```

## Writing a checkpoint

A checkpoint ends a module: a bigger build, a debug with several bugs, and an explain that covers the whole module. It has no lesson, practice or review pool. Instead it has a way through for a learner who's stuck ([ADR-0012](../docs/decisions/0012-checkpoint-support.md)):

1. Write the proof: the build (a small program, from a blank editor), the debug, and the explain prompt. On a checkpoint's page the explain check stays closed, prompt and all, until the build has passed ([ADR-0012](../docs/decisions/0012-checkpoint-support.md), amended 2026-11-10), so the prompt can't give the build away. Still, don't paste the build's solution into the prompt: one that leans less on the build's own code is better content. The debug's prompt follows the rule for any debug (_Writing a topic_, step 4): the symptom and the number of bugs, never what or where they are.
2. In each build and debug, name the skills every test checks, as `topic/skill`, in `test_skills` (see the [data model](../docs/specs/data-model.md#topic)). A failed test brings those skills back on the learner's Today page. Write tests that each check one part of the program, so a failure points at the right skill.
3. Add `unstuck` to `topic.yaml`:
   - `example`: a **solved sibling**, a worked example of a similar program in a different story. Its labeled steps show how to break the problem into parts.
   - `steps`: the build itself, as **3 or 4 fill-in exercises with hints**. Each step gives the whole program except one part (read the inputs, work out the numbers, print the result); the last gives only an outline, as comments.
   - `versions`: **at least 2 fresh versions** of the build: the same skills in different stories, about as hard. Their tests name skills too.
4. **Further parts, if the spec gives the checkpoint more than a build and a debug** ([ADR-0012](../docs/decisions/0012-checkpoint-support.md), amended 2026-11-11). Add `more` under `prove`, after `debug`: a list of parts, each with an `id:` (a build or debug exercise of this checkpoint) and `versions:` (its fresh versions). The page numbers the build Part 1 and the debug Part 2, and shows each further part after the debug as Part 3, Part 4 and so on. Every test of a part and of its versions names its skills in `test_skills`, as the build's do. A build part needs at least 1 fresh version, in another story and with the same stage (it may have another runtime); a debug part needs none. No part or version may also be the build, the debug, the solved example, a step or a fresh version of the build. A part has no solved example or steps of its own: its failed tests bring its skills back on Today, and its fresh version is the second try. The explain check opens once the Part 1 build passes, before the further parts, so keep every part's answer out of the explain prompt as well as the build's. The checkpoint is Passed only once every part (or one of its versions) has passed, so count each part in `estimated_minutes`.
5. A checkpoint can be `ready` only once every topic in its module is.

Tests that point at the right skill (see Checkpoint 1's builds):

- **Value tests** read the numbers whatever their format, and check them against the program's own earlier lines. Then one wrong number fails one test, not every test after it.
- **Inputs with decimals** go only in the test that reads them. Then `int()` where `float()` is needed fails only that test, not the arithmetic tests.
- **One test checks the format** (two decimal places), and **one the layout**: the words and spaces, with every number replaced.
- **Add a known-wrong answer for each likely mistake**, and check that it fails only the test for that mistake. When the function is random, the test must sample enough times that the mistake can't hide: ten dice rolls let a 0-to-6 range through one run in five; two hundred never do. Copy each wrong answer and the tests into an empty folder, then run `harness/cli.py check` (see below).

Tips for tests: give each test a one-line docstring, which is what the learner sees, and give `assert` a message when the default wouldn't be clear. See [harness/README.md](../harness/README.md).

Tests of functions (Module 4 on) load the learner's function with `function("name")` from `checks`, never with `from solution import name` at the top of the file: a missing function then fails one test with "Define a function called name", instead of stopping every test with an import error. `printed(f, *args)` captures what a call prints. A program whose functions are tested should call `main()` only under `if __name__ == "__main__":`, so loading it for the tests doesn't run it (and doesn't ask for input).

Tests that need a file (Module 6 on) create it first, with `Path("name.txt").write_text(...)`: nothing else is copied next to the learner's file, so a data file always comes from the test or from the program. `run()` leaves what the program wrote in place, so a test can `read_text` it afterwards. When a hidden test reads a file the program wrote, compare its lines (`read_text(...).splitlines()`), not the raw text, unless the final line break is the thing being tested: a missing last line break is invisible to the learner, and a hidden test gives no message. Where a missing line break is a real mistake (appending), make the test show it: append twice and compare the lines, as the notes-file build in `py.files` does.

Hidden tests (in build and `review_code` exercises) must fail with an `assert`, never crash. The page hides why a hidden test failed, but it shows a crash, because a crash is usually in the learner's own code. A crash inside the tests, like a `KeyError` from a missing line, would show how they work. The checker runs each hidden-test exercise on an empty program to catch this.

When an exercise could be passed by typing the expected output in by hand, add a test with `run_with`, which reruns the program with other starting values. A swap must then swap _any_ two values (see the Variables topic). Add the hand-typed version as a known-wrong solution, so the checker proves the test catches it.

The dev server watches `content/`, so new and changed files show up straight away.

To see the feedback a learner would get, copy an exercise's `test_exercise.py` and a starter or wrong answer (saved as `solution.py`) into an empty folder, then run `python -m uv run python harness/cli.py check <folder>`.

Tips for questions:

- The app shows a multiple-choice item's choices in a shuffled order, the same one each time the item comes back, so where the right answer sits in the file is never a clue. For the same reason, an explanation names a choice by what it says, never by where it sits ("the last choice"): the validator rejects a position.
- Keep its length from being a clue too. The app shows the choices' text as written, so a right answer that is visibly longer than the others can be picked without reading the question (in 102 of the cloud track's first 108 questions it could). Write the right answer as the claim itself, and put the teaching detail (why, the command, the consequence) in `explanation`. Make every wrong choice a real, specific, wrong claim that a learner who half-understands might pick (a neighbouring idea, a common misconception, the right fact about the wrong tool), stated as fully and as confidently as the right one. Never lengthen a wrong choice with padding, and check that each one is plainly wrong: for a command, run it. Aim for choices within about 1.3 times of each other in length, with the right answer the longest in no more than about a third of a topic's questions, and don't let it settle at any other rank either: always the shortest is as much of a clue.
- Don't let the right answer stand out in other ways. It shouldn't be the odd one out in form (three choices that start "It works" and one "Permission denied"): give two choices each shape. Don't build every wrong choice by changing one part of the right one, or the right answer is the one the others agree on; if the choices share parts, give each part's right value to exactly two choices. And a wrong choice mustn't rest on something the track hasn't taught.
- The validator holds the outer line: an item fails when its right answer is more than 1.5 times as long as its longest wrong choice, and a topic with four or more multiple-choice items fails when the right answer is the longest choice in more than half of them (a tie for longest doesn't count). Length is counted in characters as the page shows them. Older items that break a rule are tolerated for now (see _Checking_).
- Choices, prompts and explanations are Markdown, so code goes in backticks: `` `print("Hi")` ``.
- Write explanations that say why the answer is right, and why each tempting wrong choice is wrong.
- Quote error messages exactly as Python 3.14 prints them. Run the code through the harness to see them.

## Writing a diagnostic

A diagnostic ([ADR-0021](../docs/decisions/0021-placement-test.md)) is what the placement test walks when there's no track to walk yet: a ladder of levels, easiest first, each with a few original multiple-choice questions and a link to a free refresher. The shape is in the [data model](../docs/specs/data-model.md#diagnostics); `math.yaml` is the example.

- Three questions a level, each answerable in a minute without working on paper, each with distractors made from the common mistakes (adding the tops and bottoms of fractions; forgetting the chain rule). The test asks until two agree, so the third is a tie-breaker.
- The choices are shown shuffled, as in every multiple-choice item, so an explanation never names a choice by its position. The validator checks diagnostics for that too.
- Keep the right answer from being much longer than the other choices (_Tips for questions_, above): the validator fails a diagnostic item whose right answer is more than 1.5 times as long as its longest wrong choice.
- The explanation is written for the result page of a future refresher, not for the test: the test shows nothing until the end.
- Levels are ordered so that being solid at one implies being solid at the ones before. The test depends on it: passing a level counts the levels below as known.

## Checking

From the repository root:

```text
python -m uv run python tools/validate_content.py            everything, including running all the code
python -m uv run python tools/validate_content.py --no-run   formats and structure only (fast)
```

And from `web/`, before a topic is marked `ready` (see _Time limits_, above):

```text
npm run time:content -- <topic id>                           the topic's exercises, timed in the browser's Python
```

Multiple-choice items written before the answer-length rules are listed in `tools/mcq_length_baseline.yaml`, and the validator tolerates what is on that list: 72 items and 16 topics of the Python and ML tracks, and one placement-test item, when the rules arrived. The list can only shrink. When you rewrite a listed item, or enough of a listed topic's items, the validator fails until its line is gone. Delete the line, or run

```text
python -m uv run python tools/validate_content.py --write-mcq-baseline
```

which removes every entry that no longer breaks a rule and never adds one. Nothing from the cloud track (`csa.*`) may be on the list: those questions were all checked when the rules arrived, so a new one that breaks a rule has to be fixed.

Item IDs never change once a topic is `ready`, because learners' answers refer to them. To change an item meaningfully, bump its `rev`. Each answer saves the `rev` it was given (`item_rev`), so the versions can be told apart later, but answers to an earlier `rev` still count for progress and for mistakes coming back ([ADR-0011](../docs/decisions/0011-mistakes-come-back.md), amended 2026-11-11): bumping a `rev` doesn't wipe a learner's history. Only a draft the learner left on their device for the older `rev` isn't brought back.
