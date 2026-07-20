"use client"

import { useState, useRef } from "react"
import { z } from "zod"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { sileo } from "@/lib/custom-toast"
import { api } from "@/lib/api"
import { Loader2, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormMessage,
} from "@/components/ui/form"
import { NetflixInput } from "@/components/netflix-input"
import { useRateLimitTimer } from "@/hooks/use-rate-limit-timer"
import { Turnstile, TurnstileInstance } from "@/components/ui/turnstile"

// Use regex instead of deprecated z.string().email()
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const formSchema = z.object({
    email: z.string().regex(EMAIL_REGEX, { message: "Please enter a valid email address" }).min(5, { message: "Email is too short" }),
})

interface ForgotPasswordModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function ForgotPasswordModal({ isOpen, onClose }: ForgotPasswordModalProps) {
    const [isLoading, setIsLoading] = useState(false)
    const [emailSent, setEmailSent] = useState(false)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { isRateLimited, remainingSeconds, formattedTime, startCooldown } = useRateLimitTimer("forgot_password_modal")

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            email: "",
        },
    })

    const [attemptsRemaining, setAttemptsRemaining] = useState<number | null>(null)
    const [turnstileToken, setTurnstileToken] = useState<string>("")
    const turnstileRef = useRef<TurnstileInstance>(null)

    async function onSubmit(values: z.infer<typeof formSchema>) {
        if (isRateLimited) return

        if (!turnstileToken && process.env.NEXT_PUBLIC_CF_TURNSTILE_SITE_KEY) {
            sileo.error({ title: "Security Check Required", description: "Please complete the CAPTCHA to continue." })
            return
        }

        setIsLoading(true)
        setAttemptsRemaining(null)

        try {
            const response = await api.post('/v1/auth/forgot-password', {
                email: values.email,
                turnstileToken
            })

            // Allow checking remaining limit from success headers if exposed
            const remaining = response.headers['x-ratelimit-remaining'];
            if (remaining) {
                setAttemptsRemaining(parseInt(remaining, 10));
            }

            setEmailSent(true)
            sileo.success({ title: "Email Sent!", description: "Check your inbox for password reset instructions." })
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            if (error.response) {
                // Parse remaining attempts from error headers too
                const remaining = error.response.headers?.['x-ratelimit-remaining'];
                if (remaining) {
                    setAttemptsRemaining(parseInt(remaining, 10));
                }

                if (error.response.status === 429) {
                    const retryAfter = error.response.headers?.['retry-after']
                        ? parseInt(error.response.headers['retry-after'], 10)
                        : 60;

                    startCooldown(retryAfter);
                    // Toast handled by button state mainly, but can show toast too
                    sileo.error({ title: "Rate Limited", description: `Too many attempts. Please try again in ${retryAfter} seconds.` })
                    return
                }

                // Don't log expected operational errors
                if (error.response.status !== 404) {
                    console.error("Forgot Password Error:", error)
                }

                if (error.response.status === 404) {
                    sileo.error({ title: "Account Not Found", description: "No account exists with this email address." })
                    return
                }
                if (error.response.data?.message) {
                    sileo.error({ title: "Request Failed", description: error.response.data.message })
                    return
                }
            } else {
                console.error("Forgot Password Error:", error)
            }

            sileo.error({ title: "Unexpected Error", description: "An unexpected error occurred. Please try again." })
        } finally {
            // Always reset Turnstile so they get a fresh token for the next attempt
            turnstileRef.current?.reset()
            setTurnstileToken("")
            setIsLoading(false)
        }
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 animate-in fade-in duration-200">
            <div className="relative w-full max-w-[450px] bg-[#181818] rounded-[4px] p-8 md:p-16 shadow-2xl animate-in zoom-in-95 duration-200">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
                >
                    <X className="h-6 w-6" />
                </button>

                {emailSent ? (
                    <div className="text-center w-full">
                        <h2 className="text-[32px] font-bold text-white mb-4">Email Sent</h2>
                        <p className="text-[16px] text-[#b3b3b3] mb-8">
                            We have sent a password reset email to <b>{form.getValues().email}</b>.
                            Please check your inbox and click the link to reset your password.
                        </p>
                        <Button
                            onClick={() => {
                                setEmailSent(false)
                                form.reset()
                            }}
                            className="w-full h-[48px] bg-[#E50914] hover:bg-[#c11119] text-white text-[16px] font-medium rounded-[4px] mb-4"
                        >
                            Send again
                        </Button>
                        <div className="mt-4 text-[#737373] text-[16px]">
                            <button onClick={onClose} className="text-white hover:underline font-medium">
                                Back to Sign In
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        <h2 className="text-[32px] font-bold text-white mb-6">Forgot Password</h2>
                        <p className="text-[16px] text-[#b3b3b3] mb-8">
                            We will send you an email with instructions on how to reset your password.
                        </p>

                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(onSubmit)} className="w-full space-y-4">
                                <FormField
                                    control={form.control}
                                    name="email"
                                    render={({ field, fieldState }) => (
                                        <FormItem>
                                            <FormControl>
                                                <NetflixInput

                                                    label="Email"
                                                    disabled={isLoading || isRateLimited}
                                                    error={fieldState.error?.message}
                                                    className="bg-[#333] text-white placeholder-gray-400 border-none focus:bg-[#333]"
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage className="text-[#e87c03] text-[13px]" />
                                        </FormItem>
                                    )}
                                />

                                {attemptsRemaining !== null && attemptsRemaining < 3 && !isRateLimited && (
                                    <p className="text-[#e87c03] text-[13px] text-center">
                                        {attemptsRemaining} {attemptsRemaining === 1 ? 'attempt' : 'attempts'} remaining before cooldown.
                                    </p>
                                )}

                                <div className="flex justify-center my-4">
                                    <Turnstile 
                                        ref={turnstileRef}
                                        onSuccess={(token) => setTurnstileToken(token)}
                                        onError={(err) => {
                                            console.error("Captcha error", err)
                                            setTurnstileToken("")
                                        }}
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    className={`w-full h-[48px] text-white text-[16px] font-medium rounded-[4px] mt-2 transition-colors ${isRateLimited
                                        ? "bg-gray-500 cursor-not-allowed hover:bg-gray-500"
                                        : "bg-[#E50914] hover:bg-[#c11119]"
                                        }`}
                                    disabled={isLoading || isRateLimited}
                                >
                                    {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : (
                                        isRateLimited ? `Retry in ${formattedTime}` : "Email Me"
                                    )}
                                </Button>
                            </form>
                        </Form>
                    </>
                )}
            </div>
        </div>
    )
}
