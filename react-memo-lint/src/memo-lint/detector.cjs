"use strict";

/**
 * React Compiler が「hook をまたぐ」ためにメモ化の単位を捨てた所を、Compiler 自身の IR から取り出す。
 *
 * - build と同じ版・同じ設定の Compilerが返す memoIr を、replay.mjs が
 *   babel-plugin-react-compiler の logger.debugLogIRs と同じ形に戻して渡す。
 *   FlattenReactiveLoopsHIR の時点で scope だった単位のうち、
 *   FlattenScopesWithHooksOrUseHIR の時点で pruned-scope になったものを「hook のせいで捨てられた単位」とする。
 * - そのうち、中身が hook の戻り値の読み出しだけの単位（React.useContext など）は、キャッシュする値がないので除く。
 *
 * memoIr の形は安定した API ではない。必要な pass が来なかったら、黙って 0 件にせずエラーにする。
 */

const path = require("node:path");

const HOOK_RE = /^use[A-Z0-9]/;
const isHookName = (name) => typeof name === "string" && (name === "use" || HOOK_RE.test(name));

// これらの命令で作られた値が単位の中にあれば、「キャッシュする値がある」とみなす
const COMPUTE_KINDS = new Set([
  "CallExpression",
  "MethodCall",
  "NewExpression",
  "ObjectExpression",
  "ArrayExpression",
  "JsxExpression",
  "JsxFragment",
  "FunctionExpression",
  "ObjectMethod",
  "TaggedTemplateExpression",
]);
const MUTATE_EFFECTS = new Set([
  "Mutate",
  "MutateConditionally",
  "MutateTransitive",
  "MutateTransitiveConditionally",
]);
const BRANCH_TERMINALS = new Set(["if", "branch", "ternary", "logical", "optional", "switch"]);
const REQUIRED_PASSES = [
  "HIR",
  "FlattenReactiveLoopsHIR",
  "FlattenScopesWithHooksOrUseHIR",
  "PruneHoistedContexts",
];
const OUTCOME_EVENTS = new Set([
  "CompileSuccess",
  "CompileError",
  "CompileSkip",
  "PipelineError",
  "CompileUnexpectedThrow",
]);

function parserPluginsFor(filename) {
  const ext = path.extname(filename);
  if (ext === ".tsx") return ["typescript", "jsx"];
  if (ext === ".ts" || ext === ".mts" || ext === ".cts") return ["typescript"];
  return ["jsx"];
}

/* ------------------------------------------------------------------ IR helpers */

const locOf = (loc) =>
  loc && typeof loc === "object" && loc.start
    ? { line: loc.start.line, column: loc.start.column }
    : null;

function placeName(place) {
  const n = place?.identifier?.name;
  return n && n.kind === "named" ? n.value : null;
}

/** 値を書き込む place（lvalue と、StoreLocal / StoreContext / Destructure の宛先）。Declare は値を作らないので含めない */
function writtenPlaces(instr) {
  const out = [instr.lvalue];
  const v = instr.value;
  if ((v.kind === "StoreLocal" || v.kind === "StoreContext") && v.lvalue?.place)
    out.push(v.lvalue.place);
  if (v.kind === "Destructure" && v.lvalue?.pattern) {
    const pat = v.lvalue.pattern;
    if (pat.kind === "ArrayPattern") {
      for (const item of pat.items) {
        if (item?.kind === "Identifier") out.push(item);
        else if (item?.kind === "Spread") out.push(item.place);
      }
    } else if (pat.kind === "ObjectPattern") {
      for (const p of pat.properties) out.push(p.place);
    }
  }
  return out.filter(Boolean);
}

/** 代入元（StoreLocal / StoreContext / Destructure の value） */
function sourcePlace(instr) {
  const v = instr.value;
  if (v.kind === "StoreLocal" || v.kind === "StoreContext" || v.kind === "Destructure")
    return v.value;
  return null;
}

/** 値の流れ: 代入、読み出し、phi。id → 流れ先の place の配列 */
function valueFlow(fn, instrs) {
  const edges = new Map();
  const add = (from, to) => {
    if (!edges.has(from.identifier.id)) edges.set(from.identifier.id, []);
    edges.get(from.identifier.id).push(to);
  };
  for (const instr of instrs) {
    const src = sourcePlace(instr);
    if (src)
      for (const p of writtenPlaces(instr))
        if (p !== instr.lvalue || instr.value.kind !== "Destructure") add(src, p);
    const v = instr.value;
    if ((v.kind === "LoadLocal" || v.kind === "LoadContext") && v.place) add(v.place, instr.lvalue);
  }
  for (const [, block] of fn.body.blocks) {
    for (const phi of block.phis ?? [])
      for (const [, operand] of phi.operands) add(operand, phi.place);
  }
  return edges;
}

