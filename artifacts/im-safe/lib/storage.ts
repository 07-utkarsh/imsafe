import AsyncStorage from "@react-native-async-storage/async-storage";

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
  reports?: number;
  source?: "local" | "community";
};

export type Contact = {
  id: string;
  name: string;
  phone: string;
  isPrimary?: boolean;
};

export type Profile = {
  name?: string;
  phone?: string;
  signedIn?: boolean;
  sosHoldDurationMs: number;
  shareWithCommunity?: boolean;
  recordAudioOnSos?: boolean;
  voiceListenerEnabled?: boolean;
  safeWord?: string;
};

const KEYS = {
  reviews: "imsafe.reviews.v1",
  contacts: "imsafe.contacts.v1",
  profile: "imsafe.profile.v1",
  seeded: "imsafe.seeded.v1",
};

export const DEFAULT_PROFILE: Profile = {
  name: undefined,
  sosHoldDurationMs: 2000,
  shareWithCommunity: true,
  recordAudioOnSos: true,
  voiceListenerEnabled: false,
  safeWord: "help me",
};

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

export async function getReviews(): Promise<Review[]> {
  const raw = await AsyncStorage.getItem(KEYS.reviews);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Review[];
  } catch {
    return [];
  }
}

export async function saveReviews(reviews: Review[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.reviews, JSON.stringify(reviews));
}

export async function addReview(
  review: Omit<Review, "id" | "timestamp">,
): Promise<Review> {
  const all = await getReviews();
  const created: Review = { ...review, id: uid(), timestamp: Date.now() };
  await saveReviews([created, ...all]);
  return created;
}

export async function getContacts(): Promise<Contact[]> {
  const raw = await AsyncStorage.getItem(KEYS.contacts);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Contact[];
  } catch {
    return [];
  }
}

export async function saveContacts(contacts: Contact[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.contacts, JSON.stringify(contacts));
}

export async function getProfile(): Promise<Profile> {
  const raw = await AsyncStorage.getItem(KEYS.profile);
  if (!raw) return DEFAULT_PROFILE;
  try {
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) } as Profile;
  } catch {
    return DEFAULT_PROFILE;
  }
}

export async function saveProfile(profile: Profile): Promise<void> {
  await AsyncStorage.setItem(KEYS.profile, JSON.stringify(profile));
}

export async function isSeeded(): Promise<boolean> {
  return (await AsyncStorage.getItem(KEYS.seeded)) === "1";
}

export async function markSeeded(): Promise<void> {
  await AsyncStorage.setItem(KEYS.seeded, "1");
}

const SEED_TEMPLATES: { rating: Rating; comment: string }[] = [
  { rating: "safe", comment: "Well-lit street, lots of people walking even after dark." },
  { rating: "safe", comment: "Cafe staff here are very kind, comfortable waiting alone." },
  { rating: "moderate", comment: "Quiet at night, would not walk alone past 10pm." },
  { rating: "unsafe", comment: "Got followed last week. Avoid this alley after sunset." },
  { rating: "safe", comment: "Police patrol regularly. Felt very safe." },
  { rating: "moderate", comment: "Streetlights flickering. Generally okay during daytime." },
  { rating: "unsafe", comment: "Catcalling happens often near this corner." },
  { rating: "safe", comment: "Great busy area, lots of shops open late." },
  { rating: "moderate", comment: "Construction blocking sight lines, take a detour if possible." },
  { rating: "safe", comment: "Friendly neighborhood, neighbors look out for each other." },
  { rating: "unsafe", comment: "Group loitering most evenings. Felt uncomfortable." },
  { rating: "moderate", comment: "Bus stop is okay during day, sketchy at night." },
];

export async function seedNearby(lat: number, lng: number): Promise<Review[]> {
  if (await isSeeded()) return getReviews();
  const reviews: Review[] = SEED_TEMPLATES.map((t, i) => {
    const angle = (i / SEED_TEMPLATES.length) * Math.PI * 2;
    const r = 0.003 + Math.random() * 0.006;
    return {
      id: uid() + i,
      rating: t.rating,
      comment: t.comment,
      lat: lat + Math.cos(angle) * r,
      lng: lng + Math.sin(angle) * r * 1.3,
      timestamp: Date.now() - Math.floor(Math.random() * 1000 * 60 * 60 * 24 * 7),
      author: "Community",
    };
  });
  await saveReviews(reviews);
  await markSeeded();
  return reviews;
}
