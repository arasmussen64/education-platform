# ADR-0024: Estimate questions, a typed number checked within a tolerance

- **Status:** Accepted by the owner on 2026-11-21 ("I accept all the ADR decisions you listed"). It was designed and built on under the owner's delegation of 2026-11-11, and listed in [the owner queue](../owner-queue.md) until then.
- **Date:** 2026-11-11

## Context

The Cloud Solutions Architect track's drills are "checked within a tolerance" and "run in the browser" ([spec](../specs/cloud-solutions-architect.md#drills-practice-that-builds-speed)): cost within 15%, within 30% before opening a calculator, capacity within 20%. Module 2, the first module that needs them, asks for about 70 quick calculations: core licences with their minimums, a month's licence cost, when a burstable instance's credits run out, whether a model fits a GPU's memory, which disk allowance binds.

The platform had four recall item types, `mcq`, `predict_output`, `predict_shell` and `parsons`, and none takes a number. Exercises are Python programs or labs. The spec says drills "run as Python in the browser", but also that Python Foundations is needed only from Module 6, so a learner in Modules 2 to 5 may not have written a function. Module 5's checkpoint ("estimates are checked within a tolerance") has the same gap.

Each way a number could be asked before this loses something. As multiple choice, the learner recognises rather than produces, and the four numbers give away the answer's size. As `predict_shell`, the command does the sum and only reading it is the learner's. As a Python function, it needs what the track hasn't taught and takes ten minutes, too long to come back in a two-item review. As a lab with an answers file, it is right for a proof (Module 2's builds do this) and far too heavy for a quick question.

## Decision

Add one recall item type, `estimate`: the learner works out a number and types it, and it's right when it lies within the item's tolerance. The validator proves every item from its own numbers, the way [ADR-0004](0004-content-model.md) proves an exercise: the reference answer passes and the known-wrong answers fail.

```yaml
# content/topics/<topic>/recall/count-windows-three-vms.yaml
id: count-windows-three-vms
type: estimate
rev: 1
prompt: |
  Three Azure VMs will use Azure Hybrid Benefit for Windows Server. They have
  2, 8 and 12 vCPUs. How many Windows Server core licences must you set aside
  for them? Exactly.
unit: core licences
answer: 28
tolerance: { absolute: 0 }
given: { small: 2, medium: 8, large: 12 }
# 8 is the per-VM minimum the learner must know, so it isn't given.
working: max(8, small) + max(8, medium) + max(8, large)
mistakes:
  - id: no-minimum
    value: 22
    working: small + medium + large
    why: That counts vCPUs. Each VM needs at least 8 core licences, so the 2-vCPU VM takes 8.
  - id: minimum-everywhere
    value: 24
    working: 3 * 8
    why: That gives every VM the minimum. A VM bigger than 8 vCPUs needs one licence per vCPU.
explanation: 8 + 8 + 12 = 28. The minimum is 8 per VM; above 8, it's one per vCPU.
skills: [core-counting]
```

