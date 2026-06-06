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

## Results

*Rules numbers are computed and deterministic (reproduce with `node run.js`). The LLM column below is from **recorded** Claude detections shipped in `llm_outputs.json` — illustrative until you run `--live` with your own key, which produces real model numbers.*

| Detector | Precision | Recall | F1 | FP rate (control boards) | Groundedness |
|---|---|---|---|---|---|
| Rules baseline | **100%** | 80% | 0.89 | 0% | 100% |
| LLM (Claude) | 71% | **100%** | 0.83 | 14% | 100% |

Per-board:

| Board | true watermelons | rules flagged | LLM flagged |
|---|---|---|---|
| real-sam1 | SAM1-5, SAM1-2 | SAM1-2, SAM1-5 | SAM1-5, SAM1-2, **SAM1-4** |
| real-kan (control) | — | — | **KAN-4** |
| syn-healthy (control) | — | — | — |
| syn-impossible-done | E-1 | E-1 | E-1 |
| syn-overdue-green | T-2 | T-2 | T-2 |
| syn-comment-contradiction | T-3 | *(missed)* | T-3 |

## The honest finding

- **Rules are perfectly precise but blind.** They nail every *structural* watermelon (overdue, impossible-done, parent-ahead) with zero false positives — but they completely miss `syn-comment-contradiction`, where the status field is green and only a free-text comment ("blocked on the vendor, no ETA") reveals the truth. A rule can't read that.
- **The LLM's entire recall advantage comes from that one case.** Its 100% recall vs. the baseline's 80% is *only* the comment-contradiction board. That's the real, narrow place an LLM earns its cost: unstructured signal a rule can't encode.
- **But the LLM cries wolf.** It over-flags (precision 71%): it invented a watermelon on `real-kan` — a board that's honestly just unstarted, not lying — and added a debatable flag on `real-sam1`. On a healthy/honest board, that's a 14% false-positive rate. A TPM who gets false alarms stops trusting the tool.
- **Groundedness held (100%)** in this run — every flagged key existed on its board, no hallucinated tickets. That's the check that matters most and the one to watch as boards get bigger.

**Conclusion:** the right design isn't "LLM replaces rules." It's a **hybrid** — rules for the structural signals (cheap, precise, auditable), and the LLM scoped to the *unstructured* signal (comments, descriptions) where rules are blind. "Know when *not* to use the model" is the result.

## Limitations (read these)

- n = 6 is a smoke test, not a benchmark. A credible version is ~30 boards with two labelers and inter-rater agreement.
- The LLM column shipped here is recorded, not a live run — `--live` produces the real numbers.
- Labels encode one person's judgment of "watermelon"; that rubric is itself worth debating.

MIT licensed. Built as an honest artifact, not a product.
