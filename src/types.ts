export type Phase = "age" | "privacy" | "map" | "talents" | "quests" | "settings" | "shop" | "codex" | "goals" | "pick" | "place" | "prepare" | "battle" | "dead" | "clear";

export type ZombieKind =
  | "walker"
  | "runner"
  | "tank"
  | "bomber"
  | "spitter"
  | "boss"
  | "splitter"
  | "healer"
  | "charger"
  | "shielder";

export type EquipKind = "pistol" | "smg" | "shotgun" | "rifle" | "laser" | "heal" | "frost" | "bomb";

export type BuffStat = "dmg" | "rate" | "range" | "crit" | "pierce" | "knock" | "shield" | "focusBoss";

export type StageAffix = "none" | "healHalf" | "swarm" | "night" | "armor" | "drain" | "fog" | "regen" | "frail";

export type TutorialStep =
  | "none"
  | "pickPistol"
  | "placePistol"
  | "startBattle"
  | "pickMergePistol"
  | "placeMergePistol"
  | "pickExpand"
  | "selectFacingGun"
  | "changeFacing";

export type AdAction = "reroll" | "revive" | "double" | "skip";

export interface AdPolicy {
  busy: AdAction | null;
  rerollWave: number;
  reviveUsed: boolean;
  doubleUsed: boolean;
  skipUsed: boolean;
}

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
  slow?: number;
  pierce?: number;
  splash?: number;
  role: string;
}

export interface Item {
  id: number;
  kind: EquipKind;
  level: number;
  x: number;
  y: number;
  rot: boolean;
  face: 0 | 1 | 2;
  tutorial?: boolean;
}

export interface Zombie {
  id: number;
  kind: ZombieKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  dmg: number;
  spitCd: number;
  slowT: number;
  freezeT: number;
  burnT: number;
  burnDps: number;
  dashT: number;
  plate: number;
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
  hostile?: boolean;
  pierce?: number;
  splash?: number;
  slow?: number;
  burn?: number;
  freeze?: number;
  knock?: number;
  hitIds?: number[];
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

export interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface Drag {
  itemId: number;
  grabX: number;
  grabY: number;
  rot: boolean;
}

export interface GameState {
  runId: number;
  phase: Phase;
  stage: number;
  unlockedStage: number;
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
  pointer: { x: number; y: number };
  selectedId: number | null;
  drag: Drag | null;
  playerHp: number;
  playerMaxHp: number;
  buffs: { dmg: number; rate: number; range: number; crit: number; pierce: number; knock: number; shield: number; focusBoss: number };
  shieldHp: number;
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
  kills: number;
  runGold: number;
  settled: boolean;
  runEnded: boolean;
  clearProcessed: boolean;
  ad: AdPolicy;
  floats: FloatText[];
  xp: number;
  xpNeed: number;
  xpPicks: number;
  resumeAfterPick: boolean;
  bossIntro: number;
  potionHp: number;
  menuReturnPhase: "map" | "clear";
  tutorialStep: TutorialStep;
  offerHistory: string[];
  noMergeRounds: number;
}
