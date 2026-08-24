import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MAX_ACTIVE_ZOMBIES,
  MAX_BULLETS,
  MAX_PARTICLES,
  applyPlayerDamage,
  canBulletHit,
  closeMenu,
  createState,
  doubleSettle,
  enterStage,
  giveUp,
  markBulletHit,
  meta,
  openShop,
  revive,
  update,
} from "../src/game";
import { setRewardedForTests } from "../src/ads";
import type { Bullet, Zombie } from "../src/types";

beforeEach(() => {
  vi.useFakeTimers();
  meta.gold = 0;
  meta.unlockedStage = 1;
  meta.bestStage = 1;
});

afterEach(() => {
  setRewardedForTests(null);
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

  it("ignores an ad result from a previous run", async () => {
    let resolveAd!: (ok: boolean) => void;
    setRewardedForTests(() => new Promise((resolve) => { resolveAd = resolve; }));
    const s = createState();
    s.phase = "dead";
    s.runGold = 10;
    const pending = doubleSettle(s);
    giveUp(s);
    enterStage(s, 1);
    const gold = meta.gold;
    const runId = s.runId;
    resolveAd(true);
    await pending;
    expect(s.runId).toBe(runId);
    expect(s.settled).toBe(false);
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
  it("entity caps stay bounded for minigame devices", () => {
    expect(MAX_ACTIVE_ZOMBIES).toBeLessThanOrEqual(120);
    expect(MAX_BULLETS).toBeLessThanOrEqual(500);
    expect(MAX_PARTICLES).toBeLessThanOrEqual(500);
  });

  it("splitters and hostile bullets obey entity caps", () => {
    const s = createState();
    s.phase = "battle";
    s.spawned = s.toSpawn = 1;
    s.zombies = Array.from({ length: MAX_ACTIVE_ZOMBIES - 1 }, (_, i) => zombie(i + 1, "walker", 1));
    s.zombies.push(zombie(999, "splitter", 0));
    s.bullets = Array.from({ length: MAX_BULLETS }, () => ({ x: 0, y: 0, vx: 0, vy: 0, dmg: 0, life: 10, color: "#fff", kind: "heal", hostile: true }));
    s.zombies[0].kind = "spitter";
    s.zombies[0].x = 360;
    s.zombies[0].y = 200;
    s.zombies[0].spitCd = 0;
    update(s, 0);
    expect(s.zombies.length).toBeLessThanOrEqual(MAX_ACTIVE_ZOMBIES);
    expect(s.bullets.length).toBeLessThanOrEqual(MAX_BULLETS);
  });

  it("hits a knocked zombie again after it crosses a spatial bucket", () => {
    const s = createState();
    s.phase = "battle";
    s.spawned = s.toSpawn = 1;
    s.zombies = [zombie(1, "walker", 10, 64, 372)];
    s.bullets = [
      { x: 64, y: 372, vx: 0, vy: 0, dmg: 1, life: 1, color: "#fff", kind: "rifle", knock: 40, hitIds: [] },
      { x: 24, y: 372, vx: 0, vy: 0, dmg: 1, life: 1, color: "#fff", kind: "rifle", hitIds: [] },
    ];
    update(s, 0);
    expect(s.zombies[0].hp).toBe(8);
  });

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

function zombie(id: number, kind: Zombie["kind"], hp: number, x = 20, y = 20): Zombie {
  return { id, kind, x, y, hp, maxHp: Math.max(1, hp), speed: 0, radius: 12, dmg: 0, spitCd: 10, slowT: 0, freezeT: 0, burnT: 0, burnDps: 0, dashT: 0, plate: 0 };
}
