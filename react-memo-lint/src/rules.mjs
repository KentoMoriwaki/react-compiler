import { expressionType } from "./types.mjs";
import { suppressesReact } from "./suppression.mjs";
import ts from "typescript";
import {
  componentName,
  definition,
  enclosingFunction,
  hookCall,
  isFunction,
  propertyName,
  reactAPI,
  reactNamespace,
  unwrap,
  walk,
} from "./ast.mjs";

const manual = new Set(["useMemo", "useCallback", "memo"]);
const effects = new Set(["useEffect", "useLayoutEffect", "useInsertionEffect"]);

function rule(message, create) {
  return {
    meta: { type: "problem", schema: [], messages: { violation: message } },
    create,
  };
}

const noManualMemoization = rule("Do not use React manual memoization.", (context) => {
  const source = context.sourceCode;
  const report = (node) => context.report({ node, messageId: "violation" });
  return {
    ImportSpecifier(node) {
      if (
        node.parent.source.value === "react"
        && manual.has(node.imported.name ?? node.imported.value)
      )
        report(node);
    },
    ExportSpecifier(node) {
      if (node.parent.source?.value === "react" && manual.has(node.local.name ?? node.local.value))
        report(node);
    },
    MemberExpression(node) {
      if (manual.has(reactAPI(source, node))) report(node);
    },
    VariableDeclarator(node) {
      if (node.id.type === "ObjectPattern" && reactNamespace(source, node.init)) {
        for (const property of node.id.properties) {
          if (manual.has(propertyName(property))) report(property);
        }
      }
    },
  };
});

const noCompilerOptOut = rule("Do not opt out of React Compiler.", (context) => ({
  ExpressionStatement(node) {
    if (node.directive && ["use no memo", "use no forget"].includes(node.directive)) {
      context.report({ node, messageId: "violation" });
    }
  },
}));

const noLintSuppression = rule(
  "Do not suppress React Compiler rules or all lint rules.",
  (context) => ({
    Program() {
      for (const comment of context.sourceCode.getAllComments()) {
        if (suppressesReact(comment.value)) {
          context.report({ loc: comment.loc, messageId: "violation" });
        }
      }
    },
  }),
);

function isRef(context, expression, seen = new Set()) {
  const source = context.sourceCode;
  expression = unwrap(expression);
  if (!expression || seen.has(expression)) return false;
  seen.add(expression);
  const type = expressionType(context, expression);
  if (["RefObject", "MutableRefObject"].includes(type?.getSymbol()?.name)) return true;
  if (expression.type === "CallExpression") return reactAPI(source, expression.callee) === "useRef";
  const def = definition(source, expression);
  return (
    def?.type === "Variable"
    && def.node.id.type === "Identifier"
    && isRef(context, def.node.init, seen)
  );
}

// Rest patterns construct a new value; default initializers in local
// destructuring can also compute a value instead of projecting the input.
function derivedBinding(def) {
  for (let node = def.name; node && node !== def.node; node = node.parent) {
    if (
      node.type === "RestElement"
      || (def.type === "Variable" && node.type === "AssignmentPattern")
    )
      return true;
  }
  return false;
}

// An effect may depend on a direct binding or projection of a parameter or hook result,
// but not on a value computed during render. Follow aliases/destructuring using lexical scopes.
function dependencyOrigin(context, expression, fn, seen = new Set(), throughBinding = false) {
  const source = context.sourceCode;
  expression = unwrap(expression);
  if (!expression || seen.has(expression)) return false;
  seen.add(expression);
  if (expression.type === "CallExpression") return throughBinding && hookCall(source, expression);
  if (expression.type === "MemberExpression") {
    if (propertyName(expression) === "current" && isRef(context, expression.object)) return false;
    if (expression.computed && expression.property.type !== "Literal") return false;
    return dependencyOrigin(context, expression.object, fn, seen, throughBinding);
  }
  if (expression.type !== "Identifier") return false;
  const def = definition(source, expression);
  if (def?.type === "Parameter") return def.node === fn && !derivedBinding(def);
  if (def?.type === "Variable" && def.parent.kind === "const") {
    if (derivedBinding(def)) return false;
    if (enclosingFunction(source, def.node) !== fn) return false;
    return dependencyOrigin(context, def.node.init, fn, seen, true);
  }
  return false;
}

const noEffectDerivedDependencies = rule(
  "Effect dependencies must be props, state or hook results, not render-time calculations.",
  (context) => {
    const source = context.sourceCode;
    return {
      CallExpression(node) {
        if (!effects.has(reactAPI(source, node.callee)) || node.arguments.length < 2) return;
        const deps = unwrap(node.arguments[1]);
        if (deps.type !== "ArrayExpression") {
          context.report({ node: deps, messageId: "violation" });
          return;
        }
        const fn = enclosingFunction(source, node);
        for (const dep of deps.elements) {
          if (!dep || !dependencyOrigin(context, dep, fn)) {
            context.report({ node: dep ?? deps, messageId: "violation" });
          }
        }
      },
    };
  },
);

function isPrimitive(context, expression) {
  expression = unwrap(expression);
  if (expression.type === "Literal") return !expression.regex;
  if (expression.type === "TemplateLiteral") return true;
  if (
    expression.type === "UnaryExpression"
    && ["+", "-", "~", "!", "typeof", "void", "delete"].includes(expression.operator)
  )
    return true;
  if (expression.type === "BinaryExpression") return true;
  const type = expressionType(context, expression);
  if (!type) return false;
  const primitive =
    ts.TypeFlags.StringLike
    | ts.TypeFlags.NumberLike
    | ts.TypeFlags.BooleanLike
    | ts.TypeFlags.BigIntLike
    | ts.TypeFlags.ESSymbolLike
    | ts.TypeFlags.Null
    | ts.TypeFlags.Undefined
    | ts.TypeFlags.Void
    | ts.TypeFlags.Never;
  return (type.isUnion() ? type.types : [type]).every((part) => (part.flags & primitive) !== 0);
}

