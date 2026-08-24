import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyPlayerDamage,
  canBulletHit,
  closeMenu,
  createState,
  doubleSettle,
  markBulletHit,
  meta,
  openShop,
  revive,
} from "../src/game";
import type { Bullet } from "../src/types";

beforeEach(() => {
  vi.useFakeTimers();
  meta.gold = 0;
  meta.unlockedStage = 1;
  meta.bestStage = 1;
});

afterEach(() => {
  vi.useRealTimers();
});

describe("settlement state", () => {
  it("settled death cannot revive", async () => {
    const s = createState();
    s.phase = "dead";
    s.runGold = 10;
    const p = doubleSettle(s);
    await vi.advanceTimersByTimeAsync(1000);
    await p;
    expect(s.settled).toBe(true);
    expect(s.runEnded).toBe(true);
    const hp = s.playerHp;
    await revive(s);
    expect(s.phase).toBe("dead");
    expect(s.playerHp).toBe(hp);
  });

  it("clear settlement persists unlock once", async () => {
    const s = createState();
    s.stage = 3;
    s.phase = "clear";
    const p = doubleSettle(s);
    await vi.advanceTimersByTimeAsync(1000);
    await p;
    expect(meta.unlockedStage).toBe(4);
    const gold = meta.gold;
    await doubleSettle(s);
    expect(meta.gold).toBe(gold);
  });

  it("menu returns to clear", () => {
    const s = createState();
    s.phase = "clear";
    openShop(s);
    expect(s.phase).toBe("shop");
    closeMenu(s);
    expect(s.phase).toBe("clear");
  });
});

describe("combat guards", () => {
  it("same bullet cannot hit same zombie twice", () => {
    const b: Bullet = { x: 0, y: 0, vx: 1, vy: 0, dmg: 1, life: 1, color: "#fff", kind: "rifle", hitIds: [] };
    expect(canBulletHit(b, 7)).toBe(true);
    markBulletHit(b, 7);
    expect(canBulletHit(b, 7)).toBe(false);
    expect(canBulletHit(b, 8)).toBe(true);
  });

  it("shield absorbs ranged damage", () => {
    const s = createState();
    s.playerHp = 100;
    s.shieldHp = 15;
    applyPlayerDamage(s, 10);
    expect(s.playerHp).toBe(100);
    expect(s.shieldHp).toBe(5);
    applyPlayerDamage(s, 8);
    expect(s.shieldHp).toBe(0);
    expect(s.playerHp).toBe(97);
  });
});
