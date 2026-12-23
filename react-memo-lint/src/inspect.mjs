import { SourceMap } from "node:module";
import { parseSync, traverse } from "@babel/core";
import { hookName } from "./ast.mjs";
import { compileSource, eventDiagnostic } from "./compile.mjs";

function parse(filename, source) {
  return parseSync(source, {
    filename,
    babelrc: false,
    configFile: false,
    parserOpts: {
      plugins: ["typescript", ...(filename.endsWith(".tsx") ? ["jsx"] : [])],
    },
  });
}

/** The identifier a function is declared with, or assigned to. */
function nameOf(path) {
  if (path.node.id) return path.node.id;
  const { parent } = path;
  return parent.type === "VariableDeclarator" ? parent.id : undefined;
}

export function functionsIn(filename, source, name) {
  const ast = parse(filename, source);
  const matches = [];
  traverse(ast, {
    Function(path) {
      if (nameOf(path)?.name === name) matches.push(path);
    },
  });
  return matches;
}

function at(loc, fn) {
  return loc?.start.index === fn.node.start || loc?.start.index === fn.node.body.start;
}

// Parse the generated code, but locate its nodes in the original source. A
// node the Compiler made up has no location.
function parseCompiled(filename, source, { code, map }) {
  const ast = parse(filename, code);
  const sourceMap = new SourceMap(map);
  const lineStarts = [0];
  for (const match of source.matchAll(/\r\n|\n/g)) lineStarts.push(match.index + match[0].length);
  function original({ line, column }) {
    const entry = sourceMap.findEntry(line - 1, column);
    if (
      entry.originalSource === undefined
      || entry.generatedLine !== line - 1
      || entry.generatedColumn !== column
    )
      return;
    return {
      line: entry.originalLine + 1,
      column: entry.originalColumn,
      index: lineStarts[entry.originalLine] + entry.originalColumn,
    };
  }
  function locate(path) {
    const { node } = path;
    // The source map has the name of a JSX tag, not its "<".
    if (node.type === "JSXOpeningElement") {
      const name = original(node.name.loc.start);
      return name && { ...name, column: name.column - 1, index: name.index - 1 };
    }
    const start = original(node.loc.start);
    if (start) return start;
    // { error } becomes { error: error_0 } when the name is taken.
    if (path.key === "value" && path.parentPath.isObjectProperty())
      return path.parent.key.loc?.start;
    if (path.key !== "id" || !path.parentPath.isVariableDeclarator()) return;
    // A parameter with a default becomes a declaration of its own, and the
    // source map has the parameter's position on the declaration.
    const declaration = path.parentPath.parent.loc?.start;
    if (declaration && source.startsWith(node.name, declaration.index)) return declaration;
  }
  traverse(ast, {
    enter(path) {
      const start = path.node.loc && locate(path);
      path.node.loc = start && { start, end: start };
    },
  });
  return ast;
}

export function compileTarget(filename, source, fn, printIR = false) {
  const result = compileSource(filename, source, {
    sourcemap: true,
    memoIr: printIR,
  });
  const matching = result.events.filter((e) => at(e.fnLoc, fn));
  const success = matching.find((e) => e.kind === "CompileSuccess");
  if (!success) {
    const failure = result.events.find((e) => e.kind === "TransformError") ?? matching[0];
    const reason = failure ? eventDiagnostic(filename, failure) : null;
    throw new Error(
      filename
        + ":"
        + fn.node.loc.start.line
        + " "
        + (reason ? reason.kind + " " + (reason.reason ?? "") : "Compiler 未選択"),
    );
  }
  const name = nameOf(fn);
  let compiled;
  traverse(parseCompiled(filename, source, result), {
    Function(path) {
      const candidate = nameOf(path);
      if (candidate?.name === name.name && candidate.loc?.start.index === name.start)
        compiled = path;
      path.skip();
    },
  });
  if (!compiled) throw new Error("生成された関数を元の位置に対応付けられませんでした");
  return {
    compiled,
    success,
    ir: printIR ? JSON.stringify(success.memoIr, null, 2) : undefined,
  };
}

// Match the cache tests emitted by the pinned Compiler. Only generated tests
// against this function's cache count. A user-written if is not a cache guard.
function cacheTest(test, cache) {
  if (test.isLogicalExpression({ operator: "||" })) {
    const a = cacheTest(test.get("left"), cache),
      b = cacheTest(test.get("right"), cache);
    if (a && b) return [...a, ...b];
  }
  if (!test.isBinaryExpression()) return;
  const left = test.node.left;
  if (left.type !== "MemberExpression" || !left.computed || left.object.name !== cache) return;
  if (test.node.operator === "!==") return [test.get("right")];
  if (
    test.node.operator === "==="
    && test.node.right.arguments?.[0]?.value === "react.memo_cache_sentinel"
  )
    return [];
}