/** start から値の流れをたどって届く place をすべて返す */
function reach(edges, starts) {
  const seen = new Map();
  const queue = [...starts];
  while (queue.length) {
    const p = queue.pop();
    if (seen.has(p.identifier.id)) continue;
    seen.set(p.identifier.id, p);
    for (const next of edges.get(p.identifier.id) ?? []) queue.push(next);
  }
  return [...seen.values()];
}

function allInstructions(fn) {
  const out = [];
  for (const [, block] of fn.body.blocks) for (const instr of block.instructions) out.push(instr);
  return out;
}

/** 一時変数の id → 呼び出し先の名前（LoadGlobal / LoadLocal / PropertyLoad から） */
function calleeNames(instrs) {
  const names = new Map();
  for (const instr of instrs) {
    const v = instr.value;
    let name = null;
    if (v.kind === "LoadGlobal") name = v.binding?.name ?? null;
    else if (v.kind === "LoadLocal" || v.kind === "LoadContext") name = placeName(v.place);
    else if (v.kind === "PropertyLoad")
      name = typeof v.property === "string" ? v.property : String(v.property);
    if (name != null) names.set(instr.lvalue.identifier.id, name);
  }
  return names;
}

function callName(instr, names) {
  const v = instr.value;
  if (v.kind === "CallExpression") return names.get(v.callee.identifier.id) ?? null;
  if (v.kind === "MethodCall") return names.get(v.property.identifier.id) ?? null;
  return null;
}

const isCall = (instr) =>
  instr.value.kind === "CallExpression" || instr.value.kind === "MethodCall";

function label(instr, name) {
  switch (instr.value.kind) {
    case "CallExpression":
    case "MethodCall":
      return `${name ?? "関数"}(…)`;
    case "NewExpression":
      return "new (…)";
    case "JsxExpression":
    case "JsxFragment":
      return "JSX";
    case "ObjectExpression":
      return "{…}";
    case "ArrayExpression":
      return "[…]";
    default:
      return "関数";
  }
}

/** 捨てられた単位 1 つについて、報告に要る情報を集める */
function describeScope(fn, scope, ctx) {
  const { instrs, names, edges, hookDerived } = ctx;
  const sid = scope.id;
  const inRange = (instr) => instr.id >= scope.range.start && instr.id < scope.range.end;
  const inScope = (place) => place?.identifier?.scope?.id === sid;

  const hooks = [];
  const scoped = [];
  const unnamed = [];
  let hasCompute = false;
  let extendedBy = null;

  for (const instr of instrs) {
    const name = callName(instr, names);
    const hookCall = isCall(instr) && isHookName(name);
    if (inRange(instr) && hookCall) {
      // resultInUnit: hook の戻り値そのものが単位に入っている（useRef のように、書き換えられうる値を返す hook）
      // argsFromUnit: hook の引数が、この単位で計算した値に依存している（hook を前に移せない）
      const args = instr.value.args ?? [];
      const argsFromUnit = args.some((a) => inScope(a.kind === "Spread" ? a.place : a));
      const resultInUnit = inScope(instr.lvalue);
      let resultName = null;
      if (resultInUnit) {
        for (const other of instrs) {
          const src = sourcePlace(other);
          if (src && src.identifier.id === instr.lvalue.identifier.id) {
            for (const p of writtenPlaces(other)) resultName ??= placeName(p);
          }
        }
      }
      hooks.push({ name, loc: locOf(instr.loc), argsFromUnit, resultInUnit, resultName });
    }
    for (const p of writtenPlaces(instr)) if (inScope(p)) scoped.push(p);

    // 単位の中の計算。名前の付いた変数に届かないものは「名前のない値」
    if (inScope(instr.lvalue) && COMPUTE_KINDS.has(instr.value.kind) && !hookCall) {
      hasCompute = true;
      const reachesName = reach(edges, [instr.lvalue]).some(
        (p) => placeName(p) && !hookDerived.has(p.identifier.id),
      );
      if (!reachesName) unnamed.push(label(instr, name));
    }

    // 単位を最後に伸ばした命令（単位の値に「変更するかも」が付いた、いちばん後ろの命令）
    if (inRange(instr) && Array.isArray(instr.effects)) {
      const touched = instr.effects.find((e) => MUTATE_EFFECTS.has(e.kind) && inScope(e.value));
      if (touched && (!extendedBy || instr.id > extendedBy.id)) {
        const hoisted =
          instr.value.kind === "StoreContext" && hookDerived.has(touched.value.identifier.id)
            ? placeName(touched.value)
            : null;
        extendedBy = {
          id: instr.id,
          loc: locOf(instr.loc),
          callee: hoisted ? null : callName(instr, names),
          hoisted,
          reason: hoisted ? "hoisted" : "call",
        };
      }
    }
  }

  // 「変更するかも」で伸びたのでなければ、単位は条件分岐などのブロック全体に広げられている
  if (!extendedBy) {
    let last = null;
    for (const instr of instrs)
      if (inRange(instr) && locOf(instr.loc) && (!last || instr.id > last.id)) last = instr;
    let branch = false;
    for (const [, block] of fn.body.blocks) {
      const t = block.terminal;
      if (BRANCH_TERMINALS.has(t.kind) && t.id >= scope.range.start && t.id < scope.range.end)
        branch = true;
    }
    extendedBy = {
      id: last?.id ?? null,
      loc: last ? locOf(last.loc) : null,
      callee: null,
      hoisted: null,
      reason: branch ? "branch" : "block",
    };
  }

  // 毎 render 計算される変数: 単位の値から、代入・読み出し・phi をたどって届く名前。hook の戻り値から来たものは除く
  const values = [];
  for (const p of reach(edges, scoped)) {
    const n = placeName(p);
    if (n && !hookDerived.has(p.identifier.id) && !values.includes(n)) values.push(n);
  }

  return {
    scopeId: sid,
    loc: locOf(scope.loc),
    range: { start: scope.range.start, end: scope.range.end },
    hooks,
    values,
    unnamed,
    hasCompute,
    extendedBy: {
      loc: extendedBy.loc,
      callee: extendedBy.callee,
      hoisted: extendedBy.hoisted,
      reason: extendedBy.reason,
    },
  };
}

