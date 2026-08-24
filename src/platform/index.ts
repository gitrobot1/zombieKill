import { createMiniPlatform } from "./mini";
import { memoryStore } from "./store";
import type { Platform } from "./types";
import { createWebPlatform } from "./web";

function detect(): "web" | "wx" | "tt" {
  const env = (import.meta as ImportMeta & { env?: { VITE_PLATFORM?: string } }).env?.VITE_PLATFORM;
  if (env === "wx" || env === "tt" || env === "web") return env;
  if (typeof wx !== "undefined") return "wx";
  if (typeof tt !== "undefined") return "tt";
  return "web";
}

export function createPlatform(): Platform {
  const id = detect();
  if (id === "wx" && typeof wx !== "undefined") return createMiniPlatform("wx", wx);
  if (id === "tt" && typeof tt !== "undefined") return createMiniPlatform("tt", tt);
  return createWebPlatform();
}

export const platform = createPlatform();

export function loadRaw() {
  return platform.loadRaw();
}

export function saveRaw(data: string) {
  platform.saveRaw(data);
}

export function clearRaw() {
  platform.clearRaw();
}

export { memoryStore };
export type { Platform, PlatformId, ScreenSize, TouchPoint } from "./types";
