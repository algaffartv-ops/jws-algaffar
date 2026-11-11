import { Layout, PanelLeft, PanelRight, Sparkles, Monitor } from 'lucide-react';
import { LayoutPosition } from '../../types/layout';
import { useLayout } from '../../contexts/LayoutContext';
import { useAppState } from '../../contexts/AppStateContext';

interface LayoutSelectorProps {
    currentLayout: LayoutPosition;
    onSelectLayout: (layout: LayoutPosition) => void;
}

const layoutsMap: { id: LayoutPosition; name: string; icon: typeof Layout; description: string }[] = [
    { id: 'horizontal', name: 'Horizontal', icon: Layout, description: 'Jadwal di bawah, geser kiri-kanan' },
    { id: 'vertical-left', name: 'Vertical Left', icon: PanelLeft, description: 'Sidebar kiri, geser ke atas' },
    { id: 'vertical-right', name: 'Vertical Right', icon: PanelRight, description: 'Sidebar kanan, geser ke atas' },
];

const LayoutSelector = ({ currentLayout, onSelectLayout }: LayoutSelectorProps) => {
    const { isAutoLayout, setIsAutoLayout } = useLayout();
    const { settings, updateSettings } = useAppState();

    return (
        <div className="space-y-8">
            <section>
                <div className="flex items-center justify-between bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] mb-6">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-[var(--color-accent)]/20 flex items-center justify-center text-[var(--color-accent)]">
                            <Sparkles className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Layout Otomatis</h3>
                            <p className="text-sm text-[var(--color-text-secondary)]">Ganti layout secara acak setiap 4 jam (00:00, 04:00, dst)</p>
                        </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            className="sr-only peer"
                            checked={isAutoLayout}
                            onChange={(e) => setIsAutoLayout(e.target.checked)}
                        />
                        <div className="w-14 h-7 bg-[var(--color-border)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-[var(--color-accent)]"></div>
                    </label>
                </div>
            </section>

            <section>
                <div className="flex items-center justify-between bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] mb-6">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-[var(--color-accent)]/20 flex items-center justify-center text-[var(--color-accent)]">
                            <Monitor className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Mode Skala Layar</h3>
                            <p className="text-sm text-[var(--color-text-secondary)]">Atur bagaimana aplikasi menyesuaikan ukuran layar TV</p>
                        </div>
                    </div>
                    <div className="flex bg-[var(--color-bg-primary)] p-1 rounded-xl border border-[var(--color-border)]">
                        {[
                            { id: 'stretch', label: 'Stretch' },
                            { id: 'contain', label: 'Contain' },
                            { id: 'cover', label: 'Cover' },
                        ].map((m) => (
                            <button
                                key={m.id}
                                onClick={() => updateSettings({ ...settings, scaleMode: m.id as any })}
                                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${settings.scaleMode === m.id ? 'bg-[var(--color-accent)] text-white shadow-lg' : 'text-[var(--color-text-secondary)] hover:text-white'}`}
                            >
                                {m.label}
                            </button>
                        ))}
                    </div>
                </div>
            </section>

            <section>
                <div className="flex items-center justify-between bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] mb-6">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-[var(--color-accent)]/20 flex items-center justify-center text-[var(--color-accent)]">
                            <Sparkles className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Pengaturan Carousel Jadwal</h3>
                            <p className="text-sm text-[var(--color-text-secondary)]">Atur kecepatan geser carousel jadwal sholat</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="text-sm text-[var(--color-text-secondary)]">Durasi Geser:</span>
                        <input
                            type="number"
                            min={1}
                            max={30}
                            value={settings.prayerTimeScrollInterval || 3}
                            onChange={(e) => {
                                const val = parseInt(e.target.value);
                                if (!isNaN(val) && val >= 1 && val <= 30) {
                                    updateSettings({ ...settings, prayerTimeScrollInterval: val });
                                }
                            }}
                            className="w-20 px-3 py-2 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg text-center"
                        />
                        <span className="text-sm text-[var(--color-text-secondary)]">detik</span>
                    </div>
                </div>
            </section>

            <section>
                <h3 className="text-xl font-bold mb-4 text-[var(--color-text-primary)]">Pilih Layout Manual</h3>
                <div className={`grid grid-cols-3 gap-6 ${isAutoLayout ? 'opacity-50 pointer-events-none' : ''}`}>
                    {layoutsMap.map((layout) => {
                        const Icon = layout.icon;
                        const isActive = currentLayout === layout.id;

                        return (
                            <button
                                key={layout.id}
                                onClick={() => onSelectLayout(layout.id)}
                                className={`
                                    relative p-6 rounded-2xl border-2 transition-all duration-300
                                    flex flex-col items-center gap-4
                                    ${isActive
                                        ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/10 shadow-lg shadow-[var(--color-accent)]/20'
                                        : 'border-[var(--color-border)] bg-[var(--color-bg-secondary)] hover:border-[var(--color-accent)]/50'
                                    }
                                `}
                            >
                                <div className={`
                                    p-4 rounded-xl
                                    ${isActive ? 'bg-[var(--color-accent)]' : 'bg-[var(--color-bg-primary)]'}
                                `}>
                                    <Icon className={`w-10 h-10 ${isActive ? 'text-white' : 'text-[var(--color-text-secondary)]'}`} />
                                </div>

                                <div className="text-center">
                                    <p className={`font-semibold text-lg ${isActive ? 'text-[var(--color-accent)]' : 'text-[var(--color-text-primary)]'}`}>
                                        {layout.name}
                                    </p>
                                    <p className="text-sm text-[var(--color-text-secondary)] mt-1">
                                        {layout.description}
                                    </p>
                                </div>

                                {isActive && (
                                    <div className="absolute -top-2 -right-2 w-6 h-6 bg-[var(--color-accent)] rounded-full flex items-center justify-center">
                                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                        </svg>
                                    </div>
                                )}
                            </button>
                        );
                    })}
                </div>
            </section>
        </div>
    );
};

export default LayoutSelector;
