// Evaluates the small, consistent set of config.showIf patterns used across the real form
// content (see files from boss/_converted/*): "<key> != <value>", "<key> <= <number>",
// "<key> in [a, b, c]". Anything else (e.g. weekly's "any commitment_status in [...]", which
// checks a per-commitment map rather than a plain value) is intentionally not parsed — this
// fails open (always show) rather than risk hiding a question that should be answerable.
// No framework imports — shared by client and server.
export function shouldShowQuestion(
  config: Record<string, unknown> | undefined,
  answersByKey: Record<string, unknown>
): boolean {
  const showIf = config?.showIf;
  if (typeof showIf !== "string") return true;
  return evalShowIf(showIf.trim(), answersByKey);
}

function evalShowIf(expr: string, answersByKey: Record<string, unknown>): boolean {
  let m = expr.match(/^(\w+)\s*!=\s*(.+)$/);
  if (m) {
    const [, key, rawValue] = m;
    return String(answersByKey[key] ?? "").trim() !== rawValue.trim();
  }

  m = expr.match(/^(\w+)\s*<=\s*(-?\d+(?:\.\d+)?)$/);
  if (m) {
    const [, key, num] = m;
    const v = answersByKey[key];
    if (typeof v !== "number") return true; // not answered yet — fail open
    return v <= Number(num);
  }

  m = expr.match(/^(\w+)\s*in\s*\[(.+)\]$/);
  if (m) {
    const [, key, list] = m;
    const options = list.split(",").map((s) => s.trim());
    return options.includes(String(answersByKey[key] ?? "").trim());
  }

  return true;
}
