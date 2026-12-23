"use strict";

/**
 * memo-lint: React Compiler がきれいにメモ化できる、厳密な書き方に矯正する linter。
 *
 * 方針
 * - 報告するのは「何が見つかったか」だけ。直し方は、ルールと種類ごとに文書（docs/memo-lint.md の「報告ごとの直し方」）で定義する。
 * - 直し方が文書で決まらないルール・種類は作らない。書き直しで解決し、その直し方が明確なら、実際には問題のないコードでも報告する。
 * - 判定は関数ごとに閉じる。関数ごとに「入力が安定なら返り値も安定」を徹底すれば、全体も安定する。
 *
 * ルール（rule / kind）
 *   compile               コンパイルされていない、コンパイルに失敗した
 *     hook-not-compiled     中で hook を呼ばない hook が、対象になっていない
 *     not-selected          Compiler が対象に選ばない位置の component / hook
 *     opted-out             "use no memo" / "use no forget"
 *     incompatible-library  中で値を書き換える作りのライブラリ
 *     ref-passed-to-function, ref-in-render, unrecognized-ref, frozen-value-mutated,
 *     unsupported-syntax, used-before-declaration, memo-extra-dependency, memo-missing-dependency,
 *     memo-not-preserved, compiler-error
 *   dropped-memo          hook のせいで捨てられたメモ化の単位（Compiler の IR から）
 *     unfrozen-across-hooks, unfrozen-hook-input, ref-across-hooks, rest-param-across-hooks,
 *     hoisted-hook-value, hoisted-declaration, use-in-expression, use-in-loop, unexplained
 *   unstable-hook-result  毎回新しい値を返す hook の戻り値の使い方
 *     used-whole, whole-dependency, used-as-input
 *   no-contract           戻り値を使っているライブラリの hook に、契約がない
 *     library-hook
 *   manual-memo           手動メモを外す前に見るもの（manualMemo を付けたときだけ）
 *     lifetime-memo, custom-compare
 *
 * 報告 1 件の形
 *   {rule, kind, file, loc: {line, column}, function, message, facts}
 *   - rule / kind: 見つかったことの種類。直し方は、この名前で文書を引く。
 *   - loc: 直す所の位置（値の宣言、関数の先頭、Compiler のエラーの位置など）。
 *   - message: 何が見つかったか。どの値が、どの行で、何をして、その結果どうなったか（メモ化されていない値など）。
 *     直すのに要る事実（間にある hook、渡している呼び出し、使っている所など）は含めるが、「〜してください」は書かない。
 *   - facts: message に書いた事実を、機械でも読める形で持つ（ルールごとに中身が違う）。
 *
 * 使い方
 *   const lint = createMemoLint({babel, contracts, aliases, manualMemo});
 *   // 全ファイルを逐次にコンパイルし、結果を replay.mjs で lint.logger に渡す
 *   const {findings} = lint.result({files});
 */

const fs = require("node:fs");
const path = require("node:path");
const { createDetector, parserPluginsFor } = require("./detector.cjs");

const HOOK_RE = /^use[A-Z0-9]/;
const isHookName = (n) => typeof n === "string" && (n === "use" || HOOK_RE.test(n));
const isComponentName = (n) => typeof n === "string" && /^[A-Z]/.test(n);
const REACT_MODULES = new Set(["react", "react-dom"]);
const WRAPPERS = new Set(["memo", "forwardRef"]);

/** React の組み込み hook で、毎回新しい配列を返すもの（要素は安定） */
const REACT_CONTRACTS = {
  useState: {
    returns: "unstable",
    reason: "毎回新しい配列を返す",
    props: { 0: { returns: "stable" }, 1: { returns: "stable" } },
  },
  useReducer: {
    returns: "unstable",
    reason: "毎回新しい配列を返す",
    props: { 0: { returns: "stable" }, 1: { returns: "stable" } },
  },
  useTransition: {
    returns: "unstable",
    reason: "毎回新しい配列を返す",
    props: { 0: { returns: "stable" }, 1: { returns: "stable" } },
  },
  useActionState: {
    returns: "unstable",
    reason: "毎回新しい配列を返す",
    props: { 0: { returns: "stable" }, 1: { returns: "stable" }, 2: { returns: "stable" } },
  },
  useOptimistic: {
    returns: "unstable",
    reason: "毎回新しい配列を返す",
    props: { 0: { returns: "stable" }, 1: { returns: "stable" } },
  },
};

/** 出しうるルールと種類。直し方は、これと同じ名前の節で文書（docs/memo-lint.md）に書く（test/docs.mjs で確かめる） */
const RULES = {
  compile: [
    "hook-not-compiled",
    "not-selected",
    "opted-out",
    "incompatible-library",
    "ref-passed-to-function",
    "ref-in-render",
    "unrecognized-ref",
    "frozen-value-mutated",
    "unsupported-syntax",
    "used-before-declaration",
    "memo-extra-dependency",
    "memo-missing-dependency",
    "memo-not-preserved",
    "compiler-error",
  ],
  "dropped-memo": [
    "unfrozen-across-hooks",
    "unfrozen-hook-input",
    "ref-across-hooks",
    "rest-param-across-hooks",
    "hoisted-hook-value",
    "hoisted-declaration",
    "use-in-expression",
    "use-in-loop",
    "unexplained",
  ],
  "unstable-hook-result": ["used-whole", "whole-dependency", "used-as-input"],
  "no-contract": ["library-hook"],
  "manual-memo": ["lifetime-memo", "custom-compare"],
};

const locKey = (loc) => (loc ? `${loc.line}:${loc.column}` : "?");
const lineOf = (loc) => (loc ? `L${loc.line}` : "?");

/* ------------------------------------------------------------------ dropped-memo: hook のせいで捨てられたメモ化 */

const listUpTo = (items, n) =>
  items.length > n
    ? `${items.slice(0, n).join("、")} ほか ${items.length - n} 個`
    : items.join("、");
const at = (name, loc) => ({ name, line: loc?.line ?? null });

/**
 * 捨てられた単位 1 つ → 報告の配列。
 * 単位を伸ばした値（hook より前に作られ、hook より後ろで書き換えられうるとされた値）ごとに 1 件。
 * その値が見つからない単位（巻き上げ、条件の中の use、ループの中の use）は、単位ごとに 1 件。
 */
