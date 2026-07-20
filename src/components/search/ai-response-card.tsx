import { Sparkles } from "lucide-react"

interface AiResponseCardProps {
    message: string
    metadata?: {
        model?: string
        used_exa?: boolean
        intent?: string
    }
}

import { Enter } from "@/components/ui/enter"

export function AiResponseCard({ message, metadata }: AiResponseCardProps) {
    return (
        <Enter duration={1} y={20}>
            <div className="mb-12 max-w-4xl mx-auto px-4 md:px-0">
            <div className="flex items-start gap-4">
                <div className="mt-1">
                    <Sparkles className="w-5 h-5 text-red-500" />
                </div>
                <div className="space-y-3 flex-1">
                    <div className="prose prose-invert prose-p:text-white/90 prose-p:text-base prose-p:leading-relaxed selection:bg-red-600/40">
                        {message}
                    </div>

                    {/* Source Metadata */}
                    <div className="flex flex-wrap items-center gap-2 pt-3 text-[10px] font-mono tracking-wider">
                        <span className="px-2 py-1 rounded bg-red-500/10 text-red-400 border border-red-500/20">
                            🧠 {metadata?.model || "Llama 3.3 (70B)"}
                        </span>

                        {metadata?.used_exa ? (
                            <span className="px-2 py-1 rounded bg-teal-500/10 text-teal-300 border border-teal-500/20">
                                🌐 Exa.ai Neural Search
                            </span>
                        ) : (
                            <span className="px-2 py-1 rounded bg-blue-500/10 text-blue-300 border border-blue-500/20">
                                🗃️ TMDB Direct Search
                            </span>
                        )}

                        {metadata?.intent && (
                            <span className="px-2 py-1 rounded bg-white/5 text-white/50 border border-white/10 uppercase">
                                🎯 {metadata.intent}
                            </span>
                        )}
                    </div>
                </div>
            </div>
            </div>
        </Enter>
    )
}
