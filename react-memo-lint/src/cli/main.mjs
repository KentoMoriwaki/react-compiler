#!/usr/bin/env node
const [command, ...args] = process.argv.slice(2);
const usage = `react-memo-lint check [--json]
  列挙した component と hook がすべてコンパイルされ、lint が抑制されていないか調べる
react-memo-lint memo [--json] [--manual-memo] [<file|dir>...]
  memo-lint だけを保存済みのファイルに実行する。--manual-memo は手動メモを外す前の検査を加える
react-memo-lint inspect | impact | source | diff ...
  Compiler の出力から依存を調べる（react-memo-lint inspect --help）`;

const inspections = ["inspect", "impact", "source", "diff"];
if (command === "check") process.exitCode = (await import("./check.mjs")).check(args);
else if (command === "memo") process.exitCode = (await import("./memo.mjs")).memo(args);
else if (inspections.includes(command))
  process.exitCode = (await import("./inspect.mjs")).inspectCommand([command, ...args]);
else {
  console.error(usage);
  process.exitCode = command === "--help" ? 0 : 2;
}