// A generated temporary often feeds a named declaration just outside the
// guard. Match by Babel binding identity, since sibling blocks can reuse t1.
function cacheBlocks(compiled, success) {
  const guards = new Map(),
    producers = new Map();
  const cache = compiled.node.body.body?.[0]?.declarations?.[0]?.id.name;
  function assignmentTarget(stmt) {
    if (!stmt.isExpressionStatement()) return;
    const expr = stmt.get("expression");
    if (expr.isAssignmentExpression() && expr.get("left").isIdentifier())
      return expr.scope.getBinding(expr.node.left.name);
  }
  compiled.traverse({
    Function(p) {
      p.skip();
    },
    IfStatement(path) {
      if (!cache || path.node.loc) return;
      const tests = cacheTest(path.get("test"), cache);
      if (!tests) return;
      guards.set(path, tests);
      for (const stmt of path.get("consequent.body")) {
        const binding = assignmentTarget(stmt);
        if (binding) producers.set(binding, { guard: path, statement: stmt });
      }
      // Branches may assign a result in several places. The cache hit
      // still restores that binding from a single slot.
      for (const stmt of path.get("alternate.body")) {
        const binding = assignmentTarget(stmt);
        if (binding && !producers.has(binding))
          producers.set(binding, {
            guard: path,
            statement: path.get("consequent"),
          });
      }
    },
  });
  // Every slot the Compiler allocated must belong to a guard found above.
  const slots = new Set();
  compiled.traverse({
    MemberExpression(path) {
      const { object, property, computed } = path.node;
      if (
        computed
        && object.name === cache
        && property.type === "NumericLiteral"
        && path.findParent((parent) => guards.has(parent))
      )
        slots.add(property.value);
    },
  });
  if (slots.size !== success.memoSlots)
    throw new Error(
      "キャッシュ条件の形式を確認してください。検出 "
        + slots.size
        + " / Compiler "
        + success.memoSlots,
    );
  return { guards, producers };
}

function readNames(expression, fn, resolve = (ref) => [ref.toString()]) {
  const names = new Set();
  function add(p) {
    if (p.scope.getBinding(p.node.name)?.scope.getFunctionParent() !== fn.scope) return;
    let ref = p;
    while (
      (ref.parentPath.isMemberExpression() || ref.parentPath.isOptionalMemberExpression())
      && ref.key === "object"
      && !ref.parent.computed
    )
      ref = ref.parentPath;
    for (const name of resolve(ref)) names.add(name);
  }
  if (expression.isIdentifier()) add(expression);
  else expression.traverse({ ReferencedIdentifier: add });
  return [...names];
}

