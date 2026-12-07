# The top-tier plan

On 2026-12-06 the owner asked: "Review this app and let me know what would make it top tier." The app was reviewed three ways: the live site looked through (nothing answered), the code read by one reviewer, and eight ready topics read end to end by another (two from each track). Then the owner said: "Start building all of these."

This is the list, in the order it's being built, one pull request an item or a step. The devlog has each item's entry as it lands.

**The review in one line.** The engine underneath (spaced review, proofs, machine-checked exercises, the labs) is already as rigorous as the best platforms. What's missing is what a learner sees and feels: pictures, new questions on every review, a page that loads fast, and some rough edges.

## Build order

| #   | Item                                                             | Size   | Status |
| --- | ---------------------------------------------------------------- | ------ | ------ |
| 1   | Say so when the server can't be reached                          | S      | Done   |
| 2   | Figures in lessons, then the first interactive widgets           | M to L | Done: 33 lessons have one; more can follow |
| 3   | Questions whose numbers change, starting with estimate questions | M      | Done for estimates (358 of 424); other question kinds not begun |
| 4   | Proofs that give less away                                       | S to M | Done: every build audited |
| 5   | Feedback from the known-wrong solutions                          | M      | Done for Python, finance and ML; labs can't have it |
| 6   | Load the history once and keep it; load content a topic at a time | M     | Done   |
| 7   | Error reporting, and an "am I remembering?" page                 | M      | Done   |
| 8   | Security headers                                                 | S      | Done   |
| 9   | Python: hosted by the site, loaded only where there's an editor, stopped without a reload | M | Done, the last part switched off |
| 10  | One practice question at a time                                  | M      | Done   |
| 11  | Honest time estimates                                            | S      | Done   |
| 12  | Accessibility: page titles, a skip link, focus, leaving the editor | S    | Done   |
| 13  | Installable, and opens offline                                   | M      | Done   |
| 14  | A test in a real browser, and a size budget                      | M      | Done   |
| 15  | "Another one", and two right in a row (needs 3)                  | M      | Done   |
| 16  | The Python and ML lessons brought up to the cloud lessons        | M to L | Done   |
| 17  | A map that is a picture                                          | M      | Done   |
| 18  | Cloud topics split into shorter ones                             | L      | Done another way: reviews go by skill; the topics are not split |
| 19  | A portfolio project a track                                      | L      | Done for Python, ML and finance; cloud's is Capstone 1, after Module 15 |

Item 9's last part, stopping a runaway program without loading Python again, is built and tested but not switched on: the two response headers it needs would block lesson videos in Firefox. The [devlog](../../devlog.md) entry for item 9 has what was found and what would change it.

Item 19 has its first project: Python Foundations ends in a capstone, `py.capstone`, a command-line tool built in four stages with a brief for taking it further ([the track's spec](../../specs/python-foundations.md#the-capstone-hikelog)). Machine Learning Foundations has `ml.capstone`, "frostwatch", after Module 8, and Finance and Markets has `fin.m1.project`, "fundcheck", after Module 1 (both 2026-12-07). The cloud track has none yet: its first capstone is specified after Module 15 and needs real cloud accounts, and Modules 1 to 4 are written.

The content halves of items 2, 3, 4, 5 and 19 were finished on 2026-12-07 (#412 to #428); what each left undone is in the [devlog](../../devlog.md) entry "the content batches of the top-tier plan".

Not on the list, on purpose: grading on the server and a per-learner AI limit. They matter only once the site has more than one learner.

## What the review found

### Learning

1. **No pictures.** No ready lesson has a diagram or an image, and the lesson format has no tag for one. BGP, subnets, vectors, compound growth and neural networks are taught in text and tables. [learning-science.md](../../learning-science.md) names dual coding (words with pictures); nothing delivers it. First widgets, where a picture pays most: a subnet explorer, a vector projection playground, simple against compound growth, gradient descent on a loss surface, a packet's path.
2. **Reviews repeat the same questions.** Every question is fixed. By a third review the learner recalls the answer, not the skill. Estimate questions already store their givens and working, so they're the first to get numbers that change; predict-the-output and code tests follow.
3. **Proofs give too much away.** A build prompt hands over the formula (`ml.la.vectors`, `build-projection`); a visible test description names the edge case that is the whole point (`py.m3.checkpoint`); a build is often the fill-in with new names.
4. **Thin Python and ML lessons.** Mostly a "watch for" list and a video. On 2026-12-06, 23 of the 86 had a puzzle or a question inside the lesson; every cloud and finance lesson does.
5. **Cloud topics are about five hours each.** One Learned flag and one review card stand for five to ten skills.
6. **Wrong code gets "expected X, got Y".** Every exercise has known-wrong solutions named after the mistake they make (`wrong/`), read only by CI. A learner whose result matches one should be shown what that mistake is.
7. **Two tries before the proof,** and no way to ask for another.
8. **No portfolio projects** beyond the checkpoints.
9. **Explain-it-back** never shows a model answer, even after a pass, and its rubrics follow the recap closely.

### Experience

- Practice is one long page with every question showing.
- The map is a list, not a picture of topics and what they rest on.
- A part's time doesn't count its video ("about 10 min" over a 16-minute clip in `py.while-loops`).
- With the server unreachable, Today was empty and the map said "Loading your progress…" for good (item 1).
- Not installable; doesn't open offline.

### Engineering

- **The whole history is fetched again on every page** (`useProgress` keeps it in each page's own state), then replayed on every answer.
- **The first visit downloads about 440 KB (compressed) of content index** for every topic, before anything shows.
- **Python (about 10 MB) starts downloading on every page** from an outside host, and a time-out throws the worker away, so Python loads again.
- **No error reporting,** and nothing that compares what the scheduler predicted with what was remembered.
- **No security headers.**
- **No test runs in a real browser:** the worker, the editor and Python are never run together.
- **Accessibility:** no page titles, no skip link, focus doesn't move on a new page, Tab is captured by the editor with no word on how to leave.

### What's already strong

- Every exercise is proven by a solution that passes and wrong solutions that fail; checks test properties, not one answer.
- The quick questions: typed answers, estimates with named mistakes, confidence before the answer.
- The cloud labs: real containers and networks, faults found from symptoms, fixes that must survive a restart.
- Saving: an outbox on the device, resends that can't duplicate, row-level security, an append-only log.
- The AI proxy: sign-in checked, a monthly cap, every call's cost logged.
