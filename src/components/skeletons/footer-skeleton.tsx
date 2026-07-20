import { cn } from "@/lib/utils"

export function FooterSkeleton({ className }: { className?: string }) {
    return (
        <footer className={cn("w-full bg-transparent relative z-[60] px-6 md:px-16 lg:px-[9.25rem] pb-8 pt-2 md:pt-4 lg:pt-6", className)}>
            <div className="w-full max-w-[1920px] mx-auto overflow-hidden bg-neutral-900/30 border border-white/[0.08] shadow-2xl rounded-[28px]">
                <div className="px-6 py-10 sm:px-8 md:px-12 md:py-12">
                    <div className="grid grid-cols-2 gap-8 md:grid-cols-12 md:gap-8">
                        
                        {/* Brand Column */}
                        <div className="col-span-2 md:col-span-4 flex flex-col items-center md:items-start text-center md:text-left">
                            {/* Logo placeholder */}
                            <div className="mb-6 w-32 h-6 sm:h-8 bg-white/5 rounded-md animate-pulse" />
                            
                            {/* Paragraph lines placeholder */}
                            <div className="flex flex-col gap-2 w-full max-w-sm mb-8">
                                <div className="w-full h-3 bg-white/5 rounded animate-pulse" />
                                <div className="w-[90%] h-3 bg-white/5 rounded animate-pulse" />
                                <div className="w-[75%] h-3 bg-white/5 rounded animate-pulse" />
                            </div>

                            {/* Social buttons placeholder */}
                            <div className="flex items-center gap-3">
                                {[...Array(5)].map((_, i) => (
                                    <div key={i} className="h-10 w-10 bg-white/5 border border-white/5 rounded-xl animate-pulse" />
                                ))}
                            </div>
                        </div>

                        {/* Column 1: Explore */}
                        <div className="col-span-1 md:col-span-2 flex flex-col gap-4">
                            <div className="w-16 h-4 bg-white/5 rounded animate-pulse" />
                            <div className="flex flex-col gap-3">
                                {[...Array(4)].map((_, i) => (
                                    <div key={i} className="w-20 h-3 bg-white/5 rounded animate-pulse" />
                                ))}
                            </div>
                        </div>

                        {/* Column 2: Community */}
                        <div className="col-span-1 md:col-span-3 flex flex-col gap-4">
                            <div className="w-20 h-4 bg-white/5 rounded animate-pulse" />
                            <div className="flex flex-col gap-3">
                                {[...Array(3)].map((_, i) => (
                                    <div key={i} className="w-24 h-3 bg-white/5 rounded animate-pulse" />
                                ))}
                            </div>
                        </div>

                        {/* Column 3: Downloads */}
                        <div className="col-span-1 md:col-span-3 flex flex-col gap-4">
                            <div className="w-24 h-4 bg-white/5 rounded animate-pulse" />
                            <div className="flex items-center gap-1.5">
                                <div className="h-11 w-11 bg-white/5 border border-white/5 rounded-xl animate-pulse" />
                                <div className="h-11 w-11 bg-white/5 border border-white/5 rounded-xl animate-pulse" />
                            </div>
                        </div>

                    </div>
                </div>

                {/* Bottom Bar */}
                <div className="bg-neutral-950/60 px-8 py-6 md:px-12 rounded-b-[28px] border-t border-white/5">
                    <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
                        {/* Copyright placeholder */}
                        <div className="w-48 h-4 bg-white/5 rounded animate-pulse" />

                        {/* Crafted badge placeholder */}
                        <div className="w-36 h-8 bg-zinc-950/40 border border-white/5 rounded-full animate-pulse" />

                        {/* Legal links placeholder */}
                        <div className="flex items-center gap-4">
                            <div className="w-20 h-3 bg-white/5 rounded animate-pulse" />
                            <div className="bg-white/10 h-4 w-px" />
                            <div className="w-12 h-3 bg-white/5 rounded animate-pulse" />
                            <div className="bg-white/10 h-4 w-px" />
                            <div className="w-12 h-3 bg-white/5 rounded animate-pulse" />
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    )
}
