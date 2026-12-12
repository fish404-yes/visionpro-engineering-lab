import { createContext, useContext, useLayoutEffect } from 'react';

export type Report = { flags: readonly boolean[]; detail: string; capture?: () => void };
export const CaseContext = createContext<((report: Report) => void) | null>(null);

export function useCaseReport(flags: [boolean, boolean, boolean], detail: string, capture?: () => void, enabled = true) {
  const send = useContext(CaseContext);
  const [first, second, third] = flags;
  useLayoutEffect(() => {
    if (enabled) send?.({ flags: [first, second, third], detail, capture });
  }, [send, enabled, first, second, third, detail, capture]);
  return !!send;
}
