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
    loadRaw: store.get,
    saveRaw: store.set,
    clearRaw: store.clear,
    watchRewarded: () => stubRewarded(),
  };
}

function fromPtr(e: PointerEvent): TouchPoint {
  return { x: e.clientX, y: e.clientY, button: e.button ?? 0 };
}
