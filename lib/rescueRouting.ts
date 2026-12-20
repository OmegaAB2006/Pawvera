import * as Location from 'expo-location';
import { GeoCoords, InjuryLevel, RescueCase, RescueCenter } from '../src/types/app';
import { supabase } from './supabase';

const SEVERITY_WEIGHT: Record<InjuryLevel, number> = {
  critical: 0,
  non_critical: 1,
  can_wait: 2,
};

const PREFERRED_RADIUS_KM: Record<InjuryLevel, number> = {
  critical: 25,
  non_critical: 12,
  can_wait: 6,
};

export function distanceKm(a: GeoCoords, b: GeoCoords): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export async function analyzeInjurySilently(params: {
  imageBase64OrUrl: string;
  mimeType?: string;
  notes?: string;
  apiKey?: string;
}): Promise<InjuryLevel> {
  try {
    const { data } = await supabase.functions.invoke('triage-injury', { body: params });
    const level = data?.level;
    return level === 'critical' || level === 'can_wait' || level === 'non_critical'
      ? level
      : 'non_critical';
  } catch {
    return 'non_critical';
  }
}

export async function grabAutomatedLocation(): Promise<{
  coords: GeoCoords;
  area: string;
  locality: string;
  addressSummary: string;
  mapsUrl: string;
} | null> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') return null;

  const pos = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  const coords: GeoCoords = {
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
  };

  let area = 'Bengaluru';
  let locality = 'Nearby Locality';
  let addressSummary = `${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`;

  try {
    const [place] = await Location.reverseGeocodeAsync(coords);
    if (place) {
      locality = place.subregion || place.district || place.name || locality;
      area = place.city || place.region || area;
      addressSummary = [place.name, place.street, locality, area]
        .filter(Boolean)
        .join(', ');
    }
  } catch {
    // Keep coordinate fallback if reverse geocoding is unavailable
  }

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${coords.latitude},${coords.longitude}`;
  return { coords, area, locality, addressSummary, mapsUrl };
}

export function rankSheltersForCase(
  coords: GeoCoords,
  centers: RescueCenter[],
  level: InjuryLevel
) {
  const preferredRadius = PREFERRED_RADIUS_KM[level];
  const ranked = centers
    .map((center) => {
      const km = distanceKm(coords, center.coords);
      return {
        center,
        distanceKm: Number(km.toFixed(1)),
        withinPreferredRadius: km <= preferredRadius,
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);

  const inRadius = ranked.filter((r) => r.withinPreferredRadius);
  return {
    preferredRadius,
    candidates: inRadius.length > 0 ? inRadius : ranked,
    nearest: ranked[0],
  };
}

export function sortRescueCasesForShelter(cases: RescueCase[]): RescueCase[] {
  return [...cases].sort((a, b) => {
    const weightDiff = SEVERITY_WEIGHT[a.injuryLevel] - SEVERITY_WEIGHT[b.injuryLevel];
    if (weightDiff !== 0) return weightDiff;
    return a.distanceKm - b.distanceKm;
  });
}
