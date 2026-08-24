export type PlatformId = "web" | "wx" | "tt";

export interface ScreenSize {
  width: number;
  height: number;
  dpr: number;
}

export interface TouchPoint {
  x: number;
  y: number;
  button: number;
}

export interface LoginResult { ok: boolean; code?: string; message?: string }
export interface UpdateResult { hasUpdate: boolean; message?: string }

export interface Platform {
  id: PlatformId;
  privacyPolicyUrl: string | null;
  getCanvas(): HTMLCanvasElement;
  getSize(): ScreenSize;
  onResize(cb: () => void): void;
  onTouchStart(cb: (p: TouchPoint) => void): void;
  onTouchMove(cb: (p: TouchPoint) => void): void;
  onTouchEnd(cb: (p: TouchPoint) => void): void;
  onKeyDown(cb: (key: string) => void): void;
  onShow(cb: () => void): void;
  onHide(cb: () => void): void;
  onError(cb: (error: unknown, context?: Record<string, unknown>) => void): void;
  onUnhandledRejection(cb: (error: unknown, context?: Record<string, unknown>) => void): void;
  loadRaw(): string | null;
  saveRaw(data: string): void;
  clearRaw(): void;
  watchRewarded(): Promise<boolean>;
  share(title: string, query?: string): Promise<boolean>;
  openPrivacyPolicy(): Promise<boolean>;
  login(): Promise<LoginResult>;
  openCustomerService(): Promise<boolean>;
  checkForUpdate(): Promise<UpdateResult>;
  reportError(error: unknown, context?: Record<string, unknown>): void;
}
