import rawCities from '../data/indonesia_cities.json';

export interface IndonesiaCity {
    province: string;
    city: string;
    lat: number;
    lng: number;
    timezone: string;
}

interface RawCityRecord {
    p: string;
    c: string;
    lat: number;
    lng: number;
    tz: string;
}

export const INDONESIA_CITIES: IndonesiaCity[] = (rawCities as RawCityRecord[]).map((item) => ({
    province: item.p,
    city: item.c,
    lat: item.lat,
    lng: item.lng,
    timezone: item.tz,
}));

export const INDONESIA_PROVINCES: string[] = Array.from(
    new Set(INDONESIA_CITIES.map((item) => item.province))
);

export function getCitiesByProvince(province: string): IndonesiaCity[] {
    if (!province) return INDONESIA_CITIES;
    return INDONESIA_CITIES.filter((item) => item.province === province);
}

export function searchIndonesiaCities(query: string, limit: number = 30): IndonesiaCity[] {
    const q = query.trim().toLowerCase();
    if (!q) return INDONESIA_CITIES.slice(0, limit);
    return INDONESIA_CITIES.filter(
        (item) =>
            item.city.toLowerCase().includes(q) ||
            item.province.toLowerCase().includes(q)
    ).slice(0, limit);
}

export function findNearestIndonesiaCity(lat: number, lng: number): IndonesiaCity | null {
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
        return null;
    }
    let best: IndonesiaCity | null = null;
    let bestDistSq = Number.POSITIVE_INFINITY;
    for (const item of INDONESIA_CITIES) {
        const dLat = item.lat - lat;
        const dLng = item.lng - lng;
        const distSq = dLat * dLat + dLng * dLng;
        if (distSq < bestDistSq) {
            bestDistSq = distSq;
            best = item;
        }
    }
    // Only match if within ~0.35 degrees (~38 km)
    return bestDistSq <= 0.35 * 0.35 ? best : null;
}
