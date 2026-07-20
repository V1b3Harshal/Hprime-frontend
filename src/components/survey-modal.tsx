"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { useAuth } from "@/components/auth-provider"
import { Loader2, X, Send } from "lucide-react"
import { sileo } from "@/lib/custom-toast"

type SurveyQuestion = {
    question: string;
    type: 'rating' | 'text' | 'multiple_choice';
    options?: string[];
};

type Survey = {
    id: string;
    title: string;
    questions: SurveyQuestion[];
};

export function SurveyModal() {
    const { user } = useAuth()
    const queryClient = useQueryClient()
    const [answers, setAnswers] = useState<Record<number, string | number>>({})
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)

    // Poll every 5 minutes if user is active
    const { data: survey, isLoading } = useQuery<Survey | null>({
        queryKey: ['pending-survey'],
        queryFn: async () => {
            const res = await api.get('/v1/notifications/pending-survey')
            return res.data || null
        },
        enabled: !!user,
        refetchInterval: 5 * 60 * 1000,
        staleTime: 60 * 1000
    })

    const submitMutation = useMutation({
        mutationFn: async ({ skipped }: { skipped?: boolean }) => {
            if (!survey) return
            await api.post('/v1/notifications/survey-response', {
                survey_id: survey.id,
                answers,
                skipped
            })
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['pending-survey'] })
        }
    })

    if (isLoading || !survey || !survey.questions?.length) {
        return null
    }

    const currentQuestion = survey.questions[currentQuestionIndex]
    const isLastQuestion = currentQuestionIndex === survey.questions.length - 1

    const handleNextOrSubmit = () => {
        if (isLastQuestion) {
            submitMutation.mutate({ skipped: false })
            sileo.success({ title: "Survey Submitted", description: "Thank you for your feedback!" })
        } else {
            setCurrentQuestionIndex(prev => prev + 1)
        }
    }

    const handleSkip = () => {
        submitMutation.mutate({ skipped: true })
        sileo.info({ title: "Survey Skipped", description: "Maybe next time." })
    }

    return (
        <div className="fixed inset-0 z-[250] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-300">
            <div className="bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden relative flex flex-col">
                <button 
                    onClick={handleSkip}
                    className="absolute top-4 right-4 text-white/40 hover:text-white bg-white/5 hover:bg-white/10 rounded-full p-2 transition-colors"
                >
                    <X className="w-5 h-5" />
                </button>
                
                <div className="p-6 pb-2">
                    <h2 className="text-xl font-bold text-white mb-1">{survey.title}</h2>
                    <div className="text-sm text-zinc-400 font-medium tracking-wide">
                        Question {currentQuestionIndex + 1} of {survey.questions.length}
                    </div>
                </div>

                <div className="p-6 pt-4 flex-1">
                    <h3 className="text-lg font-medium text-white mb-6 leading-snug">
                        {currentQuestion.question}
                    </h3>
                    
                    {currentQuestion.type === 'rating' && (
                        <div className="flex justify-between items-center bg-zinc-950/50 p-2 rounded-xl border border-white/5">
                            {[1, 2, 3, 4, 5].map((rating) => (
                                <button
                                    key={rating}
                                    onClick={() => setAnswers(prev => ({ ...prev, [currentQuestionIndex]: rating }))}
                                    className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-semibold transition-all ${
                                        answers[currentQuestionIndex] === rating 
                                        ? 'bg-red-600 text-white scale-110 shadow-lg shadow-red-900/50' 
                                        : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'
                                    }`}
                                >
                                    {rating}
                                </button>
                            ))}
                        </div>
                    )}

                    {currentQuestion.type === 'text' && (
                        <textarea 
                            autoFocus
                            placeholder="Your thoughts..."
                            className="w-full bg-zinc-950/50 border border-white/10 rounded-xl p-4 text-white placeholder-zinc-500 focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/50 transition-all min-h-[120px] resize-none"
                            value={answers[currentQuestionIndex] || ''}
                            onChange={(e) => setAnswers(prev => ({ ...prev, [currentQuestionIndex]: e.target.value }))}
                        />
                    )}

                    {currentQuestion.type === 'multiple_choice' && currentQuestion.options && (
                        <div className="flex flex-col gap-2">
                            {currentQuestion.options.map((option, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => setAnswers(prev => ({ ...prev, [currentQuestionIndex]: option }))}
                                    className={`w-full text-left px-4 py-3 rounded-xl border transition-all ${
                                        answers[currentQuestionIndex] === option
                                        ? 'bg-red-600/20 border-red-500/50 text-white'
                                        : 'bg-zinc-950/50 border-white/10 text-zinc-300 hover:bg-zinc-800 hover:border-white/20'
                                    }`}
                                >
                                    {option}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className="p-6 pt-2 flex items-center justify-between gap-4 mt-4">
                    <button 
                        onClick={handleSkip}
                        className="text-sm font-medium text-zinc-500 hover:text-zinc-300 transition-colors"
                        disabled={submitMutation.isPending}
                    >
                        Skip
                    </button>
                    
                    <button 
                        onClick={handleNextOrSubmit}
                        disabled={!answers[currentQuestionIndex] || submitMutation.isPending}
                        className="flex items-center gap-2 px-6 py-2.5 bg-red-600 text-white rounded-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-red-700 transition-all shadow-lg shadow-red-900/20"
                    >
                        {submitMutation.isPending ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                            <>
                                {isLastQuestion ? 'Submit' : 'Next'}
                                <Send className="w-4 h-4 ml-1" />
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    )
}
