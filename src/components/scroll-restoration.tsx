"use client"

import { useEffect } from "react"

export function ScrollRestoration() {
    useEffect(() => {
        // Restore scroll position on mount
        const savedPosition = sessionStorage.getItem('scrollPosition')
        if (savedPosition) {
            const position = parseInt(savedPosition, 10)
            // Use requestAnimationFrame to ensure DOM is ready
            requestAnimationFrame(() => {
                window.scrollTo({
                    top: position,
                    behavior: 'instant' as ScrollBehavior
                })
            })
        }

        // Save scroll position on scroll
        const handleScroll = () => {
            sessionStorage.setItem('scrollPosition', window.scrollY.toString())
        }

        // Throttle scroll events for performance
        let ticking = false
        const throttledScroll = () => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    handleScroll()
                    ticking = false
                })
                ticking = true
            }
        }

        window.addEventListener('scroll', throttledScroll, { passive: true })

        // Save position before unload (for refresh)
        const handleBeforeUnload = () => {
            sessionStorage.setItem('scrollPosition', window.scrollY.toString())
        }
        window.addEventListener('beforeunload', handleBeforeUnload)

        return () => {
            window.removeEventListener('scroll', throttledScroll)
            window.removeEventListener('beforeunload', handleBeforeUnload)
        }
    }, [])

    return null
}
