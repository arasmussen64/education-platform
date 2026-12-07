# Python Foundations track: the first 30 topics

The first track takes a total beginner from their first line of code to small, real programs they can build from a blank file. It's the base for everything after it, including core CS and the ML path.

- 6 modules of 5 topics, each module ending with a checkpoint, and one capstone project after the last.
- Roughly 25–30 hours of focused work, plus reviews.
- The main resource is Harvard's **CS50P** lectures, embedded as timestamped segments. They're licensed CC BY-NC-SA 4.0, so we embed and link and never copy. Other sources fill the gaps CS50P doesn't cover.
- Skills that matter later for ML get extra weight: tracing code, functions, lists of lists, dictionaries, and files and CSV data.

## Topic map

```mermaid
flowchart TB
  subgraph M1["1. First programs"]
    t1["Programs and print"] --> t2["Values and types"] --> t3["Variables"]
    t3 --> t4["Arithmetic"]
    t3 --> t5["Strings and input"]
  end
  t4 --> c1{{"Checkpoint 1"}}
  t5 --> c1

  subgraph M2["2. Decisions and debugging"]
    t6["Booleans and comparisons"] --> t7["if / elif / else"]
    t7 --> t8["Logical operators"]
    t7 --> t9["Tracing code"]
    t10["Reading errors"]
  end
  c1 --> t6
  c1 --> t10
  t8 --> c2{{"Checkpoint 2"}}
  t9 --> c2
  t10 --> c2

  subgraph M3["3. Loops"]
    t11["while loops"] --> t12["for and range"]
    t12 --> t13["Accumulator patterns"]
    t12 --> t14["Strings as sequences"]
    t13 --> t15["Nested loops"]
  end
  c2 --> t11
  t14 --> c3{{"Checkpoint 3"}}
  t15 --> c3

  subgraph M4["4. Functions"]
    t16["Defining functions"] --> t17["Return values"]
    t17 --> t18["Scope and the call stack"]
    t17 --> t19["Decomposition"]
    t17 --> t20["Testing with assert"]
  end
  c3 --> t16
  t18 --> c4{{"Checkpoint 4"}}
  t19 --> c4
  t20 --> c4

  subgraph M5["5. Collections"]
    t21["Lists"] --> t22["List algorithms"]
    t21 --> t23["References and mutation"]
    t21 --> t24["Dictionaries"]
    t22 --> t25["Nested data"]
    t24 --> t25
  end
  c4 --> t21
  t23 --> c5{{"Checkpoint 5"}}
  t25 --> c5

  subgraph M6["6. Real programs"]
    t26["Exceptions"] --> t27["Files"] --> t28["CSV data"]
    t29["Modules and libraries"]
    t28 --> t30["From spec to program"]
    t29 --> t30
  end
  c5 --> t26
  c5 --> t29
  t30 --> c6{{"Checkpoint 6"}}
  c6 --> cap{{"Capstone: hikelog"}}
```

Some topics within a module can be done in either order. That gives the Today page real choices, and mixing topics helps retention.

## Topics

### Module 1: First programs

| # | Topic | ID | You'll be able to… | Main resource |
|---|---|---|---|---|
| 1 | Programs and print | `py.programs-and-print` | write and run a program that prints; read your first error | CS50P Lecture 0 |
| 2 | Values and types | `py.values-and-types` | tell ints, floats and strings apart; check a value's type | CS50P Lecture 0 |
| 3 | Variables | `py.variables` | explain assignment as names referring to values; trace and swap | CS50P Lecture 0, Python Tutor |
| 4 | Arithmetic | `py.arithmetic` | use `+ - * / // % **` correctly, including precedence | _Python for Everybody_, chapter 2 |
| 5 | Strings and input | `py.strings-and-input` | read input, convert types, format output with f-strings | CS50P Lecture 0 |

**Checkpoint 1: receipt calculator** (`py.m1.checkpoint`). Read prices and a tip percentage, then print a formatted receipt.

### Module 2: Decisions and debugging

| # | Topic | ID | You'll be able to… | Main resource |
|---|---|---|---|---|
| 6 | Booleans and comparisons | `py.booleans-and-comparisons` | compare values and predict True or False | CS50P Lecture 1 |
| 7 | if / elif / else | `py.if-elif-else` | choose between paths; indent blocks correctly | CS50P Lecture 1 |
| 8 | Logical operators | `py.logical-operators` | combine conditions with `and`, `or`, `not`; avoid `x == 1 or 2` | CS50P Lecture 1 |
| 9 | Tracing code | `py.tracing-code` | predict a program's output with a trace table | Python Tutor, AI-written lesson |
| 10 | Reading errors | `py.reading-errors` | read a traceback; fix common errors with a repeatable debugging routine | AI-written lesson, Python Tutor |

