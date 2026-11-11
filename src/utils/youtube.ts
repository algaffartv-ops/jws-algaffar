/**
 * YouTube Utility Functions
 * Extracts video IDs and formats YouTube links
 */

/**
 * Extracts an 11-character YouTube video ID from various URL formats or raw ID string.
 * Supports:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://www.youtube.com/live/VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - Raw 11-character video ID
 */
export function extractYouTubeId(input: string | null | undefined): string {
    if (!input) return '';
    const trimmed = input.trim();
    if (!trimmed) return '';

    // Standard regex to extract 11-character YouTube video ID
    const regExp = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|live)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const match = trimmed.match(regExp);

    if (match && match[1]) {
        return match[1];
    }

    // Direct 11-character ID check (alphanumeric with dash and underscore)
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
        return trimmed;
    }

    return trimmed;
}

/**
 * Checks if a string looks like a valid 11-character YouTube video ID
 */
export function isValidYouTubeId(id: string | null | undefined): boolean {
    if (!id) return false;
    return /^[a-zA-Z0-9_-]{11}$/.test(id.trim());
}
