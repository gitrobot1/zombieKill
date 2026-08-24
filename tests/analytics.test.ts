import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearTrackedEvents, getTrackedEvents, onTrack, setAnalyticsEnabled, track } from "../src/analytics";

beforeEach(() => {
  clearTrackedEvents();
  setAnalyticsEnabled(true);
});

describe("analytics", () => {
  it("stores and publishes events", () => {
    const listener = vi.fn();
    const off = onTrack(listener);
    track("stage_start", { stage: 3 });
    expect(getTrackedEvents()).toHaveLength(1);
    expect(getTrackedEvents()[0]).toMatchObject({ name: "stage_start", payload: { stage: 3 } });
    expect(listener).toHaveBeenCalledOnce();
    off();
  });

  it("can be disabled and caps history", () => {
    setAnalyticsEnabled(false);
    track("hidden");
    expect(getTrackedEvents()).toHaveLength(0);
    setAnalyticsEnabled(true);
    for (let i = 0; i < 305; i++) track("tick", { i });
    expect(getTrackedEvents()).toHaveLength(300);
    expect(getTrackedEvents()[0].payload.i).toBe(5);
  });
});