**Checkpoint 2: ticket pricing** (`py.m2.checkpoint`). A rules-based price calculator, plus a buggy version to fix.

### Module 3: Loops

| # | Topic | ID | You'll be able to… | Main resource |
|---|---|---|---|---|
| 11 | while loops | `py.while-loops` | repeat until a condition changes; stop an infinite loop | CS50P Lecture 2 |
| 12 | for and range | `py.for-and-range` | loop a set number of times; avoid off-by-one errors | CS50P Lecture 2 |
| 13 | Accumulator patterns | `py.accumulator-patterns` | sum, count, find the max or min, search; use `break` and `continue` | CS50P Lecture 2 |
| 14 | Strings as sequences | `py.strings-as-sequences` | index, slice and loop over strings | Python tutorial: "An Informal Introduction" (Text) |
| 15 | Nested loops | `py.nested-loops` | put loops inside loops for grids and patterns | CS50P Lecture 2 |

**Checkpoint 3: text statistics** (`py.m3.checkpoint`). Count words and characters, find the longest word, and print simple patterns.

### Module 4: Functions

| # | Topic | ID | You'll be able to… | Main resource |
|---|---|---|---|---|
| 16 | Defining functions | `py.defining-functions` | write functions with parameters and call them | CS50P Lecture 0 |
| 17 | Return values | `py.return-values` | tell `return` from `print`; understand `None` | CS50P Lecture 0 |
| 18 | Scope and the call stack | `py.scope-and-call-stack` | tell local from global; trace calls on the stack | Python Tutor, CS50P Lecture 9 |
| 19 | Decomposition | `py.decomposition` | break a problem into small functions; write docstrings | Python tutorial: "Documentation Strings", AI-written lesson |
| 20 | Testing with assert | `py.testing-with-assert` | test your own functions, including edge cases | CS50P Lecture 5 |

**Checkpoint 4: password checker** (`py.m4.checkpoint`). Built from small functions, each with tests.

### Module 5: Collections

| # | Topic | ID | You'll be able to… | Main resource |
|---|---|---|---|---|
| 21 | Lists | `py.lists` | create, index, change and grow lists | CS50P Lecture 2 |
| 22 | List algorithms | `py.list-algorithms` | filter, transform, search, sort and slice lists | Python tutorial: "More on Lists" |
| 23 | References and mutation | `py.references-and-mutation` | predict aliasing; copy lists; spot functions that change their arguments | Python Tutor; Ned Batchelder, "Facts and Myths about Python Names and Values" (the article, and the PyCon 2015 talk) |
| 24 | Dictionaries | `py.dictionaries` | look up, update and loop over dicts; count things with one | CS50P Lecture 2 |
| 25 | Nested data | `py.nested-data` | work with lists of lists (grids, matrices) and lists of dicts (records) | CS50P Lecture 2, AI-written lesson |

**Checkpoint 5: gradebook** (`py.m5.checkpoint`). Turn student records into a report.

### Module 6: Real programs

| # | Topic | ID | You'll be able to… | Main resource |
|---|---|---|---|---|
| 26 | Exceptions | `py.exceptions` | handle errors with `try`/`except`; validate input; raise your own | CS50P Lecture 3 |
| 27 | Files | `py.files` | read and write text files using `with` | CS50P Lecture 6 |
| 28 | CSV data | `py.csv-data` | read a CSV into records and summarize it | CS50P Lecture 6 |
| 29 | Modules and libraries | `py.modules-and-libraries` | import from the standard library; write your own module | CS50P Lecture 4 |
| 30 | From spec to program | `py.spec-to-program` | plan before coding: examples, then decomposition, then tests, then small steps | Own lesson, with Think Python's "Incremental development" as the reading |

**Checkpoint 6: CSV report tool** (`py.m6.checkpoint`). Starting from a blank file, read a CSV, handle bad rows, and write a summary report. It was called the track's capstone until the track got one of its own, below.

### The capstone: hikelog

