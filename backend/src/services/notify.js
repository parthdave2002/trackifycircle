const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');
const User = require('../models/User');

let ready = false;
// const p = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
// if (p && fs.existsSync(path.resolve(p))) {
//   admin.initializeApp({ credential: admin.credential.cert(require(path.resolve(p))) });
//   ready = true;
//   console.log('Firebase Admin ready');
// } else {
//   console.warn('Firebase service account not found: push notifications disabled');
// }

exports.notifyUser = async (userId, title, body, data = {}) => {
  if (!ready) return;
  const u = await User.findById(userId).select('fcmToken');
  if (!u?.fcmToken) return;
  try {
    await admin.messaging().send({
      token: u.fcmToken,
      notification: { title, body },
      data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])),
      android: { priority: 'high' },
    });
  } catch (e) {
    if (e.code === 'messaging/registration-token-not-registered')
      await User.updateOne({ _id: userId }, { $unset: { fcmToken: 1 } });
    else console.error('FCM error:', e.message);
  }
};
