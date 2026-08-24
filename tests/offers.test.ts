import { beforeEach, describe, expect, it } from "vitest";
import { makeStage, offerKey, rollOffers, type OfferRollContext } from "../src/data";
import { canFitOffer, createState, rollStateOffers } from "../src/game";
import type { EquipKind } from "../src/types";

function seq(values: number[]) {
  let i = 0;
  return () => values[i++ % values.length];
}

function ctx(partial: Partial<OfferRollContext> = {}): OfferRollContext {
  return {
    stage: 1,
    wave: 1,
    first: false,
    hasDamage: true,
    freeCells: 9,
    fitKinds: ["pistol", "smg", "heal"],
    mergeKinds: [],
    recentKeys: [],
    bossComing: false,
    bossRoster: ["walker"],
    noMergeRounds: 0,
    rng: seq([0.1, 0.7, 0.4]),
    ...partial,
  };
}

beforeEach(() => {
  // Tests use state only; tutorial offers are ignored by rollStateOffers.
});

describe("context offers", () => {
  it("guarantees damage when player has none", () => {
    const offers = rollOffers(ctx({ hasDamage: false, fitKinds: ["pistol", "heal"] }));
    expect(offers.some((o) => o.type === "equip" && o.kind === "pistol")).toBe(true);
  });

  it("full bag cannot return three unusable equipment", () => {
    const offers = rollOffers(ctx({ freeCells: 0, fitKinds: [] }));
    expect(offers).toHaveLength(3);
    expect(offers.some((o) => o.type !== "equip")).toBe(true);
    expect(offers.some((o) => o.type === "expand")).toBe(true);
  });

  it("merge drought guarantees merge candidate", () => {
    const offers = rollOffers(ctx({ mergeKinds: ["pistol"], noMergeRounds: 1 }));
    expect(offers.some((o) => o.type === "equip" && o.kind === "pistol")).toBe(true);
  });

  it("boss warning adds a counter", () => {
    const offers = rollOffers(ctx({
      stage: 15,
      wave: makeStage(15).waves - 1,
      fitKinds: ["pistol", "laser", "rifle"],
      bossComing: true,
      bossRoster: ["tank", "boss"],
    }));
    expect(offers.some((o) => o.type === "equip" && o.kind === "laser")).toBe(true);
  });

  it("same rng and context are deterministic", () => {
    const a = rollOffers(ctx({ rng: seq([0.2, 0.6, 0.9]) })).map(offerKey);
    const b = rollOffers(ctx({ rng: seq([0.2, 0.6, 0.9]) })).map(offerKey);
    expect(a).toEqual(b);
  });

  it("state offers all fit or are instant", () => {
    const s = createState();
    s.items = [
      { id: 1, kind: "pistol", level: 2, x: 0, y: 0, rot: false, face: 0 },
      { id: 2, kind: "smg", level: 2, x: 1, y: 0, rot: false, face: 0 },
      { id: 3, kind: "heal", level: 2, x: 0, y: 1, rot: false, face: 0 },
    ];
    s.unlocked = 4;
    s.gridW = 2;
    s.gridH = 2;
    const offers = rollStateOffers(s, false, seq([0.2, 0.8, 0.5]));
    expect(offers).toHaveLength(3);
    expect(offers.every((o) => canFitOffer(s, o))).toBe(true);
  });
});

describe("fit kinds", () => {
  it("only configured equipment kinds are used", () => {
    const fit: EquipKind[] = ["pistol"];
    const offers = rollOffers(ctx({ fitKinds: fit }));
    expect(offers.filter((o) => o.type === "equip").every((o) => o.kind === "pistol")).toBe(true);
  });
});
