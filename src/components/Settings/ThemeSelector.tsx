import { useState } from 'react';
import { Check, Sparkles, Trash2, Save, Undo, Zap } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { useSettings } from '../../contexts/AppStateContext';
import { Theme, DEFAULT_THEMES } from '../../themes';
import { ColorPickerField, ToggleSwitch, Badge } from '../ui';

interface ThemeSelectorProps {
    currentTheme: string;
    onSelectTheme: (themeId: string) => void;
}

const ThemeSelector = ({ currentTheme, onSelectTheme }: ThemeSelectorProps) => {
    const {
        isAutoTheme,
        setIsAutoTheme,
        availableThemes,
        saveCustomTheme,
        deleteCustomTheme
    } = useTheme();

    const { settings, setSettings } = useSettings();
    const isPerformance = settings.performanceMode !== false;
    const togglePerformance = () => {
        setSettings((prev) => ({
            ...prev,
            performanceMode: !isPerformance
        }));
    };

    const [isEditing, setIsEditing] = useState(false);
    const [editThemeName, setEditThemeName] = useState('');

    // Get the currently active theme object to edit
    const activeThemeObj = availableThemes.find(t => t.id === currentTheme) || DEFAULT_THEMES[0];

    const handleColorChange = (key: keyof Theme, value: string) => {
        // Create a cloned version with the new color
        const updatedTheme = { ...activeThemeObj, [key]: value };
        if (key === 'bgSecondary') {
            updatedTheme.panelBg = value;
        }
        saveCustomTheme(updatedTheme);
    };

    const handleCreateNewTheme = () => {
        const newId = `custom-${Date.now()}`;
        const newTheme: Theme = {
            ...activeThemeObj,
            id: newId,
            name: editThemeName || `Custom Theme ${availableThemes.length}`,
            isCustom: true
        };
        saveCustomTheme(newTheme);
        onSelectTheme(newId);
        setEditThemeName('');
        setIsEditing(false);
    };

    const handleResetToDefault = () => {
        if (!activeThemeObj.isCustom) {
            // Find its original default version and save it to overwrite any custom edits
            const original = DEFAULT_THEMES.find(t => t.id === activeThemeObj.id);
            if (original) {
                saveCustomTheme(original);
            }
        }
    };

    return (
        <div className="space-y-8">
            {/* Performance Mode Switch */}
            <section>
                <div className="flex items-center justify-between bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] mb-6">
                    <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isPerformance ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-700/20 text-slate-400'}`}>
                            <Zap className="w-6 h-6" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Mode Hemat Daya & Performa Ringan</h3>
                                <Badge variant={isPerformance ? 'success' : 'neutral'}>
                                    {isPerformance ? 'Aktif (Rekomendasi)' : 'Nonaktif'}
                                </Badge>
                            </div>
                            <p className="text-sm text-[var(--color-text-secondary)]">
                                Menonaktifkan efek blur kompleks dan animasi berat untuk menjaga suhu CPU dingin, hemat RAM, dan anti-lag 24 jam non-stop.
                            </p>
                        </div>
                    </div>
                    <ToggleSwitch
                        checked={isPerformance}
                        onChange={togglePerformance}
                        accentColor="emerald"
                        ariaLabel="Mode Hemat Daya dan Performa Ringan"
                    />
                </div>
            </section>

            <section>
                <div className="flex items-center justify-between bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] mb-6">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-[var(--color-accent)]/20 flex items-center justify-center text-[var(--color-accent)]">
                            <Sparkles className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Tema Otomatis</h3>
                            <p className="text-sm text-[var(--color-text-secondary)]">Tersedia 17 theme premium yang akan berganti secara otomatis setiap 1 jam (dalam siklus 24 jam) dan setiap kali memasuki waktu sholat apabila fitur Tema Otomatis ini diaktifkan.</p>
                        </div>
                    </div>
                    <ToggleSwitch
                        checked={isAutoTheme}
                        onChange={setIsAutoTheme}
                        accentColor="accent"
                        ariaLabel="Tema Otomatis"
                    />
                </div>
            </section>

            <section>
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Pilih Tema</h3>
                    <button
                        onClick={() => setIsEditing(!isEditing)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${isEditing
                            ? 'bg-[var(--color-bg-secondary)] text-[var(--color-text-primary)] border border-[var(--color-border)]'
                            : 'bg-[var(--color-accent)] text-[var(--color-accent-content)] hover:bg-[var(--color-accent-hover)]'
                            }`}
                        disabled={isAutoTheme}
                    >
                        {isEditing ? 'Tutup Editor' : 'Edit Tema Aktif'}
                    </button>
                </div>

                {isEditing && !isAutoTheme && (
                    <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] mb-6 animate-fade-in space-y-6">
                        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-4">
                            <div>
                                <h4 className="font-semibold text-lg text-[var(--color-text-primary)]">Edit Warna: {activeThemeObj.name}</h4>
                                <p className="text-sm text-[var(--color-text-secondary)]">
                                    Perubahan akan langsung terlihat layaknya *live preview*.
                                </p>
                            </div>

                            <div className="flex items-center gap-2">
                                {activeThemeObj.isCustom ? (
                                    <button
                                        onClick={() => deleteCustomTheme(activeThemeObj.id)}
                                        className="p-2 text-red-400 hover:text-red-300 hover:bg-red-400/10 rounded-lg transition-colors flex items-center gap-2 text-sm"
                                        title="Hapus Tema Kustom Ini"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                        Hapus
                                    </button>
                                ) : (
                                    <button
                                        onClick={handleResetToDefault}
                                        className="p-2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-primary)] rounded-lg transition-colors flex items-center gap-2 text-sm"
                                        title="Kembalikan ke warna asli"
                                    >
                                        <Undo className="w-4 h-4" />
                                        Reset
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                            {/* Color Pickers */}
                            <ColorPickerField
                                label="Warna Utama (Background)"
                                value={activeThemeObj.bgPrimary}
                                onChange={(val) => handleColorChange('bgPrimary', val)}
                            />
                            <ColorPickerField
                                label="Warna Sekunder (Card)"
                                value={activeThemeObj.bgSecondary}
                                onChange={(val) => handleColorChange('bgSecondary', val)}
                            />
                            <ColorPickerField
                                label="Warna Aksen (Tombol/Icon)"
                                value={activeThemeObj.accent}
                                // Also update the preview dot color to match accent
                                onChange={(val) => {
                                    handleColorChange('accent', val);
                                    handleColorChange('color', val);
                                }}
                            />
                            <ColorPickerField
                                label="Warna Teks Utama"
                                value={activeThemeObj.textPrimary}
                                onChange={(val) => handleColorChange('textPrimary', val)}
                            />
                            <ColorPickerField
                                label="Warna Garis (Border)"
                                value={activeThemeObj.border}
                                onChange={(val) => handleColorChange('border', val)}
                            />
                        </div>

                        <div className="pt-6 border-t border-[var(--color-border)]">
                            <h5 className="text-sm font-medium text-[var(--color-text-secondary)] mb-3">Simpan Sebagai Tema Baru</h5>
                            <div className="flex gap-3">
                                <input
                                    type="text"
                                    value={editThemeName}
                                    onChange={(e) => setEditThemeName(e.target.value)}
                                    placeholder="Nama Tema Custom..."
                                    className="flex-1 bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] border border-[var(--color-border)] rounded-lg px-4 py-2 focus:outline-none focus:border-[var(--color-accent)]"
                                />
                                <button
                                    onClick={handleCreateNewTheme}
                                    disabled={!editThemeName.trim()}
                                    className="flex items-center gap-2 bg-[var(--color-accent)] text-[var(--color-accent-content)] px-6 py-2 rounded-lg font-medium hover:bg-[var(--color-accent-hover)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <Save className="w-4 h-4" />
                                    Simpan Tema
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                <div className={`grid grid-cols-2 md:grid-cols-4 gap-4 ${isAutoTheme ? 'opacity-50 pointer-events-none' : ''}`}>
                    {availableThemes.map((theme) => (
                        <button
                            key={theme.id}
                            onClick={() => onSelectTheme(theme.id)}
                            className={`
                                relative group p-4 rounded-xl border-2 transition-all duration-200
                                flex flex-col items-center gap-3
                                ${currentTheme === theme.id
                                    ? 'border-[var(--color-accent)] bg-[var(--color-bg-secondary)]'
                                    : 'border-transparent bg-[var(--color-bg-secondary)]/50 hover:bg-[var(--color-bg-secondary)]'
                                }
                            `}
                        >
                            {/* Custom Badge */}
                            {theme.isCustom && (
                                <div className="absolute top-2 right-2 text-[10px] bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] px-2 py-0.5 rounded-full border border-[var(--color-border)]">
                                    Custom
                                </div>
                            )}

                            {/* Color Preview Circle */}
                            <div
                                className="w-12 h-12 rounded-full shadow-lg flex items-center justify-center mt-2 border border-[var(--color-border)]"
                                style={{ backgroundColor: theme.color }}
                            >
                                {currentTheme === theme.id && (
                                    <Check className="w-6 h-6 text-white drop-shadow-md" />
                                )}
                            </div>

                            {/* Theme Name */}
                            <span className={`font-medium text-center line-clamp-1 w-full px-2 ${currentTheme === theme.id ? 'text-[var(--color-text-primary)]' : 'text-[var(--color-text-secondary)]'}`}>
                                {theme.name}
                            </span>
                        </button>
                    ))}
                </div>
            </section>
        </div>
    );
};

export default ThemeSelector;
