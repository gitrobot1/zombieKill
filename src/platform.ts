const KEY = "zombieKill.save.v1";
const mem = new Map<string, string>();

function store() {
  try {
    if (typeof localStorage !== "undefined") return {
      get: () => localStorage.getItem(KEY),
      set: (v: string) => localStorage.setItem(KEY, v),
      clear: () => localStorage.removeItem(KEY),
    };
  } catch {
    /* fall through */
  }
  return {
    get: () => mem.get(KEY) ?? null,
    set: (v: string) => { mem.set(KEY, v); },
    clear: () => { mem.delete(KEY); },
  };
}

export function loadRaw(): string | null {
  return store().get();
}

export function saveRaw(data: string) {
  store().set(data);
}

export function clearRaw() {
  store().clear();
}
