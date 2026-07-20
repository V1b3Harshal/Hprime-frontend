import Link from "next/link"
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
                className={cn("w-full rounded-[16px] bg-[#1e1e1e] animate-pulse", className)}
                style={{ aspectRatio: '2/3' }}
            />
        )
    }

    if (!data) return null;

    const posterPath = data.posterPath || data.backdropPath
    const imageUrl = getTmdbImage(posterPath, 'w342')
    const type = data.type || "movie"
    const id = data.id

    const content = (
        <div
            className={cn(
                "relative w-full aspect-[2/3] transition-all duration-300",
                isActive ? "ring-2 ring-red-600 ring-offset-2 ring-offset-[#0d0d0d] scale-100" : ""
            )}
        >
            {/* Mobile SVG Image with Squircle Clip */}
            <svg viewBox="0 0 120 168" className="block md:hidden w-full h-full select-none pointer-events-none">
                <defs>
                    <clipPath id={`clip-mobile-${id}`}>
                        <path d="M 90.4 0 c 12.77 0 19.15 0 23.51 3.43 a 16 16 0 0 1 2.66 2.66 c 3.43 4.36 3.43 10.74 3.43 23.51 L 120 138.4 c 0 12.77 0 19.15 -3.43 23.51 a 16 16 0 0 1 -2.66 2.66 c -4.36 3.43 -10.74 3.43 -23.51 3.43 L 29.6 168 c -12.77 0 -19.15 0 -23.51 -3.43 a 16 16 0 0 1 -2.66 -2.66 c -3.43 -4.36 -3.43 -10.74 -3.43 -23.51 L 0 29.6 c 0 -12.77 0 -19.15 3.43 -23.51 a 16 16 0 0 1 2.66 -2.66 c 4.36 -3.43 10.74 -3.43 23.51 -3.43 Z" />
                    </clipPath>
                </defs>
                {imageUrl ? (
                    <image
                        href={imageUrl}
                        width="120"
                        height="168"
                        preserveAspectRatio="xMidYMid slice"
                        clipPath={`url(#clip-mobile-${id})`}
                        className="w-full h-full select-none pointer-events-none"
                    />
                ) : (
                    <rect width="120" height="168" fill="url(#fallback-grad)" clipPath={`url(#clip-mobile-${id})`} />
                )}
                <path
                    fill="none"
                    stroke={isActive ? "#E50914" : "rgba(255, 255, 255, 0.08)"}
                    strokeWidth="4" 
                    d="M 90.4 0 c 12.77 0 19.15 0 23.51 3.43 a 16 16 0 0 1 2.66 2.66 c 3.43 4.36 3.43 10.74 3.43 23.51 L 120 138.4 c 0 12.77 0 19.15 -3.43 23.51 a 16 16 0 0 1 -2.66 2.66 c -4.36 3.43 -10.74 3.43 -23.51 3.43 L 29.6 168 c -12.77 0 -19.15 0 -23.51 -3.43 a 16 16 0 0 1 -2.66 -2.66 c -3.43 -4.36 -3.43 -10.74 -3.43 -23.51 L 0 29.6 c 0 -12.77 0 -19.15 3.43 -23.51 a 16 16 0 0 1 2.66 -2.66 c 4.36 -3.43 10.74 -3.43 23.51 -3.43 Z"
                    vectorEffect="non-scaling-stroke"
                />
            </svg>

            {/* Tablet SVG Image with Squircle Clip */}
            <svg viewBox="0 0 160 224" className="hidden md:block lg:hidden w-full h-full select-none pointer-events-none">
                <defs>
                    <clipPath id={`clip-tablet-${id}`}>
                        <path d="M 123 0 c 15.96 0 23.94 0 29.38 4.29 a 20 20 0 0 1 3.32 3.32 c 4.29 5.45 4.29 13.42 4.29 29.38 L 160 187 c 0 15.96 0 23.94 -4.29 29.38 a 20 20 0 0 1 -3.32 3.32 c -5.45 4.29 -13.42 4.29 -29.38 4.29 L 37 224 c -15.96 0 -23.94 0 -29.38 -4.29 a 20 20 0 0 1 -3.32 -3.32 c -4.29 -5.45 -4.29 -13.42 -4.29 -29.38 L 0 37 c 0 -15.96 0 -23.94 4.29 -29.38 a 20 20 0 0 1 3.32 -3.32 c 5.45 -4.29 13.42 -4.29 29.38 -4.29 Z" />
                    </clipPath>
                </defs>
                {imageUrl ? (
                    <image
                        href={imageUrl}
                        width="160"
                        height="224"
                        preserveAspectRatio="xMidYMid slice"
                        clipPath={`url(#clip-tablet-${id})`}
                        className="w-full h-full select-none pointer-events-none"
                    />
                ) : (
                    <rect width="160" height="224" fill="url(#fallback-grad)" clipPath={`url(#clip-tablet-${id})`} />
                )}
                <path
                    fill="none"
                    stroke={isActive ? "#E50914" : "rgba(255, 255, 255, 0.08)"}
                    strokeWidth="4" 
                    d="M 123 0 c 15.96 0 23.94 0 29.38 4.29 a 20 20 0 0 1 3.32 3.32 c 4.29 5.45 4.29 13.42 4.29 29.38 L 160 187 c 0 15.96 0 23.94 -4.29 29.38 a 20 20 0 0 1 -3.32 3.32 c -5.45 4.29 -13.42 4.29 -29.38 4.29 L 37 224 c -15.96 0 -23.94 0 -29.38 -4.29 a 20 20 0 0 1 -3.32 -3.32 c -4.29 -5.45 -4.29 -13.42 -4.29 -29.38 L 0 37 c 0 -15.96 0 -23.94 4.29 -29.38 a 20 20 0 0 1 3.32 -3.32 c 5.45 -4.29 13.42 -4.29 29.38 -4.29 Z"
                    vectorEffect="non-scaling-stroke"
                />
            </svg>

            {/* Desktop SVG Image with Squircle Clip */}
            <svg viewBox="0 0 200 280" className="hidden lg:block w-full h-full select-none pointer-events-none">
                <defs>
                    <linearGradient id="fallback-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#1e1e1e" />
                        <stop offset="100%" stopColor="#2a2a2a" />
                    </linearGradient>
                    <clipPath id={`clip-desktop-${id}`}>
                        <path d="M 151.9 0 c 20.74 0 31.12 0 38.2 5.58 a 26 26 0 0 1 4.32 4.32 c 5.58 7.08 5.58 17.45 5.58 38.2 L 200 231.9 c 0 20.74 0 31.12 -5.58 38.2 a 26 26 0 0 1 -4.32 4.32 c -7.08 5.58 -17.45 5.58 -38.2 5.58 L 48.1 280 c -20.74 0 -31.12 0 -38.2 -5.58 a 26 26 0 0 1 -4.32 -4.32 c -5.58 -7.08 -5.58 -17.45 -5.58 -38.2 L 0 48.1 c 0 -20.74 0 -31.12 5.58 -38.2 a 26 26 0 0 1 4.32 -4.32 c 7.08 -5.58 17.45 -5.58 38.2 -5.58 Z" />
                    </clipPath>
                </defs>
                {imageUrl ? (
                    <image
                        href={imageUrl}
                        width="200"
                        height="280"
                        preserveAspectRatio="xMidYMid slice"
                        clipPath={`url(#clip-desktop-${id})`}
                        className="w-full h-full select-none pointer-events-none"
                    />
                ) : (
                    <rect width="200" height="280" fill="url(#fallback-grad)" clipPath={`url(#clip-desktop-${id})`} />
                )}
                <path
                    fill="none"
                    stroke={isActive ? "#E50914" : "rgba(255, 255, 255, 0.08)"}
                    strokeWidth="4" 
                    d="M 151.9 0 c 20.74 0 31.12 0 38.2 5.58 a 26 26 0 0 1 4.32 4.32 c 5.58 7.08 5.58 17.45 5.58 38.2 L 200 231.9 c 0 20.74 0 31.12 -5.58 38.2 a 26 26 0 0 1 -4.32 4.32 c -7.08 5.58 -17.45 5.58 -38.2 5.58 L 48.1 280 c -20.74 0 -31.12 0 -38.2 -5.58 a 26 26 0 0 1 -4.32 -4.32 c -5.58 -7.08 -5.58 -17.45 -5.58 -38.2 L 0 48.1 c 0 -20.74 0 -31.12 5.58 -38.2 a 26 26 0 0 1 4.32 -4.32 c 7.08 -5.58 17.45 -5.58 38.2 -5.58 Z"
                    vectorEffect="non-scaling-stroke"
                />
            </svg>

            {/* Type Badge Overlay */}
            {(showTypeBadge || type === 'person') && (
                <div
                    className="absolute top-3 left-3 px-2 py-0.5 bg-black/60 backdrop-blur-md rounded-md text-[9px] font-black text-white/90 border border-white/10 uppercase tracking-wider"
                    style={{ zIndex: 10 }}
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
