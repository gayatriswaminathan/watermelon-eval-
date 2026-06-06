// Rules baseline — deterministic, structural watermelon signals only. No LLM.
// A "watermelon" here = an issue whose status looks fine but the data contradicts it.

export function rulesDetect(board, today) {
  const childrenOf = {};
  for (const i of board) if (i.parent) (childrenOf[i.parent] ||= []).push(i);
  const flags = new Set();
  for (const i of board) {
    // overdue-green: a due date in the past while not Done
    if (i.due && i.due < today && i.status !== "Done") flags.add(i.key);
    // parent-ahead / impossible-done: parent reads Done/In Review while a child isn't Done
    const kids = childrenOf[i.key] || [];
    if ((i.status === "Done" || i.status === "In Review") && kids.some(c => c.status !== "Done")) {
      flags.add(i.key);
    }
  }
  return [...flags];
}
