import {
  DEFS,
  MAX_WAVE,
  gridSizeForCells,
  itemName,
  levelMul,
  rollOffers,
  sizeOf,
  waveZombieCount,
  zombieDmg,
  zombieHp,
  zombieSpeed,
} from "./data";
import type { EquipKind, GameState, Item, Offer, Zombie } from "./types";

let nextId = 1;
const nid = () => nextId++;

export const ARENA = { w: 720, h: 420 };
export const PLAYER = { x: 360, y: 372, r: 16 };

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
  return y * s.gridW + x < s.unlocked;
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

function applyGrid(s: GameState) {
  const g = gridSizeForCells(s.unlocked);
  s.gridW = g.w;
  s.gridH = g.h;
}

function say(s: GameState, text: string, t = 2) {
  s.message = text;
  s.messageT = t;
}

export function createState(): GameState {
  const s: GameState = {
    phase: "pick",
    wave: 1,
    maxWave: MAX_WAVE,
    unlocked: 9,
    gridW: 3,
    gridH: 3,
    items: [],
    offers: rollOffers(1, true),
    selectedOffer: null,
    previewRot: false,
    hoverCell: null,
    selectedId: null,
    drag: null,
    playerHp: 100,
    playerMaxHp: 100,
    buffs: { dmg: 1, rate: 1, range: 1 },
    zombies: [],
    bullets: [],
    particles: [],
    fireCd: {},
    spawnTimer: 0,
    spawned: 0,
    toSpawn: 0,
    waveClearTimer: 0,
    picksLeft: 3,
    message: "开局选 3 次装备，摆好再开战",
    messageT: 3,
    shake: 0,
  };
  applyGrid(s);
  return s;
}

export function restart(s: GameState) {
  Object.assign(s, createState());
}

function finishPick(s: GameState) {
  s.selectedOffer = null;
  s.picksLeft = Math.max(0, s.picksLeft - 1);
  if (s.picksLeft > 0) {
    s.offers = rollOffers(s.wave, s.wave === 1);
    s.phase = "pick";
    say(s, `再选 ${s.picksLeft} 次`);
    return;
  }
  s.offers = [];
  s.phase = "prepare";
  say(s, "整理背包，点开战");
}

export function selectOffer(s: GameState, offer: Offer) {
  if (s.phase !== "pick") return;
  if (offer.type === "equip") {
    s.selectedOffer = offer;
    s.previewRot = false;
    s.phase = "place";
    say(s, "点格子放下，R 旋转，右键取消");
    return;
  }
  applyInstant(s, offer);
  finishPick(s);
}

function applyInstant(s: GameState, offer: Offer) {
  if (offer.type === "expand") {
    s.unlocked += 2;
    applyGrid(s);
    say(s, "背包 +2 格");
  } else if (offer.type === "heal") {
    s.playerHp = Math.min(s.playerMaxHp, s.playerHp + offer.amount);
    say(s, `回复 ${offer.amount} 生命`);
  } else if (offer.type === "buff") {
    s.buffs[offer.stat] += offer.amount;
    say(s, offer.stat === "dmg" ? "伤害提升" : offer.stat === "rate" ? "射速提升" : "射程提升");
  }
}

export function cancelPlace(s: GameState) {
  if (s.phase !== "place") return;
  s.selectedOffer = null;
  s.phase = "pick";
  say(s, "重新选择");
}

export function rotatePreview(s: GameState) {
  if (s.phase === "place") s.previewRot = !s.previewRot;
  if (s.selectedId != null && (s.phase === "prepare" || s.phase === "pick" || s.phase === "place")) {
    const it = s.items.find((x) => x.id === s.selectedId);
    if (!it) return;
    const next = !it.rot;
    if (canPlace(s, it.kind, it.x, it.y, next, it.id)) it.rot = next;
    else say(s, "转不开", 1);
  }
}

