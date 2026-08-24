import { platform } from "./platform/index";
import { track } from "./analytics";
import type { AdAction } from "./types";

export async function watchRewarded(action: AdAction) {
  track("ad_show", { action, platform: platform.id });
  const ok = await platform.watchRewarded();
  track(ok ? "ad_success" : "ad_fail", { action, platform: platform.id });
  return ok;
}