function droppedMemoFindings(f, { inLoop = () => false } = {}) {
  const hooks = f.hooks.map((h) => `\`${h.name}\`（${lineOf(h.loc)}）`);
  const valueNames = [
    ...f.values.map((v) => `\`${v}\``),
    ...[...new Set(f.unnamed)].map((u) => `\`${u}\``),
  ];
  const start = lineOf(f.loc);
  const end = lineOf(f.extendedBy?.loc);
  const unitText = `${start}〜${end} のメモ化の単位に hook があるため、Compiler は単位ごとキャッシュをやめました（メモ化されていない値: ${listUpTo(valueNames, 6) || "値"}）。`;
  const unit = {
    start: f.loc?.line ?? null,
    end: f.extendedBy?.loc?.line ?? null,
    values: [...f.values],
    hooks: f.hooks.map((h) => at(h.name, h.loc)),
  };
  const base = { rule: "dropped-memo", file: f.file, function: f.function };

  // 値ではなく、書き方の形で決まるもの
  const loopUse = f.hooks.find((h) => h.name === "use" && inLoop(h.loc));
  if (loopUse) {
    return [
      {
        ...base,
        kind: "use-in-loop",
        loc: f.loc,
        message: `\`use\`（${lineOf(loopUse.loc)}）がループの中にあり、そのループで作る値と同じ単位に入っています。${unitText}`,
        facts: { use: at("use", loopUse.loc), unit },
      },
    ];
  }
  if (f.extendedBy?.reason === "branch" && f.hooks.some((h) => h.name === "use")) {
    return [
      {
        ...base,
        kind: "use-in-expression",
        loc: f.loc,
        message: `条件の中の \`use(…)\` と、値を作る計算が同じ式（${start}）にあります。${unitText}`,
        facts: { unit },
      },
    ];
  }
  // 宣言より前に使われた変数（巻き上げ）: 単位の中のものを全部
  const hoisted = (f.hoisted ?? []).map((h) => {
    const name = `\`${h.name}\``;
    const use = h.user
      ? `${h.user.name ? `\`${h.user.name}\`` : "closure"}（${lineOf(h.user.loc)}）`
      : `${start} の closure`;
    const facts = {
      variable: at(h.name, h.declLoc),
      usedBy: h.user
        ? {
            name: h.user.name,
            line: h.user.loc?.line ?? null,
            usedBeforeDeclaration: !h.user.movable,
          }
        : null,
      unit,
    };
    if (h.fromHook) {
      return {
        ...base,
        kind: "hoisted-hook-value",
        loc: h.user?.loc ?? f.loc,
        facts,
        message: `hook の戻り値 ${name}（${lineOf(h.declLoc)} で宣言）を、宣言より前の ${use} で使っています。最初に使う所から宣言までが 1 つの単位になりました。${unitText}`,
      };
    }
    const userNote = h.user?.name
      ? h.user.movable
        ? `\`${h.user.name}\` は、${name} の宣言までの間では使われていません。`
        : `\`${h.user.name}\` は、${name} の宣言までの間でも使われています。`
      : "";
    return {
      ...base,
      kind: "hoisted-declaration",
      loc: h.user?.loc ?? f.loc,
      facts,
      message: `${name}（${lineOf(h.declLoc)} で宣言）を、宣言より前の ${use} で使っています。${userNote}最初に使う所から宣言までが 1 つの単位になりました。${unitText}`,
    };
  });
  if (!hoisted.length && f.extendedBy?.reason === "hoisted") {
    hoisted.push({
      ...base,
      kind: "hoisted-hook-value",
      loc: f.loc,
      facts: { variable: at(f.extendedBy.hoisted, f.extendedBy.loc), usedBy: null, unit },
      message: `hook の戻り値 \`${f.extendedBy.hoisted}\`（${end} で宣言）を、宣言より前の closure で使っています。${unitText}`,
    });
  }

  // 値ごと
  const roots = f.roots ?? [];
  if (roots.length || hoisted.length) {
    return [
      ...hoisted,
      ...roots.map((r) => {
        const name = `\`${r.name}\``;
        const crossed = r.hooks.map((h) => `\`${h.name}\`（${lineOf(h.loc)}）`);
        const where = r.endpoints.map((e) => `\`${e.what}\`（${lineOf(e.loc)}）`);
        const through = r.via?.length
          ? `（${r.via.map((n) => `\`${n}\``).join(" → ")} を通して）`
          : "";
        const facts = {
          value: at(r.name, r.loc),
          hooks: r.hooks.map((h) => at(h.name, h.loc)),
          passedTo: r.endpoints.map((e) => ({ call: e.what, line: e.loc?.line ?? null })),
          via: r.via ?? [],
          unit,
        };
        if (r.isRef) {
          return {
            ...base,
            kind: "ref-across-hooks",
            loc: r.loc,
            facts: { ...facts, directUser: r.via?.at(-1) ?? null },
            message: `${name}（${lineOf(r.loc)}、\`useRef\`）を使う関数が${through}、${listUpTo(where, 3)} で呼ばれるか渡されています。Compiler は、そこで ${name} が書き換えられるかもしれないとみなし、\`useRef\` ごと単位に入れました。${unitText}`,
          };
        }
        if (r.restParam) {
          return {
            ...base,
            kind: "rest-param-across-hooks",
            loc: r.loc,
            facts,
            message: `引数の残り ${name}（${lineOf(r.loc)}、\`{ …, ...${r.name} }\`）は、関数の入口で作る新しい object で、frozen ではありません。hook ${listUpTo(crossed, 3)} をまたいだ後で、${listUpTo(where, 3)} に渡され、書き換えられるかもしれないとされています。${unitText}`,
          };
        }
        const message = `${name}（${lineOf(r.loc)}）は frozen ではありません（hook の戻り値ではない）。hook ${listUpTo(crossed, 3)} をまたいだ後で、${through ? `${name} を使う関数が${through}、` : ""}${listUpTo(where, 3)} に渡され、書き換えられるかもしれないとされています。`;
        if (r.hooks.every((h) => h.movable)) {
          const carry = [
            ...new Map(r.hooks.flatMap((h) => h.carry ?? []).map((c) => [c.name, c])).values(),
          ].sort((a, b) => a.id - b.id);
          const reads = carry.length
            ? `間の hook は ${name} に依存していません（hook が読む、${name} より後ろの宣言: ${carry.map((c) => `\`${c.name}\`（${lineOf(c.loc)}）`).join("、")}）。`
            : `間の hook は ${name} に依存していません。`;
          return {
            ...base,
            kind: "unfrozen-across-hooks",
            loc: r.loc,
            facts: { ...facts, hookReads: carry.map((c) => at(c.name, c.loc)) },
            message: `${message}${reads}${unitText}`,
          };
        }
        const blocker = r.hooks.find((h) => !h.movable);
        return {
          ...base,
          kind: "unfrozen-hook-input",
          loc: r.loc,
          facts: { ...facts, dependentHook: at(blocker.name, blocker.loc) },
          message: `${message}hook \`${blocker.name}\`（${lineOf(blocker.loc)}）の引数が、${name} 以降の計算に依存しています。${unitText}`,
        };
      }),
    ];
  }

  // 原因の値が見つからないとき
  return [
    {
      ...base,
      kind: "unexplained",
      loc: f.loc,
      facts: { unit },
      message: `${unitText} この単位を伸ばした値を、lint が特定できませんでした（中の hook: ${listUpTo(hooks, 5)}）。`,
    },
  ];
}

