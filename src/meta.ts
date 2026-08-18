import { talentCost } from "./economy";
import { loadRaw, saveRaw } from "./platform";

export type TalentId = "bag" | "hp" | "dmg" | "rate" | "heal" | "merge";
export type QuestId = "clear" | "kills" | "merges";

export interface Quest {
  id: QuestId;
  name: string;
  need: number;
  progress: number;
  reward: number;
  claimed: boolean;
}

export interface Meta {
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
}

export const TALENTS: { id: TalentId; name: string; max: number; desc: (lv: number) => string }[] = [
  { id: "bag", name: "初始格子", max: 6, desc: (lv) => `开局格子 +${lv * 2}` },
  { id: "hp", name: "体质", max: 8, desc: (lv) => `生命 +${lv * 12}` },
  { id: "dmg", name: "火力", max: 8, desc: (lv) => `伤害 +${lv * 8}%` },
  { id: "rate", name: "射速", max: 6, desc: (lv) => `射速 +${lv * 6}%` },
  { id: "heal", name: "急救", max: 5, desc: (lv) => `开战额外回血 ${lv * 8}` },
  { id: "merge", name: "巧手", max: 5, desc: (lv) => `合成 ${lv * 8}% 再升一级` },
];

export const LOGIN_REWARD = [40, 60, 80, 80, 120, 150, 200];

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
  gold: 0,
  unlockedStage: 1,
  bestStage: 1,
  talents: { bag: 0, hp: 0, dmg: 0, rate: 0, heal: 0, merge: 0 },
  lastLoginDay: "",
  streak: 0,
  loginClaimedDay: "",
  questDay: "",
  quests: freshQuests(),
  bonusClaimedDay: "",
  showDmg: true,
});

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
    return {
      ...base,
      gold: Math.max(0, Math.floor(p.gold ?? 0)),
      unlockedStage: Math.max(1, p.unlockedStage ?? 1),
      bestStage: Math.max(1, p.bestStage ?? p.unlockedStage ?? 1),
      talents: { ...base.talents, ...(p.talents ?? {}) },
      lastLoginDay: p.lastLoginDay ?? "",
      streak: p.streak ?? 0,
      loginClaimedDay: p.loginClaimedDay ?? "",
      questDay: p.questDay ?? "",
      quests: p.quests?.length === 3 ? p.quests : freshQuests(),
      bonusClaimedDay: p.bonusClaimedDay ?? "",
      showDmg: p.showDmg !== false,
    };
  } catch {
    return base;
  }
}

export function saveMeta(m: Meta) {
  saveRaw(JSON.stringify(m));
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
  return LOGIN_REWARD[Math.max(0, Math.min(6, m.streak - 1))] ?? 40;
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
  if (stage > m.bestStage) m.bestStage = stage;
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
