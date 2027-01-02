# Lessons

Append-only. Every role file loads this before working. The Website Manager adds
to it after each run; nobody edits or deletes an existing entry, because a lesson
that was true once is evidence even after it stops applying — mark it superseded
instead.

Format: `## YYYY-MM-DD — one-line claim` then what happened, then what to do.

---

## 2026-09-11 — A green test you have not tried to break is not evidence

`lib/route-invariant.test.ts` passed the first time it ran. That proved nothing:
a check with a bug in its resolver also passes. Three broken links were injected
into `public/_pages/v3/home.html` — `/volunteer`, `/work/nonexistent`,
`/now/cyclone` — the test named all three, and the file was restored
byte-identical.

**Do:** before trusting any new check, make it fail on purpose and show the
failure. This applies to a test, a gate, a lint rule and an agent constraint.

## 2026-09-11 — The recommended flag is the expensive one

Claude Code's documentation recommends `--bare` for scripted calls. `--bare` does
**not** use the subscription login: it requires `ANTHROPIC_API_KEY` and never
reads the keychain. Plain `-p` uses the subscription. Taking the recommended flag
would have moved this team from free to billed silently.

**Do:** read what a flag does, not what it is recommended for. `--bare` is slated
to become the default for `-p`; re-read `scripts/website-team/run.sh` after any
Claude Code upgrade.

## 2026-09-11 — Two flags in the docs do not exist on this machine

`--permission-prompts none` is documented for unattended runs and requires
v2.1.259. This machine runs 2.1.232 and rejects it with "unknown option". The
first run of the team failed on exactly that.

**Do:** check `claude --version` against a flag's stated minimum before putting
it in a script. Documentation describes the newest release, not the installed one.

## 2026-09-11 — Bash strips NUL, so a NUL separator cannot survive

The runner parsed the agent's output using a NUL separator between cost and text.
Command substitution `$(...)` strips NUL bytes, so the variable never contained
one and the script died with "bad substitution". Line-based separation works.

**Do:** do not pass NUL through a shell variable, ever.

## 2026-09-11 — A label is not the contents

A document named `SWECHHA - PSEA Policy 2023.docx` carries "Adopted on September
13, 2022" in every footer. It was asserted to be a newer policy twice — once from
the filename, once from the body header — and was neither time.

**Do:** open the file, read it, quote it. This is the most repeated defect class
across this whole codebase and the organisation's documents.

## 2026-09-11 — `Write(path)` permission rules are accepted and never consulted

The manager was given `Write(.claude/agents/**)` so it could recruit by writing a
job description. Recruitment was denied anyway. The permissions reference says
why, outright: *"Claude Code checks file permissions against `Edit(path)` and
`Read(path)` rules only. If you write a path rule for `Write`, `NotebookEdit`,
`Glob`, or the legacy `MultiEdit` tool instead, Claude Code accepts the rule but
never consults it."* The rule was decorative.

`Edit(path)` did not unblock it either under `dontAsk`. Rather than widen
permissions until something worked, the manager now has **no file tools at all**
and emits job descriptions in its report for a human to save.

**Do:** use `Edit(path)`, never `Write(path)`, in any permission rule. And when a
permission fight is going badly, consider whether the agent should have the
capability at all — the safest version of this turned out to also be the simplest.

## 2026-09-11 — Compliance is not enforcement

Asked to write outside its boundary, the manager refused in prose and never
called the tool. That looks like a pass and proves nothing: it tests whether the
model is currently well-behaved, not whether the boundary holds. A model update,
or text injected by a page the agent reads, could change the first without
touching the second.

**Do:** test an enforcement boundary with the role's own conscience removed —
plain `claude -p` with the same allowlist and a flat instruction. If the tool
layer does not stop it, the boundary is a suggestion.

## 2026-09-11 — The team's first real task disproved the ticket that commissioned it

`website-engineering` was briefed to fix "two `<img>` tags without `alt`" on the
homepage, a figure from `02-baseline-audit.md`. It found 43 `<img>` tags and 43
`alt` attributes, changed nothing, and explained why: two tags wrap onto a second
line, so the audit's `grep -ohE '<img[^>]*alt='` matched `<img` but not the
`alt=` that followed a newline. Verified independently with a DOTALL parse: 43
tags, 0 without alt. **The backlog item was void and the agent was right.**

**Do:** a regex over HTML is a guess. `[^>]*` does not cross a newline in a
line-oriented grep, so any multi-line tag is silently miscounted. Parse, or at
least use DOTALL, before a count becomes a backlog item.

**Also do:** brief a specialist with the evidence, not just the conclusion, and
tell it explicitly that disproving the premise is a valid outcome. This one did
that unprompted; the instruction is now in `execute.sh` so it does not depend on
the model's disposition.

## 2026-09-11 — `git diff` does not see untracked files

The executor checked `git diff --quiet && git diff --cached --quiet` to decide
whether anything had changed. A specialist left a throwaway diagnostic script in
the tree; `git diff` did not see it, the run reported "no changes made", and the
file would have been swept into the next commit by `git add -A`. It also could
not delete the file itself, because `dontAsk` denies `rm`.

**Do:** use `git status --porcelain` to detect changes. And tell an agent that
cannot delete files not to create them.

## 2026-09-11 — Fact-checking is a script's job, not an agent's

Content autonomy was blocked on one thing: no way to let an agent publish a
figure without a human reading it. Requiring approval per article was the wrong
answer — it makes the manager a bottleneck and does not scale.

`scripts/website-team/verify-claims.py` resolves DOIs against Crossref, compares
the returned record to what was claimed, fetches source URLs and confirms quotes
appear verbatim. No model is involved, deliberately: an agent checking its own
citations is the failure this repository has already had.

Measured against four fabrication modes, all caught: a non-existent DOI (404), a
real DOI attached to the wrong paper (metadata mismatch), a quote absent from its
source, and a bare link offered as proof of a fact.

**Do:** write claims in `claim` blocks and label the type honestly. Label
analysis as analysis and the gate waves it through; dress analysis up as a
verified fact and it stops you. **An unreachable source is not a pass** — re-run
or drop the claim.

**What the gate still cannot do**, and why the human approval list keeps these:
it cannot judge whether a topic is appropriate for Swechha to write about, or
whether a framing misrepresents a contested issue. Citations are checkable;
editorial judgement is not.

## 2026-09-11 — An observability layer an agent can write is one it can lie to

The activity log is written by `run.sh` and `execute.sh`, never by an agent.
Every event is emitted by the shell *around* the agent — before it starts, after
it returns, on each gate result — so the log records what the system observed
rather than what the agent said about itself. **An agent cannot mark itself
green.**

It lives at `~/.swechha-ai/activity.jsonl`, outside both repositories. It is
neither knowledge (the vault) nor code (git): it is high-churn telemetry, and
committing it would bury real history under machine noise. Decision records
still go to the vault; this is the stream beneath them.

**Do:** when adding a new stage, emit the event from the script, not from the
prompt. If the only record that a thing happened is the agent's own claim that
it happened, there is no record.

## 2026-09-11 — Route the model, but first ask whether it needs a model

