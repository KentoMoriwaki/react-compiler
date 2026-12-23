import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it, test } from "node:test";
import { RuleTester } from "oxlint/plugins-dev";
import ts from "typescript";
import { classifyEvent, compileSource, unselectedTargets } from "../src/compile.mjs";
import { collectTargets } from "../src/inventory.mjs";
import { perText } from "../src/per-text.mjs";
import { rules } from "../src/rules.mjs";
import { suppressesReact } from "../src/suppression.mjs";
import { oxlint } from "./oxlint.mjs";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
const tester = new RuleTester();
const fixture = (code) => ({ code, filename: "fixture.tsx" });
const bad = (code, count = 1) => ({
  ...fixture(code),
  errors: Array.from({ length: count }, () => ({ messageId: "violation" })),
});
function check(name, valid, invalid) {
  tester.run(name, rules[name], { valid: valid.map(fixture), invalid });
}

check(
  "no-manual-memoization",
  [
    "import {useState} from 'react'; const [x] = useState(1);",
    "import {memo} from './helper'; memo(x);",
    "import React from 'react'; function foo(React: any) { return React.memo(x); }",
    "const obj = {useMemo: 1}; console.log(obj.useMemo);",
  ],
  [
    bad("import {useMemo as cache} from 'react'; cache(() => 1, []);"),
    bad("import {useCallback} from 'react';"),
    bad("import * as R from 'react'; R.memo(Component);"),
    bad("import React from 'react'; React['useMemo'](() => 1, []);"),
    bad("import React from 'react'; const R = React; R.memo(Component);"),
    bad("import React from 'react'; const {useCallback: cb} = React;"),
    bad("export {memo as wrap} from 'react';"),
  ],
);

check(
  "no-compiler-opt-out",
  [
    "function Component() { return <div>use no memo</div>; }",
    "function Component() { const text = 'use no memo'; return <div>{text}</div>; }",
    "function Component() { return <div/>; }",
  ],
  [
    bad("function Component() { 'use no memo'; return <div/>; }"),
    bad("'use no memo'; export function Component() { return <div/>; }"),
    bad("function Component() { 'use no forget'; return <div/>; }"),
  ],
);

check(
  "no-effect-derived-dependencies",
  [
    "import {useEffect} from 'react'; function Comp({id}: Props){ useEffect(() => read(id), [id]); }",
    "import {useEffect, useState} from 'react'; function Comp(props: Props){ const [count] = useState(0); const {id} = props; const alias = count; useEffect(() => read(id, alias), [id, alias]); }",
    "import {useEffect} from 'react'; function Comp(){ const {data} = useQuery(); const item = data.item; useEffect(() => read(item.id), [item.id]); }",
    "import * as R from 'react'; function Comp(props: Props){ R.useLayoutEffect(() => read(props.id), [props.id]); }",
    "import {useEffect} from 'react'; function Comp(){ useEffect(() => connect(), []); }",
    "import {useEffect} from 'react'; function Comp(props: Props){ useEffect(() => read(props.current), [props.current]); }",
    "import React from 'react'; function Comp(props: Props){ const {useEffect: effect} = React; effect(() => read(props.id), [props.id]); }",
    "function notReact(){ const val = 42; useEffect(() => read(val), [val]); }",
  ],
  [
    bad(
      "import {useEffect} from 'react'; function Comp({id}: Props){ const options = create(id); useEffect(() => connect(options), [options]); }",
    ),
    bad(
      "import {useEffect as onEffect} from 'react'; function Comp(props: Props){ const key = JSON.stringify(props); onEffect(() => connect(key), [key]); }",
    ),
    bad(
      "import {useLayoutEffect} from 'react'; function Comp({id}: Props){ const key = id + 'suffix'; useLayoutEffect(() => connect(key), [key]); }",
    ),
    bad(
      "import {useEffect, useRef} from 'react'; function Comp(){ const ref = useRef(0); useEffect(() => read(ref.current), [ref.current]); }",
    ),
    bad(
      "import {useEffect} from 'react'; function Comp({id}: Props){ const deps = [id]; useEffect(() => read(id), deps); }",
    ),
    bad(
      "import {useEffect} from 'react'; function Comp(props: Props){ const {id, ...rest} = props; useEffect(() => read(rest), [rest]); }",
    ),
    bad(
      "import {useEffect} from 'react'; function Comp(props: Props){ const {id = compute()} = props; useEffect(() => read(id), [id]); }",
    ),
    bad(
      "import React from 'react'; function Comp(props: Props){ const {useEffect: effect} = React; const x = compute(props); effect(() => read(x), [x]); }",
    ),
    bad(
      "import {useEffect} from 'react'; function Comp({id}: Props){ useEffect(() => read(id + 1), [id + 1]); }",
    ),
    bad(
      "import {useEffect} from 'react'; function Comp({id}: Props){ const nested = {id}; const x = nested.id; useEffect(() => read(x), [x]); }",
    ),
  ],
);

