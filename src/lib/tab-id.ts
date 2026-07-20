declare global {
    interface Window {
        __TAB_ID?: string;
    }
}

export const getTabId = () => {
    if (typeof window === 'undefined') return 'server';
    // Initialize standard tab ID if not exists
    if (!window.__TAB_ID) {
        // Try to recover from sessionStorage first to persist across refreshes
        const stored = sessionStorage.getItem('vibe_tab_id');
        if (stored) {
            window.__TAB_ID = stored;
        } else {
            const newId = Math.random().toString(36).substring(7);
            window.__TAB_ID = newId;
            sessionStorage.setItem('vibe_tab_id', newId);
        }
    }
    return window.__TAB_ID;
}
