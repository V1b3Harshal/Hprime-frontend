"use client"

import React, { createContext, useContext, useState, useEffect, ReactNode, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { MediaDetailModal, MediaItemDetail } from "@/components/media-detail-modal"
import { usePanel } from "@/components/panel-provider"
import { decodeShareToken } from "@/lib/obfuscation"

interface MediaModalContextType {
    isOpen: boolean
    mediaId: number | null
    mediaType: "movie" | "tv" | null
    initialData: MediaItemDetail | null
    openModal: (id: number, type: "movie" | "tv", initialData?: MediaItemDetail | null) => void
    closeModal: () => void
    
    // Inline expansion support
    activeRowId: string | null
    openExpansion: (rowId: string, id: number, type: "movie" | "tv", initialData?: MediaItemDetail | null) => void
    closeExpansion: () => void
}

const MediaModalContext = createContext<MediaModalContextType | undefined>(undefined)

function MediaModalProviderInner({ children }: { children: ReactNode }) {
    const { activePanel, openPanel, closePanel } = usePanel()
    const isOpen = activePanel === 'media-detail'
    const [mediaId, setMediaId] = useState<number | null>(null)
    const [mediaType, setMediaType] = useState<"movie" | "tv" | null>(null)
    const [initialData, setInitialData] = useState<MediaItemDetail | null>(null)
    
    const searchParams = useSearchParams()
    
    // Track which row is expanded inline
    const [activeRowId, setActiveRowId] = useState<string | null>(null)

    const openModal = (id: number, type: "movie" | "tv", data?: MediaItemDetail | null) => {
        setActiveRowId(null) // Close any open inline expansion
        setMediaId(id)
        setMediaType(type)
        setInitialData(data || null)
        openPanel('media-detail')
    }

    const closeModal = () => {
        if (isOpen) closePanel()
        setInitialData(null)
        
        // Clean URL parameters from SPA window state on modal close
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search)
            params.delete("mediaId")
            params.delete("type")
            params.delete("s")
            const newUrl = params.toString() ? `?${params.toString()}` : "/"
            window.history.replaceState(null, "", newUrl)
        }
    }

    const openExpansion = (rowId: string, id: number, type: "movie" | "tv", data?: MediaItemDetail | null) => {
        if (isOpen) closePanel()
        setActiveRowId(rowId)
        setMediaId(id)
        setMediaType(type)
        setInitialData(data || null)
    }

    const closeExpansion = () => {
        setActiveRowId(null)
        setMediaId(null)
        setMediaType(null)
        setInitialData(null)
    }

    // Automatically close inline expansion if modal opens
    useEffect(() => {
        if (isOpen) {
            setActiveRowId(null)
        }
    }, [isOpen])

    // Read query parameters on mount or parameter changes to auto-open modal (Deep Linking Support)
    useEffect(() => {
        if (!searchParams) return
        
        // 1. Prioritize dynamic obfuscated tokens (e.g. ?s=xyz)
        const sParam = searchParams.get("s")
        if (sParam) {
            const decoded = decodeShareToken(sParam)
            if (decoded) {
                const timer = setTimeout(() => {
                    openModal(decoded.id, decoded.type)
                }, 100)
                return () => clearTimeout(timer)
            }
        }

        // 2. Fallback to legacy plain text params (e.g. ?mediaId=123&type=movie)
        const mediaIdParam = searchParams.get("mediaId")
        const mediaTypeParam = searchParams.get("type")
        
        if (mediaIdParam && (mediaTypeParam === "movie" || mediaTypeParam === "tv")) {
            const parsedId = parseInt(mediaIdParam, 10)
            if (!isNaN(parsedId)) {
                const timer = setTimeout(() => {
                    openModal(parsedId, mediaTypeParam)
                }, 100)
                return () => clearTimeout(timer)
            }
        }
    }, [searchParams])

    return (
        <MediaModalContext.Provider value={{ 
            isOpen, 
            mediaId, 
            mediaType, 
            initialData, 
            openModal, 
            closeModal,
            activeRowId,
            openExpansion,
            closeExpansion
        }}>
            {children}
            <MediaDetailModal
                isOpen={isOpen}
                onClose={closeModal}
                mediaId={mediaId}
                mediaType={mediaType}
                initialData={initialData}
            />
        </MediaModalContext.Provider>
    )
}

export function MediaModalProvider({ children }: { children: ReactNode }) {
    return (
        <Suspense fallback={null}>
            <MediaModalProviderInner>{children}</MediaModalProviderInner>
        </Suspense>
    )
}

export function useMediaModal() {
    const context = useContext(MediaModalContext)
    if (context === undefined) {
        throw new Error("useMediaModal must be used within a MediaModalProvider")
    }
    return context
}
