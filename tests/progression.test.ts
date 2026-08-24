import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { clearRaw, saveRaw } from "../src/platform";
import {
  ACHIEVEMENTS,
  claimAchievement,
  claimMilestone,
  loadMeta,
  milestoneAvailable,
  milestoneReward,
  setAchievementProgress,
  syncProgressUnlocks,
} from "../src/meta";
import { createState, enterStage, meta, rollStateOffers } from "../src/game";

beforeEach(() => {
  clearRaw();
  meta.unlockedGuns = ["pistol", "smg", "heal"];
  meta.bestStage = 1;
  meta.claimedMilestones = [];
});

afterEach(() => {
  clearRaw();
});

describe("weapon unlocks", () => {
  it("unlocks weapons by highest cleared stage", () => {
    const m = loadMeta();
    m.bestStage = 5;
    syncProgressUnlocks(m);
    expect(m.unlockedGuns).toContain("shotgun");
    expect(m.unlockedGuns).not.toContain("frost");
    m.bestStage = 60;
    syncProgressUnlocks(m);
    expect(m.unlockedGuns).toEqual(expect.arrayContaining(["shotgun", "frost", "rifle", "bomb", "laser"]));
  });

  it("does not unlock a clear reward from entering the stage", () => {
    const s = createState();
    s.phase = "map";
    s.unlockedStage = 5;
    meta.unlockedStage = 5;
    meta.bestStage = 4;
    enterStage(s, 5);
    expect(meta.bestStage).toBe(4);
    expect(meta.unlockedGuns).not.toContain("shotgun");
    expect(milestoneAvailable(meta, 5)).toBe(false);
  });

  it("offer pool excludes locked weapons", () => {
    const s = createState();
    s.items = [];
    s.unlocked = 20;
    s.gridW = 5;
    s.gridH = 4;
    const offers = rollStateOffers(s, false, () => 0.99);
    for (const offer of offers) {
      if (offer.type === "equip") expect(meta.unlockedGuns).toContain(offer.kind);
    }
  });
});

describe("milestones", () => {
  it("claims once and grants reward", () => {
    const m = loadMeta();
    m.bestStage = 10;
    const reward = milestoneReward(10);
    expect(milestoneAvailable(m, 10)).toBe(true);
    expect(claimMilestone(m, 10)).toBeNull();
    expect(m.gold).toBe(reward.gold);
    expect(m.tickets).toBe(reward.tickets);
    expect(claimMilestone(m, 10)).toBe("领过了");
  });

  it("rejects unavailable milestone", () => {
    const m = loadMeta();
    expect(claimMilestone(m, 20)).toBe("还没达到");
  });
});

describe("achievements", () => {
  it("all six definitions exist and claim once", () => {
    expect(ACHIEVEMENTS).toHaveLength(6);
    const m = loadMeta();
    setAchievementProgress(m, "kill100", 100);
    expect(claimAchievement(m, "kill100")).toBeNull();
    expect(claimAchievement(m, "kill100")).toBe("领过了");
  });

  it("old saves get defaults", () => {
    saveRaw(JSON.stringify({ gold: 5, unlockedStage: 2 }));
    const m = loadMeta();
    expect(m.unlockedGuns).toEqual(expect.arrayContaining(["pistol", "smg", "heal"]));
    expect(Object.keys(m.achievements)).toHaveLength(6);
    expect(m.claimedMilestones).toEqual([]);
  });
});
