import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { clearRaw, saveRaw } from "../src/platform";
import {
  addGold,
  buyTalent,
  bumpQuest,
  canClaimLogin,
  claimBonus,
  claimLogin,
  claimQuest,
  ensureDaily,
  loadMeta,
  loginRewardAmount,
  markBest,
  setNowForTests,
  unlockStage,
  confirmAge,
  acceptPrivacy,
} from "../src/meta";

function date(y: number, m: number, d: number) {
  return () => new Date(y, m - 1, d, 12);
}

beforeEach(() => {
  clearRaw();
  setNowForTests(date(2026, 4, 1));
});

afterEach(() => {
  setNowForTests(null);
  clearRaw();
});

describe("login", () => {
  it("claims once per day", () => {
    const m = loadMeta();
    ensureDaily(m);
    expect(canClaimLogin(m)).toBe(true);
    expect(claimLogin(m)).toBeNull();
    expect(m.gold).toBe(loginRewardAmount(m));
    expect(claimLogin(m)).toBe("今天领过了");
  });

  it("streak increases next day", () => {
    const m = loadMeta();
    ensureDaily(m);
    claimLogin(m);
    const day1 = m.streak;
    setNowForTests(date(2026, 4, 2));
    ensureDaily(m);
    expect(m.streak).toBe(day1 + 1);
    expect(canClaimLogin(m)).toBe(true);
  });

  it("streak resets after a gap", () => {
    const m = loadMeta();
    ensureDaily(m);
    claimLogin(m);
    setNowForTests(date(2026, 4, 4));
    ensureDaily(m);
    expect(m.streak).toBe(1);
  });
});

describe("quests", () => {
  it("cannot claim unfinished", () => {
    const m = loadMeta();
    ensureDaily(m);
    expect(claimQuest(m, "clear")).toBe("还没完成");
  });

  it("claim and bonus", () => {
    const m = loadMeta();
    ensureDaily(m);
    bumpQuest(m, "clear", 1);
    bumpQuest(m, "kills", 40);
    bumpQuest(m, "merges", 3);
    expect(claimQuest(m, "clear")).toBeNull();
    expect(claimQuest(m, "kills")).toBeNull();
    expect(claimQuest(m, "merges")).toBeNull();
    expect(claimQuest(m, "clear")).toBe("领过了");
    expect(claimBonus(m)).toBeNull();
    expect(claimBonus(m)).toBe("领过了");
  });

  it("resets next day", () => {
    const m = loadMeta();
    ensureDaily(m);
    bumpQuest(m, "clear", 1);
    setNowForTests(date(2026, 4, 2));
    ensureDaily(m);
    expect(m.quests[0].progress).toBe(0);
  });
});

describe("progress", () => {
  it("talent spend and unlock", () => {
    const m = loadMeta();
    expect(buyTalent(m, "hp")).toBe("金币不够");
    addGold(m, 100);
    expect(buyTalent(m, "hp")).toBeNull();
    expect(m.talents.hp).toBe(1);
    unlockStage(m, 4);
    expect(m.unlockedStage).toBe(4);
    markBest(m, 3);
    expect(m.bestStage).toBe(3);
  });

  it("sanitizes damaged saves", () => {
    saveRaw(JSON.stringify({
      gold: -10,
      unlockedStage: 99999,
      bestStage: "bad",
      streak: 99,
      talents: { hp: 999, dmg: -2 },
      quests: [{ id: "bad", progress: 999 }],
      seenMobs: ["walker", "bad", 1],
      seenGuns: ["pistol", "bad"],
      leftAt: "bad",
    }));
    const m = loadMeta();
    expect(m.version).toBe(2);
    expect(m.gold).toBe(0);
    expect(m.unlockedStage).toBe(1000);
    expect(m.bestStage).toBe(999);
    expect(m.streak).toBe(7);
    expect(m.talents.hp).toBe(8);
    expect(m.talents.dmg).toBe(0);
    expect(m.quests.map((q) => q.id)).toEqual(["clear", "kills", "merges"]);
    expect(m.seenMobs).toEqual(["walker"]);
    expect(m.seenGuns).toEqual(["pistol"]);
    expect(m.leftAt).toBe(0);
  });

  it("migrates legacy progress as highest cleared stage", () => {
    saveRaw(JSON.stringify({ version: 1, unlockedStage: 5, bestStage: 5 }));
    const m = loadMeta();
    expect(m.unlockedStage).toBe(5);
    expect(m.bestStage).toBe(4);
  });

  it("preserves a legacy clear of the final stage", () => {
    saveRaw(JSON.stringify({ version: 1, unlockedStage: 1000, bestStage: 1000 }));
    expect(loadMeta().bestStage).toBe(1000);
  });

  it("migrates old offline timestamps into pending gold", () => {
    const claimedAt = new Date(2026, 3, 1, 11, 40).getTime();
    saveRaw(JSON.stringify({ unlockedStage: 1, offlineClaimedAt: claimedAt }));
    expect(loadMeta().pendingOfflineGold).toBe(40);
  });

  it("persists age and privacy consent", () => {
    const m = loadMeta();
    expect(m.ageConfirmed).toBe(false);
    expect(m.privacyAccepted).toBe(false);
    confirmAge(m);
    acceptPrivacy(m);
    const loaded = loadMeta();
    expect(loaded.ageConfirmed).toBe(true);
    expect(loaded.privacyAccepted).toBe(true);
  });
});