check(
  "flat-jsx-map",
  [
    "items.map(item => <Row key={item.id} item={item} onSelect={select}/>);",
    "items.map(item => <li key={item.id} onClick={() => select(item.id)}>{item.name.toUpperCase()}</li>);",
    "items.map(item => item.visible ? <Row item={item}/> : null);",
    "items.map(item => <Row item={active ? item : fallback} label={item.label ?? defaultLabel}/>);",
    "items.map(item => { const alias = item; return <Row item={alias}/>; });",
    "items.map(item => ({name: item.name}));",
    "items.map(item => <Row key={item.id} label={`row:${item.name}`} count={item.count + 1}/>);",
  ],
  [
    bad("items.map(item => <Row onSelect={() => select(item.id)}/>);"),
    bad("items.map(item => <Row options={{name: item.name}}/>);"),
    bad("items.map(item => <Row ids={[item.id]}/>);"),
    bad("items.map(item => { const {id, ...rest} = item; return <Row value={rest}/>; });"),
    bad("items.map(item => <Row value={new Map()}/>);"),
    bad(
      "items.map(item => { const options = {name: item.name}; return <Row options={options}/>; });",
    ),
    bad("items.map(item => <div><Icon/>{item.name}</div>);"),
    bad("items.map(item => <><Row item={item}/></>);"),
    bad("items.map(item => { return item.ok ? <div><span/></div> : null; });"),
    bad("items.map(item => <Row render={<div/>}/>);"),
    bad("items.map(item => { const element = <div><Icon/></div>; return element; });"),
    bad("function row(item: Item) { return <div><Icon/></div>; } items.map(row);"),
  ],
);

test("suppressions of React rules are found in both directive syntaxes", () => {
  for (const comment of [
    " eslint-disable ",
    " eslint-disable-next-line react-hooks/exhaustive-deps -- reason",
    " eslint react-hooks/exhaustive-deps: off ",
    " oxlint-disable ",
    "* oxlint-disable ",
    " oxlint-disable-next-line react-memo/no-lint-suppression",
  ])
    assert.ok(suppressesReact(comment), comment);
  assert.ok(!suppressesReact(" eslint-disable-next-line react-refresh/only-export-components"));
  assert.ok(!suppressesReact(" oxlint-disable no-console"));
});

