import { cn } from "@/lib/utils"

/**
 * SearchSkeleton — Matches the live SwiperRow output from search results.
 * Cards: same width (132px→220px), same aspect-[5/7], same rounded-[16px].
 */
export function SearchSkeleton() {
    return (
        <div className="space-y-8 md:space-y-12 animate-in fade-in duration-500 overflow-hidden">
            {[0, 1].map((row) => (
                <div key={row} className="space-y-3">
                    {/* Row title */}
                    <div className={cn(
                        "h-[25px] md:h-[32px] rounded-md bg-white/10 animate-pulse",
                        row === 0 ? "w-32 md:w-48" : "w-40 md:w-56"
                    )} />

                    {/* Cards */}
                    <div className="flex gap-1 overflow-hidden !py-2 !px-2">
                        {[...Array(7)].map((_, i) => (
                            <div
                                key={i}
                                className={cn(
                                    "flex-shrink-0",
                                    "w-[132px] md:w-[180px] lg:w-[220px] min-[1920px]:w-[300px]",
                                    i === 0 ? "pl-2 pr-1" : "px-1"
                                )}
                            >
                                <div
                                    className="w-full rounded-[16px] bg-[#1e1e1e] animate-pulse"
                                    style={{ aspectRatio: '5/7' }}
                                />
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    )
}