export function inspect(fn, compiled, success) {
  const { guards, producers } = cacheBlocks(compiled, success);
  const original = new Map(),
    returns = new Map(),
    tags = new Map();
  const names = new Map(
    Object.values(fn.scope.bindings).map((b) => [b.identifier.start, b.identifier.name]),
  );
  if (!fn.get("body").isBlockStatement()) returns.set(fn.node.body.start, fn.get("body"));
  fn.traverse({
    Function(p) {
      p.skip();
    },
    VariableDeclarator(p) {
      for (const id of Object.values(p.getBindingIdentifiers())) {
        names.set(id.start, id.name);
        original.set(id.start, { name: id.name, path: p });
      }
    },
    ReturnStatement(p) {
      returns.set(p.node.start, p);
    },
  });
  fn.traverse({
    JSXOpeningElement(p) {
      tags.set(p.node.start, p);
    },
  });
  function originalName(binding) {
    return names.get(binding?.identifier.loc?.start.index);
  }
  // Expand generated dependency temporaries through their own cache tests.
  // Never interpret an identifier such as a user-defined "t1" by spelling.
  function dependencies(test, seen = new Set()) {
    let root = test;
    while (root.isMemberExpression() || root.isOptionalMemberExpression())
      root = root.get("object");
    const binding = root.isIdentifier() && root.scope.getBinding(root.node.name);
    const producer = producers.get(binding);
    if (!binding || seen.has(binding)) return [test.toString()];
    const name = originalName(binding);
    if (name) return [name + test.toString().slice(root.node.name.length)];
    const next = new Set([...seen, binding]);
    if (!producer) {
      if (binding.path.isVariableDeclarator() && binding.path.node.init)
        return readNames(binding.path.get("init"), compiled, (ref) => dependencies(ref, next));
      return [test.toString()];
    }
    return guards.get(producer.guard).flatMap((dep) => dependencies(dep, next));
  }
  const rows = [];
  function add(name, location, originalPath, path, alias, site = path) {
    const source = originalPath?.isVariableDeclarator()
      ? originalPath.parentPath.toString()
      : originalPath?.toString();
    const input = originalPath?.isVariableDeclarator()
      ? originalPath.get("init")
      : originalPath?.isReturnStatement()
        ? originalPath.get("argument")
        : originalPath;
    const guard = site.findParent((p) => guards.has(p));
    const tests = guards.get(guard);
    const hook =
      input?.isCallExpression() && hookName(input.get("callee").toString().split(".").at(-1));
    const deps = tests
      ? tests.flatMap((t) => dependencies(t))
      : input?.node
        ? readNames(input, fn)
        : [];
    const kind = guard ? "cache" : hook ? "hook" : "read";
    const generated = [
      guard && "if (" + guard.get("test").toString() + ")",
      path.toString(),
      alias?.toString(),
    ]
      .filter(Boolean)
      .join("\n");
    rows.push({
      name,
      line: location.start.line,
      kind,
      deps: [...new Set(deps)].sort(),
      source,
      generated,
    });
  }
  function definition(name, loc, source, statement, value, binding) {
    const from = value?.isIdentifier() ? value.scope.getBinding(value.node.name) : binding;
    const producer = producers.get(from);
    if (producer && (!value || !originalName(from)))
      add(name, loc, source, producer.statement, value && statement);
    else if (value) add(name, loc, source, statement);
  }
  compiled.traverse({
    Function(p) {
      p.skip();
    },
    VariableDeclarator(p) {
      for (const id of Object.values(p.getBindingIdentifiers())) {
        const info = original.get(id.loc?.start.index);
        if (!info) continue;
        definition(
          info.name,
          id.loc,
          info.path,
          p.parentPath,
          p.node.init && p.get("init"),
          p.scope.getBinding(id.name),
        );
      }
    },
    ReturnStatement(p) {
      if (!p.node.argument) return;
      const originalReturn =
        returns.get(p.node.loc?.start.index) ?? returns.get(p.node.argument.loc?.start.index);
      // Compiler can synthesize a return for its early-return sentinel.
      if (originalReturn)
        definition("return", originalReturn.node.loc, originalReturn, p, p.get("argument"));
    },
  });
  // Report the site that builds JSX, without claiming the child renders.
  function addJSX(path, site = path) {
    const tag = tags.get(path.node.loc?.start.index);
    if (!tag || !site.findParent((parent) => guards.has(parent))) return;
    const name = tag.get("name").toString();
    if (/^[A-Z]/.test(name)) add("<" + name + ">", tag.node.loc, tag, path, undefined, site);
  }
  // The Compiler moves a closure to a module function that takes the captured
  // values and returns it. Its JSX depends on the call that passes them.
  function outlined(call, site, seen) {
    const { callee } = call.node;
    const binding = callee.type === "Identifier" ? call.scope.getBinding(callee.name) : undefined;
    if (!binding?.path.isFunctionDeclaration() || binding.identifier.loc || seen.has(binding))
      return;
    const next = new Set([...seen, binding]);
    binding.path.traverse({
      JSXOpeningElement: (path) => addJSX(path, site),
      CallExpression: (path) => outlined(path, site, next),
    });
  }
  compiled.traverse({
    JSXOpeningElement: (path) => addJSX(path),
    CallExpression: (path) => outlined(path, path, new Set()),
  });
  return rows.sort((a, b) => a.line - b.line);
}

function rootName(name) {
  return name.split(/[?.\[]/, 1)[0];
}

// An edge only says a test can invalidate or an input is read. Even when a
// producer runs again, the value it returns may still compare equal.
export function impact(rows, change) {
  const reached = new Set([change]);
  const edges = [];
  for (const input of reached) {
    if (
      rows.filter((r) => r.name === input).length > 1
      && !input.startsWith("<")
      && input !== "return"
    )
      throw new Error("同名の変数を区別できません: " + input);
    for (const row of rows) {
      if (!row.deps.some((d) => d === input || rootName(d) === input)) continue;
      edges.push({ from: input, to: row.name, kind: row.kind, line: row.line });
      reached.add(row.name);
    }
  }
  return edges;
}

export function differences(before, after) {
  const names = new Set([...before, ...after].map((r) => r.name));
  const changes = [];
  for (const name of names) {
    const state = (rows) =>
      rows.filter((row) => row.name === name).map(({ kind, deps }) => ({ kind, deps }));
    const a = state(before),
      b = state(after);
    if (JSON.stringify(a) !== JSON.stringify(b)) changes.push({ name, before: a, after: b });
  }
  return changes;
}