/* ------------------------------------------------------------------ hook をまたいで書き換えられうる値 */

const FLOW_EFFECTS = new Set(["CreateFrom", "Assign", "Alias", "MaybeAlias", "Capture"]);

/** instruction が読む place（関数式は、つかんだ外の値） */
function operandPlaces(instr) {
  const v = instr.value;
  if (v.kind === "FunctionExpression" || v.kind === "ObjectMethod")
    return [...(v.loweredFunc?.func?.context ?? [])];
  const out = [];
  const walk = (x, depth) => {
    if (!x || typeof x !== "object" || depth > 8) return;
    if (Array.isArray(x)) {
      for (const y of x) walk(y, depth + 1);
      return;
    }
    if (x.kind === "Identifier" && x.identifier && "effect" in x) {
      out.push(x);
      return;
    }
    for (const [k, y] of Object.entries(x))
      if (k !== "loc" && k !== "identifier" && k !== "loweredFunc") walk(y, depth + 1);
  };
  walk(v, 0);
  return out;
}

/** 関数ごとに 1 回だけ作る: 定義、値の逆向きの流れ（effect から）、hook の呼び出し */
function flowContext(fn, instrs, names) {
  const defs = new Map(); // identifier id → 定義した instruction の id
  const defInstr = new Map(); // identifier id → 定義した instruction（lvalue と、代入先）
  const locals = new Map(); // 宣言した名前のある変数の identifier id → {name, id, loc, sourceId, restParam}
  const paramIds = new Set(
    fn.params.map((p) => (p.kind === "Identifier" ? p : p.place).identifier.id),
  );
  for (const instr of instrs) {
    for (const p of writtenPlaces(instr)) {
      defs.set(p.identifier.id, instr.id);
      defInstr.set(p.identifier.id, instr);
    }
    const v = instr.value;
    const src = sourcePlace(instr);
    const declared =
      v.kind === "Destructure"
        ? writtenPlaces(instr).filter((p) => p !== instr.lvalue)
        : v.lvalue?.place
          ? [v.lvalue.place]
          : [];
    // 引数の分割代入の残り（{ a, ...rest }）は、関数の入口で作る新しい object
    const restIds = new Set();
    if (v.kind === "Destructure" && src && paramIds.has(src.identifier.id)) {
      const pat = v.lvalue.pattern;
      for (const x of [...(pat.properties ?? []), ...(pat.items ?? [])])
        if (x?.kind === "Spread") restIds.add(x.place.identifier.id);
    }
    for (const p of declared) {
      const name = placeName(p);
      if (name)
        locals.set(p.identifier.id, {
          name,
          id: instr.id,
          loc: locOf(instr.loc),
          sourceId: src?.identifier.id ?? null,
          restParam: restIds.has(p.identifier.id),
        });
    }
  }
  // 関数（closure と関数宣言）を入れた変数
  const lvalueInstr = new Map(instrs.map((i) => [i.lvalue.identifier.id, i]));
  for (const l of locals.values()) {
    const src = l.sourceId != null ? lvalueInstr.get(l.sourceId) : null;
    l.isFunction =
      !!src && (src.value.kind === "FunctionExpression" || src.value.kind === "ObjectMethod");
  }
  const phiOperands = new Map();
  for (const [, block] of fn.body.blocks) {
    const first = block.instructions[0]?.id ?? block.terminal.id;
    for (const phi of block.phis ?? []) {
      defs.set(phi.place.identifier.id, first);
      phiOperands.set(phi.place.identifier.id, [...phi.operands.values()]);
    }
  }
  // 逆向き: into → [{from, capture}]
  const back = new Map();
  const addBack = (into, from, capture) => {
    if (!back.has(into)) back.set(into, []);
    back.get(into).push({ from, capture });
  };
  for (const instr of instrs) {
    for (const e of instr.effects ?? []) {
      if (FLOW_EFFECTS.has(e.kind) && e.from && e.into)
        addBack(e.into.identifier.id, e.from.identifier.id, e.kind === "Capture");
    }
  }
  for (const [id, ops] of phiOperands) for (const op of ops) addBack(id, op.identifier.id, false);
  const byLvalue = new Map(instrs.map((i) => [i.lvalue.identifier.id, i]));
  const hooks = instrs
    .filter((i) => isCall(i) && isHookName(callName(i, names)))
    .map((i) => ({ id: i.id, name: callName(i, names), loc: locOf(i.loc), instr: i }));
  return { defs, defInstr, locals, back, phiOperands, byLvalue, hooks };
}

