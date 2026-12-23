import { realpathSync } from "node:fs";
import { relative } from "node:path";
import { classifyEvent, compileModule, eventDiagnostic } from "./compile.mjs";
import { loadProject, sourcePattern } from "./project.mjs";

/**
 * Compile with the Compiler that the lint rules checked, and fail on whatever
 * it leaves out. Calls the Compiler directly because @vitejs/plugin-react's
 * `compiler` option skips SSR transforms (Vitest) or leaves them unmemoized.
 */
export function reactCompiler({
  label = "build",
  root = process.cwd(),
  mixedEntries = false,
} = {}) {
  const project = loadProject(root);
  const workspace = realpathSync(project.root);
  const compiled = new Map();
  const announced = new Set();
  let building = false;
  function record(filename, events) {
    const file = relative(workspace, filename);
    const diagnostics = [];
    let success = 0;
    for (const event of events) {
      if (classifyEvent(event) === "success") {
        success++;
        continue;
      }
      const { line, column, kind, reason } = eventDiagnostic(file, event);
      diagnostics.push(`${file}:${line}:${column} [${kind}] ${reason}`);
    }
    if (diagnostics.length)
      throw new Error(`React Compiler rejected a transform:\n${diagnostics.join("\n")}`);
    if (!success) return;
    compiled.set(filename, success);
    const group = project.directories.find((dir) => file.startsWith(dir + "/"));
    if (!announced.has(group)) {
      announced.add(group);
      console.info(`[react-compiler:${label}] CompileSuccess: ${file} (${success})`);
    }
  }
  return [
    {
      name: "react-memo-compiler",
      // The Compiler needs the original source, before Vite transforms JSX.
      enforce: "pre",
      transform: {
        filter: { id: sourcePattern(project, workspace) },
        async handler(source, id) {
          const { events, code, map } = await compileModule(id, source);
          record(id, events);
          return { code, map };
        },
      },
    },
    {
      name: "react-memo-compiler-report",
      config: () => ({ optimizeDeps: { include: ["react/compiler-runtime"] } }),
      configResolved(config) {
        building = config.command === "build";
      },
      buildEnd(error) {
        if (error) return;
        if (!compiled.size) {
          // With mixedEntries, a worker or a plain DOM entry may have no React at all.
          const usesReact = [...this.getModuleIds()].some((id) =>
            /(?:^|\/)react(?:-dom)?(?:\/|$)/.test(id),
          );
          if (building && (!mixedEntries || usesReact))
            this.error(`[react-compiler:${label}] No CompileSuccess events in the build`);
          return;
        }
        const success = [...compiled.values()].reduce((sum, count) => sum + count, 0);
        console.info(
          `[react-compiler:${label}] ${success} CompileSuccess in ${compiled.size} files`,
        );
      },
    },
  ];
}
