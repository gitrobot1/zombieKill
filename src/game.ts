import {
  DEFS,
  DEV_UNLOCK_ALL_STAGES,
  KINDS,
  MAX_STAGE,
  gridSizeForCells,
  itemName,
  affixName,
  offerKey,
  offerTitle,
  levelMul,
  pickZombieKind,
  rollOffers,
  sizeOf,
  stageOf,
  threatOf,
  vsMul,
  waveZombieCount,
  zombieDmg,
  zombieHp,
  zombieSpeed,
} from "./data";
import { watchRewarded } from "./ads";
import { track } from "./analytics";
import { beginAd, canUseAd, createAdPolicy, endAd } from "./ad-policy";
import { clearGold, killGold, scrapGold } from "./economy";
import { getConfig } from "./config";
import { activeRecipes, buildTags, hasRecipe, itemHasRecipe, itemRecipes } from "./recipes";
import {
  addGold,
  bumpAchievement,
  bumpQuest,
  consumeTicket,
  ensureDaily,
  extraMergeChance,
  loadMeta,
  markBest,
  saveMeta,
  seeGun,
  seeMob,
  takeNextBag,
  takeNextPotion,
  resumeSession,
  startBagCells,
  startDmgMul,
  startHeal,
  startMaxHp,
  startRateMul,
  unlockStage,
  type Meta,
  finishTutorial,
  isGunUnlocked,
  setAchievementProgress,
  syncProgressUnlocks,
} from "./meta";
import type { Bullet, EquipKind, GameState, Item, Offer, TutorialStep, Zombie } from "./types";

export const meta: Meta = loadMeta();
track("game_open", { platform: "runtime", bestStage: meta.bestStage });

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

export function canBulletHit(b: Bullet, zombieId: number) {
  return !b.hitIds?.includes(zombieId);
}

export function markBulletHit(b: Bullet, zombieId: number) {
  (b.hitIds ??= []).push(zombieId);
}

export function applyPlayerDamage(s: GameState, raw: number) {
  const damage = Math.max(0, raw);
  const absorbed = Math.min(s.shieldHp, damage);
  s.shieldHp -= absorbed;
  s.playerHp -= damage - absorbed;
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
    phase: "map",
    stage: 1,
    unlockedStage: Math.max(1, meta.unlockedStage),
    wave: 1,
    maxWave: stageOf(1).waves,
    unlocked: startBagCells(meta),
    gridW: 3,
    gridH: 3,
    items: [],
    offers: [],
    selectedOffer: null,
    previewRot: false,
    hoverCell: null,
    pointer: { x: 0, y: 0 },
    selectedId: null,
    drag: null,
    playerHp: startMaxHp(meta),
    playerMaxHp: startMaxHp(meta),
    buffs: { dmg: startDmgMul(meta), rate: startRateMul(meta), range: 1, crit: 0, pierce: 0, knock: 0, shield: 0, focusBoss: 0 },
    shieldHp: 0,
    zombies: [],
    bullets: [],
    particles: [],
    fireCd: {},
    spawnTimer: 0,
    spawned: 0,
    toSpawn: 0,
    waveClearTimer: 0,
    picksLeft: 3,
    message: "点开始游戏",
    messageT: 2,
    shake: 0,
    kills: 0,
    runGold: 0,
    settled: false,
    runEnded: false,
    clearProcessed: false,
    ad: createAdPolicy(),
    floats: [],
    xp: 0,
    xpNeed: 18,
    xpPicks: 0,
    resumeAfterPick: false,
    bossIntro: 0,
    potionHp: 0,
    menuReturnPhase: "map",
    tutorialStep: "none",
    offerHistory: [],
    noMergeRounds: 0,
  };
  ensureDaily(meta);
  syncProgressUnlocks(meta);
  resumeSession(meta);
  applyGrid(s);
  return s;
}

export function restart(s: GameState) {
  Object.assign(s, createState());
}

export function openTalents(s: GameState) {
  if (s.phase === "map" || s.phase === "clear") {
    s.menuReturnPhase = s.phase;
    s.phase = "talents";
  }
}

export function openQuests(s: GameState) {
  if (s.phase === "map" || s.phase === "clear") {
    s.menuReturnPhase = s.phase;
    ensureDaily(meta);
    s.phase = "quests";
  }
}

export function openSettings(s: GameState) {
  if (s.phase === "map" || s.phase === "clear") {
    s.menuReturnPhase = s.phase;
    s.phase = "settings";
  }
}

export function openShop(s: GameState) {
  if (s.phase === "map" || s.phase === "clear") {
    s.menuReturnPhase = s.phase;
    s.phase = "shop";
  }
}

export function openCodex(s: GameState) {
  if (s.phase === "map" || s.phase === "clear") {
    s.menuReturnPhase = s.phase;
    s.phase = "codex";
  }
}

