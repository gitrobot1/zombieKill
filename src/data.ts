import type { EquipDef, EquipKind, Offer } from "./types";

export const DEFS: Record<EquipKind, EquipDef> = {
  pistol: {
    kind: "pistol",
    name: "手枪",
    w: 1,
    h: 1,
    color: "#3d5a80",
    accent: "#98c1d9",
    dps: 18,
    range: 380,
    fireRate: 2.2,
    bulletSpeed: 460,
    spread: 0.06,
    bullet: "#ffe66d",
  },
  smg: {
    kind: "smg",
    name: "冲锋枪",
    w: 2,
    h: 1,
    color: "#2a9d8f",
    accent: "#8ee4d4",
    dps: 30,
    range: 340,
    fireRate: 6.2,
    bulletSpeed: 400,
    spread: 0.2,
    bullet: "#00f5d4",
  },
  shotgun: {
    kind: "shotgun",
    name: "霰弹枪",
    w: 2,
    h: 1,
    color: "#e76f51",
    accent: "#ffb4a2",
    dps: 46,
    range: 240,
    fireRate: 1.15,
    bulletSpeed: 340,
    spread: 0.42,
    bullet: "#ff6b35",
  },
  rifle: {
    kind: "rifle",
    name: "步枪",
    w: 3,
    h: 1,
    color: "#6c63ff",
    accent: "#c3bfff",
    dps: 40,
    range: 420,
    fireRate: 2.5,
    bulletSpeed: 560,
    spread: 0.04,
    bullet: "#7b2cbf",
  },
  laser: {
    kind: "laser",
    name: "激光枪",
    w: 2,
    h: 2,
    color: "#f4a261",
    accent: "#ffe08a",
    dps: 58,
    range: 400,
    fireRate: 3.6,
    bulletSpeed: 720,
    spread: 0,
    bullet: "#ff0054",
  },
  heal: {
    kind: "heal",
    name: "医疗包",
    w: 1,
    h: 1,
    color: "#2d6a4f",
    accent: "#95d5b2",
    dps: 0,
    range: 0,
    fireRate: 0,
    bulletSpeed: 0,
    spread: 0,
    bullet: "#95d5b2",
    heal: 16,
  },
};

export const KINDS: EquipKind[] = ["pistol", "smg", "shotgun", "rifle", "laser", "heal"];
export const MAX_WAVE = 10;

export function sizeOf(kind: EquipKind, rot: boolean) {
  const d = DEFS[kind];
  return rot ? { w: d.h, h: d.w } : { w: d.w, h: d.h };
}

export function levelMul(level: number) {
  return 1 + (level - 1) * 0.85;
}

export function itemName(kind: EquipKind, level: number) {
  return `${DEFS[kind].name} Lv.${level}`;
}

export function waveZombieCount(wave: number) {
  return 5 + wave * 2;
}

export function zombieHp(wave: number) {
  return 14 + wave * 8;
}

export function zombieSpeed(wave: number) {
  return 32 + Math.min(wave, 12) * 3.2;
}

export function zombieDmg(wave: number) {
  return 4 + wave * 0.9;
}

export function gridSizeForCells(cells: number) {
  const side = Math.max(3, Math.ceil(Math.sqrt(cells)));
  return { w: side, h: side };
}

export function offerTitle(o: Offer) {
  if (o.type === "equip") return DEFS[o.kind].name;
  if (o.type === "expand") return "扩容 +2";
  if (o.type === "heal") return `急救 +${o.amount}`;
  if (o.stat === "dmg") return "伤害 +15%";
  if (o.stat === "rate") return "射速 +12%";
  return "射程 +12%";
}

export function offerSub(o: Offer) {
  if (o.type === "equip") {
    const d = DEFS[o.kind];
    return d.heal ? `${d.w}×${d.h} 开战回血` : `${d.w}×${d.h} 输出 ${d.dps}`;
  }
  if (o.type === "expand") return "立刻多解锁 2 格";
  if (o.type === "heal") return "立即回复生命";
  return "本局永久加成";
}

function rand<T>(arr: T[]) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function rollOffers(wave: number, first = false): Offer[] {
  const out: Offer[] = [];
  const push = (o: Offer) => {
    if (out.length < 3) out.push(o);
  };
  if (first) {
    const starter: EquipKind[][] = [
      ["pistol", "smg", "heal"],
      ["pistol", "shotgun", "smg"],
      ["pistol", "rifle", "heal"],
    ];
    for (const k of rand(starter)) push({ type: "equip", kind: k });
    return out;
  }
  const pool: Offer[] = KINDS.map((kind) => ({ type: "equip" as const, kind }));
  if (wave >= 2) pool.push({ type: "expand" }, { type: "heal", amount: 22 + wave * 3 });
  if (wave >= 3) {
    pool.push(
      { type: "buff", stat: "dmg", amount: 0.15 },
      { type: "buff", stat: "rate", amount: 0.12 },
      { type: "buff", stat: "range", amount: 0.12 },
    );
  }
  while (out.length < 3) {
    const o = rand(pool);
    if (o.type === "equip" && out.some((x) => x.type === "equip" && x.kind === o.kind) && Math.random() < 0.7) continue;
    if (o.type !== "equip" && out.some((x) => x.type === o.type && (o.type !== "buff" || (x.type === "buff" && x.stat === o.stat)))) continue;
    push(o);
  }
  return out;
}
