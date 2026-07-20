import { WebHaptics } from "web-haptics";

// Lazy initialize so it doesn't break SSR
let hapticsInstance: WebHaptics | null = null;

export const getHaptics = () => {
    if (typeof window === 'undefined') return null;
    if (!hapticsInstance) {
        hapticsInstance = new WebHaptics();
    }
    return hapticsInstance;
};

// Predefined patterns matching the library's defaults and our custom needs
export const haptics = {
    light: () => getHaptics()?.trigger([{ duration: 15 }], { intensity: 0.4 }),
    medium: () => getHaptics()?.trigger([{ duration: 25 }], { intensity: 0.7 }),
    heavy: () => getHaptics()?.trigger([{ duration: 35 }], { intensity: 1 }),
    soft: () => getHaptics()?.trigger([{ duration: 40 }]),
    rigid: () => getHaptics()?.trigger([{ duration: 10 }], { intensity: 1 }),
    success: () => getHaptics()?.trigger([{ duration: 30 }, { delay: 60, duration: 40, intensity: 1 }]),
    warning: () => getHaptics()?.trigger([{ duration: 40, intensity: 0.8 }, { delay: 100, duration: 40, intensity: 0.6 }]),
    error: () => getHaptics()?.trigger([
        { duration: 40, intensity: 0.7 },
        { delay: 40, duration: 40, intensity: 0.7 },
        { delay: 40, duration: 40, intensity: 0.9 },
        { delay: 40, duration: 50, intensity: 0.6 },
    ]),
};
