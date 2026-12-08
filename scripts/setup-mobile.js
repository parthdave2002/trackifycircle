// Creates the Expo app, installs every dependency and copies our source into it.
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const run = (cmd, cwd = root) => { console.log(`\n> ${cmd}`); execSync(cmd, { cwd, stdio: 'inherit' }); };

if (!fs.existsSync(path.join(root, 'mobile'))) run('npx create-expo-app@latest mobile --template blank');
const app = path.join(root, 'mobile');

run('npx expo install expo-location expo-task-manager expo-notifications expo-device expo-clipboard expo-dev-client expo-status-bar react-native-maps react-native-svg react-native-screens react-native-safe-area-context @react-native-async-storage/async-storage', app);
run('npm install socket.io-client @react-navigation/native @react-navigation/native-stack', app);

fs.cpSync(path.join(root, 'mobile-src'), app, { recursive: true });
console.log('\nDone. Next: set EXPO_PUBLIC_API_URL in mobile/.env, then run: cd mobile && npx expo start');