/* ------------------------------------------------------------------ compile の直し方 */

const containsNode = (fnPath, types) => {
  let found = false;
  fnPath.traverse({
    enter(p) {
      if (types.includes(p.node.type)) {
        found = true;
        p.stop();
      }
    },
  });
  return found;
};

/**
 * 関数宣言を、宣言より前で使っている所。
 * 使っているのが `const x = () => …` で、x を宣言より前で使っていなければ、x を宣言より後ろに移せる。
 */
function hoistedFunctionUses(fnPath) {
  const out = [];
  const body = fnPath.get("body");
  if (!body.isBlockStatement()) return out;
  for (const stmt of body.get("body")) {
    if (!stmt.isFunctionDeclaration() || !stmt.node.id) continue;
    const name = stmt.node.id.name;
    const declStart = stmt.node.start;
    const early =
      (stmt.scope.parent?.getBinding(name) ?? stmt.scope.getBinding(name))?.referencePaths.filter(
        (r) => r.node.start < declStart,
      ) ?? [];
    if (!early.length) continue;
    const ref = early.sort((a, b) => a.node.start - b.node.start)[0];
    let top = ref;
    while (top.parentPath && top.parentPath !== body) top = top.parentPath;
    let user = null;
    let movable = false;
    if (top.isVariableDeclaration() && top.node.declarations.length === 1) {
      const d = top.node.declarations[0];
      if (
        d.id.type === "Identifier"
        && (d.init?.type === "ArrowFunctionExpression" || d.init?.type === "FunctionExpression")
      ) {
        user = d.id.name;
        const refs = top.scope.getBinding(user)?.referencePaths ?? [];
        movable = !refs.some((r) => r.node.start < declStart);
      }
    }
    out.push({
      name,
      declLine: stmt.node.loc.start.line,
      useLine: ref.node.loc.start.line,
      user: user ?? "使う所",
      movable: movable && !!user,
    });
  }
  return out;
}

