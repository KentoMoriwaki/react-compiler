// 直す前（*Before と limits.tsx）は、期待したルールと種類で報告される。
// 直した後（*After、*Ok、補助の関数）は、報告 0 件で、コンパイルに成功している。
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { test } from "node:test";
import babel from "@babel/core";
import { compileSource } from "../src/compile.mjs";
import memoLint from "../src/memo-lint/memo-lint.cjs";
import { replay } from "../src/memo-lint/replay.mjs";
import { memoRules } from "../src/memo-lint/rules.mjs";
import { oxlint } from "./oxlint.mjs";

const contracts = {
  "use-lane#useLane": {
    returns: "unstable",
    reason: "毎回新しい object を返す",
    props: { promise: { returns: "stable" }, invalidate: { returns: "stable" } },
  },
  "react-router#useParams": {
    returns: "unstable",
    reason: "Route の外では毎回新しい {} を返す",
    props: { "*": { returns: "stable" } },
  },
  "some-ui#useRender": { returns: "unstable", reason: "element を毎回作る" },
  "react-hook-form#useForm": {
    returns: "unstable",
    props: {
      register: { returns: "stable" },
      control: { returns: "stable" },
      handleSubmit: { returns: "stable" },
      watch: { returns: "stable" },
    },
  },
  "react-hook-form#useWatch": { returns: "stable" },
  "@tanstack/react-table#useReactTable": { returns: "stable" },
  "@tanstack/react-virtual#useVirtualizer": { returns: "stable" },
};

// 関数 → 期待する報告（rule/kind）。ここにない関数は、報告 0 件でなければならない
const expected = {
  "hook-order.tsx": {
    useCanvasBefore: ["dropped-memo/unfrozen-across-hooks"],
    useCreatingBefore: ["dropped-memo/unfrozen-across-hooks"],
    useToolbarBefore: ["dropped-memo/unfrozen-across-hooks"],
    SpaceBefore: ["dropped-memo/hoisted-hook-value"],
    useSelectionBefore: ["dropped-memo/unfrozen-hook-input"],
    ExplorerBefore: ["dropped-memo/ref-across-hooks"],
    SearchBefore: ["dropped-memo/use-in-expression"],
    MaterialBefore: ["dropped-memo/unfrozen-hook-input"],
    MenuButtonBefore: ["dropped-memo/rest-param-across-hooks"],
    SpaceTwoBefore: ["dropped-memo/hoisted-hook-value", "dropped-memo/hoisted-hook-value"],
    HoistedFnBefore: ["dropped-memo/hoisted-declaration"],
    TreeFocusBefore: ["dropped-memo/ref-across-hooks"],
    SidePanelBefore: ["dropped-memo/unfrozen-across-hooks", "dropped-memo/unfrozen-across-hooks"],
  },
  "compile.tsx": {
    useVisibleBefore: ["compile/hook-not-compiled"],
    useCountBefore: ["compile/opted-out"],
    ListBefore: ["compile/frozen-value-mutated"],
    useNoForgetBefore: ["compile/opted-out"],
    HoistedRefBefore: ["compile/used-before-declaration"],
  },
  "selection.tsx": {
    Waiting: ["compile/not-selected"],
    Loading: ["compile/not-selected"],
    ObservedInner: ["compile/not-selected"],
    "(anonymous)": ["compile/not-selected"],
    "panes.waiting": ["compile/not-selected"],
  },
  "selection-after.tsx": {},
  "manual-memo.tsx": {
    ExtraBefore: ["compile/memo-extra-dependency"],
    MissingBefore: ["compile/memo-missing-dependency"],
    LifetimeBefore: ["manual-memo/lifetime-memo", "manual-memo/lifetime-memo"],
    LifetimeStatementsBefore: ["manual-memo/lifetime-memo"],
    ItemView: ["manual-memo/custom-compare"],
  },
  "compile-optout.tsx": {
    "(file)": ["compile/opted-out"],
  },
  "hook-result.tsx": {
    LaneBefore: ["unstable-hook-result/used-whole"],
    StateBefore: ["unstable-hook-result/used-whole"],
    ParamsBefore: ["unstable-hook-result/used-whole"],
    RenderBefore: ["unstable-hook-result/used-as-input"],
    NoContractCase: ["no-contract/library-hook"],
    LaneMethodBefore: ["unstable-hook-result/whole-dependency"],
    ToastCase: ["no-contract/library-hook"],
  },
  "limits.tsx": {
    L01Table: ["compile/incompatible-library"],
    L02Virtual: ["compile/incompatible-library"],
    L03FormWatch: ["compile/incompatible-library"],
    L17PassRefToFn: ["compile/ref-passed-to-function"],
    L44bChildWritesRefPropNoSuffix: ["compile/unrecognized-ref"],
    L08Getter: ["compile/unsupported-syntax"],
    L11LocalClass: ["compile/unsupported-syntax"],
    L15UseInLoop: ["dropped-memo/use-in-loop"],
  },
  "limits-after.tsx": {},
};