export function tryPlace(s: GameState, x: number, y: number) {
  if (s.phase !== "place" || !s.selectedOffer || s.selectedOffer.type !== "equip") return false;
  const kind = s.selectedOffer.kind;
  const merge = findMergeTarget(s, kind, 1, x, y, s.previewRot);
  if (merge) {
    merge.level += 1;
    say(s, `合成 ${itemName(kind, merge.level)}`);
    finishPick(s);
    return true;
  }
  if (!canPlace(s, kind, x, y, s.previewRot)) {
    say(s, "放不下", 1);
    return false;
  }
  s.items.push({ id: nid(), kind, level: 1, x, y, rot: s.previewRot });
  say(s, `已装备 ${itemName(kind, 1)}`);
  finishPick(s);
  return true;
}

export function itemAt(s: GameState, cx: number, cy: number) {
  return s.items.find((it) => cellsOf(it).some((c) => c.x === cx && c.y === cy)) ?? null;
}

export function beginDrag(s: GameState, itemId: number, cellX: number, cellY: number) {
  if (s.phase !== "prepare" && s.phase !== "pick" && s.phase !== "place") return;
  const it = s.items.find((x) => x.id === itemId);
  if (!it) return;
  s.selectedId = itemId;
  s.drag = { itemId, ox: cellX - it.x, oy: cellY - it.y, rot: it.rot };
}

export function dropDrag(s: GameState, cellX: number, cellY: number) {
  if (!s.drag) return;
  const it = s.items.find((x) => x.id === s.drag!.itemId);
  const drag = s.drag;
  s.drag = null;
  if (!it) return;
  const nx = cellX - drag.ox;
  const ny = cellY - drag.oy;
  const merge = findMergeTarget(s, it.kind, it.level, nx, ny, it.rot, it.id);
  if (merge) {
    merge.level += 1;
    s.items = s.items.filter((x) => x.id !== it.id);
    s.selectedId = merge.id;
    say(s, `合成 ${itemName(merge.kind, merge.level)}`);
    return;
  }
  if (canPlace(s, it.kind, nx, ny, it.rot, it.id)) {
    it.x = nx;
    it.y = ny;
  } else {
    say(s, "放不下", 1);
  }
}

export function scrapSelected(s: GameState) {
  if ((s.phase !== "prepare" && s.phase !== "pick" && s.phase !== "place") || s.selectedId == null) return;
  s.items = s.items.filter((x) => x.id !== s.selectedId);
  s.selectedId = null;
  say(s, "已拆掉");
}

function applyHeals(s: GameState) {
  let heal = 0;
  for (const it of s.items) {
    const h = DEFS[it.kind].heal;
    if (h) heal += h * levelMul(it.level);
  }
  if (heal > 0) s.playerHp = Math.min(s.playerMaxHp, s.playerHp + heal);
}

export function startBattle(s: GameState) {
  if (s.phase !== "prepare") return;
  if (s.items.every((it) => DEFS[it.kind].dps <= 0)) {
    say(s, "至少放一把武器");
    return;
  }
  s.zombies = [];
  s.bullets = [];
  s.spawned = 0;
  s.toSpawn = waveZombieCount(s.wave);
  s.spawnTimer = 0.2;
  s.waveClearTimer = 0;
  s.phase = "battle";
  applyHeals(s);
  say(s, `第 ${s.wave} 波来袭`);
}

function spawnZombie(s: GameState) {
  const hp = zombieHp(s.wave);
  const z: Zombie = {
    id: nid(),
    x: 48 + Math.random() * (ARENA.w - 96),
    y: -28 - Math.random() * 36,
    hp,
    maxHp: hp,
    speed: zombieSpeed(s.wave) * (0.88 + Math.random() * 0.24),
    radius: 12 + Math.random() * 3,
    dmg: zombieDmg(s.wave),
  };
  s.zombies.push(z);
}

function nearestZombie(s: GameState, range: number) {
  let best: Zombie | null = null;
  let bestD = range;
  for (const z of s.zombies) {
    const d = Math.hypot(z.x - PLAYER.x, z.y - PLAYER.y);
    if (d < bestD) {
      bestD = d;
      best = z;
    }
  }
  return best;
}

