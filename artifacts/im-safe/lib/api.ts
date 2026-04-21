import AsyncStorage from "@react-native-async-storage/async-storage";
import { Rating, Review } from "./storage";

const RAW_DOMAIN =
  process.env["EXPO_PUBLIC_DOMAIN"] ??
  process.env["EXPO_PUBLIC_API_DOMAIN"] ??
  "";

export const API_BASE = RAW_DOMAIN
  ? `https://${RAW_DOMAIN.replace(/^https?:\/\//, "")}/api`
  : "/api";

const OUTBOX_KEY = "imsafe.outbox.v1";

type OutboxItem =
  | {
      kind: "review";
      id: string;
      payload: {
        rating: Rating;
        comment: string;
        lat: number;
        lng: number;
        author?: string;
        verified?: boolean;
      };
      queuedAt: number;
    }
  | {
      kind: "sos";
      id: string;
      payload: {
        lat: number;
        lng: number;
        name?: string;
        phone?: string;
        message?: string;
      };
      queuedAt: number;
    }
  | {
      kind: "report";
      id: string;
      reviewId: string;
      queuedAt: number;
    };

export type ServerReview = {
  id: string;
  rating: Rating;
  comment: string;
  lat: number;
  lng: number;
  timestamp: number;
  author?: string;
  verified?: boolean;
  reports?: number;
};

export type ServerAlert = {
  id: string;
  name?: string;
  phone?: string;
  lat: number;
  lng: number;
  timestamp: number;
  message?: string;
};

async function getOutbox(): Promise<OutboxItem[]> {
  const raw = await AsyncStorage.getItem(OUTBOX_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as OutboxItem[];
  } catch {
    return [];
  }
}

async function saveOutbox(items: OutboxItem[]): Promise<void> {
  await AsyncStorage.setItem(OUTBOX_KEY, JSON.stringify(items));
}

async function enqueue(item: OutboxItem): Promise<void> {
  const all = await getOutbox();
  all.push(item);
  await saveOutbox(all);
}

export async function getOutboxCount(): Promise<number> {
  return (await getOutbox()).length;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<Response> {
  const { timeoutMs = 6000, ...rest } = init;
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...rest, signal: controller.signal });
  } finally {
    clearTimeout(t);
  }
}

export async function fetchNearbyReviews(
  lat: number,
  lng: number,
  radius = 1500,
): Promise<ServerReview[]> {
  const url = `${API_BASE}/reviews/nearby?lat=${lat}&lng=${lng}&radius=${radius}`;
  const res = await fetchWithTimeout(url, { timeoutMs: 5000 });
  if (!res.ok) throw new Error(`reviews/nearby ${res.status}`);
  const data = (await res.json()) as { reviews: ServerReview[] };
  return data.reviews ?? [];
}

export async function fetchNearbyAlerts(
  lat: number,
  lng: number,
  radius = 5000,
): Promise<ServerAlert[]> {
  const url = `${API_BASE}/sos-alerts/nearby?lat=${lat}&lng=${lng}&radius=${radius}`;
  const res = await fetchWithTimeout(url, { timeoutMs: 5000 });
  if (!res.ok) throw new Error(`sos/nearby ${res.status}`);
  const data = (await res.json()) as { alerts: ServerAlert[] };
  return data.alerts ?? [];
}

export async function postReview(
  payload: {
    rating: Rating;
    comment: string;
    lat: number;
    lng: number;
    author?: string;
    verified?: boolean;
  },
): Promise<{ ok: boolean; review?: ServerReview; queued?: boolean }> {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      timeoutMs: 5000,
    });
    if (!res.ok) throw new Error(`reviews ${res.status}`);
    const data = (await res.json()) as { review: ServerReview };
    return { ok: true, review: data.review };
  } catch {
    await enqueue({
      kind: "review",
      id: `out_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      payload,
      queuedAt: Date.now(),
    });
    return { ok: false, queued: true };
  }
}

export async function postSosAlert(payload: {
  lat: number;
  lng: number;
  name?: string;
  phone?: string;
  message?: string;
}): Promise<{ ok: boolean; queued?: boolean }> {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/sos-alerts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      timeoutMs: 5000,
    });
    if (!res.ok) throw new Error(`sos ${res.status}`);
    return { ok: true };
  } catch {
    await enqueue({
      kind: "sos",
      id: `out_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      payload,
      queuedAt: Date.now(),
    });
    return { ok: false, queued: true };
  }
}

export async function reportServerReview(
  reviewId: string,
): Promise<{ ok: boolean; queued?: boolean }> {
  try {
    const res = await fetchWithTimeout(
      `${API_BASE}/reviews/${reviewId}/report`,
      { method: "POST", timeoutMs: 5000 },
    );
    if (!res.ok) throw new Error(`report ${res.status}`);
    return { ok: true };
  } catch {
    await enqueue({
      kind: "report",
      id: `out_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      reviewId,
      queuedAt: Date.now(),
    });
    return { ok: false, queued: true };
  }
}

export async function flushOutbox(): Promise<{ flushed: number; remaining: number }> {
  const items = await getOutbox();
  if (items.length === 0) return { flushed: 0, remaining: 0 };
  const remaining: OutboxItem[] = [];
  let flushed = 0;
  for (const item of items) {
    try {
      if (item.kind === "review") {
        const res = await fetchWithTimeout(`${API_BASE}/reviews`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(item.payload),
          timeoutMs: 5000,
        });
        if (!res.ok) throw new Error(String(res.status));
      } else if (item.kind === "sos") {
        const res = await fetchWithTimeout(`${API_BASE}/sos-alerts`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(item.payload),
          timeoutMs: 5000,
        });
        if (!res.ok) throw new Error(String(res.status));
      } else if (item.kind === "report") {
        const res = await fetchWithTimeout(
          `${API_BASE}/reviews/${item.reviewId}/report`,
          { method: "POST", timeoutMs: 5000 },
        );
        if (!res.ok) throw new Error(String(res.status));
      }
      flushed += 1;
    } catch {
      remaining.push(item);
    }
  }
  await saveOutbox(remaining);
  return { flushed, remaining: remaining.length };
}

export function serverReviewToLocal(r: ServerReview): Review {
  return {
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    lat: r.lat,
    lng: r.lng,
    timestamp: r.timestamp,
    author: r.author,
    verified: r.verified,
    reports: r.reports ?? 0,
    source: "community",
  };
}
