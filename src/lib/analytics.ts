import posthog from 'posthog-js'

const POSTHOG_KEY = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_POSTHOG_KEY) || process.env.NEXT_PUBLIC_POSTHOG_KEY
const POSTHOG_HOST = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_POSTHOG_HOST) || process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com'

let isInitialized = false

export function initAnalytics() {
    if (typeof window !== 'undefined' && POSTHOG_KEY && !isInitialized) {
        try {
            posthog.init(POSTHOG_KEY, {
                api_host: POSTHOG_HOST,
                capture_pageview: false, // Prevent duplicate pageview tracking since we track manually in activity-tracker.tsx
                autocapture: false,      // Disable auto-tracking of every DOM click to save free tier event volume limits
                capture_performance: false, // Disable browser performance metrics tracking to save event quota
                persistence: 'localStorage', // Persist session context across navigation
                disable_session_recording: false, // Keep session recording enabled
                session_recording: {
                    maskAllInputs: true, // Privacy security: mask form inputs in session recordings
                },
                loaded: () => {
                    isInitialized = true
                    if (process.env.NODE_ENV === 'development') {
                        // ph.debug()
                    }
                }
            })
            isInitialized = true
        } catch (e) {
            console.error('Failed to initialize PostHog:', e)
        }
    }
}

export function trackEvent(event: string, properties?: Record<string, unknown>) {
    if (typeof window === 'undefined') return
    
    // Auto-init if not done yet
    if (!isInitialized && POSTHOG_KEY) {
        initAnalytics()
    }

    if (isInitialized && POSTHOG_KEY) {
        try {
            posthog.capture(event, properties)
        } catch (e) {
            console.warn(`Failed to capture PostHog event "${event}":`, e)
        }
    }
}

export function identifyUser(userId: string, properties?: Record<string, unknown>) {
    if (typeof window === 'undefined') return

    if (!isInitialized && POSTHOG_KEY) {
        initAnalytics()
    }

    if (isInitialized && POSTHOG_KEY) {
        try {
            posthog.identify(userId, properties)
        } catch (e) {
            console.warn(`Failed to identify PostHog user:`, e)
        }
    }
}

export function resetAnalytics() {
    if (typeof window === 'undefined') return
    if (isInitialized && POSTHOG_KEY) {
        try {
            posthog.reset()
        } catch (e) {
            console.warn('Failed to reset PostHog:', e)
        }
    }
}
