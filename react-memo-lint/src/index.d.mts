export type Severity = "off" | "warn" | "error";

export function reactMemoLint(options?: {
  /** Where to look for react-memo.config.json. Defaults to the working directory. */
  root?: string;
  /** Changes to the default severities, such as `{ "react-memo/flat-jsx-map": "off" }`. */
  rules?: Record<string, Severity>;
}): {
  files: string[];
  excludeFiles: string[];
  jsPlugins: string[];
  rules: Record<string, Severity>;
};
