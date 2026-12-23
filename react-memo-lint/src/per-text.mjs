/**
 * Share one result between the rules of a file. Keyed by the current text, so
 * an editor's unsaved changes are analyzed again.
 */
export function perText(compute) {
  const cache = new Map();
  return (context) => {
    const { filename, sourceCode } = context;
    const { text } = sourceCode;
    const entry = cache.get(filename);
    if (entry?.text === text) return entry.result;
    const result = compute(filename, text, context);
    cache.delete(filename);
    cache.set(filename, { text, result });
    if (cache.size > 10) cache.delete(cache.keys().next().value);
    return result;
  };
}
