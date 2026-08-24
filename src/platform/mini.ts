import type { Platform, PlatformId, TouchPoint } from "./types";
import { miniRewarded, miniStore } from "./store";

export function createMiniPlatform(id: PlatformId, host: MiniHost): Platform {
  let canvas: HTMLCanvasElement | null = null;
  const store = miniStore(host);
  return {
    id,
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
    loadRaw: store.get,
    saveRaw: store.set,
    clearRaw: store.clear,
    watchRewarded: () => miniRewarded(host),
  };
}

function pt(t: { clientX: number; clientY: number }): TouchPoint {
  return { x: t.clientX, y: t.clientY, button: 0 };
}
