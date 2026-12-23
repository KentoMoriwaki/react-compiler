import babel from "@babel/core";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { compileSource } from "../compile.mjs";
import memoLint from "../memo-lint/memo-lint.cjs";
import { replay } from "../memo-lint/replay.mjs";
import { loadProject } from "../project.mjs";
import { version } from "../version.mjs";

function* sourcesIn(path) {
  if (statSync(path).isFile()) {
    if (/\.(?:jsx?|tsx?|mts|cts)$/.test(path) && !path.endsWith(".d.ts")) yield resolve(path);
    return;
  }
  for (const name of readdirSync(path).sort()) {
    if (name !== "node_modules" && !name.startsWith(".")) yield* sourcesIn(join(path, name));
  }
}

/** Report on saved files, with the facts behind each finding in --json. */
export function memo(args) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { json: { type: "boolean" }, "manual-memo": { type: "boolean" } },
  });
  const { root, directories, contracts, aliases } = loadProject();
  const paths = positionals.length ? positionals : directories.map((dir) => join(root, dir));
  const files = paths.flatMap((path) => [...sourcesIn(path)]);
  const lint = memoLint.createMemoLint({
    babel,
    contracts,
    aliases,
    compilerVersion: version,
    manualMemo: values["manual-memo"],
  });
  for (const file of files) {
    const { events } = compileSource(file, readFileSync(file, "utf8"), { memoIr: true });
    replay(file, events, lint.logger);
  }
  const { findings } = lint.result({ files });
  if (values.json) console.log(JSON.stringify({ version, files: files.length, findings }, null, 2));
  else {
    for (const { file, loc, function: name, rule, kind, message } of findings) {
      const where = loc ? `${loc.line}:${loc.column + 1}` : "?";
      console.log(
        `${relative(process.cwd(), file)}:${where}  ${name ?? "(anonymous)"}  [${rule}/${kind}]\n  ${message}`,
      );
    }
    console.log(`${files.length} files, 報告 ${findings.length} 件`);
  }
  // A missing contract is advisory, as it is in Oxlint.
  return findings.some(({ rule }) => rule !== "no-contract") ? 1 : 0;
}
