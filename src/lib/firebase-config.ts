import { initializeApp, getApps, getApp } from "firebase/app";
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { getMessaging, getToken, onMessage, Messaging } from "firebase/messaging";

const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID
};

// Initialize Firebase
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

let messaging: Messaging | null = null;
if (typeof window !== 'undefined') {
    try {
        messaging = getMessaging(app);
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (e) {
        console.warn("Firebase Messaging not supported in this browser");
    }
}

export { app, messaging };

let pushWarnedOnce = false;

export const requestNotificationPermission = async (): Promise<string | null> => {
    // Check if we're in a browser environment
    if (typeof window === 'undefined') return null;

    // Check if notifications are supported
    if (!('Notification' in window)) {
        console.warn("This browser does not support notifications");
        return null;
    }

    // Check if service workers are supported
    if (!('serviceWorker' in navigator)) {
        console.warn("Service workers not supported");
        return null;
    }

    if (!messaging) {
        console.warn("Firebase Messaging not initialized");
        return null;
    }

    try {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
            console.log("Notification permission denied");
            return null;
        }

        const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
        if (!vapidKey || vapidKey.includes("placeholder")) {
            console.warn("FCM Token fetch skipped: Missing or invalid VAPID Key");
            return null;
        }

        // Wait for service worker to be ready before getting token
        let registration;
        try {
            registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
            await navigator.serviceWorker.ready;
        } catch (swError) {
            console.error("Failed to register service worker:", swError);
            return null;
        }

        const token = await getToken(messaging, {
            vapidKey,
            serviceWorkerRegistration: registration
        });

        if (token) {
            console.log("FCM Token obtained successfully");
            return token;
        } else {
            console.warn("No FCM token available");
            return null;
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
        // Gracefully handle push service errors (common on localhost, unsupported browsers, or incognito mode)
        if (error.name === 'AbortError' || error.message?.includes('push service')) {
            if (!pushWarnedOnce) {
                pushWarnedOnce = true;
                console.warn("Push notifications unavailable:", error.message || error.name);
                console.warn("(This often happens in Incognito/Private mode, if permissions are blocked, or if VAPID keys are missing in Vercel)");
            }
        } else {
            console.error("FCM token error:", error.message || error);
        }
        return null;
    }
};
