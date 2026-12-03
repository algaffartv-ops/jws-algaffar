import { forwardRef, memo } from 'react';
import QRCode from 'react-qr-code';
import { motion } from 'framer-motion';

export interface FloatingQrBadgeProps {
    value: string;
    label: string;
    /** Optional hover accent glow (used on interactive main screen overlay) */
    interactiveGlow?: boolean;
    className?: string;
    testId?: string;
}

/**
 * Reusable compact floating QR code badge (128px white frame + pill label)
 * shared by MasjidQr (main/legacy fullscreen overlay) and FullscreenGroupHudOverlay (HUD slots).
 */
export const FloatingQrBadge = memo(
    forwardRef<HTMLDivElement, FloatingQrBadgeProps>(
        ({ value, label, interactiveGlow = false, className = '', testId }, ref) => (
            <motion.div
                ref={ref}
                data-testid={testId}
                initial={{ opacity: 0, y: 10, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 1.05 }}
                transition={{ duration: 0.4 }}
                className={`flex flex-col items-center gap-1.5 shrink-0 ${className}`.trim()}
            >
                <div className="relative group">
                    {interactiveGlow && (
                        <div className="absolute inset-[-2px] bg-[var(--color-accent)]/20 blur-md rounded-xl opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                    <div className="relative bg-white p-1.5 rounded-xl shadow-xl border border-white/10 flex items-center justify-center w-32 h-32">
                        <QRCode
                            value={value}
                            size={116}
                            viewBox="0 0 256 256"
                            style={{ height: '100%', maxWidth: '100%', width: '100%' }}
                            level="M"
                        />
                    </div>
                </div>
                <div className="bg-black/70 backdrop-blur-md rounded-full border border-white/15 shadow-lg text-center px-3 py-1 max-w-[220px]">
                    <span className="text-[10px] font-black text-white uppercase tracking-[0.05em] whitespace-nowrap drop-shadow-sm truncate block">
                        {label}
                    </span>
                </div>
            </motion.div>
        )
    )
);

FloatingQrBadge.displayName = 'FloatingQrBadge';

export default FloatingQrBadge;
