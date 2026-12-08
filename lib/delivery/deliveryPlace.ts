import { isInsideKathmanduValley } from "./kathmanduValley";

export type LatLng = { lat: number; lng: number };

/** A delivery spot in words: what fills the read-only city and address. */
export type DeliveryPlace = { city: string; address: string; label: string };

/** Same bounds the server accepts: we deliver within Nepal only. */
export const NEPAL_BOUNDS = { south: 26.3, west: 80, north: 30.5, east: 88.3 };

export const KATHMANDU: LatLng = { lat: 27.7089, lng: 85.3206 };

export function isInNepal({ lat, lng }: LatLng) {
  return (
    lat >= NEPAL_BOUNDS.south &&
    lat <= NEPAL_BOUNDS.north &&
    lng >= NEPAL_BOUNDS.west &&
    lng <= NEPAL_BOUNDS.east
  );
}

/*
 * OpenStreetMap's public geocoder (Nominatim), as on the website. Its usage
 * policy asks for an identifying User-Agent and allows occasional lookups,
 * not search-as-you-type, so search runs only when the student submits it.
 * Mirrors frontend/src/components/BookOffer/deliveryPlace.ts.
 */
const NOMINATIM = "https://nominatim.openstreetmap.org";

const HEADERS = {
  Accept: "application/json",
  "User-Agent": "NK1stEducationApp/1.0 (+https://www.nk1steducation.com)",
};

type NominatimResult = {
  lat: string;
  lon: string;
  display_name?: string;
  address?: Record<string, string | undefined>;
};

function toPlace(result: NominatimResult, point: LatLng): DeliveryPlace {
  const a = result.address ?? {};
  const parts = (result.display_name ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  const city =
    a.city ||
    a.town ||
    a.municipality ||
    a.village ||
    a.city_district ||
    a.county ||
    a.state_district ||
    "";
  const street = [
    a.house_number ? `${a.house_number} ${a.road ?? ""}`.trim() : a.road,
    a.neighbourhood || a.suburb || a.quarter || a.hamlet,
  ]
    .filter(Boolean)
    .join(", ");

  const fallback = fallbackPlace(point);
  const address = street || parts.slice(0, 3).join(", ") || fallback.address;

  return {
    city: (city || fallback.city).slice(0, 80),
    address: address.slice(0, 300),
    label: parts.slice(0, 4).join(", ") || address,
  };
}

/** Used when the place can't be looked up: the pin itself is the address. */
export function fallbackPlace(point: LatLng): DeliveryPlace {
  const address = `Pinned at ${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`;
  return {
    city: isInsideKathmanduValley(point.lat, point.lng)
      ? "Kathmandu Valley"
      : "Nepal",
    address,
    label: address,
  };
}

function buildUrl(path: string, params: Record<string, string>) {
  const query = Object.entries(params)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join("&");

  return `${NOMINATIM}${path}?${query}`;
}

export async function lookUpPlace(
  point: LatLng,
  signal?: AbortSignal,
): Promise<DeliveryPlace> {
  try {
    const response = await fetch(
      buildUrl("/reverse", {
        format: "jsonv2",
        lat: point.lat.toFixed(6),
        lon: point.lng.toFixed(6),
        zoom: "18",
        addressdetails: "1",
        "accept-language": "en",
      }),
      { headers: HEADERS, signal },
    );

    if (!response.ok) return fallbackPlace(point);
    return toPlace((await response.json()) as NominatimResult, point);
  } catch (error) {
    if (signal?.aborted) throw error;
    return fallbackPlace(point);
  }
}

export type SearchResult = { point: LatLng; place: DeliveryPlace };

/** Places in Nepal matching the query, best first. */
export async function searchPlaces(
  query: string,
  signal?: AbortSignal,
): Promise<SearchResult[]> {
  const response = await fetch(
    buildUrl("/search", {
      format: "jsonv2",
      q: query,
      countrycodes: "np",
      viewbox: `${NEPAL_BOUNDS.west},${NEPAL_BOUNDS.north},${NEPAL_BOUNDS.east},${NEPAL_BOUNDS.south}`,
      bounded: "1",
      limit: "5",
      addressdetails: "1",
      "accept-language": "en",
    }),
    { headers: HEADERS, signal },
  );

  if (!response.ok) throw new Error("Search failed");

  const results = (await response.json()) as NominatimResult[];

  return results
    .map((result) => {
      const point = { lat: Number(result.lat), lng: Number(result.lon) };
      return { point, place: toPlace(result, point) };
    })
    .filter(
      ({ point }) =>
        Number.isFinite(point.lat) &&
        Number.isFinite(point.lng) &&
        isInNepal(point),
    );
}
