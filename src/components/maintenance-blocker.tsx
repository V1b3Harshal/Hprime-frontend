'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export function MaintenanceBlocker() {
    const [isMaintenance, setIsMaintenance] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStatus = async () => {
            const { data } = await supabase
                .from('system_settings')
                .select('value')
                .eq('key', 'maintenance_mode')
                .maybeSingle();
            
            if (data?.value?.enabled) {
                setIsMaintenance(true);
            }
            setLoading(false);
        };
        
        fetchStatus();

        const channel = supabase.channel('system_settings_changes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'system_settings', filter: "key=eq.maintenance_mode" }, (payload) => {
                // @ts-expect-error type changes
                if (payload.new && payload.new.value !== undefined) {
                    // @ts-expect-error type changes
                    setIsMaintenance(payload.new.value.enabled === true);
                }
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    if (loading || !isMaintenance) return null;

    return (
        <div className="fixed inset-0 z-[99999] bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/20 mb-6">
                <AlertTriangle className="w-8 h-8 text-red-500" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-3">Service Temporarily Unavailable</h1>
            <p className="text-white/60 max-w-sm mb-8">
                Hprime is currently undergoing scheduled maintenance. We&apos;ll be back online shortly. Thank you for your patience!
            </p>
            <div className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-xs text-white/40 font-mono">
                System Status: MAINTENANCE_MODE
            </div>
        </div>
    );
}
