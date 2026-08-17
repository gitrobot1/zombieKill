export type Phase = "pick" | "place" | "prepare" | "battle" | "dead" | "win";

export type EquipKind = "pistol" | "smg" | "shotgun" | "rifle" | "laser" | "heal";

export type BuffStat = "dmg" | "rate" | "range";

export type Offer =
  | { type: "equip"; kind: EquipKind }
  | { type: "expand" }
  | { type: "heal"; amount: number }
  | { type: "buff"; stat: BuffStat; amount: number };

export interface EquipDef {
  kind: EquipKind;
  name: string;
  w: number;
  h: number;
  color: string;
  accent: string;
  dps: number;
  range: number;
  fireRate: number;
  bulletSpeed: number;
  spread: number;
  bullet: string;
  heal?: number;
}

export interface Item {
  id: number;
  kind: EquipKind;
  level: number;
  x: number;
  y: number;
  rot: boolean;
}

export interface Zombie {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  dmg: number;
}

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  life: number;
  color: string;
  kind: EquipKind;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface Drag {
  itemId: number;
  ox: number;
  oy: number;
  rot: boolean;
}

export interface GameState {
  phase: Phase;
  wave: number;
  maxWave: number;
  unlocked: number;
  gridW: number;
  gridH: number;
  items: Item[];
  offers: Offer[];
  selectedOffer: Offer | null;
  previewRot: boolean;
  hoverCell: { x: number; y: number } | null;
  selectedId: number | null;
  drag: Drag | null;
  playerHp: number;
  playerMaxHp: number;
  buffs: { dmg: number; rate: number; range: number };
  zombies: Zombie[];
  bullets: Bullet[];
  particles: Particle[];
  fireCd: Record<number, number>;
  spawnTimer: number;
  spawned: number;
  toSpawn: number;
  waveClearTimer: number;
  picksLeft: number;
  message: string;
  messageT: number;
  shake: number;
}
