/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PLATFORM?: string;
  readonly VITE_AD_REWARD_ID?: string;
}

interface MiniCanvas {
  width: number;
  height: number;
  getContext(id: "2d"): CanvasRenderingContext2D | null;
}

interface MiniSys {
  windowWidth: number;
  windowHeight: number;
  pixelRatio: number;
}

interface RewardedAd {
  load(): Promise<void>;
  show(): Promise<void>;
  onClose(cb: (res: { isEnded?: boolean }) => void): void;
  onError(cb: (err: unknown) => void): void;
}

interface MiniHost {
  createCanvas(): MiniCanvas;
  getSystemInfoSync(): MiniSys;
  onWindowResize?(cb: (res: { windowWidth: number; windowHeight: number }) => void): void;
  onShow?(cb: () => void): void;
  onHide?(cb: () => void): void;
  onTouchStart(cb: (e: { touches: { clientX: number; clientY: number }[] }) => void): void;
  onTouchMove(cb: (e: { touches: { clientX: number; clientY: number }[] }) => void): void;
  onTouchEnd(cb: (e: { changedTouches?: { clientX: number; clientY: number }[] }) => void): void;
  getStorageSync?(key: string): string;
  setStorageSync?(key: string, value: string): void;
  removeStorageSync?(key: string): void;
  createRewardedVideoAd?(opt: { adUnitId: string }): RewardedAd;
}

declare const wx: MiniHost | undefined;
declare const tt: MiniHost | undefined;
