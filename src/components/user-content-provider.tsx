"use client"

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react"
import { api } from "@/lib/api"
import { useAuth } from "@/components/auth-provider"

export interface UserMediaItem {
    id: string
    content_id: string
    title: string
    posterPath?: string
    backdropPath?: string
    type: "movie" | "tv"
    progress?: number
    watched_duration?: number
    total_duration?: number
    completion_percentage?: number
    last_watched?: string
    season?: number
    episode?: number
}

interface UserContentContextType {
    myList: UserMediaItem[]
    continueWatching: UserMediaItem[]
    loadingMyList: boolean
    loadingCW: boolean
    isInMyList: (id: string | number) => boolean
    toggleMyList: (item: { id: string | number; type: "movie" | "tv"; title: string; posterPath?: string }) => Promise<void>
    addToContinueWatching: (item: { 
        id: string | number
        type: "movie" | "tv"
        title?: string
        posterPath?: string
        backdropPath?: string
        season?: number
        episode?: number
        watched_duration?: number
        total_duration?: number
        completion_percentage?: number
    }) => void
    refetch: () => void
}

const UserContentContext = createContext<UserContentContextType | undefined>(undefined)

function normalizeItem(raw: Record<string, unknown>): UserMediaItem {
    const contentId = String(raw.content_id || raw.contentId || raw.id || "")
    const type = (raw.content_type || raw.contentType || raw.media_type || raw.type || "movie") as "movie" | "tv"
    
    // Parse season and episode from content_id if TV show
    let rootId = contentId
    let season: number | undefined
    let episode: number | undefined
    
    if (type === "tv" && contentId.includes("-")) {
        const parts = contentId.split("-")
        rootId = parts[0]
        season = parseInt(parts[1], 10)
        episode = parseInt(parts[2], 10)
    }
    
    const completion_percentage = typeof raw.completion_percentage === "number"
        ? raw.completion_percentage
        : typeof raw.progress === "number"
            ? raw.progress
            : 0

    return {
        id: rootId,
        content_id: contentId,
        title: (raw.title || raw.name || "Untitled") as string,
        posterPath: (raw.posterPath || raw.poster_path) as string | undefined,
        backdropPath: (raw.backdropPath || raw.backdrop_path) as string | undefined,
        type,
        progress: completion_percentage,
        watched_duration: typeof raw.watched_duration === "number" ? raw.watched_duration : undefined,
        total_duration: typeof raw.total_duration === "number" ? raw.total_duration : undefined,
        completion_percentage,
        last_watched: raw.last_watched as string | undefined,
        season,
        episode,
    }
}

const getTimestamp = (isoOrDbString?: string) => {
    if (!isoOrDbString) return 0
    const parsed = Date.parse(isoOrDbString)
    return isNaN(parsed) ? 0 : parsed
}

