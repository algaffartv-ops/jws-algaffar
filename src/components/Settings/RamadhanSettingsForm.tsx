/**
 * Ramadhan Settings Form
 * Configure Ramadhan mode: toggle, petugas, keuangan, takjil, slideshow, sirine.
 */

import { useState, useMemo } from 'react';
import { Moon, Users, Wallet, Volume2, Timer, UtensilsCrossed } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import { usePrayerTimeData } from '../../contexts/PrayerTimeContext';
import { RamadhanSettings } from '../../types/appState';
import { getRamadhanNightFromHijri } from '../../utils/hijri';
import { Tabs, TabItem } from '../ui';
import { RamadhanToggleTab } from './Ramadhan/RamadhanToggleTab';
import { RamadhanPetugasTab } from './Ramadhan/RamadhanPetugasTab';
import { RamadhanKeuanganTab } from './Ramadhan/RamadhanKeuanganTab';
import { RamadhanSlideshowTab } from './Ramadhan/RamadhanSlideshowTab';
import { RamadhanTakjilTab } from './Ramadhan/RamadhanTakjilTab';
import { RamadhanSirineTab } from './Ramadhan/RamadhanSirineTab';

type SubTab = 'toggle' | 'petugas' | 'keuangan' | 'slideshow' | 'takjil' | 'sirine';

const ALL_TABS: TabItem<SubTab>[] = [
    { id: 'toggle', label: 'Mode', icon: <Moon className="w-4 h-4" /> },
    { id: 'petugas', label: 'Petugas', icon: <Users className="w-4 h-4" /> },
    { id: 'keuangan', label: 'Keuangan', icon: <Wallet className="w-4 h-4" /> },
    { id: 'takjil', label: 'Takjil', icon: <UtensilsCrossed className="w-4 h-4" /> },
    { id: 'slideshow', label: 'Slideshow', icon: <Timer className="w-4 h-4" /> },
    { id: 'sirine', label: 'Sirine', icon: <Volume2 className="w-4 h-4" /> },
];

const RamadhanSettingsForm = () => {
    const { settings, setSettings } = useAppState();
    const { prayerItems, prayerSettings } = usePrayerTimeData();
    const ramadhan = settings.ramadhan;
    const maghribTime = prayerItems.find((p) => p.id === 'maghrib')?.time;
    const nightInfo = getRamadhanNightFromHijri(
        new Date(),
        prayerSettings?.hijriAdjustment || 0,
        maghribTime,
        ramadhan.keuangan.malamKe || 1
    );
    const [subTab, setSubTab] = useState<SubTab>('toggle');

    const updateRamadhan = (updates: Partial<RamadhanSettings>) => {
        setSettings({ ...settings, ramadhan: { ...ramadhan, ...updates } });
    };

    const visibleTabs = useMemo(
        () =>
            ALL_TABS.filter(
                (tab) => !(tab.id === 'keuangan' && ramadhan.keuangan.malamKe === 1 && !ramadhan.isLaporanAkhir)
            ),
        [ramadhan.keuangan.malamKe, ramadhan.isLaporanAkhir]
    );

    return (
        <div className="h-full flex flex-col">
            {ramadhan.isRamadhan && (
                <Tabs
                    items={visibleTabs}
                    value={subTab}
                    onChange={setSubTab}
                    className="mb-6"
                />
            )}

            <div className="flex-1 overflow-y-auto pr-2">
                {(!ramadhan.isRamadhan || subTab === 'toggle') && (
                    <RamadhanToggleTab
                        ramadhan={ramadhan}
                        nightInfo={nightInfo}
                        onUpdateRamadhan={updateRamadhan}
                        onDisableResetTab={() => setSubTab('toggle')}
                    />
                )}

                {ramadhan.isRamadhan && subTab === 'petugas' && (
                    <RamadhanPetugasTab ramadhan={ramadhan} onUpdateRamadhan={updateRamadhan} />
                )}

                {ramadhan.isRamadhan && subTab === 'keuangan' && (
                    <RamadhanKeuanganTab ramadhan={ramadhan} onUpdateRamadhan={updateRamadhan} />
                )}

                {ramadhan.isRamadhan && subTab === 'slideshow' && (
                    <RamadhanSlideshowTab ramadhan={ramadhan} onUpdateRamadhan={updateRamadhan} />
                )}

                {ramadhan.isRamadhan && subTab === 'takjil' && (
                    <RamadhanTakjilTab ramadhan={ramadhan} onUpdateRamadhan={updateRamadhan} />
                )}

                {ramadhan.isRamadhan && subTab === 'sirine' && (
                    <RamadhanSirineTab ramadhan={ramadhan} onUpdateRamadhan={updateRamadhan} />
                )}
            </div>
        </div>
    );
};

export default RamadhanSettingsForm;
