/**
 * Shared slide resolution filtering utility.
 * Replaces 5 duplicated maxVideoResolution filter blocks across fullscreen slideshow screens.
 */

export type MaxVideoResolution = '720p' | '1080p' | '4k' | '4K' | 'unlimited' | string;

export interface ResolutionAwareSlide {
    type?: string;
    resolution?: { width: number; height: number };
}

export const isSlideWithinResolutionLimit = (
    slide: ResolutionAwareSlide,
    maxVideoResolution?: MaxVideoResolution
): boolean => {
    if ((slide.type !== 'video' && slide.type !== 'image') || !slide.resolution) {
        return true;
    }

    const limit = maxVideoResolution || '1080p';
    if (limit === 'unlimited') return true;

    const maxH = limit === '720p' ? 720 : limit === '1080p' ? 1080 : 2160;
    const maxW = limit === '720p' ? 1280 : limit === '1080p' ? 1920 : 3840;

    return slide.resolution.height <= maxH * 1.1 && slide.resolution.width <= maxW * 1.1;
};

export const filterSlidesByResolution = <T extends ResolutionAwareSlide>(
    slides: T[],
    maxVideoResolution?: MaxVideoResolution
): T[] => slides.filter((slide) => isSlideWithinResolutionLimit(slide, maxVideoResolution));
