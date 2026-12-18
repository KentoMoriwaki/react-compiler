# Coding agent guides

- Compiler rules: see [`crates/oxc_react_compiler/AGENTS.md`](crates/oxc_react_compiler/AGENTS.md).
- Oxlint's React Compiler rules (`crates/oxc_linter/src/utils/react_compiler.rs`, `apps/oxlint/test/fixtures/react_*`) live in [oxc](https://github.com/oxc-project/oxc).
- `crates/oxc_react_compiler/` is mirrored in oxc. Keep it buildable inside the oxc workspace: declare every dependency as `{ workspace = true }` and add new ones to both workspaces' `[workspace.dependencies]`.
- Before finishing, run `just ready`. Run `just sprout` when fixtures or codegen change, and `just napi` when `napi/transform-react` changes.
