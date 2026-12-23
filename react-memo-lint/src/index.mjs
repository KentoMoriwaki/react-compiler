import { loadProject } from "./project.mjs";
import plugin from "./oxlint.mjs";

// The plugin's own defaults leave these off.
const optional = [
  "capitalized-calls",
  "exhaustive-effect-dependencies",
  "hooks",
  "no-deriving-state-in-effects",
  "syntax",
  "void-use-memo",
];

/** An Oxlint override that runs every rule on the project's directories. */
export function reactMemoLint({ root = process.cwd(), rules = {} } = {}) {
  const { directories } = loadProject(root);
  return {
    files: directories.map((dir) => `${dir}/**/*.{ts,tsx,mts,cts}`),
    excludeFiles: ["**/*.d.ts"],
    jsPlugins: ["react-memo-lint/oxlint"],
    rules: {
      ...Object.fromEntries(
        Object.keys(plugin.rules)
          .filter((name) => !optional.includes(name))
          // Only missing library contracts are advisory.
          .map((name) => [`react-memo/${name}`, name === "no-contract" ? "warn" : "error"]),
      ),
      ...rules,
    },
  };
}
