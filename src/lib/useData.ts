import { useEffect, useState } from "react";

const cache = new Map<string, unknown>();

/** Loads /data/<name>.json (produced by analysis/export_dashboard_data.py) once and caches it. */
export function useData<T>(name: string): { data: T | null; error: string | null } {
  const [data, setData] = useState<T | null>(() => (cache.get(name) as T) ?? null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cache.has(name)) return;
    let alive = true;
    fetch(`/data/${name}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`Could not load ${name}.json (${r.status})`);
        return r.json();
      })
      .then((json) => {
        cache.set(name, json);
        if (alive) setData(json as T);
      })
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [name]);

  return { data, error };
}