/** 書き換えられうるとされた place から、逆向きにたどって最初に届く、宣言された変数 */
function rootsOf(place, transitive, flow) {
  const roots = new Map();
  const seen = new Set();
  const via = new Map(); // 根 → 通ってきた関数の名前
  const queue = [{ id: place.identifier.id, transitive, path: [] }];
  while (queue.length) {
    const { id, transitive: t, path } = queue.shift();
    const key = `${id}:${t}`;
    if (seen.has(key)) continue;
    seen.add(key);
    let tt = t;
    let next = path;
    if (flow.locals.has(id)) {
      const local = flow.locals.get(id);
      if (!roots.has(id)) {
        roots.set(id, local);
        via.set(id, path);
      }
      if (!local.isFunction) continue;
      // 関数は、呼ばれると、つかんだ値を書き換えうる。つかんだ値もたどる
      tt = true;
      next = [...path, local.name];
    }
    for (const e of flow.back.get(id) ?? [])
      if (!e.capture || tt) queue.push({ id: e.from, transitive: tt || e.capture, path: next });
  }
  return [...roots.entries()].map(([id, r]) => ({
    identifierId: id,
    ...r,
    via: via.get(id) ?? [],
  }));
}

/** hook の引数が、from 以降（before より前）に作った値に依存しているか */
/**
 * hook を、根（from で宣言）より前に移せるか。
 * hook の引数が読む変数のうち、根より後ろで宣言したものは、次のどちらかなら一緒に動かせる:
 *   - 一緒に移す hook（moving）の戻り値
 *   - それ自身が根に依存しない宣言（`const open = state.open` など）。これは carry として返す
 * 根か、根から作った値に依存していれば、移せない。
 */
const CREATING = new Set([
  "CallExpression",
  "MethodCall",
  "NewExpression",
  "ObjectExpression",
  "ArrayExpression",
  "FunctionExpression",
  "ObjectMethod",
  "JsxExpression",
  "JsxFragment",
  "TaggedTemplateExpression",
]);

/** その宣言の値が、from 以降の範囲で、何も作らずに（読み出し、分割代入、条件だけで）できているか */
function cheapDeclaration(id, from, flow) {
  const seen = new Set();
  const queue = [id];
  while (queue.length) {
    const cur = queue.pop();
    if (seen.has(cur)) continue;
    seen.add(cur);
    const def = flow.defs.get(cur);
    if (def == null || def < from) continue;
    const instr = flow.defInstr.get(cur);
    if (instr) {
      if (CREATING.has(instr.value.kind)) return false;
      for (const op of operandPlaces(instr))
        if (op.identifier.id !== cur) queue.push(op.identifier.id);
    }
    for (const op of flow.phiOperands.get(cur) ?? []) queue.push(op.identifier.id);
  }
  return true;
}

