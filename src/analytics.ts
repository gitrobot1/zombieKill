export interface AnalyticsEvent {
  name: string;
  at: number;
  payload: Record<string, string | number | boolean | null>;
}

type Listener = (event: AnalyticsEvent) => void;

const events: AnalyticsEvent[] = [];
const listeners = new Set<Listener>();
let enabled = true;

export function setAnalyticsEnabled(value: boolean) {
  enabled = value;
}

export function track(name: string, payload: AnalyticsEvent["payload"] = {}) {
  if (!enabled) return;
  const event: AnalyticsEvent = { name, at: Date.now(), payload };
  events.push(event);
  if (events.length > 300) events.shift();
  for (const listener of listeners) listener(event);
  const inVitest = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.VITEST;
  if (typeof console !== "undefined" && import.meta.env?.DEV && !inVitest) console.debug("[track]", name, payload);
}

export function getTrackedEvents() {
  return [...events];
}

export function clearTrackedEvents() {
  events.length = 0;
}

export function onTrack(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
