export interface GameConfig {
  economy: {
    loginRewards: number[];
    offlinePerMin: number;
    offlineCap: number;
    shop: { reroll: number; bag: number; potion: number };
  };
  ads: {
    fakeDelayMs: number;
    allowSkipWaveFromStage: number;
  };
  offers: {
    recentPenalty: number;
    mergeWeight: number;
    lowSpaceUtilityWeight: number;
  };
}

export const DEFAULT_CONFIG: GameConfig = {
  economy: {
    loginRewards: [40, 60, 80, 80, 120, 150, 200],
    offlinePerMin: 2,
    offlineCap: 240,
    shop: { reroll: 80, bag: 120, potion: 70 },
  },
  ads: {
    fakeDelayMs: 900,
    allowSkipWaveFromStage: 4,
  },
  offers: {
    recentPenalty: 0.28,
    mergeWeight: 3,
    lowSpaceUtilityWeight: 2,
  },
};

let config: GameConfig = structuredCloneSafe(DEFAULT_CONFIG);

function structuredCloneSafe<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function finite(v: unknown, fallback: number, min: number, max: number) {
  return typeof v === "number" && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
}

export function applyConfig(input: unknown) {
  const src = input && typeof input === "object" ? input as Partial<GameConfig> : {};
  const economy = src.economy ?? {} as Partial<GameConfig["economy"]>;
  const ads = src.ads ?? {} as Partial<GameConfig["ads"]>;
  const offers = src.offers ?? {} as Partial<GameConfig["offers"]>;
  const shop = economy.shop ?? {} as Partial<GameConfig["economy"]["shop"]>;
  const rewards = Array.isArray(economy.loginRewards)
    ? economy.loginRewards.slice(0, 7).map((v, i) => finite(v, DEFAULT_CONFIG.economy.loginRewards[i] ?? 40, 0, 10000))
    : [...DEFAULT_CONFIG.economy.loginRewards];
  while (rewards.length < 7) rewards.push(DEFAULT_CONFIG.economy.loginRewards[rewards.length]);
  config = {
    economy: {
      loginRewards: rewards,
      offlinePerMin: finite(economy.offlinePerMin, DEFAULT_CONFIG.economy.offlinePerMin, 0, 100),
      offlineCap: finite(economy.offlineCap, DEFAULT_CONFIG.economy.offlineCap, 0, 100000),
      shop: {
        reroll: finite(shop.reroll, DEFAULT_CONFIG.economy.shop.reroll, 0, 100000),
        bag: finite(shop.bag, DEFAULT_CONFIG.economy.shop.bag, 0, 100000),
        potion: finite(shop.potion, DEFAULT_CONFIG.economy.shop.potion, 0, 100000),
      },
    },
    ads: {
      fakeDelayMs: finite(ads.fakeDelayMs, DEFAULT_CONFIG.ads.fakeDelayMs, 0, 10000),
      allowSkipWaveFromStage: finite(ads.allowSkipWaveFromStage, DEFAULT_CONFIG.ads.allowSkipWaveFromStage, 1, 1000),
    },
    offers: {
      recentPenalty: finite(offers.recentPenalty, DEFAULT_CONFIG.offers.recentPenalty, 0, 1),
      mergeWeight: finite(offers.mergeWeight, DEFAULT_CONFIG.offers.mergeWeight, 0, 20),
      lowSpaceUtilityWeight: finite(offers.lowSpaceUtilityWeight, DEFAULT_CONFIG.offers.lowSpaceUtilityWeight, 0, 20),
    },
  };
  return getConfig();
}

export function getConfig() {
  return structuredCloneSafe(config);
}

export function resetConfig() {
  config = structuredCloneSafe(DEFAULT_CONFIG);
}