/** Compiler のエラー → 種類と、見つかったこと（{kind, detail, facts}） */
function compileFinding(out, fnPath) {
  const msg = out.message ?? "";
  if (out.category === "IncompatibleLibrary") {
    const api = msg.match(/`([A-Za-z0-9_.]+)\(\)`/g)?.map((x) => x.slice(1, -3)) ?? [];
    const watch = /`watch\(\)`/.test(msg);
    return {
      kind: "incompatible-library",
      facts: { api: watch ? "watch" : (api[0] ?? null) },
      detail: watch
        ? "react-hook-form の `watch()` を使っています。Compiler は、これを安全にメモ化できないので、関数ごとコンパイルしませんでした。"
        : `\`${api[0] ?? "このライブラリの hook"}\` を使っています。中で値を書き換える作りのライブラリなので、Compiler は関数ごとコンパイルしませんでした。`,
    };
  }
  if (out.category === "MemoDependencies" || /memoization dependencies/.test(out.reason)) {
    const extra = msg.match(/Unnecessary dependency `([^`]+)`/)?.[1];
    const missing = msg.match(/Missing dependency `([^`]+)`/)?.[1];
    if (extra)
      return {
        kind: "memo-extra-dependency",
        facts: { dependency: extra },
        detail: `手動メモの deps に、本体で使っていない \`${extra}\` があります。`,
      };
    if (missing)
      return {
        kind: "memo-missing-dependency",
        facts: { dependency: missing },
        detail: `手動メモの deps に、本体で使っている \`${missing}\` がありません。今は、最初に作ったときの古い \`${missing}\` を使い続けています。`,
      };
  }
  if (
    out.category === "PreserveManualMemo"
    || /memoization could not be preserved/i.test(`${out.reason} ${msg}`)
  ) {
    return {
      kind: "memo-not-preserved",
      facts: {},
      detail:
        "手動メモの deps が、Compiler が推論した依存と合いません（多くは、本体で使っている値が deps に足りない）。",
    };
  }
  if (out.category === "Refs" && /Passing a ref to a function/.test(msg)) {
    return {
      kind: "ref-passed-to-function",
      facts: {},
      detail: "render 中に、ref を普通の関数（hook でない関数）に渡しています。",
    };
  }
  if (out.category === "Refs") {
    return {
      kind: "ref-in-render",
      facts: {},
      detail: "render 中に、ref の `.current` を読み書きしています。",
    };
  }
  if (out.category === "Immutability" && out.hint && /end in "Ref"/.test(out.hint)) {
    const v = msg.match(/`([^`]+)` cannot be modified/)?.[1] ?? null;
    return {
      kind: "unrecognized-ref",
      facts: { variable: v },
      detail: `\`${v ?? "値"}\` の \`.current\` を書き換えています。名前が Ref で終わらないので、Compiler は ref と見分けず、props や hook の引数の書き換えとみなしました。`,
    };
  }
  if (out.category === "Immutability") {
    return {
      kind: "frozen-value-mutated",
      facts: {},
      detail: "props、hook の引数や戻り値、hook や JSX に渡した値を書き換えています。",
    };
  }
  if (/Handle (get|set) functions in ObjectExpression/.test(out.reason)) {
    return {
      kind: "unsupported-syntax",
      facts: { syntax: "object-accessor" },
      detail: "object の getter / setter を使っています。Compiler はこれを扱えません。",
    };
  }
  if (/hoisted function references/i.test(out.reason)) {
    const uses = hoistedFunctionUses(fnPath);
    if (uses.length) {
      const u = uses[0];
      const note = u.movable
        ? `\`${u.user}\` は、宣言までの間では使われていません。`
        : u.user !== "使う所"
          ? `\`${u.user}\` は、宣言までの間でも使われています。`
          : "";
      return {
        kind: "used-before-declaration",
        facts: {
          variable: { name: u.name, line: u.declLine },
          usedBy: {
            name: u.user === "使う所" ? null : u.user,
            line: u.useLine,
            usedBeforeDeclaration: !u.movable,
          },
        },
        detail: `関数 \`${u.name}\`（L${u.declLine} で宣言）を、宣言より前の ${u.user === "使う所" ? "所" : `\`${u.user}\``}（L${u.useLine}）で使っています。${note}`,
      };
    }
  }
  if (/^\[hoisting\]/.test(out.reason)) {
    const v = (msg.match(/Identifier (\w+?)\$\d+ is undefined/) ?? [])[1] ?? null;
    return {
      kind: "used-before-declaration",
      facts: { variable: { name: v, line: null }, usedBy: null },
      detail: `${v ? `\`${v}\`` : "変数"} を、宣言より前で使っています。`,
    };
  }
  if (/class/i.test(out.reason) || containsNode(fnPath, ["ClassDeclaration", "ClassExpression"])) {
    return {
      kind: "unsupported-syntax",
      facts: { syntax: "class-in-function" },
      detail: "component / hook の中で class を宣言しています。Compiler はこれを扱えません。",
    };
  }
  if (
    containsNode(fnPath, ["TryStatement"])
    && /optional|try|value block/i.test(`${out.reason} ${msg}`)
  ) {
    return {
      kind: "unsupported-syntax",
      facts: { syntax: "try-value-block" },
      detail:
        "try の中で、条件式や `?.`、`??` を使っています。この版の Compiler はこれを扱えません。",
    };
  }
  return { kind: "compiler-error", facts: {}, detail: "" };
}

/* ------------------------------------------------------------------ AST: compile / unstable-hook-result / no-contract / manual-memo */

function functionName(p) {
  if (p.node.id?.name) return p.node.id.name;
  let cur = p;
  for (let i = 0; i < 3 && cur.parentPath; i++) {
    const parent = cur.parentPath;
    if (parent.isVariableDeclarator() && parent.node.id.type === "Identifier")
      return parent.node.id.name;
    if (
      parent.isCallExpression()
      && WRAPPERS.has(parent.node.callee.name ?? parent.node.callee.property?.name)
    ) {
      cur = parent;
      continue;
    }
    break;
  }
  return null;
}

/** Compiler が対象に選ぶ位置か。'top' | 'object'（object のプロパティ）| 'call'（memo / forwardRef 以外の呼び出しの引数）| 'other' */
function selectionPosition(p) {
  let cur = p;
  while (
    cur.parentPath?.isCallExpression()
    && WRAPPERS.has(cur.parentPath.node.callee.name ?? cur.parentPath.node.callee.property?.name)
  )
    cur = cur.parentPath;
  const parent = cur.parentPath;
  if (!parent) return "other";
  if (
    parent.isProgram()
    || parent.isExportNamedDeclaration()
    || parent.isExportDefaultDeclaration()
  )
    return "top";
  if (parent.isVariableDeclarator()) {
    const decl = parent.parentPath;
    if (decl?.parentPath?.isProgram() || decl?.parentPath?.isExportNamedDeclaration()) return "top";
    return "other";
  }
  if (parent.isObjectProperty() && parent.node.value === cur.node) return "object";
  if (parent.isCallExpression()) return "call";
  return "other";
}

const objectKeyName = (p) => {
  const parent = p.parentPath;
  if (parent?.isObjectProperty() && parent.node.value === p.node) {
    const k = parent.node.key;
    return k.type === "Identifier" ? k.name : k.type === "StringLiteral" ? k.value : null;
  }
  return null;
};

/** 関数の本体が JSX を返すか、hook を呼ぶか（component / hook として選ばれるべきか） */
function rendersOrUsesHooks(fnPath) {
  let found = false;
  fnPath.traverse({
    JSXElement(q) {
      found = true;
      q.stop();
    },
    JSXFragment(q) {
      found = true;
      q.stop();
    },
    CallExpression(q) {
      const c = q.node.callee;
      const n =
        c.type === "Identifier"
          ? c.name
          : c.type === "MemberExpression" && !c.computed
            ? c.property.name
            : null;
      if (isHookName(n)) {
        found = true;
        q.stop();
      }
    },
  });
  return found;
}

const isTopLevel = (p) => {
  let cur = p.parentPath;
  while (cur && !cur.isProgram()) {
    if (cur.isFunction()) return false;
    cur = cur.parentPath;
  }
  return true;
};

const OPT_OUT = new Set(["use no memo", "use no forget"]);
const optOutOf = (node) =>
  node.body?.type === "BlockStatement"
    ? ((node.body.directives ?? []).find((x) => OPT_OUT.has(x.value.value))?.value.value ?? null)
    : null;

function resolveImport(spec, fromFile, aliases) {
  if (REACT_MODULES.has(spec)) return "react";
  if (spec.startsWith(".")) return "app";
  for (const prefix of Object.keys(aliases)) if (spec.startsWith(prefix)) return "app";
  return "library";
}

/** 契約 → このルールでの扱い */
function receiveRule(c) {
  if (!c) return null;
  const unstable = c.returns === "unstable";
  if (!unstable) return "any";
  return c.props && Object.keys(c.props).length ? "properties-only" : "not-as-input";
}

/**
 * 生存期間のための useMemo: deps が空か定数で、インスタンスを作っている（new、または module の関数の呼び出し）。
 * 返り値: {what, deps, binding, init} または null
 */
function lifetimeMemo(call) {
  const [fn, deps] = call.get("arguments");
  if (!fn || !(fn.isArrowFunctionExpression() || fn.isFunctionExpression())) return null;
  if (!deps || !deps.isArrayExpression()) return null;
  const moduleLevel = (idPath) => {
    const b = idPath.scope.getBinding(idPath.node.name);
    return !b || b.scope.path.isProgram() || b.kind === "module";
  };
  const constant = (e) => {
    if (e.isLiteral()) return true;
    if (e.isIdentifier()) return moduleLevel(e);
    if (e.isMemberExpression() && !e.node.computed) return constant(e.get("object"));
    return false;
  };
  if (!deps.get("elements").every((e) => e.node && constant(e))) return null;
  // 返す値
  let ret = null;
  if (fn.get("body").isExpression()) ret = fn.get("body");
  else {
    fn.get("body").traverse({
      Function(q) {
        q.skip();
      },
      ReturnStatement(q) {
        ret ??= q.get("argument");
      },
    });
  }
  if (!ret?.node) return null;
  while (
    ret.isTSAsExpression?.()
    || ret.isParenthesizedExpression?.()
    || ret.isTSNonNullExpression?.()
  )
    ret = ret.get("expression");
  const rootId = (e) =>
    e.isIdentifier() ? e : e.isMemberExpression() ? rootId(e.get("object")) : null;
  let instance = false;
  if (ret.isNewExpression()) instance = true;
  else if (ret.isCallExpression()) {
    const r = rootId(ret.get("callee"));
    const c = ret.node.callee;
    const last =
      c.type === "Identifier"
        ? c.name
        : c.type === "MemberExpression" && !c.computed
          ? c.property.name
          : null;
    // import した関数か、module で宣言した関数だけ（Math.max のような大域の関数は、値の計算とみなす）
    const b = r && r.scope.getBinding(r.node.name);
    instance = !!b && (b.kind === "module" || b.scope.path.isProgram()) && !isHookName(last);
  }
  if (!instance) return null;
  const decl = call.parentPath;
  const binding = decl.isVariableDeclarator() ? decl.get("id").toString() : "value";
  // 初期化関数はそのまま useState に渡す（本体に文があっても、そのまま動く）
  const fnText = fn.toString();
  const short = fnText.length <= 70 && !fnText.includes("\n");
  return {
    what: ret.isNewExpression()
      ? `インスタンス（\`${ret.get("callee").toString()}\`）`
      : `値（\`${ret.get("callee").toString()}(…)\` で作ったもの）`,
    deps: deps.node.elements.length ? "定数" : "空",
    binding: binding.startsWith("[") ? binding : `[${binding}]`,
    init: short ? fnText : null,
    fnLines: `L${fn.node.loc.start.line}${fn.node.loc.end.line !== fn.node.loc.start.line ? `〜L${fn.node.loc.end.line}` : ""}`,
  };
}

