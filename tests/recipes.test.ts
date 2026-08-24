import { describe, expect, it } from "vitest";
import { activeRecipes, buildTags, itemRecipes, itemsAdjacent } from "../src/recipes";
import type { Item } from "../src/types";

function item(id: number, kind: Item["kind"], x: number, y: number): Item {
  return { id, kind, level: 1, x, y, rot: false, face: 0 };
}

describe("recipes", () => {
  it("detects adjacency", () => {
    expect(itemsAdjacent(item(1, "pistol", 0, 0), item(2, "smg", 1, 0))).toBe(true);
    expect(itemsAdjacent(item(1, "pistol", 0, 0), item(2, "smg", 2, 2))).toBe(false);
  });

  it("activates all recipe pairs", () => {
    const cases: [Item["kind"], Item["kind"], string][] = [
      ["frost", "rifle", "frostRifle"],
      ["bomb", "shotgun", "bombShotgun"],
      ["pistol", "smg", "pistolSmg"],
      ["heal", "pistol", "healGun"],
      ["frost", "bomb", "frostBomb"],
      ["laser", "rifle", "laserRifle"],
      ["heal", "heal", "doubleHeal"],
      ["shotgun", "smg", "shotgunSmg"],
    ];
    for (const [a, b, id] of cases) {
      expect(activeRecipes([item(1, a, 0, 0), item(2, b, 1, 0)])).toContain(id);
    }
  });

  it("deactivates when separated", () => {
    const items = [item(1, "frost", 0, 0), item(2, "rifle", 3, 3)];
    expect(activeRecipes(items)).not.toContain("frostRifle");
  });

  it("item detail includes active recipe", () => {
    const items = [item(1, "bomb", 0, 0), item(2, "shotgun", 1, 0)];
    expect(itemRecipes(items, 1).map((r) => r.id)).toContain("bombShotgun");
    expect(itemRecipes(items, 2).map((r) => r.id)).toContain("bombShotgun");
  });

  it("builds distinct playstyle tags", () => {
    const items = [item(1, "frost", 0, 0), item(2, "rifle", 1, 0), item(3, "heal", 3, 0)];
    expect(buildTags(items)).toEqual(expect.arrayContaining(["冰冻", "恢复", "穿透"]));
  });
});
