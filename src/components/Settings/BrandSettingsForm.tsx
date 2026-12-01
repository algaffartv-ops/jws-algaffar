import { useRef } from 'react';
import { Type, MapPin, Image as ImageIcon, Upload, Trash2, Minus, Plus, RotateCcw } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';

const DEFAULT_TITLE_FONT_SIZE = 44;
const DEFAULT_ADDRESS_FONT_SIZE = 24;

const BrandSettingsForm = () => {
    const { settings, setSettings } = useAppState();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const titleFontSize = settings.brand.titleFontSize ?? DEFAULT_TITLE_FONT_SIZE;
    const addressFontSize = settings.brand.addressFontSize ?? DEFAULT_ADDRESS_FONT_SIZE;

    const updateBrand = (updates: Partial<typeof settings.brand>) => {
        setSettings({
            ...settings,
            brand: {
                ...settings.brand,
                ...updates
            }
        });
    };

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                updateBrand({ logo: reader.result as string });
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <div className="space-y-8">
            <section>
                <div className="flex items-center gap-2 mb-4">
                    <Type className="w-5 h-5 text-[var(--color-accent)]" />
                    <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Identitas Masjid</h3>
                </div>

                <div className="bg-[var(--color-bg-secondary)] rounded-xl p-4 border border-[var(--color-border)] space-y-5">
                    {/* Name + Font Size */}
                    <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                            <label className="block text-sm font-semibold text-[var(--color-text-secondary)]">Nama Masjid</label>
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">Ukuran Font:</span>
                                <button
                                    type="button"
                                    onClick={() => updateBrand({ titleFontSize: Math.max(24, titleFontSize - 2) })}
                                    className="w-7 h-7 rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] hover:border-[var(--color-accent)] flex items-center justify-center text-[var(--color-text-primary)]"
                                    title="Perkecil Ukuran Nama Masjid"
                                >
                                    <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="min-w-[46px] text-center font-mono text-xs font-black text-[var(--color-accent)] bg-[var(--color-bg-primary)] px-2 py-1 rounded-lg border border-[var(--color-border)]">
                                    {titleFontSize}px
                                </span>
                                <button
                                    type="button"
                                    onClick={() => updateBrand({ titleFontSize: Math.min(72, titleFontSize + 2) })}
                                    className="w-7 h-7 rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] hover:border-[var(--color-accent)] flex items-center justify-center text-[var(--color-text-primary)]"
                                    title="Perbesar Ukuran Nama Masjid"
                                >
                                    <Plus className="w-3.5 h-3.5" />
                                </button>
                                {titleFontSize !== DEFAULT_TITLE_FONT_SIZE && (
                                    <button
                                        type="button"
                                        onClick={() => updateBrand({ titleFontSize: DEFAULT_TITLE_FONT_SIZE })}
                                        className="p-1.5 rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-accent)]"
                                        title={`Reset ke default (${DEFAULT_TITLE_FONT_SIZE}px)`}
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>
                        </div>
                        <input
                            type="text"
                            value={settings.brand.name}
                            onChange={(e) => updateBrand({ name: e.target.value })}
                            className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-4 py-2 text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                            placeholder="Contoh: Masjid Babul Gaffar"
                        />
                        <input
                            type="range"
                            min={24}
                            max={72}
                            step={2}
                            value={titleFontSize}
                            onChange={(e) => updateBrand({ titleFontSize: parseInt(e.target.value, 10) })}
                            className="w-full accent-[var(--color-accent)] cursor-pointer"
                        />
                    </div>

                    {/* Address + Font Size */}
                    <div className="space-y-2.5 pt-2 border-t border-[var(--color-border)]">
                        <div className="flex items-center justify-between gap-2">
                            <label className="block text-sm font-semibold text-[var(--color-text-secondary)]">Alamat</label>
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">Ukuran Font:</span>
                                <button
                                    type="button"
                                    onClick={() => updateBrand({ addressFontSize: Math.max(14, addressFontSize - 2) })}
                                    className="w-7 h-7 rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] hover:border-[var(--color-accent)] flex items-center justify-center text-[var(--color-text-primary)]"
                                    title="Perkecil Ukuran Alamat"
                                >
                                    <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="min-w-[46px] text-center font-mono text-xs font-black text-[var(--color-accent)] bg-[var(--color-bg-primary)] px-2 py-1 rounded-lg border border-[var(--color-border)]">
                                    {addressFontSize}px
                                </span>
                                <button
                                    type="button"
                                    onClick={() => updateBrand({ addressFontSize: Math.min(44, addressFontSize + 2) })}
                                    className="w-7 h-7 rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] hover:border-[var(--color-accent)] flex items-center justify-center text-[var(--color-text-primary)]"
                                    title="Perbesar Ukuran Alamat"
                                >
                                    <Plus className="w-3.5 h-3.5" />
                                </button>
                                {addressFontSize !== DEFAULT_ADDRESS_FONT_SIZE && (
                                    <button
                                        type="button"
                                        onClick={() => updateBrand({ addressFontSize: DEFAULT_ADDRESS_FONT_SIZE })}
                                        className="p-1.5 rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-accent)]"
                                        title={`Reset ke default (${DEFAULT_ADDRESS_FONT_SIZE}px)`}
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>
                        </div>
                        <div className="relative">
                            <MapPin className="absolute left-3 top-2.5 w-5 h-5 text-[var(--color-text-secondary)]" />
                            <input
                                type="text"
                                value={settings.brand.address}
                                onChange={(e) => updateBrand({ address: e.target.value })}
                                className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg pl-10 pr-4 py-2 text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                placeholder="Contoh: Jl. Tamalaki Toumbu, Kolaka"
                            />
                        </div>
                        <input
                            type="range"
                            min={14}
                            max={44}
                            step={2}
                            value={addressFontSize}
                            onChange={(e) => updateBrand({ addressFontSize: parseInt(e.target.value, 10) })}
                            className="w-full accent-[var(--color-accent)] cursor-pointer"
                        />
                    </div>
                </div>
            </section>

            <section>
                <div className="flex items-center gap-2 mb-4">
                    <ImageIcon className="w-5 h-5 text-[var(--color-accent)]" />
                    <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Logo</h3>
                </div>

                <div className="bg-[var(--color-bg-secondary)] rounded-xl p-4 border border-[var(--color-border)]">
                    <div className="flex items-start gap-4">
                        <div className="w-24 h-24 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-full flex items-center justify-center overflow-hidden relative group">
                            {settings.brand.logo ? (
                                <img src={settings.brand.logo} alt="Logo Preview" className="w-full h-full object-cover" />
                            ) : (
                                <ImageIcon className="w-8 h-8 text-[var(--color-text-secondary)] opacity-50" />
                            )}

                            {/* Hover overlay */}
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="p-1.5 bg-white/20 hover:bg-white/40 rounded-full text-white transition-colors"
                                    title="Upload Logo"
                                >
                                    <Upload className="w-4 h-4" />
                                </button>
                                {settings.brand.logo && (
                                    <button
                                        onClick={() => updateBrand({ logo: undefined })}
                                        className="p-1.5 bg-red-500/50 hover:bg-red-500/80 rounded-full text-white transition-colors"
                                        title="Hapus Logo"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="flex-1">
                            <p className="font-medium text-[var(--color-text-primary)]">Upload Logo Masjid</p>
                            <p className="text-sm text-[var(--color-text-secondary)] mb-3">
                                Format: PNG, JPG (Transparan direkomendasikan).
                            </p>
                            <input
                                type="file"
                                ref={fileInputRef}
                                className="hidden"
                                accept="image/*"
                                onChange={handleLogoUpload}
                            />
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="px-4 py-2 bg-[var(--color-accent)] hover:bg-[var(--color-accent)]/80 text-[var(--color-accent-content)] rounded-lg text-sm font-medium transition-colors inline-flex items-center gap-2"
                            >
                                <Upload className="w-4 h-4" />
                                Pilih File
                            </button>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default BrandSettingsForm;
