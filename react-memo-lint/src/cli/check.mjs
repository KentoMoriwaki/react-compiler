import babel from "@babel/core";
import { readFileSync } from "node:fs";
import { relative } from "node:path";
import { parseArgs } from "node:util";
import { classifyEvent, compileSource, eventDiagnostic, unselectedTargets } from "../compile.mjs";
import { collectTargets, programsForSources, sourceFiles } from "../inventory.mjs";
import detector from "../memo-lint/detector.cjs";
import { loadProject } from "../project.mjs";
import { suppressesReact } from "../suppression.mjs";
import { version } from "../version.mjs";

function suppressions(file, source) {
  if (!/(?:eslint|oxlint)/.test(source)) return [];
  const { comments } = babel.parseSync(source, {
    filename: file,
    babelrc: false,
    configFile: false,
    parserOpts: { plugins: detector.parserPluginsFor(file) },
  });
  return comments
    .filter((comment) => suppressesReact(comment.value))
    .map(({ loc }) => ({
      file,
      line: loc.start.line,
      column: loc.start.column + 1,
      kind: "LintSuppression",
      reason: "Do not suppress React rules or all lint rules.",
    }));
}

/** Compile every source and account for each component and hook in it. */
export function check(args) {
  const {
    values: { json },
  } = parseArgs({ args, options: { json: { type: "boolean" } } });
  const project = loadProject();
  const files = sourceFiles(project);
  const diagnostics = [];
  const summary = { files: files.length, version };

  const targets = collectTargets(files, programsForSources(project, files));
  const results = new Map();
  const failed = new Set();
  const skipped = new Set();
  let success = 0;
  for (const file of files) {
    const source = readFileSync(file, "utf8");
    diagnostics.push(...suppressions(file, source));
    const { events } = compileSource(file, source);
    results.set(file, events);
    for (const event of events) {
      const kind = classifyEvent(event);
      if (kind === "success") success++;
      if (kind === "failure" || kind === "skip") {
        const diagnostic = eventDiagnostic(file, event);
        diagnostics.push(diagnostic);
        (kind === "failure" ? failed : skipped).add(
          `${file}:${diagnostic.line}:${diagnostic.column}`,
        );
      }
    }
  }
  const unselected = unselectedTargets(targets, results);
  for (const target of unselected) {
    diagnostics.push({
      ...target,
      column: target.column + 1,
      kind: "Unselected",
      reason: `No Compiler event for ${target.name}`,
    });
  }
  summary.compiler = {
    success,
    failed: failed.size,
    skipped: skipped.size,
    unselected: unselected.length,
    targets: targets.length,
  };
  for (const diagnostic of diagnostics) diagnostic.file = relative(project.root, diagnostic.file);
  diagnostics.sort(
    (a, b) =>
      a.file.localeCompare(b.file)
      || a.line - b.line
      || a.column - b.column
      || a.kind.localeCompare(b.kind),
  );
  if (json) console.log(JSON.stringify({ summary, diagnostics }, null, 2));
  else {
    for (const { file, line, column, kind, reason } of diagnostics) {
      console.log(`${file}:${line}:${column} [${kind}] ${reason.split("\n")[0]}`);
    }
    console.log(JSON.stringify(summary, null, 2));
  }
  return diagnostics.length ? 1 : 0;
}
