import { useState } from 'react';
import { Info, Star } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import { InfoItem, IslamicEventItem, DEFAULT_ISLAMIC_EVENTS, InfoSettings } from '../../types/appState';
import { Tabs, TabItem } from '../ui';
import { InfoGeneralTab } from './Info/InfoGeneralTab';
import { InfoIslamicEventsTab } from './Info/InfoIslamicEventsTab';

type InfoSubTab = 'umum' | 'islami';

const INFO_TABS: TabItem<InfoSubTab>[] = [
    { id: 'umum', label: 'Kartu Informasi Umum', icon: <Info className="w-4 h-4" /> },
    { id: 'islami', label: 'Agenda Islami & PHBI', icon: <Star className="w-4 h-4" /> },
];

const InfoSettingsForm = () => {
    const { settings, setSettings } = useAppState();
    const [activeSubTab, setActiveSubTab] = useState<InfoSubTab>('umum');

    const infoSettings: InfoSettings = {
        items: settings.info?.items || [],
        islamicEvents: settings.info?.islamicEvents || DEFAULT_ISLAMIC_EVENTS,
        enableSunnahFasting: settings.info?.enableSunnahFasting ?? true,
        sunnahFastingFontScale: settings.info?.sunnahFastingFontScale ?? 100,
        lookaheadDays: settings.info?.lookaheadDays ?? 60,
    };

    const updateInfoSettings = (updates: Partial<InfoSettings>) => {
        setSettings({
            ...settings,
            info: { ...infoSettings, ...updates },
        });
    };

    const addItem = () => {
        const newItem: InfoItem = {
            id: Date.now().toString(),
            title: 'INFO BARU',
            content: 'Isi pengumuman di sini',
            subtitle: '',
            enabled: true,
            fontScale: 100,
        };
        updateInfoSettings({ items: [...infoSettings.items, newItem] });
    };

    const removeItem = (id: string) => {
        updateInfoSettings({ items: infoSettings.items.filter((item) => item.id !== id) });
    };

    const updateItem = (id: string, updates: Partial<InfoItem>) => {
        updateInfoSettings({
            items: infoSettings.items.map((item) => (item.id === id ? { ...item, ...updates } : item)),
        });
    };

    const islamicEvents = infoSettings.islamicEvents || DEFAULT_ISLAMIC_EVENTS;

    const addIslamicEvent = () => {
        const newEvent: IslamicEventItem = {
            id: `agenda-${Date.now()}`,
            name: 'Agenda Islami Baru',
            type: 'hijri',
            hijriMonth: 1,
            hijriDay: 1,
            gregorianDate: new Date().toISOString().split('T')[0],
            customSubtitle: 'Agenda Masjid',
            enabled: true,
            fontScale: 100,
        };
        updateInfoSettings({ islamicEvents: [newEvent, ...islamicEvents] });
    };

    const removeIslamicEvent = (id: string) => {
        updateInfoSettings({
            islamicEvents: islamicEvents.filter((ev) => ev.id !== id),
        });
    };

    const updateIslamicEvent = (id: string, updates: Partial<IslamicEventItem>) => {
        updateInfoSettings({
            islamicEvents: islamicEvents.map((ev) => (ev.id === id ? { ...ev, ...updates } : ev)),
        });
    };

    const resetIslamicEventsToDefault = () => {
        updateInfoSettings({
            islamicEvents: DEFAULT_ISLAMIC_EVENTS,
            enableSunnahFasting: true,
            sunnahFastingFontScale: 100,
            lookaheadDays: 60,
        });
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
                <Tabs items={INFO_TABS} value={activeSubTab} onChange={setActiveSubTab} />
            </div>

            {activeSubTab === 'umum' ? (
                <InfoGeneralTab
                    items={infoSettings.items}
                    onAdd={addItem}
                    onUpdate={updateItem}
                    onRemove={removeItem}
                />
            ) : (
                <InfoIslamicEventsTab
                    events={islamicEvents}
                    enableSunnahFasting={Boolean(infoSettings.enableSunnahFasting)}
                    sunnahFastingFontScale={infoSettings.sunnahFastingFontScale ?? 100}
                    lookaheadDays={infoSettings.lookaheadDays ?? 60}
                    onToggleSunnahFasting={() =>
                        updateInfoSettings({ enableSunnahFasting: !infoSettings.enableSunnahFasting })
                    }
                    onChangeSunnahFastingFontScale={(scale) =>
                        updateInfoSettings({ sunnahFastingFontScale: scale })
                    }
                    onChangeLookaheadDays={(days) => updateInfoSettings({ lookaheadDays: days })}
                    onAddEvent={addIslamicEvent}
                    onUpdateEvent={updateIslamicEvent}
                    onRemoveEvent={removeIslamicEvent}
                    onResetDefault={resetIslamicEventsToDefault}
                />
            )}
        </div>
    );
};

export default InfoSettingsForm;
