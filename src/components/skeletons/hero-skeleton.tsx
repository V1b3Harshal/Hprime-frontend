import { cn } from "@/lib/utils"

export function HeroSkeleton({ className }: { className?: string }) {
    return (
        <div className={cn("relative w-full flex justify-center px-2 md:px-8 pt-0 md:pt-4", className)}>
            <div 
                className={cn(
                    "w-full mx-auto overflow-hidden relative rounded-[28px]",
                    "h-[calc(100svh-56px)] md:h-[calc(100svh-88px)]"
                )}
                style={{
                    backgroundColor: '#0a0a0a',
                    borderTopLeftRadius: '24px',
                    borderTopRightRadius: '24px',
                    borderBottomLeftRadius: '12px',
                    borderBottomRightRadius: '12px',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.5)'
                }}
            >
                {/* Custom Dissolving Border System */}
                <div 
                    className="absolute top-0 left-0 right-0 h-[28px] z-10 pointer-events-none rounded-t-[24px]"
                    style={{
                        borderTop: '2px solid rgba(255,255,255,0.06)',
                        borderLeft: '1.5px solid rgba(255,255,255,0.06)',
                        borderRight: '1.5px solid rgba(255,255,255,0.06)',
                    }}
                />
                <div 
                    className="absolute top-[28px] left-0 w-[1.5px] bottom-0 z-10 pointer-events-none"
                    style={{
                        background: 'linear-gradient(to bottom, rgba(255,255,255,0.06) 0%, transparent 40%)'
                    }}
                />
                <div 
                    className="absolute top-[28px] right-0 w-[1.5px] bottom-0 z-10 pointer-events-none"
                    style={{
                        background: 'linear-gradient(to bottom, rgba(255,255,255,0.06) 0%, transparent 40%)'
                    }}
                />

                {/* Shimmer background */}
                <div className="absolute inset-0 bg-[#161616] animate-pulse" />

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

                {/* Floating Content Overlay */}
                <div className="absolute bottom-[30px] left-4 md:left-8 lg:left-[7.25rem] z-[10] max-w-[90%] sm:max-w-[400px] md:max-w-[500px] lg:max-w-[600px] flex flex-col justify-end items-start">
                    
                    {/* Brand Logo/Title Skeleton */}
                    <div className="mb-3">
                        <div className="w-[200px] sm:w-[260px] md:w-[320px] h-[50px] sm:h-[70px] md:h-[90px] bg-white/10 rounded-lg animate-pulse" />
                    </div>

                    {/* Metadata Row Skeleton */}
                    <div className="flex flex-row items-center gap-2 mb-3">
                        <div className="w-[48px] h-[24px] bg-white/10 rounded-[4px] animate-pulse" />
                        <div className="w-[56px] h-[24px] bg-white/10 rounded-[4px] animate-pulse" />
                        <div className="w-[32px] h-[24px] border border-white/10 rounded-[4px] animate-pulse" />
                    </div>

                    {/* Blurb Skeleton */}
                    <div className="flex flex-col gap-2 mb-4 w-full max-w-[95%] sm:max-w-[85%]">
                        <div className="w-full h-[14px] bg-white/10 rounded-sm animate-pulse" />
                        <div className="w-[80%] h-[14px] bg-white/10 rounded-sm animate-pulse" />
                    </div>

                    {/* Actions Skeleton */}
                    <div className="flex items-center gap-3 w-full">
                        {/* Play Button */}
                        <div className="w-[140px] h-[44px] rounded-full bg-white/20 animate-pulse" />
                        {/* Circle Action Button */}
                        <div className="w-[44px] h-[44px] rounded-full bg-white/10 animate-pulse" />
                        {/* Circle Action Button */}
                        <div className="w-[44px] h-[44px] rounded-full bg-white/10 animate-pulse" />
                    </div>
                </div>
            </div>
        </div>
    )
}
