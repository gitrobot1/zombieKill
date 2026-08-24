import { getConfig } from "../config";

const KEY = "zombieKill.save.v1";
const mem = new Map<string, string>();

export function memoryStore() {
  return {
    get: () => mem.get(KEY) ?? null,
    set: (v: string) => { mem.set(KEY, v); },
    clear: () => { mem.delete(KEY); },
  };
}

export function webStore() {
  try {
    if (typeof localStorage !== "undefined") {
      return {
        get: () => localStorage.getItem(KEY),
        set: (v: string) => localStorage.setItem(KEY, v),
        clear: () => localStorage.removeItem(KEY),
      };
    }
  } catch {
    /* ignore */
  }
  return memoryStore();
}

export function miniStore(host: { getStorageSync?: (k: string) => string; setStorageSync?: (k: string, v: string) => void; removeStorageSync?: (k: string) => void }) {
  return {
    get: () => {
      try {
        const v = host.getStorageSync?.(KEY);
        return typeof v === "string" ? v : v ? JSON.stringify(v) : null;
      } catch {
        return null;
      }
    },
    set: (v: string) => {
      try { host.setStorageSync?.(KEY, v); } catch { /* ignore */ }
    },
    clear: () => {
      try { host.removeStorageSync?.(KEY); } catch { /* ignore */ }
    },
  };
}

export function stubRewarded(ms = getConfig().ads.fakeDelayMs) {
  return new Promise<boolean>((r) => setTimeout(() => r(true), ms));
}

export async function miniRewarded(host: MiniHost): Promise<boolean> {
  const id = (import.meta as ImportMeta & { env?: { VITE_AD_REWARD_ID?: string } }).env?.VITE_AD_REWARD_ID;
  const factory = host.createRewardedVideoAd;
  if (!id || !factory) return false;
  return new Promise((resolve) => {
    try {
      const ad = factory({ adUnitId: id });
      let done = false;
      const finish = (ok: boolean) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(ok);
      };
      const timer = setTimeout(() => finish(false), 120_000);
      ad.onClose((res) => finish(!!res?.isEnded));
      ad.onError(() => finish(false));
      ad.show().catch(() => ad.load().then(() => ad.show()).catch(() => finish(false)));
    } catch {
      resolve(false);
    }
  });
}
