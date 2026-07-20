"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

export function QueryProvider({ children }: { children: React.ReactNode }) {
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: {
                    queries: {
                        // Free Tier Optimization:
                        // Cache data for 5 minutes by default to reduce server load
                        staleTime: 5 * 60 * 1000,
                        // Retry failed requests 1 time to handle network blips
                        retry: 1,
                        refetchOnWindowFocus: false, // Don't refetch just because user tabbed away
                    },
                },
            })
    );

    return (
        <QueryClientProvider client={queryClient}>
            {children}
        </QueryClientProvider>
    );
}
