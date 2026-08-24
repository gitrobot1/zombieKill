import { DEFS, sizeOf } from "../data";
import type { EquipKind, GameState, Item, Offer } from "../types";

export function cellsOf(it: Pick<Item, "kind" | "x" | "y" | "rot">) {
  const { w, h } = sizeOf(it.kind, it.rot);
  const cells: { x: number; y: number }[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) cells.push({ x: it.x + x, y: it.y + y });
  return cells;
}

function occupied(s: GameState, exceptId?: number) {
  const set = new Set<string>();
  for (const it of s.items) {
    if (it.id === exceptId) continue;
    for (const c of cellsOf(it)) set.add(`${c.x},${c.y}`);
  }
  return set;
}

export function isUnlocked(s: GameState, x: number, y: number) {
  return x >= 0 && y >= 0 && x < s.gridW && y < s.gridH && y * s.gridW + x < s.unlocked;
}

export function canPlace(s: GameState, kind: EquipKind, x: number, y: number, rot: boolean, exceptId?: number) {
  const { w, h } = sizeOf(kind, rot);
  if (x < 0 || y < 0 || x + w > s.gridW || y + h > s.gridH) return false;
  const occ = occupied(s, exceptId);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!isUnlocked(s, x + i, y + j)) return false;
    if (occ.has(`${x + i},${y + j}`)) return false;
  }
  return true;
}

export function findMergeTarget(
  s: GameState,
  kind: EquipKind,
  level: number,
  x: number,
  y: number,
  rot: boolean,
  exceptId?: number,
) {
  const cover = new Set(cellsOf({ kind, x, y, rot }).map((c) => `${c.x},${c.y}`));
  return s.items.find((it) => {
    if (it.id === exceptId) return false;
    if (it.kind !== kind || it.level !== level) return false;
    return cellsOf(it).some((c) => cover.has(`${c.x},${c.y}`));
  }) ?? null;
}

export function freeCellCount(s: GameState) {
  const used = new Set<string>();
  for (const it of s.items) for (const c of cellsOf(it)) used.add(`${c.x},${c.y}`);
  let free = 0;
  for (let y = 0; y < s.gridH; y++) {
    for (let x = 0; x < s.gridW; x++) {
      if (isUnlocked(s, x, y) && !used.has(`${x},${y}`)) free += 1;
    }
  }
  return free;
}

export function canFitKind(s: GameState, kind: EquipKind) {
  if (s.items.some((it) => it.kind === kind && it.level === 1)) return true;
  for (const rot of [false, true]) {
    for (let y = 0; y < s.gridH; y++) {
      for (let x = 0; x < s.gridW; x++) {
        if (canPlace(s, kind, x, y, rot)) return true;
      }
    }
  }
  return false;
}

export function canFitOffer(s: GameState, offer: Offer) {
  return offer.type !== "equip" || canFitKind(s, offer.kind);
}

export function neighborBonus(s: GameState, it: Item) {
  const mine = new Set(cellsOf(it).map((c) => `${c.x},${c.y}`));
  let n = 0;
  for (const o of s.items) {
    if (o.id === it.id || o.kind !== it.kind) continue;
    if (cellsOf(o).some((c) =>
      mine.has(`${c.x + 1},${c.y}`) || mine.has(`${c.x - 1},${c.y}`) || mine.has(`${c.x},${c.y + 1}`) || mine.has(`${c.x},${c.y - 1}`),
    )) n += 1;
  }
  return 1 + Math.min(3, n) * 0.1;
}

export function hasDamageItem(s: GameState) {
  return s.items.some((it) => DEFS[it.kind].dps > 0);
}
