import { Sparkles } from "lucide-react"
import { AnimatedFace } from "@/components/animated-face"

interface SearchEmptyStateProps {
    query: string
    activeTab: 'search' | 'chat'
    onAskCurator: () => void
}

export function SearchEmptyState({ query, activeTab, onAskCurator }: SearchEmptyStateProps) {
    return (
        <div className="flex flex-col items-center py-10 md:py-20 text-center px-4">
            <div className="mb-6 opacity-100">
                <AnimatedFace className="w-20 h-20 md:w-24 md:h-24 text-white" />
            </div>
            <h3 className="text-xl font-medium text-white mb-2 tracking-tight">No direct matches found</h3>
            <div className="max-w-md space-y-8">
                <p className="text-white/50 text-base">
                    We couldn&apos;t find anything in the library for <span className="text-white font-medium">&quot;{query}&quot;</span>.
                </p>

                {activeTab === 'search' ? (
                    <div className="flex flex-col items-center gap-4 pt-6 mt-6 border-t border-white/5">
                        <p className="text-white/40 text-sm">
                            Looking for something specific? Let our AI find it for you.
                        </p>
                        <button
                            onClick={onAskCurator}
                            className="flex items-center gap-2 px-6 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-full transition-all text-sm font-medium active:scale-95 group"
                        >
                            <Sparkles className="w-4 h-4 text-red-500 group-hover:animate-pulse" />
                            Ask AI Curator
                        </button>
                    </div>
                ) : (
                    <div className="pt-6 mt-6 border-t border-white/5">
                        <p className="text-white/40 text-sm leading-loose">
                            Try describing the plot, actors, or a specific vibe.<br />
                            Example: <span className="italic text-white/60">&quot;A mind-bending sci-fi set in space&quot;</span>
                        </p>
                    </div>
                )}
            </div>
        </div>
    )
}
