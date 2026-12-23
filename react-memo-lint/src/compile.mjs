import { transform, transformSync } from "../compiler/index.js";
import { compilerOptions, lintOptions } from "./options.mjs";

function transformOptions(options, { sourcemap = false, memoIr = false } = {}) {
  return {
    // Vite and the analysis tools handle JSX after the Compiler.
    jsx: "preserve",
    sourcemap,
    reactCompiler: {
      ...options,
      reportDiagnostics: true,
      reportCompilationOutcomes: true,
      reportMemoIr: memoIr,
    },
  };
}

/** Offset → 1-based line and 0-based UTF-16 column, like Babel and ESLint. */
function locator(source) {
  const starts = [0];
  for (const match of source.matchAll(/\r\n|[\n\r\u2028\u2029]/g))
    starts.push(match.index + match[0].length);
  return (index) => {
    let low = 0;
    let high = starts.length;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (starts[middle] <= index) low = middle;
      else high = middle;
    }
    return { line: low + 1, column: index - starts[low], index };
  };
}

// Outcomes use UTF-16 offsets, but diagnostic labels use UTF-8 byte offsets.
function labelLocator(source, locate) {
  const bytes = Buffer.from(source);
  return bytes.length === source.length
    ? locate
    : (offset) => locate(bytes.toString("utf8", 0, offset).length);
}

function diagnosticDetail(error, locate) {
  const category = error.code?.name ?? null;
  const reason = error.message;
  const start = error.labels[0] ? locate(error.labels[0].start) : null;
  // A Todo's reason says everything its label and generic help do.
  if (category === "Todo") return { category, reason, loc: { start } };
  const [description, hint] = (error.helpMessage ?? "").split(/\n\n(?=Hint: )/);
  const labels = error.labels.filter((label) => label.message);
  // A dependency diagnostic starts with a label for the list as a whole.
  const specific = labels.filter((label) =>
    /^(?:Missing|Unnecessary) dependency /.test(label.message),
  );
  return {
    category,
    reason,
    description,
    loc: { start },
    details: [
      ...(specific.length ? specific : labels).map((label) => ({
        kind: "error",
        loc: { start: locate(label.start) },
        message: label.message,
      })),
      ...(hint ? [{ kind: "hint", loc: null, message: hint }] : []),
    ],
  };
}

/** One event for each function the Compiler considered. */
function compilerEvents(source, result) {
  const reasons = result.errors.map((error) => error.message).join("\n");
  if (result.fatal) return [{ kind: "TransformError", fnLoc: null, reason: reasons }];
  const locate = locator(source);
  const locateLabel = labelLocator(source, locate);
  return (result.compilationOutcomes ?? []).map((outcome) => {
    const memoIr = outcome.memoIr ? JSON.parse(outcome.memoIr) : null;
    const event = {
      fnLoc: { start: locate(outcome.start) },
      fnName: memoIr?.hir?.id ?? null,
      memoIr,
    };
    switch (outcome.kind) {
      case "compiled":
        return {
          ...event,
          kind: "CompileSuccess",
          memoSlots: outcome.memoSlots,
        };
      case "optedOut":
        return { ...event, kind: "CompileSkip", reason: outcome.reason };
      case "bailout": {
        const error = result.errors.find(
          (candidate) =>
            candidate.message === outcome.reason
            && candidate.labels.some((label) => {
              const { index } = locateLabel(label.start);
              return index >= outcome.start && index < outcome.end;
            }),
        );
        return error
          ? {
              ...event,
              kind: "CompileError",
              detail: diagnosticDetail(error, locateLabel),
            }
          : { ...event, kind: "PipelineError", data: outcome.reason };
      }
      // The Compiler left the function alone for a reason of its own. A
      // future outcome must fail as well instead of passing unnoticed.
      default:
        return {
          ...event,
          kind: "PipelineError",
          data: outcome.reason ?? outcome.kind,
        };
    }
  });
}

export function compileSource(filename, source, options) {
  const result = transformSync(filename, source, transformOptions(compilerOptions, options));
  return {
    events: compilerEvents(source, result),
    code: result.fatal ? undefined : result.code,
    map: result.map,
  };
}

export async function compileModule(filename, source) {
  const result = await transform(
    filename,
    source,
    transformOptions(compilerOptions, { sourcemap: true }),
  );
  return {
    events: compilerEvents(source, result),
    code: result.code,
    map: result.map,
  };
}

/** Diagnostics for the Compiler rules of eslint-plugin-react-hooks. */
export function lintSource(filename, source) {
  const result = transformSync(filename, source, transformOptions(lintOptions));
  const locate = labelLocator(source, locator(source));
  return result.errors.map((error) => ({
    category: error.code?.name ?? null,
    loc: error.labels[0]
      ? {
          start: locate(error.labels[0].start),
          end: locate(error.labels[0].end),
        }
      : null,
    message: [error.message, ...error.labels.map((label) => label.message), error.helpMessage]
      .filter(Boolean)
      .join("\n\n"),
  }));
}

export function classifyEvent(event) {
  switch (event.kind) {
    case "CompileSuccess":
      return "success";
    case "CompileSkip":
      return "skip";
    case "CompileError":
    case "PipelineError":
    case "TransformError":
      return "failure";
    default:
      throw new Error(`Unrecognized React Compiler event: ${event.kind}`);
  }
}

export function eventDiagnostic(file, event) {
  return {
    file,
    line: event.fnLoc?.start.line ?? event.detail?.loc?.start?.line ?? 1,
    column: (event.fnLoc?.start.column ?? event.detail?.loc?.start?.column ?? 0) + 1,
    kind: event.kind,
    reason: event.reason ?? event.detail?.reason ?? event.data ?? event.kind,
  };
}
export function unselectedTargets(targets, results) {
  return targets.filter((target) => {
    return !results.get(target.file)?.some((event) => {
      const start = event.fnLoc?.start;
      if (!start) return false;
      return (
        (target.line === start.line && target.column === start.column)
        || (target.bodyLine === start.line && target.bodyColumn === start.column)
      );
    });
  });
}
