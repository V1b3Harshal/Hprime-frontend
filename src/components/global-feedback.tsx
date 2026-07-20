"use client";

import { useEffect, useRef, useState, useLayoutEffect } from "react"
import { createPortal } from "react-dom"
import { usePathname, useSearchParams } from "next/navigation"
import { Check, Loader2, X, ThumbsUp, ThumbsDown, Send } from "lucide-react"
import { cn } from "@/lib/utils"
import { supabase } from "@/lib/supabase"
import axios from "axios"
import { sileo } from "@/lib/custom-toast"
import { useAuth } from "@/components/auth-provider"
import { trackEvent } from "@/lib/analytics"
import { useSquircle } from "@/lib/squircle"
import { Button } from "@/components/ui/button"

interface TriggerButtonProps {
    type: 'up' | 'down'
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => void
    isActive: boolean
}

function TriggerButton({ type, onClick, isActive }: TriggerButtonProps) {
    const ref = useSquircle<HTMLButtonElement>({
        radius: 12,
        smoothing: 0.85,
        border: { width: 1, color: isActive ? (type === 'up' ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)') : "rgba(255, 255, 255, 0.05)" }
    })

    return (
        <button
            ref={ref}
            onClick={onClick}
            className={cn(
                "flex h-11 w-11 items-center justify-center transition-all cursor-pointer outline-none border-none",
                isActive
                    ? (type === 'up' ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400")
                    : "bg-zinc-900/60 text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/80 active:scale-95"
            )}
            title={type === 'up' ? "Like Hprime" : "Dislike Hprime"}
        >
            {type === 'up' ? (
                <ThumbsUp className="w-[18px] h-[18px]" />
            ) : (
                <ThumbsDown className="w-[18px] h-[18px]" />
            )}
        </button>
    )
}

export function GlobalFeedbackButton() {
    const textRef = useRef<HTMLTextAreaElement>(null)
    const popoverRef = useRef<HTMLDivElement>(null)
    const [isOpen, setIsOpen] = useState(false)
    const [activeRating, setActiveRating] = useState<'up' | 'down' | null>(null)
    const [isSubmitted, setSubmissionState] = useState(false)
    const [isLoading, setLoadingState] = useState(false)
    const [isMounted, setIsMounted] = useState(false)
    const [triggerCoords, setTriggerCoords] = useState<{ top: number; right: number } | null>(null)
    
    const { user, isLoading: authLoading } = useAuth()
    const pathname = usePathname()
    const searchParams = useSearchParams()



    useLayoutEffect(() => {
        setIsMounted(true)
    }, [])

    // Close on ESC key press
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                handleClose()
            }
        }
        if (isOpen) {
            window.addEventListener("keydown", handleKeyDown)
        }
        return () => window.removeEventListener("keydown", handleKeyDown)
    }, [isOpen])

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
                const target = event.target as HTMLElement
                if (target.closest('.feedback-trigger-btn')) return
                handleClose()
            }
        }
        if (isOpen) {
            document.addEventListener("mousedown", handleClickOutside)
        }
        return () => {
            document.removeEventListener("mousedown", handleClickOutside)
        }
    }, [isOpen])

    // Close on scroll or resize to prevent alignment misalignment
    useEffect(() => {
        const handleScrollOrResize = () => {
            if (isOpen) {
                handleClose()
            }
        }
        if (isOpen) {
            window.addEventListener("scroll", handleScrollOrResize, { passive: true })
            window.addEventListener("resize", handleScrollOrResize)
        }
        return () => {
            window.removeEventListener("scroll", handleScrollOrResize)
            window.removeEventListener("resize", handleScrollOrResize)
        }
    }, [isOpen])

    const handleTrigger = (type: 'up' | 'down', element: HTMLButtonElement) => {
        if (isOpen && activeRating === type) {
            handleClose()
        } else {
            const rect = element.getBoundingClientRect()
            setTriggerCoords({
                top: rect.top,
                right: rect.right
            })
            setActiveRating(type)
            setIsOpen(true)
            setSubmissionState(false)
            // Auto focus textarea after render
            setTimeout(() => {
                textRef.current?.focus()
            }, 50)
        }
    }

    const handleClose = () => {
        setIsOpen(false)
        setTimeout(() => {
            setActiveRating(null)
            setSubmissionState(false)
            setLoadingState(false)
            setTriggerCoords(null)
        }, 200)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!activeRating) return

        const text = textRef.current?.value || ""
        if (text.length < 5) {
            sileo.error({ title: "Feedback Too Short", description: "Please provide at least 5 characters." })
            return
        }

        setLoadingState(true)
        try {
            const { data: { session } } = await supabase.auth.getSession()
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000"

            await axios.post(`${apiUrl}/v1/feedback`, {
                content: text,
                category: "general",
                pageUrl: window.location.href,
                metadata: {
                    viewport: `${window.innerWidth}x${window.innerHeight}`,
                    rating: activeRating,
                    ratingType: "thumbs"
                }
            }, {
                headers: { Authorization: session ? `Bearer ${session.access_token}` : "" }
            })

            trackEvent('Submitted Feedback', { rating: activeRating })
            setSubmissionState(true)

            // Auto close after 1.5 seconds on success
            setTimeout(() => {
                handleClose()
            }, 1500)

        } catch (err: unknown) {
            console.error(err)
            const errorObj = err as { response?: { data?: { error?: string } }; message?: string }
            const msg = errorObj.response?.data?.error || errorObj.message || "Failed to send feedback. Please try again."
            sileo.error({ title: "Feedback Failed", description: msg })
        } finally {
            setLoadingState(false)
        }
    }

    // Do not render feedback widget if not mounted or user is not logged in or on watch screen/modal
    const isPlaying = !!searchParams?.get('provider')
    if (!isMounted || !user || authLoading || pathname?.includes('/watch') || isPlaying) return null

    // Determine custom popover dimensions based on screen width
    const getDesktopCoords = () => {
        if (!triggerCoords) return {}
        const isLg = window.innerWidth >= 1024
        const isMd = window.innerWidth >= 768
        const width = isLg ? 380 : isMd ? 350 : 320
        return {
            position: 'fixed' as const,
            top: `${triggerCoords.top - 12}px`,
            left: `${triggerCoords.right - width}px`,
            transform: 'translateY(-100%)',
            width: `${width}px`
        }
    }

    const isMobile = window.innerWidth < 640

    return (
        <div className="relative flex items-center justify-start w-full select-none">
            {/* Inline Footer Thumbs triggers */}
            <div className="flex items-center gap-1.5 feedback-trigger-btn animate-in fade-in duration-300">
                <TriggerButton
                    type="up"
                    isActive={isOpen && activeRating === 'up'}
                    onClick={(e) => handleTrigger('up', e.currentTarget)}
                />
                <TriggerButton
                    type="down"
                    isActive={isOpen && activeRating === 'down'}
                    onClick={(e) => handleTrigger('down', e.currentTarget)}
                />
            </div>

            {/* Global Popover Portal Box (Rendered outside the footer tree) */}
            {isOpen && createPortal(
                <div
                    ref={popoverRef}
                    style={!isMobile ? getDesktopCoords() : undefined}
                    className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100vw-3rem)] max-w-[340px] sm:absolute sm:bottom-full sm:left-0 sm:right-auto sm:top-auto sm:translate-x-0 sm:translate-y-0 sm:mb-3 sm:w-[320px] md:w-[350px] lg:w-[380px] z-[200] text-left pointer-events-auto bg-neutral-950/70 backdrop-blur-md p-6 shadow-2xl rounded-2xl border border-white/10 animate-in fade-in zoom-in-95 duration-200"
                >
                    {/* Close button */}
                    <button
                        onClick={handleClose}
                        className="absolute top-4 right-4 p-1 rounded-full text-zinc-500 hover:text-white hover:bg-white/5 transition-all outline-none cursor-pointer"
                        title="Close"
                    >
                        <X className="w-4 h-4" strokeWidth={2.5} />
                    </button>

                    {isSubmitted ? (
                        /* Success State */
                        <div className="flex items-center gap-3 py-2 text-emerald-400 animate-in fade-in duration-200">
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/10 border border-emerald-500/20 shrink-0">
                                <Check strokeWidth={3} size={15} className="text-emerald-500" />
                            </div>
                            <div className="text-xs sm:text-sm font-bold font-sans">
                                Feedback received. Thanks!
                            </div>
                        </div>
                    ) : (
                        /* Details Input State */
                        <div className="space-y-3 pt-1">
                            <div className="pr-8 leading-tight">
                                <span className="text-base sm:text-lg font-bold text-zinc-200 font-sans block">
                                    {activeRating === 'up' ? "What did you like most?" : "What can we improve?"}
                                </span>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-3">
                                <textarea
                                    ref={textRef}
                                    placeholder="Type your message..."
                                    className="w-full h-24 sm:h-28 md:h-32 p-3 bg-zinc-950/40 border border-white/5 rounded-xl focus:border-white/20 focus:outline-0 outline-none resize-none transition-all text-xs sm:text-sm text-white placeholder-zinc-500 font-sans backdrop-blur-sm"
                                />

                                <div className="flex justify-end gap-2 items-center">
                                    <button
                                        type="button"
                                        onClick={handleClose}
                                        className="px-3 py-1.5 text-[10px] sm:text-xs font-bold text-zinc-400 hover:text-white transition-colors cursor-pointer outline-none"
                                    >
                                        Cancel
                                    </button>
                                    <Button
                                        type="submit"
                                        radius={8}
                                        smoothing={0.85}
                                        disabled={isLoading}
                                        className="bg-white hover:bg-neutral-200 text-black font-bold text-[10px] sm:text-xs h-7 sm:h-8 px-4 sm:px-5 shadow-sm cursor-pointer border-none"
                                    >
                                        {isLoading ? (
                                            <Loader2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 animate-spin text-black" />
                                        ) : (
                                            <>
                                                <Send className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-black" />
                                                <span>Send</span>
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </form>
                        </div>
                    )}
                </div>,
                document.body
            )}
        </div>
    )
}
