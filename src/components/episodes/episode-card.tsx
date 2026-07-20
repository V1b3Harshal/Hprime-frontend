import React from "react"
import Image from "next/image"
import { Play } from "lucide-react"
import { cn } from "@/lib/utils"
import { formatShortDate } from "@/lib/date-utils"
import { useSquircle } from "@/lib/squircle"

export interface EpisodeCardProps {
    episode: any
    released: boolean
    episodeThumb: string | null
    isLastWatched: boolean
    historyItem: any
    onClick: () => void
}

export function EpisodeCard({ episode, released, episodeThumb, isLastWatched, historyItem, onClick }: EpisodeCardProps) {
    const cardRef = useSquircle<HTMLDivElement>({
        radius: 16,
        smoothing: 0.85,
        border: {
            width: 2,
            color: isLastWatched ? "rgba(229, 9, 20, 0.9)" : "rgba(255, 255, 255, 0.08)"
        }
    })

    return (
        <div
            onClick={onClick}
            className={cn(
                "group flex flex-col gap-3 cursor-pointer w-full h-full text-left",
                isLastWatched ? "opacity-100" : (released ? "opacity-100 hover:opacity-80 transition-opacity" : "opacity-50 cursor-not-allowed")
            )}
        >
            {/* Episode Thumbnail Wrapper */}
            <div 
                ref={cardRef} 
                className="relative w-full aspect-video shrink-0 bg-[#161616] overflow-hidden"
            >
                {episodeThumb ? (
                    <Image
                        src={episodeThumb}
                        alt={episode.name}
                        fill
                        sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        className="object-cover select-none pointer-events-none"
                        unoptimized
                    />
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-[#161616] text-white/20 text-xs font-semibold">
                        No Thumbnail
                    </div>
                )}

                {isLastWatched && (
                    <div className="absolute top-2 left-2 z-30 bg-red-600/90 text-white px-2.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest shadow-lg shadow-red-600/20 backdrop-blur-sm">
                        Resume
                    </div>
                )}

                {isLastWatched && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20 z-10 mx-[4px] mb-[4px] rounded-full overflow-hidden">
                        <div
                            className="h-full bg-red-600"
                            style={{ width: `${Math.max(historyItem?.completion_percentage ?? 0, 8)}%` }}
                        />
                    </div>
                )}

                {episode.runtime && (
                    <div className="absolute bottom-2 right-2 z-30 bg-black/80 px-1.5 py-0.5 rounded text-[9px] font-bold text-white backdrop-blur-sm border border-white/10">
                        {episode.runtime}m
                    </div>
                )}

                {!released && (
                    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 text-[10px] font-bold text-orange-500 uppercase tracking-widest backdrop-blur-sm">
                        Upcoming
                    </div>
                )}

                {released && (
                    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <Play className="w-8 h-8 text-white fill-white drop-shadow-lg" />
                    </div>
                )}
            </div>

            {/* Episode Text Content */}
            <div className="flex flex-col items-start min-w-0 px-1 mt-1 text-left">
                <h4 className={cn(
                    "font-bold text-xs sm:text-sm md:text-base line-clamp-1 transition-colors drop-shadow-sm tracking-wide text-left w-full",
                    isLastWatched ? "text-red-500" : "text-white group-hover:text-white"
                )}>
                    {episode.episodeNumber}. {episode.name}
                </h4>

                {episode.airDate && (
                    <span className="text-[10px] sm:text-xs md:text-sm text-white/60 font-medium tracking-wide">
                        {formatShortDate(episode.airDate)}
                    </span>
                )}
            </div>
        </div>
    )
}

export function EpisodeSkeletonCard() {
    const cardRef = useSquircle<HTMLDivElement>({
        radius: 16,
        smoothing: 0.85,
        border: { width: 2, color: "rgba(255, 255, 255, 0.05)" }
    })

    return (
        <div className="flex-shrink-0 w-[calc((100%-1rem)/2.5)] md:w-[calc((100%-2.25rem)/4)] lg:w-[calc((100%-4rem)/5)] px-1 select-none">
            <div ref={cardRef} className="w-full aspect-video shrink-0 bg-zinc-850 animate-pulse overflow-hidden" />
            <div className="flex flex-col items-center space-y-2 px-1 mt-3">
                <div className="w-3/4 h-4 md:h-5 bg-[#1e1e1e] rounded animate-pulse" />
                <div className="w-1/2 h-3 bg-[#1e1e1e] rounded animate-pulse" />
            </div>
        </div>
    )
}
