"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { useAuth } from "@/components/auth-provider"
import { api } from "@/lib/api"
import { cn } from "@/lib/utils"
import { OnboardingModal, OnboardingModalSkeleton } from "@/components/auth/onboarding-modal"
import { Loader2 } from "lucide-react"

export function OnboardingGuard({ children }: { children: React.ReactNode }) {
    const { user, session, isLoading } = useAuth()
    const [needsOnboarding, setNeedsOnboarding] = useState(false)
    const [checking, setChecking] = useState(false)
    const [existingProfile, setExistingProfile] = useState<{ displayName?: string, avatar?: string } | null>(null)
    
    // Synchronously check local storage on first render to prevent "flash of clear app" during reload
    const [optimisticLock] = useState(() => {
        if (typeof window === 'undefined') return false
        try {
            const keys = Object.keys(localStorage)
            const authKey = keys.find(k => k.startsWith('sb-') && k.endsWith('-auth-token'))
            if (authKey) {
                const data = JSON.parse(localStorage.getItem(authKey) || '{}')
                const localUser = data?.user
                if (localUser) {
                    const metaName = (localUser.user_metadata?.full_name || localUser.user_metadata?.name || localUser.user_metadata?.display_name) as string | undefined
                    const hasLocalName = !!metaName && metaName.trim().length > 1 && metaName.toLowerCase() !== 'user'
                    return !hasLocalName
                }
            }
        } catch(e) {
            // Ignore errors
        }
        return false
    })

    const hasCheckedOnce = useRef(false)
    const lastCheckedUserId = useRef<string | null>(null)

    const checkOnboardingStatus = useCallback(async () => {
        if (!user || !session) return

        if (!hasCheckedOnce.current) {
            setChecking(true)
        }
        try {
            const { data } = await api.get('/v1/user/profile/onboarding-status')
            if (data?.success) {
                setNeedsOnboarding(data.data.needsOnboarding)
                setExistingProfile(data.data.profile)
                hasCheckedOnce.current = true
            }
        } catch (error: unknown) {
            const err = error as { response?: { status?: number }; message?: string }
            console.error("[OnboardingGuard] Failed to check onboarding status:", err?.response?.status || err?.message)

            // Local fallback: check Supabase auth metadata before giving up
            const metaName = (user.user_metadata?.full_name || user.user_metadata?.name || user.user_metadata?.display_name) as string | undefined
            const hasLocalName = !!metaName && metaName.trim().length > 1 && metaName.toLowerCase() !== 'user'

            if (!hasCheckedOnce.current) {
                // If user already has a real name in auth metadata, they're onboarded — don't block them
                setNeedsOnboarding(!hasLocalName)
            }
            hasCheckedOnce.current = true
        } finally {
            setChecking(false)
        }
    }, [user, session])

    useEffect(() => {
        if (isLoading || !user || !session) return
        
        // Only trigger the onboarding check if the user has actually changed (e.g. login/logout)
        if (lastCheckedUserId.current !== user.id) {
            lastCheckedUserId.current = user.id
            checkOnboardingStatus()
        }
    }, [isLoading, user, session, checkOnboardingStatus])

    // Show children immediately so the page's native loading.tsx skeletons can display,
    // prioritizing the returning user experience without a flash of white spinners.

    // Optimistic loading skeleton
    const metaName = (user?.user_metadata?.full_name || user?.user_metadata?.name || user?.user_metadata?.display_name) as string | undefined
    const hasLocalName = !!metaName && metaName.trim().length > 1 && metaName.toLowerCase() !== 'user'
    
    // Show skeleton if we are checking, OR if we are initially loading but our synchronous lock says they need it
    const showSkeleton = (checking && user && !hasLocalName) || (isLoading && optimisticLock)

    const isActuallyOnboarding = needsOnboarding && !checking
    const isLockedInOnboarding = isActuallyOnboarding || showSkeleton

    // Prevent body and html scrolling when locked in onboarding
    useEffect(() => {
        if (isLockedInOnboarding) {
            document.documentElement.style.overflow = 'hidden'
            document.body.style.overflow = 'hidden'
        } else {
            document.documentElement.style.overflow = 'unset'
            document.body.style.overflow = 'unset'
        }
        return () => {
            document.documentElement.style.overflow = 'unset'
            document.body.style.overflow = 'unset'
        }
    }, [isLockedInOnboarding])

    return (
        <>
            {/* The app content: visible but completely inert/unclickable during onboarding. 
                If they use an element deleter on the modal, this wrapper remains inert. 
                If they delete this wrapper, the app is gone. */}
            <div 
                {...(isLockedInOnboarding ? { inert: true } : {})}
                className={cn(
                    "transition-all duration-500",
                    isLockedInOnboarding && "pointer-events-none select-none"
                )}
            >
                {children}
            </div>

            {showSkeleton && <OnboardingModalSkeleton />}
            
            <OnboardingModal
                isOpen={isActuallyOnboarding}
                onClose={() => {}}
                onComplete={() => {
                    // Force re-verification after onboarding completes
                    hasCheckedOnce.current = false
                    checkOnboardingStatus()
                }}
                initialData={existingProfile ?? undefined}
            />
        </>
    )
}
