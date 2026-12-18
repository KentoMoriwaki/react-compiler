# React Compiler for Oxc

A Rust port of the [React Compiler](https://github.com/react/react/tree/main/compiler) built on the [Oxc](https://github.com/oxc-project/oxc) AST.

| Path                         | What                                                                       |
| ---------------------------- | -------------------------------------------------------------------------- |
| `crates/oxc_react_compiler/` | The compiler crate (`compile` and `lint`) and its fixture/snapshot corpus. |
| `tasks/sprout/`              | Runtime conformance: runs fixtures before and after compilation.           |
| `napi/transform-react/`      | The `oxc-transform-react` npm package.                                     |

## Development

```sh
just init     # install tools and JS deps
just test     # cargo tests, including fixture snapshots
just sprout   # runtime conformance
just napi     # build and test oxc-transform-react
just ready    # fmt, check, test, lint
```

## Relationship with oxc

Oxlint's React rules use this compiler, and the compiler uses the oxc AST. So oxc keeps a copy of
`crates/oxc_react_compiler/` at the same path, the same way `rust-lang/rust` keeps a copy of Clippy.

- **This repo is the source of truth.** Make compiler changes here.
- It builds against oxc as a git dependency pinned to the commit in [`oxc-version`](./oxc-version).
- When an oxc AST or API change breaks the compiler, oxc fixes its copy in the same PR. Those fixes
  are brought back here with `just sync-from-oxc`.

Syncing uses a dedicated oxc git worktree at `../oxc-sync`, which is created on first use from
`../oxc` (override with `OXC_DIR` / `OXC_SYNC_DIR`). Your main oxc checkout is never touched.

### oxc → here

```sh
just sync-from-oxc            # up to oxc main
just sync-from-oxc <oxc-sha>  # up to a specific commit
```

This replays each oxc commit that touched `crates/oxc_react_compiler/` since `oxc-version`, with
the original author and message plus an `Oxc-Commit:` trailer. It skips oxc commits that were
syncs from this repo, then bumps `oxc-version` and the git dependency rev.

### here → oxc

```sh
just sync-to-oxc
```

This replays this repo's commits to `crates/oxc_react_compiler/` since the last sync (found from
the newest oxc commit titled `... sync from react-compiler@<sha>`) onto a new branch in
`../oxc-sync`. Commits that came from oxc are skipped. Build and test there, then open an oxc PR
titled `chore(react_compiler): sync from react-compiler@<sha>` as printed by the script.

### Building against a local oxc

```sh
git -C ../oxc worktree add ../oxc-sync <rev>
just check-local-oxc   # uses the [patch] table in .cargo/config.toml.example
```
