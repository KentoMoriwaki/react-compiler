import ts from "typescript";
import { componentName, hookName } from "./ast.mjs";
import { readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export function sourceFiles({ root, directories }, { includeModuleScripts = false } = {}) {
  function files(dir) {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return entry.name === "node_modules" ? [] : files(path);
      if (includeModuleScripts && /\.[cm]ts$/.test(path)) return [path];
      return /\.tsx?$/.test(path) && !path.endsWith(".d.ts") ? [path] : [];
    });
  }
  return directories.flatMap((dir) => files(join(root, dir))).sort((a, b) => a.localeCompare(b));
}

function isFunction(node) {
  return (
    node
    && (ts.isArrowFunction(node) || ts.isFunctionExpression(node) || ts.isFunctionDeclaration(node))
  );
}

function nameOf(node) {
  if (ts.isIdentifier(node)) return node.text;
  if (ts.isPropertyAccessExpression(node)) return node.name.text;
  if (ts.isStringLiteral(node)) return node.text;
}

function unwrap(node) {
  while (
    node
    && (ts.isParenthesizedExpression(node)
      || ts.isAsExpression(node)
      || ts.isSatisfiesExpression(node)
      || ts.isNonNullExpression(node))
  ) {
    node = node.expression;
  }
  return node;
}

function functionName(node) {
  if (node.name) return nameOf(node.name);
  const parent = node.parent;
  if (ts.isVariableDeclaration(parent)) return nameOf(parent.name);
  if (
    ts.isCallExpression(parent)
    && parent.arguments[0] === node
    && ["memo", "forwardRef"].includes(nameOf(parent.expression))
  ) {
    if (ts.isVariableDeclaration(parent.parent)) return nameOf(parent.parent.name);
  }
}

