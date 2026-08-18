import type { EquipDef, EquipKind, Offer, StageAffix, ZombieKind } from "./types";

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
    role: "均衡",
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
    role: "清杂兵",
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
    splash: 42,
    role: "溅射 · 克自爆",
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
    pierce: 2,
    slow: 0.7,
    role: "穿透减速 · 克快跑",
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
    role: "破甲灼烧 · 克厚甲",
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
    role: "开战回血",
  },
  frost: {
    kind: "frost",
    name: "冰冻枪",
    w: 2,
    h: 1,
    color: "#118ab2",
    accent: "#90e0ef",
    dps: 22,
    range: 360,
    fireRate: 2.4,
    bulletSpeed: 400,
    spread: 0.05,
    bullet: "#48cae4",
    slow: 1,
    role: "冰冻 · 克快跑",
  },
  bomb: {
    kind: "bomb",
    name: "爆破筒",
    w: 2,
    h: 2,
    color: "#9b2226",
    accent: "#e9c46a",
    dps: 38,
    range: 280,
    fireRate: 0.85,
    bulletSpeed: 280,
    spread: 0.08,
    bullet: "#f4a261",
    splash: 70,
    role: "爆炸 · 清堆",
  },
};

export const KINDS: EquipKind[] = ["pistol", "smg", "shotgun", "rifle", "laser", "heal", "frost", "bomb"];
export const DEV_UNLOCK_ALL_STAGES = false;
export const MAX_STAGE = 1000;

export interface StageDef {
  id: number;
  name: string;
  waves: number;
  hpMul: number;
  dmgMul: number;
  speedMul: number;
  countAdd: number;
  roster: ZombieKind[];
  affix: StageAffix;
  tag: string;
}

const UNLOCKS: { at: number; mob?: ZombieKind; affix?: StageAffix; label: string }[] = [
  { at: 15, mob: "spitter", label: "新怪：吐痰" },
  { at: 30, affix: "night", label: "新词缀：夜战" },
  { at: 45, mob: "splitter", label: "新怪：分裂" },
  { at: 60, affix: "armor", label: "新词缀：全员减伤" },
  { at: 75, mob: "healer", label: "新怪：巫医" },
  { at: 90, affix: "drain", label: "新词缀：持续掉血" },
  { at: 105, mob: "charger", label: "新怪：冲锋" },
  { at: 120, affix: "fog", label: "新词缀：迷雾" },
  { at: 135, mob: "shielder", label: "新怪：护盾" },
  { at: 150, affix: "regen", label: "新词缀：尸潮回血" },
  { at: 165, affix: "frail", label: "新词缀：双方更脆" },
];

export function unlockNote(n: number) {
  return UNLOCKS.find((x) => x.at === n)?.label ?? "";
}

function rosterFor(n: number, boss: boolean): ZombieKind[] {
  const r: ZombieKind[] = ["walker"];
  if (n >= 2) r.push("runner");
  if (n >= 3) r.push("tank");
  if (n >= 4) r.push("bomber");
  for (const u of UNLOCKS) if (u.mob && n >= u.at) r.push(u.mob);
  if (boss) r.push("boss");
  return r;
}

export function affixName(a: StageAffix) {
  if (a === "healHalf") return "回血减半";
  if (a === "swarm") return "尸潮+30%";
  if (a === "night") return "夜战射程-15%";
  if (a === "armor") return "全员减伤";
  if (a === "drain") return "持续掉血";
  if (a === "fog") return "射程-25%";
  if (a === "regen") return "尸潮回血";
  if (a === "frail") return "双方更脆";
  return "";
}

const AFFIX_CYCLE: StageAffix[] = ["none", "healHalf", "swarm", "night", "armor", "drain", "fog", "regen", "frail"];

function affixFor(n: number): StageAffix {
  const firstAffix = UNLOCKS.find((u) => u.affix)?.at ?? 30;
  if (n < firstAffix) return "none";
  const unlocked = AFFIX_CYCLE.filter((a) => a === "none" || UNLOCKS.some((u) => u.affix === a && n >= u.at));
  const just = UNLOCKS.find((u) => u.at === n)?.affix;
  if (just) return just;
  return unlocked[n % unlocked.length] ?? "none";
}

export function makeStage(n: number): StageDef {
  const id = Math.max(1, Math.min(MAX_STAGE, Math.floor(n)));
  const boss = id >= 15 && id % 15 === 0;
  const affix = affixFor(id);
  const waves = 6 + Math.min(6, Math.floor((id - 1) / 8));
  return {
    id,
    name: `第 ${id} 关`,
    waves,
    hpMul: 1 + (id - 1) * 0.075,
    dmgMul: 1 + (id - 1) * 0.035,
    speedMul: 1 + Math.min(0.85, (id - 1) * 0.007),
    countAdd: Math.min(18, Math.floor((id - 1) / 3)),
    roster: rosterFor(id, boss),
    affix,
    tag: unlockNote(id) || (boss ? "Boss" : affixName(affix) || `${waves}波`),
  };
}

export const ZOMBIE_STYLE: Record<ZombieKind, { name: string; color: string; stroke: string }> = {
  walker: { name: "行尸", color: "#6a040f", stroke: "#e5383b" },
  runner: { name: "快跑", color: "#9d0208", stroke: "#ffba08" },
  tank: { name: "厚甲", color: "#343a40", stroke: "#adb5bd" },
  bomber: { name: "自爆", color: "#7f4f24", stroke: "#e09f3e" },
  spitter: { name: "吐痰", color: "#2d6a4f", stroke: "#95d5b2" },
  boss: { name: "尸王", color: "#480ca8", stroke: "#f72585" },
  splitter: { name: "分裂", color: "#6a4c93", stroke: "#c77dff" },
  healer: { name: "巫医", color: "#40916c", stroke: "#95d5b2" },
  charger: { name: "冲锋", color: "#9d0208", stroke: "#ff006e" },
  shielder: { name: "护盾", color: "#1d3557", stroke: "#a8dadc" },
};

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

