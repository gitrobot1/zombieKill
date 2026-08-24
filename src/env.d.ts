/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PLATFORM?: string;
  readonly VITE_AD_REWARD_ID?: string;
  readonly VITE_WX_AD_REWARD_ID?: string;
  readonly VITE_TT_AD_REWARD_ID?: string;
  readonly VITE_PRIVACY_POLICY_URL?: string;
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
  onError?(cb: (error: unknown) => void): void;
  onUnhandledRejection?(cb: (event: { reason?: unknown; promise?: unknown }) => void): void;
  onTouchStart(cb: (e: { touches: { clientX: number; clientY: number }[] }) => void): void;
  onTouchMove(cb: (e: { touches: { clientX: number; clientY: number }[] }) => void): void;
  onTouchEnd(cb: (e: { changedTouches?: { clientX: number; clientY: number }[] }) => void): void;
  getStorageSync?(key: string): string;
  setStorageSync?(key: string, value: string): void;
  removeStorageSync?(key: string): void;
  createRewardedVideoAd?(opt: { adUnitId: string }): RewardedAd;
  shareAppMessage?(opt: { title: string; query?: string }): void;
  login?(opt: { success?: (res: { code?: string }) => void; fail?: (err: unknown) => void }): void;
  openCustomerServiceConversation?(opt?: { success?: () => void; fail?: () => void }): void;
  openPrivacyContract?(opt?: { success?: () => void; fail?: () => void }): void;
  getUpdateManager?(): {
    onCheckForUpdate(cb: (res: { hasUpdate: boolean }) => void): void;
    onUpdateReady(cb: () => void): void;
    onUpdateFailed?(cb: (error: unknown) => void): void;
    applyUpdate(): void;
  };
  getLogManager?(): {
    debug?(...args: unknown[]): void;
    info?(...args: unknown[]): void;
    log?(...args: unknown[]): void;
    warn?(...args: unknown[]): void;
    error?(...args: unknown[]): void;
  };
}

declare const wx: MiniHost | undefined;
declare const tt: MiniHost | undefined;
