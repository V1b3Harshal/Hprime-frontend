import React from "react"
import { cn } from "@/lib/utils"

interface SquirclePanelProps {
    children?: React.ReactNode
    className?: string
    radius?: number
    smoothing?: number
    borderWidth?: number
    borderColor?: string
    maskBottom?: boolean
    glass?: boolean
    deps?: any[]
}

export function SquirclePanel({
    children,
    className,
    radius = 32,
    borderWidth = 1.5,
    borderColor = "rgba(255, 255, 255, 0.08)",
    maskBottom = false,
    glass = false,
}: SquirclePanelProps) {
    return (
        <div 
            className={cn(
                "absolute inset-0 pointer-events-none z-0 overflow-hidden transition-all duration-200",
                className
            )}
            style={{
                borderRadius: `${radius}px`,
                cornerShape: 'squircle',
                border: `${borderWidth}px solid ${borderColor}`,
                backgroundColor: glass ? "rgba(10, 10, 10, 0.65)" : "#000",
                backdropFilter: glass ? "blur(20px)" : undefined,
                WebkitBackdropFilter: glass ? "blur(20px)" : undefined,
                WebkitMaskImage: maskBottom 
                    ? 'linear-gradient(to bottom, #000 0%, #000 70%, transparent 100%)' 
                    : undefined,
                maskImage: maskBottom 
                    ? 'linear-gradient(to bottom, #000 0%, #000 70%, transparent 100%)' 
                    : undefined,
            }}
        >
            {children}
        </div>
    )
}
