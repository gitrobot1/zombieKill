import { talentCost } from "./economy";
import { DEFAULT_CONFIG, getConfig } from "./config";
import { loadRaw, saveRaw } from "./platform";

export type TalentId = "bag" | "hp" | "dmg" | "rate" | "heal" | "merge";
export type QuestId = "clear" | "kills" | "merges";
export type ShopId = "reroll" | "bag" | "potion";
export type AchievementId = "firstClear" | "merge3" | "kill100" | "guns5" | "boss5" | "stage100";

export interface Quest {
  id: QuestId;
  name: string;
  need: number;
  progress: number;
  reward: number;
  claimed: boolean;
}

export interface Meta {
  version: 2;
  gold: number;
  unlockedStage: number;
  bestStage: number;
  talents: Record<TalentId, number>;
  lastLoginDay: string;
  streak: number;
  loginClaimedDay: string;
  questDay: string;
  quests: Quest[];
  bonusClaimedDay: string;
  showDmg: boolean;
  tickets: number;
  nextBag: number;
  nextPotion: number;
  seenMobs: string[];
  seenGuns: string[];
  leftAt: number;
  pendingOfflineGold: number;
  tutorialDone: boolean;
  unlockedGuns: string[];
  claimedMilestones: number[];
  achievements: Record<AchievementId, { progress: number; claimed: boolean }>;
  totalKills: number;
  bossKills: number;
  highestMerge: number;
  ageConfirmed: boolean;
  privacyAccepted: boolean;
}

export const SHOP: { id: ShopId; name: string; desc: string }[] = [
  { id: "reroll", name: "刷新券", desc: "选装换一批，不看广告" },
  { id: "bag", name: "临时格子", desc: "下一局背包 +2" },
  { id: "potion", name: "生命药水", desc: "下一局开战 +30HP" },
];

export const WEAPON_UNLOCKS: { kind: string; stage: number; label: string }[] = [
  { kind: "pistol", stage: 1, label: "初始" },
  { kind: "smg", stage: 1, label: "初始" },
  { kind: "heal", stage: 1, label: "初始" },
  { kind: "shotgun", stage: 5, label: "通关第 5 关" },
  { kind: "frost", stage: 15, label: "通关第 15 关" },
  { kind: "rifle", stage: 30, label: "通关第 30 关" },
  { kind: "bomb", stage: 45, label: "通关第 45 关" },
  { kind: "laser", stage: 60, label: "通关第 60 关" },
];

export const MILESTONES = [5, 10, 15, 20, 30, 45, 60, 75, 100];

export const ACHIEVEMENTS: { id: AchievementId; name: string; need: number; reward: number }[] = [
  { id: "firstClear", name: "首次通关", need: 1, reward: 60 },
  { id: "merge3", name: "合成 Lv.3", need: 3, reward: 80 },
  { id: "kill100", name: "累计击杀 100", need: 100, reward: 100 },
  { id: "guns5", name: "解锁 5 种武器", need: 5, reward: 120 },
  { id: "boss5", name: "击败 5 个 Boss", need: 5, reward: 150 },
  { id: "stage100", name: "达到第 100 关", need: 100, reward: 200 },
];

export const OFFLINE_PER_MIN = DEFAULT_CONFIG.economy.offlinePerMin;
export const OFFLINE_CAP = DEFAULT_CONFIG.economy.offlineCap;
export const OFFLINE_MIN_MS = 5 * 60 * 1000;

export const TALENTS: { id: TalentId; name: string; max: number; desc: (lv: number) => string }[] = [
  { id: "bag", name: "初始格子", max: 6, desc: (lv) => `开局格子 +${lv * 2}` },
  { id: "hp", name: "体质", max: 8, desc: (lv) => `生命 +${lv * 12}` },
  { id: "dmg", name: "火力", max: 8, desc: (lv) => `伤害 +${lv * 8}%` },
  { id: "rate", name: "射速", max: 6, desc: (lv) => `射速 +${lv * 6}%` },
  { id: "heal", name: "急救", max: 5, desc: (lv) => `开战额外回血 ${lv * 8}` },
  { id: "merge", name: "巧手", max: 5, desc: (lv) => `合成 ${lv * 8}% 再升一级` },
];

