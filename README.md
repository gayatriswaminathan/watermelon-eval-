# watermelon-eval

**Can an LLM detect "watermelon" status in a Jira board — green on the outside, red on the inside — and how well?**

A small, honest evaluation. It pits a dumb **rules baseline** against an **LLM detector (Claude)** on a set of labeled Jira board snapshots, and scores both on precision, recall, and groundedness. The point isn't to prove an LLM is magic — it's to measure *where it actually helps and where it doesn't*.

> "Watermelon status" is program-management slang: a project reported as 🟢 green whose underlying data is red — an unowned item on the critical path, a date that already slipped, a "Done" that can't be true, a parent marked further along than its children.

## Why this exists

This started as an attempt to build a polished AI *product*. The honest lesson: a website that wraps an LLM call showcases nothing, and "I built an app" is not a signal. So this repo throws that away and keeps the only part with substance — **a rigorous eval, with a baseline and real numbers, and an honest account of the failure modes.**

## What's in it

| File | What it does |
|---|---|
| `fixtures.json` | 6 labeled boards: 2 real (from Jira), 4 synthetic/adversarial, each with ground-truth watermelon labels + reasons |
| `rules.js` | Deterministic baseline — structural signals only (overdue-but-not-done, parent-ahead-of-children / impossible-done) |
| `detect.js` | LLM detector — sends a board to Claude, returns the keys it flags |
| `score.js` | precision / recall / groundedness |
| `run.js` | runs both detectors, scores against labels, prints the table |

## Run it

```bash
node run.js            # offline: rules computed live + recorded LLM outputs (illustrative)
ANTHROPIC_KEY=sk-... node run.js --live   # real model run replaces the recorded LLM column
```

## Result

**Rules baseline — measured** (reproduce with `node run.js`):

| Precision | Recall | False alarms on healthy boards | Groundedness |
|---|---|---|---|
| 100% | 80% | 0% | 100% |

The rules catch every *structural* watermelon — overdue-but-not-done, a "Done" parent over an unstarted child, a parent ahead of its children — with zero false alarms.

**The one thing rules can't catch:** a board whose status is green and whose only tell is a buried comment — *"blocked on the vendor, no ETA."* A rule can't read that. That's the gap an LLM is meant to fill.

**Does the LLM actually fill it?** That's what this repo measures. Run `node run.js --live` (needs an Anthropic API key) to score Claude against the same labels. What we expect: the LLM catches the comment case rules miss (better recall) but over-flags on boards that are honestly just unstarted (worse precision) — so the right design is a **hybrid**: rules for structure, the LLM only for the unstructured signal rules are blind to.

## Limitations (read these)

- n = 6 is a smoke test, not a benchmark. A credible version is ~30 boards with two labelers and inter-rater agreement.
- The LLM column shipped here is recorded, not a live run — `--live` produces the real numbers.
- Labels encode one person's judgment of "watermelon"; that rubric is itself worth debating.

MIT licensed. Built as an honest artifact, not a product.
