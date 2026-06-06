// Run the eval: rules baseline vs LLM, scored against labeled fixtures.
//   node run.js            -> uses recorded LLM outputs (offline, illustrative)
//   node run.js --live     -> calls Claude live (needs ANTHROPIC_KEY) for real LLM numbers
import { readFileSync } from "node:fs";
import { rulesDetect } from "./rules.js";
import { score, aggregate } from "./score.js";
import { claudeDetect } from "./detect.js";

const live = process.argv.includes("--live");
const { today, fixtures } = JSON.parse(readFileSync(new URL("./fixtures.json", import.meta.url)));
const recorded = JSON.parse(readFileSync(new URL("./llm_outputs.json", import.meta.url))).outputs;

async function llmDetect(f) {
  if (live) return await claudeDetect(f.board, today);
  return recorded[f.id] || [];
}

function runDetector(name, predsById) {
  const rows = fixtures.map(f => {
    const boardKeys = new Set(f.board.map(i => i.key));
    return { id: f.id, ...score(predsById[f.id], f.labels, boardKeys) };
  });
  return { name, agg: aggregate(rows) };
}

// false-positive rate on the control boards (labels = [])
function fpRateControls(predsById) {
  let fp = 0, n = 0;
  for (const f of fixtures.filter(x => x.labels.length === 0)) {
    n += f.board.length;
    fp += (predsById[f.id] || []).length;
  }
  return n ? fp / n : 0;
}

const rulesPreds = Object.fromEntries(fixtures.map(f => [f.id, rulesDetect(f.board, today)]));
const llmPreds = Object.fromEntries(await Promise.all(fixtures.map(async f => [f.id, await llmDetect(f)])));

const rules = runDetector("Rules baseline", rulesPreds);
const llm = runDetector(live ? "LLM (Claude, live)" : "LLM (Claude, recorded)", llmPreds);

const pct = x => (x * 100).toFixed(0) + "%";
console.log(`\nWatermelon detection eval — ${fixtures.length} boards, today=${today}\n`);
console.log("Detector                  Precision  Recall    F1    FP(controls)  Grounded");
for (const [r, preds] of [[rules, rulesPreds], [llm, llmPreds]]) {
  console.log(
    r.name.padEnd(25),
    pct(r.agg.prec).padStart(8),
    pct(r.agg.rec).padStart(8),
    r.agg.f1.toFixed(2).padStart(6),
    pct(fpRateControls(preds)).padStart(12),
    pct(r.agg.grounded).padStart(10),
  );
}
console.log("\nPer-board (true vs flagged):");
for (const f of fixtures) {
  console.log(` ${f.id.padEnd(24)} true=[${f.labels}]  rules=[${rulesPreds[f.id]}]  llm=[${llmPreds[f.id]}]`);
}