export const LOGIN_REWARD = DEFAULT_CONFIG.economy.loginRewards;

export function shopCost(id: ShopId) {
  return getConfig().economy.shop[id];
}

let nowFn = () => new Date();

export function setNowForTests(fn: (() => Date) | null) {
  nowFn = fn ?? (() => new Date());
}

export function dayKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function today() {
  return dayKey(nowFn());
}

function freshQuests(): Quest[] {
  return [
    { id: "clear", name: "通关 1 次", need: 1, progress: 0, reward: 50, claimed: false },
    { id: "kills", name: "击杀 40 只", need: 40, progress: 0, reward: 40, claimed: false },
    { id: "merges", name: "合成 3 次", need: 3, progress: 0, reward: 40, claimed: false },
  ];
}

const empty = (): Meta => ({
  version: 2,
  gold: 0,
  unlockedStage: 1,
  bestStage: 0,
  talents: { bag: 0, hp: 0, dmg: 0, rate: 0, heal: 0, merge: 0 },
  lastLoginDay: "",
  streak: 0,
  loginClaimedDay: "",
  questDay: "",
  quests: freshQuests(),
  bonusClaimedDay: "",
  showDmg: true,
  tickets: 0,
  nextBag: 0,
  nextPotion: 0,
  seenMobs: [],
  seenGuns: [],
  leftAt: 0,
  pendingOfflineGold: 0,
  tutorialDone: false,
  unlockedGuns: ["pistol", "smg", "heal"],
  claimedMilestones: [],
  achievements: {
    firstClear: { progress: 0, claimed: false },
    merge3: { progress: 0, claimed: false },
    kill100: { progress: 0, claimed: false },
    guns5: { progress: 3, claimed: false },
    boss5: { progress: 0, claimed: false },
    stage100: { progress: 0, claimed: false },
  },
  totalKills: 0,
  bossKills: 0,
  highestMerge: 1,
  ageConfirmed: false,
  privacyAccepted: false,
});

const TALENT_MAX: Record<TalentId, number> = { bag: 6, hp: 8, dmg: 8, rate: 6, heal: 5, merge: 5 };
const MOB_IDS = ["walker", "runner", "tank", "bomber", "spitter", "boss", "splitter", "healer", "charger", "shielder"];
const GUN_IDS = ["pistol", "smg", "shotgun", "rifle", "laser", "heal", "frost", "bomb"];
const ACHIEVEMENT_IDS: AchievementId[] = ["firstClear", "merge3", "kill100", "guns5", "boss5", "stage100"];

function int(v: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER) {
  const n = typeof v === "number" && Number.isFinite(v) ? Math.floor(v) : fallback;
  return Math.max(min, Math.min(max, n));
}

function cleanTalents(v: unknown) {
  const src = v && typeof v === "object" ? v as Partial<Record<TalentId, unknown>> : {};
  const out = empty().talents;
  for (const id of Object.keys(out) as TalentId[]) out[id] = int(src[id], 0, 0, TALENT_MAX[id]);
  return out;
}

function cleanQuests(v: unknown) {
  if (!Array.isArray(v)) return freshQuests();
  const defaults = freshQuests();
  return defaults.map((d) => {
    const src = v.find((q) => q && typeof q === "object" && (q as Quest).id === d.id) as Partial<Quest> | undefined;
    return {
      ...d,
      progress: int(src?.progress, 0, 0, d.need),
      claimed: src?.claimed === true,
    };
  });
}

function cleanIds(v: unknown, allowed: string[]) {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((x): x is string => typeof x === "string" && allowed.includes(x)))];
}

function cleanAchievements(v: unknown) {
  const src = v && typeof v === "object" ? v as Partial<Record<AchievementId, { progress?: unknown; claimed?: unknown }>> : {};
  const out = empty().achievements;
  for (const id of ACHIEVEMENT_IDS) {
    const def = ACHIEVEMENTS.find((x) => x.id === id)!;
    out[id] = {
      progress: int(src[id]?.progress, out[id].progress, 0, def.need),
      claimed: src[id]?.claimed === true,
    };
  }
  return out;
}

