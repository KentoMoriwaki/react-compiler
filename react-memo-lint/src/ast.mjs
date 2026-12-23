export const hookName = (name) => name === "use" || /^use[A-Z0-9]/.test(name ?? "");
export const componentName = (name) => /^[A-Z]/.test(name ?? "");

export function isFunction(node) {
  return ["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"].includes(
    node?.type,
  );
}

export function unwrap(node) {
  while (
    [
      "ChainExpression",
      "TSAsExpression",
      "TSSatisfiesExpression",
      "TSNonNullExpression",
      "TSTypeAssertion",
      "TSInstantiationExpression",
    ].includes(node?.type)
  ) {
    node = node.expression;
  }
  return node;
}

export function propertyName(node) {
  if (!node) return undefined;
  const property = node.property ?? node.key;
  return !node.computed && property?.type === "Identifier"
    ? property.name
    : property?.type === "Literal" && typeof property.value === "string"
      ? property.value
      : undefined;
}

export function definition(source, node) {
  if (node?.type !== "Identifier") return undefined;
  for (let scope = source.getScope(node); scope; scope = scope.upper) {
    const variable = scope.set.get(node.name);
    if (variable) return variable.defs.length === 1 ? variable.defs[0] : undefined;
  }
}

function importInfo(source, node) {
  const def = definition(source, node);
  if (def?.type !== "ImportBinding") return undefined;
  const specifier = def.node;
  return {
    module: def.parent.source.value,
    name:
      specifier.type === "ImportSpecifier"
        ? (specifier.imported.name ?? specifier.imported.value)
        : "*",
  };
}

export function reactNamespace(source, node, seen = new Set()) {
  node = unwrap(node);
  if (!node || seen.has(node)) return false;
  seen.add(node);
  const info = importInfo(source, node);
  if (info?.module === "react" && info.name === "*") return true;
  const def = definition(source, node);
  return (
    def?.type === "Variable"
    && def.parent.kind === "const"
    && def.node.id.type === "Identifier"
    && reactNamespace(source, def.node.init, seen)
  );
}

export function reactAPI(source, node, seen = new Set()) {
  node = unwrap(node);
  if (!node || seen.has(node)) return undefined;
  seen.add(node);
  if (node.type === "Identifier") {
    const imported = importInfo(source, node);
    if (imported?.module === "react") return imported.name;
    const def = definition(source, node);
    if (def?.type === "Variable" && def.parent.kind === "const") {
      if (def.node.id.type === "Identifier") return reactAPI(source, def.node.init, seen);
      if (def.node.id.type === "ObjectPattern" && reactNamespace(source, def.node.init)) {
        const property = def.node.id.properties.find(
          (prop) =>
            prop.type === "Property"
            && prop.value.type === "Identifier"
            && prop.value.name === node.name,
        );
        return propertyName(property);
      }
    }
  }
  if (node.type === "MemberExpression" && reactNamespace(source, node.object))
    return propertyName(node);
}

export function hookCall(source, node) {
  node = unwrap(node);
  if (node?.type !== "CallExpression") return false;
  const callee = unwrap(node.callee);
  const api = reactAPI(source, callee);
  if (api) return hookName(api);
  if (callee.type === "Identifier") {
    const info = importInfo(source, callee);
    return hookName(info?.name ?? callee.name);
  }
  return (
    callee.type === "MemberExpression"
    && callee.object.type === "Identifier"
    && (componentName(callee.object.name) || importInfo(source, callee.object)?.name === "*")
    && hookName(propertyName(callee))
  );
}

export function walk(source, node, visit, skipFunctions = false) {
  if (!node) return;
  visit(node);
  if (skipFunctions && isFunction(node)) return;
  for (const key of source.visitorKeys[node.type] ?? []) {
    const children = node[key];
    for (const child of Array.isArray(children) ? children : [children]) {
      if (child?.type) walk(source, child, visit, skipFunctions);
    }
  }
}

export function enclosingFunction(source, node) {
  return source.getAncestors(node).findLast(isFunction);
}