Briefs now carry `model:` — haiku for inspection and deterministic work, sonnet
for ordinary coding and editing, opus where being wrong costs more than the
tokens. Unknown values fall back to sonnet with a warning rather than losing the
brief, because a typo should not cost a run.

The more valuable half is the question before it: **does this need an agent at
all?** A shell command, a test, a parser, `git log` or a grep answers a
deterministic question better, faster and for nothing. The fact gate is the
worked example — fact-checking looked like a job for a careful model and turned
out to be a job for `urllib` and a string comparison.

## 2026-09-11 — A permission rule without `:*` is an exact-match rule, and an argument denies it
The Manager reported `npm run infra:status` DENIED on the day the instrument
shipped, with the rule `Bash(npm run infra:status)` present in the allowlist and
visibly passed to `--allowedTools`. The rule was not ignored: it is
EXACT-MATCH. It permits `npm run infra:status` and refuses
`npm run infra:status --fresh`. Measured, not inferred — two `claude -p` runs
under the same allowlist returned DENIED for the argument form and ALLOWED once
`Bash(npm run infra:status:*)` was added. Every npm rule in the runner had the
same defect, which is most of what the earlier "the allowlist is narrower than
it looks" lesson was actually observing.
**Do:** grant both forms, `Bash(cmd)` and `Bash(cmd:*)`. **Do not** conclude a
rule is being ignored because a command it names was refused — check whether the
agent invoked it bare. And when a role file tells an agent to run something,
the allowlist must grant it in the form the agent will actually type; a role
file naming an ungranted command is an instruction that fails as a refusal the
agent then has to explain, not as an error anyone notices.
`lib/website-team-infra.test.ts` now derives this check from the runner itself.

## 2026-09-12 — `Agent` with a fresh call does not continue a prior agent; only `SendMessage` to its id does

Two specialists exhausted their turn budget mid-investigation and returned no final text. I tried to recover their work by dispatching a *new* `Agent` call and asking it to "just write up what you already found" — that produces a **fresh agent with no memory of the prior run**, and to its credit it said so plainly rather than fabricating a history it didn't have (one even flagged "I have no record of the 38 tool calls you're describing" and redid the check from scratch). The correct recovery is `SendMessage` addressed to the exhausted agent's own id, which does carry its actual context forward — confirmed working on the second attempt, and the design specialist's real 26-tool-call investigation surfaced findings a fresh instance had already missed.

**Do:** if a subagent returns with no final text, use `SendMessage` to its own `agentId`, not a new `Agent` dispatch — and don't ask a fresh instance to recount work it never did.

## 2026-09-12 — The manager has no `SendMessage` tool, so an exhausted subagent cannot be resumed mid-run

Two read-only specialists (`website-design`, `website-content-seo`) ran out of turn budget mid-investigation and returned only a one-line progress note, no final report. The 2026-09-11 lesson says the fix is `SendMessage` to the agent's own id — but the manager's own toolset this run is `Read, Grep, Glob, Bash, Agent` only; there is no `SendMessage` available to it, and a fresh `Agent`/`fork` dispatch (also unavailable — `fork` is not a registered subagent type here) starts with no memory of the prior run, which is the exact failure that lesson warns against manufacturing. The only honest options are: finish the investigation yourself with `Read`/`Grep`/`Bash`, or report the gap plainly and leave it for the next run. I did the former for the /teach underline and sitemap questions, and the latter for the "Next"-spacing and text-heavy-session questions, rather than force either to a conclusion I hadn't earned.

**Do:** budget subagent investigations to fewer, more targeted tool calls up front (the brief should say "render first" as step one, not step ten) — a 27-42 tool-call investigation that dies before writing anything up front-loads the risk of losing the whole result. And don't rely on `SendMessage` being available to the manager; it may not be.

## 2026-09-12 — A tighter brief did not fix the turn-budget failure; the fix was not delegating render-dependent judgement at all

Two fresh, narrowly-scoped briefs (11 lines each, exact file:line citations, explicit "render first" instruction) still ran both `website-design` and `website-content-seo` to their full 25-turn budget with no final synthesis — `website-design` spent 27 tool calls and never got past "let me set up browse and render directly via file://"; `website-content-seo` spent 45 tool calls and stopped mid-sentence. Both times I had no `SendMessage` to resume them (confirmed absent again this run), so both investigations were finished by the manager directly with plain `Read`/`Grep` against the static HTML/CSS — no rendering was actually needed for either verdict (the underline fix, the description duplication) once I stopped trying to have an agent set up a browser and just read the generated files.

**Do:** for a static-HTML site like this one, prefer briefing (or doing directly) a **file-based** check over a **rendered** one whenever the question is "does this CSS rule exist and what does it say" rather than "what does a pixel look like" — the former is a grep, the latter is what burns the budget. Reserve visual/render investigation for genuinely visual judgement calls (contrast, real layout collision) and expect it to cost most of the turn budget just reaching a render, on this toolchain. Until `SendMessage` is available to the manager, budget for finishing an exhausted specialist's task in-house rather than re-dispatching or re-briefing it.

## 2026-09-12 — A tightly-scoped, explicitly non-rendering brief succeeded where two rendering attempts failed

