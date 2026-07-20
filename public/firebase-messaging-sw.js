// Firebase Cloud Messaging Background Service Worker for HPRIME
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js');

self.addEventListener('install', function() {
  self.skipWaiting();
});

self.addEventListener('activate', function(e) {
  e.waitUntil(self.clients.claim());
});

// Initialize background message listener safely across browsers
try {
  const params = self.location.search ? new URLSearchParams(self.location.search) : null;
  const firebaseConfig = {
    apiKey: params?.get('apiKey') || undefined,
    authDomain: params?.get('authDomain') || undefined,
    projectId: params?.get('projectId') || undefined,
    messagingSenderId: params?.get('messagingSenderId') || undefined,
    appId: params?.get('appId') || undefined
  };
  
  if (firebase.apps.length === 0) {
    firebase.initializeApp(firebaseConfig);
  }

  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    console.log('[firebase-messaging-sw.js] Received background payload:', payload);
    const title = payload.notification?.title || 'New Release on HPRIME!';
    const options = {
      body: payload.notification?.body || 'Check out what just dropped.',
      icon: '/favicon.svg',
      badge: '/favicon.svg',
      data: payload.data || {}
    };

    self.registration.showNotification(title, options);
  });
} catch (e) {
  console.warn('[firebase-messaging-sw.js] Background listener initialization skipped:', e);
}
