import { Type, Plus, Trash2 } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import { OverlayTextItem } from '../../types/appState';

const OverlayTextSettingsForm = () => {
    const { settings, setSettings } = useAppState();
    const items = settings.overlayTextList || [];

    const updateItems = (newItems: OverlayTextItem[]) => {
        // Also update the joined overlayText for backward compatibility and simple usage
        const joinedText = newItems
            .filter(i => i.enabled)
            .map(i => i.content)
            .join(' - ');

        setSettings({
            ...settings,
            overlayTextList: newItems,
            overlayText: joinedText
        });
    };

    const addItem = () => {
        const newItem: OverlayTextItem = {
            id: Date.now().toString(),
            content: '',
            enabled: true
        };
        updateItems([...items, newItem]);
    };

    const removeItem = (id: string) => {
        updateItems(items.filter(item => item.id !== id));
    };

    const updateItemContent = (id: string, content: string) => {
        updateItems(items.map(item =>
            item.id === id ? { ...item, content } : item
        ));
    };

    const updateItemDuration = (id: string, duration: number) => {
        updateItems(items.map(item =>
            item.id === id ? { ...item, duration } : item
        ));
    };

    const toggleItem = (id: string) => {
        updateItems(items.map(item =>
            item.id === id ? { ...item, enabled: !item.enabled } : item
        ));
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-1 flex items-center gap-2">
                        <Type className="w-5 h-5 text-[var(--color-accent)]" />
                        Text Overlay (Pesan Utama)
                    </h3>
                    <p className="text-sm text-[var(--color-text-secondary)]">
                        Kelola daftar pesan yang akan ditampilkan di bagian bawah layar.
                    </p>
                </div>
                <button
                    onClick={addItem}
                    className="flex items-center gap-2 px-4 py-2 bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-accent-content)] rounded-lg transition-colors font-medium"
                >
                    <Plus className="w-4 h-4" />
                    Tambah Pesan
                </button>
            </div>

            {/* Posisi 4 Sudut Overlay & Preview Posisi QR Otomatis (alGaffar_tv Parity) */}
            <div className="bg-[var(--color-bg-secondary)] p-5 rounded-2xl border border-[var(--color-border)] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                        <h4 className="text-sm font-bold text-[var(--color-text-primary)]">
                            Posisi Overlay pada Slideshow (Anti-Tumpuk dengan QR)
                        </h4>
                        <p className="text-xs text-[var(--color-text-secondary)]">
                            Kartu QR Infaq / Kas Online otomatis berpindah ke sisi berlawanan agar tidak saling menutupi.
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {(
                        [
                            { id: 'bottom-left', label: 'Kiri Bawah', qrSide: 'QR di Kanan' },
                            { id: 'bottom-right', label: 'Kanan Bawah', qrSide: 'QR di Kiri' },
                            { id: 'top-left', label: 'Kiri Atas', qrSide: 'QR di Kanan' },
                            { id: 'top-right', label: 'Kanan Atas', qrSide: 'QR di Kiri' },
                        ] as const
                    ).map((opt) => {
                        const active = (settings.overlayPosition || 'bottom-left') === opt.id;
                        return (
                            <button
                                key={opt.id}
                                type="button"
                                onClick={() => setSettings({ ...settings, overlayPosition: opt.id })}
                                className={`p-3 rounded-xl border text-left transition-all ${
                                    active
                                        ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/15 text-[var(--color-text-primary)]'
                                        : 'border-[var(--color-border)] bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/50'
                                }`}
                            >
                                <div className="text-xs font-extrabold">{opt.label}</div>
                                <div className="text-[10px] opacity-70 mt-0.5">{opt.qrSide}</div>
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="space-y-3">
                {items.length === 0 ? (
                    <div className="text-center py-12 bg-[var(--color-bg-secondary)]/50 rounded-xl border border-dashed border-[var(--color-border)]">
                        <p className="text-[var(--color-text-secondary)]">Belum ada pesan overlay text.</p>
                    </div>
                ) : (
                    items.map((item) => (
                        <div key={item.id} className="bg-[var(--color-bg-secondary)] p-4 rounded-xl border border-[var(--color-border)] flex flex-col md:flex-row items-start md:items-center gap-4">
                            <div className="flex-1 w-full flex items-center gap-3">
                                <div className="p-2 bg-[var(--color-accent)]/10 rounded-lg shrink-0">
                                    <Type className="w-4 h-4 text-[var(--color-accent)]" />
                                </div>
                                <input
                                    type="text"
                                    value={item.content}
                                    onChange={(e) => updateItemContent(item.id, e.target.value)}
                                    className="flex-1 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-4 py-2 text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                    placeholder="Masukkan pesan overlay di sini..."
                                />
                            </div>

                            <div className="flex items-center gap-4 w-full md:w-auto shrink-0">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-medium text-[var(--color-text-secondary)] whitespace-nowrap">DURASI (DETIK)</span>
                                    <input
                                        type="number"
                                        min="1"
                                        max="60"
                                        value={item.duration || 5}
                                        onChange={(e) => updateItemDuration(item.id, parseInt(e.target.value) || 5)}
                                        className="w-16 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-2 py-2 text-center text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                    />
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => toggleItem(item.id)}
                                        className={`px-3 py-2 rounded-lg text-xs font-bold transition-all border ${item.enabled
                                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                                            : 'bg-gray-500/20 text-gray-400 border-gray-500/30'
                                            }`}
                                    >
                                        {item.enabled ? 'AKTIF' : 'NONAKTIF'}
                                    </button>
                                    <button
                                        onClick={() => removeItem(item.id)}
                                        className="p-2 bg-red-500/20 text-red-400 hover:bg-red-500/30 rounded-lg transition-colors border border-red-500/30"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Global Display Cycle Settings */}
            <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] shadow-xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--color-accent)]/5 rounded-full -mr-16 -mt-16 blur-2xl group-hover:bg-[var(--color-accent)]/10 transition-colors" />
                
                <div className="flex items-center gap-3 mb-6 relative">
                    <div className="p-2 bg-[var(--color-accent)]/10 rounded-xl">
                        <Type className="w-5 h-5 text-[var(--color-accent)]" />
                    </div>
                    <div>
                        <h4 className="text-lg font-bold text-[var(--color-text-primary)]">Siklus Tampilan Global</h4>
                        <p className="text-xs text-[var(--color-text-secondary)] uppercase tracking-widest font-bold opacity-50">Mengatur durasi tampil & sembunyi overlay</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
                    <div className="space-y-2">
                        <label className="text-xs font-black text-[var(--color-text-secondary)] uppercase tracking-[0.2em]">Durasi Tampil (Detik)</label>
                        <div className="flex items-center gap-3">
                            <input
                                type="range"
                                min="5"
                                max="300"
                                step="5"
                                value={settings.overlayVisibleDuration || 60}
                                onChange={(e) => setSettings({ ...settings, overlayVisibleDuration: parseInt(e.target.value) })}
                                className="flex-1 accent-[var(--color-accent)]"
                            />
                            <div className="w-16 h-10 flex items-center justify-center bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-xl font-mono text-[var(--color-accent)] font-bold">
                                {settings.overlayVisibleDuration || 60}s
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-black text-[var(--color-text-secondary)] uppercase tracking-[0.2em]">Durasi Sembunyi (Detik)</label>
                        <div className="flex items-center gap-3">
                            <input
                                type="range"
                                min="0"
                                max="300"
                                step="5"
                                value={settings.overlayHiddenDuration || 30}
                                onChange={(e) => setSettings({ ...settings, overlayHiddenDuration: parseInt(e.target.value) })}
                                className="flex-1 accent-[var(--color-accent)]"
                            />
                            <div className="w-16 h-10 flex items-center justify-center bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-xl font-mono text-[var(--color-accent)] font-bold">
                                {settings.overlayHiddenDuration || 30}s
                            </div>
                        </div>
                    </div>
                </div>
                
                <div className="mt-6 p-4 bg-[var(--color-accent)]/5 rounded-xl border border-[var(--color-accent)]/10">
                    <p className="text-xs text-[var(--color-text-secondary)] flex items-start gap-2 italic">
                        <span className="text-[var(--color-accent)] font-bold">Info:</span>
                        Overlay akan muncul selama {settings.overlayVisibleDuration || 60} detik, kemudian menghilang selama {settings.overlayHiddenDuration || 30} detik untuk menjaga tampilan layar tetap bersih. Set ke 0 detik jika ingin selalu tampil.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default OverlayTextSettingsForm;
