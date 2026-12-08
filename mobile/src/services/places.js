import api from '../api';

export const searchPlaces = (q) => api.get(`/places/search?q=${encodeURIComponent(q)}`);
export const getRoute = (from, to) =>
  api.get(`/places/route?fromLat=${from.lat}&fromLng=${from.lng}&toLat=${to.lat}&toLng=${to.lng}`);
