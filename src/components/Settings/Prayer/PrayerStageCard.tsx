import React from 'react';
import { PrayerId, PrayerStateSettings } from '../../../types/appState';
import { PRAYER_LABELS } from '../../../types/prayerSettings';
import DebouncedTextInput from '../Shared/DebouncedTextInput';
import { NumberStepper } from '../../ui';

export interface PrayerStageCardProps {
    prayerId: PrayerId;
    settings: PrayerStateSettings;
    onChange: (settings: PrayerStateSettings) => void;
}

const MiniStageToggle: React.FC<{
    label: string;
    title: string;
    checked: boolean;
    onToggle: () => void;
    activeClass: string;
    hoverTextClass: string;
}> = ({ label, title, checked, onToggle, activeClass, hoverTextClass }) => (
    <div className="flex flex-col items-center gap-2 group" title={title}>
        <span
            className={`text-[9px] uppercase font-black text-[var(--color-text-secondary)] tracking-widest transition-colors ${hoverTextClass}`}
        >
            {label}
        </span>
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={title}
            className={`w-11 h-5.5 rounded-full p-1 transition-all duration-300 outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] ${
                checked ? activeClass : 'bg-[var(--color-border)]'
            }`}
            onClick={onToggle}
        >
            <div
                className={`w-3.5 h-3.5 rounded-full bg-white shadow-sm transition-transform duration-300 ${
                    checked ? 'translate-x-5' : 'translate-x-0'
                }`}
            />
        </button>
    </div>
);

export const PrayerStageCard: React.FC<PrayerStageCardProps> = ({ prayerId, settings, onChange }) => (
    <div className="bg-[var(--color-bg-secondary)] rounded-xl p-5 border border-[var(--color-border)] shadow-sm hover:border-[var(--color-accent)]/30 transition-all">
        <div className="text-center mb-5">
            <h4 className="text-xl font-black text-[var(--color-accent)] uppercase tracking-[0.2em] drop-shadow-sm">
                {PRAYER_LABELS[prayerId as keyof typeof PRAYER_LABELS]}
            </h4>
        </div>

        <div className="flex items-center justify-center gap-5 mb-6 bg-[var(--color-bg-primary)]/40 p-3 rounded-xl border border-[var(--color-border)]">
            <MiniStageToggle
                label="Tartil"
                title="Aktifkan Tartil"
                checked={settings.isTartil}
                onToggle={() => onChange({ ...settings, isTartil: !settings.isTartil })}
                activeClass="bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.4)]"
                hoverTextClass="group-hover:text-emerald-500"
            />
            <MiniStageToggle
                label="Tarhim"
                title="Aktifkan Tarhim"
                checked={settings.isTarhim}
                onToggle={() => onChange({ ...settings, isTarhim: !settings.isTarhim })}
                activeClass="bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.4)]"
                hoverTextClass="group-hover:text-blue-500"
            />
            <MiniStageToggle
                label="Adzan"
                title="Aktifkan Adzan"
                checked={settings.isAdzan}
                onToggle={() => onChange({ ...settings, isAdzan: !settings.isAdzan })}
                activeClass="bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.4)]"
                hoverTextClass="group-hover:text-amber-500"
            />
        </div>

        <div className="space-y-2">
            {settings.isTartil && (
                <NumberStepper
                    label="Tartil"
                    value={settings.tartilDuration}
                    onChange={(v) => onChange({ ...settings, tartilDuration: v })}
                    min={5}
                    max={60}
                    unit="min"
                    colorizeSigned
                    className="bg-[var(--color-bg-secondary)] p-3"
                />
            )}
            <NumberStepper
                label="Iqomah"
                value={settings.iqomahDuration}
                onChange={(v) => onChange({ ...settings, iqomahDuration: v })}
                min={3}
                max={15}
                unit="min"
                colorizeSigned
                className="bg-[var(--color-bg-secondary)] p-3"
            />
            <NumberStepper
                label="Sholat"
                value={settings.sholatDuration}
                onChange={(v) => onChange({ ...settings, sholatDuration: v })}
                min={5}
                max={30}
                unit="min"
                colorizeSigned
                className="bg-[var(--color-bg-secondary)] p-3"
            />
            {!settings.isAdzan && (
                <NumberStepper
                    label="Adzan (Manual)"
                    value={settings.adzanDuration}
                    onChange={(v) => onChange({ ...settings, adzanDuration: v })}
                    min={1}
                    max={15}
                    unit="min"
                    colorizeSigned
                    className="bg-[var(--color-bg-secondary)] p-3"
                />
            )}

            <div className="space-y-3">
                <DebouncedTextInput
                    label="👤 Nama Imam"
                    value={settings.imamName || ''}
                    onChange={(v) => onChange({ ...settings, imamName: v })}
                    placeholder="Contoh: Ust. Fulan"
                />
                {!settings.isAdzan && (
                    <DebouncedTextInput
                        label="🎙️ Nama Muadzin (Adzan Manual)"
                        value={settings.muadzinName ?? settings.muadzin ?? ''}
                        onChange={(v) => onChange({ ...settings, muadzinName: v, muadzin: v })}
                        placeholder="Tampil di layar Adzan saat Audio Adzan OFF"
                    />
                )}
                <DebouncedTextInput
                    label="💬 Pesan Sholat"
                    value={settings.sholatMessage || ''}
                    onChange={(v) => onChange({ ...settings, sholatMessage: v })}
                    placeholder="Contoh: Rapatkan Shaf..."
                />
                <div className="pt-2 border-t border-[var(--color-border)] mt-2">
                    <DebouncedTextInput
                        label="🏷️ Tagline Adzan"
                        value={settings.adzanTagline || ''}
                        onChange={(v) => onChange({ ...settings, adzanTagline: v })}
                        placeholder="Contoh: Panggilan Suci"
                    />
                    <DebouncedTextInput
                        label="📜 Pesan Adzan"
                        value={settings.adzanMessage || ''}
                        onChange={(v) => onChange({ ...settings, adzanMessage: v })}
                        placeholder="Contoh: Fajar Menyingsing..."
                    />
                </div>
            </div>
        </div>
    </div>
);
