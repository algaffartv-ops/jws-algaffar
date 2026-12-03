import React, { useRef } from 'react';
import { Volume2 } from 'lucide-react';
import { RamadhanSettings } from '../../../types/appState';
import { saveAsset } from '../../../utils/assetManager';
import { useToast } from '../../../contexts/ToastContext';
import { NumberStepper, ToggleSwitch } from '../../ui';

export interface RamadhanSirineTabProps {
    ramadhan: RamadhanSettings;
    onUpdateRamadhan: (updates: Partial<RamadhanSettings>) => void;
}

export const RamadhanSirineTab: React.FC<RamadhanSirineTabProps> = ({
    ramadhan,
    onUpdateRamadhan,
}) => {
    const { showToast } = useToast();
    const sirineFileRef = useRef<HTMLInputElement>(null);

    const handleSirineUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const data = new Uint8Array(await file.arrayBuffer());
            const filename = `sirine.${file.name.split('.').pop() || 'mp3'}`;
            await saveAsset('audio', 'adzan', filename, data);
            showToast('Berhasil upload audio sirine', 'success');
            onUpdateRamadhan({
                sirine: { ...ramadhan.sirine, audioFile: `audio/adzan/${filename}` },
            });
        } catch (err) {
            console.error('Error uploading sirine audio:', err);
            showToast('Gagal upload audio sirine', 'error');
        }
        if (sirineFileRef.current) sirineFileRef.current.value = '';
    };

    return (
        <div className="space-y-4">
            <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Pengaturan Sirine</h3>

            <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-4">
                <ToggleSwitch
                    variant="row"
                    checked={ramadhan.sirine.enabled}
                    onChange={(v) => onUpdateRamadhan({ sirine: { ...ramadhan.sirine, enabled: v } })}
                    label={ramadhan.sirine.enabled ? 'Sirine AKTIF' : 'Sirine NONAKTIF'}
                />
            </div>

            {ramadhan.sirine.enabled && (
                <>
                    <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-4">
                        <h4 className="font-semibold text-[var(--color-text-primary)]">File Audio Sirine</h4>
                        <div className="flex items-center gap-4">
                            <button
                                type="button"
                                onClick={() => sirineFileRef.current?.click()}
                                className="flex items-center gap-2 px-4 py-2 bg-[var(--color-accent)] text-[var(--color-accent-content)] rounded-xl font-bold text-sm hover:opacity-80 transition-all"
                            >
                                <Volume2 className="w-4 h-4" /> Upload Audio
                            </button>
                            <span className="text-sm text-[var(--color-text-secondary)] truncate">
                                {ramadhan.sirine.audioFile || 'Belum ada audio'}
                            </span>
                            <input
                                ref={sirineFileRef}
                                type="file"
                                accept="audio/*"
                                onChange={handleSirineUpload}
                                className="hidden"
                            />
                        </div>
                        <NumberStepper
                            label="Repeat Audio"
                            value={ramadhan.sirine.repeatCount}
                            onChange={(v) => onUpdateRamadhan({ sirine: { ...ramadhan.sirine, repeatCount: v } })}
                            min={1}
                            max={10}
                            unit="x"
                        />
                    </div>

                    <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-4">
                        <h4 className="font-semibold text-[var(--color-text-primary)]">Waktu Sirine</h4>
                        <ToggleSwitch
                            variant="row"
                            checked={ramadhan.sirine.triggers.berbuka}
                            onChange={(v) =>
                                onUpdateRamadhan({
                                    sirine: { ...ramadhan.sirine, triggers: { ...ramadhan.sirine.triggers, berbuka: v } },
                                })
                            }
                            label="Saat Berbuka Puasa (Waktu Maghrib)"
                        />
                        <ToggleSwitch
                            variant="row"
                            checked={ramadhan.sirine.triggers.imsak}
                            onChange={(v) =>
                                onUpdateRamadhan({
                                    sirine: { ...ramadhan.sirine, triggers: { ...ramadhan.sirine.triggers, imsak: v } },
                                })
                            }
                            label="Saat Waktu Imsak Tiba"
                        />
                        <ToggleSwitch
                            variant="row"
                            checked={ramadhan.sirine.triggers.sahur}
                            onChange={(v) =>
                                onUpdateRamadhan({
                                    sirine: { ...ramadhan.sirine, triggers: { ...ramadhan.sirine.triggers, sahur: v } },
                                })
                            }
                            label="Jam Sahur (Custom)"
                        />
                        {ramadhan.sirine.triggers.sahur && (
                            <div className="pl-4 grid grid-cols-2 gap-4">
                                <NumberStepper
                                    label="Jam"
                                    value={ramadhan.sirine.triggers.sahurHour}
                                    onChange={(v) =>
                                        onUpdateRamadhan({
                                            sirine: {
                                                ...ramadhan.sirine,
                                                triggers: { ...ramadhan.sirine.triggers, sahurHour: v },
                                            },
                                        })
                                    }
                                    min={0}
                                    max={23}
                                    unit=""
                                />
                                <NumberStepper
                                    label="Menit"
                                    value={ramadhan.sirine.triggers.sahurMinute}
                                    onChange={(v) =>
                                        onUpdateRamadhan({
                                            sirine: {
                                                ...ramadhan.sirine,
                                                triggers: { ...ramadhan.sirine.triggers, sahurMinute: v },
                                            },
                                        })
                                    }
                                    min={0}
                                    max={59}
                                    unit=""
                                />
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
};
