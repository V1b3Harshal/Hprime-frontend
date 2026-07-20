import * as React from "react"
import { useState } from "react"
import { Eye, EyeOff } from "lucide-react"
import { Input } from "@/components/ui/input"
import { useSquircle } from "@/lib/squircle"
import { cn } from "@/lib/utils"

interface NetflixInputProps extends React.ComponentProps<typeof Input> {
    label: string
    error?: string
    variant?: "dark" | "light"
}

export const NetflixInput = React.forwardRef<HTMLInputElement, NetflixInputProps>(
    ({ className, label, error, variant = "dark", ...props }, ref) => {
        const [showPassword, setShowPassword] = useState(false)
        const [focused, setFocused] = useState(false)
        const isLight = variant === "light"
        const hasValue = props.value !== undefined && props.value !== null && props.value !== "";

        const borderConfig = {
            width: 2,
            color: error
                ? "rgba(239, 68, 68, 0.7)"
                : focused
                    ? (isLight ? "rgba(0, 0, 0, 0.4)" : "rgba(255, 255, 255, 0.4)")
                    : (isLight ? "rgba(0, 0, 0, 0.1)" : "rgba(255, 255, 255, 0.1)")
        }

        const containerRef = useSquircle<HTMLDivElement>({
            radius: 12,
            smoothing: 0.85,
            border: borderConfig
        })

        return (
            <div className="relative w-full">
                <div
                    ref={containerRef}
                    className={cn(
                        "relative w-full h-14 transition-all duration-200",
                        isLight ? "bg-transparent text-black" : "bg-black/40 text-white",
                        error
                            ? "focus-within:ring-4 focus-within:ring-red-500/10"
                            : "focus-within:ring-4 focus-within:ring-white/5"
                    )}
                >
                    <input
                        ref={ref}
                        id={`input-${label}`}
                        placeholder=" "
                        {...props}
                        className={cn(
                            "peer w-full h-full bg-transparent px-4 pt-4 pb-1 text-base outline-none border-none",
                            "placeholder-transparent",
                            isLight ? "focus:placeholder-black/40" : "focus:placeholder-white/40",
                            props.type === "password" && "pr-12",
                            isLight ? "text-black" : "text-white",
                            className
                        )}
                        onFocus={(e) => {
                            setFocused(true)
                            props.onFocus?.(e)
                        }}
                        onBlur={(e) => {
                            setFocused(false)
                            props.onBlur?.(e)
                        }}
                        aria-invalid={!!error}
                        type={props.type === "password" && showPassword ? "text" : props.type}
                    />
                    {props.type === "password" && (
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className={cn(
                                "absolute right-4 top-1/2 -translate-y-1/2 z-20",
                                "text-muted-foreground hover:text-foreground transition-colors focus:outline-none cursor-pointer",
                                isLight ? "text-gray-500 hover:text-black" : "text-gray-400 hover:text-white"
                            )}
                            tabIndex={-1}
                        >
                            {showPassword ? (
                                <EyeOff className="h-5 w-5" />
                            ) : (
                                <Eye className="h-5 w-5" />
                            )}
                        </button>
                    )}
                    <label
                        htmlFor={`input-${label}`}
                        className={cn(
                            "absolute left-4 top-4 text-base transition-all duration-200 pointer-events-none select-none z-10",
                            "peer-focus:top-1 peer-focus:text-xs",
                            "peer-not-placeholder-shown:top-1 peer-not-placeholder-shown:text-xs",
                            "peer-autofill:top-1 peer-autofill:text-xs",
                            hasValue && "top-1 text-xs",
                            isLight
                                ? "text-black/70 peer-focus:text-black/70"
                                : "text-white/70 peer-focus:text-white/70"
                        )}
                    >
                        {label}
                    </label>
                </div>
                {error && (
                    <div className="flex items-start gap-1 mt-[6px] px-1 animate-in fade-in slide-in-from-top-1 duration-200">
                        <svg className="w-4 h-4 text-destructive shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <div className="text-destructive text-[13px] font-sans">
                            {error}
                        </div>
                    </div>
                )}
            </div>
        )
    }
)
NetflixInput.displayName = "NetflixInput"
