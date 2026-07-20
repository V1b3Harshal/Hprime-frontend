import { cn } from "@/lib/utils"

/**
 * RowSkeleton — Pixel-accurate clone of SwiperRow.
 * Same title height, same card widths (132px→180px→220px→300px), same aspect-[5/7] cards.
 * Same padding, same mask gradient fade.
 */
export function RowSkeleton({ className, noPadding = false }: { className?: string, noPadding?: boolean }) {
    return (
        <div className={cn("w-full mx-auto flex flex-col gap-1.5 md:gap-2 group/slider", className)}>
            {/* Row Title Skeleton — matches h2 leading-tight, aligned with page margins */}
            <div className={cn(
                "w-full max-w-[1920px] mx-auto",
                !noPadding ? "px-6 md:px-16 lg:px-[9.25rem]" : "px-[1.75rem] md:px-[2.25rem] lg:px-[2.5rem]"
            )}>
                <div className="h-5 md:h-6 w-36 md:w-48 bg-zinc-800 animate-pulse rounded-[4px] mb-1" />
            </div>

            {/* Slider Viewport Skeleton — matches the swiper structure */}
            <div className="relative w-full font-sans max-w-[1920px] mx-auto">
                <div className={cn(
                    "mx-auto w-full relative overflow-hidden",
                    !noPadding ? "max-w-[calc(100%-3rem)] md:max-w-[calc(100%-8rem)] lg:max-w-[calc(100%-18.5rem)]" : "max-w-full"
                )}>
                    {/* Simulated Horizontal Scroll List with exact same gaps and paddings */}
                    <div className="w-full flex overflow-x-hidden pl-[0.5rem] pr-[1.75rem] md:pr-[2.25rem] lg:pr-[2.5rem] gap-[0.5rem] md:gap-[0.75rem] lg:gap-[1rem] pb-3 md:pb-6">
                        {[...Array(7)].map((_, i) => (
                            <div
                                key={i}
                                className={cn(
                                    "flex-shrink-0 w-[calc((100%-1.0rem)/3)] max-w-[7rem] md:w-[calc((100%-3.0rem)/5)] md:max-w-[8.75rem] lg:w-[calc((100%-6.0rem)/7)] lg:max-w-[11.25rem] h-auto aspect-[2/3] relative rounded-[16px] overflow-hidden bg-zinc-800 animate-pulse"
                                )}
                            />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}