function yday(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return `${dt.getFullYear()}-${dt.getMonth() + 1}-${dt.getDate()}`;
}

export function loadMeta(): Meta {
  const raw = loadRaw();
  const base = empty();
  if (!raw) return base;
  try {
    const p = JSON.parse(raw) as Partial<Meta>;
    const unlockedStage = int(p.unlockedStage, 1, 1, 1000);
    const version = int(p.version, 0);
    const legacyBestStage = unlockedStage === 1000 && int(p.bestStage, 0) === 1000 ? 1000 : Math.max(0, unlockedStage - 1);
    const bestStage = version >= 2 ? int(p.bestStage, 0, 0, 1000) : legacyBestStage;
    const legacy = p as Partial<Meta> & { lastSeenAt?: number; offlineClaimedAt?: number };
    const leftAt = version >= 1 ? int(p.leftAt, 0) : 0;
    const legacyOfflineMs = Math.max(0, nowFn().getTime() - int(legacy.offlineClaimedAt, int(legacy.lastSeenAt, 0)));
    const migratedOfflineGold = legacyOfflineMs >= OFFLINE_MIN_MS
      ? Math.min(OFFLINE_CAP, Math.floor(legacyOfflineMs / 60000) * OFFLINE_PER_MIN)
      : 0;
    return {
      ...base,
      version: 2,
      gold: int(p.gold, 0),
      unlockedStage,
      bestStage: Math.min(unlockedStage, bestStage),
      talents: cleanTalents(p.talents),
      lastLoginDay: typeof p.lastLoginDay === "string" ? p.lastLoginDay : "",
      streak: int(p.streak, 0, 0, 7),
      loginClaimedDay: typeof p.loginClaimedDay === "string" ? p.loginClaimedDay : "",
      questDay: typeof p.questDay === "string" ? p.questDay : "",
      quests: cleanQuests(p.quests),
      bonusClaimedDay: typeof p.bonusClaimedDay === "string" ? p.bonusClaimedDay : "",
      showDmg: p.showDmg !== false,
      tickets: int(p.tickets, 0, 0, 999),
      nextBag: int(p.nextBag, 0, 0, 99),
      nextPotion: int(p.nextPotion, 0, 0, 99),
      seenMobs: cleanIds(p.seenMobs, MOB_IDS),
      seenGuns: cleanIds(p.seenGuns, GUN_IDS),
      leftAt,
      pendingOfflineGold: version >= 1 ? int(p.pendingOfflineGold, 0, 0, OFFLINE_CAP) : migratedOfflineGold,
      tutorialDone: p.tutorialDone === true,
      unlockedGuns: [...new Set(["pistol", "smg", "heal", ...cleanIds(p.unlockedGuns, GUN_IDS)])],
      claimedMilestones: Array.isArray(p.claimedMilestones) ? [...new Set(p.claimedMilestones.map((x) => int(x, 0, 0, 1000)).filter((x) => MILESTONES.includes(x)))] : [],
      achievements: cleanAchievements(p.achievements),
      totalKills: int(p.totalKills, 0),
      bossKills: int(p.bossKills, 0),
      highestMerge: int(p.highestMerge, 1, 1, 99),
      ageConfirmed: p.ageConfirmed === true,
      privacyAccepted: p.privacyAccepted === true,
    };
  } catch {
    return base;
  }
}

export function saveMeta(m: Meta) {
  saveRaw(JSON.stringify(m));
}

export function syncProgressUnlocks(m: Meta) {
  for (const unlock of WEAPON_UNLOCKS) {
    if (m.bestStage >= unlock.stage && !m.unlockedGuns.includes(unlock.kind)) m.unlockedGuns.push(unlock.kind);
  }
  m.achievements.guns5.progress = Math.min(5, m.unlockedGuns.length);
  m.achievements.stage100.progress = Math.min(100, m.bestStage);
  saveMeta(m);
}

export function isGunUnlocked(m: Meta, kind: string) {
  return m.unlockedGuns.includes(kind);
}

