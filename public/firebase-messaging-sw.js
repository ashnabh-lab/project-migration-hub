/* Receives bill reminders while the app is closed. It caches nothing. */
importScripts("https://www.gstatic.com/firebasejs/12.19.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/12.19.0/firebase-messaging-compat.js");

// The page passes the public Firebase settings in the address it registers this file with.
firebase.initializeApp(Object.fromEntries(new URL(self.location).searchParams));
firebase.messaging();
