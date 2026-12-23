# react-memo-lint

Finds memoization that React Compiler silently gave up on, and builds with the same Compiler that was checked. Diagnostics and docs are in Japanese. Unofficial; not affiliated with the React or Oxc teams.

React Compiler は、コンパイルに成功しても、hook をまたぐ値のメモ化を黙ってやめることがある。公式の lint は報告しない。このパッケージはそれを `dropped-memo` として報告し、手動メモをやめて Compiler に任せられるようにする。

- **Oxlint プラグイン**: `dropped-memo` などの memo-lint、React Hooks と Compiler の公式ルール、手動メモ・opt-out・抑制コメントの禁止、型を使う `flat-jsx-map`
- **Vite プラグイン**: 検査と同じ Compiler でビルドし、失敗や opt-out があればビルドを止める。Vitest の SSR 変換も対象
- **CLI**: 全関数がコンパイルされたかの照合と、依存関係の調査

Compiler は [react/compiler](https://github.com/react/compiler) に中間表現の出力 `reportMemoIr` を足した[この fork](https://github.com/KentoMoriwaki/react-compiler/tree/memo-ir) を同梱する。対応環境は macOS（arm64）と Linux（x64、glibc）、React 19、TypeScript 5.9〜6。

## 導入

[Releases](https://github.com/KentoMoriwaki/react-compiler/releases) の tarball の URL を devDependencies に書く。npm には公開していない。

リポジトリのルートに `react-memo.config.json` を置く。

```json
{
  "directories": ["src"],
  "tsconfig": "tsconfig.json",
  "aliases": { "@/": "src/" },
  "contracts": {
    "react-router#useParams": {
      "returns": "unstable",
      "props": { "*": { "returns": "stable" } }
    }
  }
}
```

| 項目          | 内容                                                                                      |
| ------------- | ----------------------------------------------------------------------------------------- |
| `directories` | コンパイルと検査の対象（必須）                                                            |
| `tsconfig`    | 型情報に使う tsconfig。配列で複数指定できる。既定は `tsconfig.json`                       |
| `aliases`     | import の別名                                                                             |
| `contracts`   | ライブラリの hook の戻り値が安定か（[書き方](docs/memo-lint.md#no-contractlibrary-hook)） |

```ts
// oxlint.config.mts（Vite+ では vite.config.ts の lint）
import { defineConfig } from "oxlint";
import { reactMemoLint } from "react-memo-lint";

export default defineConfig({
  overrides: [reactMemoLint({ rules: { "react-memo/flat-jsx-map": "off" } })],
});
```

```ts
// vite.config.ts
import react from "@vitejs/plugin-react";
import { reactCompiler } from "react-memo-lint/vite";

export default defineConfig({ plugins: [reactCompiler(), react()] });
```

Compiler は型も取り除く。Storybook の props 表のように型を読むプラグインがあれば、その後ろに `reactCompiler()` を置く。

## コマンド

```sh
npx react-memo-lint check          # 列挙した全関数がコンパイルされ、lint が抑制されていないか
npx react-memo-lint memo --json    # memo-lint の報告と、その根拠
npx react-memo-lint inspect Table --binding rows
npx react-memo-lint impact Table --change selected
npx react-memo-lint source Table   # 変換後のコード。--ir で中間表現
npx react-memo-lint diff Table --base main
```

lint だけでは、対象に選ばれなかった関数や、コメントで抑制された報告を見逃す。CI では `check` も実行する。

報告を直すときは[報告ごとの直し方](docs/memo-lint.md)を読む。

## 開発

```sh
(cd ../napi/transform-react && pnpm run build-dev --release)
npm ci && npm run prepare-compiler && npm test
```

`package.json` の版を上げ、同じ版の `react-memo-lint-v*` タグを push すると、GitHub Actions が両環境でテストし、Release に tarball を置く。
