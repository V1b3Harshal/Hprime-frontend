/**
 * Utility to fetch data with a timeout and embedded retry logic.
 */
export async function fetchWithTimeout(resource: string, options: Record<string, unknown> = {}, timeout = 8000, retries = 2) {
    for (let i = 0; i <= retries; i++) {
        const controller = new AbortController();
        const id = setTimeout(() => controller.abort(), timeout);
        try {
            if (i > 0) console.log(`[Fetch] Retrying fetch (${i}/${retries}): ${resource}`);
            else console.log(`[Fetch] Fetching with timeout (${timeout}ms): ${resource}`);

            const response = await fetch(resource, {
                ...options,
                signal: controller.signal,
            });
            clearTimeout(id);
            if (!response.ok && i < retries) {
                // If it's a 5xx error, we might want to retry
                if (response.status >= 500) {
                    console.warn(`[Fetch] Server error ${response.status}, retrying...`);
                    continue;
                }
            }
            return response;
        } catch (error) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const err = error as any;
            clearTimeout(id);
            if (i === retries) {
                if (err.name === 'AbortError') {
                    console.error(`[Fetch] Fetch timed out after ${timeout}ms: ${resource}`);
                }
                throw error;
            }
            // Wait before retry (exponential backoff)
            await new Promise(res => setTimeout(res, 1000 * Math.pow(2, i)));
        }
    }
    throw new Error("Unreachable");
}
