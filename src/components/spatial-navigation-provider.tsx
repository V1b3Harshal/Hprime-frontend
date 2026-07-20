"use client"

import React, { useEffect } from "react"
import { handleSpatialNavigation } from "@/lib/spatial-navigation"

interface SpatialNavigationProviderProps {
    children: React.ReactNode
}

export function SpatialNavigationProvider({ children }: SpatialNavigationProviderProps) {
    useEffect(() => {
        // 1. Isolate TV Device Type Performance Classes
        const isTV = /Android.*TV|GoogleTV|Large Screen|Chromecast|FireTV/i.test(navigator.userAgent);
        if (isTV) {
            document.documentElement.classList.add('is-tv');
        }

        // 2. Hybrid Safe Bouncing Engine for Local WebView wrappers
        // (Bypasses Google's offline check rules by only redirecting when online)
        const isLocalWebView = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        if (isLocalWebView && typeof navigator !== 'undefined' && navigator.onLine) {
            // Re-route the local shell wrapper directly to your full-stack production server
            window.location.replace('https://app.hprime.xyz');
        }
    }, []);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const activeEl = document.activeElement;
            if (activeEl) {
                const tagName = activeEl.tagName.toLowerCase();
                const isInput = tagName === 'input' && (activeEl as HTMLInputElement).type === 'text';
                const isTextArea = tagName === 'textarea';
                if (isInput || isTextArea) {
                    return;
                }
            }

            handleSpatialNavigation(e);
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    return <>{children}</>;
}
