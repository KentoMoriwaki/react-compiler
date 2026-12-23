import { perText } from "./per-text.mjs";
import { lintSource } from "./compile.mjs";

// Rule names of eslint-plugin-react-hooks for the Compiler's categories.
const categories = {
  "capitalized-calls": "CapitalizedCalls",
  config: "Config",
  "error-boundaries": "ErrorBoundaries",
  "exhaustive-effect-dependencies": "EffectExhaustiveDependencies",
  gating: "Gating",
  globals: "Globals",
  hooks: "Hooks",
  immutability: "Immutability",
  "incompatible-library": "IncompatibleLibrary",
  invariant: "Invariant",
  "memo-dependencies": "MemoDependencies",
  "no-deriving-state-in-effects": "EffectDerivationsOfState",
  "preserve-manual-memoization": "PreserveManualMemo",
  purity: "Purity",
  refs: "Refs",
  "rule-suppression": "Suppression",
  "set-state-in-effect": "EffectSetState",
  "set-state-in-render": "RenderSetState",
  "static-components": "StaticComponents",
  syntax: "Syntax",
  todo: "Todo",
  "unsupported-syntax": "UnsupportedSyntax",
  "use-memo": "UseMemo",
  "void-use-memo": "VoidUseMemo",
};
// These two never use the Compiler.
const independent = ["rules-of-hooks", "exhaustive-deps"];

const diagnostics = perText((filename, text) => lintSource(filename, text));

function compilerRule(category) {
  return {
    meta: { type: "problem", schema: [] },
    create(context) {
      return {
        Program(node) {
          for (const diagnostic of diagnostics(context)) {
            if (diagnostic.category !== category) continue;
            context.report({
              node,
              loc: diagnostic.loc ?? node.loc.start,
              message: diagnostic.message,
            });
          }
        },
      };
    },
  };
}

/** The plugin's rules, with the Compiler ones reported by the build's Compiler. */
export function compilerRules(hooks) {
  const rules = {
    ...Object.fromEntries(independent.map((name) => [name, hooks.rules[name]])),
    ...Object.fromEntries(
      Object.entries(categories).map(([name, category]) => [name, compilerRule(category)]),
    ),
  };
  // Fail when a plugin update recommends a rule this list doesn't know.
  for (const name of Object.keys(hooks.configs.recommended.rules)) {
    if (!rules[name.replace("react-hooks/", "")])
      throw new Error(`No React Compiler category for ${name}`);
  }
  return rules;
}