const sources = Object.fromEntries(
  Object.keys(expected).map((name) => [
    name,
    readFileSync(new URL(`fixtures/${name}.txt`, import.meta.url), "utf8"),
  ]),
);
const compiled = new Map();
function lint(manualMemo) {
  const linter = memoLint.createMemoLint({ babel, contracts, manualMemo });
  for (const [name, source] of Object.entries(sources)) {
    const { events } = compileSource(`/${name}`, source, { memoIr: true });
    replay(`/${name}`, events, linter.logger);
    compiled.set(
      name,
      new Set(events.filter((e) => e.kind === "CompileSuccess").map((e) => e.fnName)),
    );
  }
  return linter.result({
    files: Object.keys(sources).map((name) => `/${name}`),
    astFor: (file) =>
      babel.parseSync(sources[basename(file)], {
        filename: file,
        babelrc: false,
        configFile: false,
        parserOpts: { plugins: ["typescript", "jsx"] },
      }),
  }).findings;
}
const findings = lint(true);

for (const [name, functions] of Object.entries(expected)) {
  test(`${name}: every function is reported as expected or compiles cleanly`, () => {
    const actual = {};
    for (const f of findings.filter((f) => basename(f.file) === name))
      (actual[f.function ?? "(anonymous)"] ??= []).push(`${f.rule}/${f.kind}`);
    for (const kinds of [...Object.values(actual), ...Object.values(functions)]) kinds.sort();
    assert.deepEqual(actual, functions);
    if (functions["(file)"]) return;
    for (const [, fn] of sources[name].matchAll(/^(?:export )?function ((?:use|[A-Z])\w*)\(/gm))
      if (!functions[fn]) assert.ok(compiled.get(name).has(fn), `${fn} was not compiled`);
  });
}

test("findings use listed kinds and say what was found, not how to fix it", () => {
  for (const f of findings) {
    assert.ok(memoLint.RULES[f.rule]?.includes(f.kind), `${f.rule}/${f.kind}`);
    assert.doesNotMatch(f.message, /してください/);
  }
});

test("the manual-memo checks run only when asked for", () => {
  assert.ok(findings.some((f) => f.rule === "manual-memo"));
  assert.ok(!lint(false).some((f) => f.rule === "manual-memo"));
});

test("every kind has instructions", () => {
  const docs = readFileSync(new URL("../docs/memo-lint.md", import.meta.url), "utf8");
  for (const [rule, kinds] of Object.entries(memoLint.RULES))
    for (const kind of kinds) assert.match(docs, new RegExp(`^### ${rule}/${kind}$`, "m"));
});

test("a compiled function without its snapshot is an error, not a clean result", () => {
  const { events } = compileSource("/a.tsx", "export const A = () => <p />;", { memoIr: true });
  const { logger } = memoLint.createMemoLint({ babel });
  assert.doesNotThrow(() => replay("/a.tsx", events, logger));
  for (const memoIr of [null, { ...events[0].memoIr, prunedScopes: undefined }])
    assert.throws(
      () => replay("/a.tsx", [{ ...events[0], memoIr }], logger),
      /no memoization snapshot/,
    );
});

test("Oxlint reports the same findings at the same places", () => {
  const order = (a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b));
  assert.deepEqual(
    oxlint(sources, { contracts })
      .filter((m) => Object.hasOwn(memoRules, m.rule))
      .map((m) => [m.file, m.rule, m.severity, m.line, m.column, m.message])
      .sort(order),
    findings
      .filter((f) => f.rule !== "manual-memo")
      .map((f) => [
        basename(f.file),
        f.rule,
        f.rule === "no-contract" ? "warning" : "error",
        f.loc?.line ?? 1,
        (f.loc?.column ?? 0) + 1,
        `[${f.rule}/${f.kind}] ${f.message}`,
      ])
      .sort(order),
  );
});
