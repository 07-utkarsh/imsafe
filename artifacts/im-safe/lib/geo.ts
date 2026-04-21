export function distanceMeters(
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number,
): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const lat1 = toRad(aLat);
  const lat2 = toRad(bLat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function timeAgo(ts: number): string {
  const diff = Math.max(0, Date.now() - ts);
  const s = Math.floor(diff / 1000);
  if (s < 45) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} d ago`;
  const w = Math.floor(d / 7);
  if (w < 5) return `${w} wk ago`;
  const mo = Math.floor(d / 30);
  return `${mo} mo ago`;
}

export type SafetyScore = {
  label: "Mostly Safe" | "Mixed" | "Caution Advised" | "Quiet Area";
  rating: "safe" | "moderate" | "unsafe" | "neutral";
};

export function aggregateSafety(
  reviews: { rating: "safe" | "moderate" | "unsafe" }[],
): SafetyScore {
  if (reviews.length === 0) return { label: "Quiet Area", rating: "neutral" };
  let score = 0;
  for (const r of reviews) {
    if (r.rating === "safe") score += 1;
    else if (r.rating === "moderate") score -= 0.25;
    else score -= 1;
  }
  const avg = score / reviews.length;
  if (avg >= 0.4) return { label: "Mostly Safe", rating: "safe" };
  if (avg <= -0.3) return { label: "Caution Advised", rating: "unsafe" };
  return { label: "Mixed", rating: "moderate" };
}
