// Check both directive syntaxes. The source audit also calls this, because a
// blanket disable in the source can suppress Oxlint's own diagnostic.
export function suppressesReact(value) {
  const text = value.replace(/^[\s*]+/, "").trim();
  const affectsReact = (s) => /(?:^|[\s,'"])(?:react-hooks|react-memo)\//.test(s);
  const disable = /^(?:eslint|oxlint)-disable(?:-next-line|-line)?(?:\s|$)([^]*)$/.exec(text);
  if (disable) {
    const rules = disable[1].split(/\s+--\s+/)[0].trim();
    return !rules || rules.startsWith("--") || affectsReact(rules);
  }
  return /^(?:eslint|oxlint)\s+/.test(text) && affectsReact(text);
}
