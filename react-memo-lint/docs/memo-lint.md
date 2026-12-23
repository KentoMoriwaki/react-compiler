# memo-lint の報告ごとの直し方

エディタの Oxlint または `oxlint` コマンドで、`react-memo/` の報告にある `[ルール/種類]` と同じ見出しを探す。関係する値をまとめて直し、再実行して **報告 0 件** を確認する。

保存済みのファイルだけを単独 CLI で調べるには `npx react-memo-lint memo` を使う。詳細な位置や依存関係は `npx react-memo-lint memo --json` の `findings[].facts` で確認できる。

| ルール                                        | 調べること                              |
| --------------------------------------------- | --------------------------------------- |
| [dropped-memo](#dropped-memo)                 | hook をまたいでキャッシュが失われた原因 |
| [compile](#compile)                           | コンパイルの失敗・除外・未選択          |
| [unstable-hook-result](#unstable-hook-result) | 毎回新しい参照を返す hook の使い方      |
| [no-contract](#no-contract)                   | 外部 hook の戻り値の契約                |
| [manual-memo](#manual-memo)                   | 手動メモに依存している挙動の確認        |

先頭 3 ルールは Oxlint のエラーとして CI を失敗させる。`no-contract` は警告だが放置しない。手動メモと opt-out は禁止。

## dropped-memo

Compiler は、後で書き換えられる可能性のある値について、生成から使用までをまとめてキャッシュしようとする。その範囲に hook 呼び出しがあると、コンパイルに成功してもキャッシュを諦めることがある。報告に出た値、間の hook、最後に値を使う処理を順に見る。

### dropped-memo/unfrozen-across-hooks

間の hook はその値に依存していない。hook 同士の順序を保って、値の計算を hook の後に移す。hook が読む宣言は呼び出しより前に置く。

### dropped-memo/unfrozen-hook-input

間の hook がその値を使う。計算を `"use memo"` 付きの hook に分けて戻り値を使う。意味があり、一緒に更新され、入出力をテストしやすい単位でまとめる。必要な入力だけを渡し、オブジェクトで受けるときは引数で分割代入する。

```tsx
function useVisibleEntries(entries: Entry[], collapsed: Set<string>): Entry[] {
  "use memo";
  return visibleEntries(entries, collapsed);
}
```

### dropped-memo/ref-across-hooks

報告の呼び出し経路を末尾までたどり、ref とそれを直接使う処理を同じ hook に移す。呼び出し側は hook が返す関数を使う。`.current` の操作はイベント処理か effect で行う。

### dropped-memo/rest-param-across-hooks

引数の `{ render, ...props }` をいったん 1 つの引数で受ける。残りのオブジェクトを作る分割代入は hook 呼び出しの後に移す。

### dropped-memo/hoisted-hook-value

setter などの戻り値を使うクロージャより前に、値を宣言する hook を置く。関連する宣言はまとめて移す。

### dropped-memo/hoisted-declaration

宣言より先にその値を参照するクロージャがある。宣言までにクロージャを使わないならクロージャを後ろに移す。先に使うなら宣言を前に移す。

### dropped-memo/use-in-expression

条件付きで `use()` を呼ぶ場合は条件を保ったまま結果を変数に取り出し、後続の計算を別の式にする。

### dropped-memo/use-in-loop

ループの 1 回分を子コンポーネントに分け、その中で `use()` を呼ぶ。

### dropped-memo/unexplained

lint が原因を特定できていない。報告と対象関数のコードを添えて保守者に相談する。

## compile

### compile/hook-not-compiled

内部で hook を呼ばない計算用の hook は、本体の先頭に `"use memo"` を書く。値をそのまま返すだけの hook は作らない。

### compile/not-selected

`facts.position` を確認する。コンポーネントは大文字、hook は `use` で始まる名前を付け、モジュール直下で宣言する。オブジェクトのプロパティやラッパーには宣言した関数を渡す。匿名の default export にも名前を付ける。

### compile/opted-out

ファイルや関数の `"use no memo"`、`"use no forget"` を外し、現れた診断を直す。

### compile/incompatible-library

react-hook-form の `watch()` は `useWatch({ control, name })` に置き換える。TanStack Table や TanStack Virtual は使わない。互換性のない API を hook で包んでも解決しない。

### compile/ref-passed-to-function

ref を受け取る処理を専用の hook にまとめ、呼び出し先で render 中に `.current` を読み書きしていないか確認する。

### compile/ref-in-render

`.current` の読み書きをイベント処理か effect に移す。初期化だけなら、未初期化時に限って純粋に生成する。

### compile/unrecognized-ref

ref を受け取る引数には `draggingRef` のように末尾に `Ref` を付ける。通常のデータなら書き換えず新しい値を作る。

### compile/frozen-value-mutated

props、hook の引数や戻り値、hook や JSX に渡した値は変更しない。変更箇所までコピーして次の値を作る。

### compile/unsupported-syntax

`facts.syntax` に応じて直す。

| 種類                | 直し方                                     |
| ------------------- | ------------------------------------------ |
| `object-accessor`   | getter や setter を値かメソッドにする      |
| `class-in-function` | クラス宣言をモジュール直下に移す           |
| `try-value-block`   | 例外処理を通常の関数に切り出し、結果を返す |

### compile/used-before-declaration

[宣言とクロージャの順序](#dropped-memohoisted-declaration)を直す。直接参照する場合は宣言を先に置く。

### compile/memo-extra-dependency

本体が読まない依存で何を起こしたかったか確認する。外部との同期は effect の依存に、要素の作り直しは `key` に明示してから手動メモを外す。

### compile/memo-missing-dependency

古い値を使い続ける意図がないか確認する。依存を補って最新値を使う挙動を確かめ、手動メモを外す。

### compile/memo-not-preserved

推論された依存と指定された依存を比べ、上の 2 項目に従って過不足を解消する。

### compile/compiler-error

Compiler の診断と対象箇所を確認する。計算と副作用を分け、原因が分からなければ診断を添えて相談する。

## unstable-hook-result

### unstable-hook-result/used-whole

戻り値全体を渡さず、安定した要素だけを分割代入で取り出す。例えば `const [params, setParams] = useSearchParams()` と書く。

### unstable-hook-result/whole-dependency

プロパティだけを使っていても、メソッド呼び出しではオブジェクト全体が依存になることがある。`this` が不要な関数なら `const { invalidate } = useLane(read)` のように取り出して呼ぶ。

### unstable-hook-result/used-as-input

戻り値そのものが毎回変わる。hook の引数、依存配列、自作 hook の戻り値には使わず、表示用の JSX で使う。

## no-contract

### no-contract/library-hook

インストール済みの実装を確認し、報告されたキーで `react-memo.config.json` の `contracts` に契約を追加する。ライブラリ更新時にも見直す。

| `returns`  | 契約                                                                         |
| ---------- | ---------------------------------------------------------------------------- |
| `stable`   | 入力が同じなら参照も同じ                                                     |
| `unstable` | 毎回新しい値を返す。個々の要素に保証があれば `props` に契約を書く            |
| `args`     | `args` に列挙した引数に依存する。先頭は 0。lint は依存の伝播までは検査しない |

## manual-memo

`npx react-memo-lint memo --manual-memo` で追加確認できる。

### manual-memo/lifetime-memo

マウント中保持する値は `useState(() => createValue())` で初期化する。初期化関数は繰り返し実行されても外部に変更を残さないようにする。外部への登録や解放は effect で行う。

### manual-memo/custom-compare

比較関数が無視している props とその意図を確認する。不要な props を渡さない形に整理し、表示とイベント処理の挙動を確認してから `memo` を外す。

## 判断に迷ったら

同じ報告が 2 回直しても残る、値をそのまま返す hook にしかならない、画面の挙動が変わる、Rules of React に反する、契約や意図が分からない場合は、対象コードと報告を添えて相談する。
