import { describe, expect, it } from "vitest";
import { canPlace, cellsOf, createState, neighborBonus } from "../src/game";

describe("bag", () => {
  it("cannot place on locked cells", () => {
    const s = createState();
    s.gridW = 3;
    s.gridH = 3;
    s.unlocked = 9;
    s.items = [];
    expect(canPlace(s, "pistol", 0, 0, false)).toBe(true);
    s.unlocked = 1;
    expect(canPlace(s, "pistol", 1, 0, false)).toBe(false);
  });

  it("rifle needs 3 cells", () => {
    const s = createState();
    s.gridW = 3;
    s.gridH = 3;
    s.unlocked = 9;
    s.items = [];
    expect(canPlace(s, "rifle", 0, 0, false)).toBe(true);
    expect(canPlace(s, "rifle", 1, 0, false)).toBe(false);
  });

  it("cellsOf respects rotation", () => {
    const a = cellsOf({ kind: "smg", x: 0, y: 0, rot: false });
    const b = cellsOf({ kind: "smg", x: 0, y: 0, rot: true });
    expect(a).toHaveLength(2);
    expect(b).toHaveLength(2);
    expect(a.some((c) => c.x === 1)).toBe(true);
    expect(b.some((c) => c.y === 1)).toBe(true);
  });

  it("neighbor bonus stacks same kind", () => {
    const s = createState();
    s.items = [
      { id: 1, kind: "pistol", level: 1, x: 0, y: 0, rot: false, face: 0 },
      { id: 2, kind: "pistol", level: 1, x: 1, y: 0, rot: false, face: 0 },
    ];
    expect(neighborBonus(s, s.items[0])).toBeCloseTo(1.1);
  });
});
