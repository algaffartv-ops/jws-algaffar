import { describe, it, expect } from 'vitest';
import {
    INDONESIA_CITIES,
    INDONESIA_PROVINCES,
    searchIndonesiaCities,
    getCitiesByProvince,
    findNearestIndonesiaCity,
} from '../indonesiaCities';

describe('indonesiaCities offline database', () => {
    it('loads Indonesian provinces and cities offline', () => {
        expect(INDONESIA_PROVINCES.length).toBeGreaterThanOrEqual(34);
        expect(INDONESIA_CITIES.length).toBeGreaterThan(300);
    });

    it('finds cities by keyword across provinces', () => {
        const res = searchIndonesiaCities('Makassar');
        expect(res.some((c) => c.city === 'Kota Makassar' && c.timezone === 'Asia/Makassar')).toBe(true);
    });

    it('filters cities by province', () => {
        const sultra = getCitiesByProvince('Sulawesi Tenggara');
        expect(sultra.some((c) => c.city.includes('Kolaka'))).toBe(true);
    });

    it('matches nearest city for valid coordinates', () => {
        const nearest = findNearestIndonesiaCity(-6.1862, 106.8341);
        expect(nearest?.city).toBe('Jakarta Pusat');
    });
});