// The Compiler doesn't log functions it didn't select. Enumerate candidates
// independently from naming, JSX and hook usage, and references as JSX tags.
// TypeScript symbol resolution covers imported components, aliases and null-only renders.
export function collectTargets(files, programs) {
  const targets = new Map();
  const wanted = new Set(files.map((file) => resolve(file)));
  const visited = new Set();

  function add(fn, name) {
    if (!isFunction(fn) || !fn.body) return;
    const sf = fn.getSourceFile();
    if (!wanted.has(resolve(sf.fileName))) return;
    // Babel's FunctionDeclaration location starts after export/default,
    // whereas TypeScript includes those modifiers in the declaration range.
    const startPosition = ts.isFunctionDeclaration(fn)
      ? ((
          fn.modifiers?.find((modifier) => modifier.kind === ts.SyntaxKind.AsyncKeyword)
          ?? fn.getChildren(sf).find((child) => child.kind === ts.SyntaxKind.FunctionKeyword)
        )?.getStart(sf) ?? fn.getStart(sf))
      : fn.getStart(sf);
    const start = sf.getLineAndCharacterOfPosition(startPosition);
    const body = sf.getLineAndCharacterOfPosition(fn.body.getStart(sf));
    const key = `${resolve(sf.fileName)}:${start.line + 1}:${start.character}`;
    targets.set(key, {
      file: resolve(sf.fileName),
      name: name ?? functionName(fn) ?? "(anonymous)",
      line: start.line + 1,
      column: start.character,
      bodyLine: body.line + 1,
      bodyColumn: body.character,
    });
  }

  function inspectProgram(program) {
    const checker = program.getTypeChecker();
    function resolveSymbol(node) {
      let symbol = checker.getSymbolAtLocation(node);
      if (symbol && symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol);
      return symbol;
    }
    function functionForSymbol(symbol, seen = new Set()) {
      if (!symbol || seen.has(symbol)) return;
      seen.add(symbol);
      for (const declaration of symbol.declarations ?? []) {
        if (isFunction(declaration)) return declaration;
        if (
          ((ts.isVariableDeclaration(declaration) || ts.isPropertyAssignment(declaration))
            && declaration.initializer)
          || ts.isExportAssignment(declaration)
        ) {
          const init = unwrap(declaration.initializer ?? declaration.expression);
          if (isFunction(init)) return init;
          if (ts.isIdentifier(init) || ts.isPropertyAccessExpression(init)) {
            const resolved = functionForSymbol(resolveSymbol(init), seen);
            if (resolved) return resolved;
          }
          if (
            ts.isCallExpression(init)
            && ["memo", "forwardRef"].includes(nameOf(init.expression))
            && init.arguments[0]
          ) {
            const inner = unwrap(init.arguments[0]);
            if (isFunction(inner)) return inner;
            const resolved = functionForSymbol(resolveSymbol(inner), seen);
            if (resolved) return resolved;
          }
        }
      }
    }
    function visit(node) {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const fn = functionForSymbol(resolveSymbol(node.tagName));
        if (fn) add(fn, functionName(fn) ?? nameOf(node.tagName));
      }
      if (isFunction(node) && node.body) {
        const name = functionName(node);
        const component =
          componentName(name)
          || (ts.isExportAssignment(node.parent) && node.parent.expression === node)
          || (ts.isFunctionDeclaration(node)
            && node.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword));
        let reactLike = false;
        function scan(child) {
          if (isFunction(child)) return;
          if (
            component
            && (ts.isJsxElement(child)
              || ts.isJsxSelfClosingElement(child)
              || ts.isJsxFragment(child))
          )
            reactLike = true;
          if (ts.isCallExpression(child)) {
            const called = nameOf(child.expression);
            const symbol = resolveSymbol(child.expression);
            const resolved = symbol?.name;
            // Connect's server.middlewares.use registers a Vite middleware, not a React hook.
            const middleware =
              resolved === "use"
              && ts.isPropertyAccessExpression(child.expression)
              && symbol.declarations?.some((d) =>
                /[/\\]node_modules[/\\]vite[/\\]/.test(d.getSourceFile().fileName),
              );
            const testAPI = symbol?.declarations?.some((declaration) =>
              /[/\\]node_modules[/\\](?:vitest|@vitest|playwright|@playwright)[/\\]/.test(
                declaration.getSourceFile().fileName,
              ),
            );
            if (
              (!middleware && !testAPI && (hookName(called) || hookName(resolved)))
              || (component && (called === "createElement" || resolved === "createElement"))
            )
              reactLike = true;
          }
          if (!reactLike) ts.forEachChild(child, scan);
        }
        if (hookName(name)) add(node, name);
        else {
          scan(node.body);
          if (reactLike) add(node, name);
        }
      }
      ts.forEachChild(node, visit);
    }
    for (const sf of program.getSourceFiles()) {
      if (wanted.has(resolve(sf.fileName))) {
        visited.add(resolve(sf.fileName));
        visit(sf);
      }
    }
  }

  for (const program of programs) inspectProgram(program);
  const missing = [...wanted].filter((file) => !visited.has(file));
  if (missing.length) throw new Error(`Compiler inventory could not read: ${missing.join(", ")}`);
  return [...targets.values()].sort(
    (a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.column - b.column,
  );
}

const configs = new Map();
function readConfig(path) {
  if (configs.has(path)) return configs.get(path);
  const fail = (errors) => {
    throw new Error(
      errors.map((e) => ts.flattenDiagnosticMessageText(e.messageText, "\n")).join("\n"),
    );
  };
  const { config, error } = ts.readConfigFile(path, (file) => ts.sys.readFile(file));
  if (error) fail([error]);
  const parsed = ts.parseJsonConfigFileContent(config, ts.sys, dirname(path));
  if (parsed.errors.length) fail(parsed.errors);
  const { fileNames, options, projectReferences } = parsed;
  const result = { path, fileNames, options, projectReferences };
  configs.set(path, result);
  return result;
}

/** The tsconfig that lists the file, or else the closest one above it. */
export function configFor(project, file) {
  const candidates = project.tsconfig.map(readConfig);
  return (
    candidates.find(({ fileNames }) => fileNames.includes(file))
    ?? candidates
      .filter(({ path }) => file.startsWith(dirname(path) + "/"))
      .sort((a, b) => b.path.length - a.path.length)[0]
  );
}

export function programsForSources(project, files) {
  return project.tsconfig.map((path) => {
    const config = readConfig(path);
    return ts.createProgram({
      // Include sources that the tsconfig itself leaves out.
      rootNames: [
        ...new Set([
          ...config.fileNames,
          ...files.filter((file) => configFor(project, file)?.path === path),
        ]),
      ],
      options: config.options,
      projectReferences: config.projectReferences,
    });
  });
}
