/**
 * Checks if value is an object
 */
function isObject(item: any): item is Record<string, any> {
    return (item && typeof item === 'object' && !Array.isArray(item));
}

/**
 * Merges a settings object with defaults, ensuring all nested properties exist.
 * This is specific for JWS settings migration.
 */
export function mergeWithDefaults<T extends object>(defaults: T, saved: any): T {
    // Start with a clean copy of defaults
    const result = JSON.parse(JSON.stringify(defaults)) as any;
    
    if (!saved) return result;

    // Helper for recursive merge
    const merge = (target: any, source: any) => {
        if (!source || typeof source !== 'object') return;

        for (const key in source) {
            if (source[key] === undefined || source[key] === null) continue;

            if (isObject(source[key]) && isObject(target[key])) {
                merge(target[key], source[key]);
            } else {
                target[key] = source[key];
            }
        }
    };

    merge(result, saved);
    return result;
}
