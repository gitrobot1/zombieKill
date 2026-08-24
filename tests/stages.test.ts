import { describe, expect, it } from "vitest";
import { makeStage, unlockNote, vsMul, waveZombieCount, zombieHp } from "../src/data";

describe("makeStage", () => {
  it("early stages are tutorial", () => {
    const s1 = makeStage(1);
    expect(s1.roster).toEqual(["walker"]);
    expect(s1.affix).toBe("none");
    expect(s1.roster.includes("boss")).toBe(false);

    const s4 = makeStage(4);
    expect(s4.roster).toContain("runner");
    expect(s4.roster).toContain("tank");
    expect(s4.roster).toContain("bomber");
    expect(s4.affix).toBe("none");
  });

  it("unlocks new mob every 15 starting at 15", () => {
    expect(unlockNote(15)).toContain("吐痰");
    expect(makeStage(15).roster).toContain("spitter");
    expect(makeStage(15).roster).toContain("boss");
    expect(makeStage(14).roster.includes("spitter")).toBe(false);
  });

  it("unlocks affix every 15 starting at 30", () => {
    expect(unlockNote(30)).toContain("夜战");
    expect(makeStage(30).affix).toBe("night");
    expect(makeStage(29).affix).toBe("none");
  });

  it("boss every 15 from 15", () => {
    expect(makeStage(15).roster).toContain("boss");
    expect(makeStage(30).roster).toContain("boss");
    expect(makeStage(16).roster.includes("boss")).toBe(false);
  });

  it("clamps to 1..1000", () => {
    expect(makeStage(0).id).toBe(1);
    expect(makeStage(9999).id).toBe(1000);
  });

  it("all affixes are reachable", () => {
    expect(makeStage(180).affix).toBe("healHalf");
    expect(makeStage(195).affix).toBe("swarm");
    expect(waveZombieCount(195, 3)).toBeGreaterThan(4 + 6 + makeStage(195).countAdd);
  });

  it("high stages remain bounded and finite", () => {
    for (const id of [1, 15, 30, 60, 100, 300, 500, 1000]) {
      const st = makeStage(id);
      expect(Number.isFinite(st.hpMul)).toBe(true);
      expect(Number.isFinite(st.dmgMul)).toBe(true);
      expect(st.hpMul).toBeGreaterThan(0);
      expect(waveZombieCount(id, st.waves)).toBeLessThanOrEqual(80);
      expect(Number.isFinite(zombieHp(id, st.waves, "walker"))).toBe(true);
      expect(zombieHp(id, st.waves, "walker")).toBeGreaterThan(0);
    }
  });
});

describe("vsMul", () => {
  it("soft counters", () => {
    expect(vsMul("frost", "runner")).toBeGreaterThan(1);
    expect(vsMul("laser", "tank")).toBeGreaterThan(1);
    expect(vsMul("pistol", "walker")).toBe(1);
  });
});
