import type { AdAction, AdPolicy } from "./types";

export function createAdPolicy(): AdPolicy {
  return { busy: null, rerollWave: 0, reviveUsed: false, doubleUsed: false, skipUsed: false };
}

export function beginAd(policy: AdPolicy, action: AdAction) {
  if (policy.busy) return false;
  policy.busy = action;
  return true;
}

export function endAd(policy: AdPolicy, action: AdAction, success: boolean, wave: number) {
  if (policy.busy !== action) return;
  policy.busy = null;
  if (!success) return;
  if (action === "reroll") policy.rerollWave = wave;
  if (action === "revive") policy.reviveUsed = true;
  if (action === "double") policy.doubleUsed = true;
  if (action === "skip") policy.skipUsed = true;
}

export function canUseAd(policy: AdPolicy, action: AdAction, wave: number) {
  if (policy.busy) return false;
  if (action === "reroll") return policy.rerollWave !== wave;
  if (action === "revive") return !policy.reviveUsed;
  if (action === "double") return !policy.doubleUsed;
  return !policy.skipUsed;
}
