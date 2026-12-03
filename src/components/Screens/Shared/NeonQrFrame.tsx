import React from 'react';
import QRCode from 'react-qr-code';

export interface NeonQrFrameProps {
    value: string;
    isSmall?: boolean;
    size?: number;
    qrMaxWidth?: string;
    level?: 'L' | 'M' | 'Q' | 'H';
}

/**
 * Shared 4-corner cyan neon viewfinder QR plaque used in MasjidQr (QrDisplayBox)
 * and JumatQrSlide.
 */
export const NeonQrFrame: React.FC<NeonQrFrameProps> = ({
    value,
    isSmall = false,
    size,
    qrMaxWidth,
    level = 'H',
}) => {
    const resolvedSize = size ?? (isSmall ? 260 : 480);
    const resolvedMaxWidth = qrMaxWidth ?? (isSmall ? '220px' : '460px');

    return (
        <div
            className={`relative bg-[#0c1a2e]/90 shadow-[0_0_40px_rgba(34,211,238,0.45)] flex items-center justify-center flex-shrink-0 z-10 ${
                isSmall
                    ? 'p-4 rounded-2xl border-2 border-cyan-400/70'
                    : 'p-8 rounded-[2.5rem] border-[3px] border-cyan-400/80'
            }`}
        >
            {/* 4 Corner Neon Brackets */}
            <div
                className={`absolute border-cyan-300 shadow-[0_0_10px_#22d3ee] ${
                    isSmall
                        ? 'top-2 left-2 w-5 h-5 border-t-[2.5px] border-l-[2.5px] rounded-lg'
                        : 'top-3 left-3 w-9 h-9 border-t-[4px] border-l-[4px] rounded-2xl'
                }`}
            />
            <div
                className={`absolute border-cyan-300 shadow-[0_0_10px_#22d3ee] ${
                    isSmall
                        ? 'top-2 right-2 w-5 h-5 border-t-[2.5px] border-r-[2.5px] rounded-lg'
                        : 'top-3 right-3 w-9 h-9 border-t-[4px] border-r-[4px] rounded-2xl'
                }`}
            />
            <div
                className={`absolute border-cyan-300 shadow-[0_0_10px_#22d3ee] ${
                    isSmall
                        ? 'bottom-2 left-2 w-5 h-5 border-b-[2.5px] border-l-[2.5px] rounded-lg'
                        : 'bottom-3 left-3 w-9 h-9 border-b-[4px] border-l-[4px] rounded-2xl'
                }`}
            />
            <div
                className={`absolute border-cyan-300 shadow-[0_0_10px_#22d3ee] ${
                    isSmall
                        ? 'bottom-2 right-2 w-5 h-5 border-b-[2.5px] border-r-[2.5px] rounded-lg'
                        : 'bottom-3 right-3 w-9 h-9 border-b-[4px] border-r-[4px] rounded-2xl'
                }`}
            />

            {/* White QR Plaque */}
            <div
                className={`bg-white shadow-xl flex items-center justify-center ${
                    isSmall ? 'p-2.5 rounded-xl' : 'p-5 rounded-3xl'
                }`}
            >
                <QRCode
                    value={value}
                    size={resolvedSize}
                    viewBox="0 0 256 256"
                    style={{ height: 'auto', maxWidth: '100%', width: resolvedMaxWidth }}
                    level={level}
                />
            </div>
        </div>
    );
};

export interface BankDetailsCardProps {
    bankName?: string;
    nomorRekening?: string;
    atasNama?: string;
    isSmall?: boolean;
    className?: string;
}

export const BankDetailsCard: React.FC<BankDetailsCardProps> = ({
    bankName,
    nomorRekening,
    atasNama,
    isSmall = false,
    className = '',
}) => {
    if (!bankName && !nomorRekening && !atasNama) return null;

    return (
        <div
            className={`rounded-2xl bg-[#0c1a2e]/90 border border-cyan-500/30 shadow-[0_0_20px_rgba(34,211,238,0.12)] backdrop-blur-md flex flex-col ${
                isSmall ? 'py-1.5 px-3 max-w-lg gap-1' : 'py-3.5 px-6 max-w-2xl gap-2'
            } ${className}`}
        >
            {bankName && (
                <div
                    className={`flex items-center font-semibold ${
                        isSmall ? 'text-xs lg:text-sm' : 'text-base xl:text-lg'
                    }`}
                >
                    <span
                        className={`text-slate-400 font-medium flex-shrink-0 tracking-wide ${
                            isSmall ? 'w-28' : 'w-44 xl:w-48'
                        }`}
                    >
                        Nama Bank
                    </span>
                    <span className="text-cyan-400 font-bold mr-2.5">:</span>
                    <span className="text-slate-100 font-black uppercase tracking-wider">{bankName}</span>
                </div>
            )}
            {nomorRekening && (
                <div
                    className={`flex items-center font-semibold ${
                        isSmall ? 'text-xs lg:text-sm' : 'text-base xl:text-lg'
                    }`}
                >
                    <span
                        className={`text-slate-400 font-medium flex-shrink-0 tracking-wide ${
                            isSmall ? 'w-28' : 'w-44 xl:w-48'
                        }`}
                    >
                        Nomor Rekening
                    </span>
                    <span className="text-cyan-400 font-bold mr-2.5">:</span>
                    <span
                        className={`text-[#fde047] font-mono font-black tracking-widest drop-shadow-[0_0_10px_rgba(253,224,71,0.35)] ${
                            isSmall ? 'text-sm lg:text-base' : 'text-xl xl:text-2xl'
                        }`}
                    >
                        {nomorRekening}
                    </span>
                </div>
            )}
            {atasNama && (
                <div
                    className={`flex items-center font-semibold ${
                        isSmall ? 'text-xs lg:text-sm' : 'text-base xl:text-lg'
                    }`}
                >
                    <span
                        className={`text-slate-400 font-medium flex-shrink-0 tracking-wide ${
                            isSmall ? 'w-28' : 'w-44 xl:w-48'
                        }`}
                    >
                        Atas Nama
                    </span>
                    <span className="text-cyan-400 font-bold mr-2.5">:</span>
                    <span className="text-slate-200 font-bold uppercase tracking-wide">{atasNama}</span>
                </div>
            )}
        </div>
    );
};
