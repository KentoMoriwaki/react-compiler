## Input

```tsx
// @compilationMode:"infer" @panicThreshold:"none" @validateExhaustiveMemoizationDependencies
import {useMemo} from 'react';

export function Component({status, tick}) {
  const value = useMemo(() => {
    void tick;
    return status.expiresAt;
  }, [tick, status.expiresAt]);
  return <div>{value}</div>;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{status: {expiresAt: 1}, tick: 0}],
  sequentialRenders: [
    {status: {expiresAt: 1}, tick: 0},
    {status: {expiresAt: 1}, tick: 1},
    {status: {expiresAt: 2}, tick: 1},
  ],
};

```

## Code

```tsx
// @compilationMode:"infer" @panicThreshold:"none" @validateExhaustiveMemoizationDependencies
import { useMemo } from "react";
export function Component({ status, tick }) {
	const value = useMemo(() => {
		void tick;
		return status.expiresAt;
	}, [tick, status.expiresAt]);
	return <div>{value}</div>;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{
		status: { expiresAt: 1 },
		tick: 0
	}],
	sequentialRenders: [
		{
			status: { expiresAt: 1 },
			tick: 0
		},
		{
			status: { expiresAt: 1 },
			tick: 1
		},
		{
			status: { expiresAt: 2 },
			tick: 1
		}
	]
};

```

## Diagnostics

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Found extra memoization dependencies", labels: [LabeledSpan { label: Some("Unnecessary dependency `tick`"), span: Span { start: 252, end: 256 }, primary: true }], help: Some("Extra dependencies can cause a value to update more often than it should, resulting in performance problems such as excessive renders or effects firing too often"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("MemoDependencies") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/exhaustive-deps") } }

```