1. **Fields.**
   - `prompt` holds every number the learner needs, including any price table, and ends by saying how exact to be ("Exactly", "Within 15%"). Knowing how exact to be is part of estimating.
   - `unit` is shown after the number box, so the learner never types it.
   - `answer` is the number, worked out exactly; the tolerance does the forgiving.
   - `tolerance` is exactly one of `absolute: d` (within d either side; 0 means exactly) or `percent: p` (within p% of the answer either side, with p above 0 and at most 30, the widest target the drills set). A percentage needs an answer that isn't 0.
   - `given` names the numbers the prompt states, as the prompt writes them: 30 for "30%", not 0.3. At least one.
   - `working` is the sum over those names that gives the answer. A number the learner must know rather than read, like the 8-core minimum, is written into the working as a plain number, so the check that every given number is in the prompt never forces the prompt to give a rule away. The working may use numbers, the given names, `+ - * / // % **`, brackets, and `min`, `max`, `round`, `ceil`, `floor` and `abs`; `round` sends a half away from zero, as taught at school, not to the even number as Python's does.
   - `mistakes`: at least one wrong answer a learner is likely to give, each with an `id`, its `value`, the `working` that gives it, and `why`, the sentence a learner sees when their answer matches it.
   - `explanation` and `skills`, as on every recall item.
   - `prices_as_of` (a date) and `prices_source` (an `https://` page with today's prices): both or neither, and both when the prompt holds an amount of money.
   - Numbers are numbers: `"28"` in quotes is refused, and so are `10_000`, `012` and `1:30`, which Python's YAML reads as numbers (YAML 1.1) and the browser's reads as text or as a different number (YAML 1.2).
2. **What the validator proves**, with plain arithmetic, so `--no-run` checks it too. The working is parsed with Python's `ast` module and worked out with exact fractions (`tools/arithmetic.py`), never run with `eval()`, so content can't run code and 0.1 + 0.2 is 0.3. It refuses any number in a sum of more than about 300 digits and any sum nested thousands deep, so no working can make the validator hang. Then:
   - the working gives the answer, once rounded to the decimals the answer is written with, and the exact result also lies inside the tolerance, so a learner who works it out to the last digit is marked right;
   - each mistake's working gives its value the same way, and neither the value nor the exact result lies inside the tolerance, edges included: a tolerance that accepts a known mistake is a bug in the question;
   - no two mistakes give the same value;
   - every given number appears in the prompt (commas between thousands and trailing zeros don't matter), and no given takes a function's name or a word Python keeps for itself, like `in`;
   - a prompt with an amount of money ($, €, £, ¥, or USD, EUR, GBP beside a number, outside code) has its prices dated.
3. **On the page.** A labelled number box, the unit beside it, and Check, which Enter also presses. A phone shows its full keyboard there, not its decimal keypad, which offers the decimal mark of the phone's region (a comma in much of Europe) and may have no minus. What the learner types is read forgivingly: spaces around it, a sign, a currency sign in front, commas between groups of three, and a % after it when the unit is a percentage. Anything else ("about 1200", "1.2k", "1.168,50", and "11,68", which much of Europe would read as 11.68) gets a note on how to type a number and counts nothing: no attempt, no event. One attempt, as for the other types; the come-back question is the second try. Afterwards the page says right or not, the answer with its unit, how far off in the tolerance's own terms ("17% low" for a percentage, "6 low" for an absolute one) and, for a wrong answer, the accepted range, the matched mistake's `why` when a wrong answer is within half a percent of a mistake's value (the nearest, if two are), the working with its given numbers, and the explanation. Half a percent allows for rounding along the way but not for a different slip; telling a learner they made a mistake they didn't would mislead. A question with prices says when they were read and links today's. In the placement test it has the quiet mode the other types have, with "I don't know this". There's no clock and no calculator: a calculator of the learner's own is allowed, and the lesson says so, because the skill is setting up the sum.
4. **Where it counts.** It is a recall item everywhere a recall item goes: the practice ladder's recall count, the review pool, follow-ups after a miss ([ADR-0011](0011-mistakes-come-back.md)), interleaved questions, and the placement test's probes, where it isn't a choice. In review sessions (`isCodeOrPredict`) and in the validator's review-pool rule it counts as "code or predict" ([ADR-0009](0009-reviews.md)), because that rule exists so every session has an item whose answer is produced, not picked, and an estimate's number is produced. A topic's review pool can meet the rule with an estimate alone.
5. **The event.** An `answer` event like the other recall items ([ADR-0008](0008-event-log.md)), with `correct`, and in `data`: `typed`, what the learner typed (clipped like other text); `number`, what it was read as; `relative_error`, how far off as a signed share of the answer (0.22 for 22% high, null when the answer is 0); and `mistake`, the matched mistake's id, or null. "I don't know this" saves `dont_know: true` with those four null. No new event type, no migration, and no existing event changes meaning.
6. **Content rules.** Every calculation skill gets at least three estimate items with different numbers and stories, so a returning question is worked out, not recalled by heart. A proof never reuses a practice or review item's numbers. An answer must not sit on a knife edge: it survives a change of convention (GB or GiB, 720 or 730 hours) or every wrong option clears it by a stated margin.
7. **The spec.** "Drills run as Python in the browser" changes: quick drills are estimate questions, and drills written as code start in Module 6.

## Alternatives considered

- **Multiple choice with numbers.** Nothing to build, and it stays the right type for judgement questions and the fallback while a topic waits for this. Recognition is weaker than recall for retention, and the choices tell the learner the answer's size.
- **A small Python function.** Checks the method, not just the number, but needs Python Foundations, which this track requires only from Module 6, and takes too long for a review.
- **`predict_shell` with shell arithmetic.** Exists already, but the command does the sum: it tests reading a pipeline.
- **An answer and a tolerance only.** Smaller, but the validator could prove nothing beyond "these are numbers", and the feedback could only say "wrong". The working and the mistakes are what make an estimate machine-verified and worth reading after a miss.
- **A list of numbers the learner must know, beside `given`.** It would name the 8 in `max(8, small)`. A plain number in the working says the same with nothing new to build.
- **Python's own rounding.** It sends 2.5 to 2, which no learner checking the working by hand would expect.
- **A warning, not a limit, for a tolerance over 30%.** The validator reports problems and has no warnings, and 30% is already the loosest target in the spec. A module that needs wider (Module 5's "within a factor of 2") adds a `factor` tolerance then, with its own ADR.
- **Matching a mistake within the question's own tolerance.** It would name a slip more often, but a 30% band around a mistake catches answers that came from something else, and a wrong "you did this" misleads.
- **Dropping commas anywhere between digits.** It would read "1.168,50" as 1.1685 and "11,68" as 1168.
- **Variants** (several sets of numbers in one item, shown in turn). Left out: it needs numbers templated into the prompt. The next step if the event log shows answers arriving faster than the sum could be done.

## Consequences

- One new item type in the content model, the validator, the web types, one component and its grading functions; the review rule in both places now includes it. No database migration.
- Module 2 can be written with numbers produced, not picked, and Modules 3 to 5 inherit the type for capacity, availability and cost drills.
- Writing an estimate costs more than a multiple-choice item: the working and one to three named mistakes, each proved.
- A typed number can be memorised. Three items per skill is the first defence, variants the second.
- The given-number rule only checks that each number appears somewhere in the prompt, not that it means what the name says; a writer still reads the prompt against the working.

## Amendment (2026-11-17): money made up for the question

The Finance and Markets track's estimates are full of money that is nobody's price: $1,000 saved at 7%, a $300,000 mortgage. The money rule above made each one carry `prices_as_of` and `prices_source`, and the page then told the learner the "prices were read" on a day and linked "the provider's price page", which is untrue for an invented balance. An estimate may now say `amounts: made-up` instead of the two price fields (never beside them). It satisfies the money rule and the page shows no note about prices. The currency sign stays in the prompt, so the learner reads money as money. Real prices (a cloud's hourly rate, a fund's fee taken from its page) still carry their date and source.

## Amendment (2026-12-06): variants, the same question with other numbers

**Status:** Accepted by the owner on 2026-12-07 ("my answer is yes for the proposed rules"). Written and built on before that, while marked Proposed.

A review of the whole app found that every question is fixed: by the third review of an estimate, a learner can type the number from memory without doing the sum. The decision above left variants out as "the next step"; this is that step.

**An estimate may hold `variants`:** the same question with other numbers.

```yaml
variants:
  - id: b
    prompt: |
      An aunt puts $4,000 into an account … 5% a year … for 20 years. …
    given: { present: 4000, rate: 5, years: 20 }
    answer: 10613.19
    mistakes:
      - id: simple
        value: 8000
        why: "That's simple interest: 5% of the original $4,000, $200, for each of 20 years. …"
    explanation: |
      …
```

- **A variant is written out in full:** its own prompt, givens, answer, each mistake's value and words, and explanation. The working, each mistake's working, the tolerance, the unit and the skills are the item's.
- **The validator proves a variant exactly like the item:** the item's working over the variant's givens gives its answer; each mistake's working gives its value; the tolerance accepts the one and none of the others; every given is in the variant's own prompt. A variant must also have an answer no other set of the item's numbers has, since a remembered number must not be right.
- **The app takes the sets in turn, a day each** (`estimateOnDay`, `web/src/content/estimates.ts`): the item's own numbers and each variant, starting from a place that differs from item to item. All day the numbers stay the same, so trying again after a miss is the same question. The answer event records which set was asked (`data.variant`, the variant's id; nothing for the item's own numbers). The item's id is unchanged, so progress, reviews and mistakes coming back count a variant as the item.
- **The browser still works nothing out.** `tools/make_variant.py` works out a variant's answer and mistake values from the workings and prints the YAML to fill in.
- **An item with real prices (`prices_as_of`) can't have variants:** other numbers would be made up.

**Alternatives considered**

- **Numbers templated into the text** (`{{present}}`, with the app working out the answer). One template serves any numbers, but the app would have to do the arithmetic, in floating point, where `ceil(0.07 * 100)` is 8; the validator's exact fractions would no longer be what the learner is graded by. And the explanations state numbers worked out along the way ("2,500 × 2.854"), which would need a formula language of their own.
- **The turn taken from the learner's history** (a new set at each new attempt). It guarantees a different set every time, but needs the history loaded wherever a question is shown, and the numbers would change under a learner the moment their answer was saved. By the calendar, a review that falls exactly a whole cycle of days after the last one meets the same numbers; with three sets that is one review in three, and each set is still met a third as often as before.

**Consequences**

- Writing a variant is most of the work of writing an item's text again; the tool does the arithmetic. The first topic with variants is `fin.money.compounding` (six practice estimates, two variants each). The rest of the 400 or so estimates get theirs a topic at a time.
- Adding variants changes an item, so its `rev` goes up by one.
- No database change: `variant` is one more field of an answer's data.

## Amendment (2026-12-12): a variant may state its own working

**Status:** Proposed. Decided for the owner while they were building other things ([owner queue](../owner-queue.md)); say "accept the 0024 working amendment", or overturn it there.

The 2026-12-06 amendment says a variant's working is the item's. Ten cloud estimates were left without variants on 2026-12-07 because their working is written for one case: a step in it is done by eye and isn't arithmetic. "What is 10110100 in decimal?" has the working `128 + 32 + 16 + 4`; "the smallest subnet for 455 addresses" has `32 - 9`, because finding the power of two that fits is a search.

**A variant may hold `working`, and each of its mistakes may too.** Where it does, that sum is the one proved over the variant's givens, and the one the page shows under "How it's worked out". Where it doesn't, the item's is used, as before.

```yaml
variants:
  - id: b
    prompt: |
      One octet of a subnet's address, written in binary, is 11001010. …
    given: { octet: 11001010 }
    answer: 202
    working: 128 + 64 + 8 + 2
```

- **It is for workings that can't be written over the givens, and nothing else.** One sum giving every set's answer is the stronger proof: it shows the variant is the same question. A variant with its own working is only proved to add up, as the item itself is. So the item's working stays the rule, and the content guide says when the exception applies.
- **Nothing else about a variant changes:** its own prompt, givens in the prompt, an answer no other set has, the item's tolerance, unit and skills.

**Alternatives considered**

- **A working general enough for any numbers.** It can be done with the arithmetic the validator already has: the 1 bits of a mask's last number are `last // 128 % 2 + last // 64 % 2 + …`. But the working is shown to the learner after they answer, and that line teaches nothing; `24 + 3` is what they should have done.
- **A logarithm in the validator's arithmetic** (`32 - ceil(log2(vms + reserved))`). Shorter, but the lessons teach the search ("128 is too small, 256 fits"), not logarithms, and it wouldn't have helped with reading bits or counting groups.
- **Leaving the ten at one set of numbers.** Then a review of these skills can be answered from memory, which is what variants were for.

**Consequences**

- Eight of the ten have two variants each. Two were left: `est-resolver-cap` asks for a default, which is a fact, and `est-chmod-remove-bits`' mistakes only make sense starting from 777.
- `tools/make_variant.py` still works a variant out from the item's workings; for these items its numbers are a starting point and the variant's own `working` is written by hand.

## Amendment (2026-12-07): "Another one", and right twice in a row

**Status:** Accepted by the owner on 2026-12-07 ("my answer is yes for the proposed rules"). Written and built on before that, while marked Proposed.

A review of the whole app found "two tries before the proof, and no way to ask for another". A learner met a practice question once. If they got it wrong, or right by luck, there was nothing more to try it on: the same day's second try showed the same numbers, with the answer just read. Variants (the amendment above) give a question other numbers; this lets the learner ask for them.

**"Another one".** In practice, once an estimate that has variants is answered, right or wrong, a button under the feedback asks the same question with its next set of numbers: an empty box, and "how sure are you?" asked again. Each press takes the next set in turn, starting from the day's (`estimateAtTurn`, `web/src/content/estimates.ts`) and going round after the last, so it is never the numbers just shown. There is no limit.

- **Where.** A topic's practice, one question at a time or all showing, and a question asked inside a lesson. **Not** in a proof, a review session, a mistake coming back on the Today page, the quick check or the placement test: each of those measures, so it asks once. The page has to turn it on (`another` on `PracticeItem`), and the item refuses outside practice even then.
- **An item without variants** has no button and no goal. Nothing about it changes.
- **This replaces one line of the amendment above** for practice only: "all day the numbers stay the same" is still how a question opens, on every page, but the learner can now ask for others.

**The goal: right twice in a row on different numbers.** Under such a question the page says how far along the learner is: "0 of 2", "1 of 2", or done. It is worked out from the item's answer events, each of which already says which numbers it was asked with (`streakOf`, `web/src/anotherone/streak.ts`); nothing new is stored.

- A right answer counts when it starts a run or its numbers differ from the right answer before it. The same numbers again add nothing.
- A wrong answer ends the run: back to 0.
- Once met it stays met. It says "you did this", which stays true, and nobody should lose it by asking for more practice.
- Answers anywhere but the placement test count, so two reviews on different days with different numbers meet it too.

**"Done" does not change.** A practice item is still Done after one right answer ([ADR-0025](0025-topics-in-parts.md)), and the goal is shown beside that, not in place of it. Weighed by the three tests:

- _The best learning experience._ Making Done wait for the goal would take away ticks already earned (every estimate with variants answered once would go back to "not done", and its part with it), and would send "Next question" back to an item the learner has just got right. Practice gates nothing, so the only thing changed would be what the squares say.
- _The best retention._ A second right answer minutes after the first is practice bunched together. In the study closest to this case, students who worked three times as many maths problems of one kind in one sitting scored no better one and four weeks later (Rohrer and Taylor, 2006, "The effects of overlearning and distributed practise on the retention of mathematics knowledge", _Applied Cognitive Psychology_). What keeps a skill is meeting it again after a gap, which the reviews and mistakes coming back already do, with the day's numbers. So the goal is worth offering and not worth requiring.
- _Free._ Either way costs nothing.

**What is recorded.** Each answer is an ordinary `answer` event, exactly as before, with `variant` in its data. Pressing the button records nothing. An attempt on fresh numbers is timed from the press, not from the answer before it. No new event type, no migration; the log is only ever added to.

**What several answers to one item in a day can and can't do** (pinned by `web/src/anotherone/recorded.test.ts`):

- _Learned, Mastered and the review schedule:_ nothing. Those come from proof checks and review sessions; a practice answer reaches none of them.
- _Mistakes coming back ([ADR-0011](0011-mistakes-come-back.md)):_ the rules a same-day second try already followed. A question is missed on a day if any answer to it that day was wrong, so a miss on "Another one" brings the skill back tomorrow even after a right answer, and a right answer on other numbers doesn't cancel a miss. A variant is the same item, so getting it right on a later day can't relearn a skill missed on that item while the skill has another question. Many right answers in a day are one day of relearning.
- _The usual answer time (ADR-0009, amended 2026-11-16):_ each timed right answer counts, as any practice answer does. They are real sums on numbers the learner hadn't just answered.
- _"How hard is this for you" (first tries):_ only the first answer to an item ever counted.
- _Practice time:_ the minutes spent are counted, since they were spent practising.

**Alternatives considered**

- **Done means two in a row.** Above: it takes away earned ticks and requires bunched practice, for a mark that gates nothing.
- **The goal resets after it is met.** Stricter, and it would punish the learner who asks for one more.
- **"Another one" in reviews and proofs.** A review's rating would then depend on how many times the learner pressed a button, and a proof must be one honest attempt.
- **A new question on the same skill instead of new numbers.** That is what a mistake coming back already asks for, the next day. Here the point is the same sum again, at once, while the explanation is fresh.

**Consequences**

- Estimates without variants (most of them, until each topic gets its sets) are unchanged, so the button appears a topic at a time as variants are written.
- A learner can answer one item many times a day. The log grows by one event an answer, as it does for any practice.
- The history read from the server now includes each answer's `variant` (one more field of the same query).
