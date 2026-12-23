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
