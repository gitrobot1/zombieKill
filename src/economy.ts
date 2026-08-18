import type { ZombieKind } from "./types";

export function killGold(kind: ZombieKind) {
  if (kind === "boss") return 12;
  if (kind === "tank") return 4;
  if (kind === "bomber" || kind === "spitter") return 3;
  if (kind === "runner") return 2;
  return 1;
}

export function clearGold(stage: number, wave: number, kills: number) {
  return 20 + stage * 12 + wave * 2 + Math.floor(kills * 0.35);
}

export function talentCost(level: number) {
  return 25 + level * 20;
}

export function scrapGold(level: number) {
  return 2 + level * 2;
}
