import { randomUUID } from "crypto";

export type Rating = "safe" | "moderate" | "unsafe";

export type Review = {
  id: string;
  rating: Rating;
  comment: string;
  lat: number;
  lng: number;
  timestamp: number;
  author?: string;
  verified?: boolean;
  reports: number;
};

export type SosAlert = {
  id: string;
  name?: string;
  phone?: string;
  lat: number;
  lng: number;
  timestamp: number;
  message?: string;
};

const REVIEWS: Review[] = [];
const ALERTS: SosAlert[] = [];

function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

const SEED_TEMPLATES: { rating: Rating; comment: string; author: string }[] = [
  { rating: "safe", comment: "Well-lit street, lots of foot traffic at night.", author: "Maya" },
  { rating: "safe", comment: "Cafe staff are kind, comfortable waiting alone.", author: "Lila" },
  { rating: "moderate", comment: "Quiet at night, would not walk alone past 10pm.", author: "Priya" },
  { rating: "unsafe", comment: "Got followed last week. Avoid this alley after dark.", author: "Anonymous" },
  { rating: "safe", comment: "Police patrol regularly. Felt very safe.", author: "Sara" },
  { rating: "moderate", comment: "Streetlights flickering. Generally okay during daytime.", author: "Anonymous" },
  { rating: "unsafe", comment: "Catcalling happens often near this corner.", author: "Anonymous" },
  { rating: "safe", comment: "Great busy area, lots of shops open late.", author: "Riya" },
  { rating: "moderate", comment: "Construction blocking sight lines, take a detour.", author: "Anonymous" },
  { rating: "safe", comment: "Friendly neighborhood, neighbors look out.", author: "Anika" },
];

export function ensureSeedFor(lat: number, lng: number): void {
  const has = REVIEWS.some(
    (r) => haversineMeters(lat, lng, r.lat, r.lng) < 1500,
  );
  if (has) return;
  const now = Date.now();
  for (let i = 0; i < SEED_TEMPLATES.length; i++) {
    const t = SEED_TEMPLATES[i]!;
    const angle = (i / SEED_TEMPLATES.length) * Math.PI * 2;
    const r = 0.003 + Math.random() * 0.006;
    REVIEWS.push({
      id: randomUUID(),
      rating: t.rating,
      comment: t.comment,
      lat: lat + Math.cos(angle) * r,
      lng: lng + Math.sin(angle) * r * 1.3,
      timestamp: now - Math.floor(Math.random() * 1000 * 60 * 60 * 24 * 5),
      author: t.author,
      verified: Math.random() > 0.4,
      reports: 0,
    });
  }
}

export function nearbyReviews(
  lat: number,
  lng: number,
  radius: number,
): Review[] {
  return REVIEWS.filter(
    (r) =>
      r.reports < 3 && haversineMeters(lat, lng, r.lat, r.lng) <= radius,
  ).sort((a, b) => b.timestamp - a.timestamp);
}

export function addReview(input: {
  rating: Rating;
  comment: string;
  lat: number;
  lng: number;
  author?: string;
  verified?: boolean;
}): Review {
  const created: Review = {
    id: randomUUID(),
    rating: input.rating,
    comment: input.comment,
    lat: input.lat,
    lng: input.lng,
    author: input.author,
    verified: input.verified ?? false,
    reports: 0,
    timestamp: Date.now(),
  };
  REVIEWS.unshift(created);
  return created;
}

export function reportReview(id: string): Review | null {
  const r = REVIEWS.find((x) => x.id === id);
  if (!r) return null;
  r.reports += 1;
  return r;
}

export function nearbyAlerts(
  lat: number,
  lng: number,
  radius: number,
): SosAlert[] {
  const cutoff = Date.now() - 1000 * 60 * 60 * 24;
  return ALERTS.filter(
    (a) =>
      a.timestamp >= cutoff &&
      haversineMeters(lat, lng, a.lat, a.lng) <= radius,
  ).sort((a, b) => b.timestamp - a.timestamp);
}

export function addAlert(input: {
  name?: string;
  phone?: string;
  lat: number;
  lng: number;
  message?: string;
}): SosAlert {
  const created: SosAlert = {
    id: randomUUID(),
    name: input.name,
    phone: input.phone,
    lat: input.lat,
    lng: input.lng,
    message: input.message,
    timestamp: Date.now(),
  };
  ALERTS.unshift(created);
  if (ALERTS.length > 500) ALERTS.length = 500;
  return created;
}