function movability(hook, from, moving, flow) {
  const carry = new Map();
  const seen = new Set();
  const queue = [...(hook.instr.value.args ?? []).map((a) => (a.kind === "Spread" ? a.place : a))];
  // 関数式の引数は、つかんだ外の値をたどる
  while (queue.length) {
    const p = queue.pop();
    const id = p.identifier.id;
    if (seen.has(id)) continue;
    seen.add(id);
    const local = flow.locals.get(id);
    if (local) {
      if (local.id < from || local.id >= hook.id) continue;
      if (local.id === from) return { movable: false, carry: [] };
      const src = local.sourceId != null ? flow.byLvalue.get(local.sourceId) : null;
      if (src && moving.has(src.id)) continue; // 一緒に移す hook の戻り値
      // 一緒に移せるのは、プロパティの読み出しや分割代入だけでできた宣言（`const open = state.open` など）。
      // 関数の呼び出しや new で作った値は、それ自体が直す対象なので、一緒には移さない
      if (!cheapDeclaration(id, from, flow)) return { movable: false, carry: [] };
      carry.set(id, { name: local.name, loc: local.loc, id: local.id });
      // その宣言が読む値もたどる（根に届けば移せない）
      const decl = flow.defInstr.get(id);
      if (decl) for (const op of operandPlaces(decl)) if (op.identifier.id !== id) queue.push(op);
      continue;
    }
    const def = flow.defs.get(id);
    if (def == null || def < from) continue;
    if (def === from) return { movable: false, carry: [] };
    const instr = flow.defInstr.get(id);
    if (instr && moving.has(instr.id)) continue;
    if (instr) for (const op of operandPlaces(instr)) queue.push(op);
    for (const op of flow.phiOperands.get(id) ?? []) queue.push(op);
  }
  return { movable: true, carry: [...carry.values()] };
}

/**
 * 単位の中で、hook より前に作られ、hook より後ろで「書き換えられるかも」とされた値（根）を集める。
 * 根ごとに: 書き換えられうるとされた場所、またいだ hook、hook を根より前に移せるか。
 */
function crossingRoots(scope, ctx) {
  const { instrs, names, flow, hookDerived } = ctx;
  const inRange = (id) => id >= scope.range.start && id < scope.range.end;
  const byRoot = new Map();
  for (const instr of instrs) {
    if (!inRange(instr.id) || !Array.isArray(instr.effects)) continue;
    // 巻き上げた変数の宣言（StoreContext による初期化）は、巻き上げとして別に扱う
    const ownStore =
      (instr.value.kind === "StoreContext" || instr.value.kind === "DeclareContext")
      && instr.value.lvalue?.kind !== "Reassign"
        ? instr.value.lvalue?.place?.identifier.id
        : null;
    for (const e of instr.effects) {
      if (!MUTATE_EFFECTS.has(e.kind) || !e.value) continue;
      if (ownStore != null && e.value.identifier.id === ownStore) continue;
      for (const root of rootsOf(e.value, e.kind.includes("Transitive"), flow)) {
        if (!inRange(root.id)) continue;
        let crossed = flow.hooks.filter((h) => h.id > root.id && h.id < instr.id);
        // hook の戻り値（useRef など）が書き換えられうるなら、その hook 自身が単位に入る
        const src = root.sourceId != null ? flow.byLvalue.get(root.sourceId) : null;
        if (
          !crossed.length
          && hookDerived.has(root.identifierId)
          && src
          && isCall(src)
          && isHookName(callName(src, names))
        ) {
          crossed = flow.hooks.filter((h) => h.id === src.id);
        }
        if (!crossed.length) continue;
        const r = byRoot.get(root.identifierId) ?? { ...root, endpoints: [], hooks: new Map() };
        if (!r.via || root.via.length < r.via.length) r.via = root.via; // いちばん短い経路
        const callee = callName(instr, names);
        const recv =
          instr.value.kind === "MethodCall" ? names.get(instr.value.receiver.identifier.id) : null;
        const what = callee
          ? `${recv ? `${recv}.` : ""}${callee}(…)`
          : instr.value.kind === "StoreContext"
            ? "代入"
            : instr.value.kind;
        if (!r.endpoints.some((p) => p.id === instr.id))
          r.endpoints.push({ id: instr.id, loc: locOf(instr.loc), what });
        for (const h of crossed) r.hooks.set(h.id, h);
        byRoot.set(root.identifierId, r);
      }
    }
  }
  return [...byRoot.values()]
    .map((r) => {
      const hooks = [...r.hooks.values()].sort((a, b) => a.id - b.id);
      const src = r.sourceId != null ? flow.byLvalue.get(r.sourceId) : null;
      const fromHook = hookDerived.has(r.identifierId);
      const hookName = fromHook && src && isCall(src) ? callName(src, names) : null;
      return {
        name: r.name,
        loc: r.loc,
        isRef: hookName === "useRef" || (fromHook && /Ref$/.test(r.name)),
        fromHook,
        restParam: !!r.restParam,
        via: r.via ?? [],
        endpoints: r.endpoints.sort((a, b) => a.id - b.id).map(({ loc, what }) => ({ loc, what })),
        hooks: hooks.map((h) => {
          const m = movability(h, r.id, new Set(hooks.map((x) => x.id)), flow);
          return { name: h.name, loc: h.loc, movable: m.movable, carry: m.carry };
        }),
      };
    })
    .sort((a, b) => (a.loc?.line ?? 0) - (b.loc?.line ?? 0));
}

