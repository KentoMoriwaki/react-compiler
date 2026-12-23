// Keep the audit and every runtime transform on exactly the same Compiler.
export const compilerOptions = {
  compilationMode: "infer",
  target: "19",
  panicThreshold: "none",
  // Vitest transforms for SSR, which the Compiler would leave unmemoized.
  outputMode: "client",
};

// COMPILER_OPTIONS of eslint-plugin-react-hooks, whose Compiler rules are
// reported from this Compiler instead of the copy bundled in the plugin.
export const lintOptions = {
  ...compilerOptions,
  outputMode: "lint",
  flowSuppressions: false,
  environment: {
    validateRefAccessDuringRender: true,
    validateNoSetStateInRender: true,
    validateNoSetStateInEffects: true,
    validateNoJsxInTryStatements: true,
    validateNoImpureFunctionsInRender: true,
    validateStaticComponents: true,
    validateNoFreezingKnownMutableFunctions: true,
    validateNoVoidUseMemo: true,
    validateNoCapitalizedCalls: [],
    validateHooksUsage: true,
    validateNoDerivedComputationsInEffects: true,
  },
};