`py.capstone`, about 5 hours, after Checkpoint 6. The track's portfolio project (item 19 of [the top-tier plan](../plans/top-tier/README.md)): a checkpoint proves one module, and this asks for one larger program that uses all six and that the learner would show someone.

**hikelog** is a command-line tool for someone who keeps a log of their hikes in a CSV file. It is built in four stages, which the page shows as Parts 1 to 4. Each has a blank editor (or, for Stage 2, somebody else's code), a spec, hidden tests and known-wrong solutions, like any checkpoint part ([ADR-0012](../decisions/0012-checkpoint-support.md)):

| Stage | Exercise | What it is | Mostly from |
|---|---|---|---|
| 1. Load the log | `build-hike-log` | Read the file; check each row against four rules; keep the good rows as records with real numbers; report each bad row by its line number and its reason; a missing file is an empty log. The learner writes its tests too. | Modules 2, 4, 6 |
| 2. The statistics somebody else wrote | `debug-trail-stats` | Four functions by a "teammate", one bug in each: a crash on `None`, a ratio upside down, one dictionary shared by every trail, and a function that reorders the caller's list. | Modules 2, 3, 5 |
| 3. The season report | `build-season-report` | Totals, the longest hike, km by month in calendar order with a text bar, and a line per trail in alphabetical order with its best pace. Seven named functions; the rest of the split is the learner's. | Modules 1, 3, 4, 5 |
| 4. The commands | `build-hike-commands` | A loop that reads commands (`count`, `total`, `trail NAME`, `add ...`, `help`) until `quit`, never stops on bad input, and saves the log in the shape Stage 1 reads. Three named functions; the plan is the learner's. | Modules 2, 3, 5, 6 |

- **One program, four files.** In the app each stage is its own editor, so Stages 3 and 4 start from a log that is "already loaded and cleaned" (a function in the prompt returns it) and no stage's prompt holds another's answer. The reference solutions do join into one program: what Stage 4 saves, Stage 1 loads back unchanged.
- **Getting unstuck** is a checkpoint's: a solved sibling (a garden's harvest log), Stage 1 in three steps with hints, and two fresh versions of Stage 1 (a reading log, a music practice log). Stages 3 and 4 have one fresh version each (a reading report, practice commands). Each version changes the rules and not only the names, and a known-wrong solution proves that the steps' program pasted in doesn't pass.
- **Explain it back** opens once Stage 1 passes, and asks about the design: why the function that checks a row raises an error, and what its two callers do with it.
- **"Make it yours"** is the part no checkpoint has: a brief after the checked parts (the capstone's `lesson.mdx`) on taking the project out of the app. It covers getting it onto the learner's own computer, joining the stages into one program, changing the story to a log of their own, three extensions of rising difficulty (one more command with its tests; command-line arguments, real date checking and a test file of its own; then streaks and goals, a chart, or a web-page report), a README outline, and the questions an interviewer would ask. **It is not machine-checked, and the page says so.**
- **It gates nothing.** No topic in any track lists it as a prerequisite. It is Passed like a checkpoint, by its four parts and its explanation; the brief never counts.

## Why this order

- **Tracing and debugging come early (Module 2).** Novices who can't read and trace code rarely write it well (Lister et al., 2004), and debugging is a skill to practice, not a side effect.
- **Defining functions waits until Module 4.** Built-in functions are used from day one, but writing your own makes more sense once there are decisions and loops to put inside them. Modules 1–3 test whole programs through their input and output.
- **References and mutation get their own topic.** The "variables are boxes" misconception causes confusing bugs later, especially with NumPy arrays in ML.
- **The track ends with "From spec to program".** It makes the core promise explicit: a repeatable way to start from a blank file.

## Before authoring

These were the to-dos before any topic was written. Both were worked through topic by topic as the track was built (Phase 1):

- Find exact timestamps for each CS50P segment, and confirm the videos allow embedding. _Done: each embedded segment has its `start` and `end` in the topic's `topic.yaml`._
- Confirm the license and access of every non-CS50P resource. _Done: each resource's `license` is recorded in its `topic.yaml`. One record was corrected on 2026-11-10, in the fixes that followed that day's audit: the chapters of_ Python for Everybody _are CC BY-NC-SA 3.0 by the book's own copyright page, not CC BY 4.0, which is what the site's footer says and what was first recorded._

## What comes next

Intermediate Python (comprehensions, classes, recursion), then core CS and the math refresher for the ML track. See the [roadmap](../roadmap.md).
