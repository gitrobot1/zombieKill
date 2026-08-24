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

export interface Platform {
  id: PlatformId;
  getCanvas(): HTMLCanvasElement;
  getSize(): ScreenSize;
  onResize(cb: () => void): void;
  onTouchStart(cb: (p: TouchPoint) => void): void;
  onTouchMove(cb: (p: TouchPoint) => void): void;
  onTouchEnd(cb: (p: TouchPoint) => void): void;
  onKeyDown(cb: (key: string) => void): void;
  onShow(cb: () => void): void;
  onHide(cb: () => void): void;
  loadRaw(): string | null;
  saveRaw(data: string): void;
  clearRaw(): void;
  watchRewarded(): Promise<boolean>;
}
