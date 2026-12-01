import { memo, useMemo } from 'react';
import { useSettings } from '../../../contexts/AppStateContext';
import { VolumeX, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';

interface WelcomeMasjidSlideProps {
    slide?: any;
    isSmall?: boolean;
}

const WelcomeMasjidSlide = memo(({ slide, isSmall = false }: WelcomeMasjidSlideProps) => {
    const { settings } = useSettings();

    const namaMasjid = settings.brand?.name || 'Masjid Babul Gaffar';
    const alamatMasjid = settings.brand?.address || 'Jl. Tamalaki Tahombu, Kolaka, Sultra';

    // Parse template text or use defaults
    const lines = useMemo(() => {
        const rawContent = slide?.content || '';
        if (rawContent && rawContent.includes('\n')) {
            const rawLines = rawContent.split('\n').map((l: string) => l.trim()).filter(Boolean);
            
            // If explicit 5 lines or more
            if (rawLines.length >= 5) {
                return {
                    line1: rawLines[0].replace(/\{\{\s*Nama Masjid\s*\}\}/gi, namaMasjid),
                    line2: rawLines[1].replace(/\{\{\s*Nama Masjid\s*\}\}/gi, namaMasjid),
                    line3: rawLines[2].replace(/\{\{\s*Alamat Masjid\s*\}\}/gi, alamatMasjid).replace(/\{\{\s*Alamat\s*\}\}/gi, alamatMasjid),
                    line4: rawLines[3],
                    line5: rawLines[4],
                };
            }

            // Legacy 4 lines mapping (handles previous format gracefully)
            return {
                line1: 'SELAMAT DATANG DI',
                line2: namaMasjid,
                line3: alamatMasjid,
                line4: rawLines[2] || 'SELAMA BERADA DI DALAM MASJID',
                line5: rawLines[3] || 'HARAP TENANG DAN KHIDMAT',
            };
        }

        return {
            line1: 'SELAMAT DATANG DI',
            line2: namaMasjid,
            line3: alamatMasjid,
            line4: 'SELAMA BERADA DI DALAM MASJID',
            line5: 'HARAP TENANG DAN KHIDMAT',
        };
    }, [slide?.content, namaMasjid, alamatMasjid]);

    return (
        <div 
            className="w-full h-full flex items-center justify-center select-none overflow-hidden relative"
            style={{
                background: 'radial-gradient(circle at center, var(--color-bg-secondary) 0%, var(--color-bg-primary) 75%, #000000 100%)'
            }}
        >
            {/* Theme Accent Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[70%] h-[70%] rounded-full bg-[var(--color-accent)]/15 blur-[110px] pointer-events-none" />

            {/* Subtle Islamic Motif Overlay */}
            <div 
                className="absolute inset-0 opacity-[0.06] pointer-events-none"
                style={{
                    backgroundImage: `radial-gradient(var(--color-accent) 1px, transparent 1px)`,
                    backgroundSize: '28px 28px'
                }}
            />

            {/* Direct Centered Content (No Outer Framing Card) */}
            <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className={`relative z-10 w-full max-w-7xl flex flex-col items-center justify-center text-center ${
                    isSmall ? 'p-4 space-y-3' : 'px-8 py-6 space-y-7'
                }`}
            >
                {/* Line 1: SELAMAT DATANG DI */}
                <h2 className={`font-extrabold uppercase font-poppins tracking-[0.25em] text-[var(--color-accent)] drop-shadow-md ${
                    isSmall ? 'text-2xl' : 'text-4xl'
                }`}>
                    {lines.line1}
                </h2>

                {/* Line 2: {{Nama Masjid}} (Enlarged Hero Title) */}
                <h1 className={`font-black font-poppins tracking-wide leading-tight text-[var(--color-text-primary)] drop-shadow-[0_8px_30px_var(--color-accent-shadow)] ${
                    isSmall ? 'text-6xl' : 'text-[6.5rem]'
                }`}>
                    {lines.line2}
                </h1>

                {/* Line 3: {{Alamat}} */}
                {lines.line3 && (
                    <div className={`inline-flex items-center text-[var(--color-text-secondary)] font-medium ${
                        isSmall ? 'text-xl gap-2.5' : 'text-3xl gap-3.5'
                    }`}>
                        <MapPin className={`${isSmall ? 'w-6 h-6 text-[var(--color-accent)] flex-shrink-0' : 'w-8 h-8 text-[var(--color-accent)] flex-shrink-0'}`} />
                        <span>{lines.line3}</span>
                    </div>
                )}

                {/* Ornamental Theme Divider */}
                <div className={`flex items-center justify-center gap-4 w-full ${isSmall ? 'max-w-xl my-2' : 'max-w-3xl my-5'}`}>
                    <div className="flex-1 h-[2px] bg-gradient-to-r from-transparent via-[var(--color-accent)]/60 to-[var(--color-accent)]" />
                    <div className={`${isSmall ? 'w-3.5 h-3.5' : 'w-4 h-4'} rotate-45 border-2 border-[var(--color-accent)] bg-[var(--color-accent)]/40 shadow-[0_0_12px_var(--color-accent-shadow)]`} />
                    <div className="flex-1 h-[2px] bg-gradient-to-l from-transparent via-[var(--color-accent)]/60 to-[var(--color-accent)]" />
                </div>

                {/* Line 4: SELAMA BERADA DI DALAM MASJID */}
                <p className={`font-bold tracking-[0.2em] text-[var(--color-text-primary)] uppercase drop-shadow-sm ${
                    isSmall ? 'text-xl' : 'text-3xl'
                }`}>
                    {lines.line4}
                </p>

                {/* Line 5: HARAP TENANG DAN KHIDMAT (Prominent Pill with VolumeX) */}
                <div className={`inline-flex items-center rounded-full bg-red-950/85 border-2 border-red-500/80 shadow-[0_8px_30px_rgba(185,28,28,0.5)] ${
                    isSmall ? 'gap-3 px-8 py-2.5 mt-1' : 'gap-5 px-14 py-4 mt-3'
                }`}>
                    <VolumeX className={`${isSmall ? 'w-6 h-6 text-red-400 flex-shrink-0' : 'w-10 h-10 text-red-400 animate-pulse'}`} />
                    <span className={`font-black tracking-wider uppercase text-white drop-shadow-md ${
                        isSmall ? 'text-2xl' : 'text-4xl'
                    }`}>
                        {lines.line5}
                    </span>
                </div>
            </motion.div>
        </div>
    );
});

WelcomeMasjidSlide.displayName = 'WelcomeMasjidSlide';

export default WelcomeMasjidSlide;
