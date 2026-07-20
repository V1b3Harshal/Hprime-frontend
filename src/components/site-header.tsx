"use client" // Build Trigger: Fresh deployment after git provider 500 error

import Link from "next/link"
import Image from "next/image"
import { cn } from "@/lib/utils"
import { useAuth } from "@/components/auth-provider"
import { Enter } from "@/components/ui/enter"
import { NavbarNotifications } from "@/components/navbar-notifications"
import { NavbarSettings } from "@/components/navbar-settings"
import { useSearchModal } from "@/components/search-modal-provider"
import { Button } from "@/components/ui/button"

import { Shield, Search, LineChart } from "lucide-react"

export function SiteHeader() {
    const { user, isLoading } = useAuth()
    const { openSearch, triggerRef } = useSearchModal()

    return (
        <header
            className={cn(
                // LAYOUT: Absolute positioning to float at top but scroll out of view
                "absolute top-0 left-0 right-0 z-[110] w-full",
                // HEIGHT: Netflix uses responsive heights: 56px mobile, 72px desktop
                "h-14 md:h-[72px]",
                // BACKGROUND: Transparent
                "bg-transparent"
            )}
        >
            {/* Header Content */}
            <div className="relative flex justify-between items-center w-full max-w-[1920px] mx-auto px-6 md:px-16 lg:px-[9.25rem] py-0 md:py-3 h-full pointer-events-auto">

                <div className="animate-in fade-in slide-in-from-top-2 duration-700 lg:translate-x-[1.5px]">
                    <Link href="/" className="flex-shrink-0 flex items-center opacity-60 hover:opacity-100 transition-opacity duration-300">
                        <div className="relative w-24 h-7 md:w-52 md:h-14">
                            <Image
                                src="/logo3.svg"
                                alt="Logo"
                                fill
                                className="object-contain"
                                priority
                                sizes="(max-width: 768px) 96px, 208px"
                            />
                        </div>
                    </Link>
                </div>

                {/* Auth Actions */}
                <div className="animate-in fade-in slide-in-from-top-2 duration-700 delay-150 fill-mode-both lg:-translate-x-[1px]">
                    {isLoading ? (
                        <div className="flex items-center gap-4 animate-in fade-in duration-300">
                            {/* Search skeleton */}
                            <div className="w-[18px] h-[18px] md:w-5 md:h-5 rounded-full bg-white/10 animate-pulse" />
                            {/* Notifications skeleton */}
                            <div className="w-5 h-5 md:w-6 md:h-6 rounded-full bg-white/10 animate-pulse" />
                            {/* Profile/Settings skeleton */}
                            <div className="w-8 h-8 md:w-9 md:h-9 rounded-xl bg-white/10 animate-pulse" />
                        </div>
                    ) : (
                        user ? (
                            <div className="flex items-center gap-2 md:gap-4 animate-in fade-in duration-300">
                                {(user?.user_metadata?.role === 'admin' || user?.app_metadata?.role === 'admin') && (
                                    <>
                                        <Button
                                            asChild
                                            radius={12}
                                            smoothing={0.85}
                                            className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:scale-105 active:scale-95 h-9 w-9 md:h-11 md:w-11 p-0 flex items-center justify-center cursor-pointer border-none"
                                        >
                                            <Link
                                                href={`${process.env.NEXT_PUBLIC_ADMIN_URL || "http://localhost:5173"}/analytics`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                title="Analytics Dashboard"
                                            >
                                                <LineChart className="w-[18px] h-[18px] md:w-5 md:h-5 text-white" />
                                            </Link>
                                        </Button>
                                        <Button
                                            asChild
                                            radius={12}
                                            smoothing={0.85}
                                            className="bg-red-600 hover:bg-red-700 text-white shadow-lg hover:scale-105 active:scale-95 h-9 w-9 md:h-11 md:w-11 p-0 flex items-center justify-center cursor-pointer border-none"
                                        >
                                            <Link
                                                href={process.env.NEXT_PUBLIC_ADMIN_URL || "http://localhost:5173"}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                title="Admin Console"
                                            >
                                                <Shield className="w-[18px] h-[18px] md:w-5 md:h-5 text-white" />
                                            </Link>
                                        </Button>
                                    </>
                                )}

                                <button
                                    ref={triggerRef}
                                    onClick={openSearch}
                                    className="hp-trigger group"
                                    title="Search"
                                >
                                    <Search className="w-[18px] h-[18px] md:w-5 md:h-5 text-white/50 group-hover:text-white transition-colors duration-200" />
                                </button>

                                <NavbarNotifications />

                                <NavbarSettings />
                            </div>
                        ) : (
                            <div className="hover:drop-shadow-[0_0_8px_rgba(255,255,255,0.35)] transition-all duration-300">
                                <Button
                                    asChild
                                    radius={24}
                                    smoothing={0.85}
                                    className="bg-white text-black hover:bg-zinc-200 font-bold text-xs md:text-sm tracking-wide uppercase shadow-md transition-all h-[32px] md:h-[40px] px-4 md:px-5 lg:h-[48px] lg:px-6 cursor-pointer border-none"
                                >
                                    <Link href="/login">
                                        Sign In
                                    </Link>
                                </Button>
                            </div>
                        )
                    )}
                </div>
            </div>
        </header>
    )
}