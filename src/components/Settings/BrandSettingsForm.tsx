import { useRef } from 'react';
import { Type, MapPin, Image as ImageIcon, Upload, Trash2 } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';

const BrandSettingsForm = () => {
    const { settings, setSettings } = useAppState();
    const fileInputRef = useRef<HTMLInputElement>(null);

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

                <div className="bg-[var(--color-bg-secondary)] rounded-xl p-4 border border-[var(--color-border)] space-y-4">
                    {/* Name */}
                    <div>
                        <label className="block text-sm text-[var(--color-text-secondary)] mb-1">Nama Masjid</label>
                        <input
                            type="text"
                            value={settings.brand.name}
                            onChange={(e) => updateBrand({ name: e.target.value })}
                            className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-4 py-2 text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                            placeholder="Contoh: Masjid Babul Gaffar"
                        />
                    </div>

                    {/* Address */}
                    <div>
                        <label className="block text-sm text-[var(--color-text-secondary)] mb-1">Alamat</label>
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