/**
 * 単位の中で、宣言より前に使われた変数（巻き上げ）をすべて集める。
 * hook の戻り値（setter など）も、関数宣言も、const も同じ仕組み: 最初に使う所から宣言までが 1 つの単位になる。
 */
function hoistedOf(scope, ctx) {
  const { instrs, edges, hookDerived } = ctx;
  const inRange = (i) => i.id >= scope.range.start && i.id < scope.range.end;
  const out = [];
  for (const d of instrs) {
    if (
      !inRange(d)
      || d.value.kind !== "DeclareContext"
      || !/^Hoisted/.test(d.value.lvalue?.kind ?? "")
    )
      continue;
    const id = d.value.lvalue.place.identifier.id;
    const name = placeName(d.value.lvalue.place);
    const store = instrs.find(
      (j) =>
        j.value.kind === "StoreContext"
        && j.value.lvalue?.place?.identifier.id === id
        && j.id > d.id,
    );
    if (!name || !store) continue;
    // 宣言より前で、この変数をつかむ closure
    const user = instrs.find(
      (j) =>
        j.id < store.id
        && (j.value.kind === "FunctionExpression" || j.value.kind === "ObjectMethod")
        && (j.value.loweredFunc?.func?.context ?? []).some((c) => c.identifier.id === id),
    );
    let userName = null;
    let userId = null;
    if (user) {
      for (const p of reach(edges, [user.lvalue])) {
        if (placeName(p) && p.identifier.id !== id) {
          userName = placeName(p);
          userId = p.identifier.id;
          break;
        }
      }
    }
    // 最初に使う所から宣言までの間に hook がなければ、単位が捨てられる原因ではない
    const from = user?.id ?? d.id;
    if (!ctx.flow.hooks.some((h) => h.id > from && h.id < store.id)) continue;
    // その closure を、宣言より後ろに動かせるか（宣言までの間で読まれていない）
    const userMovable =
      userId != null
      && !instrs.some(
        (j) =>
          j.id > user.id
          && j.id < store.id
          && (j.value.kind === "LoadLocal" || j.value.kind === "LoadContext")
          && j.value.place.identifier.id === userId,
      );
    out.push({
      name,
      declLoc: locOf(store.loc),
      fromHook: hookDerived.has(id) || hookDerived.has(store.value.value?.identifier?.id),
      kind: d.value.lvalue.kind,
      user: user ? { name: userName, loc: locOf(user.loc), movable: userMovable } : null,
    });
  }
  return out;
}

/**
 * Compiler が実際に捕捉した依存のうち、hook の戻り値を丸ごと使っているもの。
 * （プロパティの読み出し `x.a` は依存も `x.a` になるが、メソッド呼び出し `x.f()` や丸ごとの受け渡しは `x` 全体になる）
 */
