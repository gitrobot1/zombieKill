import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createState,
  cycleFace,
  enterStage,
  meta,
  selectBagItem,
  selectOffer,
  skipTutorial,
  tutorialAllowsOffer,
  tutorialAllowsPlace,
  tutorialStepForStage,
  tryPlace,
} from "../src/game";
import { clearRaw } from "../src/platform";

beforeEach(() => {
  clearRaw();
  meta.tutorialDone = false;
  meta.unlockedStage = 4;
});

afterEach(() => {
  meta.tutorialDone = false;
  clearRaw();
});

describe("tutorial flow", () => {
  it("maps first four stages to tutorial steps", () => {
    expect(tutorialStepForStage(1)).toBe("pickPistol");
    expect(tutorialStepForStage(2)).toBe("pickMergePistol");
    expect(tutorialStepForStage(3)).toBe("pickExpand");
    expect(tutorialStepForStage(4)).toBe("selectFacingGun");
    expect(tutorialStepForStage(5)).toBe("none");
  });

  it("stage one forces pistol and center cell", () => {
    const s = createState();
    enterStage(s, 1);
    const pistol = s.offers.find((o) => o.type === "equip" && o.kind === "pistol")!;
    const smg = s.offers.find((o) => o.type === "equip" && o.kind === "smg")!;
    expect(tutorialAllowsOffer(s, pistol)).toBe(true);
    expect(tutorialAllowsOffer(s, smg)).toBe(false);
    selectOffer(s, pistol);
    expect(s.tutorialStep).toBe("placePistol");
    expect(tutorialAllowsPlace(s, 0, 0)).toBe(false);
    expect(tryPlace(s, 0, 0)).toBe(false);
    expect(tryPlace(s, 1, 1)).toBe(true);
    expect(s.tutorialStep).toBe("startBattle");
  });

  it("stage two teaches merge", () => {
    const s = createState();
    enterStage(s, 2);
    expect(s.items).toHaveLength(1);
    const pistol = s.offers.find((o) => o.type === "equip" && o.kind === "pistol")!;
    selectOffer(s, pistol);
    expect(tryPlace(s, 1, 1)).toBe(true);
    expect(s.items).toHaveLength(1);
    expect(s.items[0].level).toBeGreaterThanOrEqual(2);
  });

  it("stage four completes after facing change", () => {
    const s = createState();
    enterStage(s, 4);
    expect(s.phase).toBe("prepare");
    selectBagItem(s, s.items[0].id);
    expect(s.tutorialStep).toBe("changeFacing");
    cycleFace(s);
    expect(meta.tutorialDone).toBe(true);
    expect(s.tutorialStep).toBe("none");
  });

  it("skip persists and disables future tutorial", () => {
    const s = createState();
    enterStage(s, 1);
    skipTutorial(s);
    expect(meta.tutorialDone).toBe(true);
    expect(tutorialStepForStage(1)).toBe("none");
  });
});
