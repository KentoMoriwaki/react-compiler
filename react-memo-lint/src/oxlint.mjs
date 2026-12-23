import hooks from "eslint-plugin-react-hooks";
import { compilerRules } from "./compiler-rules.mjs";
import { memoRules } from "./memo-lint/rules.mjs";
import { rules } from "./rules.mjs";

export default {
  meta: { name: "react-memo" },
  rules: { ...compilerRules(hooks), ...memoRules, ...rules },
};
