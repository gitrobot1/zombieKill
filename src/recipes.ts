import { DEFS } from "./data";
import type { EquipKind, Item } from "./types";

export type RecipeId =
  | "frostRifle"
  | "bombShotgun"
  | "pistolSmg"
  | "healGun"
  | "frostBomb"
  | "laserRifle"
  | "doubleHeal"
  | "shotgunSmg";

export interface RecipeDef {
  id: RecipeId;
  name: string;
  a: EquipKind;
  b: EquipKind;
  desc: string;
  tag: string;
}

export const RECIPES: RecipeDef[] = [
  { id: "frostRifle", name: "冰贯弹", a: "frost", b: "rifle", desc: "减速弹获得额外穿透", tag: "冰冻" },
  { id: "bombShotgun", name: "爆裂霰弹", a: "bomb", b: "shotgun", desc: "溅射半径 +40%", tag: "爆炸" },
  { id: "pistolSmg", name: "轻武器组", a: "pistol", b: "smg", desc: "双方射速 +15%", tag: "射速" },
  { id: "healGun", name: "战地医疗", a: "heal", b: "pistol", desc: "任意枪贴医疗包，击杀概率回血", tag: "恢复" },
  { id: "frostBomb", name: "冰爆", a: "frost", b: "bomb", desc: "冻结目标死亡时爆炸", tag: "冰冻" },
  { id: "laserRifle", name: "熔甲穿透", a: "laser", b: "rifle", desc: "激光/步枪无视护甲并额外穿透", tag: "穿透" },
  { id: "doubleHeal", name: "急救站", a: "heal", b: "heal", desc: "开战获得额外护盾", tag: "恢复" },
  { id: "shotgunSmg", name: "近战弹幕", a: "shotgun", b: "smg", desc: "霰弹增加弹片，冲锋枪近距增伤", tag: "射速" },
];

function occupied(it: Item) {
  const d = DEFS[it.kind];
  const w = it.rot ? d.h : d.w;
  const h = it.rot ? d.w : d.h;
  const out: { x: number; y: number }[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out.push({ x: it.x + x, y: it.y + y });
  return out;
}

export function itemsAdjacent(a: Item, b: Item) {
  const cells = new Set(occupied(a).map((c) => `${c.x},${c.y}`));
  return occupied(b).some((c) =>
    cells.has(`${c.x + 1},${c.y}`) ||
    cells.has(`${c.x - 1},${c.y}`) ||
    cells.has(`${c.x},${c.y + 1}`) ||
    cells.has(`${c.x},${c.y - 1}`),
  );
}

function pairMatches(recipe: RecipeDef, a: Item, b: Item) {
  if (recipe.id === "healGun") {
    return (a.kind === "heal" && DEFS[b.kind].dps > 0) || (b.kind === "heal" && DEFS[a.kind].dps > 0);
  }
  return (a.kind === recipe.a && b.kind === recipe.b) || (a.kind === recipe.b && b.kind === recipe.a);
}

export function activeRecipes(items: Item[]) {
  const active = new Set<RecipeId>();
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      if (!itemsAdjacent(items[i], items[j])) continue;
      for (const recipe of RECIPES) if (pairMatches(recipe, items[i], items[j])) active.add(recipe.id);
    }
  }
  return [...active];
}

export function itemRecipes(items: Item[], itemId: number) {
  const item = items.find((it) => it.id === itemId);
  if (!item) return [];
  return RECIPES.filter((recipe) => items.some((other) => other.id !== item.id && itemsAdjacent(item, other) && pairMatches(recipe, item, other)));
}

export function hasRecipe(items: Item[], id: RecipeId) {
  return activeRecipes(items).includes(id);
}

export function itemHasRecipe(items: Item[], itemId: number, id: RecipeId) {
  return itemRecipes(items, itemId).some((recipe) => recipe.id === id);
}

export function buildTags(items: Item[]) {
  const tags = new Set<string>();
  for (const recipe of RECIPES) if (hasRecipe(items, recipe.id)) tags.add(recipe.tag);
  if (items.some((it) => it.kind === "frost")) tags.add("冰冻");
  if (items.some((it) => it.kind === "bomb" || it.kind === "shotgun")) tags.add("爆炸");
  if (items.some((it) => it.kind === "heal")) tags.add("恢复");
  if (items.some((it) => it.kind === "rifle" || it.kind === "laser")) tags.add("穿透");
  if (items.some((it) => it.kind === "smg")) tags.add("射速");
  return [...tags].slice(0, 3);
}
