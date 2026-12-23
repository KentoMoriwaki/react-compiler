import type { Plugin } from "vite";

export function reactCompiler(options?: {
  /** Shown in the build output. */
  label?: string;
  /** Where to look for react-memo.config.json. Defaults to the working directory. */
  root?: string;
  /** Allow a build without React, such as a worker built on its own. */
  mixedEntries?: boolean;
}): Plugin[];
