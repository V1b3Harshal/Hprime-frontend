"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { z } from "zod"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { sileo } from "@/lib/custom-toast"
import { Loader2, User, ImagePlus, X, AlertTriangle, Check } from "lucide-react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormMessage,
} from "@/components/ui/form"
import { supabase } from "@/lib/supabase"
import { api } from "@/lib/api"
import { useImageUpload } from "@/hooks/use-image-upload"
import { cn } from "@/lib/utils"
import { getAvatarUrl } from "@/lib/image-utils"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"

// Haptic feedback helper
const triggerHaptic = (pattern: number | number[] = 50) => {
    if (typeof window !== "undefined" && typeof navigator !== "undefined" && navigator.vibrate) {
        try {
            navigator.vibrate(pattern)
        } catch (e) {
            // Ignore if blocked or unsupported
        }
    }
}

const formSchema = z.object({
    displayName: z.string()
        .trim()
        .min(2, { message: "Name must be at least 2 characters" })
        .max(50, { message: "Name is too long" })
        .regex(/^[a-zA-Z\s]+$/, { message: "Only letters and spaces allowed" }),
    username: z.string()
        .trim()
        .min(3, { message: "Username must be at least 3 characters" })
        .max(15, { message: "Username is too long" })
        .regex(/^[a-zA-Z][a-zA-Z0-9_]*$/, { message: "Must start with a letter and contain only letters, numbers, and underscores" }),
})

interface OnboardingModalProps {
    isOpen: boolean;
    onClose: () => void;
    onComplete: () => void;
    initialData?: {
        username?: string;
        displayName?: string;
        avatar?: string;
    };
}

