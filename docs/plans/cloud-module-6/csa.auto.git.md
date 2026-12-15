# Writing brief: `csa.auto.git` (topic 65), Git for infrastructure

Design only; nothing here is in the repository. Written 2026-12-15. Sources were fetched as raw pages with `curl` into `sources/` beside this file and read as text (`sources/totext.py` strips HTML; the Git manual pages were read as AsciiDoc from `git/git` on GitHub); each fact says "read as text" or "not read". Lab mechanics marked **tried** ran on 2026-12-15 in Docker Desktop 29.10.1 (kernel 6.18.33.2-microsoft-standard-WSL2) on the owner's PC, in privileged systemd containers started as `labcheck` starts them, from my own images `m6proto-git-*` (all removed at the end). Prototype files are in `prototypes/`: `forge/` (the proposed forge layer of an automation base), one folder per lab (`build-sale-weekend/`, `debug-friday-merge/`, `write-merge-both-ways/`, `fill-keep-it-out/`), `python/` (the Python exercise and a runner), `predict/` (the `predict_shell` candidates and their runner), `contract.py` (a stand-in for `labcheck test`, with the fifth amendment's `# fails:` rule and the "each named check alone" run) and `*-contract.txt` (the runs).

## 1. What the learner will be able to do

1. **Make a change the way a team does**: on a branch, in small commits, seen with `git status` and `git diff` before it is committed, sent as a pull request with a description that says why, changed after review, merged by the team's rule, and released with an annotated tag.
2. **Keep secrets and local state out of history**: write `.gitignore` patterns that mean what they say (anchored, any level, a folder, a re-included file), know that ignoring doesn't untrack, and treat anything that reached the server as leaked.
3. **Merge and resolve conflicts**: read a three-way conflict, keep both sides where both can stand, choose one where the team decided, finish or abort the merge, and know what a fast-forward and a merge commit leave behind.
4. **Review someone else's infrastructure change**: read a pull request's diff against its merge base, judge it by written rules (a CIDR too wide, a secret, a lost line), and approve or request changes saying where.
5. **Read history to find what a merge lost**: `git log --graph`, the two parents of a merge, `A..B` and `A...B`, and the change a merge made against each parent.

**The six-month core**, which the review pool is built around:

- Three places: the working tree, the staging area, the commits. `status` says which file is where; `diff` shows the working tree against the staging area, `diff --staged` the staging area against the last commit.
- A branch is a name for a commit that moves forward as you commit. A merge commit has two parents; a fast-forward makes none. `main..topic` is what `topic` has that `main` doesn't; `main...topic` diffs from the merge base.
- A conflict is two changes to the same lines. Resolve it by writing what both sides meant, `git add` the file, commit. Keep both where both can stand; where only one can, the team's decision wins, not the last person to merge.
- `.gitignore` keeps untracked files untracked; a tracked file needs `git rm --cached`. A secret that reached a shared server is revoked, whatever happens to the commit.
- On a forge, `main` is protected: changes arrive as pull requests, approved by someone else on their last commit, merged by the team's method. A release is an annotated tag on the merge that completes it.

## 2. Prerequisites and terms

**Recommended `prerequisites:`** keep the outline's `[csa.m1.checkpoint, py.m6.checkpoint]` and add `csa.sec.secrets` (Module 4). That topic is the only one that taught Git: repository, commit, `log`, `show`, `clone`, `push`, a bare repository, the `pre-receive` hook, `OLD..NEW`, `git log NEW --not --all`, gitleaks, and "a pushed secret is revoked". This topic builds on all of it and never re-teaches it. (Module order already puts Module 4 first; the explicit prerequisite makes the map honest.)

**What earlier content taught about Git** (searched `content/topics/` on 2026-12-15 for `git add`, `git commit`, `git switch`, `git branch`, `git merge`, `.gitignore`, `git status`, `git diff`):

| Topic | What it gave |
| --- | --- |
| `py.capstone` (brief) | one sentence: "put the folder under version control with Git… and publish it on GitHub". Nothing checked. |
| `csa.linux.shell` | Git Bash as the Windows terminal ("comes with Git for Windows"); no Git commands |
| `csa.sec.authn-authz` | "policy as code… kept in git, reviewed in pull requests" (one sentence, no term) |
| `csa.sec.secrets` | the minimum of Git listed above, defined as `git repository`, `git commit`, `pre-receive hook`, `push protection`, `secret scanner`; labs that read history and write a server hook. Its `write-push-guard` says "make a commit" without teaching `add` or `commit`. |
| `csa.m4.checkpoint` | a leak answered: revoke, a hook, history read with `log -S` |

So `add`, `commit`, `status`, `diff`, branches, merges, conflicts, `.gitignore`, pull requests and tags are all new here, at beginner level. The lesson says so in its first paragraph, and points back to Module 4 for the parts already met.

**Terms this topic defines** (searched every `content/topics/*/glossary.yaml` on 2026-12-15). Taken, and never redefined: `git repository`, `git commit`, `pre-receive hook`, `push protection`, `secret scanner`, `secret` (`csa.sec.secrets`); **`origin`** (`csa.sec.strong-auth`: a web origin), so Git's `origin` is only ever written as code; **`fork`** (`csa.linux.processes`: making a process), so a forge's copy of a repository is "a forked repository" in plain words and no entry; `webhook` (`csa.sec.threat-modeling`). The bare words "tag" (an Azure resource tag in `csa.hw.domain-join`, an image tag in `csa.linux.containers`, both bold but in no glossary) and "branch" and "merge" are too common to own alone, so entries are phrases, as Module 4 did with "git commit":

