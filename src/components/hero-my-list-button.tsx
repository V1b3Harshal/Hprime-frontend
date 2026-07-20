"use client"

import React, { useState } from "react"
import { Bookmark, Loader2 } from "lucide-react"
import { useUserContent } from "@/hooks/use-user-content"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { haptics } from "@/lib/haptics"

interface HeroMyListButtonProps {
    id: string | number
    type: "movie" | "tv"
    title: string
    posterPath?: string
    className?: string
}

export function HeroMyListButton({ id, type, title, posterPath, className }: HeroMyListButtonProps) {
    const { isInMyList, toggleMyList } = useUserContent()
    const [isMutating, setIsMutating] = useState(false)
    
    const active = isInMyList(id)

    const handleToggle = async (e: React.MouseEvent) => {
        e.preventDefault()
        e.stopPropagation()
        active ? haptics.light() : haptics.success()
        setIsMutating(true)
        try {
            await toggleMyList({ id, type, title, posterPath })
        } finally {
            setIsMutating(false)
        }
    }

    return (
        <Button
            variant="outline"
            size="icon"
            onClick={handleToggle}
            disabled={isMutating}
            className={cn("relative active:scale-90", className)}
            title={active ? "Remove from My List" : "Add to My List"}
            radius={12}
            smoothing={0.85}
        >
            {isMutating ? (
                <Loader2 className="size-5 text-white animate-spin opacity-45" />
            ) : active ? (
                <Bookmark className="size-5 fill-blue-600 text-blue-600" />
            ) : (
                <Bookmark className="size-5 text-white/80" />
            )}
            <span className="sr-only">Bookmark</span>
        </Button>
    )
}
