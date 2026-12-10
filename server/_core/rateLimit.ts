// In-memory sliding window. One process only, which is enough for a single-instance cabinet site;
// swap for a shared store if the app is ever scaled horizontally.
const hits = new Map<string, number[]>();

/** Returns true when `key` has used up `max` attempts within `windowMs` (and records the attempt otherwise). */
export function throttled(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter(t => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  // Opportunistic cleanup so the map can't grow without bound.
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some(t => now - t < windowMs)) hits.delete(k);
  return false;
}
