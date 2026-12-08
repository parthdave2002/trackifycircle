import { Alert, Platform } from 'react-native';

// Alert that also works in the browser
export const say = (title, msg = '') =>
  Platform.OS === 'web' ? window.alert(msg ? `${title}\n${msg}` : title) : Alert.alert(title, msg);

// Confirm dialog that also works in the browser. Resolves true or false.
export const ask = (title, msg = '', okText = 'Continue') =>
  Platform.OS === 'web'
    ? Promise.resolve(window.confirm(`${title}\n${msg}`))
    : new Promise((resolve) =>
        Alert.alert(title, msg, [
          { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
          { text: okText, onPress: () => resolve(true) },
        ], { cancelable: true, onDismiss: () => resolve(false) }));
