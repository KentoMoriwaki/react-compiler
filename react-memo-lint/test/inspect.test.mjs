import assert from "node:assert/strict";
import { test } from "node:test";
import { compileTarget, functionsIn, inspect, impact, differences } from "../src/inspect.mjs";

function analyze(source, name = "Demo") {
  const file = "fixture.tsx";
  const [fn] = functionsIn(file, source, name);
  const { compiled, success, ir } = compileTarget(file, source, fn, true);
  return { rows: inspect(fn, compiled, success), ir, compiled, success, fn };
}

test("inspect follows generated aliases and shared guards back to the source", () => {
  const { rows, ir, compiled, success, fn } = analyze(`
    export function Demo({a,b}){
      const first=compute(a);
      const second=calc(first,b);
      return <X x={second} />
    }`);
  assert.equal(JSON.parse(ir).hir.id, "Demo");
  const [first, second, result, jsx] = rows;
  assert.deepEqual(first.deps, ["a", "b"]);
  assert.equal(first.line, 3);
  assert.equal(second.name, "second");
  assert.equal(second.kind, "cache");
  assert.deepEqual(second.deps, ["a", "b"]);
  assert.match(second.source, /second = calc/);
  assert.match(second.generated, /!== a.*!== b/);
  assert.match(second.generated, /calc\(first, b\)/);
  assert.deepEqual(result.deps, ["second"]);
  assert.equal(jsx.name, "<X>");
  assert.deepEqual(
    impact(rows, "b").map((e) => [e.from, e.to]),
    [
      ["b", "first"],
      ["b", "second"],
      ["second", "return"],
      ["second", "<X>"],
    ],
  );
  assert.throws(() => inspect(fn, compiled, { ...success, memoSlots: 0 }), /キャッシュ条件/);
});

test("hook arguments are reads, including the input before a generated temporary", () => {
  const { rows } = analyze(`function Demo({a,b}){
    const first=useSomething({a,b});
    const t1=[first];
    return <X x={t1} />
  }`);
  assert.equal(rows[0].kind, "hook");
  assert.deepEqual(rows[0].deps, ["a", "b"]);
  assert.equal(rows[1].name, "t1");
  assert.deepEqual(rows[1].deps, ["first"]);
});

test("member reads, constant caches and expression-bodied arrows", () => {
  const { rows } = analyze("const Demo=({a})=><X x={a.path}/>");
  assert.equal(rows[0].name, "return");
  assert.match(rows[0].source, /a.path/);
  assert.deepEqual(rows[0].deps, ["a.path"]);
  assert.equal(impact(rows, "a").length, 2);
  assert.equal(impact(rows, "a.other").length, 0);
  const fixed = analyze("function Demo(){const data=[1];return <X data={data}/>}").rows[0];
  assert.equal(fixed.kind, "cache");
  assert.deepEqual(fixed.deps, []);
});

test("early returns with branch-local assignments preserve the original JSX tag", () => {
  const { rows } = analyze(`function Demo({x,y}){
    const a=f(x,y);
    if(!a)return null;
    const b=g(a);
    return <X>{b.map(r=><Y r={r}/>)}{b.map(r=><Z r={r}/>)}</X>
  }`);
  assert.deepEqual(rows.find((r) => r.name === "<X>").deps, ["x", "y"]);
  assert.deepEqual(
    rows.filter((r) => r.name === "return").map((r) => r.deps),
    [["x", "y"]],
  );
});

test("diff ignores locations and reports changed, added and removed bindings", () => {
  const before = analyze(
    "function Demo({a,b}){const data=load(a,b);return <X data={data}/>;}",
  ).rows;
  const after = analyze(
    "function Demo({a,b}){const data=useLoad(a);return <X data={data}/>;}",
  ).rows;
  assert.deepEqual(
    differences(
      before,
      before.map((r) => ({ ...r, line: 23 })),
    ),
    [],
  );
  assert.deepEqual(
    differences(before, after).find((r) => r.name === "data"),
    {
      name: "data",
      before: [{ kind: "cache", deps: ["a", "b"] }],
      after: [{ kind: "hook", deps: ["a"] }],
    },
  );
  assert.deepEqual(differences([], after)[0].before, []);
  assert.deepEqual(differences(before, [])[0].after, []);
});

test("unselected, skipped and failed transforms have distinct diagnostics", () => {
  assert.throws(() => analyze("function Demo({x}){return x}"), /未選択/);
  assert.throws(
    () => analyze('function Demo({x}){"use no memo";return <X x={x}/>}'),
    /CompileSkip use no memo/,
  );
  assert.throws(() => analyze("function Demo({x}){x.a=3;return <X x={x}/>}"), /CompileError/);
});