test("lint and build agree on representative code", () => {
  const cases = [
    [
      "import {useState} from 'react'; export function Counter(){ const [n] = useState(0); return <p>{n}</p>; }",
      "success",
      null,
    ],
    [
      "export function Search(){ const f = () => { try { work(); } finally { finish(); } }; return <button onClick={f}/>; }",
      "failure",
      "todo",
    ],
    [
      "import {useCallback} from 'react'; export function Ref({resetKey}: {resetKey: string}) { const ref = useCallback((node: HTMLDivElement | null) => node?.scrollIntoView(), [resetKey]); return <div ref={ref}/>; }",
      "failure",
      "memo-dependencies",
    ],
    ["export function Search(){ 'use no memo'; return <div/>; }", "skip", "no-compiler-opt-out"],
    [
      "export function Search(){ const f = () => { try { work()?.x ?? 0; } catch { fallback(); } }; return <button onClick={f}/>; }",
      "success",
      null,
    ],
  ];
  const reports = oxlint(Object.fromEntries(cases.map(([code], i) => [`${i}.tsx`, code])));
  for (const [index, [code, expected, rule]] of cases.entries()) {
    const { events, code: compiled } = compileSource("fixture.tsx", code);
    assert.ok(events.map(classifyEvent).includes(expected), JSON.stringify(events));
    if (expected === "success") assert.match(compiled, /react\/compiler-runtime/);
    const reported = reports.filter((m) => m.file === `${index}.tsx`).map((m) => m.rule);
    if (rule) assert.ok(reported.includes(rule), reported.join());
    else assert.deepEqual(reported, []);
  }
});

test("coverage catches missing selection but not exported successful functions, explicit skips or ordinary functions", () => {
  const dir = mkdtempSync(join(tmpdir(), "react-memo-lint-"));
  try {
    const f = join(dir, "fixture.tsx");
    const other = join(dir, "other.tsx");
    const code = `import {Missing as Alias} from './other';
export function Comp() { return <Alias/>; }
export function useValue(x: number) { return {x}; }
export const components = { div: function Mapped() { return <div/>; } };
export function Excluded() { 'use no memo'; return <div/>; }
export function ordinary(x: number) { return {x}; }
export class Boundary { render() { return <div/>; } }`;
    const otherCode = "export function Missing() { return null; }";
    writeFileSync(f, code);
    writeFileSync(other, otherCode);
    const program = ts.createProgram([f, other], {
      jsx: ts.JsxEmit.Preserve,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      module: ts.ModuleKind.ESNext,
      noLib: true,
      types: [],
    });
    const targets = collectTargets([f, other], [program]);
    assert.deepEqual(
      targets.map((target) => target.name).sort((a, b) => a.localeCompare(b)),
      ["Comp", "Excluded", "Mapped", "Missing", "useValue"],
    );
    const results = new Map([
      [f, compileSource(f, code).events],
      [other, compileSource(other, otherCode).events],
    ]);
    assert.deepEqual(
      unselectedTargets(targets, results)
        .map((target) => target.name)
        .sort((a, b) => a.localeCompare(b)),
      ["Mapped", "Missing", "useValue"],
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("typed JSX map distinguishes primitive-returning calls, new references, and existing ones", () => {
  const code = `type Item = { id: string };
declare const items: Item[];
declare const map: ReadonlyMap<string, Item>;
declare function primitive(item: Item): string;
declare function fresh(item: Item): Item;
declare const fallback: Item;
declare const active: boolean;
items.map(item => <Row value={primitive(item)} />);
items.map(item => <Row value={fresh(item)} />);
items.map(item => <Row value={map.get(item.id) ?? fallback} />);
items.map(item => <Row value={active ? item : fallback} />);
items.map(item => { const selected = map.get(item.id); return <Row value={selected} />; });`;
  assert.deepEqual(
    oxlint({ "fixture.tsx": code }).map((message) => [message.rule, message.line]),
    [["flat-jsx-map", 9]],
  );
});

test("compiler event classification fails closed on new events", () => {
  for (const kind of ["CompileError", "PipelineError", "TransformError"])
    assert.equal(classifyEvent({ kind }), "failure");
  assert.throws(() => classifyEvent({ kind: "NewUnknownEvent" }), /Unrecognized/);
});

test("rules share one result per text and follow unsaved changes", () => {
  let runs = 0;
  const lengthOf = perText((filename, text) => {
    runs++;
    return text.length;
  });
  const context = (text) => ({ filename: "a.tsx", sourceCode: { text } });
  assert.equal(lengthOf(context("one")), 3);
  assert.equal(lengthOf(context("one")), 3);
  assert.equal(runs, 1);
  assert.equal(lengthOf(context("three")), 5);
  assert.equal(runs, 2);
});
