import { DEFS, levelMul, makeStage, waveZombieCount, zombieDmg, zombieHp, zombieSpeed } from "./data";
import { clearGold, talentCost } from "./economy";
import type { EquipKind, ZombieKind } from "./types";

export const BALANCE_STAGES = [1, 3, 5, 15, 30, 60, 100, 300, 500, 1000];

export interface BalanceReport {
  stage: number;
  waves: number;
  affix: string;
  roster: string;
  totalMobs: number;
  peakWaveMobs: number;
  walkerHp: number;
  bossHp: number;
  maxSpeed: number;
  maxDamage: number;
  estimatedTotalHp: number;
  projectedDps: number;
  estimatedSeconds: number;
  projectedPlayerHp: number;
  projectedIncomingDamage: number;
  rewardGold: number;
  nextTalentCost: number;
  rewardToTalent: number;
  suggestedWeaponLevel: number;
}

const BUILD: EquipKind[] = ["pistol", "smg", "shotgun", "rifle", "frost", "bomb", "laser", "smg"];

function avg(values: number[]) {
  return values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
}

export function suggestedWeaponLevel(stage: number) {
  return Math.min(8, 1 + Math.floor(Math.log2(Math.max(1, stage)) / 1.8));
}

export function projectedPlayerDps(stage: number) {
  const weaponCount = Math.min(BUILD.length, 3 + Math.floor(stage / 25));
  const level = suggestedWeaponLevel(stage);
  const talent = 1 + Math.min(8, Math.floor(stage / 30)) * 0.08;
  const adjacency = 1 + Math.min(0.3, Math.floor(stage / 60) * 0.05);
  return BUILD.slice(0, weaponCount).reduce((sum, kind) => sum + DEFS[kind].dps * levelMul(level), 0) * talent * adjacency;
}

function waveHealth(stage: number, wave: number) {
  const st = makeStage(stage);
  const normalRoster = st.roster.filter((kind) => kind !== "boss");
  const count = waveZombieCount(stage, wave);
  const bossWave = wave === st.waves && st.roster.includes("boss");
  const normalCount = Math.max(0, count - (bossWave ? 1 : 0));
  const normalHp = avg(normalRoster.map((kind) => zombieHp(stage, wave, kind)));
  return normalCount * normalHp + (bossWave ? zombieHp(stage, wave, "boss") : 0);
}

function incomingDamage(stage: number) {
  const st = makeStage(stage);
  const roster = st.roster.filter((kind) => kind !== "boss");
  const wave = st.waves;
  const travel = avg(roster.map((kind) => 340 / Math.max(1, zombieSpeed(stage, wave, kind))));
  const dps = projectedPlayerDps(stage);
  const waveHp = waveHealth(stage, wave);
  const clearTime = waveHp / Math.max(1, dps);
  const spawnDuration = waveZombieCount(stage, wave) * Math.max(0.18, 0.62 - wave * 0.035);
  const pressure = Math.max(0, clearTime - spawnDuration - travel);
  const attackers = Math.min(8, Math.max(0, Math.floor(pressure / 1.5)));
  return attackers * avg(roster.map((kind) => zombieDmg(stage, wave, kind))) * Math.min(4, pressure);
}

export function buildBalanceReport(stage: number): BalanceReport {
  const st = makeStage(stage);
  const roster = st.roster.filter((kind) => kind !== "boss");
  const counts = Array.from({ length: st.waves }, (_, i) => waveZombieCount(stage, i + 1));
  const totalMobs = counts.reduce((a, b) => a + b, 0);
  const estimatedTotalHp = Array.from({ length: st.waves }, (_, i) => waveHealth(stage, i + 1)).reduce((a, b) => a + b, 0);
  const projectedDps = projectedPlayerDps(stage);
  const kills = totalMobs;
  const rewardGold = clearGold(stage, st.waves, kills);
  const talentLevel = Math.min(7, Math.floor(stage / 30));
  const nextTalentCost = talentCost(talentLevel);
  return {
    stage,
    waves: st.waves,
    affix: st.affix,
    roster: st.roster.join("/"),
    totalMobs,
    peakWaveMobs: Math.max(...counts),
    walkerHp: Math.round(zombieHp(stage, st.waves, "walker")),
    bossHp: st.roster.includes("boss") ? Math.round(zombieHp(stage, st.waves, "boss")) : 0,
    maxSpeed: Math.round(Math.max(...roster.map((kind) => zombieSpeed(stage, st.waves, kind)))),
    maxDamage: Math.round(Math.max(...st.roster.map((kind) => zombieDmg(stage, st.waves, kind)))),
    estimatedTotalHp: Math.round(estimatedTotalHp),
    projectedDps: Math.round(projectedDps),
    estimatedSeconds: Math.round(estimatedTotalHp / Math.max(1, projectedDps)),
    projectedPlayerHp: 100 + Math.min(8, Math.floor(stage / 30)) * 12,
    projectedIncomingDamage: Math.round(incomingDamage(stage)),
    rewardGold,
    nextTalentCost,
    rewardToTalent: Number((rewardGold / nextTalentCost).toFixed(2)),
    suggestedWeaponLevel: suggestedWeaponLevel(stage),
  };
}

export function buildBalanceReports(stages = BALANCE_STAGES) {
  return stages.map(buildBalanceReport);
}

export function reportWarnings(reports: BalanceReport[]) {
  const warnings: string[] = [];
  for (const report of reports) {
    if (report.peakWaveMobs > 80) warnings.push(`第 ${report.stage} 关单波怪量超过 80`);
    if (report.estimatedSeconds > 300) warnings.push(`第 ${report.stage} 关预计超过 5 分钟`);
    if (report.rewardToTalent < 0.25) warnings.push(`第 ${report.stage} 关金币成长过慢`);
    if (!Number.isFinite(report.estimatedTotalHp + report.projectedDps + report.projectedIncomingDamage)) warnings.push(`第 ${report.stage} 关存在非法数值`);
  }
  return warnings;
}

export function rosterKinds(report: BalanceReport): ZombieKind[] {
  return report.roster.split("/").filter(Boolean) as ZombieKind[];
}
