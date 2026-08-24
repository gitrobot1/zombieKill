import { afterEach, describe, expect, it, vi } from "vitest";
import { createMiniPlatform } from "../src/platform/mini";
import { miniRewarded, miniStore } from "../src/platform/store";

afterEach(() => {
  vi.useRealTimers();
});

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
    shareAppMessage: vi.fn(),
    login: ({ success }: { success?: (res: { code?: string }) => void }) => success?.({ code: "code-1" }),
    openCustomerServiceConversation: ({ success }: { success?: () => void }) => success?.(),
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

  it("supports share login and customer service", async () => {
    const { h } = host();
    const p = createMiniPlatform("tt", h);
    expect(await p.share("第 3 关", "stage=3")).toBe(true);
    expect(await p.login()).toMatchObject({ ok: true, code: "code-1" });
    expect(await p.openCustomerService()).toBe(true);
    expect(await p.checkForUpdate()).toMatchObject({ hasUpdate: false });
  });

  it("forwards host errors and unhandled rejections", () => {
    let onError: ((error: unknown) => void) | undefined;
    let onUnhandled: ((event: { reason?: unknown }) => void) | undefined;
    const { h } = host();
    Object.assign(h, {
      onError: (cb: (error: unknown) => void) => { onError = cb; },
      onUnhandledRejection: (cb: (event: { reason?: unknown }) => void) => { onUnhandled = cb; },
    });
    const p = createMiniPlatform("wx", h);
    const error = vi.fn();
    const rejection = vi.fn();
    p.onError(error);
    p.onUnhandledRejection(rejection);
    onError?.("boom");
    onUnhandled?.({ reason: "rejected" });
    expect(error).toHaveBeenCalledWith("boom", { type: "error" });
    expect(rejection).toHaveBeenCalledWith("rejected", { type: "unhandledrejection" });
  });

  it("reports errors through a supported fallback without throwing", () => {
    const warn = vi.fn();
    const { h } = host();
    Object.assign(h, { getLogManager: () => ({ warn }) });
    const p = createMiniPlatform("tt", h);
    expect(() => p.reportError(new Error("boom"), { screen: "settings" })).not.toThrow();
    expect(warn).toHaveBeenCalledWith("game-error", "Error: boom", '{"screen":"settings"}');

    Object.assign(h, { getLogManager: () => { throw new Error("logger failed"); } });
    expect(() => p.reportError("boom")).not.toThrow();
  });

  it("resolves update failures and timeouts without pending timers", async () => {
    const { h } = host();
    Object.assign(h, { getUpdateManager: () => { throw new Error("manager failed"); } });
    const p = createMiniPlatform("wx", h);
    await expect(p.checkForUpdate()).resolves.toMatchObject({ hasUpdate: false, message: expect.stringContaining("manager failed") });

    vi.useFakeTimers();
    Object.assign(h, {
      getUpdateManager: () => ({ onCheckForUpdate: vi.fn(), onUpdateReady: vi.fn(), applyUpdate: vi.fn() }),
    });
    const pending = p.checkForUpdate();
    await vi.advanceTimersByTimeAsync(5_000);
    await expect(pending).resolves.toEqual({ hasUpdate: false, message: "检查更新超时" });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("fails closed when mini rewarded ads are unavailable", async () => {
    const { h } = host();
    await expect(miniRewarded(h)).resolves.toBe(false);
  });

  it("times out a rewarded ad that never closes", async () => {
    vi.useFakeTimers();
    const ad = {
      load: () => Promise.resolve(),
      show: () => Promise.resolve(),
      onClose: vi.fn(),
      onError: vi.fn(),
    };
    const { h } = host();
    Object.assign(h, { createRewardedVideoAd: () => ad });
    const previous = import.meta.env.VITE_AD_REWARD_ID;
    import.meta.env.VITE_AD_REWARD_ID = "ad-unit-valid";
    const pending = miniRewarded(h);
    await vi.advanceTimersByTimeAsync(120_000);
    await expect(pending).resolves.toBe(false);
    expect(vi.getTimerCount()).toBe(0);
    import.meta.env.VITE_AD_REWARD_ID = previous;
  });

  it("times out callback APIs that never answer", async () => {
    vi.useFakeTimers();
    const { h } = host();
    Object.assign(h, {
      login: vi.fn(),
      openCustomerServiceConversation: vi.fn(),
      openPrivacyContract: vi.fn(),
    });
    const p = createMiniPlatform("wx", h);
    const login = p.login();
    const customer = p.openCustomerService();
    const privacy = p.openPrivacyPolicy();
    await vi.advanceTimersByTimeAsync(5_000);
    await expect(login).resolves.toMatchObject({ ok: false, message: "登录超时" });
    await expect(customer).resolves.toBe(false);
    await expect(privacy).resolves.toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });
});
