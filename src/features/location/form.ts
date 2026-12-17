/** Pure form helpers for the staff location screen (no React / network, so they are testable). */
export type AttendanceLocationInput = {
  locationName: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  active?: boolean;
};

export const DEFAULT_RADIUS_M = 100;

/** Client-side form check, same limits as the server (which is the real validator). */
export function validateLocationForm(
  name: string,
  latitude: string,
  longitude: string,
  radius: string,
): { ok: true; value: AttendanceLocationInput } | { ok: false; error: string } {
  const lat = Number(latitude);
  const lon = Number(longitude);
  const r = radius.trim() === '' ? DEFAULT_RADIUS_M : Number(radius);
  if (!name.trim()) return { ok: false, error: 'Enter a location name.' };
  if (latitude.trim() === '' || !Number.isFinite(lat) || lat < -90 || lat > 90) {
    return { ok: false, error: 'Latitude must be a number between -90 and 90.' };
  }
  if (longitude.trim() === '' || !Number.isFinite(lon) || lon < -180 || lon > 180) {
    return { ok: false, error: 'Longitude must be a number between -180 and 180.' };
  }
  if (!Number.isFinite(r) || r < 10 || r > 2000) {
    return { ok: false, error: 'Radius must be between 10 and 2000 metres.' };
  }
  return { ok: true, value: { locationName: name.trim(), latitude: lat, longitude: lon, radiusMeters: r } };
}
