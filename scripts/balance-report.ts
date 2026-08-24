import { buildBalanceReports, reportWarnings } from "../src/balance";

const reports = buildBalanceReports();

console.table(reports.map((r) => ({
  关卡: r.stage,
  波数: r.waves,
  词缀: r.affix,
  总怪量: r.totalMobs,
  峰值怪量: r.peakWaveMobs,
  普通怪HP: r.walkerHp,
  BossHP: r.bossHp,
  建议武器等级: r.suggestedWeaponLevel,
  估算DPS: r.projectedDps,
  估算秒数: r.estimatedSeconds,
  预计承伤: r.projectedIncomingDamage,
  过关金币: r.rewardGold,
  金币天赋比: r.rewardToTalent,
})));

const warnings = reportWarnings(reports);
if (warnings.length) {
  console.warn("\n平衡警告：");
  for (const warning of warnings) console.warn(`- ${warning}`);
} else {
  console.log("\n关键关卡曲线未发现门禁警告。");
}
