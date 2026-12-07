/// <reference types="vitest" />
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import IqomahContent from '../IqomahContent';

const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
};

describe('IqomahContent', () => {
    it('menampilkan teks hadits saat countdown > 120 detik dan menyembunyikan warning', () => {
        render(
            <IqomahContent
                countdown={300}
                prayerName="Dzuhur"
                formatCountdown={formatCountdown}
                totalDuration={600}
            />
        );

        const hadithEl = screen.getByText(/Doa di antara adzan dan iqomah tidak akan ditolak/i);
        expect(hadithEl).toBeInTheDocument();
        expect(hadithEl.className).toContain('font-bold');
        expect(screen.queryByText(/HARAP TIDAK MEMULAI SHOLAT SUNNAT/i)).not.toBeInTheDocument();
    });

    it('menyembunyikan teks hadits dan menampilkan warning saat countdown <= 120 detik', () => {
        render(
            <IqomahContent
                countdown={120}
                prayerName="Dzuhur"
                formatCountdown={formatCountdown}
                totalDuration={600}
            />
        );

        expect(screen.queryByText(/HR\./i)).not.toBeInTheDocument();
        expect(screen.getByText(/HARAP TIDAK MEMULAI SHOLAT SUNNAT/i)).toBeInTheDocument();
    });

    it('menampilkan teks hadits custom yang aktif dari settings', () => {
        render(
            <IqomahContent
                countdown={300}
                prayerName="Subuh"
                formatCountdown={formatCountdown}
                totalDuration={600}
                hadiths={[
                    { id: 'c1', translation: 'Hadits Custom Nonaktif', source: 'HR. Ahmad', enabled: false },
                    { id: 'c2', translation: 'Hadits Custom Aktif', source: 'HR. Muslim', enabled: true },
                ]}
            />
        );

        expect(screen.queryByText(/Hadits Custom Nonaktif/i)).not.toBeInTheDocument();
        expect(screen.getByText(/Hadits Custom Aktif/i)).toBeInTheDocument();
        expect(screen.getByText(/HR\. Muslim/i)).toBeInTheDocument();
    });
});
