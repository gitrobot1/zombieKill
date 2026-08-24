import { describe, expect, it } from "vitest";
import { BALANCE_STAGES, buildBalanceReports, reportWarnings } from "../src/balance";

describe("balance curve", () => {
  const reports = buildBalanceReports();

  it("covers key stages", () => {
    expect(reports.map((r) => r.stage)).toEqual(BALANCE_STAGES);
  });

  it("all values are finite and bounded", () => {
    for (const r of reports) {
      expect(r.totalMobs).toBeGreaterThan(0);
      expect(r.peakWaveMobs).toBeLessThanOrEqual(80);
      expect(r.walkerHp).toBeGreaterThan(0);
      expect(r.projectedDps).toBeGreaterThan(0);
      expect(r.estimatedSeconds).toBeGreaterThan(0);
      expect(r.estimatedSeconds).toBeLessThanOrEqual(300);
      expect(Number.isFinite(r.projectedIncomingDamage)).toBe(true);
    }
  });

  it("difficulty grows across milestone samples", () => {
    for (let i = 1; i < reports.length; i++) {
      expect(reports[i].estimatedTotalHp).toBeGreaterThanOrEqual(reports[i - 1].estimatedTotalHp);
    }
  });

  it("early stages follow onboarding targets", () => {
    const s1 = reports.find((r) => r.stage === 1)!;
    const s3 = reports.find((r) => r.stage === 3)!;
    expect(s1.estimatedSeconds).toBeLessThanOrEqual(60);
    expect(s1.projectedIncomingDamage).toBeLessThan(s1.projectedPlayerHp);
    expect(s3.projectedIncomingDamage).toBeLessThan(s3.projectedPlayerHp);
  });

  it("has no gate warnings", () => {
    expect(reportWarnings(reports)).toEqual([]);
  });
});
