import Link from "next/link"
import Image from "@/components/ui/ImageShim"
import { cn } from "@/lib/utils"
import { getTmdbImage } from "@/lib/image-utils"
import { MovieMetadata } from "@/types/movie"

interface MediaCardProps {
    data?: MovieMetadata
    className?: string
    onClick?: () => void
    showTypeBadge?: boolean
    priority?: boolean
    isLoading?: boolean
    aspectRatio?: string
    isActive?: boolean
}

import { usePrefetch } from "@/hooks/use-prefetch"
import { useMediaModal } from "@/components/media-modal-provider"
import { useKillSwitch } from "@/hooks/use-kill-switch"
import { useState, useEffect } from "react"

export function MediaCard({ data, className, onClick, showTypeBadge = false, priority = false, isLoading = false, aspectRatio = '2/3', isActive = false }: MediaCardProps) {
    const { prefetchMedia } = usePrefetch()
    const { isBanned } = useKillSwitch()
    
    const [realtimeProgress, setRealtimeProgress] = useState<number | undefined>(data?.completion_percentage)

    useEffect(() => {
        if (!data?.id) return;
        
        const handleProgressUpdate = (e: CustomEvent) => {
            if (e.detail.mediaId === data.id.toString()) {
                setRealtimeProgress(e.detail.completionPercentage);
            }
        };

        window.addEventListener('watch-progress-updated', handleProgressUpdate as EventListener);
        return () => window.removeEventListener('watch-progress-updated', handleProgressUpdate as EventListener);
    }, [data?.id]);
    
    if (data && isBanned(data.id)) return null;
    
    let modal: ReturnType<typeof useMediaModal> | null = null
    try {
        modal = useMediaModal()
    } catch (e) {
        // Safe fallback
    }

    if (isLoading) {
        return (
            <div
                className={cn("w-full rounded-[16px] sm:rounded-[20px] bg-[#1e1e1e] animate-pulse border border-white/5", className)}
                style={{ aspectRatio: '2/3', cornerShape: 'squircle' }}
            />
        )
    }

    if (!data) return null;

    const posterPath = data.posterPath || data.backdropPath
    const imageUrl = getTmdbImage(posterPath, 'w342')
    const type = data.type || "movie"

    const content = (
        <div
            className={cn(
                "relative w-full aspect-[2/3] overflow-hidden transition-all duration-300 rounded-[14px] sm:rounded-[18px] md:rounded-[22px] border bg-zinc-900/40",
                isActive 
                    ? "ring-2 ring-red-600 ring-offset-2 ring-offset-[#0d0d0d] border-red-600/80 scale-100" 
                    : "border-white/10 hover:border-white/25 hover:scale-[1.03]"
            )}
            style={{ cornerShape: 'squircle' }}
        >
            {imageUrl ? (
                <Image
                    src={imageUrl}
                    alt={data.title || 'Media Poster'}
                    fill
                    className="object-cover w-full h-full select-none pointer-events-none transition-transform duration-500 group-hover/card:scale-105"
                    sizes="(max-width: 640px) 130px, (max-width: 1024px) 180px, 220px"
                    priority={priority}
                    loading={priority ? 'eager' : 'lazy'}
                />
            ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-3 bg-gradient-to-br from-zinc-800 to-zinc-950 text-center select-none">
                    <span className="text-xs sm:text-sm font-semibold text-white/70 line-clamp-3">{data.title}</span>
                </div>
            )}

            {/* Type Badge Overlay */}
            {(showTypeBadge || type === 'person') && (
                <div
                    className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-black/70 backdrop-blur-md rounded-md text-[9px] font-black text-white/90 border border-white/10 uppercase tracking-wider z-10"
                >
                    {type === 'person' ? 'PERSON' : type === 'tv' ? 'TV' : 'MOVIE'}
                </div>
            )}

            {/* Progress Bar overlay */}
            {realtimeProgress !== undefined && realtimeProgress > 0 && (
                <div className="absolute bottom-2 left-2 right-2 h-1 bg-white/20 overflow-hidden z-10 rounded-full">
                    <div
                        className="h-full bg-red-600 rounded-full"
                        style={{ width: `${Math.max(realtimeProgress, 5)}%` }}
                    />
                </div>
            )}
        </div>
    )

    if (onClick) {
        return (
            <button
                onClick={(e) => {
                    e.preventDefault();
                    onClick?.();
                }}
                className={cn("relative block w-full focus:outline-none group/card hover:z-50", className)}
            >
                {content}
            </button>
        );
    }

    return (
        <button
            onClick={(e) => {
                e.preventDefault();
                if (modal) {
                    modal.openModal(data.id, type as "movie" | "tv", {
                        id: data.id,
                        title: data.title,
                        overview: data.overview || "",
                        posterPath: data.posterPath || null,
                        backdropPath: data.backdropPath || null,
                        voteAverage: data.voteAverage || 0,
                        releaseDate: data.releaseDate || "",
                        genres: data.genres || []
                    });
                }
            }}
            className={cn(
                "relative block text-left w-full focus:outline-none group/card",
                "hover:z-50",
                className
            )}
            tabIndex={0}
            onMouseEnter={() => prefetchMedia(type as 'movie' | 'tv', data.id)}
        >
            {content}
        </button>
    )
}
