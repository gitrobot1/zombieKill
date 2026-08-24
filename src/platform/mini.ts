import type { Platform, PlatformId, TouchPoint } from "./types";
import { miniRewarded, miniStore } from "./store";

export function createMiniPlatform(id: PlatformId, host: MiniHost): Platform {
  let canvas: HTMLCanvasElement | null = null;
  const store = miniStore(host);
  return {
    id,
    privacyPolicyUrl: import.meta.env.VITE_PRIVACY_POLICY_URL || null,
    getCanvas() {
      if (!canvas) canvas = host.createCanvas() as unknown as HTMLCanvasElement;
      return canvas;
    },
    getSize() {
      const s = host.getSystemInfoSync();
      return {
        width: s.windowWidth,
        height: s.windowHeight,
        dpr: Math.min(s.pixelRatio || 1, 2),
      };
    },
    onResize(cb) {
      host.onWindowResize?.(() => cb());
    },
    onTouchStart(cb) {
      host.onTouchStart((e) => {
        const t = e.touches[0];
        if (t) cb(pt(t));
      });
    },
    onTouchMove(cb) {
      host.onTouchMove((e) => {
        const t = e.touches[0];
        if (t) cb(pt(t));
      });
    },
    onTouchEnd(cb) {
      host.onTouchEnd((e) => {
        const t = e.changedTouches?.[0];
        cb(t ? pt(t) : { x: 0, y: 0, button: 0 });
      });
    },
    onKeyDown() {
      /* no keyboard */
    },
    onShow(cb) {
      host.onShow?.(cb);
    },
    onHide(cb) {
      host.onHide?.(cb);
    },
    onError(cb) {
      try {
        host.onError?.((error) => cb(error, { type: "error" }));
      } catch (error) {
        cb(error, { type: "error-subscription" });
      }
    },
    onUnhandledRejection(cb) {
      try {
        host.onUnhandledRejection?.((event) => cb(event?.reason ?? event, { type: "unhandledrejection" }));
      } catch (error) {
        cb(error, { type: "unhandledrejection-subscription" });
      }
    },
    loadRaw: store.get,
    saveRaw: store.set,
    clearRaw: store.clear,
    watchRewarded: () => miniRewarded(host),
    async share(title, query) {
      if (!host.shareAppMessage) return false;
      try {
        host.shareAppMessage({ title, query });
        return true;
      } catch {
        return false;
      }
    },
    openPrivacyPolicy() {
      if (!host.openPrivacyContract) return Promise.resolve(false);
      return callbackResult((success, fail) => host.openPrivacyContract!({ success, fail }));
    },
    login() {
      if (!host.login) return Promise.resolve({ ok: false, message: "平台不支持登录" });
      return callbackValue<{ ok: boolean; code?: string; message?: string }>((resolve) => host.login!({
        success: (res) => resolve({ ok: !!res.code, code: res.code, message: res.code ? undefined : "未返回 code" }),
        fail: (err) => resolve({ ok: false, message: String(err) }),
      }), { ok: false, message: "登录超时" });
    },
    openCustomerService() {
      if (!host.openCustomerServiceConversation) return Promise.resolve(false);
      return callbackResult((success, fail) => host.openCustomerServiceConversation!({ success, fail }));
    },
    checkForUpdate() {
      let manager: ReturnType<NonNullable<MiniHost["getUpdateManager"]>> | undefined;
      try {
        manager = host.getUpdateManager?.();
      } catch (error) {
        return Promise.resolve({ hasUpdate: false, message: `检查更新失败: ${String(error)}` });
      }
      if (!manager) return Promise.resolve({ hasUpdate: false, message: "平台不支持更新管理" });
      return new Promise((resolve) => {
        let done = false;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const finish = (result: { hasUpdate: boolean; message?: string }) => {
          if (done) return;
          done = true;
          if (timer) clearTimeout(timer);
          resolve(result);
        };
        timer = setTimeout(() => finish({ hasUpdate: false, message: "检查更新超时" }), 5_000);
        try {
          manager.onCheckForUpdate((res) => finish({ hasUpdate: !!res.hasUpdate }));
          manager.onUpdateReady(() => {
            try {
              manager?.applyUpdate();
            } catch (error) {
              reportMiniError(host, error, { type: "apply-update" });
            }
          });
          manager.onUpdateFailed?.((error) => reportMiniError(host, error, { type: "update-failed" }));
        } catch (error) {
          finish({ hasUpdate: false, message: `检查更新失败: ${String(error)}` });
        }
      });
    },
    reportError(error, context) {
      reportMiniError(host, error, context);
    },
  };
}

function callbackResult(register: (success: () => void, fail: () => void) => void) {
  return callbackValue<boolean>((resolve) => register(() => resolve(true), () => resolve(false)), false);
}

function callbackValue<T>(register: (resolve: (value: T) => void) => void, fallback: T) {
  return new Promise<T>((resolve) => {
    let done = false;
    const finish = (value: T) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(value);
    };
    const timer = setTimeout(() => finish(fallback), 5_000);
    try {
      register(finish);
    } catch {
      finish(fallback);
    }
  });
}

function reportMiniError(host: MiniHost, error: unknown, context?: Record<string, unknown>) {
  try {
    const logger = host.getLogManager?.();
    const write = logger?.error ?? logger?.warn ?? logger?.log ?? logger?.info ?? logger?.debug;
    write?.call(logger, "game-error", String(error), JSON.stringify(context ?? {}));
  } catch {
    /* Error reporting must not cause another runtime error. */
  }
}

function pt(t: { clientX: number; clientY: number }): TouchPoint {
  return { x: t.clientX, y: t.clientY, button: 0 };
}
