"use client"

import * as React from "react"
import { MediaCard } from "@/components/media-card"
import { TVShow } from "@/types/tv"
import { Movie } from "@/types/movie"
import { cn } from "@/lib/utils"
import { RowSkeleton } from "@/components/skeletons/row-skeleton"
import { MovieMetadata } from "@/types/movie"
import { useMediaModal } from "@/components/media-modal-provider"
import { haptics } from "@/lib/haptics"
import { trackEvent } from "@/lib/analytics"

interface SwiperRowProps {
    title: string
    items: (TVShow | Movie)[]
    type?: "movie" | "tv" | "all"
    className?: string
    isLoading?: boolean
    limit?: number
    onItemClick?: (item: TVShow | Movie) => void
    noPadding?: boolean
    isPriorityRow?: boolean
}

export function SwiperRow({ title, items, type = "movie", className, isLoading, limit = 100, onItemClick, noPadding = false, isPriorityRow = false }: SwiperRowProps) {
    const containerRef = React.useRef<HTMLDivElement>(null);
    const [isBeginning, setIsBeginning] = React.useState(true);
    const [isEnd, setIsEnd] = React.useState(false);
    
    const modal = useMediaModal()

    const checkScroll = React.useCallback(() => {
        const el = containerRef.current
        if (!el) return
        setIsBeginning(el.scrollLeft <= 8)
        setIsEnd(el.scrollWidth - el.clientWidth - el.scrollLeft <= 8)
    }, [])

    React.useEffect(() => {
        const el = containerRef.current
        if (!el) return
        el.addEventListener("scroll", checkScroll, { passive: true })
        
        // Initial check after paint
        setTimeout(checkScroll, 150)

        window.addEventListener("resize", checkScroll)

        return () => {
            el.removeEventListener("scroll", checkScroll)
            window.removeEventListener("resize", checkScroll)
        }
    }, [items, checkScroll])

    const scroll = (direction: "left" | "right") => {
        haptics.light();
        const el = containerRef.current
        if (!el) return
        const scrollAmount = el.clientWidth * 0.75
        el.scrollBy({
            left: direction === "left" ? -scrollAmount : scrollAmount,
            behavior: "smooth"
        })
    }

    if (isLoading) {
        return <RowSkeleton className={className} noPadding={noPadding} />
    }

    if (!items || items.length === 0) return null

    const displayItems = items.slice(0, limit);

    return (
        <div className={cn("w-full mx-auto flex flex-col gap-1.5 md:gap-2 group/slider", className)}>
            {/* Title - Fluid H2 */}
            <div className={cn(
                "w-full max-w-[1920px] mx-auto", 
                !noPadding ? "px-6 md:px-16 lg:px-[9.25rem]" : "px-[1.75rem] md:px-[2.25rem] lg:px-[2.5rem]"
            )}>
                <h2 className="text-white flex items-center gap-3 group/title cursor-pointer w-fit leading-tight mb-0.5 text-base md:text-lg lg:text-xl font-semibold tracking-wide font-sans">
                    {title}
                </h2>
            </div>

            {/* Slider Container */}
            <div className="relative w-full font-sans max-w-[1920px] mx-auto">
                <style dangerouslySetInnerHTML={{ __html: `
                    .swiper-mask {
                        --left-mask: rgba(0, 0, 0, 0) 0px, rgba(0, 0, 0, 0) 1.0rem, rgba(0, 0, 0, 1) 2.5rem;
                        --right-mask: rgba(0, 0, 0, 1) calc(100% - 2.5rem), rgba(0, 0, 0, 0) calc(100% - 1.0rem), rgba(0, 0, 0, 0) 100%;
                        -webkit-mask-image: linear-gradient(to right, var(--left-mask), var(--right-mask));
                        mask-image: linear-gradient(to right, var(--left-mask), var(--right-mask));
                    }
                    .swiper-mask.is-beginning {
                        --left-mask: rgba(0, 0, 0, 1) 0px;
                    }
                    .swiper-mask.is-end {
                        --right-mask: rgba(0, 0, 0, 1) 100%;
                    }
                    @media (min-width: 768px) {
                        .swiper-mask {
                            --left-mask: rgba(0, 0, 0, 0) 0px, rgba(0, 0, 0, 0) 1.5rem, rgba(0, 0, 0, 1) 3.6rem;
                            --right-mask: rgba(0, 0, 0, 1) calc(100% - 3.6rem), rgba(0, 0, 0, 0) calc(100% - 1.5rem), rgba(0, 0, 0, 0) 100%;
                        }
                    }
                    @media (min-width: 1024px) {
                        .swiper-mask {
                            --left-mask: rgba(0, 0, 0, 0) 0px, rgba(0, 0, 0, 0) 1.75rem, rgba(0, 0, 0, 1) 4.5rem;
                            --right-mask: rgba(0, 0, 0, 1) calc(100% - 4.5rem), rgba(0, 0, 0, 0) calc(100% - 1.75rem), rgba(0, 0, 0, 0) 100%;
                        }
                    }
                `}} />
                
                {/* Viewport container: aligned exactly with the page layout margins */}
                <div className={cn(
                    "mx-auto w-full relative overflow-hidden",
                    !noPadding ? "max-w-[calc(100%-3rem)] md:max-w-[calc(100%-8rem)] lg:max-w-[calc(100%-18.5rem)]" : "max-w-full"
                )}>
                    {/* Native Snap Horizontal Scroll List */}
                    <div
                        ref={containerRef}
                        className={cn(
                            "swiper-mask w-full flex overflow-x-auto pb-3 md:pb-6 scroll-smooth snap-x snap-mandatory scrollbar-none [transform:translateZ(0)] pl-[0.5rem] pr-[1.75rem] md:pr-[2.25rem] lg:pr-[2.5rem] scroll-pl-[0.5rem] gap-[0.5rem] md:gap-[0.75rem] lg:gap-[1rem]",
                            isBeginning && "is-beginning",
                            isEnd && "is-end"
                        )}
                        onScroll={checkScroll}
                    >
                        {displayItems.map((item, index) => {
                            const dataObj = {
                                id: item.id,
                                title: (item as TVShow).name || (item as Movie).title || "Untitled",
                                originalTitle: (item as TVShow).originalName || (item as Movie).originalTitle || "",
                                overview: item.overview || "",
                                posterPath: item.posterPath,
                                backdropPath: item.backdropPath,
                                releaseDate: (item as TVShow).firstAirDate || (item as Movie).releaseDate || "",
                                voteAverage: item.voteAverage || 0,
                                voteCount: item.voteCount || 0,
                                popularity: item.popularity || 0,
                                type: ((item as unknown) as Record<string, string>).type as "movie" | "tv" | "person" || type,
                                adult: ((item as unknown) as Record<string, boolean>).adult || false,
                                genres: item.genres || []
                            } as MovieMetadata

                            return (
                                <div
                                    key={`${item.id}-${index}`}
                                    className="flex-shrink-0 w-[calc((100%-1.0rem)/3)] max-w-[7rem] md:w-[calc((100%-3.0rem)/5)] md:max-w-[8.75rem] lg:w-[calc((100%-6.0rem)/7)] lg:max-w-[11.25rem] h-auto aspect-[2/3] snap-start relative overflow-visible font-sans py-2"
                                >
                                    <div className="h-full">
                                        <MediaCard
                                            data={dataObj}
                                            className="w-full h-full"
                                            onClick={() => {
                                                trackEvent('Clicked Media in Category', {
                                                    media_title: dataObj.title,
                                                    category_name: title,
                                                    media_type: dataObj.type,
                                                    tmdb_id: item.id
                                                })
                                                if (onItemClick) {
                                                    onItemClick(item)
                                                } else if (modal) {
                                                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                                    modal.openModal(item.id, (dataObj.type as "movie" | "tv") || type, item as any)
                                                }
                                            }}
                                            priority={isPriorityRow && index < 6}
                                        />
                                    </div>
                                </div>
                            )
                        })}
                    </div>

                    {/* Left Navigation Button & Mask Overlay */}
                    <div 
                        className={cn(
                            "absolute z-30",
                            "top-4 bottom-[0.75rem] md:top-5 md:bottom-[1.25rem]",
                            "left-0",
                            "w-[1.75rem] md:w-[2.25rem] lg:w-[2.5rem]",
                            "bg-transparent",
                            "flex items-center justify-start pl-1 md:pl-2",
                            "transition-opacity duration-300 ease-in-out pointer-events-none",
                            isBeginning ? "opacity-0" : "opacity-100"
                        )}
                    >
                        <button
                            onClick={() => scroll("left")}
                            className="flex w-[1.25rem] md:w-[1.5rem] h-[6.5rem] md:h-[7.5rem] max-h-full rounded-[0.35rem] md:rounded-[0.5rem] bg-zinc-900/90 hover:bg-zinc-800 text-white/70 hover:text-white items-center justify-center transition-all pointer-events-auto cursor-pointer border-none shadow-md"
                            disabled={isBeginning}
                            aria-label="Previous"
                        >
                            <svg height="18" width="18" className="block md:w-6 md:h-6" fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path clipRule="evenodd" d="m8.414 12 7.293 7.293-1.414 1.414-8-8a1 1 0 0 1 0-1.414l8-8 1.414 1.414z" fill="currentColor" fillRule="evenodd" />
                            </svg>
                        </button>
                    </div>

                    {/* Right Navigation Button & Mask Overlay */}
                    <div 
                        className={cn(
                            "absolute z-30",
                            "top-4 bottom-[0.75rem] md:top-5 md:bottom-[1.25rem]",
                            "right-0",
                            "w-[1.75rem] md:w-[2.25rem] lg:w-[2.5rem]",
                            "bg-transparent",
                            "flex items-center justify-end pr-1 md:pr-2",
                            "transition-opacity duration-300 ease-in-out pointer-events-none",
                            isEnd ? "opacity-0" : "opacity-100"
                        )}
                    >
                        <button
                            onClick={() => scroll("right")}
                            className="flex w-[1.25rem] md:w-[1.5rem] h-[6.5rem] md:h-[7.5rem] max-h-full rounded-[0.35rem] md:rounded-[0.5rem] bg-zinc-900/90 hover:bg-zinc-800 text-white/70 hover:text-white items-center justify-center transition-all pointer-events-auto cursor-pointer border-none shadow-md"
                            disabled={isEnd}
                            aria-label="Next"
                        >
                            <svg height="18" width="18" className="block md:w-6 md:h-6" fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path clipRule="evenodd" d="m15.586 12-7.293 7.293 1.414 1.414 8-8a1 1 0 0 0 0-1.414l-8-8-1.414 1.414z" fill="currentColor" fillRule="evenodd" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
