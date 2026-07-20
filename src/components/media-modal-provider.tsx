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

function DeepLinkSync({ openModal }: { openModal: (id: number, type: "movie" | "tv") => void }) {
    const searchParams = useSearchParams()

    useEffect(() => {
        if (!searchParams) return
        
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
    }, [searchParams, openModal])

    return null
}

export function MediaModalProvider({ children }: { children: ReactNode }) {
    const { activePanel, openPanel, closePanel } = usePanel()
    const isOpen = activePanel === 'media-detail'
    const [mediaId, setMediaId] = useState<number | null>(null)
    const [mediaType, setMediaType] = useState<"movie" | "tv" | null>(null)
    const [initialData, setInitialData] = useState<MediaItemDetail | null>(null)
    const [activeRowId, setActiveRowId] = useState<string | null>(null)

    const openModal = (id: number, type: "movie" | "tv", data?: MediaItemDetail | null) => {
        setActiveRowId(null)
        setMediaId(id)
        setMediaType(type)
        setInitialData(data || null)
        openPanel('media-detail')
    }

    const closeModal = () => {
        if (isOpen) closePanel()
        setInitialData(null)
        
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

    useEffect(() => {
        if (isOpen) {
            setActiveRowId(null)
        }
    }, [isOpen])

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
            <Suspense fallback={null}>
                <DeepLinkSync openModal={openModal} />
            </Suspense>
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

export function useMediaModal() {
    const context = useContext(MediaModalContext)
    if (context === undefined) {
        throw new Error("useMediaModal must be used within a MediaModalProvider")
    }
    return context
}
