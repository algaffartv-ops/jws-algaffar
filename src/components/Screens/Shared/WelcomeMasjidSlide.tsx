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
            className="w-full h-full flex items-center justify-center select-none overflow-hidden"
            style={{
                background: 'radial-gradient(circle at center, #05261c 0%, #031710 60%, #010a07 100%)'
            }}
        >
            {/* Subtle Islamic Motif Overlay */}
            <div 
                className="absolute inset-0 opacity-[0.035] pointer-events-none"
                style={{
                    backgroundImage: `radial-gradient(#FFE082 1px, transparent 1px)`,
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
                <h2 className={`font-extrabold uppercase font-poppins tracking-[0.25em] text-amber-300 drop-shadow-md ${
                    isSmall ? 'text-2xl' : 'text-4xl'
                }`}>
                    {lines.line1}
                </h2>

                {/* Line 2: {{Nama Masjid}} (Enlarged Hero Title) */}
                <h1 className={`font-black font-poppins tracking-wide leading-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-yellow-300 to-amber-400 drop-shadow-[0_8px_30px_rgba(0,0,0,0.9)] ${
                    isSmall ? 'text-6xl' : 'text-[6.5rem]'
                }`}>
                    {lines.line2}
                </h1>

                {/* Line 3: {{Alamat}} */}
                {lines.line3 && (
                    <div className={`inline-flex items-center text-emerald-200/90 font-medium ${
                        isSmall ? 'text-xl gap-2.5' : 'text-3xl gap-3.5'
                    }`}>
                        <MapPin className={`${isSmall ? 'w-6 h-6 text-emerald-400 flex-shrink-0' : 'w-8 h-8 text-emerald-400 flex-shrink-0'}`} />
                        <span>{lines.line3}</span>
                    </div>
                )}

                {/* Ornamental Gold Divider */}
                <div className={`flex items-center justify-center gap-4 w-full ${isSmall ? 'max-w-xl my-2' : 'max-w-3xl my-5'}`}>
                    <div className="flex-1 h-[2px] bg-gradient-to-r from-transparent via-amber-400/60 to-amber-400" />
                    <div className={`${isSmall ? 'w-3.5 h-3.5' : 'w-4 h-4'} rotate-45 border-2 border-amber-300 bg-amber-400/40 shadow-[0_0_12px_#F59E0B]`} />
                    <div className="flex-1 h-[2px] bg-gradient-to-l from-transparent via-amber-400/60 to-amber-400" />
                </div>

                {/* Line 4: SELAMA BERADA DI DALAM MASJID */}
                <p className={`font-bold tracking-[0.2em] text-slate-200 uppercase drop-shadow-sm ${
                    isSmall ? 'text-xl' : 'text-3xl'
                }`}>
                    {lines.line4}
                </p>

                {/* Line 5: HARAP TENANG DAN KHIDMAD (Prominent Pill with VolumeX) */}
                <div className={`inline-flex items-center rounded-full bg-red-950/85 border-2 border-red-500/80 shadow-[0_8px_30px_rgba(185,28,28,0.5)] ${
                    isSmall ? 'gap-3 px-8 py-2.5 mt-1' : 'gap-5 px-14 py-4 mt-3'
                }`}>
                    <VolumeX className={`${isSmall ? 'w-6 h-6 text-red-400 flex-shrink-0' : 'w-10 h-10 text-red-400 animate-pulse'}`} />
                    <span className={`font-black tracking-wider uppercase text-amber-200 drop-shadow-md ${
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
