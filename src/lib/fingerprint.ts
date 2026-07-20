// Browser Fingerprint Utility — uses FingerprintJS Open Source (free, unlimited)
// Generates a unique visitor ID based on canvas, WebGL, fonts, screen, etc.

import FingerprintJS from '@fingerprintjs/fingerprintjs'

let cachedFingerprint: string | null = null
let fpPromise: Promise<string> | null = null

/**
 * Get the browser fingerprint hash.
 * Lazily initializes FingerprintJS and caches the result.
 * Returns empty string on failure (server-side, errors) — never blocks.
 */
export async function getFingerprint(): Promise<string> {
    if (cachedFingerprint) return cachedFingerprint

    // Prevent duplicate initialization
    if (fpPromise) return fpPromise

    fpPromise = (async () => {
        try {
            if (typeof window === 'undefined') return ''

            const fp = await FingerprintJS.load()
            const result = await fp.get()
            cachedFingerprint = result.visitorId
            return cachedFingerprint
        } catch {
            return ''
        }
    })()

    return fpPromise
}

/**
 * Get fingerprint synchronously (returns cached value or empty string).
 * Use this in request interceptors where async isn't ideal.
 */
export function getFingerprintSync(): string {
    return cachedFingerprint || ''
}

/**
 * Initialize fingerprinting early (call once on app load).
 * This pre-warms the cache so subsequent calls are instant.
 */
export function initFingerprint(): void {
    if (typeof window !== 'undefined') {
        getFingerprint().catch(() => {})
    }
}
