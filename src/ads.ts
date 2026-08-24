import { platform } from "./platform/index";
import { track } from "./analytics";
import type { AdAction } from "./types";

let rewarded = () => platform.watchRewarded();

export function setRewardedForTests(fn: (() => Promise<boolean>) | null) {
  rewarded = fn ?? (() => platform.watchRewarded());
}

export async function watchRewarded(action: AdAction) {
  track("ad_show", { action, platform: platform.id });
  const ok = await rewarded();
  track(ok ? "ad_success" : "ad_fail", { action, platform: platform.id });
  return ok;
}
