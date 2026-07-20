"use client"

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from '@/lib/supabase';

interface KillSwitchContextType {
    isBanned: (tmdbId: number) => boolean;
    getProviderStatus: (providerId: string) => { isDisabled: boolean; message?: string };
}

export const KillSwitchContext = createContext<KillSwitchContextType | undefined>(undefined);

export function KillSwitchProvider({ children }: { children: ReactNode }) {
    const [blacklistedItems, setBlacklistedItems] = useState<Set<number>>(new Set());
    const [disabledProviders, setDisabledProviders] = useState<Map<string, string>>(new Map());

    useEffect(() => {
        // Initial fetch
        const fetchState = async () => {
            const [{ data: blData }, { data: prData }] = await Promise.all([
                supabase.from('blacklisted_content').select('tmdb_id'),
                supabase.from('provider_status').select('*')
            ]);
            
            if (blData) {
                setBlacklistedItems(new Set(blData.map(i => i.tmdb_id)));
            }
            if (prData) {
                const disabled = new Map<string, string>();
                prData.forEach(p => {
                    if (!p.is_enabled) disabled.set(p.provider_id, p.status_message || 'This provider is currently disabled by admin.');
                });
                setDisabledProviders(disabled);
            }
        };
        fetchState();

        // Subscribe to real-time updates
        const channel = supabase.channel('global-updates')
            .on('broadcast', { event: 'content-banned' }, (payload) => {
                setBlacklistedItems(prev => new Set([...prev, payload.payload.tmdb_id]));
            })
            .on('broadcast', { event: 'content-unbanned' }, (payload) => {
                setBlacklistedItems(prev => {
                    const next = new Set(prev);
                    next.delete(Number(payload.payload.tmdb_id));
                    return next;
                });
            })
            .on('broadcast', { event: 'provider-updated' }, (payload) => {
                const p = payload.payload;
                setDisabledProviders(prev => {
                    const next = new Map(prev);
                    if (p.is_enabled) {
                        next.delete(p.provider_id);
                    } else {
                        next.set(p.provider_id, p.status_message || 'This provider is currently disabled by admin.');
                    }
                    return next;
                });
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const isBanned = (tmdbId: number) => blacklistedItems.has(tmdbId);
    const getProviderStatus = (providerId: string) => ({
        isDisabled: disabledProviders.has(providerId),
        message: disabledProviders.get(providerId)
    });

    return (
        <KillSwitchContext.Provider value={{ isBanned, getProviderStatus }}>
            {children}
        </KillSwitchContext.Provider>
    );
}