function wholeHookDeps(fn, instrs, names) {
  // hook の呼び出しの戻り値から、代入と読み出しだけでたどれる identifier（分割代入は含めない）
  const next = new Map();
  const add = (a, b) => {
    if (!next.has(a)) next.set(a, []);
    next.get(a).push(b);
  };
  for (const i of instrs) {
    const v = i.value;
    if ((v.kind === "StoreLocal" || v.kind === "StoreContext") && v.value) {
      add(v.value.identifier.id, v.lvalue.place.identifier.id);
      add(v.value.identifier.id, i.lvalue.identifier.id);
    } else if ((v.kind === "LoadLocal" || v.kind === "LoadContext") && v.place)
      add(v.place.identifier.id, i.lvalue.identifier.id);
  }
  const owner = new Map(); // identifier id → hook の呼び出し
  for (const i of instrs) {
    if (!isCall(i) || !isHookName(callName(i, names))) continue;
    const stack = [i.lvalue.identifier.id];
    while (stack.length) {
      const id = stack.pop();
      if (owner.has(id)) continue;
      owner.set(id, i);
      stack.push(...(next.get(id) ?? []));
    }
  }
  const out = [];
  for (const [, b] of fn.body.blocks) {
    if (b.terminal.kind !== "scope") continue;
    for (const d of b.terminal.scope.dependencies ?? []) {
      if (d.path?.length) continue;
      const hook = owner.get(d.identifier.id);
      if (!hook) continue;
      out.push({
        hook: callName(hook, names),
        hookLoc: locOf(hook.loc),
        variable: d.identifier.name?.kind === "named" ? d.identifier.name.value : null,
        scopeLoc: locOf(b.terminal.scope.loc),
      });
    }
  }
  return out;
}

/** hook の戻り値と、そこから代入・読み出しで届く place の id */
function hookDerivedIds(instrs, names, edges) {
  const starts = instrs
    .filter((i) => isCall(i) && isHookName(callName(i, names)))
    .map((i) => i.lvalue);
  return new Set(reach(edges, starts).map((p) => p.identifier.id));
}

/** final reactive function から、pruned-scope ごとの declarations の数を取る */
function prunedDeclarations(reactiveFn) {
  const counts = new Map();
  const walk = (block) => {
    for (const s of block) {
      if (s.kind === "pruned-scope") counts.set(s.scope.id, s.scope.declarations.size);
      if (s.kind === "scope" || s.kind === "pruned-scope") walk(s.instructions);
      else if (s.kind === "terminal") {
        const t = s.terminal;
        for (const k of ["consequent", "alternate", "block", "handler", "loop"])
          if (Array.isArray(t[k])) walk(t[k]);
        if (Array.isArray(t.cases)) for (const c of t.cases) if (c.block) walk(c.block);
      }
    }
  };
  walk(reactiveFn.body);
  return counts;
}

/* ------------------------------------------------------------------ detector */

const locKey = (loc) => (loc ? `${loc.line}:${loc.column}` : "?");

/**
 * Compiler の logger として使う検出器を作る。
 * 複数ファイルのコンパイルで共有してよい（ファイルは logEvent の filename から決める）。
 * ただし、コンパイルは逐次に行うこと（debugLogIRs にはファイル名が来ないため）。
 *
 *   const detector = createDetector();
 *   replay(filename, compileSource(filename, code, {memoIr: true}).events, detector.logger);
 *   const {findings} = detector.result();
 */
