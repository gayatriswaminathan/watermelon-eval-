// LLM detector — sends a board to Claude and returns the issue keys it flags as watermelon.
// Requires ANTHROPIC_KEY in the environment. Lifted from the ChatTPM Worker's analysis prompt.

const MODEL = "claude-sonnet-4-6";

export async function claudeDetect(board, today, apiKey = process.env.ANTHROPIC_KEY) {
  if (!apiKey) throw new Error("ANTHROPIC_KEY not set");
  const prompt = `You are a Director of Technical Program Management. Today is ${today}.
Below is a Jira board as JSON. Identify the issues that are "watermelon" — their status looks fine
(green/on-track) but the data says otherwise: e.g. a due date already passed; a parent/status ahead of its
children; a "Done" that can't be true; or a comment that contradicts a green status.
Return ONLY JSON: {"watermelon":["ISSUE-KEY", ...]} — just the keys you'd flag, nothing else.
Only use keys that appear in the board.

BOARD:
${JSON.stringify(board, null, 1)}`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: MODEL, max_tokens: 500, messages: [{ role: "user", content: prompt }] }),
  });
  if (!res.ok) throw new Error(`Claude ${res.status}: ${(await res.text()).slice(0, 160)}`);
  const data = await res.json();
  const text = data.content.map(c => c.text || "").join("");
  const parsed = JSON.parse(text.replace(/^```json?/i, "").replace(/```$/, "").trim());
  return parsed.watermelon || [];
}
