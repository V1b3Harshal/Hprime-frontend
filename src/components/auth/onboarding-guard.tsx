"use client"

import { useState, useEffect, useCallback } from "react"
import { useAuth } from "@/components/auth-provider"
import { api } from "@/lib/api"
import { OnboardingModal } from "@/components/auth/onboarding-modal"

export function OnboardingGuard({ children }: { children: React.ReactNode }) {
    const { user, session } = useAuth()
    const [needsOnboarding, setNeedsOnboarding] = useState(false)
    const [existingProfile, setExistingProfile] = useState<{ displayName?: string, avatar?: string } | null>(null)

    const checkOnboardingStatus = useCallback(async () => {
        if (!user || !session) return
        try {
            const { data } = await api.get('/v1/user/profile/onboarding-status')
            if (data?.success) {
                setNeedsOnboarding(data.data.needsOnboarding)
                setExistingProfile(data.data.profile)
            }
        } catch (error: unknown) {
            console.error("[OnboardingGuard] Failed to check onboarding status:", error)
        }
    }, [user, session])

    useEffect(() => {
        if (user && session) {
            checkOnboardingStatus()
        } else {
            setNeedsOnboarding(false)
        }
    }, [user, session, checkOnboardingStatus])

    return (
        <>
            {children}
            
            {needsOnboarding && (
                <OnboardingModal
                    isOpen={needsOnboarding}
                    onClose={() => setNeedsOnboarding(false)}
                    onComplete={() => setNeedsOnboarding(false)}
                    initialData={existingProfile ?? undefined}
                />
            )}
        </>
    )
}