export function OnboardingModal({ isOpen, onClose: _onClose, onComplete, initialData }: OnboardingModalProps) {
    const [isSaving, setIsSaving] = useState(false)

    const imageUpload = useImageUpload({
        maxSizeMB: 5,
        maxWidth: 1024,
        maxHeight: 1024,
        quality: 0.85
    })

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            displayName: "",
            username: "",
        },
    })

    useEffect(() => {
        if (initialData?.displayName && initialData.displayName.toLowerCase() !== 'user') {
            form.setValue('displayName', initialData.displayName)
        }
        if (initialData?.username) {
            form.setValue('username', initialData.username)
        }
    }, [initialData, form])

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        triggerHaptic()
        const file = e.target.files?.[0]
        if (!file) return
        await imageUpload.selectFile(file)
        e.target.value = ''
    }

    async function onSubmit(values: z.infer<typeof formSchema>) {
        const hasNewAvatar = imageUpload.hasFile
        setIsSaving(true)

        try {
            let finalAvatarUrl = initialData?.avatar || ''

            if (hasNewAvatar) {
                const uploadedUrl = await imageUpload.upload(async (file, signal) => {
                    const formData = new FormData()
                    formData.append('avatar', file)

                    const { data } = await api.post('/v1/user/me/avatar', formData, {
                        signal,
                    })

                    if (!data?.success) {
                        throw new Error(data?.error?.message || "Failed to upload avatar")
                    }
                    return data.data.avatar as string
                })

                if (!uploadedUrl) return
                finalAvatarUrl = uploadedUrl
            }

            const { data: profileData } = await api.put('/v1/user/profile', {
                displayName: values.displayName,
                username: values.username,
            });

            if (!profileData?.success) {
                throw new Error("Failed to update profile");
            }

            await supabase.auth.updateUser({
                data: {
                    display_name: values.displayName,
                    avatar: finalAvatarUrl
                }
            })

            sileo.success({ title: "Welcome to HPrime!", description: "Your profile has been set up successfully." })
            imageUpload.reset()
            onComplete()
        } catch (error: unknown) {
            console.error("Onboarding error:", error)
            sileo.error({ title: "Save Failed", description: "Failed to save your profile. Please try again." })
        } finally {
            setIsSaving(false)
        }
    }

    if (!isOpen) return null

    const hasAvatar = !!imageUpload.preview || !!initialData?.avatar
    const showAvatarPreview = imageUpload.preview || getAvatarUrl(initialData?.avatar)
    const nameValue = form.watch("displayName") || ""
    const usernameValue = form.watch("username") || ""
    const isNameValid = nameValue.trim().length >= 2
    const isUsernameValid = usernameValue.trim().length >= 3 && /^[a-zA-Z][a-zA-Z0-9_]*$/.test(usernameValue)
    
    let buttonText = "Let's Go"
    if (!hasAvatar) buttonText = "Upload a profile picture"
    else if (!isNameValid) buttonText = "Enter your full name"
    else if (!isUsernameValid) buttonText = "Choose a valid username"

    const canSubmit = hasAvatar && isNameValid && isUsernameValid

    const handleFormSubmit = form.handleSubmit((data) => {
        if (!canSubmit) {
            triggerHaptic([50, 50, 50])
            return
        }
        triggerHaptic(50)
        onSubmit(data)
    })

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-md p-4 sm:p-6">
            <div className="relative w-full max-w-[480px] max-h-[100dvh] overflow-y-auto bg-[#0A0A0A] rounded-[28px] sm:rounded-[40px] p-6 sm:p-8 shadow-2xl custom-scrollbar">
                
                <div className="absolute inset-0 z-10 pointer-events-none rounded-[28px] sm:rounded-[40px] overflow-hidden">
                    <div 
                        className="absolute inset-x-0 top-0 h-[60%] border-t-[2px] border-l-[2px] border-r-[2px] border-white/20 rounded-t-[28px] sm:rounded-t-[40px]" 
                        style={{ WebkitMaskImage: 'linear-gradient(to bottom, black 0%, transparent 100%)', maskImage: 'linear-gradient(to bottom, black 0%, transparent 100%)' }} 
                    />
                </div>

                <div className="relative z-20">
                    <div className="flex flex-col items-center mb-6">
                        <div className="relative w-36 h-10 md:w-40 md:h-12 mb-4">
                            <Image src="/logo3.svg" alt="Hprime Logo" fill className="object-contain drop-shadow-2xl" priority />
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-none mb-2 text-center font-netflix">
                            Create Your Identity
                        </h2>
                        <p className="text-sm text-white/50 text-center font-medium font-netflix">
                            Personalize your cinematic journey to get started.
                        </p>
                    </div>

                    {imageUpload.error && (
                        <div className="flex items-center gap-2 p-3 mb-6 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
                            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                            {imageUpload.error}
                        </div>
                    )}

                    <div className="flex justify-center mb-6">
                        <div className="relative group">
                            <Avatar
                                className={cn(
                                    "relative w-24 h-24 sm:w-28 sm:h-28 flex flex-col items-center justify-center cursor-pointer transition-colors duration-200",
                                    showAvatarPreview ? "" : "bg-white/5 border-2 border-dashed border-white/30"
                                )}
                            >
                                <AvatarImage src={imageUpload.preview || getAvatarUrl(initialData?.avatar) || ''} alt="Profile" />
                                <AvatarFallback className="w-full h-full flex items-center justify-center bg-transparent">
                                    <User className="w-10 h-10 text-white/20" />
                                </AvatarFallback>
                                
                                {imageUpload.isCompressing || imageUpload.isUploading && (
                                    <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center backdrop-blur-sm z-10">
                                        <Loader2 className="w-6 h-6 text-white animate-spin" />
                                    </div>
                                )}
                            </Avatar>

                            {!imageUpload.hasFile ? (
                                <button type="button" onClick={() => document.getElementById('onboarding-avatar-input')?.click()}
                                    className="absolute -bottom-1 -right-1 w-10 h-10 bg-white text-black rounded-full flex items-center justify-center shadow-lg border-[4px] border-[#0A0A0A]">
                                    <ImagePlus className="w-5 h-5" />
                                </button>
                            ) : (
                                <button type="button" onClick={() => { triggerHaptic(); imageUpload.cancel(); }}
                                    className="absolute -bottom-1 -right-1 w-10 h-10 bg-zinc-800 rounded-full flex items-center justify-center border-[4px] border-[#0A0A0A]">
                                    <X className="w-4 h-4 text-white" />
                                </button>
                            )}

                            <input id="onboarding-avatar-input" type="file" className="hidden" accept="image/jpeg,image/png,image/webp" onChange={handleFileSelect} />
                        </div>
                    </div>

                    <Form {...form}>
                        <form onSubmit={handleFormSubmit} className="w-full space-y-6">
                            <FormField control={form.control} name="displayName" render={({ field, fieldState }) => {
                                const isValid = fieldState.isDirty && !fieldState.invalid && field.value.length >= 2;
                                const isError = fieldState.invalid && fieldState.isDirty;
                                return (
                                <FormItem>
                                    <FormControl>
                                        <div className="relative group">
                                            <input {...field} disabled={isSaving || imageUpload.isUploading} placeholder="Full Name" className={cn("w-full bg-transparent border-b-2 text-center text-xl tracking-wide font-bold placeholder:font-medium placeholder:text-white/20 focus:outline-none pb-2 transition-colors duration-200 font-netflix", isValid ? "border-green-500 text-white" : isError ? "border-red-500 text-red-100" : "border-white/20 text-white focus:border-white/80")} />
                                            {isValid && <Check className="absolute right-0 top-1 w-5 h-5 text-green-500" />}
                                        </div>
                                    </FormControl>
                                    <div className="h-5 flex items-start justify-center">
                                        {isError && <FormMessage className="text-red-500 text-xs font-medium m-0" />}
                                    </div>
                                </FormItem>
                            )}} />

                            <FormField control={form.control} name="username" render={({ field, fieldState }) => {
                                const isValid = fieldState.isDirty && !fieldState.invalid && field.value.length >= 3;
                                const isError = fieldState.invalid && fieldState.isDirty;
                                return (
                                <FormItem>
                                    <FormControl>
                                        <div className="relative group">
                                            <input {...field} disabled={isSaving || imageUpload.isUploading} placeholder="username" onChange={(e) => field.onChange(e.target.value.toLowerCase().replace(/\s/g, ''))} className={cn("w-full bg-transparent border-b-2 text-center text-xl tracking-wide font-bold placeholder:font-medium placeholder:text-white/20 focus:outline-none pb-2 transition-colors duration-200 font-netflix", isValid ? "border-green-500 text-white" : isError ? "border-red-500 text-red-100" : "border-white/20 text-white focus:border-white/80")} />
                                            {isValid && <Check className="absolute right-0 top-1 w-5 h-5 text-green-500" />}
                                        </div>
                                    </FormControl>
                                    <div className="h-5 flex items-start justify-center">
                                        {isError && <FormMessage className="text-red-500 text-xs font-medium m-0" />}
                                    </div>
                                </FormItem>
                            )}} />

                            <Button type="submit" disabled={isSaving || imageUpload.isUploading || !canSubmit} className={cn("w-full h-[50px] mt-2 text-[16px] font-semibold rounded-full shadow-[0_0_20px_rgba(255,255,255,0.15)] transition-colors font-netflix", canSubmit ? "bg-white hover:bg-white/90 text-black" : "bg-white/10 text-white/50 cursor-not-allowed shadow-none")}>
                                {(isSaving || imageUpload.isUploading) ? (
                                    <div className="flex items-center gap-2">
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        <span>Setting up...</span>
                                    </div>
                                ) : buttonText}
                            </Button>
                        </form>
                    </Form>
                </div>
            </div>
        </div>
    )
}

