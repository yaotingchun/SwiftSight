import { useCallback, useState } from "react";

const STORAGE_KEY = "swiftsight.sidebarCollapsed";

function readStored(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

/** Collapsed state of the sidebar, remembered per browser when storage is available. */
export function useSidebarCollapsed() {
  const [collapsed, setCollapsed] = useState(readStored);

  const toggle = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Storage unavailable (private mode); keep the in-memory state only.
      }
      return next;
    });
  }, []);

  return { collapsed, toggle };
}