export function UserContentProvider({ children }: { children: React.ReactNode }) {
    const { user } = useAuth()
    const userId = user?.id
    const [myList, setMyList] = useState<UserMediaItem[]>([])
    const [continueWatching, setContinueWatching] = useState<UserMediaItem[]>([])
    const [loadingMyList, setLoadingMyList] = useState(true)
    const [loadingCW, setLoadingCW] = useState(true)
    const myListIdSet = useRef<Set<string>>(new Set())
    const fetchCount = useRef(0)

    const fetchData = useCallback(async () => {
        if (!userId) {
            setMyList([])
            setContinueWatching([])
            setLoadingMyList(false)
            setLoadingCW(false)
            myListIdSet.current = new Set()
            return
        }

        const tick = ++fetchCount.current

        // Fetch My List (Watchlist)
        try {
            const resp = await api.get("/v1/user/watchlist")
            if (tick !== fetchCount.current) return
            const raw: Record<string, unknown>[] = resp.data?.data || resp.data || []
            const items = Array.isArray(raw) ? raw.map(normalizeItem) : []
            setMyList(items)
            myListIdSet.current = new Set(items.map(i => String(i.id)))
        } catch (err) {
            console.warn("Failed to fetch watchlist, keeping existing data:", err)
        } finally {
            if (tick === fetchCount.current) setLoadingMyList(false)
        }

        // Fetch continue-watching (limit 20)
        try {
            const resp = await api.get("/v1/user/continue-watching?limit=20")
            if (tick !== fetchCount.current) return
            const raw: Record<string, unknown>[] = resp.data?.data || resp.data || []
            
            // Normalize all items
            const normalized = Array.isArray(raw) ? raw.map(normalizeItem) : []
            
            // Dedupe by root TMDB ID — keep the most recently watched episode per show
            const uniqueItems: UserMediaItem[] = []
            const seenRootIds = new Set<string>()
            for (const item of normalized) {
                const rootId = String(item.id)
                if (!seenRootIds.has(rootId)) {
                    seenRootIds.add(rootId)
                    uniqueItems.push(item)
                }
            }
            
            // Reconcile function to merge optimistic updates with server responses
            const reconcile = (serverList: UserMediaItem[], localList: UserMediaItem[]): UserMediaItem[] => {
                const reconciled = serverList.map(serverItem => {
                    const localItem = localList.find(i => String(i.id) === String(serverItem.id))
                    if (localItem) {
                        const localTime = getTimestamp(localItem.last_watched)
                        const serverTime = getTimestamp(serverItem.last_watched)
                        if (localTime > serverTime) {
                            return localItem
                        }
                    }
                    return serverItem
                })

                const serverIds = new Set(reconciled.map(i => String(i.id)))
                const justStarted = localList.filter(i => !serverIds.has(String(i.id)))

                return [...justStarted, ...reconciled]
                    .sort((a, b) => getTimestamp(b.last_watched) - getTimestamp(a.last_watched))
                    .slice(0, 20)
            }

            // Server now returns title + poster_path + backdrop_path directly — no TMDB enrichment needed
            // However, legacy items might be missing posterPath, so we enrich them in the background
            const legacyItems = uniqueItems.filter(item => !item.posterPath)
            if (legacyItems.length > 0) {
                // Set initial items with reconciliation so UI is instantly responsive (no blank poster lag)
                setContinueWatching(prev => reconcile(uniqueItems, prev))

                // Perform enrichment in background
                Promise.allSettled(
                    legacyItems.map(async (item) => {
                        try {
                            const detailsResp = await api.get(`/${item.type}/${item.id}`)
                            const details = detailsResp.data?.data || detailsResp.data
                            if (details) {
                                return {
                                    id: item.id,
                                    posterPath: details.posterPath || details.poster_path || undefined,
                                    backdropPath: details.backdropPath || details.backdrop_path || undefined,
                                    title: details.title || details.name || item.title
                                }
                            }
                        } catch (e) {
                            console.warn(`Failed to enrich legacy content details for ${item.type} ${item.id}:`, e)
                        }
                        return null
                    })
                ).then((results) => {
                    if (tick !== fetchCount.current) return
                    const enrichedMap = new Map<string, { posterPath?: string; backdropPath?: string; title?: string }>()
                    
                    for (const res of results) {
                        if (res.status === 'fulfilled' && res.value) {
                            enrichedMap.set(String(res.value.id), res.value)
                        }
                    }

                    if (enrichedMap.size > 0) {
                        setContinueWatching(prev => 
                            prev.map(item => {
                                const enriched = enrichedMap.get(String(item.id))
                                if (enriched) {
                                    return {
                                        ...item,
                                        posterPath: enriched.posterPath || item.posterPath,
                                        backdropPath: enriched.backdropPath || item.backdropPath,
                                        title: enriched.title || item.title
                                    }
                                }
                                return item
                            })
                        )
                    }
                })
            } else {
                setContinueWatching(prev => reconcile(uniqueItems, prev))
            }
        } catch (err) {
            console.error("Failed to fetch continue watching, keeping existing data:", err)
        } finally {
            if (tick === fetchCount.current) setLoadingCW(false)
        }
    }, [userId])

    useEffect(() => {
        fetchData()
    }, [fetchData])

    const isInMyList = useCallback((id: string | number) => {
        return myListIdSet.current.has(String(id))
    }, [])

    const toggleMyList = useCallback(async (item: {
        id: string | number
        type: "movie" | "tv"
        title: string
        posterPath?: string
    }) => {
        const id = String(item.id)
        const inList = myListIdSet.current.has(id)

        // Optimistic update
        if (inList) {
            myListIdSet.current.delete(id)
            setMyList(prev => prev.filter(f => String(f.id) !== id))
        } else {
            myListIdSet.current.add(id)
            setMyList(prev => [...prev, {
                id,
                content_id: id,
                title: item.title,
                type: item.type,
                posterPath: item.posterPath,
            }])
        }

        try {
            await api.post(`/v1/user/watchlist/${id}`, {
                contentType: item.type,
                title: item.title,
                posterPath: item.posterPath || "",
            })
            // No need to refetch
        } catch (err) {
            console.error("Failed to toggle watchlist:", err)
            // Rollback
            if (inList) {
                myListIdSet.current.add(id)
                setMyList(prev => [...prev, {
                    id,
                    content_id: id,
                    title: item.title,
                    type: item.type,
                    posterPath: item.posterPath
                }])
            } else {
                myListIdSet.current.delete(id)
                setMyList(prev => prev.filter(f => String(f.id) !== id))
            }
        }
    }, [])

    // Optimistic: instantly push a just-watched item to the front of Continue Watching
    const addToContinueWatching = useCallback((item: {
        id: string | number
        type: "movie" | "tv"
        title?: string
        posterPath?: string
        backdropPath?: string
        season?: number
        episode?: number
        watched_duration?: number
        total_duration?: number
        completion_percentage?: number
    }) => {
        const id = String(item.id)
        const contentId = item.type === "tv" && item.season && item.episode
            ? `${id}-${item.season}-${item.episode}`
            : id

        setContinueWatching(prev => {
            const existing = prev.find(i => String(i.id) === id)
            
            // Merge fields. Prefer new values, fall back to existing values.
            const mergedItem: UserMediaItem = {
                id,
                content_id: contentId,
                title: item.title || existing?.title || "Untitled",
                posterPath: item.posterPath || existing?.posterPath,
                backdropPath: item.backdropPath || existing?.backdropPath,
                type: item.type,
                watched_duration: item.watched_duration !== undefined ? item.watched_duration : existing?.watched_duration,
                total_duration: item.total_duration !== undefined ? item.total_duration : existing?.total_duration,
                completion_percentage: item.completion_percentage !== undefined 
                    ? item.completion_percentage 
                    : (item.total_duration && item.watched_duration 
                        ? Math.min((item.watched_duration / item.total_duration) * 100, 100) 
                        : existing?.completion_percentage || 0),
                last_watched: new Date().toISOString(),
                season: item.season !== undefined ? item.season : existing?.season,
                episode: item.episode !== undefined ? item.episode : existing?.episode,
            }

            // Also keep standard 'progress' field synchronized with completion_percentage
            mergedItem.progress = mergedItem.completion_percentage

            // Remove any existing entry for this root ID, then prepend
            const filtered = prev.filter(i => String(i.id) !== id)
            return [mergedItem, ...filtered].slice(0, 20)
        })
    }, [])

    return (
        <UserContentContext.Provider value={{
            myList,
            continueWatching,
            loadingMyList,
            loadingCW,
            isInMyList,
            toggleMyList,
            addToContinueWatching,
            refetch: fetchData
        }}>
            {children}
        </UserContentContext.Provider>
    )
}

export function useUserContent() {
    const context = useContext(UserContentContext)
    if (context === undefined) {
        throw new Error("useUserContent must be used within a UserContentProvider")
    }
    return context
}
