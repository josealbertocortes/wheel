import { clamp, daysBetween } from "./utils";

/** Weighted random pick from items with computed weights. */
export function weightedPick(items) {
  const total = items.reduce((s, it) => s + (it.weight > 0 ? it.weight : 0), 0);
  if (total <= 0) return null;

  let r = Math.random() * total;
  for (const it of items) {
    const w = it.weight > 0 ? it.weight : 0;
    if (w === 0) continue;
    r -= w;
    if (r <= 0) return it;
  }
  return items[items.length - 1] ?? null;
}

/**
 * Build candidates after applying advanced weights:
 * - Rating
 * - Recency (prefer not played recently)
 * - Underplayed (prefer less played)
 * - Avoid last N
 *
 * settings is optional; if not provided uses defaults = true.
 */
export function buildCandidates({
  gamesInCategory,
  lastNIds,
  gameStats,
  nowMs,
  settings,
}) {
  const now = nowMs ?? Date.now();
  const cfg = settings ?? {
    weightByRating: true,
    weightByRecency: true,
    weightByUnderplayed: true,
  };

  return gamesInCategory
    .filter((g) => !lastNIds.includes(g.id))
    .map((g) => {
      let w = g.weightBase ?? 1;

      // Rating factor: 1->0.7, 5->1.3
      if (cfg.weightByRating) {
        const r = clamp(g.rating ?? 3, 1, 5);
        const factor = 0.7 + (r - 1) * (0.6 / 4);
        w *= factor;
      }

      // Recency: if long time no play => up; if played yesterday => down
      if (cfg.weightByRecency) {
        const lp = gameStats.lastPlayed.get(g.id);
        const days = lp ? daysBetween(now, lp) : 999;
        const factor = clamp(0.6 + Math.log10(days + 1) * 0.55, 0.5, 1.45);
        w *= factor;
      }

      // Underplayed: 0 plays => 1.3, more plays => lower
      if (cfg.weightByUnderplayed) {
        const c = gameStats.counts.get(g.id) ?? 0;
        const factor = clamp(1.3 - Math.log10(c + 1) * 0.55, 0.65, 1.35);
        w *= factor;
      }

      w = Math.max(0.05, w);

      return { id: g.id, name: g.name, weight: w, game: g };
    });
}
