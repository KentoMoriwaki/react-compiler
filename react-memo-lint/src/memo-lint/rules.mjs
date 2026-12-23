import babel from "@babel/core";
import { dirname } from "node:path";
import { compileSource } from "../compile.mjs";
import { perText } from "../per-text.mjs";
import { findProject } from "../project.mjs";
import { version } from "../version.mjs";
import detector from "./detector.cjs";
import { createMemoLint } from "./memo-lint.cjs";
import { replay } from "./replay.mjs";

// Only findings stay in the cache. The AST and the IR belong to one text.
const findings = perText((filename, text) => {
  const project = findProject(dirname(filename));
  const lint = createMemoLint({
    babel,
    contracts: project?.contracts,
    aliases: project?.aliases,
    compilerVersion: version,
  });
  const { events } = compileSource(filename, text, { memoIr: true });
  replay(filename, events, lint.logger);
  const ast = babel.parseSync(text, {
    filename,
    babelrc: false,
    configFile: false,
    parserOpts: { plugins: detector.parserPluginsFor(filename) },
  });
  return lint.result({ files: [filename], astFor: () => ast }).findings;
});

function memoRule(rule) {
  return {
    meta: { type: "problem", schema: [] },
    create(context) {
      return {
        Program(node) {
          for (const finding of findings(context)) {
            if (finding.rule !== rule) continue;
            context.report({
              node,
              loc: finding.loc ?? node.loc.start,
              message: `[${rule}/${finding.kind}] ${finding.message}`,
            });
          }
        },
      };
    },
  };
}

export const memoRules = {
  compile: memoRule("compile"),
  "dropped-memo": memoRule("dropped-memo"),
  "unstable-hook-result": memoRule("unstable-hook-result"),
  "no-contract": memoRule("no-contract"),
};
