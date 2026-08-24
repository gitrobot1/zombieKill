import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_CONFIG, applyConfig, getConfig, resetConfig } from "../src/config";

afterEach(resetConfig);

describe("config", () => {
  it("uses defaults", () => {
    expect(getConfig()).toEqual(DEFAULT_CONFIG);
  });

  it("applies safe partial overrides", () => {
    const cfg = applyConfig({
      economy: { shop: { reroll: 33 }, offlineCap: 999 },
      ads: { fakeDelayMs: -5, allowSkipWaveFromStage: 8 },
      offers: { mergeWeight: 5 },
    });
    expect(cfg.economy.shop.reroll).toBe(33);
    expect(cfg.economy.shop.bag).toBe(DEFAULT_CONFIG.economy.shop.bag);
    expect(cfg.economy.offlineCap).toBe(999);
    expect(cfg.ads.fakeDelayMs).toBe(0);
    expect(cfg.ads.allowSkipWaveFromStage).toBe(8);
    expect(cfg.offers.mergeWeight).toBe(5);
  });

  it("rejects invalid types and clones output", () => {
    const cfg = applyConfig({ economy: { offlinePerMin: "bad", loginRewards: [1] } });
    expect(cfg.economy.offlinePerMin).toBe(DEFAULT_CONFIG.economy.offlinePerMin);
    expect(cfg.economy.loginRewards).toHaveLength(7);
    cfg.economy.shop.bag = 1;
    expect(getConfig().economy.shop.bag).toBe(DEFAULT_CONFIG.economy.shop.bag);
  });
});
