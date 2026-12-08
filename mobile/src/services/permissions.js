import { Platform, Linking } from 'react-native';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';

const isWeb = Platform.OS === 'web';

export async function getLocationStatus() {
  const r = await Location.getForegroundPermissionsAsync();
  return { granted: r.status === 'granted', canAskAgain: r.canAskAgain !== false };
}

export async function askLocation() {
  const r = await Location.requestForegroundPermissionsAsync();
  return { granted: r.status === 'granted', canAskAgain: r.canAskAgain !== false };
}

// 'granted' | 'denied' | 'undetermined' | 'unsupported'
export async function getNotificationStatus() {
  try {
    if (isWeb) {
      if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
      return window.Notification.permission === 'default' ? 'undetermined' : window.Notification.permission;
    }
    return (await Notifications.getPermissionsAsync()).status;
  } catch {
    return 'unsupported';
  }
}

export async function askNotifications() {
  try {
    if (isWeb) {
      if (!('Notification' in window)) return 'unsupported';
      const p = await window.Notification.requestPermission();
      return p === 'default' ? 'undetermined' : p;
    }
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default', importance: Notifications.AndroidImportance.HIGH,
      });
    }
    return (await Notifications.requestPermissionsAsync()).status;
  } catch {
    return 'unsupported';
  }
}

export const openAppSettings = () => { if (!isWeb) Linking.openSettings(); };