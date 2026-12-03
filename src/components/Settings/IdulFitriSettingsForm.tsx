/**
 * Idul Fitri Settings Form
 */

import { useState } from 'react';
import { Moon, Users, Timer, Calendar } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import { IdulFitriSettings, TimeSlot } from '../../types/appState';
import DebouncedTextInput from './Shared/DebouncedTextInput';
import { NumberStepper, ToggleSwitch, TimeSlotEditor, Tabs } from '../ui';

// ==================== MAIN FORM ====================

type SubTab = 'toggle' | 'petugas' | 'slideshow';

const IdulFitriSettingsForm = () => {
    const { settings, setSettings } = useAppState();
    const idulFitri = settings.idulFitri;
    const [subTab, setSubTab] = useState<SubTab>('toggle');

    const updateIdulFitri = (updates: Partial<IdulFitriSettings>) => {
        setSettings({ ...settings, idulFitri: { ...idulFitri, ...updates } });
    };

    const primaryTimeSlot = idulFitri.timeSlots[0];
    const updateTimeSlot = (slot: TimeSlot) => {
        updateIdulFitri({ timeSlots: [slot] });
    };

    const tabs = [
        { id: 'toggle' as SubTab, label: 'Mode', icon: <Moon className="w-4 h-4" /> },
        { id: 'petugas' as SubTab, label: 'Petugas', icon: <Users className="w-4 h-4" /> },
        { id: 'slideshow' as SubTab, label: 'Rotasi', icon: <Timer className="w-4 h-4" /> },
    ];


    return (
        <div className="h-full flex flex-col">
            {idulFitri.enabled && (
                <Tabs
                    variant="segmented"
                    items={tabs}
                    value={subTab}
                    onChange={setSubTab}
                    className="mb-6 w-fit flex-wrap bg-[var(--color-bg-secondary)]"
                />
            )}

            <div className="flex-1 overflow-y-auto pr-2">
                {(!idulFitri.enabled || subTab === 'toggle') && (
                    <div className="space-y-4">
                        <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Mode Idul Fitri</h3>
                        <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-6">
                            <ToggleSwitch
                                variant="row"
                                checked={idulFitri.enabled}
                                onChange={(v) => {
                                    updateIdulFitri({ enabled: v });
                                    if (!v) setSubTab('toggle');
                                }}
                                label={idulFitri.enabled ? 'Idul Fitri Mode AKTIF' : 'Idul Fitri Mode NONAKTIF'}
                            />

                            {idulFitri.enabled && (
                            <div className="pt-4 border-t border-[var(--color-border)] space-y-4">
                                <h4 className="text-sm font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">Jadwal Tampil</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] uppercase font-semibold">
                                            <Calendar className="w-3 h-3" /> Tanggal Masehi
                                        </label>
                                        <input
                                            type="date"
                                            value={idulFitri.date}
                                            onChange={(e) => {
                                                updateIdulFitri({ date: e.target.value });
                                                e.target.blur();
                                            }}
                                            className="w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] p-3 rounded-xl border border-[var(--color-border)] focus:border-[var(--color-accent)] outline-none"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] uppercase font-semibold">
                                            <Moon className="w-3 h-3" /> Tahun Hijriah
                                        </label>
                                        <DebouncedTextInput
                                            value={idulFitri.hijriYear}
                                            onChange={(v) => updateIdulFitri({ hijriYear: v })}
                                            placeholder="Contoh: 1447"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-3 pt-4 border-t border-[var(--color-border)/30]">
                                    <h4 className="text-xs font-bold text-[var(--color-text-secondary)] uppercase">Window Waktu Tampil</h4>
                                    {primaryTimeSlot && (
                                        <TimeSlotEditor
                                            key={primaryTimeSlot.id}
                                            slot={primaryTimeSlot}
                                            onChange={updateTimeSlot}
                                        />
                                    )}
                                </div>
                            </div>
                            )}
                        </div>
                    </div>
                )}

                {idulFitri.enabled && subTab === 'petugas' && (
                    <div className="space-y-4">
                        <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <DebouncedTextInput label="Khotib Sholat Id" value={idulFitri.petugas.khotib}
                                    onChange={(v) => updateIdulFitri({ petugas: { ...idulFitri.petugas, khotib: v } })} />
                                <DebouncedTextInput label="Imam Sholat Id" value={idulFitri.petugas.imam}
                                    onChange={(v) => updateIdulFitri({ petugas: { ...idulFitri.petugas, imam: v } })} />
                            </div>
                            
                            <div className="pt-4 border-t border-[var(--color-border)] space-y-4">
                                <h4 className="font-semibold text-[var(--color-text-primary)]">Custom Message Overlay</h4>
                                <DebouncedTextInput
                                    label="Pesan Sholat Id"
                                    value={idulFitri.sholatMessage || ''}
                                    onChange={(v) => updateIdulFitri({ sholatMessage: v })}
                                    placeholder="Contoh: Gema Idul Fitri - Raih Kemenangan"
                                />
                                <DebouncedTextInput
                                    label="Pesan Khutbah Id"
                                    value={idulFitri.khutbahMessage || ''}
                                    onChange={(v) => updateIdulFitri({ khutbahMessage: v })}
                                    placeholder="Contoh: Menyimak Khutbah Idul Fitri"
                                />
                            </div>
                        </div>
                    </div>
                )}


                {subTab === 'slideshow' && (
                    <div className="space-y-4">
                        <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Durasi Khusus Idul Fitri</h3>
                        <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-6">
                            <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl mb-4">
                                <p className="text-xs text-blue-200/70 leading-relaxed">
                                    <strong>INFO ROTASI:</strong> Slideshow Idul Fitri secara otomatis menampilkan Petugas dan Laporan Keuangan Ramadhan. 
                                    Jumlah putaran dan durasi standby mengikuti <strong>Pengaturan &gt; Fullscreen Standby</strong>.
                                </p>
                            </div>
                            
                            <div className="space-y-4">
                                <NumberStepper label="Durasi Sholat Idul Fitri" value={idulFitri.sholatIdulFitriDuration}
                                    onChange={(v) => updateIdulFitri({ sholatIdulFitriDuration: v })}
                                    min={1} max={180} unit="menit" />
                                <NumberStepper label="Durasi Khutbah Idul Fitri" value={idulFitri.khutbahIdulFitriDuration}
                                    onChange={(v) => updateIdulFitri({ khutbahIdulFitriDuration: v })}
                                    min={1} max={180} unit="menit" />
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default IdulFitriSettingsForm;
