import { History, Film, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"

export interface SearchChip {
    text: string
    type: 'title' | 'query'
}

interface LatestSearchesProps {
    trendingChips: SearchChip[]
    onChipClick: (chip: SearchChip) => void
}

import { Enter } from "@/components/ui/enter"

export function LatestSearches({ trendingChips, onChipClick }: LatestSearchesProps) {
    if (trendingChips.length === 0) return null;

    return (
        <Enter duration={1} y={20} delay={0.4} className="mt-8 space-y-4">
            <div className="flex items-center gap-2 border-b border-white/5 pb-2">
                <History className="w-4 h-4 text-white/40" />
                <h3 className="text-white font-extrabold text-xs sm:text-sm uppercase tracking-wider drop-shadow-sm">Trending Searches</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-4xl pt-2">
                {trendingChips.slice(0, 10).map((chip, i) => (
                    <button
                        key={`chip-${i}`}
                        onClick={() => onChipClick(chip)}
                        className="flex items-center justify-between p-4 bg-zinc-900/50 hover:bg-zinc-800 border border-white/5 rounded-xl transition-all duration-200 text-left cursor-pointer group outline-none"
                    >
                        <div className="flex items-center gap-4 min-w-0">
                            <span className="text-sm font-black text-white/20 group-hover:text-red-500 transition-colors">
                                {String(i + 1).padStart(2, '0')}
                            </span>
                            <span className="text-sm font-bold text-white/80 group-hover:text-white transition-colors truncate">
                                {chip.text}
                            </span>
                        </div>
                        <div className="text-white/20 group-hover:text-white/50 transition-colors shrink-0 ml-2">
                            {chip.type === 'title' ? (
                                <Film className="w-3.5 h-3.5" />
                            ) : (
                                <Sparkles className="w-3.5 h-3.5" />
                            )}
                        </div>
                    </button>
                ))}
            </div>
        </Enter>
    )
}
