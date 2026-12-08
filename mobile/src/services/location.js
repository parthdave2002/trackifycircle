import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config';

const TASK = 'background-location';

// Runs even when the app is closed. Posts to REST because sockets are unreliable in the background.
TaskManager.defineTask(TASK, async ({ data, error }) => {
  if (error || !data?.locations?.length) return;
  const token = await AsyncStorage.getItem('token');
  if (!token) return;
  const { latitude, longitude, accuracy } = data.locations[data.locations.length - 1].coords;
  try {
    await fetch(`${API_URL}/api/location`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ lat: latitude, lng: longitude, accuracy }),
    });
  } catch {}
});

export const hasForegroundPermission = async () =>
  (await Location.getForegroundPermissionsAsync()).status === 'granted';

export const requestForegroundPermission = async () =>
  (await Location.requestForegroundPermissionsAsync()).status === 'granted';

// Live updates while the app is open
export const watchPosition = (onCoords) =>
  Location.watchPositionAsync(
    { accuracy: Location.Accuracy.Balanced, timeInterval: 5000, distanceInterval: 5 },
    (loc) => onCoords({ lat: loc.coords.latitude, lng: loc.coords.longitude, accuracy: loc.coords.accuracy })
  );

// Keeps sharing when the app is backgrounded (needs a development build)
export async function startBackground() {
  try {
    const { status } = await Location.requestBackgroundPermissionsAsync();
    if (status !== 'granted') return false;
    if (await Location.hasStartedLocationUpdatesAsync(TASK)) return true;
    await Location.startLocationUpdatesAsync(TASK, {
      accuracy: Location.Accuracy.Balanced, timeInterval: 10000, distanceInterval: 10,
      showsBackgroundLocationIndicator: true,
      foregroundService: { notificationTitle: 'Sharing location', notificationBody: 'Your group can see where you are.' },
    });
    return true;
  } catch (e) {
    console.log('Background location unavailable:', e.message);
    return false;
  }
}

export async function stopBackground() {
  try {
    if (await Location.hasStartedLocationUpdatesAsync(TASK)) await Location.stopLocationUpdatesAsync(TASK);
  } catch {}
}
