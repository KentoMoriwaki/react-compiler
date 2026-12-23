import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { loadProject } from "../src/project.mjs";
import { reactCompiler } from "../src/vite.mjs";
import { withProject } from "./oxlint.mjs";

const main = fileURLToPath(new URL("../src/cli/main.mjs", import.meta.url));
const run = (root, ...args) =>
  spawnSync(process.execPath, [main, ...args], { cwd: root, encoding: "utf8" });
const counter = "export function Counter({n}: {n: number}) { return <p>{n}</p>; }";

test("check accounts for every function and rejects opt-outs and suppressions", () => {
  withProject({ "a.tsx": counter }, {}, (root) => {
    const { status, stdout } = run(root, "check");
    assert.equal(status, 0, stdout);
    assert.match(stdout, /"targets": 1/);
  });
  const bad = {
    "opt-out.tsx": "export function A() { 'use no memo'; return <p/>; }",
    "suppressed.tsx": `/* oxlint-disable */\n${counter}`,
    "unselected.tsx": "export const views = { a: function A() { return <p/>; } };",
  };
  withProject(bad, {}, (root) => {
    const { status, stdout } = run(root, "check");
    assert.equal(status, 1);
    assert.match(stdout, /opt-out\.tsx:1:8 \[CompileSkip\]/);
    assert.match(stdout, /suppressed\.tsx:1:1 \[LintSuppression\]/);
    assert.match(stdout, /unselected\.tsx:1:27 \[Unselected\]/);
  });
});

test("memo and inspect run from the project directory", () => {
  const dropped = `import { useState } from "react";
export function useCanvas(entries: string[]) {
  const files = canvasFiles(entries);
  const [placed] = useState(0);
  return { files, rects: layoutCards(files, placed) };
}`;
  withProject({ "a.tsx": counter, "b.ts": dropped }, {}, (root) => {
    const memo = run(root, "memo");
    assert.equal(memo.status, 1);
    assert.match(
      memo.stdout,
      /src\/b\.ts:3:3 {2}useCanvas {2}\[dropped-memo\/unfrozen-across-hooks\]/,
    );
    const inspect = run(root, "inspect", "Counter", "--file", "src/a.tsx");
    assert.equal(inspect.status, 0, inspect.stderr);
    assert.match(inspect.stdout, /return {2}cache \[n\]/);
  });
});

test("a misspelled config fails instead of checking nothing", () => {
  for (const config of [{ contract: {} }, { directories: [] }])
    withProject({}, config, (root) => assert.throws(() => loadProject(root)));
});

test("the Vite plugin compiles for SSR too, and rejects what the Compiler leaves out", async () => {
  const bundle = (code, ssr) =>
    withProject({ "a.tsx": code }, {}, async (root) => {
      const { output } = await build({
        configFile: false,
        root,
        logLevel: "silent",
        plugins: reactCompiler({ root }),
        build: {
          write: false,
          minify: false,
          ...(ssr
            ? { ssr: join(root, "src/a.tsx") }
            : { lib: { entry: join(root, "src/a.tsx"), formats: ["es"] } }),
          rolldownOptions: { external: /^react/ },
        },
      }).then((result) => [result].flat()[0]);
      return output.map((item) => item.code).join("\n");
    });
  for (const ssr of [false, true])
    assert.match(await bundle(counter, ssr), /react\/compiler-runtime/);
  await assert.rejects(
    bundle("export function A({n}: {n: {x: number}}) { n.x = 1; return <p>{n.x}</p>; }"),
    /rejected a transform:[^]*\[CompileError\]/,
  );
  await assert.rejects(
    bundle("export function A() { 'use no memo'; return <p/>; }"),
    /rejected a transform:[^]*\[CompileSkip\]/,
  );
  await assert.rejects(bundle("export const value = 1;"), /No CompileSuccess events/);
});
