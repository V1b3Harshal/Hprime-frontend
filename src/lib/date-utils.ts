/**
 * Date utility functions for media release dates and episode availability
 */

/**
 * Format a date string to a full readable format
 * @param dateString - ISO date string (YYYY-MM-DD)
 * @returns Formatted date like "December 15, 2023" or "TBA"
 */
export function formatReleaseDate(dateString: string | null | undefined): string {
    if (!dateString) return "TBA"

    try {
        const date = new Date(dateString)
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        })
    } catch {
        return "TBA"
    }
}

/**
 * Format a date string to a short format
 * @param dateString - ISO date string (YYYY-MM-DD)
 * @returns Formatted date like "Dec 15, 2023" or "TBA"
 */
export function formatShortDate(dateString: string | null | undefined): string {
    if (!dateString) return "TBA"

    try {
        const date = new Date(dateString)
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        })
    } catch {
        return "TBA"
    }
}

/**
 * Check if a media item has been released based on its air date
 * @param dateString - ISO date string (YYYY-MM-DD)
 * @returns true if released, false if upcoming or no date
 */
export function isReleased(dateString: string | null | undefined): boolean {
    if (!dateString) return false

    try {
        const today = new Date().toLocaleDateString('en-CA') // YYYY-MM-DD in local time
        return dateString <= today
    } catch {
        return false
    }
}

/**
 * Get the last episode air date from season details
 * @param seasons - Array of season objects
 * @returns Last episode air date or null
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getLastEpisodeDate(seasons: any[] | null | undefined): string | null {
    if (!seasons || seasons.length === 0) return null

    // Get the last season
    const lastSeason = seasons[seasons.length - 1]
    if (!lastSeason?.episodes || lastSeason.episodes.length === 0) return null

    // Get the last episode
    const lastEpisode = lastSeason.episodes[lastSeason.episodes.length - 1]
    return lastEpisode?.airDate || null
}