export function openGoals(s: GameState) {
  if (s.phase === "map" || s.phase === "clear") {
    s.menuReturnPhase = s.phase;
    syncProgressUnlocks(meta);
    s.phase = "goals";
  }
}

export function closeMenu(s: GameState) {
  if (s.phase === "talents" || s.phase === "quests" || s.phase === "settings" || s.phase === "shop" || s.phase === "codex" || s.phase === "goals") {
    s.phase = s.menuReturnPhase;
  }
}

export function closeTalents(s: GameState) {
  closeMenu(s);
}

export function enterStage(s: GameState, stageId: number) {
  if (s.phase !== "map" && s.phase !== "clear" && s.phase !== "dead") return;
  if (!DEV_UNLOCK_ALL_STAGES && stageId > s.unlockedStage) {
    say(s, "先通前面的关");
    return;
  }
  const st = stageOf(stageId);
  s.stage = stageId;
  s.wave = 1;
  s.maxWave = st.waves;
  s.unlocked = startBagCells(meta) + takeNextBag(meta);
  applyGrid(s);
  s.items = [];
  s.selectedOffer = null;
  s.selectedId = null;
  s.drag = null;
  s.playerMaxHp = startMaxHp(meta);
  s.playerHp = s.playerMaxHp;
  s.potionHp = takeNextPotion(meta);
  s.buffs = { dmg: startDmgMul(meta), rate: startRateMul(meta), range: 1, crit: 0, pierce: 0, knock: 0, shield: 0, focusBoss: 0 };
  s.shieldHp = 0;
  s.zombies = [];
  s.bullets = [];
  s.particles = [];
  s.floats = [];
  s.fireCd = {};
  s.kills = 0;
  s.runGold = 0;
  s.settled = false;
  s.runEnded = false;
  s.clearProcessed = false;
  s.ad = createAdPolicy();
  s.picksLeft = 3;
  s.xp = 0;
  s.xpNeed = 16 + stageId;
  s.xpPicks = 0;
  s.resumeAfterPick = false;
  s.bossIntro = 0;
  s.tutorialStep = tutorialStepForStage(stageId);
  s.offerHistory = [];
  s.noMergeRounds = 0;
  markBest(meta, stageId);
  syncProgressUnlocks(meta);
  setupTutorialStage(s, stageId);
  if (s.offers.length === 0) s.offers = rollStateOffers(s, true);
  s.phase = stageId === 4 && !meta.tutorialDone ? "prepare" : "pick";
  say(s, tutorialMessage(s.tutorialStep) || `第 ${stageId} 关：开局选 3 次装备`);
  track("stage_start", { stage: stageId, tutorial: s.tutorialStep !== "none" });
}

export function tutorialStepForStage(stageId: number): TutorialStep {
  if (meta.tutorialDone) return "none";
  if (stageId === 1) return "pickPistol";
  if (stageId === 2) return "pickMergePistol";
  if (stageId === 3) return "pickExpand";
  if (stageId === 4) return "selectFacingGun";
  return "none";
}

