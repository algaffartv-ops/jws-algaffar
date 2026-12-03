import { useState, memo, useCallback } from 'react';
import { Timer, Users, Wallet } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import { JumatSettings, AppStateSettings } from '../../types/appState';
import { Tabs, TabItem } from '../ui';
import { JumatGeneralTab } from './Jumat/JumatGeneralTab';
import { JumatPetugasTab } from './Jumat/JumatPetugasTab';
import { JumatKeuanganTab } from './Jumat/JumatKeuanganTab';

type JumatSubTab = 'general' | 'petugas' | 'keuangan';

const JUMAT_TABS: TabItem<JumatSubTab>[] = [
    { id: 'general', label: 'Durasi', icon: <Timer className="w-4 h-4" /> },
    { id: 'petugas', label: 'Petugas', icon: <Users className="w-4 h-4" /> },
    { id: 'keuangan', label: 'Keuangan', icon: <Wallet className="w-4 h-4" /> },
];

const JumatSettingsForm = memo(() => {
    const { settings, setSettings } = useAppState();
    const jumat = settings.jumat;
    const [subTab, setSubTab] = useState<JumatSubTab>('general');

    const updateJumat = useCallback(
        (updates: Partial<JumatSettings>) => {
            setSettings((prev: AppStateSettings) => ({
                ...prev,
                jumat: { ...prev.jumat, ...updates },
            }));
        },
        [setSettings]
    );

    if (!jumat.petugas || !jumat.keuangan) {
        return <div className="p-4 text-center">Loading settings...</div>;
    }

    return (
        <div className="h-full flex flex-col">
            {jumat.enabled && (
                <Tabs
                    items={JUMAT_TABS}
                    value={subTab}
                    onChange={setSubTab}
                    className="mb-6"
                />
            )}

            <div className="flex-1 overflow-y-auto pr-2">
                {(!jumat.enabled || subTab === 'general') && (
                    <JumatGeneralTab
                        jumat={jumat}
                        onUpdateJumat={updateJumat}
                        onDisableResetTab={() => setSubTab('general')}
                    />
                )}

                {jumat.enabled && subTab === 'petugas' && (
                    <JumatPetugasTab jumat={jumat} onUpdateJumat={updateJumat} />
                )}

                {jumat.enabled && subTab === 'keuangan' && (
                    <JumatKeuanganTab jumat={jumat} onUpdateJumat={updateJumat} />
                )}
            </div>
        </div>
    );
});

JumatSettingsForm.displayName = 'JumatSettingsForm';

export default JumatSettingsForm;
