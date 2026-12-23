import { dirname } from "node:path";
import ts from "typescript";
import { configFor } from "./inventory.mjs";
import { findProject } from "./project.mjs";

// Oxlint's JS rules have no type information. Resolve only the expressions that
// need it, with the same TypeScript projects as the audit.
const programs = new Map();
function programFor(filename, text) {
  const project = findProject(dirname(filename));
  const config = project && configFor(project, filename);
  const key = config?.path ?? "";
  const loaded = programs.get(key);
  if (loaded?.getSourceFile(filename)?.text === text) return loaded;
  const options = config?.options ?? {
    jsx: ts.JsxEmit.Preserve,
    strict: true,
    target: ts.ScriptTarget.ESNext,
    types: [],
  };
  const host = ts.createCompilerHost(options, true);
  const read = host.readFile.bind(host);
  host.readFile = (path) => (path === filename ? text : read(path));
  const program = ts.createProgram({
    options,
    rootNames: config?.fileNames.includes(filename) ? config.fileNames : [filename],
    host,
    oldProgram: loaded,
  });
  programs.set(key, program);
  return program;
}

export function expressionType(context, expression) {
  const program = programFor(context.filename, context.sourceCode.text);
  const file = program.getSourceFile(context.filename);
  if (!file) return undefined;
  const [start, end] = expression.range;
  let node = ts.getTokenAtPosition(file, start);
  while (node && node.end <= end) {
    if (node.end === end && node.getStart(file) === start)
      return program.getTypeChecker().getTypeAtLocation(node);
    node = node.parent;
  }
  return undefined;
}
