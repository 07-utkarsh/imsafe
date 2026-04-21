import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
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
  seedNearby,
  uid,
} from "@/lib/storage";

type AppContextValue = {
  hydrated: boolean;
  reviews: Review[];
  contacts: Contact[];
  profile: Profile;
  addReview: (r: Omit<Review, "id" | "timestamp">) => Promise<Review>;
  addContact: (c: Omit<Contact, "id">) => Promise<void>;
  updateContact: (c: Contact) => Promise<void>;
  removeContact: (id: string) => Promise<void>;
  setPrimaryContact: (id: string) => Promise<void>;
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
  signOut: () => Promise<void>;
  seedIfNeeded: (lat: number, lng: number) => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [r, c, p] = await Promise.all([
        getReviews(),
        getContacts(),
        getProfile(),
      ]);
      if (cancelled) return;
      setReviews(r);
      setContacts(c);
      setProfile(p);
      setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const addReview = useCallback(
    async (r: Omit<Review, "id" | "timestamp">) => {
      const created = await storageAddReview(r);
      setReviews((prev) => [created, ...prev]);
      return created;
    },
    [],
  );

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

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      reviews,
      contacts,
      profile,
      addReview,
      addContact,
      updateContact,
      removeContact,
      setPrimaryContact,
      updateProfile,
      signOut,
      seedIfNeeded,
    }),
    [
      hydrated,
      reviews,
      contacts,
      profile,
      addReview,
      addContact,
      updateContact,
      removeContact,
      setPrimaryContact,
      updateProfile,
      signOut,
      seedIfNeeded,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
