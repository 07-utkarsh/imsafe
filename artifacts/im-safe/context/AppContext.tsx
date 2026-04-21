import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState, Platform } from "react-native";
import {
  Contact,
  DEFAULT_PROFILE,
  Profile,
  Review,
  addReview as storageAddReview,
  getContacts,
  getProfile,
  getReviews,
  saveContacts,
  saveProfile,
  saveReviews,
  seedNearby,
  uid,
} from "@/lib/storage";
import {
  ServerAlert,
  fetchNearbyAlerts,
  fetchNearbyReviews,
  flushOutbox,
  getOutboxCount,
  postReview,
  postSosAlert,
  reportServerReview,
  serverReviewToLocal,
} from "@/lib/api";

type AppContextValue = {
  hydrated: boolean;
  reviews: Review[];
  communityAlerts: ServerAlert[];
  contacts: Contact[];
  profile: Profile;
  online: boolean;
  pendingOutbox: number;
  addReview: (r: Omit<Review, "id" | "timestamp">) => Promise<Review>;
  reportReview: (id: string) => Promise<void>;
  addContact: (c: Omit<Contact, "id">) => Promise<void>;
  updateContact: (c: Contact) => Promise<void>;
  removeContact: (id: string) => Promise<void>;
  setPrimaryContact: (id: string) => Promise<void>;
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
  signOut: () => Promise<void>;
  seedIfNeeded: (lat: number, lng: number) => Promise<void>;
  refreshCommunity: (lat: number, lng: number) => Promise<void>;
  broadcastCommunityAlert: (
    coords: { lat: number; lng: number },
    message?: string,
  ) => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [communityAlerts, setCommunityAlerts] = useState<ServerAlert[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [online, setOnline] = useState(true);
  const [pendingOutbox, setPendingOutbox] = useState(0);
  const reportedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [r, c, p, ob] = await Promise.all([
        getReviews(),
        getContacts(),
        getProfile(),
        getOutboxCount(),
      ]);
      if (cancelled) return;
      setReviews(r);
      setContacts(c);
      setProfile(p);
      setPendingOutbox(ob);
      setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Network status + auto flush outbox
  useEffect(() => {
    let unsubscribe: (() => void) | null = null;
    let cancelled = false;
    (async () => {
      try {
        const NetInfo = (await import("@react-native-community/netinfo"))
          .default;
        unsubscribe = NetInfo.addEventListener((state) => {
          if (cancelled) return;
          const isOnline = !!state.isConnected && state.isInternetReachable !== false;
          setOnline(isOnline);
          if (isOnline) {
            void flushOutbox().then(({ remaining }) =>
              setPendingOutbox(remaining),
            );
          }
        });
      } catch {
        // fall back to AppState
      }
    })();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") {
        void flushOutbox().then(({ remaining }) => setPendingOutbox(remaining));
      }
    });
    return () => {
      cancelled = true;
      unsubscribe?.();
      sub.remove();
    };
  }, []);

  const refreshCommunity = useCallback(
    async (lat: number, lng: number) => {
      try {
        const [serverReviews, alerts] = await Promise.all([
          fetchNearbyReviews(lat, lng, 1500),
          fetchNearbyAlerts(lat, lng, 5000),
        ]);
        setOnline(true);
        // Merge: keep local-only reviews, replace community ones
        setReviews((prev) => {
          const localOnly = prev.filter((r) => r.source !== "community");
          const merged = [
            ...serverReviews
              .filter((r) => !reportedIdsRef.current.has(r.id))
              .map(serverReviewToLocal),
            ...localOnly,
          ];
          // Dedupe by id
          const seen = new Set<string>();
          const out: Review[] = [];
          for (const r of merged) {
            if (seen.has(r.id)) continue;
            seen.add(r.id);
            out.push(r);
          }
          void saveReviews(out);
          return out;
        });
        setCommunityAlerts(alerts);
      } catch {
        setOnline(false);
      }
    },
    [],
  );

  const addReview = useCallback(
    async (r: Omit<Review, "id" | "timestamp">) => {
      const created = await storageAddReview({ ...r, source: "local" });
      setReviews((prev) => [created, ...prev]);
      // Try to publish to backend (with offline queue fallback)
      const result = await postReview({
        rating: r.rating,
        comment: r.comment,
        lat: r.lat,
        lng: r.lng,
        author: r.author,
        verified: !!profile.signedIn,
      });
      if (result.queued) {
        const c = await getOutboxCount();
        setPendingOutbox(c);
        setOnline(false);
      } else {
        setOnline(true);
      }
      return created;
    },
    [profile.signedIn],
  );

  const reportReview = useCallback(async (id: string) => {
    reportedIdsRef.current.add(id);
    setReviews((prev) => prev.filter((r) => r.id !== id));
    const result = await reportServerReview(id);
    if (result.queued) {
      const c = await getOutboxCount();
      setPendingOutbox(c);
    }
  }, []);

  const persistContacts = useCallback(async (next: Contact[]) => {
    setContacts(next);
    await saveContacts(next);
  }, []);

  const addContact = useCallback(
    async (c: Omit<Contact, "id">) => {
      const next = [...contacts, { ...c, id: uid() }];
      if (next.length === 1) next[0]!.isPrimary = true;
      await persistContacts(next);
    },
    [contacts, persistContacts],
  );

  const updateContact = useCallback(
    async (c: Contact) => {
      const next = contacts.map((x) => (x.id === c.id ? c : x));
      await persistContacts(next);
    },
    [contacts, persistContacts],
  );

  const removeContact = useCallback(
    async (id: string) => {
      const filtered = contacts.filter((c) => c.id !== id);
      if (filtered.length > 0 && !filtered.some((c) => c.isPrimary)) {
        filtered[0]!.isPrimary = true;
      }
      await persistContacts(filtered);
    },
    [contacts, persistContacts],
  );

  const setPrimaryContact = useCallback(
    async (id: string) => {
      const next = contacts.map((c) => ({ ...c, isPrimary: c.id === id }));
      await persistContacts(next);
    },
    [contacts, persistContacts],
  );

  const updateProfile = useCallback(
    async (patch: Partial<Profile>) => {
      const next = { ...profile, ...patch };
      setProfile(next);
      await saveProfile(next);
    },
    [profile],
  );

  const signOut = useCallback(async () => {
    const next: Profile = { ...profile, signedIn: false };
    setProfile(next);
    await saveProfile(next);
  }, [profile]);

  const seedIfNeeded = useCallback(async (lat: number, lng: number) => {
    const seeded = await seedNearby(lat, lng);
    setReviews((prev) => (prev.length === 0 ? seeded : prev));
  }, []);

  const broadcastCommunityAlert = useCallback(
    async (coords: { lat: number; lng: number }, message?: string) => {
      if (!profile.shareWithCommunity) return;
      const result = await postSosAlert({
        lat: coords.lat,
        lng: coords.lng,
        name: profile.name,
        phone: profile.phone,
        message,
      });
      if (result.queued) {
        const c = await getOutboxCount();
        setPendingOutbox(c);
      }
    },
    [profile.shareWithCommunity, profile.name, profile.phone],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      reviews,
      communityAlerts,
      contacts,
      profile,
      online,
      pendingOutbox,
      addReview,
      reportReview,
      addContact,
      updateContact,
      removeContact,
      setPrimaryContact,
      updateProfile,
      signOut,
      seedIfNeeded,
      refreshCommunity,
      broadcastCommunityAlert,
    }),
    [
      hydrated,
      reviews,
      communityAlerts,
      contacts,
      profile,
      online,
      pendingOutbox,
      addReview,
      reportReview,
      addContact,
      updateContact,
      removeContact,
      setPrimaryContact,
      updateProfile,
      signOut,
      seedIfNeeded,
      refreshCommunity,
      broadcastCommunityAlert,
    ],
  );

  // silence unused Platform import warning when bundler tree-shakes
  void Platform;

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