function analyzeFile(
  babel,
  file,
  ast,
  { contracts, aliases, outcomes, wholeDeps = [], manualMemo = false },
) {
  const findings = [];
  const imports = new Map(); // local name → {kind, module, imported}
  for (const node of ast.program.body) {
    if (node.type !== "ImportDeclaration") continue;
    // 契約に module ごと書かれているものは、相対 import でもライブラリとして扱う（同梱したライブラリなど）
    const spec = node.source.value;
    const kind = Object.keys(contracts).some((k) => k.startsWith(`${spec}#`))
      ? "library"
      : resolveImport(spec, file, aliases);
    for (const s of node.specifiers) {
      const imported =
        s.type === "ImportSpecifier"
          ? (s.imported.name ?? s.imported.value)
          : s.type === "ImportDefaultSpecifier"
            ? "default"
            : "*";
      imports.set(s.local.name, { kind, module: node.source.value, imported });
    }
  }
  const reportedNoContract = new Set();
  const fileDirective = (ast.program.directives ?? []).find((x) => OPT_OUT.has(x.value.value));
  const fileOptOut = fileDirective?.value.value ?? null;
  if (fileOptOut) {
    const l = fileDirective.loc.start;
    findings.push({
      rule: "compile",
      kind: "opted-out",
      file,
      loc: { line: l.line, column: l.column },
      function: "(file)",
      facts: { directive: fileOptOut, scope: "file" },
      message: `ファイルの先頭の "${fileOptOut}" で、このファイルの関数がすべて Compiler の対象から外されています。`,
    });
  }

  const calleeOf = (call) => {
    const c = call.node.callee;
    if (c.type === "Identifier") {
      const imp = imports.get(c.name);
      return imp && imp.imported !== "*"
        ? { ...imp, name: imp.imported === "default" ? c.name : imp.imported }
        : { kind: "local", name: c.name };
    }
    if (
      c.type === "MemberExpression"
      && !c.computed
      && c.object.type === "Identifier"
      && c.property.type === "Identifier"
    ) {
      const imp = imports.get(c.object.name);
      if (imp && imp.imported === "*")
        return { ...imp, imported: c.property.name, name: c.property.name };
      // import { Toast } from '…' の Toast.useToastManager() など
      if (imp)
        return {
          ...imp,
          imported: `${imp.imported === "default" ? c.object.name : imp.imported}.${c.property.name}`,
          member: c.property.name,
          name: c.property.name,
        };
      return { kind: "member", name: c.property.name };
    }
    return null;
  };
  const contractFor = (callee) => {
    if (callee.kind === "react") return REACT_CONTRACTS[callee.name] ?? { returns: "stable" };
    if (callee.kind === "library") {
      const keys = [
        `${callee.module}#${callee.imported}`,
        callee.member && `${callee.module}#${callee.member}`,
        callee.imported,
        callee.member,
      ].filter(Boolean);
      for (const k of keys) if (contracts[k]) return contracts[k];
      return null;
    }
    return undefined; // アプリの hook は、その定義のファイルで検査する
  };

  /** hook の戻り値の使われ方: 'none' | 'properties' | {wholeAt: node} */
  function usage(call) {
    const parent = call.parentPath;
    if (parent.isExpressionStatement()) return "none";
    if (parent.isMemberExpression() && parent.node.object === call.node) return "properties";
    if (parent.isVariableDeclarator() && parent.node.init === call.node) {
      const id = parent.node.id;
      if (id.type === "ObjectPattern" || id.type === "ArrayPattern") {
        const rest = (id.properties ?? id.elements ?? []).find((x) => x?.type === "RestElement");
        return rest
          ? { wholeAt: rest, why: "残り（...rest）は毎回新しい object になる" }
          : "properties";
      }
      if (id.type === "Identifier") {
        const binding = parent.scope.getBinding(id.name);
        const refs = binding?.referencePaths ?? [];
        if (refs.length === 0) return "none";
        for (const r of refs) {
          const rp = r.parentPath;
          const ok =
            (rp.isMemberExpression() && rp.node.object === r.node)
            || (rp.isVariableDeclarator()
              && rp.node.init === r.node
              && rp.node.id.type !== "Identifier");
          if (!ok) return { wholeAt: r.node };
        }
        return "properties";
      }
    }
    return { wholeAt: call.node };
  }

  /** 毎回変わる値を、hook の引数（依存配列を含む）に入れていないか、hook から返していないか */
  function inputUse(call, fnPath, fnIsHook) {
    const parent = call.parentPath;
    let refs = [call];
    if (parent.isVariableDeclarator() && parent.node.id.type === "Identifier") {
      refs = parent.scope.getBinding(parent.node.id.name)?.referencePaths ?? [];
    }
    for (const r of refs) {
      let cur = r.parentPath;
      while (cur && cur !== fnPath) {
        if (cur.isFunction()) break; // closure の中は対象外
        if (cur.isCallExpression() && isHookName(calleeOf(cur)?.name) && cur.node !== call.node)
          return r.node;
        if (fnIsHook && cur.isReturnStatement()) return r.node;
        cur = cur.parentPath;
      }
    }
    return null;
  }

  // React.memo(Component, areEqual): 比較関数があると、機械的には外せない
  if (manualMemo)
    babel.traverse(ast, {
      CallExpression(call) {
        const callee = calleeOf(call);
        if (
          !callee
          || callee.kind !== "react"
          || callee.name !== "memo"
          || call.node.arguments.length < 2
        )
          return;
        const cmp = call.node.arguments[1];
        if (
          (cmp.type === "Identifier" && cmp.name === "undefined")
          || cmp.type === "NullLiteral"
          || (cmp.type === "UnaryExpression" && cmp.operator === "void")
        )
          return;
        const l = call.node.loc?.start;
        const inner = call.node.arguments[0];
        const target = inner.type === "Identifier" ? inner.name : (inner.id?.name ?? "component");
        findings.push({
          rule: "manual-memo",
          kind: "custom-compare",
          file,
          loc: l && { line: l.line, column: l.column },
          function: target,
          facts: { component: target },
          message: `\`memo(${target}, 比較関数)\` は、比較関数で props の一部の変化を無視しています。手動メモを外すと、その変化でも render されるようになります。`,
        });
      },
    });

  babel.traverse(ast, {
    Function(fnPath) {
      if (!isTopLevel(fnPath)) return;
      const position = selectionPosition(fnPath);
      const ownName = functionName(fnPath) ?? objectKeyName(fnPath);
      const anonymousDefault =
        !ownName
        && position === "top"
        && (fnPath.parentPath.isExportDefaultDeclaration()
          || fnPath.parentPath.parentPath?.isExportDefaultDeclaration());
      if (!anonymousDefault && !isHookName(ownName) && !isComponentName(ownName)) return;
      const name = ownName ?? "(anonymous)";
      const isHook = isHookName(name);
      const loc = fnPath.node.loc?.start
        ? { line: fnPath.node.loc.start.line, column: fnPath.node.loc.start.column }
        : null;

      // compile
      const out = outcomes.get(`${file}#${locKey(loc)}`);
      const optOut = optOutOf(fnPath.node);
      if (optOut) {
        findings.push({
          rule: "compile",
          kind: "opted-out",
          file,
          loc,
          function: name,
          facts: { directive: optOut, scope: "function" },
          message: `\`${name}\` は "${optOut}" で Compiler の対象から外されています。`,
        });
      } else if (fileOptOut) {
        // ファイルごと外されている（ファイルの先頭で報告する）
      } else if (out?.kind === "error") {
        const { kind, detail, facts } = compileFinding(out, fnPath);
        findings.push({
          rule: "compile",
          kind,
          file,
          loc: out.loc ?? loc,
          function: name,
          facts: {
            ...facts,
            reason: out.reason,
            compilerMessage: out.message ?? null,
            hint: out.hint ?? null,
          },
          message: `\`${name}\` のコンパイルに失敗しました（${out.reason}${out.message && out.message !== out.reason ? `: ${out.message}` : ""}${out.hint ? `。${out.hint}` : ""}）。${detail}`,
        });
      } else if (!out && (position !== "top" || anonymousDefault) && rendersOrUsesHooks(fnPath)) {
        // Compiler の対象に選ばれない位置にある component / hook
        const wrapper =
          position === "call"
            ? (fnPath.parentPath.node.callee?.name
              ?? fnPath.parentPath.node.callee?.property?.name
              ?? null)
            : null;
        const where = anonymousDefault
          ? "default export の名前のない関数"
          : position === "object"
            ? "object のプロパティの中の関数"
            : position === "call"
              ? `\`${wrapper ?? "関数"}(…)\` に直接渡した関数`
              : "この位置の関数";
        findings.push({
          rule: "compile",
          kind: "not-selected",
          file,
          loc,
          function: name,
          facts: { position: anonymousDefault ? "anonymous-default-export" : position, wrapper },
          message: anonymousDefault
            ? "default export の名前のない関数は、Compiler の対象に選ばれていません。中の値は、毎 render 作り直されます。"
            : `\`${name}\` は Compiler の対象に選ばれていません（${where}は、名前が component や hook の形でも対象になりません）。中の値は、毎 render 作り直されます。`,
        });
      } else if (!out && isHook && position === "top") {
        findings.push({
          rule: "compile",
          kind: "hook-not-compiled",
          file,
          loc,
          function: name,
          facts: {},
          message: `\`${name}\` はコンパイルされていません（中で hook を呼ばない hook は、Compiler の対象外になります）。`,
        });
      }

      // unstable-hook-result / no-contract / manual-memo
      fnPath.traverse({
        Function(inner) {
          inner.skip(); // 入れ子の関数の中の呼び出しは見ない（hook は関数の本体で呼ぶ）
        },
        CallExpression(call) {
          const callee = calleeOf(call);
          if (!callee || !isHookName(callee.name)) return;
          if (manualMemo && callee.kind === "react" && callee.name === "useMemo") {
            const life = lifetimeMemo(call);
            if (life) {
              const l = call.node.loc?.start;
              findings.push({
                rule: "manual-memo",
                kind: "lifetime-memo",
                file,
                loc: l && { line: l.line, column: l.column },
                function: name,
                facts: { binding: life.binding, initializer: life.fnLines, deps: life.deps },
                message: `\`useMemo\` で、マウント中ずっと同じ ${life.what} を保っています（deps が ${life.deps}、初期化関数は ${life.fnLines}）。手動メモを外すと、同じであることは Compiler のキャッシュ頼みになり、キャッシュが捨てられると作り直されて、中の状態を失います。`,
              });
            }
          }
          const c = contractFor(callee);
          if (c === undefined) return;
          const used = usage(call);
          if (c === null) {
            if (used === "none" || reportedNoContract.has(`${callee.module}#${callee.imported}`))
              return;
            reportedNoContract.add(`${callee.module}#${callee.imported}`);
            const l = call.node.loc?.start;
            findings.push({
              rule: "no-contract",
              kind: "library-hook",
              file,
              loc: l && { line: l.line, column: l.column },
              function: name,
              facts: {
                hook: callee.name,
                module: callee.module,
                contractKey: `${callee.module}#${callee.imported}`,
              },
              message: `ライブラリの hook \`${callee.name}\`（${callee.module}）に契約がありません（契約のキー: "${callee.module}#${callee.imported}"）。戻り値が安定するかを判定できません。`,
            });
            return;
          }
          const rule = receiveRule(c);
          const callStart = call.node.loc?.start;
          const compiledWhole =
            rule === "properties-only" && callStart
              ? wholeDeps.find(
                  (d) =>
                    d.hookLoc?.line === callStart.line && d.hookLoc?.column === callStart.column,
                )
              : null;
          if (
            rule === "properties-only"
            && (used === "none" || used === "properties")
            && compiledWhole
          ) {
            const stable = Object.entries(c.props)
              .filter(([, v]) => v.returns !== "unstable")
              .map(([k]) => k);
            const v = compiledWhole.variable ? `\`${compiledWhole.variable}\`` : "戻り値";
            const at = compiledWhole.scopeLoc;
            findings.push({
              rule: "unstable-hook-result",
              kind: "whole-dependency",
              file,
              loc: at,
              function: name,
              facts: {
                hook: callee.name,
                variable: compiledWhole.variable ?? null,
                stableProps: stable,
              },
              message: `\`${callee.name}\` は毎回新しい object を返します（${c.reason ?? "契約"}）。Compiler は ${lineOf(at)} の計算で、その戻り値 ${v} を丸ごと依存にしています（メソッド呼び出し \`${compiledWhole.variable ?? "x"}.f(…)\` や、丸ごとの受け渡しは、object 全体への依存になります）。このため、その計算は毎回やり直されます。安定な値: ${stable.map((k) => (/^\d+$/.test(k) ? `[${k}]` : `\`${k}\``)).join("、") || "（契約の props）"}。`,
            });
          } else if (rule === "properties-only" && used !== "none" && used !== "properties") {
            const at = used.wholeAt.loc?.start;
            const stable = Object.entries(c.props)
              .filter(([, v]) => v.returns !== "unstable")
              .map(([k]) => k);
            findings.push({
              rule: "unstable-hook-result",
              kind: "used-whole",
              file,
              loc: at && { line: at.line, column: at.column },
              function: name,
              facts: { hook: callee.name, stableProps: stable },
              message: `\`${callee.name}\` は毎回新しい object を返します（${c.reason ?? "契約"}）。その戻り値を丸ごと使っています${used.why ? `（${used.why}）` : ""}。安定な値: ${stable.map((k) => (/^\d+$/.test(k) ? `[${k}]` : `\`${k}\``)).join("、") || "（契約の props）"}。`,
            });
          } else if (rule === "not-as-input") {
            const at = inputUse(call, fnPath, isHook);
            if (at) {
              const l = at.loc?.start;
              findings.push({
                rule: "unstable-hook-result",
                kind: "used-as-input",
                file,
                loc: l && { line: l.line, column: l.column },
                function: name,
                facts: { hook: callee.name },
                message: `\`${callee.name}\` の戻り値は毎回変わります（${c.reason ?? "契約"}）。それを hook の引数や依存${isHook ? "、hook の戻り値" : ""}に使っています。`,
              });
            }
          }
        },
      });
    },
  });
  // JSX で component として使っている関数（<Foo />、<views.waiting />）の参照先が、コンパイルされていないか
  const reported = new Set(
    findings.filter((f) => f.kind === "not-selected").map((f) => `${f.loc?.line}:${f.loc?.column}`),
  );
  const resolveTag = (namePath, scopePath) => {
    const n = namePath.node;
    if (n.type === "JSXIdentifier") {
      if (!/^[A-Z]/.test(n.name)) return null;
      const b = scopePath.scope.getBinding(n.name);
      if (!b) return null;
      if (b.path.isFunctionDeclaration()) return { fn: b.path, label: n.name, key: n.name };
      if (b.path.isVariableDeclarator()) {
        const init = b.path.get("init");
        if (init.isArrowFunctionExpression() || init.isFunctionExpression())
          return { fn: init, label: n.name, key: n.name };
      }
      return null;
    }
    if (n.type === "JSXMemberExpression") {
      const chain = [];
      let cur = n;
      while (cur.type === "JSXMemberExpression") {
        chain.unshift(cur.property.name);
        cur = cur.object;
      }
      if (cur.type !== "JSXIdentifier") return null;
      const b = scopePath.scope.getBinding(cur.name);
      if (!b?.path.isVariableDeclarator()) return null;
      let obj = b.path.get("init");
      let value = null;
      for (const key of chain) {
        if (!obj?.isObjectExpression()) return null;
        const prop = obj
          .get("properties")
          .find(
            (p) =>
              p.isObjectProperty()
              && !p.node.computed
              && ((p.node.key.type === "Identifier" && p.node.key.name === key)
                || (p.node.key.type === "StringLiteral" && p.node.key.value === key)),
          );
        if (!prop) return null;
        value = prop.get("value");
        obj = value;
      }
      if (value && (value.isArrowFunctionExpression() || value.isFunctionExpression()))
        return { fn: value, label: [cur.name, ...chain].join("."), key: chain.at(-1) };
    }
    return null;
  };
  babel.traverse(ast, {
    JSXOpeningElement(el) {
      const target = resolveTag(el.get("name"), el);
      if (!target) return;
      const fn = target.fn;
      const l = fn.node.loc?.start;
      const key = l && `${l.line}:${l.column}`;
      if (!key || reported.has(key)) return;
      if (outcomes.get(`${file}#${l.line}:${l.column}`) || optOutOf(fn.node) || fileOptOut) return;
      // JSX も hook もない関数（`() => null` など）は、どこに置いても Compiler の対象にならない（メモ化するものがない）
      if (!rendersOrUsesHooks(fn)) return;
      reported.add(key);
      const inObject = target.label.includes(".");
      findings.push({
        rule: "compile",
        kind: "not-selected",
        file,
        loc: { line: l.line, column: l.column },
        function: target.label,
        facts: { position: inObject ? "object" : "other", usedAsJsx: target.label },
        message: `\`<${target.label} />\` として component に使っている関数（${lineOf(l)}）が、Compiler の対象に選ばれていません（${inObject ? "object のプロパティの中の関数は、対象になりません" : "この形の関数は、対象になりません"}）。中の値は、毎 render 作り直されます。`,
      });
    },
  });
  return findings;
}