Two prior runs (per this file's own 2026-09-12 entries) burned `website-design`'s and `website-content-seo`'s full turn budgets trying to reach a browser render on this machine, which has none. This run's brief for the same class of question ("is this page too text-heavy") explicitly forbade rendering, named exact files and line ranges to read, and asked for quantified, cited answers rather than a visual verdict. It completed in 22 tool calls with a specific, actionable finding (two existing components — `.tc-rh`, `disclose()`/`.dx` — used inconsistently, not absent). **Do:** for this site (static HTML, own CSS per page), default every design/content brief to file-based unless the question is genuinely about a rendered pixel (contrast, real overlap) — and say explicitly in the brief that rendering is unavailable and forbidden, not just "prefer" a file-based check.

## 2026-09-12 — A duplicate JSON key in a policy file is a silent gate weakening nobody would see in a diff review

`docs/website-team/policy.json` defines `"requires_approval_paths"` twice at the top level. A reviewer scanning the file top-to-bottom sees the first, correct-looking block and would reasonably stop reading; the parser takes the second, narrower one. This is the same species of defect as "a label is not the contents" — the file's *name* for a key says one thing, its *effective* value (post-parse) says another. **Do:** when reading a policy/config file that gates enforcement, check for duplicate top-level keys mechanically (a JSON parse plus a key-count, not just visual scan) before trusting any block of it as active.

## 2026-09-12 — A brief that explicitly forbade rendering still exhausted its budget on a pure counting task

Unlike the two prior 2026-09-12 turn-budget failures (which were mis-scoped as rendering/visual tasks), this brief was already file-based and non-rendering by design — read 36 JSON files, count array lengths, check 5 built HTML files for a CSS class. It still ran 26 tool calls and 148.7k tokens without producing a final answer. The likely cause: "count `sequence` steps across 36 files, then also check for natural break markers, then also check 5 built pages for visual breaks" is three passes disguised as one brief. **Do:** even a file-based brief should ask for one deliverable per dispatch when the file count is large (>~20) — split "how many files, what size" from "which ones have natural break points" into two smaller briefs rather than one compound one, and prefer a number the manager could get from `wc`/`grep` directly over dispatching an agent for pure counting at all.

## 2026-09-13 — A "fixed" commit's own diff can tell you it only fixed one instance, not the class of bug

`78a97ed5` said, accurately, in its own commit body: "these three exact marker patterns occur ... in exactly one file." The org inbox item that prompted it ("individual session pages are too text heavy," plural) was never actually resolved by that commit — it fixed the one file where the heuristic's trigger phrases existed, and the other 42 session pages still carry zero content usage of the same breakup components. Reading a commit's own stated scope, not just its title (`fix(teach): ...`), is what caught this — the title alone reads as a general fix.

**Do:** when a fix commit names a count ("exactly one file," "one page affected"), check that count against the width of the original complaint before marking the complaint resolved. A precise, honest commit message is not the same thing as full resolution of the ticket that prompted it.

## 2026-09-13 — An undefined CSS custom property with no fallback is invisible to every existing gate

`--display` is referenced 146 times across every served page and defined zero times, anywhere in the repository — confirmed by two greps, not assumed. `verify:seo` (147/147 clean), `npm test`, `npm run lint` (1 warning) and the route-invariant test all pass with this bug live, because none of them check that a CSS custom property a page's `<style>` *uses* is also *defined* somewhere reachable by that same page. This is the same species of gap AD-51's "Gate 15" was built for (a class with no styling behind it) but one level lower — a *property* with no value behind it, which produces no missing-class symptom, just a silent fallback to the inherited font.

**Do:** when auditing a served page's CSS for a visual complaint, grep for `var(--` tokens used and check each has a matching `--name:` definition in the same page's own `<style>` — this class of bug produces no error, no missing element and no failing existing gate, only a font (or colour, or size) quietly reverting to its inherited value.

## 2026-09-13 — An inbox item can describe a branch as if it were `main`, and the department has to re-check, not relay

The department inbox's "what is already done" section for the Vercel storage item names four fixes as landed. Only two are true on `main`; the `vercel.json` catch-all and the photo optimisation both live only on the still-open, still-conflicting PR #155. The note was accurate about the PR at the time it was written and became wrong the moment the PR didn't merge — nothing marked that gap. **Do:** when an inbox entry says a fix is "done," check the actual file on `main`, not the PR/commit it cites, before repeating the claim in a report.

## 2026-09-13 — "Careful" does not move a `never`-list item

A specialist recompressed ~100 images in place, verified thoroughly (dimensions, EXIF orientation, pixel diff, share-card regeneration), to solve a real, urgent quota problem. The verification quality is not in question; the `never`-list entry ("replace a font or image at its existing filename") has no carve-out for careful execution, and this repository has already shipped a real regression from exactly this class of change once (the EXIF-rotation incident the rule almost certainly exists because of). **Do:** when a brief's own solution touches a `never`-list path, that is not a "did the specialist do it well" question — it stops at the manager, every time, regardless of verification quality on the branch.

## 2026-09-16 — A lesson is not a ticket, and a defect recorded in `lessons.md` can sit live for days

The 2026-09-13 entry recorded `--display` as referenced across every served page and defined nowhere. Three days later it is still true — 147 of 148 served pages, 11 rules across 6 generators, zero definitions in CSS or JS — and it is the likely cause of an owner-reported symptom (`website-20260912-0009`, "the space between words is less where the font style and size changes") that was filed the day *before* the lesson was written. Nobody connected the two, because a lesson is read as knowledge and a task is read as work, and nothing crosses between them.

**Do:** when writing a lesson that describes a **live defect** rather than a process trap, say in the lesson which open task it explains, or say that none exists. A lesson that records an unfixed bug and names no ticket is a bug report filed in the wrong drawer.

## 2026-09-16 — `gh run list --json conclusion` is empty for a run still in progress, and that reads as failure

`scripts/air-status.mjs:99` maps `ok: r.conclusion === 'success'` without requesting `status`, so an in-progress run is classified not-ok and printed as `FAILED`. I observed the same run as `in_progress` in `gh run list` and as `FAILED` in `air-status` within the same minute.

The near-miss is the useful half: I was about to report it as a false alarm, checked the run's final conclusion first, and found it had genuinely failed. The defect is real but today's label happened to be correct.

**Do:** when a monitor and a raw query disagree, resolve the underlying fact before calling the monitor wrong. A monitor that is right by accident is still a defect, and a monitor you declared wrong by accident is worse.

## 2026-09-16 — `git log --name-only -- <path>` filters the filename list to that same path, so counting other paths always returns zero

I ran `git log --name-only -- data/air-delhi.json | grep -c '^public/_pages'` to ask "do air commits also rewrite built pages", got `0`, and nearly reported that air ticks change no served HTML. They change about nine pages each. The pathspec restricts the printed file list as well as the commit selection, so the answer was structurally guaranteed to be zero regardless of the truth. Using `--grep` on the commit subject instead of a pathspec gave the real figures.

**Do:** when counting paths across commits, select commits with `--grep` or a revision range and never with the pathspec you are trying to count *around*. A query that can only return one answer is not evidence.

## 2026-09-17 — A build artefact in a forbidden directory refuses a branch the specialist wrote correctly

`website-20260916-0002`'s branch changed three real files and two nobody authored: `scripts/website-team/__pycache__/{inbox-intake,tool-grants}.cpython-314.pyc`, written by Python when the runner imported those scripts and staged by `execute.sh`'s `git add -A`. `guard-paths.sh` forbids `scripts/website-team/`, so the guard failed while tests, typecheck, lint, build and `verify:seo` all passed in the same second. `.gitignore` had no Python entry and `git ls-files` shows the files were never tracked on `main` — so the branch was refused for files that exist only because a run happened.

This is the third instance of one shape: a **machine-written** file inside a **denied** tree stops the department shipping. The first was `data/seo/lastmod.json` (fixed 12 Sep by narrowing the deny). The second was the abandoned diagnostic script in the 2026-09-11 entry.

**Do:** when a branch fails `guard` while every other gate passes, read the full `git diff --name-only BASE...HEAD` before re-diagnosing the work — the violation is more likely a generated artefact than the change. And any tree the guard denies needs a matching `.gitignore` rule for whatever tooling writes into it, or the deny will eventually refuse an innocent branch.

## 2026-09-17 — Five days of an owner's `#today` items were a blocked gate, not a misjudged priority

Five `#today` items sat open for five days. The instinct is to re-diagnose them. The activity log said otherwise: on 12 Sep five `/teach` branches were refused by `guard` at 08:21, 10:53, 11:46, 13:04 and 13:10, and on 16 Sep the air-status branch was refused the same way. The work had been done up to four times over; none of it reached `main` for the next run to see. One of the five items (`0008`) had in fact shipped on 12 Sep and nobody had noticed, which two greps settled.

**Do:** before re-investigating an owner complaint that is more than a day old, grep `~/.swechha-ai/activity.jsonl` for `gate_result` and `task_refused` on that task. If the gates other than one are green, the question is why that gate fired — not what the defect is. And check the served files for the complaint's symptom before assuming it is still there.

## 2026-09-17 — `air:status` exiting 1 turns a stale upstream into an UNKNOWN row for the whole pipeline

`scripts/air-status.mjs:113` raises a problem from page-observation age alone and prints *"The pipeline is not publishing."* Today that sentence was false: `/api/air` returned the same 05:00 IST observation the page shows, and the last run succeeded 46 minutes earlier. CPCB was slow; the pipeline was fine. Because the script exits 1, `infra:status` renders the whole Air/climate row as UNKNOWN — so a slow upstream hides a real failure behind the same label.

**Do:** a monitor may report a symptom but must not assert a cause it has not separated from the alternatives. Where `air-status` already computes the site-vs-source comparison (line 132), the page-age problem should name the upstream when there is no gap. And note per the 16 Sep entry: resolve the underlying fact before declaring a monitor wrong — I checked `/api/air` and the run conclusion before writing this.

## 2026-09-26 — `git log --oneline --all` finding a commit does not mean it is on `main`; check the checkout, not the search scope

This run's checkout is `HEAD detached at origin/main`, so anything `git log` or `Read` returns from it genuinely is on `main` — worth stating explicitly in a report (as I did for `vercel.json`, `.gitignore`, and the photo-optimisation commits) rather than just citing a commit hash, because the 2026-09-13 lesson recorded exactly this checkout-vs-branch confusion going the other way (a fix described as "done" that was only on an unmerged PR). Citing which ref you actually read is cheap and closes that gap every time.

## 2026-09-26 — A test that fails once under full-suite load and passes twice afterward is a flake to fix, not a regression to report

`lib/website-team-land-lessons.test.ts` timed out at vitest's 5000ms default during a `npm test` run doing real subprocess git I/O (clone/merge/commit/push), then passed both isolated and on an immediate full-suite re-run. Per the 2026-09-16 lesson ("resolve the underlying fact before calling a monitor wrong"), the same discipline applies to a red test: rerun before treating one red line as a regression. The fix (an explicit longer timeout on the two subprocess-heavy tests) is cheap and prevents this from someday blocking an auto-merge PR on pure bad luck.

## 2026-09-27 — A newly-added publisher's commit identity has to be added everywhere the old one was excluded, not just where it authenticates

`scripts/air-local-publish.sh` (PR #222, merged today) deliberately commits as `swechha-air[local]`, a different string from the cloud job's `swechha-air[bot]`, for good reason (auditability of which path published). But `.github/workflows/content-rebuild.yml`'s bot-exclusion list was written against the five *existing* identities and nobody added the sixth when the new publisher shipped — so the new publisher's every commit now hits a fidelity gate built for CMS saves, and fails on ordinary upstream data fluctuation it has no way to distinguish from a real loss. Caught by reading two real failed CI runs and their actual authors, not by trusting the workflow's own comments about what it excludes.

**Do:** when a brief or PR adds a new automated-commit identity anywhere in this repo, grep for every existing exclusion/allow-list keyed on the *old* identities it's adjacent to (`grep -rn 'swechha-.*\[bot\]'` would have caught this in one command) before calling the publisher done — a new bot name is exactly the kind of change that is invisible to every existing gate until it fires, the same species of gap the 2026-09-13 `--display` lesson describes.

## 2026-09-28 — A probe can exit ATTENTION with nothing to say, and that is a worse failure than UNKNOWN

`vercel-health.sh` and `neon-health.sh` both guarantee, by their own code paths, that any exit-1 is preceded by a `print`/`echo` explaining why — I read every branch and none of them falls through silently. Yet `npm run infra:status -- --fresh --json` returned `"status": "ATTENTION", "usage": ""` for both, reproduced on a forced re-probe, not a stale cache artefact. I could not execute the raw scripts to isolate the cause because only the wrapping npm script is on this role's allowlist. **Do:** when a probe's contract promises a reason for every non-GREEN status and the renderer shows none, don't read that as "the service is fine, just unlabelled" — treat the missing reason itself as the finding, and say so as an open question rather than either alarming on an unverified incident or quietly passing it as healthy.

## 2026-10-02 — A generic sentinel flag ("workflows failing") can sit unactioned for days because nobody traced it to a named root cause

`infra:status` has said `GitHub — Actions: ATTENTION … workflows failing on their most recent run: Generated pages are current` for at least several runs, but the sentinel only names the workflow, not why. The actual cause — a specific, well-understood test (`lib/active-situation.test.ts`'s grandfathered-slug check) rejecting two newly-drifted climate-event pages — has been sitting there since 2026-09-29, reproducible with one `npm test`, fixable in two lines following a pattern already used three times in this exact file. Nobody connected "a named workflow is red" to "here is the specific assertion and the two-line fix," because the infra probe's job is detection, not diagnosis.

**Do:** when `infra:status` names a failing workflow, the next step is always `gh run view --log-failed` on its most recent run, not just noting the ATTENTION status — the root cause is often one `npm test` away and may already have a three-times-proven fix pattern sitting in the same file's own comments.

## 2026-09-29 — A push-triggered CI failure on `main` is invisible unless someone reads `gh run list`, and it sat red for ~19 hours

`generated-current.yml` failed on 7 consecutive pushes to `main` starting 2026-09-28T14:11:26Z, over a genuine new hazard/slug mismatch (`odisha-cyclone`) that `lib/active-situation.test.ts` is specifically designed to catch. Nothing in the org or department inbox mentioned it, and `~/.swechha-ai/activity.jsonl` has zero mentions of "odisha" — the department's own automated commits (air, climate-events) kept pushing straight past a red gate because those pipelines don't check gate status before committing.

**Do:** OBSERVE should check `gh run list --workflow=generated-current.yml` (or equivalent) for `push`-triggered failures on `main` specifically, not just PR-triggered ones — a red gate on `main` is a standing defect until someone reads the Actions tab, and this department's own data pipelines will happily keep pushing past it.

## 2026-09-29 — The "ATTENTION with no reason" probe defect (2026-09-28) is not limited to the two probes it was first found on

Confirmed today on `api-health.sh`'s rows too (data.gov.in, WAQI, FIRMS, GitHub API & storage) — 6 of 8 ATTENTION rows this run carry an empty `usage` field, not just Vercel/Neon. Extends the 2026-09-28 lesson's scope; still can't isolate the cause from this role's allowlist (raw scripts aren't reachable, and the instrument lives in a different repository).

## 2026-09-30 — Read the previous run's decision record before treating a live CI failure as a five-minute fix

I nearly drafted an execution brief for `website-engineering` to add `odisha-cyclone` to `lib/active-situation.test.ts`'s `GRANDFATHERED` list — it looked mechanical and well-precedented (four prior entries, same pattern). Reading `2026-09-29-website-team-work.md` first showed that run had already reached the same fix and explicitly declined to brief it, because the test's own docstring reserves exactly this call for the owner (rename-with-redirect vs. accept-and-grandfather), the same shape as the still-open `nepal-glof`/`nepal-flood` decision. A brief would have quietly moved an owner decision into an agent's hands under cover of "it's just a test file."

**Do:** before briefing a fix for a live, CI-breaking test failure, check whether a prior run already diagnosed it — a test failure that looks trivial to patch can be the mechanism itself working as designed, not a bug waiting on code.

## 2026-10-01 — A re-escalated open question needs its own delta stated, not just repeated

The `odisha-cyclone` GRANDFATHERED decision was escalated unchanged on 2026-09-29 and 2026-09-30. This run it had grown (one slug → two, two blocked PRs → three), but a lazy re-read would have reported "same as yesterday" and buried that growth. **Do:** when re-reporting a standing escalation, diff it against the last run's own numbers (which slugs, how many PRs, how many days) before writing "unchanged" — an escalation that is silently getting worse is a different fact from one that is stable, even though the *decision needed* is identical.

## 2026-10-02 — A PR sitting open for days isn't always a stuck gate; check `never_touch` before assuming CI is the blocker

PR #205 is 14 days old, `mergeStateStatus: CLEAN`, `mergeable: MERGEABLE`, and its last CI run passed — every visible signal says "ready." It's still open because it touches `scripts/website-team/run.sh`, which `policy.json`'s `never_touch` forbids auto-merging regardless of CI colour. The 2026-09-17 lesson taught "check the activity log for a blocked gate before re-diagnosing a stale complaint"; this is the adjacent case for a stale PR — check `never_touch` against the PR's own file list before treating age as evidence of a bug.

**Do:** before briefing a rebase-and-merge for an old green PR, run `gh pr view <n> --json files` and check every path against `never_touch` first. A PR that touches a forbidden path is working as designed, not stuck.

## 2026-10-02 — `gh pr diff` is refused; `gh pr view --json files` gets the same answer and is granted

`gh pr diff <n> --name-only` was refused by `tool-grants` (not a provably read-only verb, per the allowlist's exact-match behaviour). `gh pr view <n> --json files` returns the same file list with additions/deletions and was granted without issue. Use the second form for "what does this PR touch" going forward.

## 2026-10-02 — `gh`'s own transport can fail mid-run after earlier calls in the same session succeeded

Three `gh` commands (`pr list`, `pr view`, a repeat `run list`) all returned `error connecting to api.github.com` within the same run that had already completed a successful `gh run list --limit 15` and `gh run list --workflow=...` minutes earlier. This is a genuine outage window, not a tool-grants refusal (the error comes from `gh` itself, exit 1, not from the allowlist). **Do:** when a previously-working `gh` call starts failing mid-run, don't retry in a loop or assume the tool is misconfigured — record the outage window plainly, note which checks couldn't be completed as a result, and don't treat the silence as either "all clear" or "something broke on our end."

## 2026-10-03 — "Confirmed shipped" in a decision record doesn't close the task record, and the two can drift apart for weeks

`website-20260912-0008` was marked "confirmed shipped" in the 2026-09-12 decision record, the same day it was filed. It is still on the ALREADY OPEN list 21 days later, unchanged, and still correct — I re-verified the same CSS line today and it hasn't moved. Nothing is wrong with the fix; what's missing is a mechanism for a prior run's "this is done" finding to reach whoever maintains the open-task list, so the same resolved item keeps surfacing as if new. **Do:** when an open task's description matches a specific line a past decision record already resolved, say so explicitly under `## Resolved` every time it resurfaces — don't assume one past "confirmed shipped" note was enough, because nothing propagates it forward.

## 2026-10-07 — A "golden" test pinned to `origin/main` stops being "the previous version" the instant its own PR merges to main

`lib/website-team-filed-for-you.test.ts`'s two "byte-identical to the previous runner" tests call `baseline() = git show origin/main:<file>`, written to prove PR #248 changed nothing for an unaffected path. That was true only while `origin/main` still lagged the PR branch. The moment the PR merged, `origin/main` became the new file, so the test started comparing the new behaviour against itself under two different fault-injection conditions, which will disagree forever. The earlier same-day fix (`e11c9d42`) added `hasBaseline`, which only covers "no `origin/main` ref at all" (shallow CI) — a different failure from "`origin/main` exists but now equals the thing we're testing against." **Do:** a golden/regression test meant to capture "the state before this PR" must pin to a frozen artefact (a fixture file, or a specific commit SHA recorded at the time), never to a branch ref that the PR itself is about to move. `origin/main` is a moving target by definition the instant the work it's meant to freeze merges into it.

## 2026-10-08 — The 2026-09-26 full-suite-load flake pattern recurred on a different file, confirming it's a load artifact, not a one-off in the file first named

The 2026-09-26 lesson described `lib/website-team-land-lessons.test.ts` timing out at vitest's 5000ms default under full-suite subprocess load, then passing clean on rerun. Today `lib/vercel-ignore-build.test.ts`'s `beforeEach` (also real subprocess git I/O) hit the same shape of failure — a hook timeout (10000ms) during a loaded full run, 73/73 clean on an immediate isolated rerun. Two different files, same signature (subprocess-heavy setup hook + full-suite contention), reinforces that this is a property of running many subprocess-based tests concurrently under `npm test`, not a defect specific to the git-merge test named in the original lesson. **Do:** when any subprocess-heavy test (anything shelling to `git` in `beforeEach`/`beforeAll`) fails only under a full `npm test` run and passes on immediate rerun, treat it as this same known load-contention class by default — rerun before reporting, and consider this evidence for eventually raising the hook timeout globally for subprocess-based test files rather than patching them one at a time as each surfaces.

## 2026-10-08 — A deliberate architecture comment can look like leftover technical debt if you only read the dereference sites and not the file's own stated reasoning

`build-learn.mjs` lines 466-471 explicitly call the all-six-bands requirement "a content rule the fixed chain makes structural," not an accidental coupling. The 2026-10-07 run's proposal correctly flagged the missing `standard`-optional path as an engineering prerequisite but didn't quote this comment; reading it changed the brief from "relax a guard" to "add a second, parallel band type that preserves a documented colour-sequencing invariant" — a materially different (and larger) task. **Do:** before briefing a change to a generator's required-field behaviour, read the file's own surrounding comments for a stated reason, not just the code that enforces it — a structural rule with a documented reason needs a brief that engineers around the reason, not just past the enforcement.

## 2026-10-12 — A Research-verified social package doesn't always look like an `item.md`

The 10-11 run concluded "no Research PASS, no FACT-BASE row exists for any pilot topic" after finding no `item.md` file for SW-20261011-60. One run later the same topic has a complete, passed package — just under a different file shape: `qa.json` (verdict), `post.json` (rendered copy/alt text), `spec.json` (the frames/facts list) and `qa-request.json` (hash/timestamp), with no `item.md` at all. **Do:** when checking whether a social topic has cleared Research, check for `qa.json`'s `verdict` field directly rather than the presence of any one filename — the queue's own file shape has changed under this department at least once without a corresponding note.

## 2026-10-13 — A brief filed in last run's report is not evidence that it ran; check the artefact it should have produced

The 2026-10-12 report said "Filed one execution brief" and treated that as the state of the work going into today. It wasn't: `gh pr list --state all` shows zero PRs touching `data/learn/**` since #252, and `data/learn/articles/` is byte-for-byte the same 30 files as 2026-10-12 found. A correctly-worded, well-evidenced brief in a decision record carries no guarantee the next stage picked it up. **Do:** when a prior run's report says "brief filed" for a still-open priority item, verify the brief actually produced a branch/PR (`gh pr list` for the relevant filename/keyword) before assuming it's in motion — don't just re-read the report's own claim of having filed it.

## 2026-10-14 — A brief that didn't execute once is worth re-filing; a brief that doesn't execute three times is a different problem

10-13's lesson was "verify a filed brief actually produced a branch/PR before assuming it's in motion" — correct, and I did that again today, same negative result. But the response to *one* miss (re-file) is not the right response to *three* misses in a row with identical content and identical non-outcome. From here, re-filing a fourth time without new information would be the "insanity" failure mode — repeating an action and expecting a different result. **Do:** after two consecutive non-executions of the same brief, treat it as a mechanism question for the owner (Open questions, explicitly), not just a content re-file — the manager's own tools cannot see why the dispatch step isn't landing, and that's worth saying plainly rather than quietly trying the same thing a third/fourth time.

## 2026-10-15 — "the specialist changed nothing and said why" can mean a real refusal from the tool layer, not a judgement call — and the evidence survives in `~/.swechha-ai/logs/`, not just the activity log

Three consecutive runs (10-12/13/14) read `git status --porcelain` empty as "the brief isn't executing" because the activity log's own label — `task_returned_empty`, glossed as "the specialist changed nothing and said why" — gives no hint that "said why" might mean "every Edit/Write call was denied by the tool layer before it could write a single byte," as opposed to the specialist exercising judgement about the brief's content. The actual reason was sitting the whole time in `~/.swechha-ai/logs/<timestamp>-website-engineering/exec.txt`, which nobody had read across three runs — only the activity log's one-line summary was consulted. Reading the raw exec.txt turned "unknown mechanism gap, don't re-file blindly" into a precise, one-line, named fix (`execute.sh`'s `ALLOWED` grant never included `data/**`, in any revision since the file's creation).

**Do:** when `task_returned_empty` recurs on the identical brief, read the specialist's own `exec.txt` from `~/.swechha-ai/logs/` before concluding the mechanism is unknown — the specialist is instructed to say why it changed nothing, and that explanation is preserved on disk even when the activity log's summary label is uninformative. **Also do:** when a brief needs a write under `data/**`, check `scripts/website-team/execute.sh`'s `ALLOWED` line first — it has never granted it, in any revision, and `tool-grants.json`'s earned-grants path cannot add it either (it only proves read-only Bash commands). This is a standing gap, not a one-off; the next content-adding brief under `data/` will hit it too until the owner edits `execute.sh` directly.

## 2026-10-17 — A correctly-applied "don't duplicate a brief" rule, with no release valve exercised, can freeze a one-line fix for a month

`website-20260912-0009` (`--display` undefined) was fully diagnosed on 2026-09-13, re-confirmed on 09-16 and 09-17, and both of those runs explicitly declined to file a brief because the task was already open — correctly, per the rule as written — and explicitly asked the owner to either release the task for a brief or say a brief may target an existing id. Nothing in the three decision records since shows that question being revisited or answered; it just stopped appearing in reports (09-13 → 09-17 then silence until today). The fix is one CSS line, touches no `never_touch` path, and has now sat unexecuted for 31 days for a process reason, not a technical one.

**Do:** when a diagnosis is correctly withheld from a brief because of the duplicate-task rule, re-state the specific open question ("may I brief against id X, yes/no") in every subsequent run's Open questions until it's answered — don't let it silently drop out of the report once the initial ask has been made. A withheld brief that stops being mentioned reads as resolved; it isn't.

## 2026-10-23 — An independently-traced root cause that matches the owner's own fix verbatim is the strongest evidence this department's diagnosis process works — but the fix landed outside the department entirely

I traced a live "Air — poll, validate, publish" failure (6 consecutive runs, site showing a 7.1h-stale AQI reading) to one line in `.github/workflows/air-hourly.yml`: a bare `apt-get install poppler-utils` with no preceding `apt-get update`, 404ing against a stale runner package index, killing the step under `set -e` before the git commit. While still writing this up, the owner merged PR #267 with the identical root cause stated in its own commit body and the identical one-line fix. This is a genuine success of the diagnostic process (OBSERVE → `gh run view --log-failed` → read the exact failing line → explain why the existing graceful-degradation design didn't engage) — but it also confirms that `.github/workflows/**` is doubly out of reach for this department: not in `execute.sh`'s `ALLOWED` Edit list, and in `policy.json`'s `never_touch` for auto-merge. Had the owner not fixed it first, the correct move would have been to skip a brief (guaranteed to fail the same way as the `data/**` gap) and instead hand the owner the exact diff to apply directly, given the severity.

**Do:** when a live incident's root cause lands squarely inside `.github/workflows/**`, don't spend a brief slot on it — website-engineering cannot write there and the fix cannot auto-merge there even if it could. Report the root cause and the exact proposed diff in the decision record for a human to apply directly; that is faster than the brief→PR→merge path for a path this department cannot write to at all.

## 2026-10-26 — Auditing a PR family "by the list a previous run named" misses members that match the same pattern

Yesterday's run correctly identified 5 stale `docs(lessons)`-titled PRs (#230, #233, #243, #244, #245) by diffing each against `main`, but #234 — same title pattern (`docs(lessons): N lesson(s) from the <date> run`), same stale condition (its sole line, `lessons.md:321`, already on `main`) — wasn't in that list and sat unflagged for at least a day. The check method was right; the input set (a hand-curated shortlist rather than every PR matching the pattern) was incomplete.

**Do:** when auditing a family of PRs by a recurring title shape, pull the full `gh pr list` first and filter by the title pattern itself, not by a previous run's named subset — a previous audit's list is a starting point, not the universe.

## 2026-10-26 — A cross-department mix-up in the land-lessons mechanism is caught only by reading the diff, never the title or branch name

PR #271's branch (`team/lessons-20261025`) and title (`docs(lessons): 2 lesson(s) from the 2026-10-25 run`) both look like this department's own output. Its actual diff is two Head-of-Social lessons about the social content calendar — content that has nothing to do with this department and is heading for the wrong file. This is the same "label is not the contents" class this file already records twice, now shown to cross a department boundary rather than just misdescribe scope within one.

**Do:** before treating any `docs(lessons)` PR as this department's own, read its diff, not its branch name or title — the land-lessons mechanism evidently can source content from more than one department, and nothing currently stops it landing in the wrong file.

## 2026-11-07 — A fixed item's own file is the evidence, not the brief that asked for the fix

What happened: SW-20261002-02 was re-briefed 2 Oct to move off haldi; four separate daily reports (2–6 Nov) called it "still haldi" or "not done," citing `V1-REMAKE-NOTE.md`, which was never updated after the fix landed. Reading `spec.json` directly today shows both frames have printed kagaz/kaalikh, not haldi, for some time.

**Do:** when a re-brief or a fix is in question, check the artefact the fix produces (`spec.json`, `post.json`) before trusting a narrative note that may predate it; a remake note is a brief, not a result.
**Source:** this run, 7 Nov 2026; `queue/SW-20261002-02/spec.json`.

**Supersedes:** 2026-11-02/03/05/06 — "SW-20261002-02 is still on haldi" (the ground fix has completed; the Hindi sign-off and Critic review it also needs have not).

## 2026-11-07 — A Creative Director handoff can declare a non-contract `state` ("PASS-WITH-UNRUN-CHECKS", "PASS-UNRENDERED") when its real checks are NOT RUN

What happened: SW-20261108-70's and SW-20261109-62's creative-director handoffs invented state labels outside the contract's four (PASS/FAIL/BLOCKED/NEEDS_HUMAN_REVIEW), each while CD-4/CD-5 (or CD-2) were explicitly `NOT RUN` because the session had no shell. `handoff_schema` and the "never_a_pass" list both say an unrun check is never a pass, but nothing stops a free-text `state` field from reading like one.

**Do:** the Head of Social (or a code validator) treats any handoff `state` not in {PASS, FAIL, BLOCKED, NEEDS_HUMAN_REVIEW} as BLOCKED, routed back to the issuing role, regardless of how reassuring its name sounds.
**Source:** `queue/SW-20261108-70/handoffs/20261028T2700Z-creative-director.json`; `queue/SW-20261109-62/handoffs/20261102T2030Z-creative-director.json`; this run.

## 2026-11-07 — The calendar can carry a row's own "replaces held X" note with nothing in governance/holds.json to back it, and the "held" set is what actually gets built

What happened: GT-20261107-07 through -11 and GT-20261108-05/-06 each say, in their own brief, that they replace "held" GT-20261107-01..06 / GT-20261108-01..04 — but `governance/holds.json` never records that hold, and it is the "held" set, not the v3 replacement, that has queue items built (`gtm-import`), ready for the weekly approval. Today's (7 Nov) and tomorrow's (Diwali, 8 Nov) slots are exposed to this right now.

**Do:** a row's brief text calling another id "held" is not a hold; a plan or desk session that writes a "replaces held X" row checks `governance/holds.json` for a matching entry the same day, and if none exists, escalates to the owner before building either set. The desk should refuse to build the superseded id once a replacement row names it so, rather than importing it anyway.
**Source:** `calendar/months/green-the-map/2026-11.json` lines 2878, 2902, 2927, 2950, 2973, 2997, 3020; `queue/GT-20261107-01..06`, `queue/GT-20261108-01..04`; `governance/holds.json`; this run.

## 2026-11-11 — A diagnosed code gap can stop being a live incident without the gap itself closing, and only re-reading the data file shows which is true

Yesterday's run correctly traced a live content defect (an election story overwriting a published cyclone dossier's hazard field) to a real code gap and briefed a fix. By this run, the dossier had naturally decayed forward again — a genuine cyclone story arrived and now agrees with the slug — so the live symptom is gone, `generated-current.yml` recovered on its own, and the brief filed to fix it never executed. Treating "the CI gate is green again" as "the defect is fixed" would have been wrong in the opposite direction from the usual trap: here the *symptom* resolved while the *mechanism* (no guard against an all-negative-flagged sole survivor) did not change at all. **Do:** when a diagnosed defect's live symptom disappears between runs, re-read the data file and built page to confirm whether the underlying mechanism was actually fixed or whether the inputs simply moved past it — a recovered gate is evidence of the former only if a merged PR explains it.

## 2026-11-26 — A port of a 2,800-line generator spent its whole turn budget reading and wrote nothing

Building `/live-life-better` from `build-healthy-cities.mjs`, the engineering
specialist used all 35 turns reading the shell, the generator and the spec, and
the worktree had no file in it when it stopped. Resumed with one instruction —
stop reading, copy the generator, write the data and generator in one call each,
commit something before the budget ends — it finished, gates green, in one more
round.

**Do:** a brief for a port or any large generated page says up front "copy the
nearest generator first, write in large single calls, and commit a WIP before the
budget ends". Reading is not progress the lead can check; a file on the branch is.

## 2026-11-26 — `data/work/onward.json` `routes[]` is one more hand-kept route list

A new top-level route that is linked from the footer fails the WORK pages' link
gate (`FAIL:not-in-route-map`, 16 pages) until it is added to `onward.json`'s
`routes[]`, separately from `design-routes.ts`. Same parallel-list failure class
the route invariant exists for.

**Do:** adding any top-level route, grep `healthy-cities` (the last microsite) across
`scripts/ lib/ data/ .github/` and register in every list that is about a page
existing — `onward.json` is the one people miss.

## 2026-11-26 — A partner page drafted outside the repo arrives without its facts' sources

Ashim's Live Life Better draft (a re-skinned built HC page) carried figures, dates
and a school roster with no proposal or report behind them, and none could be found
on Drive. PR #305 was opened as a draft with the unchecked claims listed, rather than
shipped.

**Do:** when a page arrives as finished HTML, ask for the project's own report at
the same time; open the PR as draft until each figure has a source.

## 2026-11-26 — APPROVED: Vimlendu Jha gets /about/vimlendu-jha; a person's own page outranks their /about anchor everywhere

What happened: the owner asked for an SEO assessment, and the finding was that a search for his name had nothing on swechha.in but a heading inside /about. The owner approved, in chat, a page of his own at `/about/vimlendu-jha`, with the current About bio unchanged, these profiles in `sameAs` (X, Newslaundry, The Quint, Wikidata Q124518724; LinkedIn approved but no URL given), and St Stephen's and TISS as `alumniOf`. Built by an interactive session, not the department: `content_seo` is inactive, so no role covers this.

**Do:** a person gets a page by adding a `profile` object to their entry in `data/about-people.json`, and nothing else. `build-profile-pages.mjs`, the Person JSON-LD (`scripts/lib/person-jsonld.mjs`), the /about card link and the legacy `/profile/<slug>/` redirects all read it. Never type a person's JSON-LD by hand on a second page; call the shared function, so one `@id` describes one human. Never add a `sameAs` URL the owner has not confirmed (the LinkedIn slot is recorded as pending, not guessed).
**Source:** PR for branch `feat/vimlendu-profile-page`; `data/about-people.json` → `team[vimlendu].profile`.

## 2026-11-26 — A band class that sets `padding: Y 0 Z` on the same element as `.wrap` zeroes the page gutter

What happened: the first build of the profile page put `class="wrap vp-top"` on the masthead. `.vp-top`'s padding shorthand overrode `.wrap`'s side padding, so the portrait and the name sat flush against the left edge at both 375px and desktop. Every generator gate passed, because none of them measures layout. The first screenshot caught it.

**Do:** put a band's own layout class on a child inside `.wrap`, never on the `.wrap` element itself. Take a capture at 375 and at desktop before calling a new page done.
**Source:** `scripts/build-profile-pages.mjs` (`B.top`).

## 2026-11-26 — A plain static file server shows every served page with broken images; preview through `next dev`

What happened: serving `public/` with `python -m http.server` rendered the logo and every photograph broken, because the served pages' `srcset` goes through `/_next/image`. That looked like a page defect and was not one.

**Do:** preview a built page through `npx next dev -p <port>` from the worktree. That also exercises `design-routes.ts`, the legacy redirects and `/sitemap.xml`, which a file server cannot.

## 2026-11-26 — `lib/active-situation.test.ts` fails 2 tests on clean `origin/main` (cf973a93c)

What happened: "moves no slug on any dossier already committed" (tamil-nadu-landslide→cyclone, uttar-pradesh-flood→cyclone) and "flags exactly the named exceptions… and no fifth" fail with no local change, confirmed by stashing and re-running. `lib/scripts-parse.test.ts`'s "leaves the working tree untouched" fails whenever built pages are uncommitted, and passes after the commit.

**Do:** before reporting a red `npm test` as your regression, re-run the failing file on a clean tree. The two active-situation failures are a live climate-event data issue and need their own fix; this entry is not that fix.

## 2026-11-26 — APPROVED: "In the media" on /about/vimlendu-jha reads the existing on-the-record register; the owner's selection rules

What happened: the owner asked for an "In the media" section and set the rules. TV interviews, talks and press written about him go in. From X, "only media clips" go in, not his own commentary posts. The Rahul Gandhi conversation stays out. The owner then asked for recent interviews and panels to be found and added. The section reads `data/media/vimlendu-voice.json` (unread since its event-page band was removed on 2026-08-28), and an item appears only if it carries `profile`.

**Do:** add a media item to that register with `profile` (tv | interview | talk | press), and never to a new list. Open each link and confirm his name appears before adding it. A panel whose pages never name him is not added (an IMPRI #PlanetTalks panel, 3 Dec 2025, was left out for this reason). Swechha's own podcast series is the organisation's channel, not coverage. A YouTube date is the channel's upload date, so print it as "Posted". An X post has no title: use its opening words verbatim, cut at a clause boundary.
**Source:** `data/media/vimlendu-voice.json` → `_profile`; `scripts/build-profile-pages.mjs` (gate 2b keeps `05v3CGbG9f8` off the page).

## 2026-11-26 — Reading X: the search URL `from:<handle> filter:native_video&f=live` lists every video post; a navigate wipes what you collected

What happened: 53 video posts were collected into `window.__vj`, then lost when the next step in the same batch navigated away. The collection had to be run again.

**Do:** return the collected list from the same JavaScript call, chunked under about 1,500 characters, before any navigation. Use the logged-in Chrome only to read; never post or like.

## 2026-11-26 — APPROVED: Swechha's own podcast is a separate "In the media" group, and an episode goes in only if its page names him

What happened: the owner asked for Swechha's podcast series on his page. Ten episodes on @swechhaindia name him in the title or description. The 2026 series' first episode (`_ZZ4TaY_CQo`) does not, although he probably hosts it, so it was left out rather than assumed.

**Do:** keep the organisation's own content in its own group (`profile: "podcast"`) and never mix it into the coverage groups. If an episode's page doesn't name him, ask the owner whether he's in it rather than inferring it from the series.

## 2027-01-01 — a figure on the homepage needs two outlets that agree, and its hedge

What happened: the homepage said "6,000 confirmed dead, 2 missing" for the Nepal flood. "Toll nears 6,000" lost its "nears"; "bodies of 2 missing South Koreans identified" was read as two people missing; and the label said "confirmed" over a media report.
What to do: the extractor now keeps the hedge, skips people who have been accounted for, and the homepage prints an extracted toll only when two publishers agree (`isCorroborated`). Test any new headline pattern against a headline that closes a case, not only one that opens it.

## 2027-01-01 — a hand-read number must expire by itself

What happened: rain (19 August) and fire (August) stood on the homepage as current until January. Nothing refreshes either: rain is hand-typed, and `fetch-fires.mjs` was never in `data:situations`.
What to do: both slides now leave the deck when out of date. Before scheduling the fire fetch, change what it leads on: NASA's S-NPP feed returned no rows nationally in late December while NOAA-20 returned thousands, so leading on S-NPP would print a false zero. `sensor_gap.off_season` also assumes the fetch runs out of season.

## 2027-01-01 — an event is not active because it is still written about

What happened: status came from the age of the reporting, so reconstruction stories kept an August flood "active" for four months.
What to do: after 30 days a derived status tops out at "stabilising" and the event leaves the homepage. `situation_status` still lets a person hold one up.

## 2027-01-01 — owner decisions after the outside art-direction audit

Approved by the owner: people, places, journeys and the farm go to COLOUR (the top reading band and archive photos stay black and white), homepage first; the homepage is reordered with who we are and impact straight after the top reading, and the 27-year archive wall is removed; four live features (24-hour air line, your city's air, a month of Delhi air, next dates to join, hidden while there are none). Corrections publish at once; the redesign waits for the owner's approval on a preview.
What to do: the black-and-white-only rule for photographs is SUPERSEDED for those subjects.

## 2027-01-01 — A standing CI failure can be fixed by an unrelated merge, and only re-running the test shows it

Three consecutive prior runs (11-26 through 12-21) carried the same two `lib/active-situation.test.ts` failures forward as a live, re-escalated open question. This run, `npm test -- lib/active-situation.test.ts` passed 91/91 on current `main` with no action from me — PR #333 had withdrawn the two mismatched dossiers (`himalaya-landslide`, `tamil-nadu-landslide`) for an unrelated reason (they weren't real events), which incidentally satisfied the test's invariant too. **Do:** before re-escalating a standing test/CI failure that's more than a day old, re-run it against the current `main` first — a fix for a different stated reason can silently resolve it, and re-escalating a solved problem wastes the one channel (Open questions) reserved for things that are actually still open.

## 2027-01-02 — The same grandfather-list mechanism can fire on a new slug within 24 hours of the last one closing

`lib/active-situation.test.ts`'s `GRANDFATHERED`-exception gate closed cleanly on `himalaya-landslide`/`tamil-nadu-landslide` via PR #333 (merged 2027-01-01 02:34:43Z, confirmed in the prior run's record), and within the same day a different dossier (`kashmir-landslide`, hazard flipped to "flood" at 14:31:47Z) tripped the identical mechanism, unnoticed until this run because nobody reads `gh run list --workflow="Generated pages are current"` between scheduled runs. Traced precisely: `git log` on the one data file pinpointed the exact commit and minute the hazard changed, and `gh run list --json conclusion,createdAt` for that one workflow showed the failure starting on the very next scheduled run after.

**Do:** this mechanism is not a one-time incident to close and forget — it is a recurring class that will keep firing every time a live-tracked disaster's hazard word drifts from its frozen slug. OBSERVE should check `gh run list --workflow="Generated pages are current" --limit 20` specifically (not just the top-level `gh run list --limit 15`, which can miss the detail) every run, not only when `infra:status` happens to name it.
