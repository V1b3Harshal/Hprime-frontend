/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/ban-ts-comment */
"use client"

import { useState, useEffect, useMemo, useRef } from "react"
import { sileo } from "@/lib/custom-toast"
import { api } from "@/lib/api"
import { supabase } from "@/lib/supabase"
import { Loader2, AlertCircle } from "lucide-react"
import { traceAction } from "@/components/activity-tracker"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useUserContent } from "@/components/user-content-provider"
import posthog from "posthog-js"

interface VideoPlayerProps {
    tmdbId: number
    type?: "movie" | "tv"
    season?: number
    episode?: number
    onEpisodeChange?: (season: number, episode: number) => void
    provider?: string
    refreshKey?: number
    mediaTitle?: string
    posterPath?: string
    backdropPath?: string
}

export function VideoPlayer({
    tmdbId,
    type = "movie",
    season,
    episode,
    onEpisodeChange,
    provider = "peachify",
    refreshKey = 0,
    mediaTitle,
    posterPath,
    backdropPath,
}: VideoPlayerProps) {
    const [embedUrl, setEmbedUrl] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
     
    const [sessionId, setSessionId] = useState<string | null>(null)

    const iframeRef = useRef<HTMLIFrameElement>(null)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const sessionTimerRef = useRef<NodeJS.Timeout | null>(null)
    
    const nativeEpisodeAdvance = useRef(false)
    const sessionIdRef = useRef<string | null>(null)
    const lastProgressUpdateRef = useRef<number>(0)
    const currentTimeRef = useRef<number>(0)
    const durationRef = useRef<number>(0)
    const hasConfirmedPlaybackRef = useRef<boolean>(false)
    const lastAdCaptureRef = useRef<number>(0)

    useEffect(() => {
        hasConfirmedPlaybackRef.current = false
        currentTimeRef.current = 0
        durationRef.current = 0
        lastProgressUpdateRef.current = 0
        lastAdCaptureRef.current = 0
    }, [provider, refreshKey, season, episode])

    const { addToContinueWatching } = useUserContent()

    const syncProgress = (time: number, duration: number) => {
        if (!sessionIdRef.current) return;
        const currentT = Math.floor(time);
        const totalD = Math.floor(duration);

        api.put(`/v1/user/session/${sessionIdRef.current}/progress`, {
            currentTime: currentT,
            totalDuration: totalD
        }).catch(err => console.warn("Failed to sync progress to backend:", err));

        // Optimistically update Continue Watching state in Context
        const completionPercentage = totalD > 0 ? Math.min((currentT / totalD) * 100, 100) : 0;
        addToContinueWatching({
            id: tmdbId,
            type,
            title: mediaTitle,
            posterPath,
            backdropPath,
            season,
            episode,
            watched_duration: currentT,
            total_duration: totalD,
            completion_percentage: completionPercentage
        });

        // Dispatch real-time event for UI components (like MediaCard)
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('watch-progress-updated', {
                detail: {
                    mediaId: tmdbId.toString(),
                    progress: currentT,
                    duration: totalD,
                    completionPercentage
                }
            }));
        }
    };

    useEffect(() => {
        sessionIdRef.current = sessionId
    }, [sessionId])

    const finalUrl = useMemo(() => {
        return embedUrl || "";
    }, [embedUrl]);

    const currentBlobUrlRef = useRef<string | null>(null)

    // Listen for Provider Events
    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {
            if (!event.data) return

            // Unwrap forwarded events from the player shield
            const isShielded = event.data?.source === 'hprime_player_shield';
            const origin = isShielded ? event.data.origin : event.origin;
            const rawData = isShielded ? event.data.data : event.data;

            if (!origin || !rawData) return

            // Parse JSON ONCE if rawData is a string to prevent CPU frame drops on 60fps timeupdate events
            let data = rawData;
            if (typeof rawData === 'string') {
                if (!rawData.startsWith('{') && !rawData.startsWith('[')) return;
                try { data = JSON.parse(rawData) } catch { return }
            }

            // Auto-track current playback time/duration in refs for unmount save
            let extractedTime: number | undefined
            let extractedDuration: number | undefined

            if (origin === 'https://peachify.top' && data?.type === 'PLAYER_EVENT' && data.data) {
                extractedTime = data.data.currentTime
                extractedDuration = data.data.duration
            } else if (origin && origin.includes('vidking.net')) {
                if (data?.type === 'PLAYER_EVENT' && data?.data) {
                    extractedTime = data.data.currentTime
                    extractedDuration = data.data.duration
                }
            } else if (origin === 'https://vidlink.pro' && data?.type === 'PLAYER_EVENT' && data.data) {
                extractedTime = data.data.currentTime
                extractedDuration = data.data.duration
            } else if (origin === 'https://player.videasy.net') {
                if (data) {
                    extractedTime = data.timestamp
                    extractedDuration = data.duration
                }
            } else if (origin === 'https://player.vidzee.wtf' && data?.type === 'PLAYER_EVENT' && data.data) {
                extractedTime = data.data.currentTime
                extractedDuration = data.data.duration
            } else if (origin === 'https://vidnest.fun') {
                extractedTime = data?.type === 'PLAYER_EVENT' ? data.data?.currentTime : data?.currentTime
                extractedDuration = data?.type === 'PLAYER_EVENT' ? data.data?.duration : data?.duration
            } else if (origin && origin.includes('vidrock.ru')) {
                if (data?.type === 'PLAYER_EVENT' && data?.data) {
                    extractedTime = data.data.currentTime;
                    extractedDuration = data.data.duration;
                }
            }

            if (typeof extractedTime === 'number' && !isNaN(extractedTime)) {
                currentTimeRef.current = extractedTime

                if (extractedTime > 0 && !hasConfirmedPlaybackRef.current) {
                    hasConfirmedPlaybackRef.current = true
                    if (process.env.NEXT_PUBLIC_POSTHOG_KEY && typeof window !== 'undefined') {
                        posthog.capture('Playback Confirmed', {
                            provider: provider,
                            media_title: mediaTitle,
                            tmdb_id: tmdbId,
                            media_type: type
                        })
                    }
                }
            }
            if (typeof extractedDuration === 'number' && !isNaN(extractedDuration)) {
                durationRef.current = extractedDuration
            }

            // Global Error Catching from providers
            const genericEventName = data?.type === 'PLAYER_EVENT' ? data?.data?.event : data?.event;
            const genericErrorStr = data?.type === 'PLAYER_EVENT' ? (data?.data?.error || data?.data?.message) : (data?.error || data?.message);

            if (genericEventName === 'error' || data?.type === 'error' || genericEventName === 'Error') {
                console.error(`Provider error caught via postMessage from ${origin}:`, genericErrorStr || data);
                if (process.env.NEXT_PUBLIC_POSTHOG_KEY && typeof window !== 'undefined') {
                    posthog.capture('Playback Failed', {
                        error_message: typeof genericErrorStr === 'string' ? genericErrorStr : JSON.stringify(genericErrorStr || data),
                        provider: provider,
                        media_title: mediaTitle,
                        tmdb_id: tmdbId,
                        season: season,
                        episode: episode,
                        type: type,
                        origin: origin,
                        source: 'provider_postmessage'
                    });
                    
                    api.post('/v1/analytics/provider-logs', {
                        action: 'PROVIDER_ERROR',
                        entity_type: type,
                        entity_id: tmdbId.toString(),
                        metadata: {
                            error_message: typeof genericErrorStr === 'string' ? genericErrorStr : JSON.stringify(genericErrorStr || data),
                            provider: provider,
                            season: season,
                            episode: episode,
                            origin: origin
                        }
                    }).catch(() => {});
                }
            }

            // Peachify Logic
            if (origin === 'https://peachify.top') {
                if (data?.type === 'MEDIA_DATA' && data.data) {
                    const peachifyProgress = data.data;
                    const contentData = peachifyProgress[tmdbId];
                    
                    if (contentData && type === 'tv') {
                        const newSeason = parseInt(contentData.last_season_watched);
                        const newEpisode = parseInt(contentData.last_episode_watched);

                        if (!isNaN(newSeason) && !isNaN(newEpisode)) {
                            if (newSeason !== season || newEpisode !== episode) {
                                console.log(`Peachify Episode Changed: S${newSeason}E${newEpisode}`);
                                nativeEpisodeAdvance.current = true;
                                onEpisodeChange?.(newSeason, newEpisode);
                            }
                        }
                    }
                }

                if (data?.type === 'PLAYER_EVENT' && data.data) {
                    const { event: playerEvent, currentTime, duration } = data.data;
                    if (playerEvent === 'ended') {
                        console.log('Peachify: Stream Ended');
                    }

                    if ((playerEvent === 'timeupdate' || playerEvent === 'progress') && currentTime !== undefined && duration !== undefined && sessionIdRef.current) {
                        const now = Date.now();
                        if (now - lastProgressUpdateRef.current > 10000) { // 10s throttle
                            lastProgressUpdateRef.current = now;
                            syncProgress(currentTime, duration);
                        }
                    }
                }
            }

            // VidCore Logic
            if (origin === 'https://vidcore.net') {
                // The player sends direct media data (for auto-next tracking)
                if (data?.mediaId) {
                    const { mediaType, season: vcSeason, episode: vcEpisode } = data;
                    if (mediaType === 'tv') {
                        const newSeason = parseInt(vcSeason);
                        const newEpisode = parseInt(vcEpisode);
                        if (!isNaN(newSeason) && !isNaN(newEpisode)) {
                            if (newSeason !== season || newEpisode !== episode) {
                                console.log(`VidCore Episode Changed: S${newSeason}E${newEpisode}`);
                                nativeEpisodeAdvance.current = true;
                                onEpisodeChange?.(newSeason, newEpisode);
                            }
                        }
                    }
                }

                if (data?.type === 'ended') {
                    console.log('VidCore: Stream Ended');
                }
            }

            // VidKing Logic
            if (origin && origin.includes('vidking.net')) {
                let parsedData: any = null;
                try {
                    parsedData = typeof data === 'string' ? JSON.parse(data) : data;
                } catch (e) {
                    // Not JSON, ignore
                }

                if (parsedData?.type === 'PLAYER_EVENT' && parsedData?.data) {
                    const { event: vkEvent, mediaType, season: vkSeason, episode: vkEpisode, currentTime, duration } = parsedData.data;

                    if (vkEvent === 'ended') {
                        console.log('VidKing: Stream Ended');
                    }

                    if (vkEvent === 'timeupdate' && currentTime && duration && sessionIdRef.current) {
                        const now = Date.now();
                        if (now - lastProgressUpdateRef.current > 10000) { // 10s throttle
                            lastProgressUpdateRef.current = now;
                            syncProgress(currentTime, duration);
                        }
                    }

                    if (mediaType === 'tv' && vkSeason && vkEpisode) {
                        const newSeason = parseInt(vkSeason);
                        const newEpisode = parseInt(vkEpisode);

                        if (!isNaN(newSeason) && !isNaN(newEpisode)) {
                            if (newSeason !== season || newEpisode !== episode) {
                                console.log(`VidKing Episode Changed: S${newSeason}E${newEpisode}`);
                                nativeEpisodeAdvance.current = true;
                                onEpisodeChange?.(newSeason, newEpisode);
                            }
                        }
                    }
                }
            }

            // VidLink Logic
            if (origin === 'https://vidlink.pro') {
                if (data?.type === 'MEDIA_DATA' && data.data) {
                    const mediaData = data.data;
                    const contentData = mediaData[tmdbId];
                    if (contentData && type === 'tv') {
                        const newSeason = parseInt(contentData.last_season_watched);
                        const newEpisode = parseInt(contentData.last_episode_watched);
                        if (!isNaN(newSeason) && !isNaN(newEpisode)) {
                            if (newSeason !== season || newEpisode !== episode) {
                                console.log(`VidLink Episode Changed (MEDIA_DATA): S${newSeason}E${newEpisode}`);
                                nativeEpisodeAdvance.current = true;
                                onEpisodeChange?.(newSeason, newEpisode);
                            }
                        }
                    }
                }

                if (data?.type === 'PLAYER_EVENT' && data.data) {
                    const { event: vkEvent, mediaType, season: vkSeason, episode: vkEpisode, currentTime, duration } = data.data;

                    if (vkEvent === 'ended') {
                        console.log('VidLink: Stream Ended');
                    }

                    if (vkEvent === 'timeupdate' && currentTime && duration && sessionIdRef.current) {
                        const now = Date.now();
                        if (now - lastProgressUpdateRef.current > 10000) { // 10s throttle
                            lastProgressUpdateRef.current = now;
                            syncProgress(currentTime, duration);
                        }
                    }

                    if (mediaType === 'tv' && vkSeason && vkEpisode) {
                        const newSeason = parseInt(vkSeason);
                        const newEpisode = parseInt(vkEpisode);

                        if (!isNaN(newSeason) && !isNaN(newEpisode)) {
                            if (newSeason !== season || newEpisode !== episode) {
                                console.log(`VidLink Episode Changed (PLAYER_EVENT): S${newSeason}E${newEpisode}`);
                                nativeEpisodeAdvance.current = true;
                                onEpisodeChange?.(newSeason, newEpisode);
                            }
                        }
                    }
                }
            }

            // Videasy Logic
            if (origin === 'https://player.videasy.net') {
                let parsedData: any = null;
                try {
                    parsedData = typeof data === 'string' ? JSON.parse(data) : data;
                } catch (e) {
                    // Not JSON, ignore
                }

                if (parsedData) {
                    const { timestamp: currentTime, duration, season: vkSeason, episode: vkEpisode, type: vkType } = parsedData;

                    if (currentTime && duration && sessionIdRef.current) {
                        const now = Date.now();
                        if (now - lastProgressUpdateRef.current > 10000) { // 10s throttle
                            lastProgressUpdateRef.current = now;
                            syncProgress(currentTime, duration);
                        }
                    }

                    if (vkType === 'tv' && vkSeason && vkEpisode) {
                        const newSeason = parseInt(vkSeason);
                        const newEpisode = parseInt(vkEpisode);

                        if (!isNaN(newSeason) && !isNaN(newEpisode)) {
                            if (newSeason !== season || newEpisode !== episode) {
                                console.log(`Videasy Episode Changed: S${newSeason}E${newEpisode}`);
                                nativeEpisodeAdvance.current = true;
                                onEpisodeChange?.(newSeason, newEpisode);
                            }
                        }
                    }
                }
            }

            // VidZee Logic
            if (origin === 'https://player.vidzee.wtf') {
                if (data?.type === 'MEDIA_DATA' && data.data) {
                    const mediaData = data.data;
                    const contentData = mediaData[tmdbId];
                    if (contentData && type === 'tv') {
                        const newSeason = parseInt(contentData.last_season_watched);
                        const newEpisode = parseInt(contentData.last_episode_watched);
                        if (!isNaN(newSeason) && !isNaN(newEpisode)) {
                            if (newSeason !== season || newEpisode !== episode) {
                                console.log(`VidZee Episode Changed (MEDIA_DATA): S${newSeason}E${newEpisode}`);
                                nativeEpisodeAdvance.current = true;
                                onEpisodeChange?.(newSeason, newEpisode);
                            }
                        }
                    }
                }

                if (data?.type === 'PLAYER_EVENT' && data.data) {
                    const { event: vkEvent, mediaType, season: vkSeason, episode: vkEpisode, currentTime, duration } = data.data;

                    if (vkEvent === 'ended') {
                        console.log('VidZee: Stream Ended');
                    }

                    if (vkEvent === 'timeupdate' && currentTime && duration && sessionIdRef.current) {
                        const now = Date.now();
                        if (now - lastProgressUpdateRef.current > 10000) { // 10s throttle
                            lastProgressUpdateRef.current = now;
                            syncProgress(currentTime, duration);
                        }
                    }

                    if (mediaType === 'tv' && vkSeason && vkEpisode) {
                        const newSeason = parseInt(vkSeason);
                        const newEpisode = parseInt(vkEpisode);

                        if (!isNaN(newSeason) && !isNaN(newEpisode)) {
                            if (newSeason !== season || newEpisode !== episode) {
                                console.log(`VidZee Episode Changed (PLAYER_EVENT): S${newSeason}E${newEpisode}`);
                                nativeEpisodeAdvance.current = true;
                                onEpisodeChange?.(newSeason, newEpisode);
                            }
                        }
                    }
                }
            }

            // VidNest Logic
            if (origin === 'https://vidnest.fun') {
                if (data?.type === 'MEDIA_DATA' && data.data) {
                    const mediaData = data.data;
                    const contentData = mediaData[tmdbId];
                    if (contentData && type === 'tv') {
                        const newSeason = parseInt(contentData.last_season_watched);
                        const newEpisode = parseInt(contentData.last_episode_watched);
                        if (!isNaN(newSeason) && !isNaN(newEpisode)) {
                            if (newSeason !== season || newEpisode !== episode) {
                                console.log(`VidNest Episode Changed (MEDIA_DATA): S${newSeason}E${newEpisode}`);
                                nativeEpisodeAdvance.current = true;
                                onEpisodeChange?.(newSeason, newEpisode);
                            }
                        }
                    }
                }

                // Support both PLAYER_EVENT nested layout and flat events
                const vkEvent = data?.type === 'PLAYER_EVENT' ? data.data?.event : data?.event;
                const currentTime = data?.type === 'PLAYER_EVENT' ? data.data?.currentTime : data?.currentTime;
                const duration = data?.type === 'PLAYER_EVENT' ? data.data?.duration : data?.duration;

                if (vkEvent === 'ended') {
                    console.log('VidNest: Stream Ended');
                }

                if ((vkEvent === 'timeupdate' || vkEvent === 'progress') && currentTime !== undefined && duration !== undefined && sessionIdRef.current) {
                    const now = Date.now();
                    if (now - lastProgressUpdateRef.current > 10000) { // 10s throttle
                        lastProgressUpdateRef.current = now;
                        syncProgress(currentTime, duration);
                    }
                }
            }

            // EmbedMaster Logic
            if (data?.source === 'embedmaster_player') {
                const { event: emEvent } = data;
                if (emEvent === 'ended') {
                    console.log('EmbedMaster: Stream Ended');
                }
            }

            // VidRock Logic
            if (origin && origin.includes('vidrock.ru')) {
                if (data?.type === 'MEDIA_DATA' && Array.isArray(data.data)) {
                    const contentData = data.data.find((item: any) => item.id === tmdbId);
                    if (contentData && type === 'tv') {
                        const newSeason = parseInt(contentData.last_season_watched);
                        const newEpisode = parseInt(contentData.last_episode_watched);
                        if (!isNaN(newSeason) && !isNaN(newEpisode)) {
                            if (newSeason !== season || newEpisode !== episode) {
                                console.log(`VidRock Episode Changed (MEDIA_DATA): S${newSeason}E${newEpisode}`);
                                nativeEpisodeAdvance.current = true;
                                onEpisodeChange?.(newSeason, newEpisode);
                            }
                        }
                    }
                }

                if (data?.type === 'PLAYER_EVENT' && data.data) {
                    const { event: vkEvent, mediaType, season: vkSeason, episode: vkEpisode, currentTime, duration } = data.data;

                    if (vkEvent === 'ended') {
                        console.log('VidRock: Stream Ended');
                    }

                    if (vkEvent === 'timeupdate' && currentTime && duration && sessionIdRef.current) {
                        const now = Date.now();
                        if (now - lastProgressUpdateRef.current > 10000) { // 10s throttle
                            lastProgressUpdateRef.current = now;
                            syncProgress(currentTime, duration);
                        }
                    }

                    if (mediaType === 'tv' && vkSeason && vkEpisode) {
                        const newSeason = parseInt(vkSeason);
                        const newEpisode = parseInt(vkEpisode);

                        if (!isNaN(newSeason) && !isNaN(newEpisode)) {
                            if (newSeason !== season || newEpisode !== episode) {
                                console.log(`VidRock Episode Changed (PLAYER_EVENT): S${newSeason}E${newEpisode}`);
                                nativeEpisodeAdvance.current = true;
                                onEpisodeChange?.(newSeason, newEpisode);
                            }
                        }
                    }
                }
            }
        };

        window.addEventListener('message', handleMessage);
        return () => {
            window.removeEventListener('message', handleMessage);
            const finalSessionId = sessionIdRef.current;
            const finalTime = currentTimeRef.current;
            const finalDuration = durationRef.current;
            if (finalSessionId && finalTime > 0) {
                console.log(`Syncing final session progress on unmount: Session ${finalSessionId}, Time ${finalTime}/${finalDuration}`);
                api.put(`/v1/user/session/${finalSessionId}/progress`, {
                    currentTime: Math.floor(finalTime),
                    totalDuration: Math.floor(finalDuration)
                }).catch(err => console.warn("Failed to sync final progress on unmount:", err));
            }
        };
    }, [season, episode, onEpisodeChange, tmdbId, type, provider, mediaTitle]);

    // Ad popup trap: when an iframe ad tries to open a new tab/window, the parent
    // window loses focus. We immediately refocus to keep the user on the page.
    // The ad tab may open in the background but the user is never yanked away.
    useEffect(() => {
        if (!embedUrl) return;

        const handleBlur = () => {
            const now = Date.now();
            if (now - lastAdCaptureRef.current < 120000) {
                return;
            }
            lastAdCaptureRef.current = now;

            if (process.env.NEXT_PUBLIC_POSTHOG_KEY && typeof window !== 'undefined') {
                posthog.capture('Ad Popup Detected', {
                    provider,
                    contentId: tmdbId,
                    contentType: type,
                    tmdb_id: tmdbId,
                    media_type: type,
                    season,
                    episode
                });
                
                api.post('/v1/analytics/provider-logs', {
                    action: 'AD_POPUP',
                    entity_type: type,
                    entity_id: tmdbId.toString(),
                    metadata: {
                        provider,
                        season,
                        episode
                    }
                }).catch(() => {});
            }
        };

        window.addEventListener('blur', handleBlur);
        return () => window.removeEventListener('blur', handleBlur);
    }, [embedUrl, provider, mediaTitle, tmdbId, season, episode, type]);

    useEffect(() => {
        // If the player natively advanced to the next episode, the iframe is already
        // playing the correct content. We skip re-fetching and reloading the iframe.
        if (nativeEpisodeAdvance.current) {
            nativeEpisodeAdvance.current = false;
            
            const derivedContentId = type === 'tv' ? `${tmdbId}-${season}-${episode}` : `${tmdbId}`;
            api.post('/v1/user/session/start', {
                contentId: derivedContentId,
                contentType: type,
                initialProgress: 0,
                title: mediaTitle,
                posterPath,
                backdropPath,
            }).then(sessResp => {
                if (sessResp.data?.success) {
                    setSessionId(sessResp.data.data.id);
                    addToContinueWatching({
                        id: tmdbId,
                        type,
                        title: mediaTitle,
                        posterPath,
                        backdropPath,
                        season,
                        episode,
                        watched_duration: 0,
                        completion_percentage: 0
                    });

                    if (process.env.NEXT_PUBLIC_POSTHOG_KEY && typeof window !== 'undefined') {
                        posthog.capture('Started Playback', {
                            tmdb_id: tmdbId,
                            media_type: type,
                            season_number: season,
                            episode_number: episode,
                            media_title: mediaTitle,
                            provider: provider,
                            source: 'auto_advance'
                        });
                    }
                }
            }).catch(err => console.warn("Failed to start session on auto-advance:", err));
            
            return;
        }

        const fetchStream = async () => {
            try {
                setIsLoading(true)
                setError(null)

                // 1. Determine Content ID (TV shows include S/E for uniqueness)
                const derivedContentId = type === 'tv'
                    ? `${tmdbId}-${season}-${episode}`
                    : `${tmdbId}`;

                // Validate parameters for TV shows
                if (type === 'tv' && (!season || !episode)) {
                    setError("Season and episode required");
                    setIsLoading(false);
                    return;
                }

                // 2. Start Backend Session to get sessionId and lastProgress
                let initialProgress = 0;
                try {
                    const sessResp = await api.post('/v1/user/session/start', {
                        contentId: derivedContentId,
                        contentType: type,
                        initialProgress: 0,
                        title: mediaTitle,
                        posterPath,
                        backdropPath,
                    });
                    if (sessResp.data?.success) {
                        setSessionId(sessResp.data.data.id);
                        if (sessResp.data.data.lastProgress > 0) {
                            initialProgress = sessResp.data.data.lastProgress;
                        }
                        addToContinueWatching({
                            id: tmdbId,
                            type,
                            title: mediaTitle,
                            posterPath,
                            backdropPath,
                            season,
                            episode,
                            watched_duration: initialProgress,
                            completion_percentage: 0
                        });

                        if (process.env.NEXT_PUBLIC_POSTHOG_KEY && typeof window !== 'undefined') {
                            posthog.capture('Started Playback', {
                                tmdb_id: tmdbId,
                                media_type: type,
                                season_number: season,
                                episode_number: episode,
                                media_title: mediaTitle,
                                provider: provider,
                                source: 'fetch_stream'
                            });
                        }
                    } else {
                        posthog.capture('Playback Failed', {
                            provider,
                            contentId: tmdbId,
                            contentType: type,
                            tmdb_id: tmdbId,
                            media_type: type,
                            season,
                            episode,
                            errorType: 'provider_timeout',
                            errorMessage: 'Provider took too long to confirm playback'
                        });

                        api.post('/v1/analytics/provider-logs', {
                            action: 'PROVIDER_TIMEOUT',
                            entity_type: type,
                            entity_id: tmdbId.toString(),
                            metadata: {
                                provider,
                                season,
                                episode,
                                errorType: 'provider_timeout',
                                errorMessage: 'Provider took too long to confirm playback'
                            }
                        }).catch(() => {});
                    }
                } catch (sessErr) {
                    console.warn("Failed to start tracking session:", sessErr);
                }

                // 3. Generate direct provider embed URL matching exact Next.js player options
                const cb = Math.floor(Math.random() * 10000000);
                const isTv = type === 'tv';
                const s = season || 1;
                const e = episode || 1;
                const p = (provider || 'peachify').toLowerCase();

                let streamUrl = '';

                if (p.includes('peachify')) {
                    const embedPath = isTv ? `/embed/tv/${tmdbId}/${s}/${e}` : `/embed/movie/${tmdbId}`;
                    streamUrl = `https://peachify.top${embedPath}?cb=${cb}&autoPlay=true&accent=e50914&cast=hide&pip=hide`;
                    if (initialProgress > 0) {
                        streamUrl += `&startAt=${initialProgress}&progress=${initialProgress}`;
                    }
                } else if (p.includes('vidlink')) {
                    const embedPath = isTv ? `/tv/${tmdbId}/${s}/${e}` : `/movie/${tmdbId}`;
                    streamUrl = `https://vidlink.pro${embedPath}?cb=${cb}&autoplay=true&primaryColor=e50914&secondaryColor=170000&iconColor=e50914&icons=default&title=false&poster=true&player=jw`;
                    if (isTv) streamUrl += `&nextbutton=true`;
                    if (initialProgress > 0) streamUrl += `&startAt=${initialProgress}`;
                } else if (p.includes('vidsrc.pro') || p.includes('vidsrcpro')) {
                    const embedPath = isTv ? `/embed/tv/${tmdbId}/${s}/${e}` : `/embed/movie/${tmdbId}`;
                    streamUrl = `https://vidsrc.pro${embedPath}?cb=${cb}`;
                } else if (p.includes('vidsrc')) {
                    const embedPath = isTv ? `/embed/tv/${tmdbId}/${s}-${e}` : `/embed/movie/${tmdbId}`;
                    streamUrl = `https://vidsrc-embed.ru${embedPath}?cb=${cb}&autoplay=1`;
                    if (isTv) streamUrl += `&autonext=1`;
                } else if (p.includes('autoembed')) {
                    const embedPath = isTv ? `/embed/tv/${tmdbId}/${s}/${e}` : `/embed/movie/${tmdbId}`;
                    streamUrl = `https://player.autoembed.cc${embedPath}?cb=${cb}`;
                } else if (p.includes('embedmaster')) {
                    const embedPath = isTv ? `/tv/${tmdbId}/${s}/${e}` : `/movie/${tmdbId}`;
                    streamUrl = `https://embedmaster.link${embedPath}?cb=${cb}`;
                } else if (p.includes('vidking')) {
                    const embedPath = isTv ? `/embed/tv/${tmdbId}/${s}/${e}` : `/embed/movie/${tmdbId}`;
                    streamUrl = `https://www.vidking.net${embedPath}?cb=${cb}&autoPlay=true&color=e50914`;
                    if (isTv) streamUrl += `&nextEpisode=true&episodeSelector=true`;
                    if (initialProgress > 0) streamUrl += `&progress=${initialProgress}`;
                } else if (p.includes('videasy')) {
                    const embedPath = isTv ? `/tv/${tmdbId}/${s}/${e}` : `/movie/${tmdbId}`;
                    streamUrl = `https://player.videasy.net${embedPath}?cb=${cb}&color=e50914&overlay=true`;
                    if (isTv) streamUrl += `&nextEpisode=true&episodeSelector=true&autoplayNextEpisode=true`;
                    if (initialProgress > 0) streamUrl += `&progress=${initialProgress}`;
                } else if (p.includes('vidnest')) {
                    const embedPath = isTv ? `/tv/${tmdbId}/${s}/${e}` : `/movie/${tmdbId}`;
                    streamUrl = `https://vidnest.fun${embedPath}?cb=${cb}`;
                    if (initialProgress > 0) streamUrl += `&startAt=${initialProgress}&progress=${initialProgress}`;
                } else if (p.includes('smashy')) {
                    const embedPath = isTv ? `/tv/${tmdbId}?s=${s}&e=${e}` : `/movie/${tmdbId}`;
                    streamUrl = `https://player.smashy.stream${embedPath}?cb=${cb}`;
                } else {
                    const embedPath = isTv ? `/embed/tv/${tmdbId}/${s}/${e}` : `/embed/movie/${tmdbId}`;
                    streamUrl = `https://peachify.top${embedPath}?cb=${cb}&autoPlay=true&accent=e50914&cast=hide&pip=hide`;
                }

                // Generate SAMEORIGIN Blob Shield matching exact Next.js player architecture
                const htmlShield = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Player</title>
  <style>
    body, html { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #000; }
    iframe { border: 0; width: 100%; height: 100%; position: absolute; top: 0; left: 0; transform: translateZ(0); will-change: transform; }
  </style>
</head>
<body>
  <iframe 
    id="inner-player"
    src="${streamUrl}" 
    allow="accelerometer; autoplay; clipboard-write; encrypted-media *; gyroscope; picture-in-picture; web-share; fullscreen *"
    allowfullscreen
    referrerpolicy="no-referrer-when-downgrade"
  ></iframe>
  <script>
    window.addEventListener('message', (event) => {
      window.parent.postMessage({
        source: 'hprime_player_shield',
        origin: event.origin,
        data: event.data
      }, '*');
    });
  </script>
</body>
</html>`;

                if (currentBlobUrlRef.current) {
                    URL.revokeObjectURL(currentBlobUrlRef.current);
                    currentBlobUrlRef.current = null;
                }

                const blob = new Blob([htmlShield], { type: 'text/html' });
                const shieldBlobUrl = URL.createObjectURL(blob);
                currentBlobUrlRef.current = shieldBlobUrl;
                setEmbedUrl(shieldBlobUrl);
            } catch (err: unknown) {
                console.error("Failed to fetch stream:", err)
                 
                const apiError = (err as any).response?.data?.error;
                const errorMsg = apiError || "Failed to load stream. Please try refreshing or switching providers.";
                setError(errorMsg)
                
                if (process.env.NEXT_PUBLIC_POSTHOG_KEY && typeof window !== 'undefined') {
                    posthog.capture('Playback Failed', {
                        error_message: errorMsg,
                        provider: provider,
                        media_title: mediaTitle,
                        tmdb_id: tmdbId,
                        season: season,
                        episode: episode,
                        type: type,
                        source: 'fetchStream_api'
                    });
                }
            } finally {
                setIsLoading(false)
            }
        }

        fetchStream()
    }, [tmdbId, type, season, episode, provider, refreshKey])

    // Unified Activity Tracking
    useEffect(() => {
        if (!tmdbId || !embedUrl) return;

        const contentId = type === 'tv' ? `${tmdbId}-S${season}E${episode}` : tmdbId.toString();

        traceAction('Watching Content', {
            content_id: contentId,
            content_type: type,
            provider
        });

        // Cleanup: Log when they stop watching
        return () => {
            // Use navigator.sendBeacon for reliable logging on unload
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const blob = new Blob([JSON.stringify({
                path: window.location.pathname,
                action: 'Stopped Watching',
                metadata: {
                    content_id: contentId,
                    content_type: type,
                    duration_watched: 'session_end' // placeholder
                }
            })], { type: 'application/json' });

            // We need a specific endpoint for beacon or just reuse heartbeat if it supports it
            // Ideally we use the traceAction but that might be async/cancelled
            // Let's rely on api call if component unmounts while app is open, 
            // and beacon if tab closes.

            // Simple version: just api call, works for navigation within app
            api.post('/v1/user/sync-session', {
                path: window.location.pathname,
                action: 'Stopped Watching',
                metadata: {
                    content_id: contentId,
                    content_type: type
                }
            }).catch(err => console.error("Failed to log stop watching", err));
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [embedUrl, tmdbId, type, season, episode]);

    // Handle Screen Orientation upon Fullscreen exit
    useEffect(() => {
        const handleFullscreenChange = () => {
            const isFullscreen = !!(
                document.fullscreenElement ||
                (document as any).webkitFullscreenElement ||
                (document as any).mozFullScreenElement ||
                (document as any).msFullscreenElement
            );

            if (!isFullscreen) {
                // When exiting fullscreen, try to unlock orientation or lock to portrait
                try {
                    if (window.screen && window.screen.orientation) {
                        window.screen.orientation.unlock();
                        // For mobile devices, forcing portrait after leaving a forced-landscape fullscreen is more reliable
                        if (window.matchMedia("(max-width: 768px)").matches) {
                            (window.screen.orientation as any).lock("portrait").catch(() => {
                                // Ignore errors if device doesn't support locking
                            });
                        }
                    }
                } catch (error) {
                    console.warn("Could not manage screen orientation on fullscreen exit", error);
                }
            }
        };

        const events = ["fullscreenchange", "webkitfullscreenchange", "mozfullscreenchange", "MSFullscreenChange"];
        events.forEach(event => document.addEventListener(event, handleFullscreenChange));

        return () => {
            events.forEach(event => document.removeEventListener(event, handleFullscreenChange));
        };
    }, []);

    if (isLoading) {
        return (
            <div className="flex aspect-video w-full items-center justify-center bg-black rounded-lg border border-white/10">
                <Loader2 className="h-8 w-8 animate-spin text-white" />
            </div>
        )
    }

    if (error) {
        return (
            <div className="flex aspect-video w-full items-center justify-center bg-black rounded-lg p-4 border border-white/10">
                <Alert variant="destructive" className="max-w-md bg-red-900/20 border-red-900/50">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription><div className="text-white/80">{error}</div></AlertDescription>
                </Alert>
            </div>
        )
    }

    if (!embedUrl) return null;

    return (
        <div className="group relative aspect-video w-full rounded-lg bg-black border border-white/10 shadow-2xl transform-gpu [&:fullscreen]:rounded-none [&:fullscreen]:border-0" style={{ contain: 'strict' }}>
            <iframe
                ref={iframeRef}
                key={`${refreshKey}-${provider}`}
                src={finalUrl}
                onError={() => {
                    if (process.env.NEXT_PUBLIC_POSTHOG_KEY && typeof window !== 'undefined') {
                        posthog.capture('Playback Failed', {
                            error_message: 'Iframe failed to load (network error or adblocker)',
                            provider: provider,
                            media_title: mediaTitle,
                            tmdb_id: tmdbId,
                            season: season,
                            episode: episode,
                            type: type,
                            source: 'iframe_onerror'
                        });
                    }
                }}
                className="absolute inset-0 w-full h-full [&:fullscreen]:w-screen [&:fullscreen]:h-screen"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media *; gyroscope; picture-in-picture; web-share; fullscreen *"
                loading="eager"
                referrerPolicy="no-referrer-when-downgrade"
            />
        </div>
    )
}


