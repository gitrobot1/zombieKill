export interface Positioned { x: number; y: number }

export class SpatialHash<T extends Positioned> {
  private buckets = new Map<string, T[]>();

  constructor(private readonly cellSize = 64) {}

  clear() {
    this.buckets.clear();
  }

  insert(item: T) {
    const key = this.key(item.x, item.y);
    const bucket = this.buckets.get(key);
    if (bucket) bucket.push(item);
    else this.buckets.set(key, [item]);
  }

  update(item: T, oldX: number, oldY: number) {
    const oldKey = this.key(oldX, oldY);
    const nextKey = this.key(item.x, item.y);
    if (oldKey === nextKey) return;
    const bucket = this.buckets.get(oldKey);
    if (bucket) {
      const index = bucket.indexOf(item);
      if (index >= 0) bucket.splice(index, 1);
      if (bucket.length === 0) this.buckets.delete(oldKey);
    }
    this.insert(item);
  }

  rebuild(items: T[]) {
    this.clear();
    for (const item of items) this.insert(item);
    return this;
  }

  query(x: number, y: number, radius: number) {
    const minX = Math.floor((x - radius) / this.cellSize);
    const maxX = Math.floor((x + radius) / this.cellSize);
    const minY = Math.floor((y - radius) / this.cellSize);
    const maxY = Math.floor((y + radius) / this.cellSize);
    const out: T[] = [];
    for (let cy = minY; cy <= maxY; cy++) {
      for (let cx = minX; cx <= maxX; cx++) {
        const bucket = this.buckets.get(`${cx},${cy}`);
        if (bucket) out.push(...bucket);
      }
    }
    return out;
  }

  bucketCount() {
    return this.buckets.size;
  }

  private key(x: number, y: number) {
    return `${Math.floor(x / this.cellSize)},${Math.floor(y / this.cellSize)}`;
  }
}
