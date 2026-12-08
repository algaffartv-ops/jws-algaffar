import React from 'react';
import { LucideIcon, Landmark, QrCode } from 'lucide-react';
import QRCode from 'react-qr-code';
import DiagonalSplitLayout, { QR_SPLIT_GEOMETRY } from './DiagonalSplitLayout';
import { useResolvedAssetUrl } from '../../../../hooks/useResolvedAssetUrl';

export interface QrSplitOverlayProps {
    badgeLabel: string;
    badgeIcon: LucideIcon;
    title: string;
    guidance: string;
    qrPayload: string;
    customQrImage?: string;
    bankName?: string;
    nomorRekening?: string;
    atasNama?: string;
    brandName: string;
    accentHex?: string;
    isCompactSlide?: boolean;
    onOpenSettings?: () => void;
    onOpenQuickAccess?: () => void;
}

const QrSplitOverlay: React.FC<QrSplitOverlayProps> = ({
    badgeLabel,
    badgeIcon,
    title,
    guidance,
    qrPayload,
    customQrImage,
    bankName = '',
    nomorRekening = '',
    atasNama = '',
    brandName,
    accentHex = '#10B981',
    isCompactSlide = false,
    onOpenSettings,
    onOpenQuickAccess,
}) => {
    const { url: resolvedCustomQrUrl } = useResolvedAssetUrl('image', 'custom', customQrImage || undefined);
    const hasBankInfo = Boolean(bankName.trim() || nomorRekening.trim() || atasNama.trim());
    const resolvedQrValue = qrPayload.trim() || `Infaq Digital ${brandName}`;

    const middleContent = (
        <div className={`w-[95%] flex flex-col ${isCompactSlide ? 'gap-2.5' : 'gap-3.5'}`}>
            <h2
                className={`font-['El_Messiri','Poppins',sans-serif] font-extrabold uppercase tracking-wider leading-[1.12] whitespace-pre-line drop-shadow-lg ${
                    isCompactSlide ? 'text-3xl md:text-4xl' : 'text-5xl xl:text-6xl'
                }`}
                style={{ color: 'var(--color-accent, #fbbf24)' }}
            >
                {title}
            </h2>
            {guidance.trim() && (
                <p
                    className={`italic font-medium leading-snug text-white/80 ${
                        isCompactSlide ? 'text-lg line-clamp-3' : 'text-2xl line-clamp-4'
                    }`}
                >
                    “{guidance.trim()}”
                </p>
            )}
        </div>
    );

    const bottomLeftContent = (
        <div
            className={`w-[88%] flex flex-col border-2 shadow-2xl backdrop-blur-md ${
                isCompactSlide ? 'rounded-2xl px-4 py-3 gap-1.5' : 'rounded-3xl px-6 py-4 gap-2'
            }`}
            style={{
                background: 'var(--color-panel-bg, color-mix(in srgb, var(--color-bg-secondary, #0f172a) 90%, transparent))',
                borderColor: 'color-mix(in srgb, var(--color-accent, #fbbf24) 55%, var(--color-border, rgba(255,255,255,0.2)))',
            }}
        >
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <Landmark
                        className={isCompactSlide ? 'w-4 h-4' : 'w-5 h-5'}
                        style={{ color: 'var(--color-accent, #fbbf24)' }}
                    />
                    <span
                        className={`font-extrabold uppercase tracking-[0.12em] ${
                            isCompactSlide ? 'text-xs' : 'text-sm'
                        }`}
                        style={{ color: 'var(--color-accent, #fbbf24)' }}
                    >
                        REKENING INFAQ &amp; TRANSFER
                    </span>
                </div>
                {bankName.trim() && (
                    <span
                        className={`rounded-full border font-black uppercase ${
                            isCompactSlide ? 'px-2.5 py-0.5 text-xs' : 'px-3.5 py-1 text-sm'
                        }`}
                        style={{
                            backgroundColor: 'color-mix(in srgb, var(--color-accent, #fbbf24) 20%, transparent)',
                            borderColor: 'color-mix(in srgb, var(--color-accent, #fbbf24) 50%, transparent)',
                            color: 'var(--color-text-primary, #ffffff)',
                        }}
                    >
                        {bankName.trim()}
                    </span>
                )}
            </div>

            {hasBankInfo ? (
                <>
                    <div
                        className={`font-mono font-black tracking-tight leading-none truncate ${
                            isCompactSlide ? 'text-2xl' : 'text-4xl'
                        }`}
                        style={{ color: 'var(--color-accent, #fbbf24)' }}
                    >
                        {nomorRekening.trim() || '-'}
                    </div>
                    <div
                        className={`font-semibold truncate ${
                            isCompactSlide ? 'text-base' : 'text-xl'
                        }`}
                        style={{ color: 'var(--color-text-primary, #ffffff)' }}
                    >
                        a.n. {atasNama.trim() || brandName}
                    </div>
                </>
            ) : (
                <>
                    <div
                        className={`font-bold ${isCompactSlide ? 'text-lg' : 'text-2xl'}`}
                        style={{ color: 'var(--color-text-primary, #ffffff)' }}
                    >
                        Pembayaran Non-Tunai via QRIS
                    </div>
                    <div
                        className={isCompactSlide ? 'text-xs' : 'text-base'}
                        style={{ color: 'var(--color-text-secondary, rgba(255,255,255,0.75))' }}
                    >
                        Scan QR Code di samping dengan aplikasi Mobile Banking / E-Wallet
                    </div>
                </>
            )}
        </div>
    );

    const rightOverlayContent = (
        <div
            className={`absolute right-0 inset-y-0 z-20 flex items-center justify-center ${
                isCompactSlide
                    ? 'w-[51%] py-6 pl-5 pr-9'
                    : 'w-[51%] py-9 pl-6 pr-12'
            }`}
        >
            <div
                className={`h-[88%] aspect-square bg-white flex items-center justify-center shadow-2xl ${
                    isCompactSlide ? 'rounded-3xl p-4 border-[3px]' : 'rounded-[36px] p-7 border-4'
                }`}
                style={{
                    borderColor: 'color-mix(in srgb, var(--color-accent, #fbbf24) 85%, transparent)',
                }}
            >
                {resolvedCustomQrUrl ? (
                    <img
                        src={resolvedCustomQrUrl}
                        alt={title}
                        className="w-full h-full object-contain"
                    />
                ) : resolvedQrValue ? (
                    <QRCode
                        value={resolvedQrValue}
                        size={512}
                        className="w-full h-full"
                        bgColor="#FFFFFF"
                        fgColor="#0F172A"
                    />
                ) : (
                    <QrCode className="w-48 h-48 text-slate-900" />
                )}
            </div>
        </div>
    );

    return (
        <DiagonalSplitLayout
            geometry={QR_SPLIT_GEOMETRY}
            accentHex={accentHex}
            badgeLabel={badgeLabel}
            badgeIcon={badgeIcon}
            isCompactSlide={isCompactSlide}
            showClock={false}
            onOpenSettings={onOpenSettings}
            onOpenQuickAccess={onOpenQuickAccess}
            middleContent={middleContent}
            bottomLeftContent={bottomLeftContent}
            rightOverlayContent={rightOverlayContent}
        />
    );
};

export default QrSplitOverlay;