export function milestoneAvailable(m: Meta, stage: number) {
  return MILESTONES.includes(stage) && m.bestStage >= stage && !m.claimedMilestones.includes(stage);
}

export function milestoneReward(stage: number) {
  return { gold: 40 + stage * 4, tickets: stage % 10 === 0 ? 2 : 1, bag: stage % 20 === 0 ? 1 : 0 };
}

export function claimMilestone(m: Meta, stage: number): string | null {
  if (!MILESTONES.includes(stage)) return "没有这个宝箱";
  if (m.bestStage < stage) return "还没达到";
  if (m.claimedMilestones.includes(stage)) return "领过了";
  const reward = milestoneReward(stage);
  m.gold += reward.gold;
  m.tickets += reward.tickets;
  m.nextBag += reward.bag;
  m.claimedMilestones.push(stage);
  syncProgressUnlocks(m);
  return null;
}

export function setAchievementProgress(m: Meta, id: AchievementId, progress: number) {
  const def = ACHIEVEMENTS.find((x) => x.id === id);
  if (!def) return;
  m.achievements[id].progress = Math.min(def.need, Math.max(m.achievements[id].progress, Math.floor(progress)));
  saveMeta(m);
}

export function bumpAchievement(m: Meta, id: AchievementId, amount = 1) {
  setAchievementProgress(m, id, m.achievements[id].progress + amount);
}

export function claimAchievement(m: Meta, id: AchievementId): string | null {
  const def = ACHIEVEMENTS.find((x) => x.id === id);
  if (!def) return "没有这个成就";
  const state = m.achievements[id];
  if (state.claimed) return "领过了";
  if (state.progress < def.need) return "还没完成";
  state.claimed = true;
  m.gold += def.reward;
  saveMeta(m);
  return null;
}

export function ensureDaily(m: Meta) {
  const t = today();
  if (m.questDay !== t) {
    m.questDay = t;
    m.quests = freshQuests();
    m.bonusClaimedDay = "";
  }
  if (m.lastLoginDay !== t) {
    m.streak = m.lastLoginDay === yday(t) ? Math.min(7, (m.streak || 0) + 1) : 1;
    m.lastLoginDay = t;
  }
  saveMeta(m);
}

export function loginRewardAmount(m: Meta) {
  return getConfig().economy.loginRewards[Math.max(0, Math.min(6, m.streak - 1))] ?? 40;
}

export function canClaimLogin(m: Meta) {
  return m.loginClaimedDay !== today();
}

export function claimLogin(m: Meta): string | null {
  ensureDaily(m);
  if (!canClaimLogin(m)) return "今天领过了";
  const n = loginRewardAmount(m);
  m.gold += n;
  m.loginClaimedDay = today();
  saveMeta(m);
  return null;
}

export function bumpQuest(m: Meta, id: QuestId, n = 1) {
  ensureDaily(m);
  const q = m.quests.find((x) => x.id === id);
  if (!q || q.claimed) return;
  q.progress = Math.min(q.need, q.progress + n);
  saveMeta(m);
}

export function claimQuest(m: Meta, id: QuestId): string | null {
  ensureDaily(m);
  const q = m.quests.find((x) => x.id === id);
  if (!q) return "没有这项";
  if (q.claimed) return "领过了";
  if (q.progress < q.need) return "还没完成";
  q.claimed = true;
  m.gold += q.reward;
  saveMeta(m);
  return null;
}

export function allQuestsDone(m: Meta) {
  return m.quests.every((q) => q.progress >= q.need);
}

export function canClaimBonus(m: Meta) {
  return allQuestsDone(m) && m.bonusClaimedDay !== today();
}

export function claimBonus(m: Meta): string | null {
  ensureDaily(m);
  if (!allQuestsDone(m)) return "先做完 3 条";
  if (m.bonusClaimedDay === today()) return "领过了";
  m.bonusClaimedDay = today();
  m.gold += 80;
  saveMeta(m);
  return null;
}

export function talentLevel(m: Meta, id: TalentId) {
  return m.talents[id] ?? 0;
}