function setupTutorialStage(s: GameState, stageId: number) {
  s.offers = [];
  if (meta.tutorialDone) return;
  s.picksLeft = 1;
  if (stageId === 1) {
    s.offers = [
      { type: "equip", kind: "pistol" },
      { type: "equip", kind: "smg" },
      { type: "equip", kind: "heal" },
    ];
  }
  if (stageId === 2) {
    s.items.push({ id: nid(), kind: "pistol", level: 1, x: 1, y: 1, rot: false, face: 0 });
    s.offers = [
      { type: "equip", kind: "pistol" },
      { type: "equip", kind: "shotgun" },
      { type: "heal", amount: 20 },
    ];
  }
  if (stageId === 3) {
    s.offers = [
      { type: "expand" },
      { type: "equip", kind: "pistol" },
      { type: "heal", amount: 20 },
    ];
  }
  if (stageId === 4) {
    s.items.push({ id: nid(), kind: "pistol", level: 1, x: 1, y: 1, rot: false, face: 0 });
    s.selectedId = null;
    s.offers = rollStateOffers(s, true);
  }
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

export function rollStateOffers(s: GameState, first = false, rng?: () => number) {
  const fitKinds = KINDS.filter((kind) => isGunUnlocked(meta, kind) && canFitKind(s, kind));
  const mergeKinds = [...new Set(s.items.filter((it) => it.level === 1).map((it) => it.kind))];
  const stage = stageOf(s.stage);
  const offers = rollOffers({
    stage: s.stage,
    wave: s.wave,
    first,
    hasDamage: s.items.some((it) => DEFS[it.kind].dps > 0),
    freeCells: freeCellCount(s),
    fitKinds,
    mergeKinds,
    recentKeys: s.offerHistory.slice(-6),
    bossComing: stage.roster.includes("boss") && s.wave >= s.maxWave - 1,
    bossRoster: stage.roster,
    noMergeRounds: s.noMergeRounds,
    rng,
  });
  const hasMerge = offers.some((o) => o.type === "equip" && mergeKinds.includes(o.kind));
  s.noMergeRounds = hasMerge ? 0 : s.noMergeRounds + 1;
  s.offerHistory.push(...offers.map(offerKey));
  s.offerHistory = s.offerHistory.slice(-6);
  return offers;
}

export function tutorialMessage(step: TutorialStep) {
  if (step === "pickPistol") return "教学：选择手枪";
  if (step === "placePistol") return "教学：把手枪拖到高亮格";
  if (step === "startBattle") return "教学：点击开战";
  if (step === "pickMergePistol") return "教学：再选一把手枪";
  if (step === "placeMergePistol") return "教学：叠到已有手枪上合成";
  if (step === "pickExpand") return "教学：选择扩容";
  if (step === "selectFacingGun") return "教学：选中手枪";
  if (step === "changeFacing") return "教学：点击朝向";
  return "";
}

export function skipTutorial(s: GameState) {
  finishTutorial(meta);
  s.tutorialStep = "none";
  say(s, "已跳过教学");
}

export function tutorialAllowsOffer(s: GameState, offer: Offer) {
  if (s.tutorialStep === "pickPistol" || s.tutorialStep === "pickMergePistol") return offer.type === "equip" && offer.kind === "pistol";
  if (s.tutorialStep === "pickExpand") return offer.type === "expand";
  return true;
}

export function tutorialAllowsPlace(s: GameState, x: number, y: number) {
  if (s.tutorialStep === "placePistol") return x === 1 && y === 1;
  if (s.tutorialStep === "placeMergePistol") return x === 1 && y === 1;
  return true;
}

export function startCurrent(s: GameState) {
  const n = s.phase === "clear"
    ? Math.min(s.stage + 1, MAX_STAGE)
    : Math.min(Math.max(1, s.unlockedStage), MAX_STAGE);
  enterStage(s, n);
}

function finishPick(s: GameState) {
  s.selectedOffer = null;
  s.picksLeft = Math.max(0, s.picksLeft - 1);
  if (s.picksLeft > 0) {
    s.offers = rollStateOffers(s, s.wave === 1);
    s.phase = "pick";
    say(s, `再选 ${s.picksLeft} 次`);
    return;
  }
  s.offers = [];
  if (s.resumeAfterPick) {
    s.resumeAfterPick = false;
    s.phase = "battle";
    say(s, "继续战斗");
    return;
  }
  s.phase = "prepare";
  say(s, "整理背包，点开战");
}

export function selectOffer(s: GameState, offer: Offer) {
  if (s.phase !== "pick") return;
  if (!tutorialAllowsOffer(s, offer)) {
    say(s, tutorialMessage(s.tutorialStep), 1.2);
    return;
  }
  track("offer_pick", { stage: s.stage, wave: s.wave, offer: offerKey(offer) });
  if (offer.type === "equip") {
    s.selectedOffer = offer;
    s.previewRot = false;
    s.phase = "place";
    if (s.tutorialStep === "pickPistol") s.tutorialStep = "placePistol";
    if (s.tutorialStep === "pickMergePistol") s.tutorialStep = "placeMergePistol";
    say(s, "拖到格子松开，R 旋转，点取消");
    return;
  }
  applyInstant(s, offer);
  if (s.tutorialStep === "pickExpand") s.tutorialStep = "none";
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
    say(s, offerTitle(offer));
  }
}

