export const uid = () => Math.random().toString(36).slice(2, 10);

export function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

export function daysBetween(aMs, bMs) {
  const d = Math.abs(aMs - bMs);
  return d / (1000 * 60 * 60 * 24);
}

export function formatDate(ms) {
  const d = new Date(ms);
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
