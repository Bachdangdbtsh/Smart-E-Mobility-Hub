import { Navigation } from 'lucide-react';
import type { Hub } from '../types/models';
import { getGoogleMapsDirectionsUrl, type GoogleMapsTravelMode } from '../utils/googleMaps';

type Props = {
  hub: Hub;
  travelMode?: GoogleMapsTravelMode;
  className?: string;
};

export default function GoogleMapsLink({ hub, travelMode, className = 'button' }: Props) {
  const url = getGoogleMapsDirectionsUrl(hub, travelMode);
  if (!url) return <button type="button" className={className} disabled title="Hub chưa có tọa độ GPS"><Navigation size={16} /> Chưa có tọa độ GPS</button>;
  return <a className={className} href={url} target="_blank" rel="noopener noreferrer" aria-label={`Chỉ đường qua Google Maps đến ${hub.name}`}>
    <Navigation size={16} /> Chỉ đường qua Google Maps
  </a>;
}
