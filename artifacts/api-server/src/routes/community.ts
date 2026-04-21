import { Router, type IRouter } from "express";
import {
  addAlert,
  addReview,
  ensureSeedFor,
  nearbyAlerts,
  nearbyReviews,
  reportReview,
} from "../lib/community-store";

const router: IRouter = Router();

function parseCoord(v: unknown, fallback: number | null = null): number | null {
  if (typeof v === "string") {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }
  if (typeof v === "number" && Number.isFinite(v)) return v;
  return fallback;
}

router.get("/reviews/nearby", (req, res): void => {
  const lat = parseCoord(req.query["lat"]);
  const lng = parseCoord(req.query["lng"]);
  const radius = parseCoord(req.query["radius"], 1500) ?? 1500;
  if (lat === null || lng === null) {
    res.status(400).json({ error: "lat and lng required" });
    return;
  }
  ensureSeedFor(lat, lng);
  res.json({ reviews: nearbyReviews(lat, lng, radius) });
});

router.post("/reviews", (req, res): void => {
  const body = req.body ?? {};
  const lat = parseCoord(body.lat);
  const lng = parseCoord(body.lng);
  const rating = body.rating;
  const comment = typeof body.comment === "string" ? body.comment.trim() : "";
  if (lat === null || lng === null) {
    res.status(400).json({ error: "lat and lng required" });
    return;
  }
  if (rating !== "safe" && rating !== "moderate" && rating !== "unsafe") {
    res.status(400).json({ error: "invalid rating" });
    return;
  }
  if (!comment) {
    res.status(400).json({ error: "comment required" });
    return;
  }
  const review = addReview({
    rating,
    comment,
    lat,
    lng,
    author: typeof body.author === "string" ? body.author : undefined,
    verified: Boolean(body.verified),
  });
  res.json({ review });
});

router.post("/reviews/:id/report", (req, res): void => {
  const id = req.params["id"];
  if (!id) {
    res.status(400).json({ error: "id required" });
    return;
  }
  const r = reportReview(id);
  if (!r) {
    res.status(404).json({ error: "not found" });
    return;
  }
  res.json({ review: r });
});

router.get("/sos-alerts/nearby", (req, res): void => {
  const lat = parseCoord(req.query["lat"]);
  const lng = parseCoord(req.query["lng"]);
  const radius = parseCoord(req.query["radius"], 5000) ?? 5000;
  if (lat === null || lng === null) {
    res.status(400).json({ error: "lat and lng required" });
    return;
  }
  res.json({ alerts: nearbyAlerts(lat, lng, radius) });
});

router.post("/sos-alerts", (req, res): void => {
  const body = req.body ?? {};
  const lat = parseCoord(body.lat);
  const lng = parseCoord(body.lng);
  if (lat === null || lng === null) {
    res.status(400).json({ error: "lat and lng required" });
    return;
  }
  const alert = addAlert({
    lat,
    lng,
    name: typeof body.name === "string" ? body.name : undefined,
    phone: typeof body.phone === "string" ? body.phone : undefined,
    message: typeof body.message === "string" ? body.message : undefined,
  });
  res.json({ alert });
});

export default router;
