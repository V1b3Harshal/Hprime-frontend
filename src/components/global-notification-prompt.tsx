"use client"

import { useEffect, useState } from "react"
import { sileo } from "@/lib/custom-toast"
import { requestNotificationPermission } from "@/lib/firebase-config"
import { api } from "@/lib/api"
import { useAuth } from "@/components/auth-provider"
import { usePathname } from "next/navigation"
import { Bell, Loader2, X } from "lucide-react"

export function GlobalNotificationPrompt() {
    const { user } = useAuth()
    const pathname = usePathname()
    const [isVisible, setIsVisible] = useState(false)
    const [isRequesting, setIsRequesting] = useState(false)

    // Check if we are on the homepage or browse page
    const isHomePage = pathname === '/' || pathname === '/browse'

    useEffect(() => {
        if (!user || !isHomePage) return

        let hasCheckedTokenFlow = false

        const checkPerms = () => {
            if (!('Notification' in window)) return

            const isDismissed = localStorage.getItem('v1b3_notification_dismissed') === 'true'

            if (Notification.permission !== 'granted' && !isDismissed) {
                setIsVisible(true)
            } else {
                setIsVisible(false)
                // Ensure backend has token if granted but we missed registration
                // Only do this once per mount to avoid console spam in Brave/localhost
                if (!hasCheckedTokenFlow && Notification.permission === 'granted') {
                    hasCheckedTokenFlow = true
                    const checkToken = async () => {
                        const token = await requestNotificationPermission()
                        if (token) {
                            try {
                                await api.post("/v1/notifications/register", {
                                    token,
                                    userId: user.id,
                                    platform: 'web',
                                    topic: 'all_users'
                                })
                            } catch (e) {
                                // Silently fail backend sync
                            }
                        }
                    }
                    checkToken()
                }
            }
        }

        // Delay prompt slightly so it doesn't clash with initial load, then check constantly
        const timer = setTimeout(checkPerms, 2000)
        // We can safely poll this fast since we are only reading a native property now
        const interval = setInterval(checkPerms, 1000)

        return () => {
            clearTimeout(timer)
            clearInterval(interval)
        }
    }, [user?.id, isHomePage])

    const handleDismiss = () => {
        localStorage.setItem('v1b3_notification_dismissed', 'true')
        setIsVisible(false)
    }

    const handleEnable = async () => {
        if (!user) return
        setIsRequesting(true)
        
        try {
            const token = await requestNotificationPermission()
            
            if (token) {
                await api.post("/v1/notifications/register", {
                    token,
                    userId: user.id,
                    platform: 'web',
                    topic: 'all_users'
                })
                sileo.success({ title: "Notifications Enabled", description: "You will now receive updates from HPrime." })
                setIsVisible(false)
            } else if (Notification.permission === 'denied') {
                sileo.error({ title: "Notifications Blocked", description: "Please enable them in your browser settings." })
                setIsVisible(false)
            } else {
                if (window.location.hostname === 'localhost') {
                     sileo.info({ title: "Localhost Restricted", description: "Push notifications are only available on the live production site." })
                } else {
                     sileo.error({ title: "Service Unavailable", description: "Push notification service is temporarily unavailable." })
                }
            }
        } catch (error) {
            console.error("Failed to enable notifications", error)
            sileo.error({ title: "Connection Failed", description: "Failed to connect to push notification servers." })
        } finally {
            setIsRequesting(false)
        }
    }

    if (!isVisible || !isHomePage) return null

    return (
        <div className="fixed bottom-6 right-6 md:left-auto md:right-8 z-[200] animate-in slide-in-from-bottom-5 fade-in duration-500 max-w-[calc(100vw-3rem)]">
            <div className="bg-zinc-950/80 backdrop-blur-xl border border-white/10 rounded-2xl p-5 shadow-2xl w-[340px] relative overflow-hidden">
                {/* Decorative background glow */}
                <div className="absolute top-0 right-0 -mr-16 -mt-16 w-32 h-32 bg-red-600/20 blur-3xl rounded-full pointer-events-none" />
                
                <button 
                    onClick={handleDismiss}
                    className="absolute top-3 right-3 text-white/40 hover:text-white bg-white/5 hover:bg-white/10 rounded-full p-1 transition-colors"
                    aria-label="Dismiss notification prompt"
                >
                    <X className="w-4 h-4" />
                </button>

                <div className="flex flex-col items-center text-center gap-3 mb-4 mt-2">
                    <div className="relative">
                        <div className="absolute inset-0 bg-red-600/20 rounded-full animate-ping" />
                        <div className="relative p-3 bg-gradient-to-br from-red-600 to-red-900 text-white rounded-full shadow-lg shadow-red-900/50">
                            <Bell className="w-6 h-6" />
                        </div>
                    </div>
                    <div>
                        <h3 className="text-white font-semibold text-base mb-1">Never Miss a Release</h3>
                        <p className="text-zinc-400 text-xs px-2">
                            Enable push notifications to get alerts for new episodes, trending movies, and platform updates.
                        </p>
                    </div>
                </div>
                
                <div className="flex flex-col gap-2">
                    {typeof window !== 'undefined' && Notification.permission === 'denied' ? (
                        <div className="px-4 py-3 text-xs font-medium text-red-400 bg-red-900/20 rounded-xl text-center border border-red-900/50">
                            Notifications blocked. Enable in browser settings.
                        </div>
                    ) : (
                        <button 
                            onClick={handleEnable}
                            disabled={isRequesting}
                            className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors disabled:opacity-50 flex justify-center items-center shadow-lg shadow-red-900/20"
                        >
                            {isRequesting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Enable Notifications"}
                        </button>
                    )}
                    <button 
                        onClick={handleDismiss}
                        className="w-full px-4 py-2.5 text-xs font-medium text-white/60 hover:text-white hover:bg-white/5 rounded-xl transition-colors"
                    >
                        Maybe later
                    </button>
                </div>
            </div>
        </div>
    )
}