export function cancelPlace(s: GameState) {
  if (s.phase !== "place") return;
  s.selectedOffer = null;
  if (s.tutorialStep === "placePistol") s.tutorialStep = "pickPistol";
  if (s.tutorialStep === "placeMergePistol") s.tutorialStep = "pickMergePistol";
  s.phase = "pick";
  say(s, tutorialMessage(s.tutorialStep) || "重新选择");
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

export function cycleFace(s: GameState) {
  if (s.selectedId == null) return;
  const it = s.items.find((x) => x.id === s.selectedId);
  if (!it) return;
  it.face = ((it.face + 1) % 3) as 0 | 1 | 2;
  if (s.tutorialStep === "changeFacing") {
    finishTutorial(meta);
    s.tutorialStep = "none";
  }
  say(s, it.face === 0 ? "朝上：射程+" : it.face === 1 ? "朝右" : "朝左", 1);
}

export function tryPlace(s: GameState, x: number, y: number) {
  if (s.phase !== "place" || !s.selectedOffer || s.selectedOffer.type !== "equip") return false;
  if (!tutorialAllowsPlace(s, x, y)) {
    say(s, tutorialMessage(s.tutorialStep), 1.2);
    return false;
  }
  const kind = s.selectedOffer.kind;
  const merge = findMergeTarget(s, kind, 1, x, y, s.previewRot);
  if (merge) {
    bumpMerge(merge);
    bumpQuest(meta, "merges");
    track("equipment_merge", { kind, level: merge.level, stage: s.stage, wave: s.wave });
    say(s, `合成 ${itemName(kind, merge.level)}`);
    if (s.tutorialStep === "placeMergePistol") s.tutorialStep = "startBattle";
    finishPick(s);
    return true;
  }
  if (!canPlace(s, kind, x, y, s.previewRot)) {
    say(s, "放不下", 1);
    return false;
  }
  s.items.push({ id: nid(), kind, level: 1, x, y, rot: s.previewRot, face: 0 });
  seeGun(meta, kind);
  say(s, `已装备 ${itemName(kind, 1)}`);
  if (s.tutorialStep === "placePistol") s.tutorialStep = "startBattle";
  finishPick(s);
  return true;
}

export function itemAt(s: GameState, cx: number, cy: number) {
  return s.items.find((it) => cellsOf(it).some((c) => c.x === cx && c.y === cy)) ?? null;
}

export function beginDrag(
  s: GameState,
  itemId: number,
  px: number,
  py: number,
  gx: number,
  gy: number,
  cell: number,
) {
  if (s.phase !== "prepare" && s.phase !== "pick" && s.phase !== "place") return;
  const it = s.items.find((x) => x.id === itemId);
  if (!it) return;
  selectBagItem(s, itemId);
  s.drag = {
    itemId,
    grabX: px - (gx + it.x * cell),
    grabY: py - (gy + it.y * cell),
    rot: it.rot,
  };
}

export function dropDrag(s: GameState, px: number, py: number, gx: number, gy: number, cell: number) {
  if (!s.drag) return;
  const it = s.items.find((x) => x.id === s.drag!.itemId);
  const drag = s.drag;
  s.drag = null;
  if (!it) return;
  const nx = Math.round((px - drag.grabX - gx) / cell);
  const ny = Math.round((py - drag.grabY - gy) / cell);
  const merge = findMergeTarget(s, it.kind, it.level, nx, ny, it.rot, it.id);
  if (merge) {
    bumpMerge(merge);
    bumpQuest(meta, "merges");
    s.items = s.items.filter((x) => x.id !== it.id);
    s.selectedId = merge.id;
    say(s, `合成 ${itemName(merge.kind, merge.level)}`);
    track("equipment_merge", { kind: merge.kind, level: merge.level, stage: s.stage, wave: s.wave });
    return;
  }
  if (canPlace(s, it.kind, nx, ny, it.rot, it.id)) {
    it.x = nx;
    it.y = ny;
  } else {
    say(s, "放不下", 1);
  }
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

export function activeRecipeIds(s: GameState) {
  return activeRecipes(s.items);
}

export function selectedItemDetail(s: GameState) {
  const it = s.items.find((x) => x.id === s.selectedId);
  if (!it) return null;
  const d = DEFS[it.kind];
  return {
    item: it,
    name: itemName(it.kind, it.level),
    dps: Math.round(d.dps * levelMul(it.level)),
    range: Math.round(d.range * (it.face === 0 ? 1.15 : 1)),
    fireRate: d.fireRate,
    adjacent: Math.round((neighborBonus(s, it) - 1) * 100),
    recipes: itemRecipes(s.items, it.id),
  };
}

export function currentBuildTags(s: GameState) {
  return buildTags(s.items);
}

export function scrapSelected(s: GameState) {
  if ((s.phase !== "prepare" && s.phase !== "pick" && s.phase !== "place") || s.selectedId == null) return;
  const it = s.items.find((x) => x.id === s.selectedId);
  s.items = s.items.filter((x) => x.id !== s.selectedId);
  s.selectedId = null;
  if (it) {
    const g = scrapGold(it.level);
    addGold(meta, g);
    track("equipment_scrap", { kind: it.kind, level: it.level, gold: g });
    say(s, `拆掉，+${g} 金`);
  } else say(s, "已拆掉");
}

function applyHeals(s: GameState) {
  const half = stageOf(s.stage).affix === "healHalf";
  let heal = startHeal(meta);
  for (const it of s.items) {
    const h = DEFS[it.kind].heal;
    if (h) heal += h * levelMul(it.level);
  }
  if (half) heal *= 0.5;
  heal += s.potionHp;
  s.potionHp = 0;
  if (heal > 0) s.playerHp = Math.min(s.playerMaxHp, s.playerHp + heal);
  s.shieldHp = s.buffs.shield;
  if (hasRecipe(s.items, "doubleHeal")) s.shieldHp += 35;
}

function bumpMerge(it: Item) {
  it.level += 1;
  if (Math.random() < extraMergeChance(meta)) it.level += 1;
  meta.highestMerge = Math.max(meta.highestMerge, it.level);
  setAchievementProgress(meta, "merge3", meta.highestMerge);
}

export function startBattle(s: GameState) {
  if (s.phase !== "prepare") return;
  if (s.tutorialStep !== "none" && s.tutorialStep !== "startBattle") {
    say(s, tutorialMessage(s.tutorialStep), 1.2);
    return;
  }
  if (s.tutorialStep === "startBattle") s.tutorialStep = "none";
  if (s.items.every((it) => DEFS[it.kind].dps <= 0)) {
    say(s, "至少放一把武器");
    return;
  }
  s.zombies = [];
  s.bullets = [];
  s.spawned = 0;
  const boss = s.wave >= s.maxWave && stageOf(s.stage).roster.includes("boss");
  s.toSpawn = boss ? 1 + Math.floor(waveZombieCount(s.stage, s.wave) * 0.35) : waveZombieCount(s.stage, s.wave);
  s.spawnTimer = 0.2;
  s.waveClearTimer = 0;
  s.phase = "battle";
  applyHeals(s);
  const tag = affixName(stageOf(s.stage).affix);
  s.bossIntro = boss ? 0.7 : 0;
  say(s, boss ? `第 ${s.wave} 波 · 尸王` : tag ? `第 ${s.wave}/${s.maxWave} 波 · ${tag}` : `第 ${s.wave}/${s.maxWave} 波来袭`);
  track("wave_start", { stage: s.stage, wave: s.wave, boss, affix: stageOf(s.stage).affix });
}

export function selectBagItem(s: GameState, itemId: number | null) {
  s.selectedId = itemId;
  if (itemId != null && s.tutorialStep === "selectFacingGun") {
    s.tutorialStep = "changeFacing";
    say(s, tutorialMessage(s.tutorialStep));
  }
}

function spawnZombie(s: GameState) {
  const bossWave = s.wave >= s.maxWave && stageOf(s.stage).roster.includes("boss");
  const kind = pickZombieKind(s.stage, s.wave, bossWave && s.spawned === 0);
  const hp = zombieHp(s.stage, s.wave, kind);
  const z: Zombie = {
    id: nid(),
    kind,
    x: 48 + Math.random() * (ARENA.w - 96),
    y: -28 - Math.random() * 36,
    hp,
    maxHp: hp,
    speed: zombieSpeed(s.stage, s.wave, kind) * (0.9 + Math.random() * 0.2),
    radius: kind === "boss" ? 22 : kind === "tank" || kind === "shielder" ? 16 : 12,
    dmg: zombieDmg(s.stage, s.wave, kind),
    spitCd: 1.4,
    slowT: 0,
    freezeT: 0,
    burnT: 0,
    burnDps: 0,
    dashT: kind === "charger" ? 1.6 : 0,
    plate: kind === "shielder" ? Math.floor(hp * 0.45) : 0,
  };
  s.zombies.push(z);
  seeMob(meta, kind);
}

function pickTarget(s: GameState, range: number, gun: EquipKind) {
  let best: Zombie | null = null;
  let bestScore = -1;
  for (const z of s.zombies) {
    if (z.hp <= 0) continue;
    const d = Math.hypot(z.x - PLAYER.x, z.y - PLAYER.y);
    if (d > range) continue;
    const score = threatOf(z.kind) * vsMul(gun, z.kind) + (1 - d / range) + (s.buffs.focusBoss && z.kind === "boss" ? 6 : 0);
    if (score > bestScore) {
      bestScore = score;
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
    const night = stageOf(s.stage).affix === "night" ? 0.85 : stageOf(s.stage).affix === "fog" ? 0.75 : 1;
    const faceRange = it.face === 0 ? 1.15 : 1;
    const range = def.range * s.buffs.range * night * faceRange;
    const target = pickTarget(s, range, it.kind);
    if (!target) continue;
    const lightWeapons = itemHasRecipe(s.items, it.id, "pistolSmg") ? 1.15 : 1;
    s.fireCd[it.id] = 1 / (def.fireRate * s.buffs.rate * lightWeapons);
    const crit = Math.random() < s.buffs.crit ? 1.8 : 1;
    const mul = levelMul(it.level) * s.buffs.dmg * neighborBonus(s, it) * crit;
    const frostRifle = itemHasRecipe(s.items, it.id, "frostRifle");
    const bombShot = itemHasRecipe(s.items, it.id, "bombShotgun");
    const laserRifle = itemHasRecipe(s.items, it.id, "laserRifle");
    const closeBarrage = itemHasRecipe(s.items, it.id, "shotgunSmg");
    const closeBonus = closeBarrage && Math.hypot(target.x - PLAYER.x, target.y - PLAYER.y) < 180 ? 1.25 : 1;
    const shots = it.kind === "shotgun" ? (closeBarrage ? 7 : 5) : 1;
    const base = Math.atan2(target.y - PLAYER.y, target.x - PLAYER.x);
    for (let i = 0; i < shots; i++) {
      const ang = base + (Math.random() - 0.5) * def.spread * 2;
      s.bullets.push({
        x: PLAYER.x,
        y: PLAYER.y,
        vx: Math.cos(ang) * def.bulletSpeed,
        vy: Math.sin(ang) * def.bulletSpeed,
        dmg: ((def.dps / def.fireRate) * mul * closeBonus) / shots,
        life: it.kind === "laser" ? 0.2 : 1.15,
        color: crit > 1 ? "#fff" : def.bullet,
        kind: it.kind,
        pierce: (def.pierce ?? 0) + s.buffs.pierce + (frostRifle ? 2 : 0) + (laserRifle ? 2 : 0),
        splash: (def.splash ?? 0) * (bombShot ? 1.4 : 1),
        slow: (def.slow ?? 0) || (frostRifle && it.kind === "rifle" ? 0.55 : 0),
        burn: it.kind === "laser" ? 8 * mul : 0,
        freeze: it.kind === "frost" ? 0.55 : 0,
        knock: s.buffs.knock,
        hitIds: [],
      });
    }
  }
}

function floatAt(s: GameState, x: number, y: number, text: string, color: string) {
  s.floats.push({ x, y, text, color, life: 0.7 });
}

function creditKill(s: GameState, z: Zombie) {
  if ((z as Zombie & { counted?: boolean }).counted) return;
  (z as Zombie & { counted?: boolean }).counted = true;
  s.kills += 1;
  meta.totalKills += 1;
  setAchievementProgress(meta, "kill100", meta.totalKills);
  if (z.kind === "boss") {
    meta.bossKills += 1;
    setAchievementProgress(meta, "boss5", meta.bossKills);
  }
  const g = killGold(z.kind);
  s.runGold += g;
  if (hasRecipe(s.items, "healGun") && Math.random() < 0.08) {
    s.playerHp = Math.min(s.playerMaxHp, s.playerHp + 3);
  }
  if (z.freezeT > 0 && hasRecipe(s.items, "frostBomb")) {
    for (const other of s.zombies) {
      if (other.id === z.id || other.hp <= 0) continue;
      if (Math.hypot(other.x - z.x, other.y - z.y) <= 65) other.hp -= z.maxHp * 0.22;
    }
    burst(s, z.x, z.y, "#48cae4", 12);
  }
  floatAt(s, z.x, z.y - 10, `+${g}`, "#ffe66d");
  const xpGain = z.kind === "boss" ? 8 : z.kind === "walker" ? 1 : 2;
  s.xp += xpGain;
  if (s.xp >= s.xpNeed && s.xpPicks < 2 && s.phase === "battle") {
    s.xp -= s.xpNeed;
    s.xpNeed = Math.floor(s.xpNeed * 1.25);
    s.xpPicks += 1;
    s.picksLeft = 1;
    s.resumeAfterPick = true;
    s.offers = rollStateOffers(s);
    s.phase = "pick";
    say(s, "升级！再选一次");
  }
}

function hitZombie(s: GameState, z: Zombie, b: Bullet) {
  let dmg = b.dmg * vsMul(b.kind, z.kind);
  const st = stageOf(s.stage);
  if (st.affix === "armor" && !hasRecipe(s.items, "laserRifle")) dmg *= 0.78;
  if (st.affix === "frail") dmg *= 1.25;
  if (z.plate > 0) {
    const soak = Math.min(z.plate, dmg);
    z.plate -= soak;
    dmg -= soak;
  }
  z.hp -= dmg;
  floatAt(s, z.x + (Math.random() - 0.5) * 16, z.y - 8, `${Math.round(dmg)}`, b.color);
  if (b.slow) z.slowT = Math.max(z.slowT, 1.1);
  if (b.freeze) z.freezeT = Math.max(z.freezeT, b.freeze);
  if (b.knock) {
    const d = Math.hypot(z.x - PLAYER.x, z.y - PLAYER.y) || 1;
    z.x += ((z.x - PLAYER.x) / d) * b.knock;
    z.y += ((z.y - PLAYER.y) / d) * b.knock;
  }
  if (b.burn) {
    z.burnT = Math.max(z.burnT, 1.4);
    z.burnDps = Math.max(z.burnDps, b.burn);
  }
  if (b.splash) {
    for (const o of s.zombies) {
      if (o.id === z.id || o.hp <= 0) continue;
      if (Math.hypot(o.x - z.x, o.y - z.y) <= b.splash) o.hp -= b.dmg * 0.45;
    }
    burst(s, z.x, z.y, b.color, 10);
  } else {
    burst(s, z.x, z.y, "#ff6b6b", 4);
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

function processClear(s: GameState) {
  if (s.clearProcessed) return;
  s.clearProcessed = true;
  bumpQuest(meta, "clear");
  bumpAchievement(meta, "firstClear");
  unlockStage(meta, Math.min(MAX_STAGE, s.stage + 1));
  syncProgressUnlocks(meta);
  s.unlockedStage = meta.unlockedStage;
  saveMeta(meta);
  track("stage_clear", { stage: s.stage, waves: s.maxWave, kills: s.kills, gold: s.runGold });
}

export function settlementValue(s: GameState) {
  return s.runGold + clearGold(s.stage, s.wave, s.kills);
}

function settleRun(s: GameState, bonus = 1) {
  if (s.settled) return;
  s.settled = true;
  const gain = Math.floor(settlementValue(s) * bonus);
  addGold(meta, gain);
  s.runGold = gain;
  bumpQuest(meta, "kills", s.kills);
  if (s.phase === "clear") processClear(s);
}

export function useTicketReroll(s: GameState) {
  if (s.phase !== "pick") return;
  if (!consumeTicket(meta)) {
    say(s, "没有刷新券");
    return;
  }
  s.offers = rollStateOffers(s, s.wave === 1 && s.picksLeft >= 3);
  say(s, "用券换了一批");
}

export async function rerollOffers(s: GameState) {
  if (s.phase !== "pick") return;
  if (meta.tickets > 0) {
    useTicketReroll(s);
    return;
  }
  if (!canUseAd(s.ad, "reroll", s.wave) || !beginAd(s.ad, "reroll")) return;
  const ok = await watchRewarded("reroll");
  endAd(s.ad, "reroll", ok, s.wave);
  if (!ok) {
    say(s, "广告没看完");
    return;
  }
  s.offers = rollStateOffers(s, s.wave === 1 && s.picksLeft >= 3);
  track("offer_reroll", { stage: s.stage, wave: s.wave, source: "ad" });
  say(s, "已换一批");
}

export async function doubleSettle(s: GameState) {
  if (s.phase !== "clear" && s.phase !== "dead") return;
  if (!canUseAd(s.ad, "double", s.wave) || !beginAd(s.ad, "double")) return;
  if (s.phase === "dead" && s.ad.reviveUsed) {
    s.ad.busy = null;
    return;
  }
  const ok = await watchRewarded("double");
  endAd(s.ad, "double", ok, s.wave);
  if (!ok) {
    say(s, "广告没看完");
    return;
  }
  if (!s.settled) settleRun(s);
  if (s.phase === "dead") s.runEnded = true;
  addGold(meta, s.runGold);
  s.runGold *= 2;
  say(s, "结算已双倍");
}

function afterWave(s: GameState) {
  if (s.wave >= s.maxWave) {
    if (s.stage >= s.unlockedStage && s.stage < MAX_STAGE) s.unlockedStage = s.stage + 1;
    s.phase = "clear";
    processClear(s);
    settleRun(s);
    say(s, `第 ${s.stage} 关通关`, 99);
    return;
  }
  track("wave_clear", { stage: s.stage, wave: s.wave, kills: s.kills });
  s.wave += 1;
  s.unlocked += 2;
  applyGrid(s);
  s.picksLeft = 1;
  s.offers = rollStateOffers(s);
  s.phase = "pick";
  say(s, `第 ${s.wave}/${s.maxWave} 波：格子 +2，再选 1 次`);
}

export function giveUp(s: GameState) {
  if (s.phase === "dead" && !s.settled) settleRun(s);
  s.runEnded = true;
  s.phase = "map";
}

export async function revive(s: GameState) {
  if (s.phase !== "dead" || s.runEnded || s.settled) return;
  if (!canUseAd(s.ad, "revive", s.wave) || !beginAd(s.ad, "revive")) return;
  const ok = await watchRewarded("revive");
  endAd(s.ad, "revive", ok, s.wave);
  if (!ok) {
    say(s, "广告没看完");
    return;
  }
  s.playerHp = Math.max(24, s.playerMaxHp * 0.5);
  s.phase = "battle";
  track("revive_success", { stage: s.stage, wave: s.wave });
  say(s, "复活，再战");
}

export async function skipWave(s: GameState) {
  if (s.phase !== "battle" || s.stage < getConfig().ads.allowSkipWaveFromStage) return;
  if (!canUseAd(s.ad, "skip", s.wave) || !beginAd(s.ad, "skip")) return;
  const ok = await watchRewarded("skip");
  endAd(s.ad, "skip", ok, s.wave);
  if (!ok) {
    say(s, "广告没看完");
    return;
  }
  s.zombies = [];
  s.bullets = s.bullets.filter((b) => !b.hostile);
  s.spawned = s.toSpawn;
  s.waveClearTimer = 1;
  track("wave_skip", { stage: s.stage, wave: s.wave });
  say(s, "已跳过本波");
}

export function update(s: GameState, dt: number) {
  s.messageT = Math.max(0, s.messageT - dt);
  s.shake = Math.max(0, s.shake - dt * 8);
  for (const f of s.floats) {
    f.life -= dt;
    f.y -= 28 * dt;
  }
  s.floats = s.floats.filter((f) => f.life > 0);
  for (const p of s.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  s.particles = s.particles.filter((p) => p.life > 0);
  if (s.phase !== "battle") return;
  if (s.bossIntro > 0) {
    s.bossIntro = Math.max(0, s.bossIntro - dt);
    s.shake = 6;
    return;
  }
  const aff = stageOf(s.stage).affix;
  if (aff === "drain") s.playerHp -= 1.8 * dt;
  if (aff === "regen") {
    for (const z of s.zombies) if (z.hp > 0) z.hp = Math.min(z.maxHp, z.hp + z.maxHp * 0.03 * dt);
  }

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
    if (b.hostile) {
      if (Math.hypot(b.x - PLAYER.x, b.y - PLAYER.y) < PLAYER.r + 4) {
        applyPlayerDamage(s, b.dmg);
        b.life = 0;
        s.shake = 5;
      }
      continue;
    }
    for (const z of s.zombies) {
      if (z.hp <= 0) continue;
      if (!canBulletHit(b, z.id)) continue;
      if (Math.hypot(b.x - z.x, b.y - z.y) < z.radius + 3) {
        hitZombie(s, z, b);
        markBulletHit(b, z.id);
        if ((b.pierce ?? 0) > 0) {
          b.pierce = (b.pierce ?? 1) - 1;
        } else {
          b.life = 0;
          break;
        }
      }
    }
  }
  s.bullets = s.bullets.filter((b) => b.life > 0);

  for (const z of s.zombies) {
    if (z.hp <= 0) continue;
    z.slowT = Math.max(0, z.slowT - dt);
    z.freezeT = Math.max(0, z.freezeT - dt);
    if (z.burnT > 0) {
      z.burnT -= dt;
      z.hp -= z.burnDps * dt;
    }
    const dx = PLAYER.x - z.x;
    const dy = PLAYER.y - z.y;
    const d = Math.hypot(dx, dy) || 1;
    if (z.kind === "charger") {
      z.dashT -= dt;
      if (z.dashT <= 0) z.dashT = 2.4;
    }
    const charging = z.kind === "charger" && z.dashT < 0.45;
    const spd = z.freezeT > 0 ? 0 : z.speed * (z.slowT > 0 ? 0.45 : 1) * (charging ? 2.4 : 1);
    z.x += (dx / d) * spd * dt;
    z.y += (dy / d) * spd * dt;
    if (z.kind === "healer") {
      z.spitCd -= dt;
      if (z.spitCd <= 0) {
        z.spitCd = 2.2;
        for (const o of s.zombies) {
          if (o.hp <= 0 || o.id === z.id) continue;
          if (Math.hypot(o.x - z.x, o.y - z.y) < 80) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.08);
        }
      }
    }
    if (z.kind === "spitter") {
      z.spitCd -= dt;
      if (z.spitCd <= 0 && d < 260) {
        z.spitCd = 1.8;
        s.bullets.push({
          x: z.x,
          y: z.y,
          vx: (dx / d) * 180,
          vy: (dy / d) * 180,
          dmg: z.dmg * 4,
          life: 1.4,
          color: "#95d5b2",
          kind: "heal",
          hostile: true,
        });
      }
    }
    if (d < z.radius + PLAYER.r) {
      const frail = stageOf(s.stage).affix === "frail" ? 1.25 : 1;
      const raw = (z.kind === "bomber" ? z.dmg : z.dmg * dt) * frail;
      if (z.kind === "bomber") {
        applyPlayerDamage(s, raw);
        z.hp = 0;
        burst(s, z.x, z.y, "#e09f3e", 18);
        s.shake = 7;
      } else {
        applyPlayerDamage(s, raw);
        s.shake = 4;
      }
    }
  }
  for (const z of s.zombies) {
    if (z.hp <= 0) {
      creditKill(s, z);
      if (z.kind === "splitter") {
        for (let i = 0; i < 2; i++) {
          const hp = Math.max(6, z.maxHp * 0.28);
          s.zombies.push({
            id: nid(),
            kind: "walker",
            x: z.x + (i === 0 ? -14 : 14),
            y: z.y,
            hp,
            maxHp: hp,
            speed: z.speed * 1.15,
            radius: 9,
            dmg: z.dmg * 0.6,
            spitCd: 1,
            slowT: 0,
            freezeT: 0,
            burnT: 0,
            burnDps: 0,
            dashT: 0,
            plate: 0,
          });
        }
      }
      if (z.kind !== "bomber") burst(s, z.x, z.y, "#9b2226", 14);
    }
  }
  s.zombies = s.zombies.filter((z) => z.hp > 0);

  if (s.playerHp <= 0) {
    s.playerHp = 0;
    s.phase = "dead";
    track("player_dead", { stage: s.stage, wave: s.wave, kills: s.kills, revived: s.ad.reviveUsed });
    say(s, s.ad.reviveUsed ? "再次倒下" : "被撕碎了", 99);
    return;
  }

  if (s.spawned >= s.toSpawn && s.zombies.length === 0) {
    s.waveClearTimer += dt;
    if (s.waveClearTimer > 0.55) afterWave(s);
  }
}
