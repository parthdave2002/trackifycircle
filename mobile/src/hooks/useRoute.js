import { useEffect, useRef, useState } from 'react';
import { getRoute } from '../services/places';
import { distanceMeters } from '../utils/geo';

// Fetches a driving route from my position to the destination.
// Refetches only after moving 300 m or more (at least 20 s apart), or every 2 minutes.
export default function useRoute(me, destination) {
  const [route, setRoute] = useState(null);
  const last = useRef(null);
  const key = destination ? `${destination.lat},${destination.lng}` : null;

  // New or removed destination: start over
  useEffect(() => { setRoute(null); last.current = null; }, [key]);

  useEffect(() => {
    if (!me || !destination) return;
    const prev = last.current;
    const moved = prev ? distanceMeters(prev.from, me) : Infinity;
    const age = prev ? Date.now() - prev.at : Infinity;
    const stale = age >= 120000;
    const movedEnough = moved > 300 && age > 20000;
    if (prev && !stale && !movedEnough) return;
    last.current = { from: { lat: me.lat, lng: me.lng }, at: Date.now() };
    getRoute(me, destination).then(setRoute).catch(() => {});
  }, [me?.lat, me?.lng, key]);

  return route; // { distance, duration, coordinates: [[lat, lng], ...] } or null
}
