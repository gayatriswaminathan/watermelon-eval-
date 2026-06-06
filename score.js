// Scoring: precision / recall / groundedness against ground-truth labels.

export function score(pred, truth, boardKeys) {
  const P = new Set(pred), T = new Set(truth);
  let tp = 0, fp = 0, fn = 0, ungrounded = 0;
  for (const k of P) {
    if (!boardKeys.has(k)) ungrounded++;   // flagged a key not on the board = hallucination
    if (T.has(k)) tp++; else fp++;
  }
  for (const k of T) if (!P.has(k)) fn++;
  return { tp, fp, fn, ungrounded };
}

export function aggregate(rows) {
  const s = rows.reduce((a, r) => ({
    tp: a.tp + r.tp, fp: a.fp + r.fp, fn: a.fn + r.fn, ung: a.ung + r.ungrounded
  }), { tp: 0, fp: 0, fn: 0, ung: 0 });
  const prec = s.tp + s.fp ? s.tp / (s.tp + s.fp) : 1;
  const rec = s.tp + s.fn ? s.tp / (s.tp + s.fn) : 1;
  const f1 = prec + rec ? 2 * prec * rec / (prec + rec) : 0;
  const grounded = s.tp + s.fp ? 1 - s.ung / (s.tp + s.fp) : 1;
  return { ...s, prec, rec, f1, grounded };
}
