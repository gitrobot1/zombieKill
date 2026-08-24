import type { Platform, TouchPoint } from "./types";
import { stubRewarded, webStore } from "./store";

const store = webStore();

function hasDom() {
  return typeof document !== "undefined" && typeof window !== "undefined";
}

export function createWebPlatform(): Platform {
  let canvas: HTMLCanvasElement | null = null;
  return {
    id: "web",
    privacyPolicyUrl: import.meta.env.VITE_PRIVACY_POLICY_URL || null,
    getCanvas() {
      if (canvas) return canvas;
      if (!hasDom()) throw new Error("no canvas in node");
      canvas = document.getElementById("game") as HTMLCanvasElement | null;
      if (!canvas) {
        canvas = document.createElement("canvas");
        document.body.appendChild(canvas);
      }
      return canvas;
    },
    getSize() {
      if (!hasDom()) return { width: 390, height: 780, dpr: 1 };
      return {
        width: window.innerWidth,
        height: window.innerHeight,
        dpr: Math.min(window.devicePixelRatio || 1, 2),
      };
    },
    onResize(cb) {
      if (hasDom()) window.addEventListener("resize", cb);
    },
    onTouchStart(cb) {
      if (!hasDom()) return;
      const el = this.getCanvas();
      el.addEventListener("pointerdown", (e: PointerEvent) => cb(fromPtr(e)));
      el.addEventListener("contextmenu", (e) => e.preventDefault());
    },
    onTouchMove(cb) {
      if (!hasDom()) return;
      this.getCanvas().addEventListener("pointermove", (e: PointerEvent) => cb(fromPtr(e)));
    },
    onTouchEnd(cb) {
      if (!hasDom()) return;
      const el = this.getCanvas();
      const up = (e: PointerEvent) => cb(fromPtr(e));
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
    },
    onKeyDown(cb) {
      if (hasDom()) window.addEventListener("keydown", (e) => cb(e.key));
    },
    onShow(cb) {
      if (!hasDom()) return;
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") cb();
      });
    },
    onHide(cb) {
      if (!hasDom()) return;
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") cb();
      });
      window.addEventListener("pagehide", cb);
    },
    onError(cb) {
      if (hasDom()) window.addEventListener("error", (event) => cb(event.error ?? event.message, { source: event.filename, line: event.lineno }));
    },
    onUnhandledRejection(cb) {
      if (hasDom()) window.addEventListener("unhandledrejection", (event) => cb(event.reason, { type: "unhandledrejection" }));
    },
    loadRaw: store.get,
    saveRaw: store.set,
    clearRaw: store.clear,
    watchRewarded: () => stubRewarded(),
    async share(title, query) {
      if (!hasDom()) return false;
      const text = `${title}${query ? `?${query}` : ""}`;
      try {
        await navigator.clipboard?.writeText(text);
      } catch {
        /* ignore */
      }
      window.alert(`分享模拟：${text}`);
      return true;
    },
    async openPrivacyPolicy() {
      if (!hasDom() || !this.privacyPolicyUrl) return false;
      return window.open(this.privacyPolicyUrl, "_blank", "noopener,noreferrer") !== null;
    },
    async login() {
      return { ok: true, code: "web-demo", message: "网页模拟登录" };
    },
    async openCustomerService() {
      if (hasDom()) window.alert("客服模拟：请在正式平台配置客服会话");
      return true;
    },
    async checkForUpdate() {
      return { hasUpdate: false, message: "网页开发模式暂无更新" };
    },
    reportError(error, context) {
      console.error("[game-error]", error, context ?? {});
    },
  };
}

function fromPtr(e: PointerEvent): TouchPoint {
  return { x: e.clientX, y: e.clientY, button: e.button ?? 0 };
}