function fireWeapons(s: GameState, dt: number) {
  for (const it of s.items) {
    const def = DEFS[it.kind];
    if (def.dps <= 0) continue;
    s.fireCd[it.id] = (s.fireCd[it.id] ?? 0) - dt;
    if (s.fireCd[it.id] > 0) continue;
    const range = def.range * s.buffs.range;
    const target = nearestZombie(s, range);
    if (!target) continue;
    s.fireCd[it.id] = 1 / (def.fireRate * s.buffs.rate);
    const mul = levelMul(it.level) * s.buffs.dmg;
    const shots = it.kind === "shotgun" ? 5 : 1;
    const base = Math.atan2(target.y - PLAYER.y, target.x - PLAYER.x);
    for (let i = 0; i < shots; i++) {
      const ang = base + (Math.random() - 0.5) * def.spread * 2;
      s.bullets.push({
        x: PLAYER.x,
        y: PLAYER.y,
        vx: Math.cos(ang) * def.bulletSpeed,
        vy: Math.sin(ang) * def.bulletSpeed,
        dmg: ((def.dps / def.fireRate) * mul) / shots,
        life: it.kind === "laser" ? 0.18 : 1.15,
        color: def.bullet,
        kind: it.kind,
      });
    }
  }
}

function burst(s: GameState, x: number, y: number, color: string, n = 8) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 120;
    s.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.25 + Math.random() * 0.35,
      maxLife: 0.5,
      size: 2 + Math.random() * 3,
      color,
    });
  }
}

function afterWave(s: GameState) {
  if (s.wave >= s.maxWave) {
    s.phase = "win";
    say(s, "通关了，点击重开", 99);
    return;
  }
  s.wave += 1;
  s.unlocked += 2;
  applyGrid(s);
  s.picksLeft = 1;
  s.offers = rollOffers(s.wave);
  s.phase = "pick";
  say(s, `第 ${s.wave} 波：格子 +2，再选 1 次`);
}

export function update(s: GameState, dt: number) {
  s.messageT = Math.max(0, s.messageT - dt);
  s.shake = Math.max(0, s.shake - dt * 8);
  for (const p of s.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  s.particles = s.particles.filter((p) => p.life > 0);
  if (s.phase !== "battle") return;

  if (s.spawned < s.toSpawn) {
    s.spawnTimer -= dt;
    if (s.spawnTimer <= 0) {
      spawnZombie(s);
      s.spawned += 1;
      s.spawnTimer = Math.max(0.16, 0.62 - s.wave * 0.035);
    }
  }

  fireWeapons(s, dt);

  for (const b of s.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    for (const z of s.zombies) {
      if (z.hp <= 0) continue;
      if (Math.hypot(b.x - z.x, b.y - z.y) < z.radius + 3) {
        z.hp -= b.dmg;
        b.life = 0;
        burst(s, z.x, z.y, "#ff6b6b", 4);
        break;
      }
    }
  }
  s.bullets = s.bullets.filter((b) => b.life > 0);

  for (const z of s.zombies) {
    if (z.hp <= 0) continue;
    const dx = PLAYER.x - z.x;
    const dy = PLAYER.y - z.y;
    const d = Math.hypot(dx, dy) || 1;
    z.x += (dx / d) * z.speed * dt;
    z.y += (dy / d) * z.speed * dt;
    if (d < z.radius + PLAYER.r) {
      s.playerHp -= z.dmg * dt;
      s.shake = 4;
    }
  }
  for (const z of s.zombies) if (z.hp <= 0) burst(s, z.x, z.y, "#9b2226", 14);
  s.zombies = s.zombies.filter((z) => z.hp > 0);

  if (s.playerHp <= 0) {
    s.playerHp = 0;
    s.phase = "dead";
    say(s, "被撕碎了，点击重开", 99);
    return;
  }

  if (s.spawned >= s.toSpawn && s.zombies.length === 0) {
    s.waveClearTimer += dt;
    if (s.waveClearTimer > 0.55) afterWave(s);
  }
}
