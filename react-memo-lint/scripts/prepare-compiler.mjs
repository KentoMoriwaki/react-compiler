// Copy the fork's Node binding into the package, so that the lint rules, the
// audit and the Vite plugin can never be used with another Compiler.
import { copyFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const binding = join(import.meta.dirname, "../../napi/transform-react");
const target = join(import.meta.dirname, "../compiler");
rmSync(target, { recursive: true, force: true });
mkdirSync(target);
const files = readdirSync(binding).filter((file) =>
  /^(?:index\.js|index\.d\.ts|webcontainer-fallback\.cjs|transform-react\..*\.node)$/.test(file),
);
if (!files.some((file) => file.endsWith(".node")))
  throw new Error("Build napi/transform-react first: pnpm run build-dev --release");
for (const file of files) copyFileSync(join(binding, file), join(target, file));
copyFileSync(join(import.meta.dirname, "../../LICENSE"), join(import.meta.dirname, "../LICENSE"));
console.log(`compiler/: ${files.join(", ")}`);
