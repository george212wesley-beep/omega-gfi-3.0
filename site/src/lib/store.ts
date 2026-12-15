import { useCallback, useEffect, useState } from "react";

/** tiny persisted-state hook — everything lives on the device, nothing uploaded */
export function useLocal<T>(key: string, initial: T) {
  const full = `omega3:${key}`;
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(full);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(full, JSON.stringify(value));
    } catch {
      /* quota — ignore */
    }
  }, [full, value]);
  const reset = useCallback(() => setValue(initial), [initial]);
  return [value, setValue, reset] as const;
}

export type Watch = { teams: string[]; comps: string[]; fixtures: string[] };

export function useWatchlist() {
  const [watch, setWatch] = useLocal<Watch>("watchlist", { teams: [], comps: [], fixtures: [] });
  const toggle = useCallback(
    (kind: keyof Watch, id: string) =>
      setWatch((w) => {
        const list = w[kind];
        return { ...w, [kind]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] };
      }),
    [setWatch],
  );
  const has = useCallback((kind: keyof Watch, id: string) => watch[kind].includes(id), [watch]);
  return { watch, toggle, has, setWatch };
}

export type Settings = {
  oddsFormat: "decimal" | "implied";
  minEdge: number;
  hideLowConfidence: boolean;
  dense: boolean;
};

export const defaultSettings: Settings = {
  oddsFormat: "decimal",
  minEdge: 0.05,
  hideLowConfidence: false,
  dense: false,
};

export function useSettings() {
  const [settings, setSettings] = useLocal<Settings>("settings", defaultSettings);
  return { settings, setSettings };
}
