import { createContext, useContext, useMemo, useState, useSyncExternalStore } from "react";

const phoneQuery = "(max-width: 600px)";
const getQuery = () => typeof window === "undefined" ? null : window.matchMedia?.(phoneQuery);
const isPhone = () => Boolean(getQuery()?.matches);
const subscribe = (notify) => {
  const query = getQuery();
  query?.addEventListener?.("change", notify);
  return () => query?.removeEventListener?.("change", notify);
};

const LayoutContext = createContext(null);

export function A2B1MobileWorkbookLayout({ children }) {
  const [resourceSlot, setResourceSlot] = useState(null);
  const phone = useSyncExternalStore(subscribe, isPhone, () => false);
  const value = useMemo(() => ({ phone, resourceSlot, setResourceSlot }), [phone, resourceSlot]);
  return <LayoutContext.Provider value={value}>{children}</LayoutContext.Provider>;
}

export const useA2B1MobileWorkbookLayout = () => useContext(LayoutContext);
