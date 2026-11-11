/**
 * InfoImageSlide - Enhanced Shared Slide Component
 * Handles: Text (with dynamic background), Image (with Ken Burns), Video, Live, and CCTV.
 */

import { useState, useEffect, useRef } from 'react';
import { getAssetFileUrl, getAssetPath, getCachedAssetFileUrl } from '../../../../utils/assetManager';
import { readFile } from '@tauri-apps/plugin-fs';
import LiveSlide from '../../Shared/LiveSlide';
import { motion } from 'framer-motion';
import { useSettings } from '../../../../contexts/AppStateContext';

interface InfoImageSlideProps {
    slide: any;
}

const InfoImageSlide = ({ slide }: InfoImageSlideProps) => {
    const { settings } = useSettings();
    const videoRef = useRef<HTMLVideoElement>(null);
    const [resolvedUrl, setResolvedUrl] = useState<string>(() => {
        if (!slide?.content) return '';
        if (slide.content.startsWith('/') || slide.content.startsWith('http') || slide.content.startsWith('file:') || slide.content.startsWith('asset:') || slide.content.startsWith('blob:')) {
            return slide.content;
        }
        if (['image', 'video'].includes(slide.type)) {
            return getCachedAssetFileUrl(slide.type, 'slides', slide.content) || '';
        }
        return '';
    });

    useEffect(() => {
        let active = true;
        const resolve = async () => {
            if (!slide?.content) return;
            if (slide.content.startsWith('/') || slide.content.startsWith('http') || slide.content.startsWith('file:') || slide.content.startsWith('asset:') || slide.content.startsWith('blob:')) {
                if (active) setResolvedUrl(slide.content);
                return;
            }
            if (['image', 'video'].includes(slide.type)) {
                try {
                    const url = await getAssetFileUrl(slide.type, 'slides', slide.content);
                    if (active) setResolvedUrl(url);
                } catch {
                    if (active) setResolvedUrl('');
                }
            }
        };
        resolve();
        return () => { active = false; };
    }, [slide]);

    // Memory Leak Prevention: Revoke fallback blob URLs when changing or unmounting
    useEffect(() => {
        const currentUrl = resolvedUrl;
        return () => {
            if (currentUrl?.startsWith('blob:')) {
                URL.revokeObjectURL(currentUrl);
            }
        };
    }, [resolvedUrl]);

    // Release hardware video decoder buffer on unmount
    useEffect(() => {
        return () => {
            const video = videoRef.current;
            if (video) {
                video.pause();
                video.removeAttribute('src');
                video.load();
            }
        };
    }, []);

    const handleError = async () => {
        if (!slide.content || resolvedUrl.startsWith('blob:')) return;
        try {
            const path = await getAssetPath(slide.type, 'slides', slide.content);
            const data = await readFile(path);
            const mimeType = slide.type === 'image' ? (slide.content.endsWith('.png') ? 'image/png' : 'image/jpeg') : 'video/mp4';
            const blobUrl = URL.createObjectURL(new Blob([data], { type: mimeType }));
            setResolvedUrl(blobUrl);
        } catch { 
            setResolvedUrl(''); 
        }
    };

    // 1. TEXT SLIDE with Premium Gradient Background
    if (slide.type === 'text') {
        const textStyle = slide.textStyle || {};
        const namaMasjid = settings?.brand?.name || 'Masjid Babul Gaffar';
        const alamatMasjid = settings?.brand?.address || '';
        const processedContent = (slide.content || '')
            .replace(/\{\{\s*Nama Masjid\s*\}\}/gi, namaMasjid)
            .replace(/\{\{\s*namaMasjid\s*\}\}/gi, namaMasjid)
            .replace(/\{\{\s*Alamat Masjid\s*\}\}/gi, alamatMasjid)
            .replace(/\{\{\s*alamatMasjid\s*\}\}/gi, alamatMasjid);

        return (
            <div className="w-full h-full relative flex items-center justify-center overflow-hidden animate-bg-pan"
                style={{
                    background: 'linear-gradient(-45deg, #0f172a, #1e1b4b, #312e81, #1e293b)',
                    backgroundSize: '400% 400%'
                }}
            >
                {/* Decorative floating elements (static GPU layers) */}
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-[100px]" />
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-[100px]" />

                <div 
                    className="relative z-10 glass-panel p-16 md:p-24 lg:p-32 max-w-[90%] rounded-[40px] shadow-huge border-white/5"
                    style={{
                        textAlign: textStyle.textAlign || 'center'
                    }}
                >
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className="break-words leading-[1.2] whitespace-pre-line"
                        style={{
                            color: textStyle.fontColor || '#ffffff',
                            fontFamily: textStyle.fontFamily || 'Inter, sans-serif',
                            fontWeight: textStyle.bold ? '800' : '500',
                            fontStyle: textStyle.italic ? 'italic' : 'normal',
                            fontSize: 'clamp(2.5rem, 4vw + 1.5rem, 8rem)', // Responsive text
                            textShadow: '0 10px 30px rgba(0,0,0,0.5)'
                        }}
                    >
                        {processedContent}
                    </motion.div>
                </div>
            </div>
        );
    }

    // 2. LIVE SLIDES
    if (slide.type === 'live') return <LiveSlide videoID={slide.content} />;

    // 3. FALLBACK/LOADING - Soft transparent container to avoid black flash during transitions
    if (!resolvedUrl) {
        return <div className="w-full h-full bg-transparent" />;
    }

    // 4. IMAGE/VIDEO with Premium Transitions
    return (
        <div className="absolute inset-0 w-full h-full overflow-hidden flex items-center justify-center bg-transparent">
            {slide.type === 'image' ? (
                <>
                    {/* Ambient blurred backdrop */}
                    <img 
                        src={resolvedUrl} 
                        alt="" 
                        aria-hidden="true" 
                        className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-40 scale-110 pointer-events-none" 
                    />
                    <img 
                        src={resolvedUrl} 
                        alt="Slide" 
                        onError={handleError} 
                        className="relative z-10 w-full h-full object-cover animate-ken-burns" 
                    />
                </>
            ) : (
                <video 
                    ref={videoRef}
                    src={resolvedUrl} 
                    autoPlay 
                    muted 
                    loop 
                    className="w-full h-full object-cover" 
                    onError={handleError} 
                />
            )}
            
            {/* Subtle Overlay to ensure UI elements are visible */}
            <div className="absolute inset-0 z-20 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />
        </div>
    );
};

export default InfoImageSlide;
