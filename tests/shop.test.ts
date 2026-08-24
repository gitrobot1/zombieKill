import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { clearRaw } from "../src/platform";
import {
  addGold,
  buyShop,
  claimOffline,
  consumeTicket,
  loadMeta,
  markHidden,
  offlineGold,
  resumeSession,
  seeGun,
  seeMob,
  setNowForTests,
  takeNextBag,
  takeNextPotion,
} from "../src/meta";

beforeEach(() => {
  clearRaw();
  setNowForTests(() => new Date(2026, 3, 1, 12, 0, 0));
});

afterEach(() => {
  setNowForTests(null);
  clearRaw();
});

describe("shop", () => {
  it("buys ticket bag potion", () => {
    const m = loadMeta();
    addGold(m, 270);
    expect(buyShop(m, "reroll")).toBeNull();
    expect(m.tickets).toBe(1);
    expect(buyShop(m, "bag")).toBeNull();
    expect(takeNextBag(m)).toBe(2);
    expect(m.nextBag).toBe(0);
    expect(buyShop(m, "potion")).toBeNull();
    expect(takeNextPotion(m)).toBe(30);
    expect(buyShop(m, "reroll")).toBe("金币不够");
  });

  it("consume ticket", () => {
    const m = loadMeta();
    addGold(m, 80);
    buyShop(m, "reroll");
    expect(consumeTicket(m)).toBe(true);
    expect(consumeTicket(m)).toBe(false);
  });
});

describe("codex and offline", () => {
  it("records seen once", () => {
    const m = loadMeta();
    seeGun(m, "pistol");
    seeGun(m, "pistol");
    seeMob(m, "walker");
    expect(m.seenGuns).toEqual(["pistol"]);
    expect(m.seenMobs).toEqual(["walker"]);
  });

  it("offline gold after 5 minutes capped", () => {
    const m = loadMeta();
    markHidden(m);
    setNowForTests(() => new Date(2026, 3, 1, 12, 3, 0));
    resumeSession(m);
    expect(offlineGold(m)).toBe(0);
    setNowForTests(() => new Date(2026, 3, 1, 12, 0, 0));
    markHidden(m);
    setNowForTests(() => new Date(2026, 3, 1, 12, 10, 0));
    resumeSession(m);
    expect(offlineGold(m)).toBe(20);
    claimOffline(m);
    setNowForTests(() => new Date(2026, 3, 1, 12, 0, 0));
    markHidden(m);
    setNowForTests(() => new Date(2026, 3, 1, 16, 0, 0));
    resumeSession(m);
    expect(offlineGold(m)).toBe(240);
    expect(claimOffline(m)).toBeNull();
    expect(claimOffline(m)).toBe("还没攒够");
  });

  it("online time does not create offline gold", () => {
    const m = loadMeta();
    setNowForTests(() => new Date(2026, 3, 1, 14, 0, 0));
    resumeSession(m);
    expect(offlineGold(m)).toBe(0);
  });
});