export function OnboardingModalSkeleton() {
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-md p-4 sm:p-6">
            <div className="relative w-full max-w-[480px] max-h-[100dvh] overflow-y-auto bg-[#0A0A0A] rounded-[28px] sm:rounded-[40px] p-6 sm:p-8 shadow-2xl overflow-hidden custom-scrollbar">
                <div className="absolute inset-0 z-10 pointer-events-none rounded-[28px] sm:rounded-[40px] overflow-hidden">
                    <div 
                        className="absolute inset-x-0 top-0 h-[60%] border-t-[2px] border-l-[2px] border-r-[2px] border-white/20 rounded-t-[28px] sm:rounded-t-[40px]" 
                        style={{ WebkitMaskImage: 'linear-gradient(to bottom, black 0%, transparent 100%)', maskImage: 'linear-gradient(to bottom, black 0%, transparent 100%)' }} 
                    />
                </div>
                <div className="relative z-20 w-full">
                    <div className="flex flex-col items-center mb-6">
                        <div className="relative w-32 h-8 sm:w-36 sm:h-10 md:w-40 md:h-12 mb-4 bg-white/5 animate-pulse rounded-md" />
                        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-none mb-2 text-center font-netflix">
                            Create Your Identity
                        </h2>
                        <p className="text-sm text-white/50 text-center font-medium font-netflix">
                            Personalize your cinematic journey to get started.
                        </p>
                    </div>

                    <div className="flex justify-center mb-6">
                        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-white/5 border border-white/10 animate-pulse" />
                    </div>

                    <div className="w-full space-y-5">
                        <div className="h-[40px] w-full bg-white/5 border-b-2 border-white/10 rounded-none animate-pulse" />
                        <div className="h-[40px] w-full bg-white/5 border-b-2 border-white/10 rounded-none animate-pulse" />
                        
                        <div className="h-[50px] w-full bg-white/10 rounded-full mt-8 animate-pulse" />
                    </div>
                </div>
            </div>
        </div>
    )
}
