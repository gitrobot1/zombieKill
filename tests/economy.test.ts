import { describe, expect, it } from "vitest";
import { clearGold, killGold, scrapGold, talentCost } from "../src/economy";

describe("economy", () => {
  it("kill gold by kind", () => {
    expect(killGold("walker")).toBe(1);
    expect(killGold("runner")).toBe(2);
    expect(killGold("tank")).toBe(4);
    expect(killGold("boss")).toBe(12);
  });

  it("clear gold grows with stage", () => {
    expect(clearGold(2, 3, 10)).toBeGreaterThan(clearGold(1, 3, 10));
  });

  it("talent and scrap costs", () => {
    expect(talentCost(0)).toBe(25);
    expect(talentCost(1)).toBe(45);
    expect(scrapGold(1)).toBe(4);
    expect(scrapGold(3)).toBe(8);
  });
});
