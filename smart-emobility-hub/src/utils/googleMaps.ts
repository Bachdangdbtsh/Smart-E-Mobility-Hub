import type { Hub } from '../types/models';

export type GoogleMapsTravelMode = 'bicycling' | 'driving' | 'walking' | 'transit';

export function hasHubCoordinates(hub: Pick<Hub, 'lat' | 'lng'> | null | undefined): hub is Hub & { lat: number; lng: number } {
  return !!hub && typeof hub.lat === 'number' && typeof hub.lng === 'number'
    && Number.isFinite(hub.lat) && Number.isFinite(hub.lng)
    && Math.abs(hub.lat) <= 90 && Math.abs(hub.lng) <= 180;
}

/** Builds a Google Maps directions link from the user's current location. */
export function getGoogleMapsDirectionsUrl(
  hub: Pick<Hub, 'lat' | 'lng'>,
  travelMode: GoogleMapsTravelMode = 'bicycling',
): string | null {
  if (!hasHubCoordinates(hub)) return null;

  const { lat, lng } = hub;

  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  url.searchParams.set('destination', `${lat},${lng}`);
  url.searchParams.set('travelmode', travelMode);
  return url.toString();
}