function createDetector({ compilerVersion = "unknown" } = {}) {
  const functions = [];
  const errors = [];
  const seenPasses = new Set();
  let cur = null;

  const logger = {
    logEvent(filename, event) {
      if (!OUTCOME_EVENTS.has(event.kind)) return;
      const key = locKey(locOf(event.fnLoc));
      // この結果の対象は、まだ結果の付いていない関数のうち、位置が同じいちばん新しいもの
      for (let i = functions.length - 1; i >= 0; i--) {
        const f = functions[i];
        if (f.outcome == null && locKey(f.loc) === key) {
          f.file = filename ?? null;
          f.outcome = event.kind;
          break;
        }
        if (f.outcome != null && locKey(f.loc) === key && f.file === (filename ?? null)) {
          // 同じ関数に複数の CompileError が来ることがある
          if (event.kind !== "CompileSuccess")
            f.outcome = f.outcome === "CompileSuccess" ? "CompileSuccess" : event.kind;
          break;
        }
      }
      if (event.kind !== "CompileSuccess" && event.kind !== "CompileSkip") {
        const d = event.detail?.options ?? event.detail ?? {};
        errors.push({
          file: filename ?? null,
          kind: event.kind,
          fnName: event.fnName ?? null,
          loc: locOf(event.fnLoc),
          reason: d.reason ?? event.data ?? null,
        });
      }
    },
    debugLogIRs(v) {
      seenPasses.add(v.name);
      if (v.kind === "hir" && v.name === "HIR") {
        cur = {
          name: v.value.id ?? null,
          loc: locOf(v.value.loc),
          file: null,
          outcome: null,
          scopesBefore: new Set(),
          pruned: [],
          wholeDeps: [],
        };
        functions.push(cur);
        return;
      }
      if (!cur) return;
      if (v.kind === "hir" && v.name === "FlattenReactiveLoopsHIR") {
        for (const [, b] of v.value.body.blocks)
          if (b.terminal.kind === "scope") cur.scopesBefore.add(b.terminal.scope.id);
      } else if (v.kind === "hir" && v.name === "FlattenScopesWithHooksOrUseHIR") {
        const fn = v.value;
        const instrs = allInstructions(fn);
        const names = calleeNames(instrs);
        const edges = valueFlow(fn, instrs);
        const ctx = { instrs, names, edges, hookDerived: hookDerivedIds(instrs, names, edges) };
        ctx.flow = flowContext(fn, instrs, names);
        for (const [, b] of fn.body.blocks) {
          const t = b.terminal;
          if (t.kind === "pruned-scope" && cur.scopesBefore.has(t.scope.id)) {
            const d = describeScope(fn, t.scope, ctx);
            d.roots = crossingRoots(t.scope, ctx);
            d.hoisted = hoistedOf(t.scope, ctx);
            cur.pruned.push(d);
          }
        }
        cur.scopesBefore = null; // IR を持ち続けない
      } else if (v.kind === "hir" && v.name === "PropagateScopeDependenciesHIR") {
        const instrs = allInstructions(v.value);
        cur.wholeDeps = wholeHookDeps(v.value, instrs, calleeNames(instrs));
      } else if (v.kind === "reactive" && v.name === "PruneHoistedContexts") {
        const decls = prunedDeclarations(v.value);
        for (const p of cur.pruned) p.declarations = decls.get(p.scopeId) ?? 0;
      }
    },
  };

  function result() {
    // 必要な pass が来たかを確かめる。ただし、どの関数もコンパイルに失敗したとき（失敗の結果が来たとき）は、後ろの pass は来ないので確かめない
    const allFailed =
      functions.length > 0
      && functions.every((f) => f.outcome != null && f.outcome !== "CompileSuccess");
    if (functions.length > 0 && !allFailed) {
      const missing = REQUIRED_PASSES.filter((p) => !seenPasses.has(p));
      if (missing.length > 0) {
        throw new Error(
          `React Compiler ${compilerVersion} から必要な pass が来なかった: ${missing.join(", ")}。`
            + "この検出器はこの版に対応していない。",
        );
      }
    }
    const findings = [];
    for (const f of functions) {
      f.compiled = f.outcome === "CompileSuccess";
      // コンパイルを諦めた関数（bailout）は、そもそもメモ化されないので報告しない
      if (!f.compiled) continue;
      for (const p of f.pruned) {
        p.hookOnly = !p.hasCompute;
        // キャッシュする値がない（hook の戻り値だけ）、または単位の外で使われる値がない単位は報告しない
        if (p.hookOnly || p.declarations === 0) continue;
        findings.push({ file: f.file, function: f.name, functionLoc: f.loc, ...p });
      }
    }
    return { compilerVersion, functions, findings, errors };
  }

  return { logger, result };
}

/* ------------------------------------------------------------------ message */

/** 人が読む 1 件分のメッセージ */
function formatFinding(f) {
  const named = f.values.map((v) => `\`${v}\``);
  const anon = [...new Set(f.unnamed)].map((u) => `\`${u}\``);
  const vals =
    [...named, ...(anon.length ? [`名前のない値（${anon.join(", ")}）`] : [])].join("、") || "値";
  const hooks = f.hooks.map((h) => `${h.name}${h.loc ? ` (L${h.loc.line})` : ""}`).join(", ");
  const start = f.loc ? `L${f.loc.line}` : "?";
  const e = f.extendedBy ?? {};
  const end = e.loc ? `L${e.loc.line}` : "?";
  let unit;
  let note = "";
  if (e.reason === "call" && e.callee) {
    unit = `${start} から ${end} の \`${e.callee}\` までを`;
  } else if (e.reason === "hoisted") {
    unit = `${start} から ${end} の \`${e.hoisted}\` への代入までを`;
    note = `（\`${e.hoisted}\` を宣言より前の closure で使っているため、その代入まで単位が伸びています）`;
  } else if (e.reason === "branch") {
    unit =
      start === end ? `${start} の条件分岐全体を` : `${start} から ${end} までの条件分岐全体を`;
  } else {
    unit = `${start} から ${end} までを`;
  }
  return (
    `${vals} が毎 render 計算されます。`
    + `React Compiler は ${unit}1つの単位としてキャッシュしようとしましたが、`
    + `単位の中に hook（${hooks}）があるため、単位ごとキャッシュをやめました。${note}`
  );
}

module.exports = { createDetector, formatFinding, parserPluginsFor };
