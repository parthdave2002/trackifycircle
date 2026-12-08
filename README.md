# Live Group Location

Share live location in a group. Admin creates a group, others join with a 6-character code, allow location, and everyone appears on one map. The admin always sees all members; members see each other only if the admin turns on **"Members can see each other"**.

**Stack:** React Native (Expo) · Node.js + Express · Socket.IO · MongoDB (Mongoose) · Firebase Cloud Messaging · Google Maps

```
live-location/
├── backend/        Express API + Socket.IO + MongoDB + FCM
├── mobile-src/     Expo app source (screens match the design)
└── scripts/setup-mobile.js   creates the Expo app and installs everything
```

## 1. Install on your computer
- Node.js LTS (nodejs.org)
- MongoDB: install MongoDB Community locally, **or** create a free cluster on MongoDB Atlas and copy its connection string
- Expo Go app on your phone (for first tests)
- Android Studio (only needed later for the development build)

## 2. Backend
```bash
cd backend
npm install
cp .env.example .env      # Windows: copy .env.example .env
```
Edit `.env`: set `MONGODB_URI` and a long random `JWT_SECRET`. Then:
```bash
npm run dev
```
Open `http://localhost:5000/health`, which should return `{"ok":true}`.

## 3. Mobile app
From the project root:
```bash
npm run setup:mobile
```
This creates `mobile/`, installs all libraries (location, maps, notifications, sockets, navigation) and copies the source in.

Find your computer's IP address (`ipconfig` on Windows, `ifconfig` on Mac/Linux), then edit `mobile/.env`:
```
EXPO_PUBLIC_API_URL=http://YOUR_COMPUTER_IP:5000
```
Run:
```bash
cd mobile
npx expo start
```
Scan the QR code with Expo Go. The phone and computer must be on the same Wi-Fi. Allow port 5000 through your firewall.

For a browser preview, run `npm run web -- --port 8081` from `mobile/` and open `http://localhost:8081`. The browser version supports the app screens, browser location sharing, and member coordinates; the interactive map is available in the iOS and Android apps.

Expo Go covers: name-and-PIN login, groups, join codes, the permission popup, live map and foreground sharing. Use the same name and PIN to sign back into an existing account. For background location and push notifications you need a development build (section 6).

## 4. Google Maps key
1. Google Cloud Console > create a project > enable billing (free usage applies).
2. Enable **Maps SDK for Android** (and **Maps SDK for iOS**).
3. Create an API key, restrict it to your app's package name.
4. Paste it into `mobile/app.json`, replacing both `YOUR_GOOGLE_MAPS_API_KEY` values.

Expo Go works without a key. The key is needed for the development build and the release build.

## 5. Firebase (push notifications)
1. console.firebase.google.com > **Add project**.
2. **Add Android app** with package name `com.yourname.livelocation` (change it in `mobile/app.json` to your own, and use the same one here).
3. Download `google-services.json` and put it in `mobile/` (next to `app.json`).
4. Project settings > **Service accounts** > **Generate new private key**. Save it as `backend/serviceAccountKey.json`.
5. Restart the backend. It should print `Firebase Admin ready`.

Current notifications: the admin is notified when someone joins, and a member is notified when removed. iOS push through FCM additionally needs an APNs key uploaded in Firebase, and `@react-native-firebase/messaging` instead of `expo-notifications`' device token.

## 6. Development build (background location + push)
```bash
cd mobile
npx expo run:android        # needs Android Studio + a phone with USB debugging
# or cloud build:
npm install -g eas-cli && eas build --profile development --platform android
```
Then run `npx expo start --dev-client`.

On Android 10+, background location is granted from the phone's app settings ("Allow all the time"). The app requests it automatically after foreground permission.

## 7. How it works

**REST**
| Method | Path | Purpose |
|---|---|---|
| POST | /api/auth/login | Sign in or create an account using the same name and 4–6 digit PIN; returns JWT |
| PATCH | /api/auth/fcm-token | Save push token |
| POST | /api/groups | Create group (admin) |
| GET | /api/groups/mine | My groups |
| POST | /api/groups/join | Join with code |
| GET | /api/groups/:id | Group, members, visible locations |
| PATCH | /api/groups/:id/settings | Admin: members can see each other |
| DELETE | /api/groups/:id/members/:userId | Admin: remove member |
| POST | /api/groups/:id/leave | Leave (admin leaving closes group) |
| POST | /api/location | Background location update |

**Socket.IO** (JWT in handshake): the client sends `location:update {lat,lng,accuracy}`. The server stores it in MongoDB and emits `location:update` to the `group:<id>` room if members can see all, otherwise only to the `admin:<id>` room. Other events: `member:joined`, `member:removed`, `group:settings`, `group:deleted`.

**Privacy rule is enforced on the server** (`locationService.js`), not only in the UI.

## 8. Before going live
- Deploy the backend (Render/Railway) with HTTPS, and set `EXPO_PUBLIC_API_URL` to it.
- Use MongoDB Atlas, set a strong `JWT_SECRET`, restrict CORS.
- Add rate limiting and a privacy policy (required by Google Play for background location).
- Use the same name and PIN to return to an account. Accounts created before PIN hashes were saved cannot verify a PIN and need administrator recovery.
- Add phone/Google login if people need a recoverable identity.