function existingOrPrimitive(context, expression, callback, seen = new Set()) {
  expression = unwrap(expression);
  if (!expression || seen.has(expression)) return false;
  seen.add(expression);
  if (isPrimitive(context, expression)) return true;
  if (expression.type === "Identifier") {
    const def = definition(context.sourceCode, expression);
    if (def?.type === "Variable" && enclosingFunction(context.sourceCode, def.node) === callback) {
      return !derivedBinding(def) && existingOrPrimitive(context, def.node.init, callback, seen);
    }
    if (
      def?.type === "FunctionName"
      && enclosingFunction(context.sourceCode, def.node) === callback
    )
      return false;
    return true;
  }
  if (expression.type === "MemberExpression") {
    return existingOrPrimitive(context, expression.object, callback, seen);
  }
  if (expression.type === "ConditionalExpression" || expression.type === "LogicalExpression") {
    return (
      existingOrPrimitive(
        context,
        expression.consequent ?? expression.left,
        callback,
        new Set(seen),
      )
      && existingOrPrimitive(
        context,
        expression.alternate ?? expression.right,
        callback,
        new Set(seen),
      )
    );
  }
  // A read from an existing Map/Array selects an existing value; arbitrary
  // reference-returning calls may allocate and are moved to the Item.
  if (expression.type === "CallExpression" && expression.callee.type === "MemberExpression") {
    const { callee } = expression;
    const type = expressionType(context, callee.object);
    const name = type?.getSymbol()?.name;
    const method = propertyName(callee);
    if (
      (["Map", "ReadonlyMap"].includes(name) && method === "get")
      || (["Array", "ReadonlyArray"].includes(name) && ["at", "find", "findLast"].includes(method))
    ) {
      return existingOrPrimitive(context, callee.object, callback, seen);
    }
  }
  return false;
}

const flatJsxMap = rule(
  "A JSX map must return one flat element and must not create reference-valued Item props.",
  (context) => {
    const source = context.sourceCode;
    const report = (node) => context.report({ node, messageId: "violation" });
    function checkReturn(expression, callback, seen = new Set()) {
      expression = unwrap(expression);
      if (!expression || seen.has(expression)) return;
      seen.add(expression);
      if (expression.type === "Identifier") {
        const def = definition(source, expression);
        if (def?.type === "Variable" && enclosingFunction(source, def.node) === callback) {
          checkReturn(def.node.init, callback, seen);
        }
        return;
      }
      if (expression.type === "ConditionalExpression") {
        checkReturn(expression.consequent, callback, seen);
        checkReturn(expression.alternate, callback, seen);
        return;
      }
      if (expression.type === "LogicalExpression") {
        checkReturn(expression.left, callback, seen);
        checkReturn(expression.right, callback, seen);
        return;
      }
      if (expression.type === "JSXFragment") {
        report(expression);
        return;
      }
      if (expression.type !== "JSXElement") {
        // Detect JSX embedded in arrays, object expressions, etc.
        walk(
          source,
          expression,
          (node) => {
            if (["JSXElement", "JSXFragment"].includes(node.type)) report(node);
          },
          true,
        );
        return;
      }
      walk(source, expression, (node) => {
        if (node !== expression && ["JSXElement", "JSXFragment"].includes(node.type)) report(node);
      });
      const opening = expression.openingElement;
      const custom = opening.name.type !== "JSXIdentifier" || componentName(opening.name.name);
      if (!custom) return;
      for (const attr of opening.attributes) {
        const value =
          attr.type === "JSXSpreadAttribute"
            ? attr.argument
            : attr.value?.type === "JSXExpressionContainer"
              ? attr.value.expression
              : undefined;
        if (
          value
          && !["JSXElement", "JSXFragment"].includes(value.type)
          && !existingOrPrimitive(context, value, callback)
        )
          report(attr);
      }
      for (const child of expression.children) {
        if (
          child.type === "JSXExpressionContainer"
          && child.expression.type !== "JSXEmptyExpression"
          && !["JSXElement", "JSXFragment"].includes(child.expression.type)
          && !existingOrPrimitive(context, child.expression, callback)
        )
          report(child);
      }
    }
    return {
      CallExpression(node) {
        if (node.callee.type !== "MemberExpression" || propertyName(node.callee) !== "map") return;
        let callback = unwrap(node.arguments[0]);
        if (callback?.type === "Identifier") {
          const def = definition(source, callback);
          callback =
            def?.type === "FunctionName"
              ? def.node
              : def?.type === "Variable"
                ? unwrap(def.node.init)
                : undefined;
        }
        if (!isFunction(callback)) return;
        if (callback.body.type !== "BlockStatement") checkReturn(callback.body, callback);
        else
          walk(
            source,
            callback.body,
            (child) => {
              if (child.type === "ReturnStatement") checkReturn(child.argument, callback);
            },
            true,
          );
      },
    };
  },
);

export const rules = {
  "no-manual-memoization": noManualMemoization,
  "no-compiler-opt-out": noCompilerOptOut,
  "no-effect-derived-dependencies": noEffectDerivedDependencies,
  "flat-jsx-map": flatJsxMap,
  "no-lint-suppression": noLintSuppression,
};