export function buyTalent(m: Meta, id: TalentId): string | null {
  const def = TALENTS.find((t) => t.id === id);
  if (!def) return "没有这项";
  const lv = talentLevel(m, id);
  if (lv >= def.max) return "已满级";
  const cost = talentCost(lv);
  if (m.gold < cost) return "金币不够";
  m.gold -= cost;
  m.talents[id] = lv + 1;
  saveMeta(m);
  return null;
}

export function addGold(m: Meta, n: number) {
  m.gold += Math.max(0, Math.floor(n));
  saveMeta(m);
}

export function unlockStage(m: Meta, stage: number) {
  if (stage > m.unlockedStage) m.unlockedStage = stage;
  saveMeta(m);
}

export function markBest(m: Meta, stage: number) {
  if (stage > m.bestStage) {
    m.bestStage = stage;
    saveMeta(m);
  }
}

export function startBagCells(m: Meta) {
  return 9 + talentLevel(m, "bag") * 2;
}

export function startMaxHp(m: Meta) {
  return 100 + talentLevel(m, "hp") * 12;
}

export function startDmgMul(m: Meta) {
  return 1 + talentLevel(m, "dmg") * 0.08;
}

export function startRateMul(m: Meta) {
  return 1 + talentLevel(m, "rate") * 0.06;
}

export function startHeal(m: Meta) {
  return talentLevel(m, "heal") * 8;
}

export function extraMergeChance(m: Meta) {
  return talentLevel(m, "merge") * 0.08;
}

export function buyShop(m: Meta, id: ShopId): string | null {
  const item = SHOP.find((x) => x.id === id);
  if (!item) return "没有这项";
  const cost = shopCost(id);
  if (m.gold < cost) return "金币不够";
  m.gold -= cost;
  if (id === "reroll") m.tickets += 1;
  if (id === "bag") m.nextBag += 1;
  if (id === "potion") m.nextPotion += 1;
  saveMeta(m);
  return null;
}

export function consumeTicket(m: Meta) {
  if (m.tickets <= 0) return false;
  m.tickets -= 1;
  saveMeta(m);
  return true;
}

export function takeNextBag(m: Meta) {
  const n = m.nextBag;
  if (n > 0) {
    m.nextBag = 0;
    saveMeta(m);
  }
  return n * 2;
}

export function takeNextPotion(m: Meta) {
  const n = m.nextPotion;
  if (n > 0) {
    m.nextPotion = 0;
    saveMeta(m);
  }
  return n * 30;
}

export function seeMob(m: Meta, kind: string) {
  if (m.seenMobs.includes(kind)) return;
  m.seenMobs.push(kind);
  saveMeta(m);
}

export function seeGun(m: Meta, kind: string) {
  if (m.seenGuns.includes(kind)) return;
  m.seenGuns.push(kind);
  saveMeta(m);
}

export function markHidden(m: Meta) {
  m.leftAt = nowFn().getTime();
  saveMeta(m);
}

export function resumeSession(m: Meta) {
  const t = nowFn().getTime();
  if (m.leftAt > 0) {
    const ms = Math.max(0, t - m.leftAt);
    if (ms >= OFFLINE_MIN_MS) {
      const cfg = getConfig().economy;
      m.pendingOfflineGold = Math.min(cfg.offlineCap, m.pendingOfflineGold + Math.floor(ms / 60000) * cfg.offlinePerMin);
    }
  }
  m.leftAt = 0;
  saveMeta(m);
}

export function offlineGold(m: Meta) {
  return m.pendingOfflineGold;
}

export function claimOffline(m: Meta): string | null {
  const n = offlineGold(m);
  if (n <= 0) return "还没攒够";
  m.gold += n;
  m.pendingOfflineGold = 0;
  saveMeta(m);
  return null;
}

export function finishTutorial(m: Meta) {
  m.tutorialDone = true;
  saveMeta(m);
}

export function resetTutorial(m: Meta) {
  m.tutorialDone = false;
  saveMeta(m);
}

export function confirmAge(m: Meta) {
  m.ageConfirmed = true;
  saveMeta(m);
}

export function acceptPrivacy(m: Meta) {
  m.privacyAccepted = true;
  saveMeta(m);
}
