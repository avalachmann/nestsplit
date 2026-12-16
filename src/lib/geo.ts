// Address lookup with OpenStreetMap Nominatim, and distance to campus.

// Compton Union Building (CUB), Washington State University, Pullman.
export const CAMPUS = { name: "WSU campus (CUB)", lat: 46.7311541, lon: -117.1626679 };

export type GeoPoint = { lat: number; lon: number };

// Turn an address into coordinates. Returns null if it can't be found.
// Nominatim's usage policy asks for an identifying User-Agent and at most one
// request per second; the app makes a single request only when an address is saved.
export async function geocode(address: string): Promise<GeoPoint | null> {
  const query = address.trim();
  if (!query) return null;

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", "us");
  url.searchParams.set("q", query);

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "NestSplit/1.0 (MIS325 class project)" },
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const results = (await res.json()) as { lat: string; lon: string }[];
    if (!results.length) return null;
    const lat = Number(results[0].lat);
    const lon = Number(results[0].lon);
    return Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon } : null;
  } catch {
    return null;
  }
}

// Straight-line distance in miles (haversine formula).
export function milesBetween(a: GeoPoint, b: GeoPoint) {
  const R = 3958.8; // Earth's radius in miles
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const milesToCampus = (p: GeoPoint) =>
  Math.round(milesBetween(p, CAMPUS) * 100) / 100;
