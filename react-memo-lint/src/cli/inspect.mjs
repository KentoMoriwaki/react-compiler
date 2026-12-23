import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { sourceFiles } from "../inventory.mjs";
import { loadProject } from "../project.mjs";
import { compileTarget, functionsIn, inspect, impact, differences } from "../inspect.mjs";

const usage = `react-memo-lint inspect <関数名> [--binding <変数名>]
react-memo-lint impact <関数名> --change <変数名>
react-memo-lint source <関数名> [--binding <変数名> | --ir]
react-memo-lint diff <関数名> [--base main] [--binding <変数名>]

共通: --file <リポジトリ相対パス>  --json
--base <Git ref> で指定した版を現在の Compiler で解析。diff の比較先は作業ツリー。`;

const project = loadProject();
const { root, directories } = project;

function git(...args) {
  return execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
}

function load(name, options, ref) {
  const rev = ref && git("rev-parse", "--verify", "--end-of-options", ref + "^{commit}").trim();
  const file = options.file && relative(root, resolve(root, options.file));
  if (file && (!/\.tsx?$/.test(file) || file.startsWith("..")))
    throw new Error("--file はリポジトリ内の ts / tsx を指定してください");
  let candidates;
  if (file) candidates = [file];
  else if (!rev) candidates = sourceFiles(project).map((f) => relative(root, f));
  else {
    // Limit blob reads to files mentioning this name. git grep prefixes each path with "rev:".
    try {
      candidates = git("grep", "-lzF", "-e", name, rev, "--", ...directories)
        .split("\0")
        .map((s) => s.slice(rev.length + 1))
        .filter((f) => /\.tsx?$/.test(f) && !f.endsWith(".d.ts"));
    } catch (error) {
      if (error.status !== 1) throw error;
      candidates = [];
    }
  }
  const matches = [];
  for (const path of candidates) {
    const source = rev ? git("show", rev + ":" + path) : readFileSync(resolve(root, path), "utf8");
    if (!source.includes(name)) continue;
    for (const fn of functionsIn(path, source, name)) matches.push({ path, source, fn });
  }
  if (!matches.length) throw new Error(name + " が見つかりません (" + (ref ?? "作業ツリー") + ")");
  if (matches.length > 1)
    throw new Error(
      "--file で対象を指定してください\n"
        + matches.map((m) => m.path + ":" + m.fn.node.loc.start.line).join("\n"),
    );
  const { path, fn, source } = matches[0];
  const { compiled, success, ir } = compileTarget(path, source, fn, options.ir);
  const info = {
    name,
    file: path,
    line: fn.node.loc.start.line,
    ref: ref ?? "worktree",
    memoSlots: success.memoSlots,
  };
  if (options.ir) return { ...info, ir };
  if (options.full) return { ...info, source: compiled.toString() };
  const rows = inspect(fn, compiled, success);
  return {
    ...info,
    rows: options.binding ? rows.filter((r) => r.name === options.binding) : rows,
  };
}

const header = (r) =>
  `${r.name}  ${r.file}:${r.line}  [${r.ref}]  CompileSuccess  ${r.memoSlots} slots`;
const describe = (r) => r.kind + " [" + r.deps.join(", ") + "]";
const brief = ({ name, kind, deps, line }) => ({ name, kind, deps, line });
function main(args) {
  const { values: opts, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      help: { type: "boolean" },
      json: { type: "boolean" },
      ir: { type: "boolean" },
      file: { type: "string" },
      binding: { type: "string" },
      change: { type: "string" },
      base: { type: "string" },
    },
  });
  if (opts.help) return console.log(usage);
  const [cmd, name] = positionals;
  if (
    positionals.length !== 2
    || !["inspect", "impact", "source", "diff"].includes(cmd)
    || (opts.ir && (cmd !== "source" || opts.binding))
    || (cmd === "impact") !== Boolean(opts.change)
    || (cmd === "impact" && opts.binding)
  )
    throw new Error(usage);
  const result = load(
    name,
    { ...opts, full: cmd === "source" && !opts.binding },
    cmd === "diff" ? null : opts.base,
  );
  let lines = [header(result)],
    data = result;
  if (cmd === "diff") {
    const base = load(name, opts, opts.base ?? "main");
    if (!base.rows.length && !result.rows.length && opts.binding)
      throw new Error("変数が見つかりません: " + opts.binding);
    const changes = differences(base.rows, result.rows);
    const { rows: oldRows, ...before } = base,
      { rows: newRows, ...after } = result;
    data = { before, after, changes };
    lines.unshift(header(base));
    for (const c of changes)
      lines.push(
        c.name,
        ...c.before.map((r) => "  - " + describe(r)),
        ...c.after.map((r) => "  + " + describe(r)),
      );
    if (!changes.length) lines.push("依存の変更なし");
  } else if (cmd === "impact") {
    const edges = impact(result.rows, opts.change);
    if (!edges.length && !result.rows.some((r) => r.name === opts.change))
      throw new Error("依存または変数が見つかりません: " + opts.change);
    const { rows, ...info } = result;
    data = { ...info, change: opts.change, edges };
    lines.push(
      "再計算の候補（cache は比較条件、hook / read は入力）",
      ...edges.map((e) => `${e.from} → ${e.to}  L${e.line} ${e.kind}`),
    );
    if (!edges.length) lines.push("後続の依存なし");
  } else if (opts.ir || result.source) {
    lines = [result.ir ?? result.source];
  } else {
    if (!result.rows.length && opts.binding)
      throw new Error("変数が見つかりません: " + opts.binding);
    if (cmd === "source") {
      for (const r of result.rows)
        lines.push("Original", r.source ?? r.name, "Compiled (抜粋)", r.generated);
    } else {
      data = { ...result, rows: result.rows.map(brief) };
      lines.push(
        "cache = 比較条件、hook / read = 入力",
        ...result.rows.map((r) => `L${r.line}  ${r.name}  ${describe(r)}`),
      );
    }
  }
  console.log(opts.json ? JSON.stringify(data, null, 2) : lines.join("\n"));
}
export function inspectCommand(args) {
  try {
    main(args);
    return 0;
  } catch (error) {
    console.error(error.message);
    return 1;
  }
}
