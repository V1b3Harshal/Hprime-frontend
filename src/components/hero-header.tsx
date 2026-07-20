"use client"

import React from "react"
import Image from "next/image"
import { cn } from "@/lib/utils"
import { MediaItem, MediaType, getMediaTitle, isMovie } from "@/types/media"
import { getTmdbImage } from "@/lib/image-utils"
import { HeroSkeleton } from "@/components/skeletons/hero-skeleton"
import { HeroMyListButton } from "@/components/hero-my-list-button"
import { HeroShareButton } from "@/components/hero-share-button"
import { useMediaModal } from "@/components/media-modal-provider"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { SquirclePanel } from "@/components/ui/squircle-panel"

interface HeroHeaderProps {
    media: MediaItem
    type: MediaType
    isLoading?: boolean
    showPlayButton?: boolean
    onPlay?: () => void
}

export function HeroHeader({ media, type, isLoading, showPlayButton = true, onPlay }: HeroHeaderProps) {
    const modal = useMediaModal()
    const [dynamicLogo, setDynamicLogo] = React.useState<string | null>(null)



    React.useEffect(() => {
        setDynamicLogo(null) // Reset on media change
        if (!media || !media.id) return
        
        // If we already have a logo from props, skip fetch
        if (media.logoPath || (media as unknown as Record<string, unknown>).logo_path) return;

        let isMounted = true;
        const fetchLogo = async () => {
            try {
                // Fetch details which includes images using the smart API router
                const res = await api.get(`/${type === 'tv' ? 'tv' : 'movie'}/${media.id}?append_to_response=images`)
                const data = res.data?.data || res.data
                if (!isMounted) return;
                
                const images = data.images?.logos || [];
                if (images.length > 0) {
                    // Try to find English logo first, fallback to any
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    const enLogo = images.find((img: any) => img.iso_639_1 === 'en') || images[0];
                    if (enLogo && enLogo.file_path) {
                        setDynamicLogo(enLogo.file_path);
                    }
                }
            } catch (error) {
                console.error("[HeroHeader] Failed to fetch dynamic logo:", error)
            }
        }

        fetchLogo()
        return () => { isMounted = false }
    }, [media, type])

    // Early return if loading or media not present
    if (isLoading || !media) {
        return <HeroSkeleton />
    }

    const title = getMediaTitle(media, type)
    const backdropUrl = getTmdbImage(media.backdropPath || (media as unknown as Record<string, unknown>).backdrop_path as string || media.posterPath || (media as unknown as Record<string, unknown>).poster_path as string, 'w1280') || ""

    const logoPathRaw = media.logoPath || (media as unknown as Record<string, unknown>).logo_path as string || dynamicLogo
    const logoUrl = logoPathRaw ? getTmdbImage(logoPathRaw, 'w500') : null
    // Extract metadata
    const releaseDate = isMovie(media, type) ? media.releaseDate : media.firstAirDate;
    const year = releaseDate ? releaseDate.substring(0, 4) : "";
    const rating = media.voteAverage > 0 ? media.voteAverage.toFixed(1) : null;
    const overview = media.overview || "";

    return (
        <div className="relative w-full flex justify-center px-2 md:px-8 pt-0 md:pt-4" data-uia="hero">
            <div className={cn(
                "w-full mx-auto relative",
                "h-[calc(100svh-56px)] md:h-[calc(100svh-88px)]"
            )}>
                {/* Layer 1: Background & Border (Faded at bottom) */}
                <SquirclePanel
                    radius={28}
                    smoothing={0.85}
                    borderWidth={1.5}
                    borderColor="rgba(255, 255, 255, 0.08)"
                    maskBottom={true}
                >
                    {/* Backdrop Image */}
                    <div className="absolute inset-0 w-full h-full z-0">
                        {backdropUrl ? (
                            <div className="absolute inset-0 w-full h-full animate-in fade-in duration-1000">
                                <Image
                                    src={backdropUrl}
                                    alt={title || "Background"}
                                    fill
                                    className="object-cover"
                                    priority
                                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 100vw"
                                />
                            </div>
                        ) : null}
                    </div>

                    {/* Cinematic Gradient Masks */}
                    <div className="absolute inset-0 pointer-events-none z-[1]"
                        style={{
                            background: 'linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0.6) 20%, transparent 60%, rgba(0,0,0,0.4) 100%)'
                        }}
                    />
                    <div className="absolute inset-0 w-[80%] pointer-events-none z-[2]"
                        style={{
                            background: 'linear-gradient(to right, rgba(0,0,0,0.6) 0%, transparent 80%)'
                        }}
                    />
                </SquirclePanel>

                {/* Layer 2: Content Overlay (Fully Opaque) */}
                <div className="absolute bottom-[48px] md:bottom-[80px] left-4 md:left-8 lg:left-[7.25rem] right-[20px] z-10 max-w-[90%] sm:max-w-[400px] md:max-w-[500px] lg:max-w-[600px] flex flex-col justify-end items-start pointer-events-auto">
                    
                    {/* Brand Logo/Title */}
                    <div className="mb-3 animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-100 fill-mode-both">
                        {logoUrl ? (
                            <Image
                                src={logoUrl}
                                alt={`${title} logo`}
                                width={300}
                                height={100}
                                className="w-auto h-[50px] sm:h-[70px] md:h-[90px] object-contain object-left drop-shadow-lg"
                                priority
                            />
                        ) : (
                            <h1 className="text-white text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tighter drop-shadow-2xl leading-none text-left line-clamp-2">
                                {title}
                            </h1>
                        )}
                    </div>

                    {/* Metadata Row (Year, Rating, Quality) */}
                    <div className="flex flex-row items-center gap-2 mb-3 animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-200 fill-mode-both">
                        {year && (
                            <div className="flex items-center bg-white/10 px-2 py-1 rounded-[4px]">
                                <span className="text-[12px] text-white/80 font-bold">{year}</span>
                            </div>
                        )}
                        {rating && (
                            <div className="flex items-center bg-[#FFB800]/15 px-2 py-1 rounded-[4px]">
                                <svg className="w-3 h-3 text-[#FFB800] mr-1" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                                </svg>
                                <span className="text-[12px] text-[#FFB800] font-bold">{rating}</span>
                            </div>
                        )}
                        <div className="flex items-center border border-white/20 bg-transparent px-2 py-1 rounded-[4px]">
                            <span className="text-[12px] text-white/50 font-bold">HD</span>
                        </div>
                    </div>

                    {/* Blurb */}
                    <p className="text-[13px] sm:text-[14px] leading-relaxed text-white/70 mb-4 text-left line-clamp-2 max-w-[95%] sm:max-w-[85%] animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-300 fill-mode-both">
                        {overview}
                    </p>

                    {/* Actions */}
                    <div className="flex items-center gap-3 w-full animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-400 fill-mode-both">
                        {showPlayButton && (
                            <Button
                                onClick={onPlay ? onPlay : (e) => {
                                    e.preventDefault()
                                    modal.openModal(media.id, type === 'tv' ? 'tv' : 'movie')
                                }}
                                variant="primary"
                                radius={18}
                                className="h-11 px-5 sm:px-6 flex items-center justify-center gap-2 group shadow-lg shadow-red-650/15"
                            >
                                <span className="font-extrabold tracking-wide uppercase text-xs sm:text-sm">{onPlay ? "Play Now" : "Watch Now"}</span>
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5">
                                    <path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </Button>
                        )}

                        <HeroMyListButton
                            id={String(media.id)}
                            type={type === 'tv' ? 'tv' : 'movie'}
                            title={title || ""}
                            posterPath={media.posterPath || undefined}
                        />

                        <HeroShareButton
                            id={String(media.id)}
                            type={type === 'tv' ? 'tv' : 'movie'}
                            title={title || ""}
                        />
                    </div>
                </div>
            </div>
        </div>
    )
}
