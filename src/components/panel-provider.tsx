"use client"

import React, { createContext, useContext, useState, useCallback, useEffect } from "react"
import { createPortal } from "react-dom"
import { cn } from "@/lib/utils"
import { ChevronLeft } from "lucide-react"
import { useSquircle } from "@/lib/squircle"

export type PanelType = 'search' | 'notifications' | 'settings' | 'media-detail' | null

interface PanelContextType {
    activePanel: PanelType
    openPanel: (panel: PanelType) => void
    closePanel: () => void
}

const PanelContext = createContext<PanelContextType | undefined>(undefined)

export function UnifiedDrawerShell() {
    const { activePanel, closePanel } = usePanel()
    const isOpen = activePanel !== null
    const [mounted, setMounted] = useState(false)

    const panelRef = useSquircle<HTMLDivElement>({
        radius: 32,
        smoothing: 0.9,
        border: { width: 1.5, color: "rgba(255, 255, 255, 0.08)" },
        topOnly: true,
        deps: [isOpen]
    })

    useEffect(() => {
        setMounted(true)
    }, [])

    if (!mounted || typeof document === 'undefined') return null

    return createPortal(
        <div 
            className={cn(
                "fixed inset-0 z-50 flex items-end justify-center pt-14 md:pt-[88px] px-2 md:px-8 pb-0 pointer-events-none",
                isOpen ? "visible" : "invisible"
            )}
            aria-labelledby="modal-title" 
            role="dialog" 
            aria-modal="true"
        >
            {/* Backdrop Overlay (Dims screen behind the drawer) */}
            <div 
                className={cn(
                    "fixed inset-0 bg-black/60 transition-opacity duration-300 pointer-events-auto z-0",
                    isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
                )}
                onClick={closePanel}
            />

            {/* Modal Body Container */}
            <div 
                ref={panelRef}
                className={cn(
                    "relative w-full mx-auto overflow-hidden z-10 flex flex-col pointer-events-auto transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    "h-[calc(100dvh-56px)] md:h-[calc(100dvh-88px)]",
                    isOpen ? "translate-y-0 opacity-100" : "translate-y-full opacity-0"
                )}
                style={{
                    backgroundColor: 'rgba(10, 10, 10, 0.65)',
                    backdropFilter: 'blur(20px)',
                    WebkitBackdropFilter: 'blur(20px)',
                    WebkitMaskImage: 'linear-gradient(to bottom, #000 0%, #000 85%, transparent 100%)',
                    maskImage: 'linear-gradient(to bottom, #000 0%, #000 85%, transparent 100%)'
                }}
            >
                {/* Active Scrollable Content Mount Target */}
                <div id="hprime-drawer-content" className="flex-1 flex flex-col overflow-hidden relative bg-transparent z-10" />
            </div>
        </div>,
        document.body
    )
}

export function PanelProvider({ children }: { children: React.ReactNode }) {
    const [activePanel, setActivePanel] = useState<PanelType>(null)

    const openPanel = useCallback((panel: PanelType) => {
        setActivePanel(panel)
    }, [])

    const closePanel = useCallback(() => {
        setActivePanel(null)
    }, [])

    return (
        <PanelContext.Provider value={{ activePanel, openPanel, closePanel }}>
            {children}
            <UnifiedDrawerShell />
        </PanelContext.Provider>
    )
}

export function usePanel() {
    const context = useContext(PanelContext)
    if (context === undefined) {
        throw new Error("usePanel must be used within a PanelProvider")
    }
    return context
}