export function stageOf(id: number) {
  return makeStage(id);
}

export function waveZombieCount(stage: number, wave: number) {
  const st = stageOf(stage);
  const n = 4 + wave * 2 + st.countAdd + Math.floor(stage * 0.6);
  return st.affix === "swarm" ? Math.ceil(n * 1.3) : n;
}

export function zombieHp(stage: number, wave: number, kind: ZombieKind) {
  const st = stageOf(stage);
  const base = (12 + wave * 7 + stage * 4) * st.hpMul;
  if (kind === "runner") return base * 0.7;
  if (kind === "tank") return base * 2.3;
  if (kind === "bomber") return base * 0.85;
  if (kind === "spitter") return base * 0.9;
  if (kind === "splitter") return base * 0.8;
  if (kind === "healer") return base * 1.1;
  if (kind === "charger") return base * 0.95;
  if (kind === "shielder") return base * 1.3;
  if (kind === "boss") return base * 8;
  return base;
}

export function zombieSpeed(stage: number, wave: number, kind: ZombieKind) {
  const st = stageOf(stage);
  const base = (30 + Math.min(wave, 10) * 2.6) * st.speedMul;
  if (kind === "runner") return base * 1.7;
  if (kind === "tank") return base * 0.62;
  if (kind === "bomber") return base * 1.15;
  if (kind === "spitter") return base * 0.85;
  if (kind === "splitter") return base * 1.05;
  if (kind === "healer") return base * 0.8;
  if (kind === "charger") return base * 1.35;
  if (kind === "shielder") return base * 0.7;
  if (kind === "boss") return base * 0.72;
  return base;
}

export function zombieDmg(stage: number, wave: number, kind: ZombieKind) {
  const st = stageOf(stage);
  const base = (3.4 + wave * 0.7 + stage * 0.4) * st.dmgMul;
  if (kind === "runner") return base * 0.85;
  if (kind === "tank") return base * 1.4;
  if (kind === "bomber") return base * 2.4;
  if (kind === "spitter") return base * 0.7;
  if (kind === "splitter") return base * 0.8;
  if (kind === "healer") return base * 0.6;
  if (kind === "charger") return base * 1.2;
  if (kind === "shielder") return base * 0.9;
  if (kind === "boss") return base * 2.2;
  return base;
}

export function vsMul(gun: EquipKind, mob: ZombieKind) {
  if (gun === "shotgun" && (mob === "bomber" || mob === "walker")) return 1.45;
  if (gun === "rifle" && (mob === "runner" || mob === "spitter")) return 1.4;
  if (gun === "laser" && (mob === "tank" || mob === "boss")) return 1.45;
  if (gun === "frost" && (mob === "runner" || mob === "charger")) return 1.5;
  if (gun === "laser" && mob === "shielder") return 1.4;
  if (gun === "shotgun" && mob === "splitter") return 1.25;
  if (gun === "bomb" && (mob === "walker" || mob === "bomber")) return 1.35;
  if (gun === "smg" && mob === "walker") return 1.15;
  return 1;
}

export function threatOf(kind: ZombieKind) {
  if (kind === "bomber") return 5;
  if (kind === "charger") return 4.6;
  if (kind === "runner") return 4.2;
  if (kind === "healer") return 4.1;
  if (kind === "boss") return 4;
  if (kind === "spitter") return 3.4;
  if (kind === "shielder") return 3.2;
  if (kind === "splitter") return 2.8;
  if (kind === "tank") return 2.2;
  return 1.4;
}

export function pickZombieKind(stage: number, wave: number, isBossWave: boolean): ZombieKind {
  const st = stageOf(stage);
  if (isBossWave) return "boss";
  const pool = st.roster.filter((k) => k !== "boss");
  if (wave <= 2) return pool.includes("walker") ? "walker" : pool[0];
  if (Math.random() < 0.55 && pool.includes("walker")) return "walker";
  return pool[Math.floor(Math.random() * pool.length)];
}

export function gridSizeForCells(cells: number) {
  const h = Math.max(3, Math.round(Math.sqrt(cells)));
  const w = Math.max(3, Math.ceil(cells / h));
  return { w, h };
}

export function offerTitle(o: Offer) {
  if (o.type === "equip") return DEFS[o.kind].name;
  if (o.type === "expand") return "扩容 +2";
  if (o.type === "heal") return `急救 +${o.amount}`;
  const names: Record<string, string> = {
    dmg: "伤害 +15%",
    rate: "射速 +12%",
    range: "射程 +12%",
    crit: "暴击 +15%",
    pierce: "穿透 +1",
    knock: "击退",
    shield: "开战护盾",
    focusBoss: "优先打王",
  };
  return names[o.stat] ?? "强化";
}

export function offerSub(o: Offer) {
  if (o.type === "equip") {
    const d = DEFS[o.kind];
    return `${d.w}×${d.h} · ${d.role}`;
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
      { type: "buff", stat: "crit", amount: 0.15 },
    );
  }
  if (wave >= 4) {
    pool.push(
      { type: "buff", stat: "pierce", amount: 1 },
      { type: "buff", stat: "knock", amount: 18 },
      { type: "buff", stat: "shield", amount: 28 },
      { type: "buff", stat: "focusBoss", amount: 1 },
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
