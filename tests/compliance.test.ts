import { afterEach, describe, expect, it } from "vitest";
import { continueAfterAge, continueAfterPrivacy, createState, meta } from "../src/game";
import { clearRaw, loadRaw } from "../src/platform";

afterEach(() => {
  meta.ageConfirmed = false;
  meta.privacyAccepted = false;
  clearRaw();
});

describe("compliance flow", () => {
  it("shows age then privacy then lobby", () => {
    meta.ageConfirmed = false;
    meta.privacyAccepted = false;
    const s = createState();
    expect(s.phase).toBe("age");
    continueAfterAge(s);
    expect(s.phase).toBe("privacy");
    continueAfterPrivacy(s);
    expect(s.phase).toBe("map");
  });

  it("skips accepted gates", () => {
    meta.ageConfirmed = true;
    meta.privacyAccepted = true;
    expect(createState().phase).toBe("map");
  });

  it("does not persist before privacy acceptance", () => {
    clearRaw();
    meta.ageConfirmed = false;
    meta.privacyAccepted = false;
    const s = createState();
    expect(loadRaw()).toBeNull();
    continueAfterAge(s);
    expect(loadRaw()).toBeNull();
    continueAfterPrivacy(s);
    expect(loadRaw()).not.toBeNull();
  });
});