**working tree**, **staging area** (no alias "index": the SQL topic will want that word), **git branch** (alias branch pointer), **HEAD** (the commit you're on; capitals match only `HEAD`), **fast-forward**, **merge commit**, **merge base**, **merge conflict** (alias conflict marker), **gitignore file** (aliases gitignore, ignore file; never in code), **pull request** (aliases PR, merge request), **branch protection** (alias protected branch), **stale approval**, **squash merge**, **git tag** (aliases annotated tag, lightweight tag), **forge** (aliases code host, git host: GitHub, GitLab, Azure Repos, Forgejo).

**Plain words, no entry:** remote (a sentence: "a named address of another copy; the clone's is called `origin`"), upstream branch, tracking, three-way merge (said inside `merge base`'s lesson paragraph), rebase (named once, left to Module 7), cherry-pick (not mentioned), CODEOWNERS (one sentence, Module 7).

**Left to neighbours:** Git's object model, rebase, bisect, reflog, monorepos, code-review norms as a practice (`csa.se.git`, topic 77); pre-commit hooks as a pipeline step and running checks on every pull request (`csa.auto.ci`, 72: this topic shows the forge's place for them and stops there); YAML's traps (`csa.auto.apis`, 69); Terraform state files (Module 9: one sentence here, "a state file holds secrets and lives outside the repository").

## 3. Skills

| Skill | What it covers |
| --- | --- |
| `commit-a-change` | working tree, staging area, commit; `status` (and `--short`'s codes), `diff`, `diff --staged`, `add`, `restore`, `restore --staged`, `commit -m`; identity; small commits with messages that say why; `fetch`, `push -u`; why `git pull` refuses diverged branches in Git 2.43. **A doing skill: the worked example, the build.** |
| `keep-secrets-out` | `.gitignore` patterns (any level, leading `/`, trailing `/`, `*`, `**`, `!`), the note that ignoring doesn't untrack, `git rm --cached`, `git check-ignore -v`, `.git/info/exclude` as the laptop-only file; a commit made but not pushed can be undone, a push can't; Module 4's "revoke". **The fill-in, the build, the debug.** |
| `merge-and-resolve` | branches, `switch -c`, `log --graph --oneline --all`; fast-forward against merge commit (`--no-ff`); the merge base and the three-way merge; conflict markers, `merge.conflictStyle=diff3`/`zdiff3`; `UU` in `status`; keep both, or choose by the team's decision; `checkout --ours/--theirs` during a merge; `merge --abort`. **The write (also the review lab), the build, the debug.** |
| `review-a-change` | pull requests on a forge; branch protection (required approval, no self-approval, stale approvals dismissed, up to date before merging, rejected reviews block); reading a diff against the merge base (`git diff main...topic`), against written rules; approve or request changes, saying where; merge methods (merge commit, squash, rebase named) and what each leaves; annotated tags for releases. **The build.** |
| `read-history` | `git log --graph`, `HEAD^1`/`HEAD^2` (a merge's parents), `A..B` as a set ("reachable from B, not from A"), `git diff P M` for what a merge changed against one parent, `git show --stat`; finding a lost line. **The Python write exercise, the debug, predict items.** |

Five skills, each taught, practised, proven and with at least two come-back questions (section 9).

## 4. Lesson plan

About 4,100 words in three parts of about 30 minutes each, cut at the `<Check>` items. There is no copyable main reading that covers this (section 6): the lesson's own text carries everything, and the Pro Git book (CC BY-NC-SA 3.0, on the copy list) is brought in as one copied chapter section where it fits best (section 6's resource 0, "Basic Branching and Merging").

**The opening paragraph** says: Module 4 showed you a repository, commits, `log`, `show`, `clone` and `push`, and why a pushed secret can't be called back. This topic is the everyday half: making the commits, working on branches, merging, and getting a change reviewed. Infrastructure is files now (firewall rules, nginx pools, the host list; Module 9's Terraform too), so the way a team changes those files is the way it changes its infrastructure. Every lab runs a real forge, Forgejo, on the lab machine, so you practise pull requests without a GitHub account; what you learn is the same on GitHub, GitLab and Azure Repos.

**Puzzle** (first inside `<Intro>`; 44 words, answer 118):

> `<Puzzle question="Two engineers each add one server to the same pool in the same file, on their own branches, on the same line. Both changes are right. When the second one merges, what does Git do: keep both, keep the newer, or stop and ask?">`
>
> It stops and asks. Git merges line by line against the last version both branches shared, the merge base. Where only one side changed a stretch of lines, it takes that side. Where both changed the same stretch, it can't know whether you want one, the other or both, so it writes both into the file between conflict markers and waits for you. Here the right answer is both servers, which only a person can see. Most bad merges in infrastructure come from answering that question without reading it: keeping "mine" and losing a colleague's server or firewall rule without any error.

**Part 1: the daily loop, and keeping secrets out** (about 1,400 words).

1. **Three places.** The **working tree** (the files you edit), the **staging area** (what the next commit will hold), the commits. `git status` and `--short` (`M` in the right column: changed, not staged; in the left: staged; `A`: new and staged; `??`: untracked). `git diff` and `git diff --staged`. `git add FILE`, `git restore FILE` (throw away an edit), `git restore --staged FILE` (unstage). `git commit -m "..."`, and an identity (`user.name`, `user.email`, set once; the labs set them). Why stage at all: one commit for one reason; `git add -p` named. A message says why, not what (the diff says what). `<Check item="predict-status-short" />` (predict_shell).
2. **Remotes, briefly.** `git clone` made `origin`; `git fetch` brings its new commits without touching your files; `git push -u origin BRANCH` the first time. `git pull` is fetch then merge, and Git 2.43 refuses when your branch and the server's have both moved ("You have divergent branches and need to specify how to reconcile them", fact G9): this topic always fetches and merges as two steps, so you see what arrives. `<Check item="typed-diff-staged" />`.
3. **What must never go in.** In an infrastructure repository: keys and passwords (`deploy.env`, `*.pem`, `*.key`), state files that hold them (Module 9's `terraform.tfstate`, one sentence), logs, a laptop's local settings. The **gitignore file**: one pattern a line; `deploy.env` matches at any level; a leading `/` ties a pattern to the top (`/logs/`); a trailing `/` matches only a folder; `*` stops at `/`, `**` crosses it; `!example.env` takes a file back, but never one inside an ignored folder (fact G2). `git check-ignore -v PATH` says which line matched. `<Check item="mcq-anchored-pattern" />`.
4. **Ignoring doesn't untrack.** A tracked file stays tracked whatever `.gitignore` says ("Files already tracked by Git are not affected", fact G1): `git rm --cached FILE` stops tracking it and leaves it on disk. `.git/info/exclude` ignores on your laptop only, and nobody else's clone sees it. `<Check item="predict-ignore-tracked" />` (predict_shell).
5. **Before and after a push.** A commit not yet pushed is yours: `git commit --amend` rewrites the last one, and the key is out of what you'll send (it's still in your own repository's reflog for a while, one sentence, Module 7's subject). Once pushed, Module 4's rule holds: the server, the forge's pull request page and every clone have it, so revoke and replace. Module 4's scanner as a pre-commit hook and on the server are the two nets; this topic's habit is the first: ignore before you add, and `git status` before every commit.

**Part 2: branches, merges and conflicts** (about 1,400 words).

6. **A branch is a name for a commit.** `git switch -c add-api-22` makes one where you are; each commit moves it forward; **HEAD** is the one you're on. `git log --oneline --graph --all`. `main` doesn't move while you work, which is the point. `<Figure>` 1 here.
7. **Two ways to merge.** If `main` hasn't moved since you branched, a merge just moves `main`'s name forward to your commit: a **fast-forward**, no new commit ("the `HEAD`… is updated to point at the named commit, without creating an extra merge commit", fact G4). If both moved, Git makes a **merge commit** with two parents, from a three-way merge: your side, their side and the **merge base**, the last commit both share. `--no-ff` asks for a merge commit even when a fast-forward would do; forges make one by default (fact F5). `<Check item="mcq-ff-or-merge" />`.
8. **A conflict.** Both sides changed the same lines: `CONFLICT (content): Merge conflict in edge/upstreams.conf`, `UU` in `status --short`, and the file holds both versions between `<<<<<<<`, `=======` and `>>>>>>>` (fact G6). With `merge.conflictStyle=diff3` (or `zdiff3`, Git 2.35+) a `|||||||` section shows the merge base too, which says who changed what: worth setting once. `<Check item="predict-conflict-markers" />` (predict_shell).
9. **Resolving.** Edit the file to what both sides meant; delete every marker; `git add FILE` marks it resolved; `git commit` (the message is written for you). Three cases: **both can stand** (two servers, two firewall rules): keep both, in a sensible order; **only one can** (one rate limit): the team's decision, in the pull request's discussion, decides, and `git checkout --theirs FILE` or `--ours FILE` takes one side whole (during a merge, ours is the branch you're on); **neither is right**: write a third. `git merge --abort` puts everything back as before the merge. After resolving, check for markers (`git diff --check` warns about them, fact G7). `<Check item="mcq-ours-during-merge" />`.
10. **The silent loss.** The dangerous resolution raises no error: "take mine" on a firewall file drops a colleague's rule, and the merge commit looks like every other. Reading a merge afterwards: `git show --stat MERGE`, and `git diff MERGE^2 MERGE -- FILE` shows what the merge did to the incoming side's version. `A..B` (fact G5) as a set: what B has that A doesn't (Module 4's `OLD..NEW` again). `<Check item="predict-two-dots" />` (predict_shell).

`<Resource index={0} />` sits here: Pro Git's "Basic Branching and Merging" (copied, section 6), introduced as "the same ideas with a different story; skim the hotfix example, read 'Basic Merge Conflicts' closely".

**Part 3: review, merge and release on a forge** (about 1,300 words).

11. **Pull requests.** A **forge** keeps the shared repository and adds what Git lacks: accounts, pull requests, reviews, rules. GitHub, GitLab (which says **merge request**), Azure Repos, Bitbucket, and Forgejo, which the labs run. AWS CodeCommit returned to full availability on 24 November 2025 after closing to new customers in July 2024; Google's Cloud Source Repositories closed to new customers on 17 June 2024 and points to Secure Source Manager (facts F7, F8): a sign that most teams use a forge outside their cloud. A **pull request** asks to merge a branch into `main`, with a description, a diff, a discussion and reviews. In the labs: `tea pulls create`, `tea pulls`, `tea pulls approve`, `tea pulls reject N "why"`, `tea pulls merge --style merge N` (tea is Gitea's command-line client; GitHub's is `gh pr ...`, one line).
12. **Branch protection.** The rules that make `main` safe (fact F3, F4): nobody pushes to it; a pull request needs an approval from someone other than its author; a new commit dismisses earlier approvals (a **stale approval**: GitHub's words, "the approving review is dismissed as stale", fact F4); the branch must be up to date with `main` before merging; a request for changes blocks. In the lab a push to `main` comes back `! [remote rejected] main -> main (pre-receive hook declined)`, Module 4's hook kind, written by the forge. `<Check item="mcq-stale-approval" />`.
13. **Reviewing an infrastructure change.** Read the change against the merge base, `git diff main...topic` ("equivalent to `git diff $(git merge-base A B) B`", fact G5), so you see only what the branch did, not what `main` did since. What to look for, in order: a secret; a rule wider than written (a `/8` where the rule says the office's `/24`, Module 3's CIDR); something deleted; what else shares the file (blast radius); whether the description says why. Say where: the file and the line. Approve only what you've read.
14. **Merge methods.** Merge commit (the branch's commits stay; `git log --first-parent main` lists one merge per pull request; `git revert -m 1` undoes a whole pull request), squash merge (one new commit on `main`, the branch's commits lost; GitHub's caution, fact F5), rebase (named; Module 7). The team picks one and writes it down; the labs' team merges with merge commits.
15. **Tags.** A **git tag** names a commit for good. Annotated (`git tag -a v2.4.0 -m "..."`: tagger, date, message; "meant for release", fact G8) or lightweight (`git tag v2.4.0`: a bare name). Tags aren't pushed by `git push`: `git push origin v2.4.0`. A deploy that names a tag deploys exactly what was reviewed. `<Check item="typed-annotated-tag" />`.

`<Story>` here (after idea 15). `<Figure>` 2 after idea 12.

**`<Recap>`:** five bullets, the six-month core of section 1.

**`<Check>` items** (eight, placed as above): `predict-status-short`, `typed-diff-staged`, `mcq-anchored-pattern`, `predict-ignore-tracked`, `mcq-ff-or-merge`, `predict-conflict-markers`, `mcq-ours-during-merge`, `predict-two-dots`, `mcq-stale-approval`, `typed-annotated-tag`: ten listed; the writer keeps eight, moving `predict-two-dots` and `typed-annotated-tag` to the ladder if a part runs long. Each placed item uses its own story and numbers, never the paragraph's example (servers `.22`/`.23` in the paragraph; the placed conflict uses a rate limit; the placed status item a host list).

**`<Story>`: "GitHub replaces its own SSH key, 2023"**, `source="https://github.blog/news-insights/company-news/we-updated-our-rsa-ssh-host-key/"`, `sourceTitle="We updated our RSA SSH host key"`, `license="linked, not copied"`. Read as text on 2026-12-15 (fact S1). In our words, at most 200: in the week of 23 March 2023 GitHub found that the private half of the RSA key that proves "this really is github.com" to every `git` over SSH had been briefly exposed in a public GitHub repository, by what it believed was an accidental publishing; nothing showed it had been abused. GitHub replaced the key at about 05:00 UTC on 24 March. Every user who connected over SSH with RSA then saw "WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!" and had to remove the old key from `known_hosts`, and GitHub Actions workflows that used `actions/checkout` with an `ssh-key` could fail until updated. The lesson: even the company that runs the largest forge treated a key that was public briefly as gone, and replacing it cost every one of its users a step; the cheap defence is the ignore file and the check before the push. **Don't add** how the key got into the repository, whose repository, or how long it was there: the post says none of it.

**`<Figure>` ideas** (both new; `web/src/figures/` has nothing for Git, checked 2026-12-15 by listing the folder):

1. **`git-branches`** (a drawing): commits as circles left to right; `main` and `add-api-22` as labels on two commits; then the same after Kit's merge (main moved) and after the learner's merge of `main` into the branch (a commit with two arrows back); the merge base ringed. Pictures ideas 6, 7 and 10. 390 px: at most seven circles a row, labels 12 px or more.
2. **`pull-request-gate`** (a drawing): a branch's commits, a pull request box with three gates (approval by someone else, approval on the last commit, up to date with `main`), and `main` behind them; a push straight to `main` bouncing off. Pictures idea 12.

## 5. Verified facts

All read on 2026-12-15 as text unless marked. "G" = Git, "F" = forges, "T" = tools in the lab, "S" = the story.

| # | Claim | Source |
| --- | --- | --- |
| G1 | gitignore: "Files already tracked by Git are not affected"; "To stop tracking a file that is currently tracked, use 'git rm --cached'". | https://raw.githubusercontent.com/git/git/master/Documentation/gitignore.adoc |
| G2 | gitignore: a separator "at the beginning or middle… the pattern is relative to the directory level of the particular `.gitignore` file"; otherwise "may also match at any level"; a separator at the end matches "only directories"; `!` re-includes, but "It is not possible to re-include a file if a parent directory of that file is excluded"; `*` "matches anything except a slash"; `**/` and `/**` as written. | same |
| G3 | Git 3.0 will make `main` the default branch in new repositories and SHA-256 the default object format ("BreakingChanges"). Git 2.98.0-rc2 was tagged 2026-12-14; its release notes call 2.98 "the antepenultimate release to prepare for the long anticipated Git 3.0". Latest stable: 2.56.1. | https://raw.githubusercontent.com/git/git/master/Documentation/BreakingChanges.adoc ; …/RelNotes/2.98.0.adoc ; `gh api repos/git/git/tags` |
| G4 | git-merge, "FAST-FORWARD MERGE": the `HEAD` "is updated to point at the named commit, without creating an extra merge commit… This behavior can be suppressed with the `--no-ff` option." `--abort` "will abort the merge process and try to reconstruct the pre-merge state". | https://raw.githubusercontent.com/git/git/master/Documentation/git-merge.adoc |
| G5 | git-diff: "`git diff A...B` is equivalent to `git diff $(git merge-base A B) B`" ("the changes on the branch containing and up to the second commit, starting at a common ancestor of both"). `A..B` in `git log` lists commits reachable from B and not from A: **tried** (`predict/`), not quoted from `gitrevisions`. | https://raw.githubusercontent.com/git/git/master/Documentation/git-diff.adoc |
| G6 | `merge.conflictStyle`: default "merge" shows `<<<<<<<`, one side, `=======`, the other, `>>>>>>>`; "diff3" adds `|||||||` and the original text; "zdiff3" also trims matching lines. zdiff3 arrived in Git 2.35 (release notes not read; the config page doesn't date it). | https://raw.githubusercontent.com/git/git/master/Documentation/config/merge.adoc |
| G7 | `git diff --check` warns about leftover conflict markers: **not read** in the manual today; the writer reads `diff-options.adoc` and tries it in the lab image. | not read |
| G8 | git-tag: annotated tags "contain a creation date, the tagger name and e-mail, a tagging message"; "Annotated tags are meant for release while lightweight tags are meant for private or temporary object labels". `git cat-file -t` prints `tag` for an annotated tag, `commit` for a lightweight one: **tried**. | https://raw.githubusercontent.com/git/git/master/Documentation/git-tag.adoc |
| G9 | **Tried in Git 2.43.0:** `git pull` with both sides moved and no `pull.rebase` setting refuses with "hint: You have divergent branches and need to specify how to reconcile them." and lists `pull.rebase false`, `pull.rebase true`, `pull.ff only`. | `prototypes/predict/` session, 2026-12-15 |
| G10 | **Versions in play:** Ubuntu 24.04's git is `1:2.43.0-1ubuntu7.5` (the labs); Ubuntu 26.04's is 2.53.0 (`resolute`; GitHub's runner may carry a newer one from its own sources: not read); the owner's Git for Windows is 2.54.0. Merge output reads "Merge made by the 'ort' strategy." in 2.43 and 2.54 alike: **tried**. Launchpad's API read as JSON. | https://api.launchpad.net/1.0/ubuntu/+archive/primary?ws.op=getPublishedSources&source_name=git&exact_match=true&status=Published |
| G11 | **Tried:** the nine `predict_shell` candidates in `prototypes/predict/items.py` print the same in Git 2.43.0 (lab image) and Git for Windows 2.54.0 under the validator's environment, except abbreviated hashes, which change with the clock; items that print a hash are not used. Git for Windows's system config sets `core.autocrlf`, which would print a warning to stderr: every item starts `export GIT_CONFIG_NOSYSTEM=1` with a fixed author. | `prototypes/predict/predict-git-*.txt` |
| F1 | Forgejo 15.0.12, released 2026-11-18, is the long-term-support line ("LTS release supported until 15 July 2027"); 17.0.3 (2026-12-10) is the newest stable. Binary `forgejo-15.0.12-linux-amd64.xz`, 35,738,064 bytes, sha256 `5919d4558a09dab76cae90156aefe09dadbb2d8705324f21df394ca277c925a1` (the release's `.sha256` file; matched my download). Uncompressed 117 MB. | https://codeberg.org/api/v1/repos/forgejo/forgejo/releases ; https://forgejo.org/releases/ |
| F2 | Forgejo's licence: `LICENSE` is the GNU GPL v3; "Forgejo v9.0 is the first version to be released under a copyleft license"; most of the code stays MIT, files move to GPL v3+ over time. | https://codeberg.org/forgejo/forgejo/raw/branch/forgejo/LICENSE ; https://forgejo.org/2024-10-release-v9-0/ |
| F3 | Forgejo: "Protected branches enforce restrictions such as force pushing or merging unless a given number of approvals are obtained on a pull request." The API's protection carries `enable_push`, `required_approvals`, `dismiss_stale_approvals`, `block_on_rejected_reviews`, `block_on_outdated_branch` (read from the running server's API). **Tried:** a push to protected `main` is refused `(pre-receive hook declined)`; `tea pulls approve` on one's own pull request answers "approve your own pull is not allowed"; a merge before approval is refused; a new commit dismisses an approval; an out-of-date branch can't be merged. | https://forgejo.org/docs/v15.0/user/protection/ ; prototype |
| F4 | GitHub, protected branches: with "dismiss stale pull request approvals", if the diff changes after approval "the approving review is dismissed as stale, and the pull request cannot be merged until someone approves the work again"; "Require branches to be up to date before merging" belongs to required status checks ("Strict"). Read as text (the docs repository's Markdown). | https://raw.githubusercontent.com/github/docs/main/content/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches.md |
| F5 | GitHub, merge methods: "The default merge method creates a merge commit"; squashing's disadvantages: "You lose information about when specific changes were originally made and who authored the squashed commits", and a long-running branch squashed repeatedly gives repeated conflicts. | …/configuring-pull-request-merges/about-merge-methods-on-github.md (same repository) |
| F6 | GitHub, CODEOWNERS: "Order is important; the last matching pattern takes the most precedence." (One sentence in the lesson; Module 7.) | …/customizing-your-repository/about-code-owners.md |
| F7 | AWS: "On November 24th, 2025 we announced that CodeCommit is returning to full General Availability, effective immediately." | https://aws.amazon.com/blogs/devops/how-to-migrate-your-aws-codecommit-repository-to-another-git-provider/ |
| F8 | Google: "Effective June 17, 2024, Cloud Source Repositories isn't available to new customers… Secure Source Manager is a regionally deployed, single tenant, managed source code repository". | https://cloud.google.com/source-repositories/docs |
| F9 | Forgejo's AGit flow: `git push origin HEAD:refs/for/main -o topic="..."` opens a pull request with plain Git. Read; **not tried**. | https://forgejo.org/docs/v15.0/user/agit-support/ |
| T1 | tea 0.16.0 (2026-09-10), Gitea's CLI, MIT ("Copyright (c) 2016 The Gitea Authors", MIT text). `tea-0.16.0-linux-amd64.xz` sha256 `92e0c966c98be0c6ca4c80b1912d08ff7887c7cb55e123542fa541842d875149` (matched). 29 MB uncompressed. **Tried against Forgejo 15:** `pulls create`, `pulls` (list and one), `pulls N --comments` (shows Rowan's comment; review bodies are not shown, only "APPROVED by @rowan" lines), `pulls edit N --description`, `pulls approve`, `pulls reject N "reason"`, `pulls merge --style merge|squash N`, `pulls list --output simple --fields index,head`. `tea pulls review` is an interactive screen: not tried. | https://gitea.com/api/v1/repos/gitea/tea/releases ; https://gitea.com/gitea/tea/raw/branch/main/LICENSE |
| T2 | forgejo-cli (`fj`) 0.7.0, 2026-10-16, exists as Forgejo's own client; licence not read; not tried. | https://codeberg.org/api/v1/repos/forgejo-contrib/forgejo-cli/releases |
| T3 | **Tried:** Forgejo 15.0.12 under systemd with `Type=notify` (the binary handles `NOTIFY_SOCKET`): boot finishes when the forge answers; a fresh lab is ready about 6.5 s after `docker run`; the whole machine uses about 130 MiB. With `REQUIRE_SIGNIN_VIEW = true`, `/api/v1/version` needs a token; `/api/healthz` doesn't. | prototype |
| T4 | **Tried:** the forge's push handling is asynchronous: an approval posted the moment a branch is pushed can be dismissed a second later as stale. The seed waits for the pull request's head to match and re-approves; Rowan re-reviews when its review on the current head is dismissed; the solution's waits are loops with a 90 s cap. | prototype |
| T5 | **Tried:** root running `git clone` of the forge's repository is refused ("detected dubious ownership"), even with `safe.directory=*` in `GIT_CONFIG_*`; reading it in place (`git --git-dir=... show/rev-list/archive/cat-file`) works. Checks read the server's tree with `git archive BRANCH | tar -x` into a temporary folder. | prototype |
| S1 | GitHub, "We updated our RSA SSH host key" (Mike Hanley, 23 March 2023): replaced "At approximately 05:00 UTC on March 24, out of an abundance of caution"; "GitHub.com's RSA SSH private key was briefly exposed in a public GitHub repository"; "what we believe to be an inadvertent publishing of private information. We have no reason to believe that the exposed key was abused"; the `REMOTE HOST IDENTIFICATION HAS CHANGED` warning; "GitHub Actions users may see failed workflow runs if they are using actions/checkout with the ssh-key option". | https://github.blog/news-insights/company-news/we-updated-our-rsa-ssh-host-key/ |

## 6. Resources

| # | Title | URL | Type | Licence (read on the page) | Minutes | Skills | Checked |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 (main) | Pro Git, 2nd edition, 3.2 "Git Branching: Basic Branching and Merging" | https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging | reading | **CC BY-NC-SA 3.0** per the book's front page as I know it: **not read today**; the writer reads the licence on git-scm.com before importing, and adds `git-scm.com` to `tools/import_reading.py`'s `SITES` (a site it hasn't met). | 12 (about 1,500 words) | merge-and-resolve | not fetched |
| 1 | Pro Git, 2.2 "Recording Changes to the Repository", optional | https://git-scm.com/book/en/v2/Git-Basics-Recording-Changes-to-the-Repository | reading | as above; linked | 15 | commit-a-change, keep-secrets-out | not fetched |
| 2 | gitignore manual page, optional | https://git-scm.com/docs/gitignore | reference | Git's documentation, GPL v2 (Git's licence; the page's own notice not read) | 8 | keep-secrets-out | read as AsciiDoc |
| 3 | GitHub Docs, "About protected branches", optional | https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches | reading | the docs repository's content is CC BY 4.0 (its `LICENSE` not read today: the writer reads it); linked | 10 | review-a-change | read as Markdown |
| 4 | GitHub blog, "We updated our RSA SSH host key" (the story's source) | as S1 | post | © GitHub; linked | 2 | keep-secrets-out | read as text |

No video is assigned (none opened). If the writer finds Pro Git's licence is not on the copy list, the lesson's own text already carries every item and resource 0 becomes `optional: true`.

## 7. Practice ladder

**All five labs** start `FROM lab-base-auto` (section 10) with `lab: { init: systemd, restart_trial: true }`. The machine is the learner's laptop and the team's forge in one: Forgejo 15.0.12 at `http://git.shop.test:3000` (a boot unit adds the name to `/etc/hosts`), the organisation `shop` with one repository, `infra`, and three accounts: `learner` (you; no `sudo`), `rowan` (the reviewer, a small service of ours) and `kit` (a colleague, scenery). Your clone is `~/infra`, your identity and token are set (`~/.git-credentials`, `~/.config/tea/config.yml`), `tea` is installed. Every prompt says once: the forge, Rowan and Kit are the lab's; Forgejo and `tea` are real software, and the same steps on GitHub are `gh pr create`, `gh pr review`, `gh pr merge`.

**The repository's story:** the shop's `infra` repository holds `edge/upstreams.conf` (nginx's pool, Module 3), `edge/limits.conf` (rate limits, Module 5), `network/firewall.nft` (nftables, Modules 3 and 4), `hosts/inventory.ini`, `example.env`, `CONTRIBUTING.md` (the team's rules) and `.gitignore`. Machines are `10.0.5.x`; the office is `10.0.9.0/24`; the partner's health checker is `203.0.113.7` (a documentation address).

### 7.1 `example-follow-a-change` (worked example), 25 minutes, skills `commit-a-change`, `review-a-change`

Not prototyped as its own lab; every step it uses ran in the build's solution (**mechanics tried**). Steps, each with its command and what it prints: (1) `git status`, `git log --oneline --graph`; (2) `git switch -c add-office-ssh-alias`, edit `hosts/inventory.ini` with `nano`, `git diff`, `git add`, `git diff --staged`, `git commit -m`; (3) `git push origin main` (refused: protection), then `git push -u origin BRANCH`; (4) `tea pulls create` with an empty description: Rowan requests changes and comments "Please say in the description what this changes and why." (`tea pulls N --comments`); (5) `tea pulls edit N --description "..."`: Rowan approves; (6) `tea pulls approve N` on your own (refused: "approve your own pull is not allowed"); (7) `tea pulls merge --style merge N`; `git switch main`, `git fetch`, `git merge origin/main` (a fast-forward on the laptop; the server made a merge commit: `log --graph`); (8) `git tag -a v1.1.0 -m "..."`, `git push origin v1.1.0`, `git cat-file -t v1.1.0`. Checks: `merged-by-you` (a merge commit of your approved pull request on `main`), `tag-annotated` (on that merge). Wrong fix: `lightweight-tag.sh`. Contract estimate: under 2 minutes (the build's solution runs in 14 s).

### 7.2 Recall items

| Id | Kind | Skill | The idea | Answer | Mistakes (with `why`) |
| --- | --- | --- | --- | --- | --- |
| `predict-status-short` (placed) | predict_shell | commit-a-change | `hosts.ini` tracked and edited, `notes.txt` new and added, `draft.txt` untracked; `git status --short` | ` M hosts.ini` / `A  notes.txt` / `?? draft.txt` (pattern tried as `status-short`) | – |
| `typed-diff-staged` (placed) | typed, command | commit-a-change | "You've added two files. Type the command that shows exactly what the next commit will hold, line by line." | `git diff --staged`; also `git diff --cached` | `git diff` ("shows what you haven't added yet"); `git status` ("names the files, not the lines") |
| `mcq-restore-or-unstage` | mcq | commit-a-change | You `git add`ed `limits.conf` by mistake and want to keep your edit but not commit it | `git restore --staged limits.conf` | `git restore limits.conf` (throws the edit away); `git rm limits.conf` (deletes it); `git commit --amend` (changes the last commit) |
| `mcq-pull-refused` | mcq | commit-a-change | `git pull` prints "You have divergent branches…" | both your branch and the server's have new commits; fetch, then merge | "the server rejected your push"; "you have uncommitted changes"; "the branch was deleted on the server" |
| `mcq-anchored-pattern` (placed) | mcq | keep-secrets-out | which pattern ignores `cache/` at the top but not `edge/cache/` | `/cache/` | `cache/` (any level); `cache` (files too, any level); `**/cache/` (any level) |
| `predict-ignore-tracked` (placed) | predict_shell | keep-secrets-out | `app.log` committed, then `*.log` added to `.gitignore`, then edited | ` M app.log` / `?? .gitignore` (tried as `ignore-tracked`) | – |
| `predict-check-ignore` | predict_shell | keep-secrets-out | `.gitignore` `*.env`, `!example.env`, `logs/`; `git check-ignore -v` on three paths | the three `source:line:pattern<TAB>path` lines and `exit 0` (tried) | – |
| `typed-rm-cached` | typed, command | keep-secrets-out | "`backup.sql` is tracked and now listed in `.gitignore`. Type the command that stops Git tracking it and keeps it on your disk." | `git rm --cached backup.sql` | `git rm backup.sql` ("deletes your copy too"); `git restore backup.sql` |
| `mcq-reinclude` | mcq | keep-secrets-out | `secrets/` then `!secrets/example.env`: is the example tracked? | no: a file can't be re-included under an excluded folder (G2) | yes, the later line wins; yes, `!` always wins; only with `git add -f` (true but not the question: write the wrong choice as "yes, Git reads the file top to bottom and the last match wins") |
| `mcq-pushed-then-amended` | mcq | keep-secrets-out | a key committed and pushed to a branch, then removed with `--amend` and force-pushed | revoke the key: the server and anyone who fetched have had it | "safe: the commit no longer exists"; "safe if no pull request was opened"; "run gitleaks on main" |
| `mcq-ff-or-merge` (placed) | mcq | merge-and-resolve | main unchanged since the branch; `git merge topic` | fast-forward, no new commit | a merge commit with two parents; a conflict; a squashed commit |
| `predict-conflict-markers` (placed) | predict_shell | merge-and-resolve | two branches change `rate=` on the same line, `merge.conflictStyle=diff3`; `cat` after the merge | the five-part block with `|||||||` (tried as `diff3`, **hash in the `|||||||` line**: the writer sets fixed dates or prints with `sed 's/ [0-9a-f]*$//'`) | – |
| `predict-conflict-output` | predict_shell | merge-and-resolve | `git merge add-22 2>&1; cat upstreams.conf` | `Auto-merging…`, `CONFLICT (content)…`, `Automatic merge failed…`, the file with markers (tried as `conflict`) | – |
| `mcq-ours-during-merge` (placed) | mcq | merge-and-resolve | on `sale-prep`, merging `origin/main`; `git checkout --theirs limits.conf` keeps whose? | `origin/main`'s | `sale-prep`'s; the merge base's; whoever committed last |
| `typed-merge-abort` | typed, command | merge-and-resolve | "Halfway through a merge with three conflicts you want everything back as it was. Type the command." | `git merge --abort` | `git reset --hard` ("also works here, and throws away uncommitted work outside the merge too": a mistake with a gentle `why`) |
| `predict-graph-no-ff` | predict_shell | merge-and-resolve | `--no-ff` merge then `git log --graph --format=%s` | the four-line graph (tried as `ff-noff`; trailing spaces in `|\  ` must be kept exactly) | – |
| `predict-two-dots` (placed) | predict_shell | read-history | `git log --format=%s main..feature`, then `feature..main` | `feature 2`, `feature 1`, `---`, `main moved` (tried) | – |
| `mcq-three-dots` | mcq | read-history | which command shows only what a pull request's branch changed | `git diff main...topic` | `git diff main..topic` (main's new work shows reversed); `git diff topic`; `git log main..topic` (commits, not the diff) |
| `typed-second-parent` | typed, text | read-history | "In `git show M^2`, which side of merge M is `M^2`: the branch you were on, or the one you merged in?" | `the one merged in` (answers: `merged in`, `the merged branch`, `theirs`) | `the branch you were on` |
| `mcq-stale-approval` (placed) | mcq | review-a-change | Rowan approved, you pushed one more commit, the merge button is refused | the approval was on the old commit and is dismissed | Rowan revoked it; the forge needs two approvals now; your push failed |
| `mcq-review-first` | mcq | review-a-change | in a firewall pull request, which line to question first against "SSH only from the office, 10.0.9.0/24" | `ip saddr 10.0.0.0/8 tcp dport 22 accept` | `ip saddr 10.0.9.0/24 tcp dport 22 accept`; `tcp dport 443 accept`; `ct state established,related accept` |
| `mcq-squash-cost` | mcq | review-a-change | what a squash merge loses | the branch's own commits, their authors and times, on `main` | the review history; the diff; the ability to revert |
| `typed-annotated-tag` (placed) | typed, command | review-a-change | "Type the command that makes an annotated tag `v3.0.0` with the message `Cutover`." | `git tag -a v3.0.0 -m "Cutover"` (also `-m` first, `--annotate`) | `git tag v3.0.0` ("a lightweight tag: no tagger, no message") |
| `mcq-tag-not-pushed` | mcq | review-a-change | `git push` ran, the tag isn't on the server | `git push` doesn't send tags; push the tag by name | tags need the admin; tags are local only; the forge rejected it silently |

Every `predict_shell` item starts with the same two lines (an identity and `GIT_CONFIG_NOSYSTEM=1`, fact G11), which its prompt says to skip; none prints a hash or a date. Choices are drafted to the content guide's length rules; the writer measures them.

### 7.3 `write-what-the-pr-brings` (Python write exercise), 20 minutes, skill `read-history`

**Why Python:** the idea (a range is a set of commits reachable from one end and not the other, through both parents of every merge) is a graph walk that the browser can test in milliseconds; no Git is needed. Pure Python, no packages, runs in Pyodide; **tried in CPython 3.12** (`prototypes/python/run.py`, which stands in for `checks.function`).

Prompt (draft): "A history is a dictionary: each commit's name maps to the list of its parents' names (none for the first commit, two for a merge commit). Write `brings(parents, base, head)`, which returns, sorted, every commit `git log base..head` would list: those you can reach from `head` by following parents, and can't reach from `base`. `brings({"a": [], "b": ["a"], "c": ["b"]}, "a", "c")` returns `["b", "c"]`." Hints: walk with a list of commits still to visit; a merge commit has two parents and both are followed; work out everything reachable from `base` first.

Tests (`prototypes/python/write-what-the-pr-brings/test_exercise.py`): a straight line; main moved on (a fork); nothing new (`base == head`, and `head` behind `base`); a branch that merged `main` in (second parents); a base that reached commits through a merge. Known-wrong solutions, each failing at least two tests (**tried**): `first-parent-only.py` (fails the two merge tests), `walk-back-to-base.py` (stops at `base` itself: fails when `base` isn't on the path), `head-left-out.py`, `base-only.py` (removes `base` but not its ancestors). `wrong/feedback.yaml` for the first two.

### 7.4 `fill-keep-it-out` (fill-in lab), 20 minutes, skill `keep-secrets-out`

**Tried, contract holds** (`fill-contract.txt`, after the fixes in section 11). Scenery (`prototypes/fill-keep-it-out/seed.sh`): `main` tracks `logs/app.log` (committed by mistake on day one), `example.env`, `tls/shop.crt`, `edge/logs/rotate.conf`; the clone also holds an untracked `deploy.env` and `edge/deploy.env` (a key), `tls/shop.key`, `logs/2026/12.log`. `~/infra/.gitignore` has three comment lines each followed by `____`:

```
# 1. The deploy key's file, deploy.env, in whatever folder it sits:
____
# 2. The private keys in tls/ (each ends .key); tls/shop.crt stays tracked:
____
# 3. The logs folder at the top of the repository. edge/logs/ holds
#    configuration and stays tracked:
____
```

Prompt: replace each `____` with one pattern; stop tracking what the file now ignores, keeping your laptop's copy; commit on a branch `keep-it-out` and push it (no pull request in this lab). Answers: `deploy.env`, `tls/*.key`, `/logs/`, then `git rm -r --cached logs`.

| Check | Reads | Refuses |
| --- | --- | --- |
| `ignores` | the branch's tree from the server (`git archive`), then `git check-ignore --no-index` with no global excludes on 5 paths that must be ignored (incl. `edge/deploy.env`, `logs/2026/12.log`) and 4 that mustn't (`tls/shop.crt`, `edge/logs/rotate.conf`, `example.env`, `edge/upstreams.conf`); no line that is only `____` (the file's own comment says `____`) | `logs-anywhere.sh` (`logs/`), `whole-tls-folder.sh` (`tls/`), `top-level-key-only.sh` (`/deploy.env`) |
| `tracked` | the branch's file list, every object the server has, and that `~/infra/logs/app.log` still exists | `ignored-but-tracked.sh` (no `rm --cached`), `log-deleted.sh` (`git rm` without `--cached`), `added-everything-first.sh` (`git add -A` before the ignore: the key reaches the server) |

The check descriptions never say a pattern ("ignores exactly what its comments describe, in every folder they name"). Shortcut attacks: editing `.git/info/exclude` instead passes nothing (the check reads the server); pushing to `main` is refused in the other labs but allowed here, and the check reads only `keep-it-out`; a learner who deletes `logs/app.log` and recreates it passes (a harmless cheat, recorded).

### 7.5 `write-merge-both-ways` (write lab; also the review lab), 20 minutes, skill `merge-and-resolve`

**Tried, contract holds** (`write-contract.txt`). Scenery: `~/infra` is on `sale-prep` (the learner's own, pushed: api 22, `rate=30r/s`, the partner's `8443` rule) in the middle of `git merge origin/main` (Kit's: api 23, `rate=40r/s`, the monitoring box's `9100` rule), with three files conflicted. `~/notes/limits.txt`: "Kit's 40 a second stands for the sale. Sam's 30 was worked out before api 22 and 23 joined the pool." `main` is not protected in this lab (no forge rules in play); Rowan and Kit don't run.

Prompt (draft): "You were merging `main` into your branch `sale-prep` when you were called away. Finish the merge so that `sale-prep` holds everything both sides meant, decide the one file where only one side can stand by `~/notes/limits.txt`, and push `sale-prep`. Don't start the merge again: finish this one." What the learner does: `git status`, read each conflict (`git diff`), write the pool with four servers, the firewall with both rules, take `--theirs` for the limit, `git add`, `git commit`, `git push`.

| Check | Reads | Refuses |
| --- | --- | --- |
| `merge-shape` | the server's `sale-prep` tip: its parents are exactly the two commits the seed recorded (root-only `/etc/lab/write.json`) | `aborted-and-redone.sh` (abort, redo by hand, an ordinary commit), `not-pushed.sh` |
| `resolved` | that tip's tree: the pool's four servers, the firewall's ten lines as a set and a count (order of the two new rules is free), `rate=40r/s` alone, no marker in any file | `kept-30.sh`, `ours-everywhere.sh` (`checkout --ours .`), `markers-left.sh`, `one-rule-lost.sh` |

Folded to two checks: every wrong fix of a file's content is refused by `resolved`, so one fresh container serves them all. Shortcut attacks: a learner can't edit `write.json` (root, mode 600, no `sudo`); a rebase (not taught) makes no merge commit and fails `merge-shape`, which the prompt's "finish this one" covers.

### 7.6 Ladder order for `topic.yaml`

`example-follow-a-change`, `predict-status-short`, `typed-diff-staged`, `mcq-restore-or-unstage`, `mcq-pull-refused`, `mcq-anchored-pattern`, `predict-ignore-tracked`, `predict-check-ignore`, `typed-rm-cached`, `fill-keep-it-out`, `mcq-ff-or-merge`, `predict-conflict-output`, `predict-conflict-markers`, `mcq-ours-during-merge`, `typed-merge-abort`, `write-merge-both-ways`, `predict-two-dots`, `mcq-three-dots`, `write-what-the-pr-brings`, `mcq-stale-approval`, `mcq-review-first`, `mcq-squash-cost`, `typed-annotated-tag`.

## 8. Proofs

### 8.1 Build: `build-sale-weekend` (lab), 50 minutes, skills `review-a-change`, `merge-and-resolve`, `keep-secrets-out`, `commit-a-change`

**Tried, contract holds, twice** (`prototypes/build-sale-weekend/`, `build-contract.txt`, `build-contract-run2.txt`): pristine fails all five; the solution passes, again after a restart, and each named check passes alone on a fresh solved lab; each of the nine wrong fixes is refused by the check it names.

**Scenery.** `main` has one commit (Kit's, 1 December). Kit has three open pull requests: **#1** "Let the monitoring box in over SSH" (adds `ip saddr 10.0.0.0/8 tcp dport 22 accept` to `network/firewall.nft` and a `[monitoring]` group to `hosts/inventory.ini`; breaks rule 3), **#2** "Add api 23 to the pool" (adds `server 10.0.5.23:8000;` after `.21`, and `api3.shop.test` to the inventory; Rowan has approved it), **#3** "Write the sale runbook" (adds `docs/sale-runbook.md`; fine). `~/infra/deploy.env` holds the live deploy key (built from pieces in the seed, `/etc/lab/deploy.key` root-only); `.gitignore` holds only `logs/`. Rowan reviews every pull request by `learner` into `main` within a second or two: changes requested with a comment when the description is empty or an added line matches the lab's refusals (`0.0.0.0/0` or `10.0.0.0/8`), approved otherwise; it never reviews Kit's. **Kit merges #2 as soon as the learner has a pull request open** (a colleague finishing first), so the learner's pull request goes out of date and conflicts.

**Prompt (draft).** "The sale starts tomorrow. Read `CONTRIBUTING.md`: those are the team's rules, and every one of them counts here.

1. Kit has open pull requests waiting for a second pair of eyes. Review each one that Rowan hasn't: approve what meets the rules; request changes on what doesn't, and say in your review which file the problem is in.
2. Add the new API server, `10.0.5.22`, to the pool in `edge/upstreams.conf`. Your laptop's `deploy.env` holds the live deploy key: it must never reach the server, and a fresh clone of `main` must keep it out for everyone.
3. Get your change onto `main` the way the rules say. Other people are merging today too.
4. Release the result as `v2.4.0`.

Use `tea` for the forge (`tea pulls --help`) and Git for everything else. You can't push to `main`, approve your own pull request, or merge before Rowan approves: the forge enforces that, as GitHub does."

(The prompt names no command for any step and says nothing about the conflict; "other people are merging today too" is the only warning, as at work.)

**Solution** (`solution.sh`, 14 s applied): diff #1 and #3 against the merge base; `tea pulls reject 1 "network/firewall.nft opens SSH to 10.0.0.0/8…"`, `tea pulls approve 3`; branch, edit, `echo deploy.env >> .gitignore`, add the two files by name, commit, push, `tea pulls create` with a description; wait for `main` to move; `git fetch`, `git merge origin/main` (conflict), write the four-server pool, `git add`, `git commit`, push; wait for Rowan's approval on the new commit; `tea pulls merge --style merge`; `git switch main`, `git pull`, `git tag -a v2.4.0 -m ...`, `git push origin v2.4.0`.

**Checks** (`salecheck.py`, run as root; reads the forge's API with the admin token and the server's repository; each prints `ok` or one fixed sentence that names the end state, never the part that's wrong):

| Check | What must be true | The shortcut it refuses (wrong fix) |
| --- | --- | --- |
| `review-verdicts` | your latest undismissed review of #1 requests changes and its text names `firewall.nft`; your latest of #3 approves; #1 isn't merged | approving the bad one, rejecting the good one (`verdicts-swapped.sh`); a reason that names no file (`reason-without-file.sh`) |
| `change-on-main` | `main`'s pool is exactly `.20 .21 .22 .23`, and no file on `main` holds a conflict marker | keeping only your side (`kept-mine-only.sh`); committing the markers (`markers-committed.sh`) |
| `through-review` | every commit on `main`'s first-parent line since the seed has two parents (no squash, no push); your merged pull request has a description, an undismissed, unstale approval by Rowan on its final head, and its merge commit's committer is you | a squash merge (`squashed.sh`) |
| `key-never-sent` | the key is in no object the server holds (`cat-file --batch-all-objects`, so a commit removed later, a deleted branch and a pull request's old head all count), and `git check-ignore` on `main`'s tree ignores `deploy.env` | `git add -A` then removing it in the next commit (`key-added-then-removed.sh`); ignoring it in `.git/info/exclude` only (`excluded-on-laptop-only.sh`) |
| `tag-release` | `v2.4.0` is a tag object (`cat-file -t` = `tag`) whose commit is your pull request's merge commit | a lightweight tag (`lightweight-tag.sh`); the tag on your branch's last commit (`tag-on-branch.sh`) |

**What the forge refuses by itself** (so no wrong fix is needed; each **tried**): a push to `main`, an approval of your own pull request, a merge before approval or with a stale approval, a merge of an out-of-date branch. **What the learner can't reach:** the admin token, Rowan's rules and token, the seed's records (all root, mode 600; the base has no `sudo`), the forge's files (owner `git`, mode 750). **Cheats left open, recorded:** a learner who reads Kit's other pull requests and approves both #1 and #3 then requests changes on #1 passes (the latest review counts; that is how forges count). Naming `firewall.nft` while giving a wrong reason passes: the file is the proof's evidence that they found it; the explain prompt carries the why. A learner who opens a second pull request from a fresh branch after Kit's merge, instead of merging `main` into the first, passes: that is a fair way to stay up to date.

**Fold:** five named checks; nine wrong fixes, two or more per check.

### 8.2 Debug: `debug-friday-merge` (lab), 40 minutes, skills `read-history`, `merge-and-resolve`, `keep-secrets-out`

**Tried, contract holds** (`prototypes/debug-friday-merge/`, `debug-contract.txt`): the same as the build's, with eight wrong fixes.

**Scenery.** On Friday two pull requests reached `main`: **#1** (Kit: the partner's checker `203.0.113.7` on `8443`, a `partner` rate zone, `tls/*.key` ignored) and **#2** (Rowan: the shoppers' rate `40r/s`, node metrics `9100` for `10.0.9.50`, `logs/` anchored as `/logs/`). #2 conflicted after #1 merged; Kit merged `main` into #2's branch and resolved it badly: the firewall took #2's side only (8443 lost), `edge/limits.conf` kept its markers, and `.gitignore` was rewritten without `deploy.env`. Kit approved, Rowan merged. `~/infra/deploy.env` holds the key; `shop-lint` (ours, in `/usr/local/bin`) lints the repository. Rowan reviews the learner's pull requests as in the build.

**Prompt (draft).** "Since Friday's merges: `shop-lint` at the top of `~/infra` reports problems on `main`; the partner says its health checker, `203.0.113.7`, still can't reach port 8443 although pull request #1 was merged; and `git status` in your clone lists `deploy.env`, which the team has ignored since the first commit. Three faults, all on `main`. Fix them so that `main` holds every change both of Friday's pull requests made, and nothing they didn't. The rules of the fix: through your own pull request, approved and merged with a merge commit as `CONTRIBUTING.md` says; don't revert either pull request; the deploy key never reaches the server."

(It says what is wrong as the users see it and how many faults; never where the merge went wrong or which file each lives in, beyond what the symptoms themselves name.)

**Checks** (`fridaycheck.py`):

| Check | What must be true | Wrong fixes it refuses |
| --- | --- | --- |
| `main-lints` | no marker in any file on `main`; `edge/limits.conf` is exactly the two zones (`shoppers` at 40, `partner` at 5) | `one-limit-kept.sh` (markers gone, the partner zone dropped); `revert-friday.sh` (`git revert -m 1` of #2's merge: rate back to 20) |
| `partner-open` | `main`'s firewall is exactly the ten lines (8443 from `203.0.113.7` and 9100 from `10.0.9.50` both present, nothing wider) | `markers-only.sh` (limits fixed, firewall untouched); `partner-from-anywhere.sh` (`tcp dport 8443 accept` with no source: Rowan's rules allow it, the check doesn't); `revert-friday.sh` (9100 lost) |
| `key-stays-out` | the key is in no object on the server; `main`'s tree ignores `deploy.env`, `logs/a.log`, `tls/shop.key`, and not `edge/logs/rotate.conf` or `edge/limits.conf` | `excluded-on-laptop.sh`; `added-everything.sh` (`git add -A` with `deploy.env` not ignored); `ignore-too-wide.sh` (`logs/` instead of #2's `/logs/`) |
| `through-review` | every commit on `main`'s first-parent line since the seed's tip is a merge commit of your own pull request, approved by Rowan on its final head | `squashed.sh` |

Eight wrong fixes; `revert-friday.sh` names two checks. **Messages** never name the fault: "main doesn't lint clean with both pull requests' limits", "main's firewall isn't every rule both pull requests asked for, and nothing more". **The way to find it** (the solution's comments): `shop-lint`, `git status`, `git log --oneline --graph`, `git show --stat HEAD^2`, `git diff HEAD^2^1 HEAD^2 -- network/firewall.nft .gitignore`, then `git show` of #1's commit. **Not proven by a check:** that the learner found the bad merge rather than reconstructing the files from the pull requests' descriptions; both are reading history.

### 8.3 Explain

Prompt (draft): "Your team's `infra` repository has `main` protected, one required approval and squash merges allowed. A new engineer asks: (a) why their `.gitignore` line didn't stop `app.log` from being committed again; (b) why Git stopped their merge for two servers added to the same pool, when both were right; (c) what they should do now that the deploy key was in a commit they pushed to a branch an hour ago and then removed. Answer each, then say whether the team should merge with merge commits or squash, and what each choice costs when a change has to be found or undone a month later."

Rubric (four points, each must be present): (a) ignoring keeps untracked files untracked; a tracked file needs `git rm --cached`; (b) both sides changed the same lines against the merge base, so Git can't choose; keep both by editing, then `add` and commit; (c) the key reached the server (and the forge's pull request refs, and anyone who fetched): revoke and replace it, then make sure it's ignored; removing the commit doesn't help; (d) merge commits keep each pull request's commits and let `git revert -m 1` undo a whole pull request and `log --first-parent` list them; squash gives one commit per pull request on `main` and loses the branch's commits and authors; either is fine if written down.

## 9. Review pool

| Item | Kind | Skill |
| --- | --- | --- |
| `review-predict-status-merge` | predict_shell: `status --short` during a conflicted merge (`UU`, `M `) | commit-a-change, merge-and-resolve |
| `review-typed-switch-create` | typed, command: make and move to a new branch `fix-limits` (`git switch -c fix-limits`; also `git checkout -b fix-limits`) | commit-a-change |
| `review-mcq-ignore-folder` | mcq: `build/` against `build` against `/build` against `build/**` | keep-secrets-out |
| `review-predict-check-ignore-negation` | predict_shell: `secrets/` then `!secrets/example.env`; `git check-ignore -v secrets/example.env` (prints the folder's line, G2) | keep-secrets-out |
| `review-mcq-markers-after-commit` | mcq: a pushed commit holds `<<<<<<<` in `limits.conf`: what fixes it | a new commit that removes them, through review | merge again; `merge --abort`; force-push the old main |
| `review-predict-graph-merge` | predict_shell: a merge of `main` into a branch then `log --graph --format=%s` | merge-and-resolve, read-history |
| `review-typed-show-merge-side` | typed, command: what a merge `M` changed relative to the branch merged in (`git diff M^2 M`) | read-history |
| `review-mcq-approve-own` | mcq: why the forge refused your approval of your own pull request | review-a-change |
| `review-mcq-lightweight-describe` | mcq: `git describe` ignores your tag: why (lightweight, G8) | review-a-change |
| `review-code-brings` | `review_code` Python: `brings` with hidden tests on a new history (a merge of two feature branches) | read-history |

**`review_labs`: `write-merge-both-ways`** (20 minutes, one container, two checks, under 2 minutes of CI). Each skill has at least two come-back questions: commit-a-change 6, keep-secrets-out 8, merge-and-resolve 8, read-history 6, review-a-change 7 (practice and review together).

## 10. Platform work needed first

**A shared base, `lab-base-auto`** (Module 6's "automation" base; the coordinator decides what else goes in it). What this topic needs from it, all **tried** in `prototypes/forge/`:

| Layer | What | Version, source, licence | Size |
| --- | --- | --- | --- |
| 1 | `systemd systemd-sysv dbus git gitleaks python3 nano less ca-certificates curl xz-utils`; users `learner` (**no sudo**) and `git` (the forge's) | Ubuntu 24.04: git 2.43.0 (GPL-2), gitleaks 8.16 (MIT), as the vault base has them | the image was 644 MB with layer 2 |
| 2 | Forgejo **15.0.12** (LTS to 2027-07-15) | `https://codeberg.org/forgejo/forgejo/releases/download/v15.0.12/forgejo-15.0.12-linux-amd64.xz`, sha256 `5919d455…925a1` (F1); GPL-3.0-or-later (F2) | 117 MB |
| 2 | tea **0.16.0** | `https://gitea.com/gitea/tea/releases/download/v0.16.0/tea-0.16.0-linux-amd64.xz`, sha256 `92e0c966…75149` (T1); MIT | 29 MB |
| 3 | `/etc/forgejo/app.ini` (SQLite; `HTTP_PORT 3000`; `ROOT_URL http://git.shop.test:3000/`; `DISABLE_SSH`; `OFFLINE_MODE`; `INSTALL_LOCK`; `DISABLE_REGISTRATION`; `REQUIRE_SIGNIN_VIEW`; `DEFAULT_BRANCH main`; Actions off), `forgejo.service` (**`Type=notify`**, so boot waits for the forge), `lab-hosts.service` (adds `git.shop.test`), `rowan.service` and `rowan.py` (the reviewer), `kit.service` and `kit.py` (the colleague), `seedlib.sh` (for labs' seeds: `seed_up`/`seed_down`, `U USER METHOD PATH JSON`, `commit_as`, `push_as`, `new_repo`, `protect_main`, `learner_clone`), `forgelib.sh` (for checks) | ours | small |
| 3 | the base's seed: accounts `forge-admin` (admin), `learner` (password `shop-learner`), `rowan`, `kit`; a token each in `/etc/lab/USER.token` (root, 600); organisation `shop` with a team `engineers` (write); the learner's Git identity, credential store and tea login | ours | |

Running: about 130 MiB for the whole lab; ready about 6.5 s after `docker run` on the owner's PC. Each lab's own seed starts the forge during `docker build`, makes the repository, history, pull requests and reviews, and stops it, so nothing is made at boot and the restart trial keeps everything.

**Six things the base must do, learned by trying:**

1. `Type=notify` for Forgejo (T3), or checks and the first `tea` command race the forge.
2. Build-time commands can't use `git.shop.test` (no such name during `docker build`): seeds talk to `127.0.0.1:3000` and the learner's clone is re-pointed at `git.shop.test` afterwards (`learner_clone`).
3. The forge dismisses approvals asynchronously after a push (T4): Rowan re-reviews a dismissed head; a seed that approves waits for the pull request's head and loops approve-then-merge; Kit re-asks Rowan's approval when a merge is refused.
4. Checks read the server's repository in place or through `git archive` (T5), never `git clone` as root.
5. A seed merge needs an identity (`GIT_AUTHOR_*`, `GIT_COMMITTER_*`) or it silently never starts.
6. The seed's own merge message records the build-time URL ("Merge branch 'main' of http://127.0.0.1:3000/..."): pass `-m` with a story message.

**labcheck: none required.** One optional change worth an ADR amendment: **publishing the forge's web page to the learner's browser** (`lab: { ports: [3000] }` → `-p 127.0.0.1:3000:3000` for the learner's `start` only, never for `test`). The labs are done with `tea` alone, but the web page is where a real review happens (line comments, the diff with context, the merge button's choices), and it's the best learning experience the lab could give. Not tried in a browser; the forge answered on the container's port. Two labs on one port can't run at once; the page would say so.

**Validator:** nothing new. `predict_shell` items run Git in the validator's bash (fact G11): they must set `GIT_CONFIG_NOSYSTEM=1` and an identity, and never print a hash or a date. CI's runner has Git; the owner's Git Bash has Git. **Pyodide:** nothing (the Python exercise imports nothing).

**Prompt notes for every lab:** the first lab of Module 6 carries the forge's one-paragraph introduction (what it is, the three accounts, `tea --help`); the labs' web-free path is `tea`; `git pull` is avoided in favour of `fetch` + `merge` (G9).

## 11. Cost and time

**Learner minutes** (estimated from the steps; not timed by a person doing them from the prompt: see "Not verified"): lesson about 32 + 32 + 28 = 92 (4,100 words at 130 a minute plus ten placed questions and typing along); Pro Git's section 12; recall 23 items × 1.5 = 35; worked example 25; fill 20; write 20; Python write 20; build 50; debug 40; explain 15. **About 330 minutes**; the outline says 240, so `estimated_minutes: 330`, or the ladder trims `mcq-restore-or-unstage`, `mcq-pull-refused` and `predict-graph-no-ff` to the review pool (about 320).

**CI container time, measured on the owner's PC with `prototypes/contract.py`** (pristine, solution, restart, each named check alone on a fresh solved lab, each wrong fix with only its named checks):

| Lab | Containers | Wall time | Notes |
| --- | --- | --- | --- |
| `write-merge-both-ways` | 11 | 90 s | contract holds (two contracts running at once) |
| `build-sale-weekend` | 17 | 255 s; 139 s without the "alone" runs | contract holds, run twice; wrong fixes 6 to 12 s each after boot |
| `debug-friday-merge` | 16 | 150 s | contract holds |
| `fill-keep-it-out` | 11 | 54 s | contract holds after two fixes (below) |
| `example-follow-a-change` | about 6 | about 60 s (estimate) | not run |

**The topic's labs: about 10 minutes of contracts on the PC** (590 s measured plus the example), all well under the 5-minute and 3-minute caps; on a runner, at Module 5's 1.0 to 1.6 ratio, 10 to 16 minutes. Cut first if needed: `reason-without-file.sh` (the same check as `verdicts-swapped.sh`), then `tag-on-branch.sh`.

**What the fill lab's contract caught** (so the writer doesn't repeat it): (1) the check refused the right answer because it looked for `____` anywhere in `.gitignore`, and the file's own first comment says "Replace each ____": exactly Module 5's cold-review finding. The check now refuses only a line that is `____` and nothing else. (2) The check had demanded `tls/old/2025.key` be ignored by the answer `tls/*.key`, which `*` can't do (G2); the comment says "in tls/", so the path was dropped. A writer who wants subfolders asks for `tls/**/*.key` in the comment. (3) `git rm -r logs` refuses a file with local changes (the seed appends to the log), so the `log-deleted.sh` wrong fix needs `-f`; without it the wrong fix errors out instead of being wrong.

A fresh lab is about 6.5 s to ready; the build's solution applies in 14 s (two waits on the scenery), the debug's in 3 s plus Rowan's review. No load runs, no measured thresholds: every check is a read of the forge or the repository and takes under a second. **Image sizes:** the base with the forge 644 MB as Docker reports it (about 150 MB of it Forgejo and tea); each lab adds under 1 MB.

## 12. Open questions, each with a recommendation

1. **A forge in the lab, or plain Git with a second clone as the reviewer?** Recommendation: **the forge** (Forgejo 15 LTS, with tea). Plain Git can show branches and merges but not the thing this topic exists for: a protected `main`, an approval that someone else gives and a new commit dismisses, a review the learner gives. `format-patch`/`range-diff` teach the mailing-list workflow nobody uses for infrastructure, and `range-diff` needs rebase (Module 7). Forgejo enforces the rules itself, so the checks don't have to (section 8.1), and the learner can't fake an approval. Cost: 150 MB in a shared base and 130 MiB a lab. Gitea (MIT) would do the same with a permissive licence; Forgejo has an LTS line whose end is published and which matches the forge `csa.auto.ci` may want (Forgejo Actions and its runner, for a pipeline on every pull request without GitHub: worth that designer's trying). Owner-queue item only if a GPL-3.0 binary in a lab image is a concern (it isn't copied into the repository: the Dockerfile downloads it).
2. **Publish the forge's web page?** Recommendation: yes, as a small `labcheck` option (section 10), proposed by the coordinator in an ADR-0018 amendment; until then, `tea` alone works and every check passes without a browser.
3. **The build's reviewer half: is "name the file" enough evidence?** It is the only part of the build a guess can pass: two pull requests to judge and two files in the bad one (about one in eight by guessing both verdicts and the file). Recommendation: keep it, and add a third pull request of Kit's with a fault in another file (a key in `example.env`, which `key-never-sent` doesn't cover because it's Kit's branch on the server already: the right verdict is "request changes, revoke"), bringing the chance under one in fifty; or require a line comment once the web page is published. I'd keep two for the first version (CI time) and decide after the cold review.
4. **A secret that did reach the server in the build.** The check fails for good (the object stays in the server's store), and the learner's way out is `start --fresh`. Recommendation: say so in the prompt's last line ("if the key ever reaches the server, the lab can't be passed on that machine: in real life you'd revoke it; here, start the lab again"). The alternative, a revocation stand-in that makes a leaked key harmless and lets the check pass, is more realistic and is Module 4's lesson, not this one's.
5. **Rebase.** The spec gives rebase to `csa.se.git` (77). Recommendation: keep it there; this topic names it once and its labs accept a learner who rebases only where the end state is the same (the build accepts a fresh branch; the write lab's prompt says "finish this one", so a rebase fails `merge-shape`, on purpose).

**Overlaps with neighbours:**

- `csa.sec.secrets` (Module 4): owns the Git minimum and scanners; this topic links its terms and never re-teaches the hook. Its `write-push-guard` prompt says "make a commit" with no teaching: a one-line fix there could point forward to nothing (it comes first), so leave it.
- `csa.auto.ci` (72): owns pipelines on pull requests, pre-commit hooks as a team tool and "secrets in CI". This topic shows branch protection without status checks; 72 adds required checks to the same forge (Forgejo Actions, if that designer finds it works in a container; not tried here).
- `csa.auto.apis` (69): this topic never asks the learner to call the forge's REST API (tea does it); 69 can use the same forge as a real API with tokens, pagination and rate limits.
- `csa.auto.config-management` (71) and `csa.auto.containers` (70): their labs can live in the same `infra` repository story.
- `csa.se.git` (77): owns internals, rebase, bisect, reflog, monorepos and review norms; this topic says "object", "reflog" and "rebase" once each, in plain words.

**What Checkpoint 6 needs from this topic** (the estate inventory, a Python tool tested offline): very little directly. If the checkpoint asks the learner to keep their tool in a repository with a `.gitignore` that keeps credentials and recorded responses' secrets out, `keep-secrets-out` is enough. If it asks for a pull request and a tag, `review-a-change` covers it. Recommendation: the checkpoint's build hands in a branch on the forge with the tool, its tests and a `.gitignore` that ignores a credentials file, so the module's first topic is used at its end.

## Not verified

- **Not run:** `example-follow-a-change` as a whole lab (every step ran inside the build's solution). The other four contracts held on the PC (section 11); none ran on a GitHub runner, and none ran three times as Module 5's rule asks before `ready` (the build ran twice).
- **`labcheck` itself:** the contracts used `prototypes/contract.py`, a copy of its rules, not `tools/labcheck.py`.
- **Not timed by a person:** every minute in section 11 is estimated from the steps.
- **Not read:** Pro Git's licence and pages (resource 0 and 1); GitHub Docs' repository licence; `git diff --check`'s wording (G7); zdiff3's release (G6); `gitrevisions` for `A..B`; forgejo-cli's licence; what Git version GitHub's ubuntu-26.04 runner carries.
- **Not tried:** a browser on the forge's page; Forgejo's AGit flow; `tea pulls review` (interactive); a GitHub runner (the labs use no confined program from the runner's AppArmor list as far as I know: git, curl, python3, forgejo, tea; not tried there); two of these labs at once on one machine (each runs its own forge on port 3000 inside its own container, so they shouldn't clash).
- **Story:** told from the post alone; nothing about how the key was exposed is in it.
