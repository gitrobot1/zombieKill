import { describe, expect, it } from "vitest";
import { beginAd, canUseAd, createAdPolicy, endAd } from "../src/ad-policy";

describe("ad policy", () => {
  it("locks concurrent actions", () => {
    const p = createAdPolicy();
    expect(beginAd(p, "revive")).toBe(true);
    expect(beginAd(p, "double")).toBe(false);
    expect(p.busy).toBe("revive");
  });

  it("failure releases lock without consuming", () => {
    const p = createAdPolicy();
    beginAd(p, "reroll");
    endAd(p, "reroll", false, 3);
    expect(p.busy).toBeNull();
    expect(canUseAd(p, "reroll", 3)).toBe(true);
  });

  it("reroll is once per wave", () => {
    const p = createAdPolicy();
    beginAd(p, "reroll");
    endAd(p, "reroll", true, 2);
    expect(canUseAd(p, "reroll", 2)).toBe(false);
    expect(canUseAd(p, "reroll", 3)).toBe(true);
  });

  it("run actions are once per run", () => {
    const p = createAdPolicy();
    for (const action of ["revive", "double", "skip"] as const) {
      expect(canUseAd(p, action, 1)).toBe(true);
      beginAd(p, action);
      endAd(p, action, true, 1);
      expect(canUseAd(p, action, 2)).toBe(false);
    }
  });
});
