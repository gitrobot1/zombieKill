import { describe, expect, it } from "vitest";
import { SpatialHash } from "../src/game/spatial";

describe("spatial hash", () => {
  it("returns nearby buckets", () => {
    const items = [
      { id: 1, x: 10, y: 10 },
      { id: 2, x: 70, y: 10 },
      { id: 3, x: 300, y: 300 },
    ];
    const hash = new SpatialHash<(typeof items)[number]>(64).rebuild(items);
    expect(hash.query(15, 15, 30).map((x) => x.id)).toContain(1);
    expect(hash.query(15, 15, 30).map((x) => x.id)).not.toContain(3);
    expect(hash.bucketCount()).toBe(3);
  });

  it("rebuild removes old positions", () => {
    const hash = new SpatialHash<{ x: number; y: number }>(64);
    hash.rebuild([{ x: 10, y: 10 }]);
    hash.rebuild([{ x: 500, y: 500 }]);
    expect(hash.query(10, 10, 20)).toHaveLength(0);
    expect(hash.query(500, 500, 20)).toHaveLength(1);
  });

  it("updates items that cross a bucket boundary", () => {
    const item = { id: 1, x: 65, y: 10 };
    const hash = new SpatialHash<typeof item>(64).rebuild([item]);
    const oldX = item.x;
    item.x = 20;
    hash.update(item, oldX, item.y);
    expect(hash.query(20, 10, 4)).toContain(item);
    expect(hash.query(100, 10, 4)).not.toContain(item);
  });

  it("handles 500 items with bounded candidates", () => {
    const items = Array.from({ length: 500 }, (_, i) => ({ x: (i % 25) * 40, y: Math.floor(i / 25) * 40 }));
    const hash = new SpatialHash<(typeof items)[number]>(64).rebuild(items);
    const nearby = hash.query(400, 400, 32);
    expect(nearby.length).toBeLessThan(30);
    expect(hash.bucketCount()).toBeGreaterThan(100);
  });
});
