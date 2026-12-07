# ADR-0032: Figures in lessons: drawings, and charts to try

- **Status:** Proposed. Built on under the owner's instruction of 2026-12-06 ("Start building all of these", [the top-tier plan](../plans/top-tier/README.md), item 2), and listed in [the owner queue](../owner-queue.md) under "Decided for you".
- **Date:** 2026-12-06

## Context

A review of the whole app (2026-12-06) found that no lesson had a picture, and that the lesson format had no tag for one. Subnets, vectors, compound growth, a loop's path and a packet's path were all taught in words and tables. People remember an idea better from words and a picture together than from words alone ("dual coding"; Mayer's multimedia principle), which [learning-science.md](../learning-science.md) already names. The platforms that teach intuition best go one step further: the learner changes a value and watches the picture answer.

A lesson's tags are a closed list ([ADR-0026](0026-lesson-building-blocks.md)): the validator refuses any tag the app can't draw, because MDX stops the whole page at one.

## Decision

Lessons gain a fifth building block:

```mdx
<Figure name="while-loop" alt="A flowchart. …" caption="A `while` loop asks its test before every pass. …" />
```

1. **A figure is a file in the app,** `web/src/figures/<name>.tsx`, a React component that takes nothing. It is either a drawing (an SVG) or a small chart or diagram the learner can change with sliders and buttons. One tag covers both.
2. **The lesson supplies the words:** `alt`, what the figure shows, for someone who can't see it (at most 80 words), and `caption`, the line under it for everyone. Backticks in a caption mark code.
3. **A figure follows the theme.** It's drawn with the page's own colours (`fill-ink`, `stroke-line` and so on), never fixed ones. A chart's lines use three new colours, `series-1` to `series-3` (blue, orange, aqua, always in that order), chosen so that neighbours can be told apart with the common kinds of colour blindness, in both themes. A line is also named at its end, and a chart's numbers can be opened as a table, so colour is never the only way to tell.
4. **Screen readers hear `alt`** in place of the drawing, which is hidden from them; a figure's controls are ordinary labelled inputs and are still reached.
5. **Nothing is graded or saved.** A figure is something to look at and try. A question about it is a `<Check>` placed after it.
6. **The validator checks** that `name` is a file in `web/src/figures`, that `alt` and `caption` are there, that the tag stands alone on a line of its own, and that it isn't inside a `<Puzzle>` or `<Story>`. A figure goes inside `<Intro>` or `<Recap>`.
7. **Each figure is downloaded only when a lesson shows it,** so the list can grow without slowing the first page.

A figure counts as one block of the lesson, like a paragraph: it has a place the outline can point at, and its caption counts toward the reading time.

## Alternatives considered

- **SVG files in the topic's folder**, shown with an `<img>`. An image can't use the page's colours, so every drawing would need a light and a dark copy, and it couldn't be changed by the learner. Loading the SVG's text into the page would fix the colours and bring a new risk: markup from a content file placed in the page.
- **Mermaid or another diagram language** in the lesson. A large download for every reader, little control over how a diagram looks in each theme, and still no charts to try.
- **Two tags,** `<Figure>` for drawings and `<Widget>` for charts to try. They'd have the same attributes and the same rules; the difference is only inside the file.
- **Figures from other sites.** Each needs its licence checked and rarely matches the lesson's own example. Our own drawing shows the lesson's own numbers.

## Consequences

- A figure is code, so adding one is a change to the app, tested with it, and a lesson can only name figures that exist. The cost: a writer who wants a new picture needs it built first.
- A figure can show a lesson's exact example (the $1,000 at 7% for 30 years of "Compound interest and growth"), and a test holds it to the lesson's numbers.
- The first three (2026-12-06): `while-loop` in "while loops", `name-tags` in "Variables", and `compound-growth`, with a rate and a time to change, in "Compound interest and growth". The plan's next ones: a subnet explorer, a vector projection, gradient descent on a loss surface, a packet's path.
- [ADR-0026](0026-lesson-building-blocks.md)'s list of allowed tags grows by one.
