"use client"

import React, { useState } from "react"
import { Share2, Check } from "lucide-react"
import { sileo } from "@/lib/custom-toast"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { encodeShareToken } from "@/lib/obfuscation"

interface HeroShareButtonProps {
    id: string | number
    type: "movie" | "tv"
    title: string
    className?: string
}

export function HeroShareButton({ id, type, title, className }: HeroShareButtonProps) {
    const [copied, setCopied] = useState(false)

    const handleShare = async (e: React.MouseEvent) => {
        e.preventDefault()
        e.stopPropagation()

        // Generate an opaque, dynamically scrambled token for the SPA share link
        const token = encodeShareToken(Number(id), type)
        const shareUrl = `${window.location.origin}/?s=${token}`
        const shareData = {
            title: `Explore ${title} on Hprime`,
            text: `Check out the complete cast, reviews, and curated metadata for ${title} on Hprime!`,
            url: shareUrl,
        }

        // Check if the user is browsing on a mobile device
        const isMobile = typeof navigator !== "undefined" && 
            /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)

        try {
            // Only attempt native Web Share on mobile devices where it behaves predictably
            if (isMobile && navigator.share && navigator.canShare?.(shareData)) {
                await navigator.share(shareData)
            } else {
                // For desktop browsers, directly copy to clipboard to bypass clunky OS dialogs
                await navigator.clipboard.writeText(shareUrl)
                setCopied(true)
                sileo.success({
                    title: "Link Copied!",
                    description: "Media link has been copied to your clipboard.",
                })
                setTimeout(() => setCopied(false), 2000)
            }
        } catch (err) {
            // If the user cancelled/aborted the share sheet, ignore the error
            if ((err as Error).name === 'AbortError') {
                return
            }
            
            // Otherwise, fallback gracefully to clipboard copy
            console.warn("Native share failed, falling back to clipboard copy:", err)
            try {
                await navigator.clipboard.writeText(shareUrl)
                setCopied(true)
                sileo.success({
                    title: "Link Copied!",
                    description: "Media link has been copied to your clipboard.",
                })
                setTimeout(() => setCopied(false), 2000)
            } catch (fallbackErr) {
                console.error("Share clipboard fallback failed:", fallbackErr)
            }
        }
    }

    return (
        <Button
            variant="outline"
            size="icon"
            onClick={handleShare}
            className={cn("relative active:scale-90", className)}
            title="Share"
            radius={12}
            smoothing={0.85}
        >
            {copied ? (
                <Check className="size-5 text-emerald-500 animate-in zoom-in" />
            ) : (
                <Share2 className="size-5 text-white/80" />
            )}
            <span className="sr-only">Share</span>
        </Button>
    )
}