/* ------------------------------------------------------------------ 本体 */

/**
 * manualMemo: 手動メモを外す前の検査（manual-memo ルール）も行う。外す前の時点でだけ付ける
 */
function createMemoLint({
  babel,
  contracts = {},
  aliases = {},
  compilerVersion,
  manualMemo = false,
} = {}) {
  const detector = createDetector({ compilerVersion });
  const outcomes = new Map(); // `${file}#${line}:${col}` → {kind: 'success'|'error', reason}
  const logger = {
    logEvent(filename, event) {
      detector.logger.logEvent(filename, event);
      if (!event.fnLoc?.start) return;
      const key = `${path.resolve(filename)}#${event.fnLoc.start.line}:${event.fnLoc.start.column}`;
      if (event.kind === "CompileSuccess") outcomes.set(key, { kind: "success" });
      else if (
        event.kind === "CompileError"
        || event.kind === "PipelineError"
        || event.kind === "CompileUnexpectedThrow"
      ) {
        const d = event.detail?.options ?? event.detail ?? {};
        const err = (d.details ?? []).find((x) => x.kind === "error");
        const hint = (d.details ?? []).find((x) => x.kind === "hint")?.message ?? null;
        const l = err?.loc?.start ?? d.loc?.start ?? null;
        const prev = outcomes.get(key);
        // CompileError（診断つき）を、CompileUnexpectedThrow / PipelineError（文字列だけ）より優先する
        if (prev?.kind !== "success" && !(prev?.kind === "error" && prev.fromDiagnostic)) {
          outcomes.set(key, {
            kind: "error",
            fromDiagnostic: event.kind === "CompileError",
            category: d.category ?? null,
            reason: d.reason ?? event.data ?? event.kind,
            message: err?.message ?? d.description ?? null,
            hint,
            loc: l && { line: l.line, column: l.column },
          });
        }
      }
    },
    debugLogIRs(v) {
      detector.logger.debugLogIRs(v);
    },
  };

  function result({
    files = [],
    astFor = (file) =>
      babel.parseSync(fs.readFileSync(file, "utf8"), {
        filename: file,
        babelrc: false,
        configFile: false,
        parserOpts: { plugins: parserPluginsFor(file) },
      }),
  } = {}) {
    const findings = [];
    const loops = new Map(); // file → [{start, end}]
    const loopRanges = (file) => {
      if (!loops.has(file)) {
        const ranges = [];
        const ast = astFor(file);
        babel.traverse(ast, {
          Loop(p) {
            ranges.push({ start: p.node.loc.start, end: p.node.loc.end });
          },
        });
        loops.set(file, ranges);
      }
      return loops.get(file);
    };
    const before = (a, b) => a.line < b.line || (a.line === b.line && a.column <= b.column);
    for (const f of detector.result().findings) {
      const file = f.file ? path.resolve(f.file) : f.file;
      const inLoop = (loc) =>
        !!(file && loc && loopRanges(file).some((r) => before(r.start, loc) && before(loc, r.end)));
      findings.push(...droppedMemoFindings({ ...f, file }, { inLoop }));
    }
    const wholeByFile = new Map();
    for (const fn of detector.result().functions) {
      if (!fn.file || fn.outcome !== "CompileSuccess" || !fn.wholeDeps?.length) continue;
      const key = path.resolve(fn.file);
      wholeByFile.set(key, [...(wholeByFile.get(key) ?? []), ...fn.wholeDeps]);
    }
    for (const file of files.map((f) => path.resolve(f))) {
      findings.push(
        ...analyzeFile(babel, file, astFor(file), {
          contracts,
          aliases,
          outcomes,
          wholeDeps: wholeByFile.get(file) ?? [],
          manualMemo,
        }),
      );
    }
    findings.sort(
      (a, b) =>
        (a.file ?? "").localeCompare(b.file ?? "") || (a.loc?.line ?? 0) - (b.loc?.line ?? 0),
    );
    return { findings };
  }

  return { logger, result };
}

function formatFinding(f) {
  return f.message;
}

module.exports = { createMemoLint, formatFinding, REACT_CONTRACTS, RULES };
