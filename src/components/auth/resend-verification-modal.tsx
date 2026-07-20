"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Loader2, CheckCircle2, X } from "lucide-react"
import { sileo } from "@/lib/custom-toast"
import { supabase } from "@/lib/supabase"
import { useRateLimitTimer } from "@/hooks/use-rate-limit-timer"

interface ResendVerificationModalProps {
    isOpen: boolean
    onClose: () => void
    email?: string
}

export function ResendVerificationModal({ isOpen, onClose, email: initialEmail }: ResendVerificationModalProps) {
    const [email, setEmail] = useState(initialEmail || "")
    const [isLoading, setIsLoading] = useState(false)
    const [isSuccess, setIsSuccess] = useState(false)
    const { isRateLimited, formattedTime, startCooldown } = useRateLimitTimer("resend_verification_limit")

    const handleResend = async () => {
        if (isRateLimited) return

        if (!email) {
            sileo.error({ title: "Email Required", description: "Please enter your email address" })
            return
        }

        setIsLoading(true)
        try {
            const { error } = await supabase.auth.resend({
                type: 'signup',
                email: email,
                options: {
                    emailRedirectTo: `${window.location.origin}/auth/confirm`
                }
            })

            if (error) {
                if (error.status === 429) {
                    startCooldown(86400)
                    sileo.error({ title: "Too Many Requests", description: "You can only request one verification email per day." })
                } else {
                    sileo.error({ title: "Resend Failed", description: (error as Error).message || "Failed to resend verification email" })
                    console.error("Resend error:", error)
                }
                return
            }

            setIsSuccess(true)
            startCooldown(86400)
            sileo.success({ title: "Email Sent!", description: "Please check your inbox." })
        } catch (e: unknown) {
            console.error("Unexpected resend error:", e)
            sileo.error({ title: "Unexpected Error", description: "An unexpected error occurred" })
        } finally {
            setIsLoading(false)
        }
    }

    const handleClose = () => {
        setEmail("")
        setIsSuccess(false)
        onClose()
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
                onClick={handleClose}
            />

            {/* Modal */}
            <div className="relative bg-[#181818] border border-zinc-800 rounded-md shadow-2xl max-w-md w-full p-8 animate-in fade-in zoom-in duration-200">
                {/* Close button */}
                <button
                    onClick={handleClose}
                    className="absolute top-4 right-4 text-zinc-400 hover:text-white transition-colors"
                >
                    <X className="h-6 w-6" />
                </button>

                <h2 className="text-2xl font-bold text-white mb-6">
                    Verify Your Email
                </h2>

                {isSuccess ? (
                    <div className="py-6 text-center space-y-5">
                        <div className="flex justify-center">
                            <div className="h-20 w-20 bg-green-900/20 rounded-full flex items-center justify-center border border-green-500/30">
                                <CheckCircle2 className="h-10 w-10 text-green-500" />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <p className="text-xl font-semibold text-white">Email Sent!</p>
                            <p className="text-[#b3b3b3] text-sm px-4">
                                Please check your inbox and click the verification link to activate your account.
                            </p>
                        </div>
                        <Button
                            onClick={handleClose}
                            className="w-full h-12 mt-4 bg-[#e50914] hover:bg-[#c11119] text-white font-medium text-[16px] rounded-[4px] transition-colors"
                        >
                            Return to Login
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-6">
                        <p className="text-[#b3b3b3] text-[15px] leading-relaxed">
                            It looks like you haven&apos;t verified your email address yet. Enter your email below to receive a new verification link.
                        </p>

                        <div className="space-y-2">
                            <Input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}

                                className="h-14 bg-[#333] border-none text-white focus-visible:ring-1 focus-visible:ring-white placeholder:text-zinc-500 rounded-[4px]"
                                disabled={isLoading}
                            />
                        </div>

                        <div className="flex gap-3 pt-4">
                            <Button
                                variant="outline"
                                onClick={handleClose}
                                className="flex-1 h-12 bg-transparent border border-zinc-700 text-white hover:bg-zinc-800 hover:text-white rounded-[4px] text-[16px]"
                                disabled={isLoading}
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={handleResend}
                                disabled={isLoading || !email || isRateLimited}
                                className={`flex-1 h-12 text-white rounded-[4px] text-[16px] font-medium ${
                                    isRateLimited ? "bg-gray-500 hover:bg-gray-600" : "bg-[#e50914] hover:bg-[#c11119]"
                                }`}
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                        Sending...
                                    </>
                                ) : isRateLimited ? (
                                    `Wait ${formattedTime}`
                                ) : (
                                    "Resend Email"
                                )}
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
