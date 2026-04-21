import * as Location from "expo-location";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Platform } from "react-native";

export type Coords = { lat: number; lng: number };

export type LocationStatus =
  | "idle"
  | "requesting"
  | "denied"
  | "granted"
  | "error";

type LocationContextValue = {
  status: LocationStatus;
  coords: Coords | null;
  placeLabel: string | null;
  errorMessage: string | null;
  request: () => Promise<void>;
  refresh: () => Promise<Coords | null>;
};

const LocationContext = createContext<LocationContextValue | null>(null);

const FALLBACK: Coords = { lat: 28.6139, lng: 77.209 };

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<LocationStatus>("idle");
  const [coords, setCoords] = useState<Coords | null>(null);
  const [placeLabel, setPlaceLabel] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const watchRef = useRef<Location.LocationSubscription | null>(null);

  const reverseGeocode = useCallback(async (c: Coords) => {
    try {
      if (Platform.OS === "web") {
        setPlaceLabel("Your current area");
        return;
      }
      const results = await Location.reverseGeocodeAsync({
        latitude: c.lat,
        longitude: c.lng,
      });
      const r = results[0];
      if (r) {
        const parts = [
          r.name && !/^\d/.test(r.name) ? r.name : null,
          r.street,
          r.district || r.subregion,
          r.city,
        ].filter(Boolean);
        setPlaceLabel(parts.slice(0, 2).join(", ") || r.city || "Your area");
      } else {
        setPlaceLabel("Your area");
      }
    } catch {
      setPlaceLabel("Your area");
    }
  }, []);

  const request = useCallback(async () => {
    setStatus("requesting");
    setErrorMessage(null);
    try {
      if (Platform.OS === "web") {
        if (typeof navigator !== "undefined" && navigator.geolocation) {
          await new Promise<void>((resolve) => {
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                const c = {
                  lat: pos.coords.latitude,
                  lng: pos.coords.longitude,
                };
                setCoords(c);
                setStatus("granted");
                reverseGeocode(c);
                resolve();
              },
              () => {
                setCoords(FALLBACK);
                setStatus("granted");
                setPlaceLabel("Demo location");
                resolve();
              },
              { enableHighAccuracy: true, timeout: 8000 },
            );
          });
          return;
        }
        setCoords(FALLBACK);
        setPlaceLabel("Demo location");
        setStatus("granted");
        return;
      }

      const { status: perm } = await Location.requestForegroundPermissionsAsync();
      if (perm !== "granted") {
        setStatus("denied");
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const c = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      setCoords(c);
      setStatus("granted");
      reverseGeocode(c);

      try {
        const sub = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            distanceInterval: 25,
            timeInterval: 8000,
          },
          (loc) => {
            const nc = {
              lat: loc.coords.latitude,
              lng: loc.coords.longitude,
            };
            setCoords(nc);
          },
        );
        watchRef.current = sub;
      } catch {
        // ignore watch errors
      }
    } catch (e) {
      setStatus("error");
      setErrorMessage(e instanceof Error ? e.message : "Location error");
    }
  }, [reverseGeocode]);

  const refresh = useCallback(async (): Promise<Coords | null> => {
    try {
      if (Platform.OS === "web") {
        if (typeof navigator !== "undefined" && navigator.geolocation) {
          return await new Promise<Coords | null>((resolve) => {
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                const c = {
                  lat: pos.coords.latitude,
                  lng: pos.coords.longitude,
                };
                setCoords(c);
                reverseGeocode(c);
                resolve(c);
              },
              () => resolve(coords),
              { enableHighAccuracy: true, timeout: 8000 },
            );
          });
        }
        return coords;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Highest,
      });
      const c = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      setCoords(c);
      reverseGeocode(c);
      return c;
    } catch {
      return coords;
    }
  }, [coords, reverseGeocode]);

  useEffect(() => {
    request();
    return () => {
      watchRef.current?.remove();
      watchRef.current = null;
    };
  }, [request]);

  const value = useMemo<LocationContextValue>(
    () => ({ status, coords, placeLabel, errorMessage, request, refresh }),
    [status, coords, placeLabel, errorMessage, request, refresh],
  );

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation(): LocationContextValue {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error("useLocation must be used within LocationProvider");
  return ctx;
}
