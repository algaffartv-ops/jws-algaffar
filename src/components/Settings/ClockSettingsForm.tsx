import { useAppState } from '../../contexts/AppStateContext';
import { Clock, Check } from 'lucide-react';
import { ArtisticClock } from '../Utils/ArtisticClocks';

const CLOCK_STYLES = [
    { id: 'classic', name: 'Original Classic', description: 'Tampilan asli JWS yang legendaris' },
    { id: 'golden', name: 'Golden Royal', description: 'Kemewahan emas dengan nuansa Islami' },
    { id: 'glass', name: 'Glassmorphic Arctic', description: 'Efek kaca futuristik yang jernih' },
    { id: 'wood', name: 'Vintage Wood', description: 'Sentuhan kayu klasik yang hangat' },
    { id: 'neon', name: 'Cyber Neon', description: 'Efek cahaya lampu neon yang memikat' },
    { id: 'segmented', name: 'Retro Seven-Segment LED', description: 'Gaya jam digital hardware display LED masjid' },
    { id: 'emerald', name: 'Emerald Nabawi', description: 'Nuansa hijau kubah Madinah yang teduh & agung' },
    { id: 'monochrome', name: 'OLED Ultra Contrast', description: 'Kontras hitam-putih tajam, ultra jelas dari shaf jauh' },
    { id: 'analog', name: 'Jam Analog Masjid (Besar)', description: 'Jam dinding analog SVG klasik + penunjuk digital presisi' },
] as const;

const ClockSettingsForm = () => {
    const { settings, setSettings } = useAppState();
    const currentStyle = (settings.clockStyle as any) || 'classic';

    const updateClockStyle = (style: typeof CLOCK_STYLES[number]['id']) => {
        setSettings({
            ...settings,
            clockStyle: style
        });
    };

    // For preview, we use a fixed time
    const previewTime = new Date('2026-03-15T12:34:56');

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-2 mb-4">
                <Clock className="w-5 h-5 text-[var(--color-accent)]" />
                <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Gaya Jam Digital</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {CLOCK_STYLES.map((style) => (
                    <button
                        key={style.id}
                        onClick={() => updateClockStyle(style.id)}
                        className={`group relative flex flex-col p-4 rounded-2xl border-2 transition-all duration-300 text-left overflow-hidden ${currentStyle === style.id
                                ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/5 shadow-lg'
                                : 'border-[var(--color-border)] bg-[var(--color-bg-secondary)] hover:border-[var(--color-accent)]/50'
                            }`}
                    >
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h4 className={`font-bold ${currentStyle === style.id ? 'text-[var(--color-accent)]' : 'text-[var(--color-text-primary)]'}`}>
                                    {style.name}
                                </h4>
                                <p className="text-xs text-[var(--color-text-secondary)]">
                                    {style.description}
                                </p>
                            </div>
                            {currentStyle === style.id && (
                                <div className="bg-[var(--color-accent)] p-1 rounded-full text-[var(--color-accent-content)]">
                                    <Check className="w-3 h-3" />
                                </div>
                            )}
                        </div>

                        {/* Preview Area */}
                        <div className="w-full bg-[var(--color-bg-primary)] rounded-xl p-6 flex items-center justify-center transform group-hover:scale-105 transition-transform origin-center scale-[0.6]">
                            <ArtisticClock now={previewTime} style={style.id as any} variant="header" />
                        </div>
                    </button>
                ))}
            </div>

            <div className="mt-8 bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl">
                <p className="text-sm text-blue-400">
                    <strong>Tip:</strong> Pilihlah gaya jam yang paling sesuai dengan karakteristik Masjid Anda. Gaya <strong>Original Classic</strong> memberikan kesan wibawa yang kuat.
                </p>
            </div>
        </div>
    );
};

export default ClockSettingsForm;
