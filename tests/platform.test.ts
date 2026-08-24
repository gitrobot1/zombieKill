import { describe, expect, it, vi } from "vitest";
import { createMiniPlatform } from "../src/platform/mini";
import { miniStore } from "../src/platform/store";

function host() {
  const callbacks: { show?: () => void; hide?: () => void } = {};
  const storage = new Map<string, unknown>();
  const h = {
    createCanvas: () => ({ width: 0, height: 0, getContext: () => null }),
    getSystemInfoSync: () => ({ windowWidth: 390, windowHeight: 780, pixelRatio: 3 }),
    onTouchStart: vi.fn(),
    onTouchMove: vi.fn(),
    onTouchEnd: vi.fn(),
    onShow: (cb: () => void) => { callbacks.show = cb; },
    onHide: (cb: () => void) => { callbacks.hide = cb; },
    getStorageSync: (k: string) => storage.get(k),
    setStorageSync: (k: string, v: string) => storage.set(k, v),
    removeStorageSync: (k: string) => storage.delete(k),
  } as unknown as MiniHost;
  return { h, callbacks, storage };
}

describe("mini platform", () => {
  it("caps dpr and forwards lifecycle", () => {
    const { h, callbacks } = host();
    const p = createMiniPlatform("wx", h);
    expect(p.getSize()).toEqual({ width: 390, height: 780, dpr: 2 });
    const show = vi.fn();
    const hide = vi.fn();
    p.onShow(show);
    p.onHide(hide);
    callbacks.show?.();
    callbacks.hide?.();
    expect(show).toHaveBeenCalledOnce();
    expect(hide).toHaveBeenCalledOnce();
  });

  it("serializes object storage results", () => {
    const { h, storage } = host();
    const s = miniStore(h);
    storage.set("zombieKill.save.v1", { gold: 3 });
    expect(s.get()).toBe('{"gold":3}');
    s.set("saved");
    expect(s.get()).toBe("saved");
    s.clear();
    expect(s.get()).toBeNull();
  });
});
